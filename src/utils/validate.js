const { httpError } = require("../errors");

function toInt(value, fallback = null) {
  const number = Number.parseInt(value, 10);
  return Number.isFinite(number) ? number : fallback;
}

function required(value, name) {
  if (value === undefined || value === null || value === "") {
    throw httpError(400, `Thiếu ${name}`);
  }
  return value;
}

// Id cho endpoint mới: chỉ chấp nhận chuỗi số nguyên dương (tránh HT-GAP-11, FR-015).
function toStrictId(value, label) {
  const text = String(value ?? "").trim();
  if (!/^\d+$/.test(text) || Number(text) <= 0 || Number(text) > 2147483647) {
    throw httpError(400, `${label} không hợp lệ`);
  }
  return Number(text);
}

module.exports = { toInt, required, toStrictId };
