const { query } = require("../db/pool");

function offerSelect(where = "") {
  return `
    select
      o.id,
      o.status,
      o.slot_id as "slotId",
      o.waitlist_entry_id as "waitlistEntryId",
      o.patient_id as "patientId",
      p.name as "patientName",
      o.appointment_id as "appointmentId",
      to_char(o.offered_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as "offeredAt",
      to_char(o.expires_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as "expiresAt",
      to_char(o.responded_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as "respondedAt",
      to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as "serverNow",
      d.name as "doctorName",
      sp.name as specialization,
      d.room,
      to_char(s.date, 'YYYY-MM-DD') as date,
      to_char(s.start_time, 'HH24:MI') as "startTime",
      to_char(s.end_time, 'HH24:MI') as "endTime"
    from slot_offers o
    join patients p on p.id = o.patient_id
    join slots s on s.id = o.slot_id
    join doctors d on d.id = s.doctor_id
    join specializations sp on sp.id = d.specialization_id
    ${where}
    order by o.id desc
  `;
}

// expires_at tính bằng now() của DB (DA-04, FR-009).
async function create(client, { slotId, entryId, patientId, ttlMinutes }) {
  const result = await client.query(
    `insert into slot_offers (slot_id, waitlist_entry_id, patient_id, expires_at)
     values ($1, $2, $3, now() + make_interval(mins => $4))
     returning id`,
    [slotId, entryId, patientId, ttlMinutes],
  );
  return result.rows[0];
}

async function findById(id) {
  const rows = await query(
    `select id, slot_id as "slotId", waitlist_entry_id as "waitlistEntryId", patient_id as "patientId", status
     from slot_offers where id = $1`,
    [id],
  );
  return rows[0] || null;
}

async function findDetailedById(id) {
  const rows = await query(offerSelect("where o.id = $1"), [id]);
  return rows[0] || null;
}

// Khóa lời mời trong giao dịch; kèm cờ "còn hạn" tính bằng now() của DB (DA-11).
async function lockById(client, id) {
  const result = await client.query(
    `select id, slot_id as "slotId", waitlist_entry_id as "waitlistEntryId",
            patient_id as "patientId", status, (expires_at > now()) as "notExpired"
     from slot_offers where id = $1 for update`,
    [id],
  );
  return result.rows[0] || null;
}

async function hasPendingForSlot(client, slotId) {
  const result = await client.query(
    "select 1 from slot_offers where slot_id = $1 and status = 'pending' limit 1",
    [slotId],
  );
  return result.rowCount > 0;
}

// Mọi chuyển trạng thái đều có điều kiện nguồn 'pending' (Nguyên tắc V, AC-07.6).
async function markAccepted(client, id, appointmentId) {
  const result = await client.query(
    `update slot_offers set status = 'accepted', responded_at = now(), appointment_id = $2
     where id = $1 and status = 'pending' returning id`,
    [id, appointmentId],
  );
  return result.rows[0] || null;
}

async function markDeclined(client, id) {
  const result = await client.query(
    `update slot_offers set status = 'declined', responded_at = now()
     where id = $1 and status = 'pending' returning id, slot_id as "slotId"`,
    [id],
  );
  return result.rows[0] || null;
}

async function markWithdrawn(client, id) {
  const result = await client.query(
    `update slot_offers set status = 'withdrawn', responded_at = now()
     where id = $1 and status = 'pending' returning id`,
    [id],
  );
  return result.rows[0] || null;
}

// CR-01 / AC-02.12: rút các lời mời đang chờ khác của cùng mục chờ; trả về slot cần mời lại.
async function withdrawOtherPendingForEntry(client, entryId, exceptOfferId) {
  const result = await client.query(
    `update slot_offers set status = 'withdrawn', responded_at = now()
     where waitlist_entry_id = $1 and id <> $2 and status = 'pending'
     returning slot_id as "slotId"`,
    [entryId, exceptOfferId],
  );
  return result.rows.map((row) => row.slotId);
}

// AC-07.2: hết hạn + ghi sự kiện 'expired' trong cùng một câu lệnh (nguyên tử).
async function expireDueWithEvents() {
  const rows = await query(
    `with expired as (
       update slot_offers set status = 'expired', responded_at = now()
       where status = 'pending' and expires_at <= now()
       returning id, slot_id
     ), events as (
       insert into slot_release_events (slot_id, reason)
       select slot_id, 'expired' from expired
       returning id
     )
     select id from expired`,
  );
  return rows.length;
}

// BR-11 / AC-07.5: rút lời mời khi slot không còn trống.
async function withdrawStale() {
  const rows = await query(
    `update slot_offers o set status = 'withdrawn', responded_at = now()
     from slots s
     where s.id = o.slot_id and o.status = 'pending' and s.status <> 'available'
     returning o.id`,
  );
  return rows.length;
}

async function listByPatient(patientId) {
  return query(offerSelect("where o.patient_id = $1"), [patientId]);
}

async function listForStaff({ status } = {}) {
  const params = [];
  let where = "";
  if (status) {
    params.push(status);
    where = `where o.status = $${params.length}`;
  }
  return query(`${offerSelect(where)} limit 200`, params);
}

module.exports = {
  create,
  findById,
  findDetailedById,
  lockById,
  hasPendingForSlot,
  markAccepted,
  markDeclined,
  markWithdrawn,
  withdrawOtherPendingForEntry,
  expireDueWithEvents,
  withdrawStale,
  listByPatient,
  listForStaff,
};
