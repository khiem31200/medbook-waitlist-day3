// Sweeper định kỳ cho Offer Engine (FR-013; AC-07.2, AC-07.8).
// Chỉ khởi động trong server.start() — test không gọi start() nên không có timer chạy nền.
const offerService = require("../services/offerService");
const { getConfig } = require("../config");

let timer = null;
let running = false;

/** Một lần quét; bỏ qua nếu lần trước chưa xong (chống chạy chồng trong cùng tiến trình). */
async function runOnce() {
  if (running) return null;
  running = true;
  try {
    return await offerService.runCycle();
  } catch (error) {
    // Lỗi không được làm sập tiến trình; vòng sau sẽ thử lại vì trạng thái nằm trong DB.
    console.error("[offer-sweeper] lỗi:", error.message);
    return null;
  } finally {
    running = false;
  }
}

function start() {
  const config = getConfig();
  if (!config.offerEngineEnabled || timer) return false; // DA-06
  timer = setInterval(runOnce, config.offerSweepIntervalSeconds * 1000);
  timer.unref();
  // Chạy ngay một lần để xử lý tồn đọng sau khởi động lại (AC-07.8).
  runOnce();
  console.log(`[offer-sweeper] chạy mỗi ${config.offerSweepIntervalSeconds}s`);
  return true;
}

function stop() {
  if (timer) clearInterval(timer);
  timer = null;
}

module.exports = { start, stop, runOnce };
