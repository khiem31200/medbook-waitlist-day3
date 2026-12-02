const { getClient } = require("../db/pool");
const slotRepository = require("../repositories/slotRepository");
const slotReleaseRepository = require("../repositories/slotReleaseRepository");
const appointmentRepository = require("../repositories/appointmentRepository");
const { toInt, required } = require("../utils/validate");
const { httpError } = require("../errors");

function normalizeStatus(status) {
  if (!status) return undefined;
  if (!["available", "booked"].includes(status)) {
    throw httpError(400, "Trạng thái slot không hợp lệ");
  }
  return status;
}

async function listManageableSlots({ date }) {
  return slotRepository.listAllUpcoming({ date });
}

async function createSlot({ doctorId, date, startTime, endTime }) {
  return slotRepository.createSlot({
    doctorId: toInt(required(doctorId, "doctorId")),
    date: required(date, "date"),
    startTime: required(startTime, "startTime"),
    endTime: required(endTime, "endTime"),
    status: "available",
  });
}

async function updateSlot({ id, startTime, endTime, status }) {
  const slotId = toInt(id);
  const normalizedStatus = normalizeStatus(status);

  // Nguyên tắc V / HT-GAP-10: kiểm tra và ghi trong cùng một giao dịch có khóa dòng slot.
  const client = await getClient();
  try {
    await client.query("begin");
    const current = await slotRepository.findForUpdate(client, slotId);
    if (!current) throw httpError(404, "Không tìm thấy khung giờ");

    // Mở lại slot đang có lịch hẹn sẽ khiến slots.status lệch với appointments,
    // và người đặt tiếp theo va vào unique index rồi nhận lỗi 500 khó hiểu.
    if (normalizedStatus === "available") {
      const active = await appointmentRepository.countActiveBySlotTx(client, slotId);
      if (active > 0) {
        throw httpError(409, "Không thể mở lại khung giờ đang có lịch hẹn");
      }
    }

    await slotRepository.updateSlotTx(client, {
      id: slotId,
      startTime,
      endTime,
      status: normalizedStatus,
    });

    // FR-003 / AS-01: nhân viên mở lại slot (booked → available) ⇒ sự kiện "reopen".
    if (current.status === "booked" && normalizedStatus === "available") {
      await slotReleaseRepository.create(client, slotId, "reopen");
    }
    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }

  return slotRepository.findDetailedById(slotId);
}

module.exports = { listManageableSlots, createSlot, updateSlot };
