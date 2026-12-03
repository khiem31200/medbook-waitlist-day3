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

/* ═════════════════════  Helper cho luồng phản hồi  ═════════════════════ */

/** Tạo slot tương lai, đưa các bệnh nhân vào danh sách chờ (ưu tiên giảm dần), mời người đầu. */
async function makeOffer(patientIds = [1], slotOptions = {}) {
  const slot = await createSlot(slotOptions);
  const priorities = ["urgent", "high", "normal"];
  for (let i = 0; i < patientIds.length; i += 1) {
    await addWaiting(patientIds[i], { priority: priorities[Math.min(i, 2)] });
  }
  await release(slot);
  await offerService.processReleases();
  const offer = await pendingOffer(slot);
  assert.equal(offer.patient_id, patientIds[0]);
  return { slot, offerId: offer.id };
}

async function accept(patientId, offerId, payload = {}) {
  return post(`/api/offers/${offerId}/accept`, USER_OF_PATIENT[patientId], payload);
}

async function decline(patientId, offerId) {
  return post(`/api/offers/${offerId}/decline`, USER_OF_PATIENT[patientId], {});
}

async function offerStatus(offerId) {
  const { rows } = await pool.query("select status from slot_offers where id = $1", [offerId]);
  return rows[0].status;
}

async function slotStatus(slotId) {
  const { rows } = await pool.query("select status from slots where id = $1", [slotId]);
  return rows[0].status;
}

async function activeAppointments(slotId) {
  const { rows } = await pool.query(
    "select patient_id from appointments where slot_id = $1 and status in ('booked', 'confirmed')",
    [slotId],
  );
  return rows;
}

/* ═════════════════════  US-01 — kích hoạt qua luồng cũ  ═════════════════════ */

test("AC-01.1 hủy lịch ⇒ đúng một lời mời cho người chờ duy nhất, xem được bác sĩ/ngày/giờ/hạn", async () => {
  const slot = await createSlot();
  const appointmentId = await book(2, slot);
  await addWaiting(1, { priority: "urgent" });

  const cancel = await post(`/api/appointments/${appointmentId}/cancel`, USER_OF_PATIENT[2]);
  assert.equal(cancel.response.status, 200);
  assert.equal(cancel.body.data.status, "cancelled");
  await offerService.idle();

  const offers = await offersFor(slot);
  assert.equal(offers.length, 1);
  assert.equal(offers[0].patient_id, 1);
  assert.equal(offers[0].status, "pending");

  const mine = await request("/api/my-offers", { headers: headers(USER_OF_PATIENT[1]) });
  assert.equal(mine.response.status, 200);
  const card = mine.body.data[0];
  assert.equal(card.slot.doctorName, "BS. Phạm Mạnh Hùng");
  assert.equal(card.slot.date, FUTURE);
  assert.equal(card.slot.startTime, "08:30");
  assert.ok(Date.parse(card.expiresAt) > Date.parse(card.serverNow));
});

test("AC-01.10 hủy lịch không tồn tại ⇒ 404 như cũ, không có sự kiện/lời mời", async () => {
  await addWaiting(1, { priority: "urgent" });
  const { response, body } = await post("/api/appointments/9999/cancel", STAFF);
  assert.equal(response.status, 404);
  assert.equal(body.error, "Không tìm thấy lịch hẹn");
  await offerService.idle();
  const { rows } = await pool.query("select count(*)::int as n from slot_release_events");
  assert.equal(rows[0].n, 0);
});

test("AC-01.15 nhân viên mở lại slot đã chặn (booked → available) ⇒ sự kiện reopen và lời mời", async () => {
  const slot = await createSlot();
  await addWaiting(1, { priority: "urgent" });
  const block = await request(`/api/slots/${slot}`, {
    method: "PUT",
    headers: headers(STAFF),
    body: JSON.stringify({ status: "booked" }),
  });
  assert.equal(block.response.status, 200);
  const reopen = await request(`/api/slots/${slot}`, {
    method: "PUT",
    headers: headers(STAFF),
    body: JSON.stringify({ status: "available" }),
  });
  assert.equal(reopen.response.status, 200);
  assert.equal(reopen.body.data.status, "available");
  await offerService.idle();

  const { rows } = await pool.query("select reason, outcome from slot_release_events where slot_id = $1", [slot]);
  assert.deepEqual(rows, [{ reason: "reopen", outcome: "offered" }]);
  assert.equal((await pendingOffer(slot)).patient_id, 1);
});

test("AC-01.16 Engine tắt ⇒ hủy lịch như cũ, sự kiện được ghi nhưng không có lời mời", async () => {
  process.env.OFFER_ENGINE_ENABLED = "false";
  const slot = await createSlot();
  const appointmentId = await book(2, slot);
  await addWaiting(1, { priority: "urgent" });

  const cancel = await post(`/api/appointments/${appointmentId}/cancel`, USER_OF_PATIENT[2]);
  assert.equal(cancel.response.status, 200);
  assert.equal(cancel.body.data.status, "cancelled");
  await offerService.idle();
  await offerService.processReleases();

  const { rows } = await pool.query("select reason, processed_at from slot_release_events where slot_id = $1", [slot]);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].reason, "cancel");
  assert.equal(rows[0].processed_at, null);
  assert.equal((await offersFor(slot)).length, 0);
});

/* ═════════════════════  US-02 — chấp nhận  ═════════════════════ */

test("AC-02.1 chấp nhận lời mời còn hạn ⇒ lịch booked, slot booked, lời mời accepted, mục chờ fulfilled", async () => {
  const { slot, offerId } = await makeOffer([1]);
  const { response, body } = await accept(1, offerId, { type: "online" });
  assert.equal(response.status, 200);
  assert.equal(body.data.slotId, slot);
  assert.equal(body.data.patientId, 1);
  assert.equal(body.data.status, "booked");
  assert.equal(body.data.type, "online");

  assert.equal(await slotStatus(slot), "booked");
  const { rows } = await pool.query("select status, appointment_id from slot_offers where id = $1", [offerId]);
  assert.equal(rows[0].status, "accepted");
  assert.equal(rows[0].appointment_id, body.data.id);
  const entry = await pool.query("select status from waitlist_entries where patient_id = 1");
  assert.equal(entry.rows[0].status, "fulfilled");
});

test("AC-02.2 chấp nhận lần hai ⇒ 409, không có lịch thứ hai (mặc định in_person ở lần đầu)", async () => {
  const { slot, offerId } = await makeOffer([1]);
  const first = await accept(1, offerId);
  assert.equal(first.response.status, 200);
  assert.equal(first.body.data.type, "in_person");
  const second = await accept(1, offerId);
  assert.equal(second.response.status, 409);
  assert.equal(second.body.error, "Lời mời đã được xử lý");
  assert.equal((await activeAppointments(slot)).length, 1);
});

test("AC-02.3 chấp nhận lời mời đã từ chối ⇒ 409, không tạo lịch", async () => {
  const { slot, offerId } = await makeOffer([1]);
  assert.equal((await decline(1, offerId)).response.status, 200);
  await offerService.idle();
  const { response, body } = await accept(1, offerId);
  assert.equal(response.status, 409);
  assert.equal(body.error, "Lời mời đã được xử lý");
  assert.equal((await activeAppointments(slot)).length, 0);
});

test("AC-02.4 chấp nhận khi đã quá hạn ⇒ 409 hết hạn, không tạo lịch, trạng thái lời mời không đổi bởi accept", async () => {
  const { slot, offerId } = await makeOffer([1]);
  await pool.query("update slot_offers set expires_at = now() - interval '1 second' where id = $1", [offerId]);
  const { response, body } = await accept(1, offerId);
  assert.equal(response.status, 409);
  assert.equal(body.error, "Lời mời đã hết hạn");
  assert.equal((await activeAppointments(slot)).length, 0);
  assert.equal(await offerStatus(offerId), "pending");
});

test("AC-02.5 slot đã bị người khác đặt ⇒ 409 không còn trống, lời mời withdrawn, lịch hiện có giữ nguyên", async () => {
  const { slot, offerId } = await makeOffer([1]);
  await book(2, slot);
  const { response, body } = await accept(1, offerId);
  assert.equal(response.status, 409);
  assert.equal(body.error, "Khung giờ không còn trống");
  assert.equal(await offerStatus(offerId), "withdrawn");
  assert.deepEqual(await activeAppointments(slot), [{ patient_id: 2 }]);
});

test("AC-02.6 bệnh nhân đã có lịch trùng giờ ⇒ 409, không tạo lịch, lời mời vẫn pending", async () => {
  const { slot, offerId } = await makeOffer([1]);
  const other = await createSlot({ doctorId: 4, startTime: "08:45", endTime: "09:15" });
  await book(1, other);
  const { response, body } = await accept(1, offerId);
  assert.equal(response.status, 409);
  assert.equal(body.error, "Bạn đã có lịch hẹn trùng giờ");
  assert.equal((await activeAppointments(slot)).length, 0);
  assert.equal(await offerStatus(offerId), "pending");
});

test("AC-02.7 chấp nhận và đặt trực tiếp đồng thời ⇒ đúng một thành công, một lịch hoạt động, không 500", async () => {
  for (let round = 0; round < 5; round += 1) {
    await offerService.idle();
    await migrateAndSeed({ reset: true });
    const { slot, offerId } = await makeOffer([1]);
    const [acceptResult, bookResult] = await Promise.all([
      accept(1, offerId),
      post("/api/appointments", USER_OF_PATIENT[2], { slotId: slot }),
    ]);
    const statuses = [acceptResult.response.status, bookResult.response.status];
    assert.ok(!statuses.includes(500), `round ${round}: ${statuses}`);
    const successes = statuses.filter((status) => status === 200 || status === 201);
    assert.equal(successes.length, 1, `round ${round}: ${statuses}`);
    assert.equal((await activeAppointments(slot)).length, 1);
  }
});

test("AC-02.8 bệnh nhân khác chấp nhận lời mời không phải của mình ⇒ 403, dữ liệu không đổi", async () => {
  const { slot, offerId } = await makeOffer([1]);
  const { response, body } = await accept(2, offerId);
  assert.equal(response.status, 403);
  assert.equal(body.error, "Không đủ quyền");
  assert.equal(await offerStatus(offerId), "pending");
  assert.equal(await slotStatus(slot), "available");
});

test("AC-02.9 mã lời mời sai/không tồn tại, hình thức khám lạ ⇒ lỗi tiếng Việt, không lộ SQL", async () => {
  const { offerId } = await makeOffer([1]);
  const notNumber = await post("/api/offers/abc/accept", USER_OF_PATIENT[1]);
  assert.equal(notNumber.response.status, 400);
  assert.equal(notNumber.body.error, "Mã lời mời không hợp lệ");

  const missing = await post("/api/offers/99999/accept", USER_OF_PATIENT[1]);
  assert.equal(missing.response.status, 404);
  assert.equal(missing.body.error, "Không tìm thấy lời mời");

  const badType = await accept(1, offerId, { type: "vip" });
  assert.equal(badType.response.status, 400);
  assert.equal(badType.body.error, "Hình thức khám không hợp lệ");
  assert.equal(await offerStatus(offerId), "pending");
});

test("AC-02.10 lỗi giữa giao dịch (dữ liệu lệch ⇒ vi phạm unique index) ⇒ 409, rollback toàn bộ", async () => {
  const { slot, offerId } = await makeOffer([1]);
  // Fixture dữ liệu lệch: slot vẫn 'available' nhưng đã có lịch hoạt động của bệnh nhân 3.
  await pool.query("insert into appointments (patient_id, slot_id, status) values (3, $1, 'booked')", [slot]);
  const { response, body } = await accept(1, offerId);
  assert.equal(response.status, 409);
  assert.equal(body.error, "Khung giờ đã được đặt");
  assert.equal(await offerStatus(offerId), "pending");
  assert.equal(await slotStatus(slot), "available");
  assert.deepEqual(await activeAppointments(slot), [{ patient_id: 3 }]);
});

test("AC-02.11 bệnh nhân đã chấp nhận (mục chờ fulfilled) ⇒ không được mời slot khác", async () => {
  const { offerId } = await makeOffer([1]);
  assert.equal((await accept(1, offerId)).response.status, 200);
  const other = await createSlot({ startTime: "14:00", endTime: "14:30" });
  await release(other);
  await offerService.processReleases();
  assert.equal((await offersFor(other)).length, 0);
  assert.equal(await lastOutcome(other), "no_candidate");
});

test("AC-02.12 (CR-01) chấp nhận một lời mời ⇒ lời mời pending khác của cùng mục chờ bị rút, slot đó mời người kế tiếp", async () => {
  const slotA = await createSlot({ startTime: "08:30", endTime: "09:00" });
  const slotB = await createSlot({ startTime: "14:00", endTime: "14:30" });
  await addWaiting(1, { priority: "urgent" });
  await addWaiting(2, { priority: "normal" });
  await release(slotA);
  await release(slotB);
  await offerService.processReleases();
  const offerA = await pendingOffer(slotA);
  const offerB = await pendingOffer(slotB);
  // DA-07: hai lời mời không trùng giờ cho cùng bệnh nhân là hợp lệ.
  assert.equal(offerA.patient_id, 1);
  assert.equal(offerB.patient_id, 1);

  assert.equal((await accept(1, offerA.id)).response.status, 200);
  await offerService.idle();
  await offerService.processReleases();

  const second = await accept(1, offerB.id);
  assert.equal(second.response.status, 409);
  assert.equal(await offerStatus(offerB.id), "withdrawn");
  const { rows } = await pool.query(
    `select count(*)::int as n from appointments
     where patient_id = 1 and slot_id = any($1) and status in ('booked','confirmed')`,
    [[slotA, slotB]],
  );
  assert.equal(rows[0].n, 1);
  assert.equal((await pendingOffer(slotB)).patient_id, 2);
});

test("AC-02.12 (CR-01) cùng bệnh nhân chấp nhận đồng thời 2 lời mời của một mục chờ ⇒ đúng 1 thành công, không 500", async () => {
  for (let round = 0; round < 5; round += 1) {
    await offerService.idle();
    await migrateAndSeed({ reset: true });
    const slotA = await createSlot({ startTime: "08:30", endTime: "09:00" });
    const slotB = await createSlot({ startTime: "14:00", endTime: "14:30" });
    await addWaiting(1, { priority: "urgent" });
    await release(slotA);
    await release(slotB);
    await offerService.processReleases();
    const [a, b] = [await pendingOffer(slotA), await pendingOffer(slotB)];
    const results = await Promise.all([accept(1, a.id), accept(1, b.id)]);
    const statuses = results.map((r) => r.response.status).sort();
    assert.deepEqual(statuses, [200, 409], `round ${round}`);
    const { rows } = await pool.query(
      `select count(*)::int as n from appointments
       where patient_id = 1 and slot_id = any($1) and status in ('booked','confirmed')`,
      [[slotA, slotB]],
    );
    assert.equal(rows[0].n, 1, `round ${round}`);
  }
});

test("AC-08.5 bệnh nhân chỉ thấy lời mời của mình, không thấy mức ưu tiên/vị trí, có serverNow", async () => {
  await makeOffer([1]);
  const mine = await request("/api/my-offers", { headers: headers(USER_OF_PATIENT[1]) });
  assert.equal(mine.response.status, 200);
  assert.equal(mine.body.data.length, 1);
  const card = mine.body.data[0];
  assert.equal(card.priority, undefined);
  assert.equal(card.position, undefined);
  assert.equal(card.waitlistEntryId, undefined);
  assert.ok(card.serverNow);
  assert.ok(card.expiresAt);

  const others = await request("/api/my-offers", { headers: headers(USER_OF_PATIENT[2]) });
  assert.deepEqual(others.body.data, []);

  const staff = await request("/api/my-offers", { headers: headers(STAFF) });
  assert.equal(staff.response.status, 403);
});

/* ═════════════════════  US-07 — từ chối & chuyển lượt  ═════════════════════ */

test("AC-07.1 từ chối ⇒ lời mời declined, người kế tiếp nhận lời mời mới hạn X phút", async () => {
  const { slot, offerId } = await makeOffer([1, 2]);
  const { response, body } = await decline(1, offerId);
  assert.equal(response.status, 200);
  assert.equal(body.data.status, "declined");
  await offerService.idle();

  const next = await pendingOffer(slot);
  assert.equal(next.patient_id, 2);
  const { rows } = await pool.query(
    "select expires_at > now() + interval '14 minutes' as fresh from slot_offers where id = $1",
    [next.id],
  );
  assert.equal(rows[0].fresh, true);
});

test("AC-07.3 người kế tiếp có lịch trùng giờ ⇒ bỏ qua, người sau nữa được mời", async () => {
  const { slot, offerId } = await makeOffer([1, 2, 3]);
  const other = await createSlot({ doctorId: 4, startTime: "08:30", endTime: "09:00" });
  await book(2, other);
  await decline(1, offerId);
  await offerService.idle();
  assert.equal((await pendingOffer(slot)).patient_id, 3);
});

test("AC-07.4 ứng viên cuối từ chối ⇒ không còn lời mời, slot available, đặt trực tiếp được", async () => {
  const { slot, offerId } = await makeOffer([1]);
  await decline(1, offerId);
  await offerService.idle();
  assert.equal(await pendingOffer(slot), null);
  assert.equal(await lastOutcome(slot), "no_candidate");
  assert.equal(await slotStatus(slot), "available");
  const direct = await post("/api/appointments", USER_OF_PATIENT[2], { slotId: slot });
  assert.equal(direct.response.status, 201);
});

test("AC-07.9 người đã từ chối slot S vẫn được xét cho slot phù hợp khác", async () => {
  const { offerId } = await makeOffer([1]);
  await decline(1, offerId);
  await offerService.idle();
  const other = await createSlot({ startTime: "10:00", endTime: "10:30" });
  await release(other);
  await offerService.processReleases();
  assert.equal((await pendingOffer(other)).patient_id, 1);
});

test("AC-07.10 bệnh nhân khác từ chối lời mời không phải của mình ⇒ 403, không chuyển lượt", async () => {
  const { slot, offerId } = await makeOffer([1, 2]);
  const { response, body } = await decline(2, offerId);
  assert.equal(response.status, 403);
  assert.equal(body.error, "Không đủ quyền");
  await offerService.idle();
  assert.equal(await offerStatus(offerId), "pending");
  assert.equal((await offersFor(slot)).length, 1);
});

test("AC-07.11 từ chối lời mời đã xử lý ⇒ 409, trạng thái không đổi, không tạo lời mời mới", async () => {
  const { slot, offerId } = await makeOffer([1, 2]);
  assert.equal((await accept(1, offerId)).response.status, 200);
  const { response, body } = await decline(1, offerId);
  assert.equal(response.status, 409);
  assert.equal(body.error, "Lời mời đã được xử lý");
  await offerService.idle();
  assert.equal(await offerStatus(offerId), "accepted");
  assert.equal((await offersFor(slot)).length, 1);
});

/* ═════════════════════  US-07 — hết hạn (sweeper)  ═════════════════════ */

async function expireNow(offerId) {
  await pool.query("update slot_offers set expires_at = now() - interval '1 second' where id = $1", [offerId]);
}

test("AC-07.2 quá hạn không phản hồi ⇒ sweeper đánh dấu expired và mời người kế tiếp", async () => {
  const { slot, offerId } = await makeOffer([1, 2]);
  await expireNow(offerId);
  const result = await offerService.runCycle();
  assert.equal(result.expired, 1);
  assert.equal(await offerStatus(offerId), "expired");
  assert.equal((await pendingOffer(slot)).patient_id, 2);
  const { rows } = await pool.query(
    "select reason, outcome from slot_release_events where slot_id = $1 order by id",
    [slot],
  );
  assert.deepEqual(rows.at(-1), { reason: "expired", outcome: "offered" });
});

test("AC-07.5 slot đã bị chặn/đặt ⇒ người kế tiếp không được mời (cả khi rút lẫn khi hết hạn)", async () => {
  // (a) Nhân viên chặn giờ khi lời mời đang chờ ⇒ sweeper rút lời mời, không mời P2.
  const first = await makeOffer([1, 2]);
  const block = await request(`/api/slots/${first.slot}`, {
    method: "PUT",
    headers: headers(STAFF),
    body: JSON.stringify({ status: "booked" }),
  });
  assert.equal(block.response.status, 200);
  await offerService.idle();
  const result = await offerService.runCycle();
  assert.equal(result.withdrawn, 1);
  assert.equal(await offerStatus(first.offerId), "withdrawn");
  assert.equal(await pendingOffer(first.slot), null);

  // (b) Slot đã có người đặt và lời mời hết hạn ⇒ sự kiện expired bị skipped.
  await offerService.idle();
  await migrateAndSeed({ reset: true });
  const second = await makeOffer([1, 2]);
  await book(3, second.slot);
  await expireNow(second.offerId);
  await offerService.runCycle();
  assert.equal(await pendingOffer(second.slot), null);
  assert.equal((await offersFor(second.slot)).filter((o) => o.patient_id === 2).length, 0);
});

test("AC-07.6 chấp nhận đồng thời với sweeper lúc tới hạn ⇒ lời mời có đúng một kết quả cuối", async () => {
  for (let round = 0; round < 5; round += 1) {
    await offerService.idle();
    await migrateAndSeed({ reset: true });
    const { slot, offerId } = await makeOffer([1, 2]);
    await pool.query("update slot_offers set expires_at = now() + interval '40 milliseconds' where id = $1", [
      offerId,
    ]);
    await new Promise((resolve) => setTimeout(resolve, 35));
    const [acceptResult] = await Promise.all([accept(1, offerId), offerService.runCycle()]);
    await offerService.runCycle();

    const status = await offerStatus(offerId);
    const p1Booked = (await activeAppointments(slot)).some((a) => a.patient_id === 1);
    const p2Pending = (await pendingOffer(slot))?.patient_id === 2;
    assert.ok(!acceptResult.response.status.toString().startsWith("5"), `round ${round}`);
    if (status === "accepted") {
      assert.equal(acceptResult.response.status, 200);
      assert.equal(p1Booked, true);
      assert.equal(p2Pending, false, `round ${round}: vừa có lịch P1 vừa mời P2`);
    } else {
      assert.equal(status, "expired", `round ${round}`);
      assert.equal(acceptResult.response.status, 409);
      assert.equal(p1Booked, false);
    }
  }
});

test("AC-07.7 xử lý hết hạn chạy hai lần song song ⇒ chỉ một lời mời cho người kế tiếp", async () => {
  const { slot, offerId } = await makeOffer([1, 2, 3]);
  await expireNow(offerId);
  await Promise.all([offerService.runCycle(), offerService.runCycle(), offerService.processReleases()]);
  await offerService.runCycle();
  const offers = await offersFor(slot);
  assert.equal(offers.filter((o) => o.status === "pending").length, 1);
  assert.equal(offers.filter((o) => o.patient_id === 2).length, 1);
  assert.equal(offers.length, 2);
});

test("AC-07.8 sau khởi động lại, lần quét đầu vẫn xử lý lời mời quá hạn (trạng thái nằm trong DB)", async () => {
  const { slot, offerId } = await makeOffer([1, 2]);
  await expireNow(offerId);
  // Mô phỏng tiến trình mới: sweeper không có trạng thái nào trong bộ nhớ ngoài DB.
  const offerSweeper = require("../src/jobs/offerSweeper");
  await offerSweeper.runOnce();
  assert.equal(await offerStatus(offerId), "expired");
  assert.equal((await pendingOffer(slot)).patient_id, 2);
});

/* ═════════════════════  US-08/09 — nhân viên theo dõi  ═════════════════════ */

test("AC-08.1 nhân viên xem danh sách chờ theo thứ tự xét chọn, lọc được theo trạng thái", async () => {
  await addWaiting(1, { priority: "normal" });
  await addWaiting(2, { priority: "urgent", doctorId: 4 });
  await addWaiting(3, { priority: "high" });
  const list = await request("/api/waitlist?status=waiting", { headers: headers(STAFF) });
  assert.equal(list.response.status, 200);
  assert.deepEqual(
    list.body.data.map((e) => e.patientId),
    [2, 3, 1],
  );
  const first = list.body.data[0];
  assert.equal(first.patientName, "Trần Hà Linh");
  assert.equal(first.specialization, "Tim mạch");
  assert.equal(first.doctorName, "BS. Hoàng Anh Tuấn");
  assert.equal(first.priority, "urgent");
  assert.ok(first.createdAt);

  const fulfilled = await request("/api/waitlist?status=fulfilled", { headers: headers(STAFF) });
  assert.deepEqual(fulfilled.body.data, []);
  const bad = await request("/api/waitlist?status=xyz", { headers: headers(STAFF) });
  assert.equal(bad.response.status, 400);
});

test("AC-08.2 nhân viên xem lời mời kèm bệnh nhân, slot, trạng thái, thời điểm gửi/hết hạn/phản hồi", async () => {
  const { offerId } = await makeOffer([1, 2]);
  await decline(1, offerId);
  await offerService.idle();
  const all = await request("/api/offers", { headers: headers(STAFF) });
  assert.equal(all.response.status, 200);
  assert.equal(all.body.data.length, 2);
  const declined = all.body.data.find((o) => o.id === offerId);
  assert.equal(declined.status, "declined");
  assert.equal(declined.patientName, "Nguyễn Minh An");
  assert.equal(declined.doctorName, "BS. Phạm Mạnh Hùng");
  assert.ok(declined.offeredAt && declined.expiresAt && declined.respondedAt);

  const pending = await request("/api/offers?status=pending", { headers: headers(STAFF) });
  assert.deepEqual(pending.body.data.map((o) => o.patientName), ["Trần Hà Linh"]);
  const bad = await request("/api/offers?status=xyz", { headers: headers(STAFF) });
  assert.equal(bad.response.status, 400);
});

test("AC-08.3 nhân viên xem kết quả xử lý slot trống (lý do + kết quả, gồm no_candidate)", async () => {
  const slot = await createSlot();
  await release(slot, "cancel");
  await offerService.processReleases();
  const list = await request("/api/slot-releases?outcome=no_candidate", { headers: headers(STAFF) });
  assert.equal(list.response.status, 200);
  assert.equal(list.body.data.length, 1);
  assert.equal(list.body.data[0].slotId, slot);
  assert.equal(list.body.data[0].reason, "cancel");
  assert.equal(list.body.data[0].outcome, "no_candidate");
  assert.ok(list.body.data[0].processedAt);
  const bad = await request("/api/slot-releases?outcome=xyz", { headers: headers(STAFF) });
  assert.equal(bad.response.status, 400);
});

test("AC-08.4 bệnh nhân không truy cập được API của nhân viên", async () => {
  for (const path of ["/api/waitlist", "/api/patients", "/api/offers", "/api/slot-releases"]) {
    const { response, body } = await request(path, { headers: headers(USER_OF_PATIENT[1]) });
    assert.equal(response.status, 403, path);
    assert.equal(body.error, "Không đủ quyền");
  }
});

/* ═════════════════════  FR-019 — khởi động lại không ghi đè dữ liệu người dùng (DEF-01)  ═════════════════════ */

async function appointmentStatus(id) {
  const { rows } = await pool.query("select status from appointments where id = $1", [id]);
  return rows[0].status;
}

test("AC-07.12(a) (DEF-01) slot mẫu #2 đã được người khác đặt lại ⇒ seed chạy lại không lỗi, lịch mới giữ nguyên", async () => {
  // Seed: lịch #1 của An ở slot #2.
  assert.equal((await post("/api/appointments/1/cancel", USER_OF_PATIENT[1])).response.status, 200);
  await offerService.idle();
  const linh = await book(2, 2);

  // Khởi động lại = migrate + seed không reset (như server.start()).
  await migrateAndSeed();

  assert.equal(await appointmentStatus(1), "cancelled");
  assert.equal(await appointmentStatus(linh), "booked");
  assert.equal(await slotStatus(2), "booked");
  assert.deepEqual(await activeAppointments(2), [{ patient_id: 2 }]);
});

test("AC-07.12(b) (DEF-01) lịch mẫu #1 đã hủy, slot #2 có lời mời chờ ⇒ seed chạy lại giữ slot available và lời mời", async () => {
  await addWaiting(3, { priority: "urgent" });
  assert.equal((await post("/api/appointments/1/cancel", USER_OF_PATIENT[1])).response.status, 200);
  await offerService.idle();
  // Slot #2 là slot hôm nay — có thể đã quá giờ nên Engine bỏ qua; dựng lời mời trực tiếp để kiểm seed.
  const entry = (await pool.query("select id from waitlist_entries where patient_id = 3")).rows[0].id;
  if (!(await pendingOffer(2))) {
    await pool.query(
      `insert into slot_offers (slot_id, waitlist_entry_id, patient_id, expires_at)
       values (2, $1, 3, now() + interval '15 minutes')`,
      [entry],
    );
  }

  await migrateAndSeed();
  await offerService.runCycle();

  assert.equal(await appointmentStatus(1), "cancelled", "lịch mẫu đã hủy không được hồi sinh");
  assert.equal(await slotStatus(2), "available", "slot đã giải phóng không được bị chặn lại");
  assert.equal((await pendingOffer(2)).patient_id, 3, "lời mời đang chờ không bị rút");
});
