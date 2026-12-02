// Kiểm thử tính năng danh sách chờ — viết từ AC trong specs/001-waiting-list/spec.md (Nguyên tắc VIII).
// Mỗi test bắt đầu bằng mã AC. Engine được gọi trực tiếp để kết quả xác định.
const test = require("node:test");
const assert = require("node:assert/strict");
const { app, migrateAndSeed, pool } = require("../server");
const offerService = require("../src/services/offerService");

// Dữ liệu seed: user 2 = staff Mai; user 1,3,4,5,6 = bệnh nhân 1..5.
// Bác sĩ 1 (Hùng) & 4 (Tuấn) thuộc Tim mạch (chuyên khoa 1); bác sĩ 2 thuộc Da liễu (2).
const STAFF = 2;
const USER_OF_PATIENT = { 1: 1, 2: 3, 3: 4, 4: 5, 5: 6 };
const FUTURE = "2099-01-20";

let server;
let baseUrl;

function headers(userId) {
  return { "Content-Type": "application/json", "X-Demo-User-Id": String(userId) };
}

async function request(path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
  });
  const body = await response.json();
  return { response, body };
}

async function post(path, userId, payload = {}) {
  return request(path, { method: "POST", headers: headers(userId), body: JSON.stringify(payload) });
}

async function createSlot({ doctorId = 1, date = FUTURE, startTime = "08:30", endTime = "09:00" } = {}) {
  const { response, body } = await post("/api/slots", STAFF, { doctorId, date, startTime, endTime });
  assert.equal(response.status, 201);
  return body.data.id;
}

async function addWaiting(patientId, { specializationId = 1, doctorId, priority = "normal" } = {}) {
  const { response, body } = await post("/api/waitlist", STAFF, {
    patientId,
    specializationId,
    doctorId,
    priority,
  });
  assert.equal(response.status, 201, JSON.stringify(body));
  return body.data.id;
}

async function book(patientId, slotId) {
  const { response, body } = await post("/api/appointments", USER_OF_PATIENT[patientId], { slotId });
  assert.equal(response.status, 201, JSON.stringify(body));
  return body.data.id;
}

// Tạo sự kiện "slot trống" trực tiếp (như luồng hủy/mở lại sẽ ghi) — dùng cho test chọn ứng viên.
async function release(slotId, reason = "cancel") {
  await pool.query("insert into slot_release_events (slot_id, reason) values ($1, $2)", [slotId, reason]);
}

async function offersFor(slotId) {
  const { rows } = await pool.query(
    "select id, patient_id, status, waitlist_entry_id from slot_offers where slot_id = $1 order by id",
    [slotId],
  );
  return rows;
}

async function pendingOffer(slotId) {
  return (await offersFor(slotId)).find((offer) => offer.status === "pending") || null;
}

async function lastOutcome(slotId) {
  const { rows } = await pool.query(
    "select outcome from slot_release_events where slot_id = $1 order by id desc limit 1",
    [slotId],
  );
  return rows[0] ? rows[0].outcome : undefined;
}

/** Ngày/giờ địa phương (APP_TIMEZONE) lệch so với hiện tại `minutes` phút. */
async function localTime(minutes) {
  const { rows } = await pool.query(
    `select to_char(t, 'YYYY-MM-DD') as date, to_char(t, 'HH24:MI') as time,
            to_char(t + interval '5 minutes', 'HH24:MI') as "endTime"
     from (select (now() at time zone 'Asia/Ho_Chi_Minh') + make_interval(mins => $1) as t) x`,
    [minutes],
  );
  return rows[0];
}

test.before(async () => {
  await migrateAndSeed({ reset: true });
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.beforeEach(async () => {
  await offerService.idle();
  delete process.env.OFFER_ENGINE_ENABLED;
  await migrateAndSeed({ reset: true });
});

test.after(async () => {
  await offerService.idle();
  if (server) {
    await new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
  }
  await pool.end();
});

/* ═════════════════════  US-06 — nhân viên ghi nhận danh sách chờ  ═════════════════════ */

test("AC-06.1 nhân viên thêm bệnh nhân vào danh sách chờ", async () => {
  const { response, body } = await post("/api/waitlist", STAFF, {
    patientId: 1,
    specializationId: 1,
    doctorId: 4,
    priority: "urgent",
  });
  assert.equal(response.status, 201);
  assert.equal(body.data.patientId, 1);
  assert.equal(body.data.specializationId, 1);
  assert.equal(body.data.doctorId, 4);
  assert.equal(body.data.priority, "urgent");
  assert.equal(body.data.status, "waiting");
  assert.ok(body.data.createdAt);
});

test("AC-06.2 thiếu trường, priority sai, id không phải số nguyên ⇒ 400 tiếng Việt", async () => {
  const missing = await post("/api/waitlist", STAFF, { patientId: 1, specializationId: 1 });
  assert.equal(missing.response.status, 400);
  assert.equal(missing.body.error, "Thiếu priority");

  const badPriority = await post("/api/waitlist", STAFF, {
    patientId: 1,
    specializationId: 1,
    priority: "vip",
  });
  assert.equal(badPriority.response.status, 400);
  assert.equal(badPriority.body.error, "Mức ưu tiên không hợp lệ");

  const badId = await post("/api/waitlist", STAFF, {
    patientId: "1abc",
    specializationId: 1,
    priority: "high",
  });
  assert.equal(badId.response.status, 400);
  assert.equal(badId.body.error, "patientId không hợp lệ");
});

test("AC-06.3 bác sĩ sai chuyên khoa ⇒ 400; bệnh nhân/chuyên khoa/bác sĩ không tồn tại ⇒ 404", async () => {
  const wrongDoctor = await post("/api/waitlist", STAFF, {
    patientId: 1,
    specializationId: 1,
    doctorId: 2,
    priority: "high",
  });
  assert.equal(wrongDoctor.response.status, 400);
  assert.equal(wrongDoctor.body.error, "Bác sĩ không thuộc chuyên khoa đã chọn");

  const noPatient = await post("/api/waitlist", STAFF, { patientId: 999, specializationId: 1, priority: "high" });
  assert.equal(noPatient.response.status, 404);
  assert.equal(noPatient.body.error, "Không tìm thấy bệnh nhân");

  const noSpec = await post("/api/waitlist", STAFF, { patientId: 1, specializationId: 999, priority: "high" });
  assert.equal(noSpec.response.status, 404);
  assert.equal(noSpec.body.error, "Không tìm thấy chuyên khoa");

  const noDoctor = await post("/api/waitlist", STAFF, {
    patientId: 1,
    specializationId: 1,
    doctorId: 999,
    priority: "high",
  });
  assert.equal(noDoctor.response.status, 404);
  assert.equal(noDoctor.body.error, "Không tìm thấy bác sĩ");
});

test("AC-06.4 trùng mục chờ (kể cả đồng thời) ⇒ đúng 1 mục, còn lại 409", async () => {
  const payload = { patientId: 1, specializationId: 1, priority: "high" };
  const results = await Promise.all([
    post("/api/waitlist", STAFF, payload),
    post("/api/waitlist", STAFF, payload),
  ]);
  assert.deepEqual(results.map((r) => r.response.status).sort(), [201, 409]);
  const conflict = results.find((r) => r.response.status === 409);
  assert.equal(conflict.body.error, "Bệnh nhân đã có trong danh sách chờ cho nhu cầu này");

  const { rows } = await pool.query("select count(*)::int as n from waitlist_entries where patient_id = 1");
  assert.equal(rows[0].n, 1);
});

test("AC-06.5 bệnh nhân không được thêm vào danh sách chờ", async () => {
  const { response, body } = await post("/api/waitlist", 1, { patientId: 1, specializationId: 1, priority: "high" });
  assert.equal(response.status, 403);
  assert.equal(body.error, "Không đủ quyền");
});

/* ═════════════════════  US-01 — chọn ứng viên (Offer Engine)  ═════════════════════ */

test("AC-01.2 mức ưu tiên cao hơn được mời trước, dù đăng ký sau", async () => {
  const slot = await createSlot();
  await addWaiting(1, { priority: "normal" });
  await addWaiting(2, { priority: "urgent" });
  await release(slot);
  await offerService.processReleases();
  const offer = await pendingOffer(slot);
  assert.equal(offer.patient_id, 2);
  assert.equal((await offersFor(slot)).length, 1);
});

test("AC-01.3 cùng mức ưu tiên ⇒ người đăng ký trước được mời", async () => {
  const slot = await createSlot();
  await addWaiting(1, { priority: "high" });
  await addWaiting(2, { priority: "high" });
  await release(slot);
  await offerService.processReleases();
  assert.equal((await pendingOffer(slot)).patient_id, 1);
});

test("AC-01.4 hòa tuyệt đối (cùng mức, cùng thời điểm) ⇒ id mục chờ nhỏ hơn; lặp lại cho cùng kết quả", async () => {
  for (let round = 0; round < 2; round += 1) {
    await offerService.idle();
    await migrateAndSeed({ reset: true });
    const slot = await createSlot();
    await pool.query(
      `insert into waitlist_entries (id, patient_id, specialization_id, priority, created_by, created_at)
       values (20, 3, 1, 'high', 2, '2026-01-01T00:00:00Z'), (10, 2, 1, 'high', 2, '2026-01-01T00:00:00Z')`,
    );
    await release(slot);
    await offerService.processReleases();
    const offer = await pendingOffer(slot);
    assert.equal(offer.waitlist_entry_id, 10);
    assert.equal(offer.patient_id, 2);
  }
});

test("AC-01.5 chờ bác sĩ cụ thể khác ⇒ không được mời; chờ bất kỳ bác sĩ cùng chuyên khoa ⇒ được mời", async () => {
  const slot = await createSlot({ doctorId: 1 });
  await addWaiting(1, { doctorId: 4, priority: "urgent" });
  await addWaiting(2, { priority: "normal" });
  await release(slot);
  await offerService.processReleases();
  assert.equal((await pendingOffer(slot)).patient_id, 2);
});

test("AC-01.6 chỉ có người chờ chuyên khoa khác ⇒ không có lời mời, slot vẫn available, sự kiện no_candidate", async () => {
  const slot = await createSlot({ doctorId: 1 });
  await addWaiting(1, { specializationId: 2 });
  await release(slot);
  await offerService.processReleases();
  assert.equal((await offersFor(slot)).length, 0);
  assert.equal(await lastOutcome(slot), "no_candidate");
  const { rows } = await pool.query("select status from slots where id = $1", [slot]);
  assert.equal(rows[0].status, "available");
});

test("AC-01.7 ứng viên có lịch hoạt động giao giờ ⇒ bị bỏ qua, người kế tiếp được mời", async () => {
  const other = await createSlot({ doctorId: 4, startTime: "08:15", endTime: "08:45" });
  await book(1, other);
  const slot = await createSlot({ doctorId: 1, startTime: "08:30", endTime: "09:00" });
  await addWaiting(1, { priority: "urgent" });
  await addWaiting(2, { priority: "normal" });
  await release(slot);
  await offerService.processReleases();
  assert.equal((await pendingOffer(slot)).patient_id, 2);
});

test("AC-01.8 lịch liền kề (kết thúc đúng lúc slot bắt đầu) không tính là trùng", async () => {
  const before = await createSlot({ doctorId: 4, startTime: "08:00", endTime: "08:30" });
  await book(1, before);
  const slot = await createSlot({ doctorId: 1, startTime: "08:30", endTime: "09:00" });
  await addWaiting(1, { priority: "urgent" });
  await release(slot);
  await offerService.processReleases();
  assert.equal((await pendingOffer(slot)).patient_id, 1);
});

test("AC-01.9 slot còn dưới 30 phút hoặc đã qua ⇒ không mời (giờ hiểu theo APP_TIMEZONE)", async () => {
  await addWaiting(1, { priority: "urgent" });

  const soon = await localTime(10);
  const soonSlot = await createSlot({ date: soon.date, startTime: soon.time, endTime: soon.endTime });
  const past = await localTime(-120);
  const pastSlot = await createSlot({ date: past.date, startTime: past.time, endTime: past.endTime });
  // Đối chứng: còn 2 giờ theo giờ địa phương ⇒ được mời. Nếu code so sánh theo UTC
  // (lệch 7 giờ — HT-GAP-23) thì slot này bị coi là đã qua và test sẽ đỏ.
  const later = await localTime(120);
  const laterSlot = await createSlot({ date: later.date, startTime: later.time, endTime: later.endTime });

  await release(soonSlot);
  await release(pastSlot);
  await release(laterSlot);
  await offerService.processReleases();

  assert.equal((await offersFor(soonSlot)).length, 0);
  assert.equal(await lastOutcome(soonSlot), "skipped");
  assert.equal((await offersFor(pastSlot)).length, 0);
  assert.equal(await lastOutcome(pastSlot), "skipped");
  assert.equal((await pendingOffer(laterSlot)).patient_id, 1);
});

test("AC-01.11 người đã từ chối lời mời cho slot không được mời lại slot đó", async () => {
  const slot = await createSlot();
  const entry1 = await addWaiting(1, { priority: "urgent" });
  await addWaiting(2, { priority: "normal" });
  await pool.query(
    `insert into slot_offers (slot_id, waitlist_entry_id, patient_id, status, expires_at, responded_at)
     values ($1, $2, 1, 'declined', now(), now())`,
    [slot, entry1],
  );
  await release(slot, "declined");
  await offerService.processReleases();
  assert.equal((await pendingOffer(slot)).patient_id, 2);
});

test("AC-01.12 người đã để hết hạn lời mời cho slot không được mời lại slot đó", async () => {
  const slot = await createSlot();
  const entry1 = await addWaiting(1, { priority: "urgent" });
  await addWaiting(2, { priority: "normal" });
  await pool.query(
    `insert into slot_offers (slot_id, waitlist_entry_id, patient_id, status, expires_at, responded_at)
     values ($1, $2, 1, 'expired', now() - interval '1 minute', now())`,
    [slot, entry1],
  );
  await release(slot, "expired");
  await offerService.processReleases();
  assert.equal((await pendingOffer(slot)).patient_id, 2);
});

test("AC-01.13 slot đã được đặt trực tiếp trước khi Engine xử lý ⇒ không mời, lịch giữ nguyên", async () => {
  const slot = await createSlot();
  await addWaiting(1, { priority: "urgent" });
  await release(slot);
  const appointmentId = await book(2, slot);
  await offerService.processReleases();
  assert.equal((await offersFor(slot)).length, 0);
  assert.equal(await lastOutcome(slot), "skipped");
  const { rows } = await pool.query("select status from appointments where id = $1", [appointmentId]);
  assert.equal(rows[0].status, "booked");
});

test("AC-01.14 ứng viên đang có lời mời pending trùng giờ ⇒ không được mời slot thứ hai", async () => {
  const slotA = await createSlot({ doctorId: 4, startTime: "08:30", endTime: "09:00" });
  const slotB = await createSlot({ doctorId: 1, startTime: "08:30", endTime: "09:00" });
  await addWaiting(1, { priority: "urgent" });
  await addWaiting(2, { priority: "normal" });
  await release(slotA);
  await offerService.processReleases();
  assert.equal((await pendingOffer(slotA)).patient_id, 1);

  await release(slotB);
  await offerService.processReleases();
  assert.equal((await pendingOffer(slotB)).patient_id, 2);
});
