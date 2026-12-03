# Development Context — Danh sách chờ (AI-Ready)

> **Phạm vi:** theo `task-plan.md` §7–8: US1 + US2 + US3 (T001–T038), 3 đợt. *(Đã chốt ở `task-plan.md` §8 Team decision — Nguyễn Hòa Khiêm, 02/12/2026.)*
> **Nguyên tắc:** đúng task · đúng thông tin · vừa đủ · mỗi mục có nguồn. Giả định chưa chốt gắn `[CẦN XÁC NHẬN]`.

## 1. Mục tiêu & phạm vi

- **Mục tiêu:** slot trống (hủy lịch / mở lại) ⇒ tự mời 1 ứng viên phù hợp nhất ⇒ chấp nhận tạo lịch; từ chối/hết hạn ⇒ người kế tiếp. Nguồn: `spec.md` US1–US3.
- **Trong phạm vi:** 8 API mới, 2 API cũ thêm hành vi nội bộ, 3 bảng, Offer Engine + sweeper, UI tối thiểu, `tests/waitlist.test.js`.
- **Ngoài phạm vi:** `spec.md` §Out of Scope (rescheduling, bác sĩ, admin, SMS, đã đọc/chưa đọc, bệnh nhân tự rời danh sách).

## 2. Affected Modules & tệp mã nguồn liên quan (đã đọc code thật)

| Tệp : dòng | Hiện trạng | Việc cần làm |
|---|---|---|
| `src/services/appointmentService.js:7–35` `bookAppointment` | **Mẫu giao dịch chuẩn:** `getClient()` → `begin` → `slotRepository.findForUpdate` (khóa slot) → ghi → `commit`; `catch` → `rollback`; `finally` → `release()`; đọc chi tiết **sau** commit bằng pool | Làm theo y hệt cho `accept`, `decline`, `processReleases`, `updateSlot` |
| `src/services/appointmentService.js:54–80` `cancelAppointment` | Giao dịch khóa appointment, set `cancelled`, slot `available` (dòng 69–70) | Chèn `slotReleaseRepository.create(client, appointment.slot_id, 'cancel')` sau dòng 70, trước `commit`. Kết quả trả về không đổi |
| `src/services/slotService.js:28–49` `updateSlot` | `countActiveBySlot` rồi `updateSlot` — **2 lệnh rời, không giao dịch** (HT-GAP-10) | Chuyển vào giao dịch: khóa slot → (nếu `available`) đếm lịch hoạt động bằng `client` → update → nếu `booked → available` ghi sự kiện `reopen`. Giữ nguyên thông báo "Không thể mở lại khung giờ đang có lịch hẹn" (409), "Không tìm thấy khung giờ" (404), "Trạng thái slot không hợp lệ" (400) |
| `src/repositories/slotRepository.js:64–74` | `findForUpdate(client, id)`, `updateStatus(client, …)` — mẫu repository nhận `client` | Thêm `findContextForUpdate`, `updateSlotTx` theo cùng kiểu |
| `src/repositories/slotRepository.js:3–23` `slotSelect` | Mẫu SELECT có alias camelCase, `to_char` ngày/giờ | Dùng cùng định dạng cho dữ liệu slot trong lời mời |
| `src/repositories/appointmentRepository.js:82–88` `confirmBooked` | **Mẫu cập nhật có điều kiện** `update … where status='booked' returning id` | Mẫu cho `markAccepted/Declined/Withdrawn` |
| `src/repositories/appointmentRepository.js:3–29, 31–34` | `appointmentSelect`, `findDetailedById` | `accept` trả `findDetailedById(appointmentId)` ⇒ cùng hình dạng với `POST /api/appointments` |
| `src/repositories/appointmentRepository.js:51–59` `create(client, …)` | Insert `booked` | Tái dùng trong `accept` |
| `src/repositories/doctorRepository.js:7–32` | Lọc động bằng `params.push` + `$${params.length}` | Mẫu cho `listForStaff({ status })` |
| `src/routes/appointments.routes.js:45–56` | Route cancel, `try { res.json } catch next` | Sau `res.json(...)` gọi `offerService.kick()` |
| `src/routes/doctors.routes.js:66–72` | `PUT /slots/:id` ghép `{ id, ...req.body }` (HT-GAP-07) | **Không sửa** (Nguyên tắc I); chỉ thêm kick sau response |
| `src/middleware/requireRole.js:1–8` | 403 `{ error: "Không đủ quyền" }` | Dùng cho route mới |
| `src/utils/validate.js:3–6` `toInt` | `parseInt` lỏng (`"1abc"` ⇒ 1, HT-GAP-11) | Endpoint mới dùng `toStrictId` (regex `^\d+$`) |
| `server.js:38–42` | Error handler trả `error.message` kể cả lỗi 500 ⇒ **lộ thông báo DB** | Code mới PHẢI bắt lỗi PG (`23505` unique) và đổi sang `httpError` tiếng Việt; không để lỗi DB rơi xuống handler |
| `server.js:49–55` `start()` | migrate + seed + listen | Khởi động `offerSweeper.start()` sau listen (không chạy trong test vì test không gọi `start()`) |
| `src/db/seed.js:3–14` `resetData` | Truncate 6 bảng `restart identity cascade` | Thêm 3 bảng mới vào đầu danh sách |
| `src/db/migrate.js:4–57` | Một khối SQL `create … if not exists` | Thêm DDL mới cuối khối, idempotent |
| `tests/api.test.js:27–45` | `before`: migrateAndSeed + listen(0); `beforeEach`: reset; `after`: close + `pool.end()` | Mẫu cho `tests/waitlist.test.js`; thêm `await offerService.idle()` trước reset |
| `public/js/api.js:35–44` `api()` | fetch kèm `X-Demo-User-Id`, ném `Error(payload.error)` | Dùng trong view mới |
| `public/js/main.js:113–135` `guard`, `bindEvents`; sự kiện `medbook:reload` | | Gắn view mới, tải lại khi reload |

Ví dụ tham khảo: `doc/backend-flows.md` (luồng đặt/hủy), `context/boi-canh-chung/06-thanh-phan-va-luong.md`.

## 3. Dependencies

- Runtime: chỉ `express`, `pg` (`package.json`). Không thêm package (Nguyên tắc II).
- PostgreSQL 16: `for update skip locked`, partial unique index, `timestamp at time zone`.
- Thứ tự task: `tasks.md` §Dependencies.

## 4. Business Rules cần áp dụng

| ID | Quy tắc | Nguồn | Hiện thực ở |
|---|---|---|---|
| BR-01 | Slot trống ⇒ tự chọn ứng viên | spec BR-01 | `offerService.processReleases` |
| BR-02 | Cùng chuyên khoa; đúng bác sĩ nếu có chọn | spec BR-02, Q03 | `waitlistRepository.findBestCandidate` |
| BR-03 | `urgent > high > normal` → `created_at` ↑ → `id` ↑ | spec BR-03, Q05/Q06 | `findBestCandidate` ORDER BY |
| BR-04 | Hạn 15' (`OFFER_TTL_MINUTES`), `expires_at > now()` mới hợp lệ | spec BR-04, FR-009, DA-11 | `offerRepository.create`, `accept` |
| BR-05 | Từ chối/hết hạn ⇒ sự kiện mới; không mời lại cùng (slot, mục chờ) | spec BR-05, DA-08 | `decline`, `expireDue`, unique `one_offer_per_slot_entry` |
| BR-06 | 1 lịch hoạt động / slot | HT-BR-07/08 | khóa slot + `one_active_appointment_per_slot` |
| BR-07 | Không mời / không chấp nhận khi trùng giờ (nửa mở) | spec BR-07, FR-011 | `findBestCandidate`, `appointmentRepository.hasActiveOverlap` |
| BR-09 | Chỉ chủ lời mời được phản hồi ⇒ 403 | Constitution, FR-014 | `offerService.accept/decline` |
| BR-10 | Không mời nếu còn < 30' (`OFFER_MIN_LEAD_MINUTES`) theo `APP_TIMEZONE` | spec BR-10, Q22 | `slotRepository.findContextForUpdate` |
| BR-11 | Không giữ slot; slot mất ⇒ `withdrawn` | spec BR-11, DA-01 | `accept`, `withdrawStale` |
| BR-12 | Lịch từ lời mời ở `booked`; `type` mặc định `in_person`, giá trị lạ 400 | spec BR-12 | `accept` |
| FR-002 | 1 mục `waiting` / (bệnh nhân, chuyên khoa, bác sĩ) | spec FR-002 | unique `one_waiting_entry_per_need` |

**HT-BR hiện có không được làm sai lệch** (`context/boi-canh-chung/02-quy-tac-nghiep-vu.md`): HT-BR-03 phân quyền · HT-BR-05 chỉ đặt slot trống · HT-BR-06 đặt lịch & đổi slot cùng giao dịch · HT-BR-07/08 một lịch hoạt động/slot · HT-BR-09 hủy (chủ hoặc staff; đã hủy ⇒ 409) · HT-BR-10 xác nhận · HT-BR-12 hiển thị slot trống từ hôm nay · HT-BR-15 không mở lại slot có lịch hoạt động · HT-BR-16 staff chặn giờ.

## 5. Coding Strategy

1. **Offer Engine được gọi ở đâu?** (a) Route cancel và `PUT /slots/:id` gọi `offerService.kick()` **sau** `res.json` — fire-and-forget, `.catch(log)`; (b) route decline cũng kick; (c) sweeper `runCycle()` mỗi 15 s. Service cũ **không** gọi Engine — chỉ ghi dòng outbox (Nguyên tắc III).
2. **Giao dịch & khóa:**
   - `processReleases`: mỗi sự kiện một giao dịch — `select … from slot_release_events where processed_at is null order by id limit 1 for update skip locked` → khóa slot `for update` → kiểm tra (`available`, đủ lead time, `hasPendingForSlot`) → `findBestCandidate` → insert lời mời (unique index chặn trùng) → `markProcessed(outcome)` → commit. Lặp tới khi hết (giới hạn 100/lượt).
   - `accept`: đọc lời mời (404/403) → giao dịch: khóa **slot → lời mời** → kiểm tra `pending`, `expires_at > now()`, slot `available` (không ⇒ `markWithdrawn` + **commit** + 409), trùng giờ (409) → slot `booked` → insert lịch → `markAccepted` → `markFulfilled` → commit. Lỗi `23505` ⇒ 409 "Khung giờ đã được đặt".
   - `decline`: giao dịch khóa lời mời → chủ? `pending`? → `markDeclined` + sự kiện `declined` → commit.
   - `expireDue`: một câu `with exp as (update slot_offers set status='expired' … where status='pending' and expires_at <= now() returning slot_id) insert into slot_release_events … select … from exp` — nguyên tử, không khóa slot ⇒ không deadlock với accept.
   - Thứ tự khóa toàn hệ thống: **sự kiện (chỉ Engine) → slot → lời mời → mục chờ**.
3. **Sweeper:** `src/jobs/offerSweeper.js` — `setInterval(runOnce, OFFER_SWEEP_INTERVAL_SECONDS*1000)`, cờ `running` chống chạy chồng trong tiến trình; nhiều tiến trình an toàn nhờ `skip locked` + cập nhật có điều kiện. Đọc trạng thái **chỉ từ DB** ⇒ chịu khởi động lại (AC-07.8). `unref()` timer. Không chạy khi `OFFER_ENGINE_ENABLED=false`.
4. **Thời gian:** chỉ `now()` của PostgreSQL; giờ khám `((s.date + s.start_time) at time zone $tz)`.
5. **Test hook:** `offerService.idle()` trả promise của kick đang chạy để test chờ trước khi reset dữ liệu.

## 6. Coding Constraints (8 nguyên tắc áp vào task này)

| # | Áp dụng cụ thể |
|---|---|
| I | Không đổi request/response/mã lỗi của 16 endpoint; `cancel` và `PUT /slots/:id` trả đúng như cũ; 14 test cũ xanh sau mỗi đợt |
| II | Không `npm install` gì; không thêm devDependency |
| III | `offerService`/`waitlistService` chỉ `require` repository + `db/pool` + `config` + `errors` + `utils`; không `require` service khác. Route mới chỉ đọc `req`, gọi service, trả `{ data }` |
| IV | Mọi SQL `$n`; filter động bằng `params.push`; giá trị enum vẫn truyền bằng tham số |
| V | Đổi `slots.status` chỉ trong giao dịch có `for update`; mọi chuyển trạng thái lời mời `where status='pending' returning`; 3 unique index mới |
| VI | Mỗi nhánh nghiệp vụ trong code có comment mã BR/AC |
| VII | Phát hiện spec sai ⇒ dừng, sửa spec/tasks, ghi coding-log, rồi mới sửa code |
| VIII | Test viết từ AC trong spec, tên test có mã AC; test đồng thời cho AC-02.7, 06.4, 07.6, 07.7 |

## 7. Coding Conventions (rút từ code hiện có)

- CommonJS `require`/`module.exports` ở backend; ES module ở `public/js`.
- Lỗi: `throw httpError(status, "tiếng Việt")` (`src/errors.js`); response lỗi `{ error }`, thành công `{ data }`, tạo mới 201.
- Route: `router.<method>(path, demoAuth, requireRole(...), async (req, res, next) => { try { … } catch (error) { next(error); } })`.
- SQL: chữ thường, alias camelCase trong ngoặc kép (`as "slotId"`), `to_char(date,'YYYY-MM-DD')`, `to_char(time,'HH24:MI')`.
- Repository nhận `client` làm tham số đầu khi chạy trong giao dịch; không nhận `client` khi đọc ngoài giao dịch.
- Dấu `;` bắt buộc (`.eslintrc.json` rule `semi`), biến không dùng phải có tiền tố `_`.
- Frontend: `escapeHtml` cho mọi dữ liệu render; `toast` cho lỗi; nhãn tiếng Việt trong `state.js` `labels`.

## 8. Gaps & Assumptions

| # | Nội dung | Thực tế sau triển khai (căn cứ) | Đề xuất | Xác nhận (👤) |
|---|---|---|---|---|
| G1 | Tất cả quyết định Clarifications lấy từ DA-xx Buổi 2 | Code hiện thực đúng 26 quyết định trong `spec.md` §Clarifications; 49/49 AC xanh (`unit-test-report.md` §2). Chỉ có **1 điểm phải bổ sung** khi code: AC-02.12 (một mục chờ giữ nhiều lời mời — CR-01), đã ghi vào spec trước khi sửa code | Chấp nhận | ☑ Vũ Thành Huy (DEV) |
| G2 | `APP_TIMEZONE=Asia/Ho_Chi_Minh` đúng với nơi nhân viên nhập giờ | Hiện thực ở `slotRepository.findContextForUpdate` (`at time zone $tz`); test AC-01.9 có slot đối chứng "còn 2 giờ theo giờ VN ⇒ được mời" xanh. Kiểm tra UI thật phát hiện thêm lệch giờ hiển thị (CR-02) — đã sửa | Chấp nhận | ☑ Vũ Thành Huy (DEV) |
| G3 | `GET /api/patients` (R-19) trả danh sách mọi bệnh nhân cho staff — chấp nhận về riêng tư? | Endpoint chỉ trả `id, name` (không SĐT), chỉ vai trò staff (test AC-08.4). Review ghi thành CR-04 (Medium, TECH DEBT) | Chấp nhận cho demo; xử lý theo Q24 ở bản sau | ☑ Vũ Thành Huy (DEV) |
| G4 | Lỗi 500 của hệ thống cũ vẫn lộ thông báo DB (`server.js:41`) — không sửa trong phạm vi (Nguyên tắc I); code mới tự map lỗi | Code mới bắt `23505` ⇒ 409 tiếng Việt (`waitlistService.addEntry`, `offerService.accept`); handler cũ giữ nguyên | Ghi nhận TECH DEBT | ☑ Vũ Thành Huy (DEV) |
| G5 | `npm test` đổi sang `--test-concurrency=1` | Áp dụng ở Đợt 1 sau khi tái hiện deadlock giữa 2 tệp test (14 test cũ đỏ) — `coding-log.md` Batch 1; 14 test cũ không sửa dòng nào | Chấp nhận | ☑ Vũ Thành Huy (DEV) |
| G6 | Thứ tự khóa ở §5.2 ban đầu là slot → lời mời → mục chờ | **Đã đổi khi triển khai:** `accept` khóa mục chờ (`for no key update`) → slot → lời mời, vì test đồng thời AC-02.12 lộ deadlock (`plan.md`, `coding-log.md` "Fixes from review"). §5.2 phía trên mô tả bản kế hoạch ban đầu | Chấp nhận thay đổi | ☑ Vũ Thành Huy (DEV) |

---

**Phê duyệt chiến lược lập trình (👤):** Vũ Thành Huy (DEV) — 02/12/2026
> Chiến lược được duyệt = §5 (Offer Engine gọi sau response + sweeper 15 s; mỗi sự kiện một giao dịch; outbox `skip locked`; thời gian theo `now()` của DB) **kèm điều chỉnh G6**.
