# Coding Plan — Danh sách chờ (Bước 1.4)

> **Đầu vào:** `specs/001-waiting-list/tasks.md`, `plan.md`, `spec.md`, `bai-nop/day2/day_2_2/03…08`.
> **Ràng buộc:** không tạo task ngoài `tasks.md`; không sửa hợp đồng 16 endpoint cũ.

## 1. Task Breakdown

| ID | Story | AC / FR | Tệp | Phụ thuộc | [P] | Ước lượng | Đợt |
|---|---|---|---|---|:-:|:-:|:-:|
| T001 | — | FR-005, 009, 013 | `src/config.js` | — | | S | 1 |
| T002 | — | quickstart | `.env.example`, `docker-compose.yml` | — | ✔ | S | 1 |
| T003 | — | FR-015 | `src/utils/validate.js` | — | ✔ | S | 1 |
| T004 | — | FR-002, 008 | `src/db/migrate.js` | — | | M | 1 |
| T005 | — | data-model | `src/db/seed.js` | T004 | | S | 1 |
| T006 | — | FR-003, 004 | `src/repositories/slotReleaseRepository.js` | T004 | ✔ | S | 1 |
| T007 | — | BR-02, 03, 07 | `src/repositories/waitlistRepository.js` | T004 | ✔ | M | 1 |
| T008 | — | FR-008, 009, 012 | `src/repositories/offerRepository.js` | T004 | ✔ | M | 1 |
| T009 | — | FR-001 | `patientRepository.js`, `doctorRepository.js` | — | ✔ | S | 1 |
| T010 | — | FR-005, 011 | `slotRepository.js`, `appointmentRepository.js` | — | | M | 1 |
| T011 | — | test infra | `package.json` | — | | S | 1 |
| T012 | US1 | AC-06.1–06.5 | `tests/waitlist.test.js` | T022 | | M | 1 |
| T013 | US1 | AC-01.1–01.16 | `tests/waitlist.test.js` | T016 | | L | 1–2 |
| T014 | US1 | AC-02.1–02.11, 08.5 | `tests/waitlist.test.js` | T020 | | L | 2 |
| T015 | US1 | FR-001, 002 | `src/services/waitlistService.js` | T007, T009 | | M | 1 |
| T016 | US1 | BR-01–04, 10 | `src/services/offerService.js` | T006–T008, T010 | | L | 1 |
| T017 | US1 | FR-003 | `src/services/appointmentService.js` | T006 | | S | 2 |
| T018 | US1 | FR-003, V | `src/services/slotService.js` | T006, T010 | | M | 2 |
| T019 | US1 | FR-004 | `appointments.routes.js`, `doctors.routes.js` | T016 | | S | 2 |
| T020 | US1 | FR-010, 014 | `src/services/offerService.js` | T016 | | L | 2 |
| T021 | US1 | AC-08.5 | `src/services/offerService.js` | T008 | | S | 2 |
| T022 | US1 | API-01–03 | `src/routes/waitlist.routes.js` | T015 | | S | 1 |
| T023 | US1 | API-04, 05 | `src/routes/offers.routes.js` | T020, T021 | | S | 2 |
| T024 | US1 | — | `server.js` | T022 | | S | 1 |
| T025 | US1 | FR-017 | `public/…/offers.js`, `index.html`, `main.js` | T023 | ✔ | M | 3 |
| T026 | US1 | FR-017 | `public/…/waitlist.js`, `index.html`, `main.js` | T022 | ✔ | M | 3 |
| T027 | US2 | AC-07.1–07.11 | `tests/waitlist.test.js` | T028, T029 | | L | 2–3 |
| T028 | US2 | FR-012 | `src/services/offerService.js` | T016 | | M | 2 |
| T029 | US2 | FR-013 | `src/services/offerService.js` | T016 | | M | 3 |
| T030 | US2 | FR-013 | `src/jobs/offerSweeper.js`, `server.js` | T029 | | S | 3 |
| T031 | US2 | API-06 | `src/routes/offers.routes.js` | T028 | | S | 2 |
| T032 | US2 | FR-017 | `public/…/offers.js` | T025 | | S | 3 |
| T033 | US3 | AC-08.1–08.4 | `tests/waitlist.test.js` | T035 | | S | 3 |
| T034 | US3 | FR-016 | `src/services/waitlistService.js` | T008, T006 | | S | 3 |
| T035 | US3 | API-07, 08 | `src/routes/waitlist.routes.js` | T034 | | S | 3 |
| T036 | US3 | FR-017 | `public/…/waitlist.js` | T026 | | M | 3 |
| T037 | — | — | `MEDBOOK.md` | all | | S | 3 |
| T038 | — | SC-003 | — | all | | S | 3 |

## 2. Affected Modules

| Tầng | Reuse | Extend / Modify | New |
|---|---|---|---|
| DB | 6 bảng cũ, `one_active_appointment_per_slot` | `migrate.js`, `seed.js` (resetData) | `waitlist_entries`, `slot_offers`, `slot_release_events` + 3 unique index |
| Repository | `userRepository` | `slotRepository`, `appointmentRepository`, `doctorRepository` | `waitlistRepository`, `offerRepository`, `slotReleaseRepository`, `patientRepository` |
| Service | `authService`, `bookAppointment` | `appointmentService.cancelAppointment`, `slotService.updateSlot` | `offerService` (Offer Engine), `waitlistService` |
| Job | — | — | `jobs/offerSweeper.js` |
| Route | auth, demoAuth, requireRole | `appointments.routes.js`, `doctors.routes.js` (kick) | `waitlist.routes.js`, `offers.routes.js` |
| UI | `api.js`, `ui.js` | `index.html`, `main.js`, `state.js` | `views/offers.js`, `views/waitlist.js` |

## 3. API / UI / Database Changes

- **API mới (8):** `POST/GET /api/waitlist`, `GET /api/patients`, `GET /api/my-offers`, `POST /api/offers/:id/accept|decline`, `GET /api/offers`, `GET /api/slot-releases`.
- **API cũ đổi hành vi nội bộ (2, hợp đồng giữ nguyên):** `POST /api/appointments/:id/cancel`, `PUT /api/slots/:id` (ghi sự kiện + kick).
- **UI:** nhân viên — mục "Danh sách chờ" (form + 3 bảng); bệnh nhân — mục "Lời mời khám" (thẻ, đếm ngược, Chấp nhận/Từ chối).
- **DB:** 3 bảng, 3 unique index partial, 5 chỉ mục thường. Không đổi cột/CHECK bảng cũ.

## 4. Dependencies

- Không thêm package (Nguyên tắc II). Phụ thuộc kỹ thuật: PostgreSQL `for update skip locked`, partial unique index, `timestamp at time zone`.
- Thứ tự: Setup → Foundational → US1 → US2 → US3 (chi tiết cột "Phụ thuộc").

## 5. Risks & Assumptions

| # | Rủi ro | Ảnh hưởng | Giảm thiểu |
|---|---|---|---|
| R1 | **Đồng thời**: chấp nhận vs đặt trực tiếp; chấp nhận vs hết hạn; Engine chạy song song (kick + sweeper) | 2 lịch/slot, lời mời trùng | Khóa slot → offer; `update … where status='pending'`; `skip locked`; 3 unique index; test đồng thời AC-02.7, 06.4, 07.6, 07.7 |
| R2 | **Múi giờ (HT-GAP-23)**: DB chạy UTC, giờ slot không có múi giờ | Lead time 30' lệch 7 giờ | `(date + start_time) at time zone APP_TIMEZONE` so với `now()` DB; test AC-01.9 tạo slot bằng giờ địa phương |
| R3 | **Đặt trùng lịch (HT-GAP-03)**: đặt trực tiếp vẫn cho trùng giờ | Ứng viên có lịch trùng | Lọc trùng giờ trong chọn ứng viên & khi chấp nhận (FR-011); không đổi đặt trực tiếp (Q29) |
| R4 | Deadlock khi test chạy song song trên cùng DB | Test chập chờn | `--test-concurrency=1`; `offerService.idle()` trước reset |
| R5 | Kick chạy sau response ném lỗi làm sập tiến trình | Mất dịch vụ | `kick()` bắt mọi lỗi, log; sweeper là lưới an toàn |
| R6 | `updateSlot` chuyển vào giao dịch có thể đổi hành vi cũ | Phá Nguyên tắc I | Giữ nguyên thông báo/mã lỗi; 4 test cũ về slot phải xanh |
| A1 | Giả định 1 bản sao ứng dụng | — | Vẫn an toàn khi nhiều bản sao nhờ khóa DB |
| A2 | Các quyết định Clarifications (DA-xx) được nhóm chấp nhận | Sai nghiệp vụ | Xác nhận ở Bước 2.2 |

## 6. Unit Test Strategy

- Một tệp `tests/waitlist.test.js`, kiểu `tests/api.test.js` (HTTP thật qua `fetch`, DB thật, `node:test`); tên test bắt đầu bằng mã AC.
- Engine gọi trực tiếp (`processReleases`, `runCycle`) để xác định; `idle()` chờ kick.
- Hết hạn: fixture SQL đặt `expires_at` về quá khứ. Lead time: tạo slot theo giờ `APP_TIMEZONE`.
- Đồng thời: `Promise.all` 2 yêu cầu — mong đợi **đúng 1 thành công**.
- Coverage: `node --test --experimental-test-coverage --test-concurrency=1 tests/*.test.js`.

## 7. Selected Task (AI đề xuất)

**Phạm vi đề xuất: toàn bộ US1 + US2 + US3 (T001–T038), 3 đợt.** Tối thiểu bắt buộc = US1 end-to-end (MVP).

| Đợt | Nội dung | Lý do |
|---|---|---|
| 1 | Config, migration, repository, Offer Engine chọn ứng viên, API thêm danh sách chờ | Tầng dữ liệu + logic lõi phải có trước để mọi tầng trên dùng; kiểm thử được độc lập bằng cách gọi Engine trực tiếp |
| 2 | Hook sau commit (hủy/mở lại), chấp nhận/từ chối, xung đột, tranh chấp | Rủi ro cao nhất (R1) — làm sớm để còn thời gian review |
| 3 | Sweeper hết hạn, API theo dõi, UI | Phụ thuộc đợt 2; UI làm cuối khi API ổn định |

## 8. Team decision (👤 con người điền)

| Mục | Quyết định                                               |
|---|----------------------------------------------------------|
| Phạm vi đã thống nhất | ☑ US1 (MVP, P1) ☑ US2 (P2) ☑ US3 (P3) — chốt làm cả 3 story: toàn bộ T001–T038, chia 3 đợt như §7 |
| Mức ưu tiên | US1 (P1, MVP) > US2 (P2) > US3 (P3); triển khai đúng thứ tự Đợt 1 → Đợt 2 → Đợt 3 ở §7 |
| Điều chỉnh ước lượng | **T020** (accept) L → **XL**: phải sửa 2 lần (rollback làm mất trạng thái `withdrawn` — R4; deadlock sau khi sửa CR-01). **T011** (script test) S → **M**: phải điều tra deadlock khi 2 tệp test chạy song song trên cùng DB. **Phát sinh T039–T042** (S–M) từ review (CR-01, CR-02) và converge (G3). Các task còn lại giữ nguyên ước lượng. Nguồn: `coding-log.md` Batch 1, Batch 2 (R4), "Fixes from review"; `06-converge-report.md` |
| Người phê duyệt / ngày | Nguyễn Hòa Khiêm (PO) — 02/12/2026 |
