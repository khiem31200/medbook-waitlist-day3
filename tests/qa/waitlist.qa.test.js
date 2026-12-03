// QA — Integration & API test cho tính năng danh sách chờ (Activity 2).
// Khác bộ unit test: chạy `node server.js` thật trong tiến trình con (Engine + sweeper theo timer,
// migrate + seed lúc khởi động), gọi qua HTTP như client thật, không gọi Engine trực tiếp.
// Chạy: DATABASE_URL=... npm run test:qa
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { spawn } = require("node:child_process");
const { pool } = require("../../src/db/pool");
const { migrate } = require("../../src/db/migrate");
const { seed } = require("../../src/db/seed");

const ROOT = path.join(__dirname, "..", "..");
const STAFF = 2;
const USER_OF_PATIENT = { 1: 1, 2: 3, 3: 4, 4: 5, 5: 6 };
const FUTURE = "2099-01-20";
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let nextPort = 4400 + Math.floor(Math.random() * 300);

/* ───────────── Server thật ───────────── */

async function startServer(env = {}) {
  const port = nextPort++;
  const proc = spawn(process.execPath, ["server.js"], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(port), ...env },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let log = "";
  proc.stdout.on("data", (chunk) => (log += chunk));
  proc.stderr.on("data", (chunk) => (log += chunk));
  const exited = new Promise((resolve) => proc.once("exit", (code) => resolve(code)));
  let exitCode = null;
  exited.then((code) => (exitCode = code));
  let ready = false;
  for (let i = 0; i < 150 && exitCode === null; i += 1) {
    if (log.includes("MedBook đang chạy")) {
      ready = true;
      break;
    }
    await sleep(100);
  }
  return {
    proc,
    ready,
    exited,
    baseUrl: `http://127.0.0.1:${port}`,
    log: () => log,
    exitCode: () => exitCode,
  };
}

async function stopServer(server) {
  if (server && server.exitCode() === null) {
    server.proc.kill();
    await server.exited;
  }
}

async function resetDatabase() {
  await migrate();
  await seed({ reset: true });
}

/* ───────────── HTTP helper ───────────── */

function client(server) {
  async function call(method, urlPath, userId, body) {
    const response = await fetch(`${server.baseUrl}${urlPath}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(userId !== undefined ? { "X-Demo-User-Id": String(userId) } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const json = await response.json().catch(() => ({}));
    return { status: response.status, body: json };
  }
  return {
    get: (p, u) => call("GET", p, u),
    post: (p, u, b = {}) => call("POST", p, u, b),
    put: (p, u, b = {}) => call("PUT", p, u, b),
  };
}

async function waitFor(check, { timeoutMs = 5000, stepMs = 100 } = {}) {
  const deadline = Date.now() + timeoutMs;
  let last;
  while (Date.now() < deadline) {
    last = await check();
    if (last) return last;
    await sleep(stepMs);
  }
  return last;
}

async function createSlot(api, { doctorId = 1, date = FUTURE, startTime = "08:30", endTime = "09:00" } = {}) {
  const res = await api.post("/api/slots", STAFF, { doctorId, date, startTime, endTime });
  assert.equal(res.status, 201, JSON.stringify(res.body));
  return res.body.data.id;
}

async function addWaiting(api, patientId, priority = "normal", specializationId = 1) {
  const res = await api.post("/api/waitlist", STAFF, { patientId, specializationId, priority });
  assert.equal(res.status, 201, JSON.stringify(res.body));
  return res.body.data.id;
}

/** Bệnh nhân `patientId` đặt rồi hủy slot ⇒ slot được giải phóng qua luồng cũ. */
async function bookThenCancel(api, patientId, slotId, cancelBy) {
  const booked = await api.post("/api/appointments", USER_OF_PATIENT[patientId], { slotId });
  assert.equal(booked.status, 201, JSON.stringify(booked.body));
  const cancelled = await api.post(
    `/api/appointments/${booked.body.data.id}/cancel`,
    cancelBy ?? USER_OF_PATIENT[patientId],
  );
  assert.equal(cancelled.status, 200, JSON.stringify(cancelled.body));
  return cancelled.body.data;
}

async function pendingOfferOf(api, patientId, slotId) {
  const res = await api.get("/api/my-offers", USER_OF_PATIENT[patientId]);
  return res.body.data.find((o) => o.status === "pending" && (!slotId || o.slot.id === slotId)) || null;
}

async function localTime(minutes) {
  const { rows } = await pool.query(
    `select to_char(t, 'YYYY-MM-DD') as date, to_char(t, 'HH24:MI') as time,
            to_char(t + interval '5 minutes', 'HH24:MI') as "endTime"
     from (select (now() at time zone 'Asia/Ho_Chi_Minh') + make_interval(mins => $1) as t) x`,
    [minutes],
  );
  return rows[0];
}

test.after(async () => {
  await pool.end();
});

/* ═════════════════════  Integration — vòng đời đầy đủ trên server thật  ═════════════════════ */

test("QA-01 [E2E-API] vòng lặp: hủy → mời → chấp nhận → nhân viên xác nhận → nhân viên hủy → mời người kế tiếp", async () => {
  await resetDatabase();
  const server = await startServer();
  try {
    assert.ok(server.ready, server.log());
    const api = client(server);
    const slot = await createSlot(api);
    await addWaiting(api, 1, "urgent");
    await addWaiting(api, 3, "normal");

    await bookThenCancel(api, 2, slot);
    const offer = await waitFor(() => pendingOfferOf(api, 1, slot), { timeoutMs: 3000 });
    assert.ok(offer, "An phải nhận lời mời trong ≤ 3 s mà không cần gọi Engine thủ công (kick sau response)");

    const accepted = await api.post(`/api/offers/${offer.id}/accept`, USER_OF_PATIENT[1], { type: "online" });
    assert.equal(accepted.status, 200, JSON.stringify(accepted.body));
    const appointmentId = accepted.body.data.id;

    const mine = await api.get("/api/my-appointments", USER_OF_PATIENT[1]);
    assert.ok(mine.body.data.some((a) => a.id === appointmentId && a.type === "online" && a.status === "booked"));
    const staffView = await api.get(`/api/appointments?date=${FUTURE}`, STAFF);
    assert.ok(staffView.body.data.some((a) => a.id === appointmentId));

    const confirmed = await api.post(`/api/appointments/${appointmentId}/confirm`, STAFF);
    assert.equal(confirmed.status, 200);
    assert.equal(confirmed.body.data.status, "confirmed");

    const staffCancel = await api.post(`/api/appointments/${appointmentId}/cancel`, STAFF);
    assert.equal(staffCancel.status, 200);

    const next = await waitFor(() => pendingOfferOf(api, 3, slot), { timeoutMs: 3000 });
    assert.ok(next, "Huy (người kế tiếp) phải được mời sau khi nhân viên hủy lịch đã xác nhận");
    assert.equal(await pendingOfferOf(api, 1, slot), null, "An đã được đáp ứng — không được mời lại");

    const releases = await api.get("/api/slot-releases?outcome=offered", STAFF);
    assert.equal(releases.body.data.filter((r) => r.slotId === slot).length, 2);
  } finally {
    await stopServer(server);
  }
});

test("QA-02 [Integration] sweeper chạy thật theo timer: lời mời quá hạn ⇒ expired và mời người kế tiếp (CR-09, AC-07.2)", async () => {
  await resetDatabase();
  const server = await startServer({ OFFER_SWEEP_INTERVAL_SECONDS: "1" });
  try {
    assert.ok(server.ready, server.log());
    const api = client(server);
    const slot = await createSlot(api);
    await addWaiting(api, 1, "urgent");
    await addWaiting(api, 3, "normal");
    await bookThenCancel(api, 2, slot);
    const offer = await waitFor(() => pendingOfferOf(api, 1, slot), { timeoutMs: 3000 });
    assert.ok(offer);

    // Chỉ dời hạn về quá khứ; việc chuyển trạng thái phải do sweeper của server tự làm.
    await pool.query("update slot_offers set expires_at = now() - interval '1 second' where id = $1", [offer.id]);

    const next = await waitFor(() => pendingOfferOf(api, 3, slot), { timeoutMs: 5000 });
    assert.ok(next, "Sweeper phải mời người kế tiếp trong ≤ 5 s (chu kỳ 1 s)");
    const anOffers = await api.get("/api/my-offers", USER_OF_PATIENT[1]);
    assert.equal(anOffers.body.data.find((o) => o.id === offer.id).status, "expired");
  } finally {
    await stopServer(server);
  }
});

test("QA-03 [Integration] tắt Engine ⇒ không mời; bật lại ⇒ sự kiện tồn đọng được xử lý ngay khi khởi động (AC-01.16, AC-07.8)", async () => {
  await resetDatabase();
  let server = await startServer({ OFFER_ENGINE_ENABLED: "false" });
  let slot;
  try {
    assert.ok(server.ready, server.log());
    const api = client(server);
    slot = await createSlot(api);
    await addWaiting(api, 1, "urgent");
    const cancelled = await bookThenCancel(api, 2, slot);
    assert.equal(cancelled.status, "cancelled", "Hủy lịch vẫn hoạt động như cũ khi tắt Engine");
    await sleep(1500);
    assert.equal(await pendingOfferOf(api, 1, slot), null, "Không được tạo lời mời khi Engine tắt");
  } finally {
    await stopServer(server);
  }

  server = await startServer();
  try {
    assert.ok(server.ready, server.log());
    const api = client(server);
    const offer = await waitFor(() => pendingOfferOf(api, 1, slot), { timeoutMs: 3000 });
    assert.ok(offer, "Sau khi bật lại, sweeper chạy lần đầu lúc khởi động phải xử lý sự kiện tồn đọng");
  } finally {
    await stopServer(server);
  }
});

test("QA-04 [Integration] khởi động lại server sau khi slot mẫu đã được người khác đặt lại vẫn phải lên được (CR-03 / HT-GAP-01)", async () => {
  await resetDatabase();
  let server = await startServer();
  try {
    assert.ok(server.ready, server.log());
    const api = client(server);
    // Seed: lịch #1 của An ở slot #2. An hủy ⇒ slot #2 trống ⇒ Linh đặt lại slot #2.
    assert.equal((await api.post("/api/appointments/1/cancel", USER_OF_PATIENT[1])).status, 200);
    assert.equal((await api.post("/api/appointments", USER_OF_PATIENT[2], { slotId: 2 })).status, 201);
  } finally {
    await stopServer(server);
  }

  server = await startServer();
  try {
    assert.ok(
      server.ready,
      `Server không khởi động lại được (exit code ${server.exitCode()}). Log:\n${server.log().slice(-600)}`,
    );
    const health = await client(server).get("/health");
    assert.equal(health.status, 200);
  } finally {
    await stopServer(server);
  }
});

/* ═════════════════════  API — tranh chấp, biên, hồi quy, bảo mật  ═════════════════════ */

test("QA-05 [API] 5 yêu cầu đồng thời (1 chấp nhận + 4 đặt trực tiếp) ⇒ đúng 1 thành công, không 5xx — 3 vòng (BR-06)", async () => {
  for (let round = 0; round < 3; round += 1) {
    await resetDatabase();
    const server = await startServer();
    try {
      assert.ok(server.ready, server.log());
      const api = client(server);
      const slot = await createSlot(api);
      await addWaiting(api, 1, "urgent");
      await bookThenCancel(api, 2, slot);
      const offer = await waitFor(() => pendingOfferOf(api, 1, slot), { timeoutMs: 3000 });
      assert.ok(offer);

      const results = await Promise.all([
        api.post(`/api/offers/${offer.id}/accept`, USER_OF_PATIENT[1], {}),
        ...[2, 3, 4, 5].map((p) => api.post("/api/appointments", USER_OF_PATIENT[p], { slotId: slot })),
      ]);
      const statuses = results.map((r) => r.status);
      assert.ok(statuses.every((s) => s < 500), `round ${round}: ${statuses}`);
      assert.equal(statuses.filter((s) => s === 200 || s === 201).length, 1, `round ${round}: ${statuses}`);
      const { rows } = await pool.query(
        "select count(*)::int as n from appointments where slot_id = $1 and status in ('booked','confirmed')",
        [slot],
      );
      assert.equal(rows[0].n, 1);
    } finally {
      await stopServer(server);
    }
  }
});

test("QA-06 [API] biên lead time 30 phút theo giờ Việt Nam: còn 35 phút ⇒ mời; còn 25 phút ⇒ không mời (BR-10, AC-01.9)", async () => {
  await resetDatabase();
  const server = await startServer();
  try {
    assert.ok(server.ready, server.log());
    const api = client(server);
    await addWaiting(api, 1, "urgent");
    const near = await localTime(25);
    const far = await localTime(35);
    const nearSlot = await createSlot(api, { date: near.date, startTime: near.time, endTime: near.endTime });
    const farSlot = await createSlot(api, { date: far.date, startTime: far.time, endTime: far.endTime });

    await bookThenCancel(api, 2, nearSlot);
    await sleep(1000);
    assert.equal(await pendingOfferOf(api, 1, nearSlot), null, "Slot còn 25 phút không được mời");

    await bookThenCancel(api, 2, farSlot);
    assert.ok(await waitFor(() => pendingOfferOf(api, 1, farSlot), { timeoutMs: 3000 }), "Slot còn 35 phút phải được mời");
  } finally {
    await stopServer(server);
  }
});

test("QA-07 [API] hồi quy hợp đồng API cũ: cancel, PUT /slots, đặt lịch trùng giờ vẫn như trước (Nguyên tắc I, Q29)", async () => {
  await resetDatabase();
  const server = await startServer();
  try {
    assert.ok(server.ready, server.log());
    const api = client(server);

    const reopen = await api.put("/api/slots/2", STAFF, { status: "available" });
    assert.equal(reopen.status, 409);
    assert.equal(reopen.body.error, "Không thể mở lại khung giờ đang có lịch hẹn");
    const missing = await api.put("/api/slots/99999", STAFF, { status: "booked" });
    assert.equal(missing.status, 404);
    assert.equal(missing.body.error, "Không tìm thấy khung giờ");
    const badStatus = await api.put("/api/slots/3", STAFF, { status: "xyz" });
    assert.equal(badStatus.status, 400);
    assert.equal(badStatus.body.error, "Trạng thái slot không hợp lệ");

    const cancel = await api.post("/api/appointments/1/cancel", USER_OF_PATIENT[1]);
    assert.equal(cancel.status, 200);
    assert.deepEqual(
      Object.keys(cancel.body.data).sort(),
      ["createdAt", "date", "doctorId", "doctorName", "endTime", "id", "patientId", "patientName",
        "patientPhone", "room", "slotId", "specialization", "startTime", "status", "type"].sort(),
    );
    const again = await api.post("/api/appointments/1/cancel", USER_OF_PATIENT[1]);
    assert.equal(again.status, 409);
    assert.equal(again.body.error, "Lịch hẹn đã bị hủy");

    // Q29: đặt lịch trực tiếp KHÔNG áp luật trùng giờ (giữ hành vi cũ).
    const a = await createSlot(api, { doctorId: 1, startTime: "10:00", endTime: "10:30" });
    const b = await createSlot(api, { doctorId: 4, startTime: "10:00", endTime: "10:30" });
    assert.equal((await api.post("/api/appointments", USER_OF_PATIENT[3], { slotId: a })).status, 201);
    assert.equal((await api.post("/api/appointments", USER_OF_PATIENT[3], { slotId: b })).status, 201);
  } finally {
    await stopServer(server);
  }
});

test("QA-08 [API] bảo mật & đầu vào độc hại: phân quyền, chuỗi tiêm SQL, không lộ lỗi DB (BR-09)", async () => {
  await resetDatabase();
  const server = await startServer();
  try {
    assert.ok(server.ready, server.log());
    const api = client(server);
    for (const p of ["/api/waitlist", "/api/patients", "/api/offers", "/api/slot-releases"]) {
      const res = await api.get(p, USER_OF_PATIENT[1]);
      assert.equal(res.status, 403, p);
    }
    assert.equal((await api.get("/api/waitlist")).status, 401);

    const injections = [
      await api.get(`/api/offers?status=${encodeURIComponent("pending' or '1'='1")}`, STAFF),
      await api.get(`/api/waitlist?status=${encodeURIComponent("waiting; drop table slots;--")}`, STAFF),
      await api.get(`/api/slot-releases?outcome=${encodeURIComponent("x' union select 1--")}`, STAFF),
      await api.post("/api/waitlist", STAFF, { patientId: "1 or 1=1", specializationId: 1, priority: "high" }),
      await api.post(`/api/offers/${encodeURIComponent("1 or 1=1")}/accept`, USER_OF_PATIENT[1], {}),
    ];
    for (const res of injections) {
      assert.equal(res.status, 400, JSON.stringify(res.body));
      assert.doesNotMatch(res.body.error, /select|syntax|relation|column|sql|pg_/i);
    }
    const { rows } = await pool.query("select count(*)::int as n from slots");
    assert.ok(rows[0].n >= 12, "Bảng slots còn nguyên");

    // Bệnh nhân A không phản hồi được lời mời của B.
    const slot = await createSlot(api);
    await addWaiting(api, 1, "urgent");
    await bookThenCancel(api, 2, slot);
    const offer = await waitFor(() => pendingOfferOf(api, 1, slot), { timeoutMs: 3000 });
    assert.equal((await api.post(`/api/offers/${offer.id}/accept`, USER_OF_PATIENT[3], {})).status, 403);
    assert.equal((await api.post(`/api/offers/${offer.id}/decline`, USER_OF_PATIENT[3], {})).status, 403);
    const others = await api.get("/api/my-offers", USER_OF_PATIENT[3]);
    assert.deepEqual(others.body.data, []);
  } finally {
    await stopServer(server);
  }
});
