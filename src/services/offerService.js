// Offer Engine (spec US1–US2; plan "Luồng chính"). Chỉ gọi repository (Nguyên tắc III).
// Không giữ trạng thái nghiệp vụ trong bộ nhớ: mọi trạng thái nằm trong DB (AC-07.8).
const { getClient } = require("../db/pool");
const { getConfig } = require("../config");
const slotRepository = require("../repositories/slotRepository");
const waitlistRepository = require("../repositories/waitlistRepository");
const offerRepository = require("../repositories/offerRepository");
const slotReleaseRepository = require("../repositories/slotReleaseRepository");
const appointmentRepository = require("../repositories/appointmentRepository");
const { toStrictId } = require("../utils/validate");
const { httpError } = require("../errors");

const MAX_EVENTS_PER_RUN = 100;

async function withTransaction(work) {
  const client = await getClient();
  try {
    await client.query("begin");
    const result = await work(client);
    await client.query("commit");
    return result;
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Xử lý một sự kiện "slot trống" (BR-01…04, BR-10; FR-005…008).
 * Thứ tự khóa: sự kiện → slot. Trả về outcome hoặc null nếu không còn sự kiện.
 */
async function processOneRelease(config) {
  return withTransaction(async (client) => {
    const event = await slotReleaseRepository.lockNextPending(client);
    if (!event) return null;

    const slot = await slotRepository.findContextForUpdate(client, event.slotId, {
      minLeadMinutes: config.offerMinLeadMinutes,
      timezone: config.appTimezone,
    });

    let outcome = "skipped";
    if (
      slot &&
      slot.status === "available" && // AC-01.13, AC-07.5
      slot.leadTimeOk && // BR-10, AC-01.9
      !(await offerRepository.hasPendingForSlot(client, slot.id)) // FR-008
    ) {
      const candidate = await waitlistRepository.findBestCandidate(client, slot);
      if (candidate) {
        await offerRepository.create(client, {
          slotId: slot.id,
          entryId: candidate.id,
          patientId: candidate.patientId,
          ttlMinutes: config.offerTtlMinutes,
        });
        outcome = "offered";
      } else {
        outcome = "no_candidate"; // AC-01.6, AC-07.4
      }
    }

    await slotReleaseRepository.markProcessed(client, event.id, outcome);
    return outcome;
  });
}

async function processReleases() {
  const config = getConfig();
  if (!config.offerEngineEnabled) return []; // DA-06: công tắc rollback (AC-01.16)
  const outcomes = [];
  for (let i = 0; i < MAX_EVENTS_PER_RUN; i += 1) {
    const outcome = await processOneRelease(config);
    if (!outcome) break;
    outcomes.push(outcome);
  }
  return outcomes;
}

/* ───── Sweeper cycle (US-07; FR-013) ───── */

/** AC-07.2: hết hạn lời mời quá hạn và ghi sự kiện "expired" (một câu lệnh nguyên tử). */
async function expireDue() {
  return offerRepository.expireDueWithEvents();
}

/** BR-11 / AC-07.5: rút lời mời khi slot không còn trống. */
async function withdrawStale() {
  return offerRepository.withdrawStale();
}

/** Một vòng quét: hết hạn → rút → mời người kế tiếp. Chỉ đọc trạng thái từ DB (AC-07.8). */
async function runCycle() {
  if (!getConfig().offerEngineEnabled) {
    return { expired: 0, withdrawn: 0, outcomes: [] };
  }
  const expired = await expireDue();
  const withdrawn = await withdrawStale();
  const outcomes = await processReleases();
  return { expired, withdrawn, outcomes };
}

/* ───── Kick: chạy Engine ngay sau response của luồng gọi (FR-004) ───── */

let inFlight = Promise.resolve();

function kick() {
  inFlight = inFlight
    .then(() => processReleases())
    .catch((error) => {
      // Lỗi Engine không được làm hỏng luồng cũ; sweeper sẽ xử lý lại (R5).
      console.error("[offer-engine] kick lỗi:", error.message);
    });
  return inFlight;
}

/** Dùng trong test: chờ mọi lần kick đang chạy kết thúc. */
function idle() {
  return inFlight;
}

/* ───── Phản hồi của bệnh nhân (US-02, US-03) ───── */

const APPOINTMENT_TYPES = ["in_person", "online"];

function normalizeType(type) {
  if (type === undefined || type === null || type === "") return "in_person"; // BR-12
  if (!APPOINTMENT_TYPES.includes(type)) throw httpError(400, "Hình thức khám không hợp lệ");
  return type;
}

// BR-09 / FR-014: kiểm tra quyền sở hữu ở tầng service, không dựa vào header hay vai trò.
async function findOwnedOffer(offerId, patientId) {
  const id = toStrictId(offerId, "Mã lời mời");
  const offer = await offerRepository.findById(id);
  if (!offer) throw httpError(404, "Không tìm thấy lời mời");
  if (offer.patientId !== patientId) throw httpError(403, "Không đủ quyền");
  return offer;
}

/**
 * Chấp nhận lời mời (FR-010; AC-02.1–02.12). Thứ tự khóa: mục chờ → slot → lời mời.
 * Mục chờ khóa trước tiên để hai lần chấp nhận đồng thời của cùng mục chờ được tuần tự hóa;
 * nếu khóa slot trước sẽ deadlock (ghi sự kiện cho slot kia cần KEY SHARE qua FK) — CR-01.
 * Nhánh "slot không còn trống" phải commit việc rút lời mời rồi mới báo 409, nên
 * lỗi nghiệp vụ được trả về dưới dạng giá trị thay vì throw bên trong giao dịch.
 */
async function accept({ offerId, patientId, type }) {
  const normalizedType = normalizeType(type);
  const offer = await findOwnedOffer(offerId, patientId);

  let outcome;
  try {
    outcome = await withTransaction(async (client) => {
      const entryStatus = await waitlistRepository.lockStatus(client, offer.waitlistEntryId);
      const slot = await slotRepository.findForUpdate(client, offer.slotId);
      const locked = await offerRepository.lockById(client, offer.id);

      if (locked.status !== "pending") return { status: 409, message: "Lời mời đã được xử lý" }; // AC-02.2, 02.3
      if (entryStatus !== "waiting") {
        // AC-02.12 / DA-03: mục chờ đã được đáp ứng bằng lời mời khác.
        await offerRepository.markWithdrawn(client, offer.id);
        return { status: 409, message: "Lời mời đã được xử lý" };
      }
      // AC-02.4: accept không tự đổi trạng thái; sweeper là chủ sở hữu duy nhất của chuyển "expired".
      if (!locked.notExpired) return { status: 409, message: "Lời mời đã hết hạn" };
      if (!slot || slot.status !== "available") {
        await offerRepository.markWithdrawn(client, offer.id); // AC-02.5, BR-11
        return { status: 409, message: "Khung giờ không còn trống" };
      }
      if (await appointmentRepository.hasActiveOverlap(client, patientId, offer.slotId)) {
        return { status: 409, message: "Bạn đã có lịch hẹn trùng giờ" }; // AC-02.6, BR-07
      }

      await slotRepository.updateStatus(client, offer.slotId, "booked");
      const appointment = await appointmentRepository.create(client, {
        patientId,
        slotId: offer.slotId,
        type: normalizedType,
      });
      await offerRepository.markAccepted(client, offer.id, appointment.id);
      await waitlistRepository.markFulfilled(client, locked.waitlistEntryId); // DA-03, AC-02.11
      // AC-02.12 / CR-01: rút lời mời khác của cùng mục chờ và trả slot đó cho người kế tiếp.
      const releasedSlots = await offerRepository.withdrawOtherPendingForEntry(
        client,
        locked.waitlistEntryId,
        offer.id,
      );
      for (const slotId of releasedSlots) {
        await slotReleaseRepository.create(client, slotId, "withdrawn");
      }
      return { appointmentId: appointment.id, releasedSlots: releasedSlots.length };
    });
  } catch (error) {
    // AC-02.10: unique index one_active_appointment_per_slot là lớp phòng thủ cuối;
    // giao dịch đã rollback ⇒ lời mời/slot giữ nguyên. Không để lộ lỗi DB.
    if (error.code === "23505") throw httpError(409, "Khung giờ đã được đặt");
    throw error;
  }

  if (outcome.status) throw httpError(outcome.status, outcome.message);
  if (outcome.releasedSlots > 0) kick(); // mời người kế tiếp cho slot vừa được trả lại
  return appointmentRepository.findDetailedById(outcome.appointmentId);
}

/** Từ chối lời mời (FR-012; AC-07.1, 07.10, 07.11). */
async function decline({ offerId, patientId }) {
  const offer = await findOwnedOffer(offerId, patientId);

  const declined = await withTransaction(async (client) => {
    const locked = await offerRepository.lockById(client, offer.id);
    if (locked.status !== "pending") return false;
    await offerRepository.markDeclined(client, offer.id);
    // BR-05: sự kiện mới để Engine mời người kế tiếp.
    await slotReleaseRepository.create(client, locked.slotId, "declined");
    return true;
  });

  if (!declined) throw httpError(409, "Lời mời đã được xử lý");
  return toPatientView(await offerRepository.findDetailedById(offer.id));
}

/* ───── Đọc ───── */

// AC-08.5: bệnh nhân không thấy mức ưu tiên / vị trí trong hàng.
function toPatientView(offer) {
  return {
    id: offer.id,
    status: offer.status,
    offeredAt: offer.offeredAt,
    expiresAt: offer.expiresAt,
    respondedAt: offer.respondedAt,
    appointmentId: offer.appointmentId,
    serverNow: offer.serverNow,
    slot: {
      id: offer.slotId,
      doctorName: offer.doctorName,
      specialization: offer.specialization,
      room: offer.room,
      date: offer.date,
      startTime: offer.startTime,
      endTime: offer.endTime,
    },
  };
}

async function listMyOffers(patientId) {
  const offers = await offerRepository.listByPatient(patientId);
  return offers.map(toPatientView);
}

module.exports = {
  processReleases,
  expireDue,
  withdrawStale,
  runCycle,
  kick,
  idle,
  accept,
  decline,
  listMyOffers,
};
