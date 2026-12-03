# Tasks: Quản lý linh hoạt danh sách chờ

**Input**: `specs/001-waiting-list/` (spec, plan, data-model, contracts/api.md)
**Tests**: BẮT BUỘC (Nguyên tắc VIII) — mỗi AC có ≥ 1 test trong `tests/waitlist.test.js`, tên test bắt đầu bằng mã AC.
**Format**: `[ID] [P?] [Story] Mô tả — tệp — (AC/FR)` · `[P]` = làm song song được (khác tệp, không phụ thuộc).

## Phase 1: Setup

- [X] T001 Tạo `src/config.js` (hàm `getConfig()` đọc env **mỗi lần gọi** để test bật/tắt được) đọc `OFFER_TTL_MINUTES`, `OFFER_MIN_LEAD_MINUTES`, `OFFER_SWEEP_INTERVAL_SECONDS`, `APP_TIMEZONE`, `OFFER_ENGINE_ENABLED` (giá trị mặc định theo quickstart) — `src/config.js` — (FR-005, FR-009, FR-013)
- [X] T002 [P] Bổ sung biến mới vào `.env.example` và `docker-compose.yml` (service app) — (quickstart)
- [X] T003 [P] Thêm hàm `toStrictId(value, label)` (regex `^\d+$`, lỗi 400 "<label> không hợp lệ") — `src/utils/validate.js` — (FR-015)

## Phase 2: Foundational (chặn mọi story)

- [X] T004 Migration 3 bảng + chỉ mục + unique index (`one_waiting_entry_per_need`, `one_pending_offer_per_slot`, `one_offer_per_slot_entry`) + chỉ mục HT-GAP-15; idempotent — `src/db/migrate.js` — (data-model, FR-002, FR-008)
- [X] T005 `resetData` truncate thêm 3 bảng mới; seed không nạp dữ liệu chờ — `src/db/seed.js` — (data-model)
- [X] T006 [P] `slotReleaseRepository`: `create(client, slotId, reason)`, `lockNextPending(client)` (`for update skip locked`), `markProcessed(client, id, outcome)`, `listForStaff({ outcome })` — `src/repositories/slotReleaseRepository.js` — (FR-003, FR-004)
- [X] T007 [P] `waitlistRepository`: `create`, `findDetailedById`, `listForStaff({ status })`, `findBestCandidate(client, slotCtx)` (FR-006/007/011), `markFulfilled(client, id)` — `src/repositories/waitlistRepository.js` — (BR-02, BR-03, BR-07)
- [X] T008 [P] `offerRepository`: `create(client, {slotId, entryId, patientId, ttlMinutes})`, `findById`, `lockById(client, id)`, `hasPendingForSlot(client, slotId)`, `markAccepted/markDeclined/markWithdrawn` (`where status='pending' returning`), `expireDueWithEvents()`, `withdrawStale()`, `listByPatient`, `listForStaff({ status })` — `src/repositories/offerRepository.js` — (FR-008, FR-009, FR-012)
- [X] T009 [P] `patientRepository.listBrief()`, `existsById()`; `doctorRepository.findById()`, `specializationExists()` — `src/repositories/patientRepository.js`, `src/repositories/doctorRepository.js` — (FR-001)
- [X] T010 `slotRepository.findContextForUpdate(client, id)` (slot + specialization + cờ "đủ lead time" tính bằng SQL `at time zone $tz`) và `updateSlotTx(client, …)`; `appointmentRepository.hasActiveOverlap(client, patientId, slotId)`, `countActiveBySlotTx(client, slotId)` — `src/repositories/slotRepository.js`, `src/repositories/appointmentRepository.js` — (FR-005, FR-011)
- [X] T011 Sửa script test thành `node --test --test-concurrency=1 tests/*.test.js` (các file test dùng chung một DB) — `package.json` — (plan §Test strategy)

**Checkpoint**: migrate chạy 2 lần không lỗi; 14 test cũ xanh.

## Phase 3: User Story 1 — Mời đúng người & chấp nhận (P1, MVP) 🎯

### Tests US1 (viết trước, phải đỏ trước khi code)
- [X] T012 [P] [US1] Test AC-06.1…06.5 (thêm mục chờ, validate, 403, **đồng thời** AC-06.4) — `tests/waitlist.test.js`
- [X] T013 [P] [US1] *(Đợt 1 xong phần chọn ứng viên: 01.2–01.9, 01.11–01.14)* Test AC-01.1…01.15 (chọn ứng viên, thứ tự, trùng giờ, liền kề, lead time, không mời lại, reopen) — `tests/waitlist.test.js`
- [X] T014 [P] [US1] Test AC-02.1…02.11 (chấp nhận, idempotent, hết hạn, slot mất, trùng giờ, sở hữu, input sai, rollback bằng fixture dữ liệu lệch AC-02.10, **đồng thời** AC-02.7) + AC-08.5 + AC-01.16 (Engine tắt) — `tests/waitlist.test.js`

### Implementation US1
- [X] T015 [US1] `waitlistService.addEntry` (validate, bác sĩ thuộc chuyên khoa, 23505 ⇒ 409), `listEntries`, `listPatients` — `src/services/waitlistService.js` — (FR-001, FR-002, AC-06.x)
- [X] T016 [US1] Offer Engine `processReleases()` (vòng lặp: lock sự kiện → lock slot → FR-005 → ứng viên → tạo lời mời → markProcessed), `kick()`, `idle()`; tôn trọng `OFFER_ENGINE_ENABLED` — `src/services/offerService.js` — (BR-01…04, BR-10, AC-01.x)
- [X] T017 [US1] Ghi sự kiện `cancel` trong giao dịch `cancelAppointment` (không đổi kết quả trả về) — `src/services/appointmentService.js` — (FR-003, AC-01.1, AC-01.10)
- [X] T018 [US1] `updateSlot` chạy trong giao dịch khóa slot; `booked → available` ghi sự kiện `reopen`; thông báo/mã lỗi giữ nguyên — `src/services/slotService.js` — (FR-003, AC-01.15, Nguyên tắc V)
- [X] T019 [US1] Kick Engine sau response của cancel và `PUT /slots/:id` (bắt mọi lỗi) — `src/routes/appointments.routes.js`, `src/routes/doctors.routes.js` — (FR-004)
- [X] T020 [US1] `offerService.accept({ offerId, patientId, type })`: khóa slot → khóa lời mời → kiểm tra → tạo lịch, slot `booked`, `accepted`, mục chờ `fulfilled`; slot mất ⇒ `withdrawn` + 409 — `src/services/offerService.js` — (FR-010, FR-014, AC-02.x)
- [X] T021 [US1] `offerService.listMyOffers(patientId)` (không trả ưu tiên, có `serverNow`) — `src/services/offerService.js` — (AC-08.5)
- [X] T022 [US1] Route staff `POST/GET /api/waitlist`, `GET /api/patients` — `src/routes/waitlist.routes.js` — (API-01…03)
- [X] T023 [US1] Route patient `GET /api/my-offers`, `POST /api/offers/:id/accept` — `src/routes/offers.routes.js` — (API-04, API-05)
- [X] T024 [US1] Gắn 2 router mới vào `server.js` — `server.js`
- [X] T025 [P] [US1] UI bệnh nhân: thẻ "Lời mời khám" (đếm ngược theo `expiresAt - serverNow`, chọn hình thức, nút Chấp nhận) — `public/index.html`, `public/js/views/offers.js`, `public/js/main.js` — (FR-017)
- [X] T026 [P] [US1] UI nhân viên: form thêm vào danh sách chờ + bảng danh sách chờ — `public/index.html`, `public/js/views/waitlist.js`, `public/js/main.js` — (FR-017)

**Checkpoint**: Kịch bản quickstart bước 1–4 chạy được; toàn bộ test US1 xanh.

## Phase 4: User Story 2 — Từ chối, hết hạn, chuyển lượt (P2)

### Tests US2
- [X] T027 [P] [US2] *(Đợt 2 xong: 07.1, 07.3, 07.4, 07.9–07.11)* Test AC-07.1…07.11 (gồm **đồng thời** AC-07.6 accept vs sweeper, AC-07.7 xử lý song song, AC-07.8 khởi động lại = Engine mới đọc DB) — `tests/waitlist.test.js`

### Implementation US2
- [X] T028 [US2] `offerService.decline({ offerId, patientId })` + sự kiện `declined` — `src/services/offerService.js` — (FR-012, AC-07.1, 07.10, 07.11)
- [X] T029 [US2] `offerService.expireDue()`, `withdrawStale()`, `runCycle()` — `src/services/offerService.js` — (FR-013, AC-07.2, 07.5)
- [X] T030 [US2] `jobs/offerSweeper.js`: `start()/stop()` với `setInterval`, cờ chống chạy chồng, log lỗi không làm sập tiến trình; khởi động trong `server.start()` — `src/jobs/offerSweeper.js`, `server.js` — (FR-013, AC-07.8)
- [X] T031 [US2] Route `POST /api/offers/:id/decline` + kick — `src/routes/offers.routes.js` — (API-06)
- [X] T032 [US2] UI bệnh nhân: nút Từ chối; hiển thị trạng thái đã xử lý/hết hạn/rút — `public/js/views/offers.js`

## Phase 5: User Story 3 — Nhân viên theo dõi (P3)

- [X] T033 [P] [US3] Test AC-08.1…08.4 — `tests/waitlist.test.js`
- [X] T034 [US3] `waitlistService.listOffers`, `listReleases` (validate filter) — `src/services/waitlistService.js` — (FR-016)
- [X] T035 [US3] Route `GET /api/offers`, `GET /api/slot-releases` — `src/routes/waitlist.routes.js` — (API-07, API-08)
- [X] T036 [US3] UI nhân viên: bảng lời mời + bảng sự kiện slot — `public/js/views/waitlist.js`, `public/index.html`

## Phase 5b: Sửa từ review (Bước 5.2)

- [X] T039 [US1] Test AC-02.12: hai lời mời của cùng mục chờ — tuần tự và **đồng thời** — `tests/waitlist.test.js` — (CR-01)
- [X] T040 [US1] `accept` khóa mục chờ (slot → mục chờ → lời mời), từ chối khi mục chờ không còn `waiting`, rút lời mời `pending` khác của mục chờ + sự kiện `withdrawn`; migration thêm lý do `withdrawn` — `src/services/offerService.js`, `src/repositories/{offer,waitlist}Repository.js`, `src/db/migrate.js` — (FR-010, CR-01)
- [X] T041 API danh sách chờ / sự kiện trả thời gian ISO-8601 UTC; UI định dạng theo giờ địa phương — `src/repositories/{waitlist,slotRelease}Repository.js`, `public/js/views/waitlist.js` — (CR-02)

- [X] T042 Nhãn UI cho lý do `withdrawn` — `public/js/views/waitlist.js` — (AC-02.12; bổ sung bởi converge)

## Phase 5c: Sửa từ QA (Activity 2)

- [X] T043 Test AC-07.12 / FR-019: seed chạy lại sau khi (a) slot mẫu #2 được đặt lại, (b) lịch mẫu #1 bị hủy và slot #2 có lời mời chờ — `tests/waitlist.test.js` — (DEF-01)
- [X] T044 Seed: lịch hẹn mẫu `on conflict (id) do nothing`; slot mẫu giữ trạng thái hiện tại trừ khi có lịch hoạt động — `src/db/seed.js` — (FR-019, DEF-01)

## Phase 6: Polish

- [X] T037 Cập nhật `MEDBOOK.md` (API mới, biến môi trường) — `MEDBOOK.md`
- [X] T038 Chạy `npm test`, `npm run lint`, coverage `node --test --experimental-test-coverage`; xác nhận 14 test cũ không đổi — (SC-003)

## Dependencies & Execution Order

Setup (T001–T003) → Foundational (T004–T011) → US1 (T012–T026) → US2 (T027–T032) → US3 (T033–T036) → Polish.
Trong US1: T015/T016 trước T022/T023; T016 trước T019; T020 sau T016 (dùng chung module). UI (T025, T026) sau route.

## Implementation Strategy (3 đợt — xem `bai-nop/day3/activity1-dev/task-plan.md`)

- **Đợt 1** — dữ liệu & chọn ứng viên: T001–T011, T012, T013 (phần chọn ứng viên: sự kiện tạo bằng repository rồi gọi `processReleases()`), T015, T016, T022, T024 (router waitlist cần cho test AC-06).
- **Đợt 2** — kích hoạt sau commit, chấp nhận/từ chối, xung đột, tranh chấp: T013 (phần hủy/mở lại qua HTTP: AC-01.1, 01.10, 01.15, 01.16), T014, T017–T021, T023, T027 (decline: AC-07.1, 07.3, 07.4, 07.9–07.11), T028, T031.
- **Đợt 3** — hết hạn, API theo dõi, UI: T025, T026, T027 (AC-07.2, 07.5–07.8), T029, T030, T032–T038.
