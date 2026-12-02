const waitlistRepository = require("../repositories/waitlistRepository");
const patientRepository = require("../repositories/patientRepository");
const doctorRepository = require("../repositories/doctorRepository");
const offerRepository = require("../repositories/offerRepository");
const slotReleaseRepository = require("../repositories/slotReleaseRepository");
const { required, toStrictId } = require("../utils/validate");
const { httpError } = require("../errors");

const PRIORITIES = ["urgent", "high", "normal"];
const ENTRY_STATUSES = ["waiting", "fulfilled"];

function isBlank(value) {
  return value === undefined || value === null || value === "";
}

// US-06 / FR-001, FR-002 / AC-06.1–06.4
async function addEntry({ patientId, specializationId, doctorId, priority, createdBy }) {
  const normalizedPatientId = toStrictId(required(patientId, "patientId"), "patientId");
  const normalizedSpecializationId = toStrictId(
    required(specializationId, "specializationId"),
    "specializationId",
  );
  const normalizedDoctorId = isBlank(doctorId) ? null : toStrictId(doctorId, "doctorId");
  required(priority, "priority");
  if (!PRIORITIES.includes(priority)) {
    throw httpError(400, "Mức ưu tiên không hợp lệ");
  }

  if (!(await patientRepository.existsById(normalizedPatientId))) {
    throw httpError(404, "Không tìm thấy bệnh nhân");
  }
  if (!(await doctorRepository.specializationExists(normalizedSpecializationId))) {
    throw httpError(404, "Không tìm thấy chuyên khoa");
  }
  if (normalizedDoctorId !== null) {
    const doctor = await doctorRepository.findById(normalizedDoctorId);
    if (!doctor) throw httpError(404, "Không tìm thấy bác sĩ");
    if (doctor.specializationId !== normalizedSpecializationId) {
      throw httpError(400, "Bác sĩ không thuộc chuyên khoa đã chọn");
    }
  }

  try {
    return await waitlistRepository.create({
      patientId: normalizedPatientId,
      specializationId: normalizedSpecializationId,
      doctorId: normalizedDoctorId,
      priority,
      createdBy,
    });
  } catch (error) {
    // FR-002: unique index one_waiting_entry_per_need là lớp phòng thủ cuối (AC-06.4)
    if (error.code === "23505") {
      throw httpError(409, "Bệnh nhân đã có trong danh sách chờ cho nhu cầu này");
    }
    throw error;
  }
}

async function listEntries({ status }) {
  if (!isBlank(status) && !ENTRY_STATUSES.includes(status)) {
    throw httpError(400, "Trạng thái không hợp lệ");
  }
  return waitlistRepository.listForStaff({ status: isBlank(status) ? undefined : status });
}

async function listPatients() {
  return patientRepository.listBrief();
}

const OFFER_STATUSES = ["pending", "accepted", "declined", "expired", "withdrawn"];
const RELEASE_OUTCOMES = ["pending", "offered", "no_candidate", "skipped"];

// US-08 / AC-08.2
async function listOffers({ status }) {
  if (!isBlank(status) && !OFFER_STATUSES.includes(status)) {
    throw httpError(400, "Trạng thái không hợp lệ");
  }
  return offerRepository.listForStaff({ status: isBlank(status) ? undefined : status });
}

// US-09 / AC-08.3 (DA-10: nhân viên xem kết quả xử lý slot trống, gồm no_candidate)
async function listReleases({ outcome }) {
  if (!isBlank(outcome) && !RELEASE_OUTCOMES.includes(outcome)) {
    throw httpError(400, "Kết quả không hợp lệ");
  }
  return slotReleaseRepository.listForStaff({ outcome: isBlank(outcome) ? undefined : outcome });
}

module.exports = { addEntry, listEntries, listPatients, listOffers, listReleases };
