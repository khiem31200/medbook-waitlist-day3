// Offer Engine (spec US1–US2; plan "Luồng chính"). Chỉ gọi repository (Nguyên tắc III).
// Không giữ trạng thái nghiệp vụ trong bộ nhớ: mọi trạng thái nằm trong DB (AC-07.8).
const { getClient } = require("../db/pool");
const { getConfig } = require("../config");
const slotRepository = require("../repositories/slotRepository");
const waitlistRepository = require("../repositories/waitlistRepository");
const offerRepository = require("../repositories/offerRepository");
const slotReleaseRepository = require("../repositories/slotReleaseRepository");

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

module.exports = { processReleases, kick, idle };
