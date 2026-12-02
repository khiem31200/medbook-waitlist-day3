const { query } = require("../db/pool");

const PRIORITY_RANK = `case w.priority when 'urgent' then 3 when 'high' then 2 else 1 end`;

function entrySelect(where = "") {
  return `
    select
      w.id,
      w.patient_id as "patientId",
      p.name as "patientName",
      w.specialization_id as "specializationId",
      sp.name as specialization,
      w.doctor_id as "doctorId",
      d.name as "doctorName",
      w.priority,
      w.status,
      -- CR-02: ISO-8601 UTC; UI định dạng theo giờ địa phương (HT-GAP-23)
      to_char(w.created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as "createdAt"
    from waitlist_entries w
    join patients p on p.id = w.patient_id
    join specializations sp on sp.id = w.specialization_id
    left join doctors d on d.id = w.doctor_id
    ${where}
    order by w.status desc, ${PRIORITY_RANK} desc, w.created_at, w.id
  `;
}

async function create({ patientId, specializationId, doctorId, priority, createdBy }) {
  const rows = await query(
    `insert into waitlist_entries (patient_id, specialization_id, doctor_id, priority, created_by)
     values ($1, $2, $3, $4, $5)
     returning id`,
    [patientId, specializationId, doctorId, priority, createdBy],
  );
  return findDetailedById(rows[0].id);
}

async function findDetailedById(id) {
  const rows = await query(entrySelect("where w.id = $1"), [id]);
  return rows[0] || null;
}

async function listForStaff({ status } = {}) {
  const params = [];
  let where = "";
  if (status) {
    params.push(status);
    where = `where w.status = $${params.length}`;
  }
  return query(entrySelect(where), params);
}

/**
 * Chọn ứng viên tốt nhất cho một slot (BR-02, BR-03, BR-05, BR-07; FR-006, FR-007, FR-011).
 * slot: { id, doctorId, specializationId, date, startTime, endTime }
 * Trùng giờ = cùng ngày, start < other_end và end > other_start (nửa mở: liền kề không trùng).
 */
async function findBestCandidate(client, slot) {
  const result = await client.query(
    `select w.id, w.patient_id as "patientId"
     from waitlist_entries w
     where w.status = 'waiting'
       and w.specialization_id = $2
       and (w.doctor_id is null or w.doctor_id = $3)
       -- DA-08: mỗi (slot, mục chờ) chỉ được mời một lần
       and not exists (
         select 1 from slot_offers o
         where o.slot_id = $1 and o.waitlist_entry_id = w.id
       )
       -- BR-07: không có lịch hoạt động trùng giờ
       and not exists (
         select 1 from appointments a
         join slots s2 on s2.id = a.slot_id
         where a.patient_id = w.patient_id
           and a.status in ('booked', 'confirmed')
           and s2.date = $4 and s2.start_time < $6 and s2.end_time > $5
       )
       -- DA-07: không có lời mời đang chờ trùng giờ
       and not exists (
         select 1 from slot_offers o2
         join slots s3 on s3.id = o2.slot_id
         where o2.patient_id = w.patient_id
           and o2.status = 'pending'
           and s3.date = $4 and s3.start_time < $6 and s3.end_time > $5
       )
     order by ${PRIORITY_RANK} desc, w.created_at, w.id
     limit 1`,
    [slot.id, slot.specializationId, slot.doctorId, slot.date, slot.startTime, slot.endTime],
  );
  return result.rows[0] || null;
}

async function lockStatus(client, id) {
  const result = await client.query("select status from waitlist_entries where id = $1 for no key update", [id]);
  return result.rows[0] ? result.rows[0].status : null;
}

async function markFulfilled(client, id) {
  await client.query(
    "update waitlist_entries set status = 'fulfilled' where id = $1 and status = 'waiting'",
    [id],
  );
}

module.exports = {
  create,
  findDetailedById,
  listForStaff,
  findBestCandidate,
  lockStatus,
  markFulfilled,
};
