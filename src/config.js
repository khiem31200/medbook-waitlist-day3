// Cấu hình tính năng danh sách chờ (spec FR-005, FR-009, FR-013; DA-04, DA-06).
// Đọc env mỗi lần gọi để test có thể bật/tắt Engine (AC-01.16).

function positiveInt(value, fallback) {
  const number = Number.parseInt(value, 10);
  return Number.isFinite(number) && number > 0 ? number : fallback;
}

function getConfig() {
  return {
    offerTtlMinutes: positiveInt(process.env.OFFER_TTL_MINUTES, 15),
    offerMinLeadMinutes: positiveInt(process.env.OFFER_MIN_LEAD_MINUTES, 30),
    offerSweepIntervalSeconds: positiveInt(process.env.OFFER_SWEEP_INTERVAL_SECONDS, 15),
    appTimezone: process.env.APP_TIMEZONE || "Asia/Ho_Chi_Minh",
    offerEngineEnabled: process.env.OFFER_ENGINE_ENABLED !== "false",
  };
}

module.exports = { getConfig };
