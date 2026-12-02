// Thẻ "Lời mời khám" của bệnh nhân (FR-017; US-01, US-02, US-03 — T025, T032).
import { state } from "../state.js";
import { api, el, escapeHtml, toast, updateMetric } from "../api.js";
import { onClick, renderRail } from "../ui.js";

const OFFER_LABELS = {
  pending: ["chip--pending", "Đang chờ bạn phản hồi"],
  accepted: ["chip--done", "Đã chấp nhận"],
  declined: ["chip--off", "Đã từ chối"],
  expired: ["chip--off", "Đã hết hạn"],
  withdrawn: ["chip--busy", "Đã rút (khung giờ không còn trống)"],
};

let countdownTimer = null;
// Độ lệch đồng hồ máy người dùng so với máy chủ: đếm ngược theo giờ máy chủ (DA-04).
let clockSkewMs = 0;

function offerChip(status) {
  const [css, text] = OFFER_LABELS[status] || ["chip--plain", status];
  return `<span class="chip ${css}">${escapeHtml(text)}</span>`;
}

function formatRemaining(ms) {
  if (ms <= 0) return "Hết hạn";
  const total = Math.floor(ms / 1000);
  const minutes = Math.floor(total / 60);
  const seconds = String(total % 60).padStart(2, "0");
  return `Còn ${minutes}:${seconds}`;
}

function tickCountdowns() {
  document.querySelectorAll("[data-expires]").forEach((node) => {
    const remaining = Date.parse(node.dataset.expires) - (Date.now() + clockSkewMs);
    node.textContent = formatRemaining(remaining);
    node.classList.toggle("is-late", remaining <= 60_000);
    const card = node.closest(".rail-card");
    if (remaining <= 0 && card) {
      card.querySelectorAll("button").forEach((button) => (button.disabled = true));
    }
  });
}

export async function loadMyOffers() {
  if (state.user.role !== "patient") return;

  const offers = await api("/api/my-offers");
  if (offers.length) clockSkewMs = Date.parse(offers[0].serverNow) - Date.now();
  const pending = offers.filter((offer) => offer.status === "pending");
  updateMetric("myOfferMetric", pending.length);

  const items = offers.map((offer) => ({ ...offer.slot, offer }));
  const list = el("myOffers");
  renderRail(list, items, {
    emptyText: "Chưa có lời mời nào. Khi có khung giờ phù hợp trống, lời mời sẽ hiện ở đây.",
    row: ({ offer, doctorName, specialization, room }) => ({
      state: offer.status === "pending" ? "is-pending" : offer.status === "accepted" ? "is-done" : "is-off",
      body: `
        <span class="rail-main">
          <span class="rail-title">${escapeHtml(doctorName)}</span>
          <span class="rail-meta">${escapeHtml(specialization)} · Phòng ${escapeHtml(room)}</span>
          ${
            offer.status === "pending"
              ? `<span class="offer-countdown mono" data-expires="${escapeHtml(offer.expiresAt)}"></span>`
              : ""
          }
        </span>
        <span class="rail-actions">
          ${offerChip(offer.status)}
          ${
            offer.status === "pending"
              ? `
                <select class="offer-type" data-type-for="${escapeHtml(offer.id)}" aria-label="Hình thức khám">
                  <option value="in_person">Khám trực tiếp</option>
                  <option value="online">Tư vấn online</option>
                </select>
                <button class="btn btn--primary btn--sm" data-accept="${escapeHtml(offer.id)}">Chấp nhận</button>
                <button class="btn btn--quiet btn--sm" data-decline="${escapeHtml(offer.id)}">Từ chối</button>
              `
              : ""
          }
        </span>
      `,
    }),
  });

  onClick(list, "[data-accept]", (button) => {
    const id = Number(button.dataset.accept);
    const type = list.querySelector(`[data-type-for="${id}"]`).value;
    return respond(id, "accept", { type });
  });
  onClick(list, "[data-decline]", (button) => respond(Number(button.dataset.decline), "decline", {}));

  window.clearInterval(countdownTimer);
  tickCountdowns();
  if (pending.length) countdownTimer = window.setInterval(tickCountdowns, 1000);
}

async function respond(id, action, payload) {
  await api(`/api/offers/${id}/${action}`, { method: "POST", body: JSON.stringify(payload) });
  toast(action === "accept" ? "Đã nhận lịch khám — xem ở “Lịch của tôi”" : "Đã từ chối lời mời");
  window.dispatchEvent(new CustomEvent("medbook:reload"));
}
