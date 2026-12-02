const { query } = require("../db/pool");

// Danh sách rút gọn cho nhân viên chọn khi thêm vào danh sách chờ (API-03, R-19).
async function listBrief() {
  return query("select id, name from patients order by name");
}

async function existsById(id) {
  const rows = await query("select 1 from patients where id = $1", [id]);
  return rows.length > 0;
}

module.exports = { listBrief, existsById };
