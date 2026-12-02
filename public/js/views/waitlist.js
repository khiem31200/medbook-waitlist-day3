// Màn hình "Danh sách chờ" của nhân viên (FR-017; US-06, US-08, US-09 — T026, T036).
import { state } from "../state.js";
import { api, el, escapeHtml, toast, updateMetric } from "../api.js";
import { empty } from "../ui.js";

const PRIORITY_LABELS = { urgent: "Khẩn cấp", high: "Cao", normal: "Bình thường" };
const OFFER_LABELS = {
  pending: "Đang chờ",
  accepted: "Đã chấp nhận",
  declined: "Đã từ chối",
  expired: "Hết hạn",
  withdrawn: "Đã rút",
};
const REASON_LABELS = {
  cancel: "Hủy lịch",
  reopen: "Mở lại",
  declined: "Từ chối",
  expired: "Hết hạn",
  withdrawn: "Rút (đã nhận lịch khác)",
};
const OUTCOME_LABELS = {
  offered: "Đã gửi lời mời",
  no_candidate: "Không còn ứng viên",
  skipped: "Bỏ qua",
  null: "Chưa xử lý",
};

function formatTime(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("vi-VN", { hour12: false });
}

function table(headers, rows, emptyText) {
  if (!rows.length) return empty(emptyText);
  return `
    <div class="wl-table-wrap">
      <table class="wl-table">
        <thead><tr>${headers.map((h) => `<th>${escapeHtml(h)}</th>`).join("")}</tr></thead>
        <tbody>${rows.map((cells) => `<tr>${cells.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody>
      </table>
    </div>
  `;
}

export function renderWaitlistFormOptions() {
  el("waitSpecialization").innerHTML = state.specializations
    .map((item) => `<option value="${escapeHtml(item.id)}">${escapeHtml(item.name)}</option>`)
    .join("");
  renderWaitDoctorOptions();
}

export function renderWaitDoctorOptions() {
  const specializationId = Number(el("waitSpecialization").value);
  el("waitDoctor").innerHTML = [
    '<option value="">Bất kỳ bác sĩ nào</option>',
    ...state.doctors
      .filter((doctor) => doctor.specializationId === specializationId)
      .map((doctor) => `<option value="${escapeHtml(doctor.id)}">${escapeHtml(doctor.name)}</option>`),
  ].join("");
}

export async function loadWaitlistPatients() {
  const patients = await api("/api/patients");
  el("waitPatient").innerHTML = patients
    .map((patient) => `<option value="${escapeHtml(patient.id)}">${escapeHtml(patient.name)}</option>`)
    .join("");
}

export async function loadWaitlist() {
  if (state.user.role !== "staff") return;

  const [entries, offers, releases] = await Promise.all([
    api("/api/waitlist?status=waiting"),
    api("/api/offers"),
    api("/api/slot-releases"),
  ]);
  updateMetric("waitingMetric", entries.length);

  el("waitlistEntries").innerHTML = table(
    ["#", "Bệnh nhân", "Chuyên khoa", "Bác sĩ", "Ưu tiên", "Đăng ký lúc"],
    entries.map((entry, index) => [
      String(index + 1),
      escapeHtml(entry.patientName),
      escapeHtml(entry.specialization),
      escapeHtml(entry.doctorName || "Bất kỳ"),
      `<span class="chip ${entry.priority === "urgent" ? "chip--busy" : entry.priority === "high" ? "chip--pending" : "chip--plain"}">${escapeHtml(PRIORITY_LABELS[entry.priority])}</span>`,
      `<span class="mono">${escapeHtml(formatTime(entry.createdAt))}</span>`,
    ]),
    "Danh sách chờ đang trống.",
  );

  el("staffOffers").innerHTML = table(
    ["Bệnh nhân", "Khung giờ", "Trạng thái", "Gửi lúc", "Hết hạn", "Phản hồi"],
    offers.map((offer) => [
      escapeHtml(offer.patientName),
      `${escapeHtml(offer.doctorName)}<br><span class="mono">${escapeHtml(offer.date)} ${escapeHtml(offer.startTime)}–${escapeHtml(offer.endTime)}</span>`,
      escapeHtml(OFFER_LABELS[offer.status] || offer.status),
      `<span class="mono">${escapeHtml(formatTime(offer.offeredAt))}</span>`,
      `<span class="mono">${escapeHtml(formatTime(offer.expiresAt))}</span>`,
      `<span class="mono">${escapeHtml(formatTime(offer.respondedAt))}</span>`,
    ]),
    "Chưa có lời mời nào.",
  );

  el("slotReleases").innerHTML = table(
    ["Khung giờ", "Lý do", "Kết quả", "Lúc"],
    releases.map((item) => [
      `${escapeHtml(item.doctorName)}<br><span class="mono">${escapeHtml(item.date)} ${escapeHtml(item.startTime)}–${escapeHtml(item.endTime)}</span>`,
      escapeHtml(REASON_LABELS[item.reason] || item.reason),
      `<span class="${item.outcome === "no_candidate" ? "wl-alert" : ""}">${escapeHtml(OUTCOME_LABELS[item.outcome])}</span>`,
      `<span class="mono">${escapeHtml(formatTime(item.createdAt))}</span>`,
    ]),
    "Chưa có khung giờ nào được giải phóng.",
  );
}

export async function addToWaitlist(event) {
  event.preventDefault();
  const doctorId = el("waitDoctor").value;
  await api("/api/waitlist", {
    method: "POST",
    body: JSON.stringify({
      patientId: Number(el("waitPatient").value),
      specializationId: Number(el("waitSpecialization").value),
      doctorId: doctorId ? Number(doctorId) : null,
      priority: el("waitPriority").value,
    }),
  });
  toast("Đã thêm vào danh sách chờ");
  await loadWaitlist();
}
