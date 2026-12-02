const { query } = require("../db/pool");

// Outbox "slot cần ứng viên" (FR-003, FR-004). Ghi trong giao dịch gây ra sự kiện.
async function create(client, slotId, reason) {
  await client.query(
    "insert into slot_release_events (slot_id, reason) values ($1, $2)",
    [slotId, reason],
  );
}

// Lấy một sự kiện chưa xử lý; skip locked để nhiều worker không xử lý trùng (AC-07.7).
async function lockNextPending(client) {
  const result = await client.query(
    `select id, slot_id as "slotId", reason
     from slot_release_events
     where processed_at is null
     order by id
     limit 1
     for update skip locked`,
  );
  return result.rows[0] || null;
}

async function markProcessed(client, id, outcome) {
  await client.query(
    "update slot_release_events set processed_at = now(), outcome = $2 where id = $1",
    [id, outcome],
  );
}

async function listForStaff({ outcome } = {}) {
  const params = [];
  const filters = [];
  if (outcome === "pending") {
    filters.push("e.processed_at is null");
  } else if (outcome) {
    params.push(outcome);
    filters.push(`e.outcome = $${params.length}`);
  }
  const where = filters.length ? `where ${filters.join(" and ")}` : "";
  return query(
    `select
       e.id,
       e.slot_id as "slotId",
       e.reason,
       e.outcome,
       -- CR-02: ISO-8601 UTC; UI định dạng theo giờ địa phương
       to_char(e.created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as "createdAt",
       to_char(e.processed_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as "processedAt",
       d.name as "doctorName",
       sp.name as specialization,
       to_char(s.date, 'YYYY-MM-DD') as date,
       to_char(s.start_time, 'HH24:MI') as "startTime",
       to_char(s.end_time, 'HH24:MI') as "endTime"
     from slot_release_events e
     join slots s on s.id = e.slot_id
     join doctors d on d.id = s.doctor_id
     join specializations sp on sp.id = d.specialization_id
     ${where}
     order by e.id desc
     limit 200`,
    params,
  );
}

module.exports = { create, lockNextPending, markProcessed, listForStaff };
