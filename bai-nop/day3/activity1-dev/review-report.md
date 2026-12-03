# AI Code Review Summary — Danh sách chờ (Bước 5)

> **Phạm vi rà soát:** `git diff main` trên nhánh `feature/waitlist` (phần mã: `src/`, `public/`, `tests/`, `server.js`, `package.json`).
> **Đầu vào hỗ trợ:** `unit-test-report.md` (62/62 xanh, coverage 87,87%), `.specify/memory/constitution.md` (I–VIII), `development-context.md` (kiến trúc, BR).
> **Khía cạnh:** chất lượng mã · bảo mật · khả năng bảo trì · hiệu năng · quy ước · tái cấu trúc · đối chiếu nguyên tắc I–VIII.
> **Ràng buộc:** bước 5.1 **không sửa mã**. Điểm chưa chắc chắn được ghi rõ.

## 1. Code Quality Report

| Tiêu chí | Đánh giá |
|---|---|
| Phân lớp (III) | ✅ `offerService`/`waitlistService` chỉ `require` repository; không service → service. Route mới không có SQL |
| SQL (IV) | ✅ 100% tham số hóa. Các đoạn nội suy (`${where}`, `PRIORITY_RANK`) chỉ ghép **hằng số** của code, không ghép input |
| Giao dịch & khóa (V) | ✅ Thứ tự khóa nhất quán: sự kiện → slot → lời mời → mục chờ. Chuyển trạng thái lời mời đều `where status='pending'`. 3 unique index mới |
| Hợp đồng cũ (I) | ✅ 14 test cũ xanh; `cancel` và `PUT /slots/:id` trả đúng như trước |
| Dependency (II) | ✅ `package.json` không thêm package |
| Test (VIII) | ✅ 48/48 AC có test; 4 test đồng thời. ⚠️ Xem **CR-01**: có lỗi logic mà bộ test hiện tại **không** bắt được |

## 2. Findings

> **Thang mức độ (WB-3 Bước 4):** **Critical** — chặn bàn giao: mất/hỏng dữ liệu, lỗ hổng bảo mật nghiêm trọng, phá hợp đồng cũ · **Major** — sai nghiệp vụ hoặc ảnh hưởng vận hành, phải xử lý hoặc chấp nhận rủi ro có chủ đích · **Minor** — chất lượng, khả năng bảo trì, trải nghiệm. *Bản đầu dùng High/Medium/Low; quy đổi: CR-01 High→Major, CR-03 Medium→Major (server có thể không khởi động lại được), CR-04 Medium→Major, CR-02 Medium→Minor (chỉ hiển thị), Low/Info→Minor.* **Không có phát hiện Critical.**

| ID | Mức độ | `file:line` | Vấn đề | Đề xuất | Phân loại + lý do | Decision (👤) | Trạng thái |
|---|---|---|---|---|---|---|---|
| **CR-01** | **Major** | `src/services/offerService.js:158, 176` | **Một mục chờ có thể sinh 2 lịch hẹn.** DA-07 cho phép một bệnh nhân giữ nhiều lời mời `pending` **không trùng giờ** cùng lúc (VD 08:30 và 14:00). Khi chấp nhận lời mời thứ nhất, mục chờ chuyển `fulfilled` nhưng lời mời thứ hai vẫn `pending` ⇒ `accept` chỉ kiểm tra `locked.status === 'pending'`, không kiểm tra mục chờ còn `waiting` ⇒ bệnh nhân chấp nhận được cả hai, chiếm 2 slot cho 1 nhu cầu; slot thứ hai không được mời cho người khác | Khi `accept`: (a) từ chối nếu mục chờ không còn `waiting`; (b) rút (`withdrawn`) các lời mời `pending` khác của cùng mục chờ và ghi sự kiện để slot đó được mời người kế tiếp. Thêm test tái hiện | **FIX NOW** — lỗi nghiệp vụ thật, vi phạm DA-03 ("mục chờ fulfilled không mở lại") và làm hỏng mục tiêu lấp slot | **Accept** — FIX NOW · Huy (DEV) | ✅ **Đã sửa** — test AC-02.12 (2 test, gồm đồng thời 5 vòng); T039–T040 |
| **CR-02** | Minor | `src/repositories/waitlistRepository.js:17`, `src/repositories/slotReleaseRepository.js:47–48` | **Hiển thị giờ lệch múi giờ.** `to_char(timestamptz)` chạy trong phiên DB UTC ⇒ "Đăng ký lúc" hiện 12:28 trong khi "Gửi lúc" (ISO, trình duyệt định dạng) hiện 19:28 — phát hiện khi kiểm tra UI thật (HT-GAP-23) | Trả ISO-8601 UTC (`…Z`) như `offerRepository`, để trình duyệt định dạng theo giờ địa phương | **FIX NOW** — rẻ, chỉ ảnh hưởng 2 endpoint **mới**; nhân viên đọc sai thứ tự đăng ký là rủi ro vận hành | **Accept** — FIX NOW · Huy (DEV) | ✅ **Đã sửa** — API trả ISO UTC, UI định dạng giờ địa phương; T041 |
| CR-03 | **Major** | `server.js:56`, `src/db/seed.js:96–104` | **HT-GAP-01 trở nên dễ xảy ra hơn.** Mỗi lần `npm start`, seed upsert lịch mẫu 1 về `booked` ở slot 2. Nay hủy lịch 1 ⇒ slot 2 được mời và chấp nhận ⇒ khởi động lại vi phạm `one_active_appointment_per_slot` ⇒ app không lên | Seed chỉ `insert … on conflict do nothing` cho lịch hẹn (không ghi đè) | **TECH DEBT** — lỗi có sẵn (Nguyên tắc I: sửa seed đổi hành vi dữ liệu demo); cần nhóm quyết | **Accept — TECH DEBT** · Khiêm (PO) chấp nhận rủi ro; Vương (QA) đưa vào kịch bản kiểm thử khởi động lại | ✅ **Đã sửa 03/12/2026** sau khi QA tái hiện (DEF-01) — T043–T044, FR-019 |
| CR-04 | Major | `src/routes/waitlist.routes.js:36–42`, `src/repositories/patientRepository.js:4` | **Riêng tư:** `GET /api/patients` trả toàn bộ tên bệnh nhân cho mọi staff (G3, Q24) | Giới hạn trường/tìm theo tên; hoặc ghi nhận chấp nhận cho demo | **TECH DEBT** — cần pháp chế/nhóm quyết (Q24 còn mở về mặt chính sách) | **Accept — TECH DEBT** · Khiêm (PO): chấp nhận cho bản demo, chờ chính sách Q24 | ⏳ Chưa xử lý |
| CR-05 | Minor | `src/services/offerService.js:135–139` | **Dò mã lời mời:** 403 (của người khác) vs 404 (không tồn tại) cho phép đoán id lời mời tồn tại | Trả 404 cho cả hai nếu muốn che (API Catalogue Buổi 2 đã nêu lựa chọn này) | **TECH DEBT** — spec hiện chốt 403 (AC-02.8); đổi cần sửa spec trước (VII) | **Reject** · Huy (DEV): giữ 403 theo AC-02.8 đã chốt; muốn đổi phải sửa spec trước (Nguyên tắc VII) | — Không sửa |
| CR-06 | Minor | `src/services/offerService.js:148–149` | Validate `type` **trước** kiểm tra sở hữu ⇒ người không phải chủ gửi `type` sai nhận 400 thay vì 403 | Kiểm tra sở hữu trước | **TECH DEBT** — không lộ dữ liệu, chỉ thứ tự lỗi | **Accept — TECH DEBT** · Huy (DEV): không lộ dữ liệu, chỉ thứ tự mã lỗi | ⏳ Chưa xử lý |
| CR-07 | Minor | `src/routes/doctors.routes.js:69–71` | `PUT /slots/:id` luôn kick Engine kể cả khi chỉ đổi giờ; và vẫn còn HT-GAP-07 (`...req.body` ghi đè `id`) | Giữ — HT-GAP-07 cố ý không sửa (Nguyên tắc I, R-17) | **TECH DEBT** | **Accept — TECH DEBT** · Huy (DEV): giữ HT-GAP-07 theo Nguyên tắc I | ⏳ Chưa xử lý |
| CR-08 | Minor | `src/repositories/offerRepository.js:143`, `slotReleaseRepository.js:60` | Danh sách cho staff cắt cứng 200 dòng, không phân trang | Thêm `limit/offset` khi dữ liệu lớn | **TECH DEBT** — quy mô demo | **Accept — TECH DEBT** · Huy (DEV): đủ cho quy mô demo | ⏳ Chưa xử lý |
| CR-09 | Minor | `src/jobs/offerSweeper.js:24–33` | `start()` không có test tự động (coverage 57,5%); đã kiểm bằng E2E thủ công | Thêm test khởi động với interval nhỏ | **TECH DEBT** | **Accept — TECH DEBT** · Huy (DEV); Vương (QA) kiểm sweeper bằng E2E ở Hoạt động 2 | ⏳ Chưa xử lý |
| CR-10 | Minor (Info) | Nhân viên chặn giờ khi có lời mời `pending` | Lời mời còn hiển thị tới ≤ 1 chu kỳ quét (15 s) trước khi `withdrawn`; `accept` trong khoảng này trả 409 đúng | Chấp nhận theo BR-11/SC-001 | — | **Reject** · Khiêm (PO): hành vi đúng BR-11/SC-001 (≤ 15 s), không cần sửa | — Không sửa |

## 3. Security Findings (câu hỏi cụ thể)

| Câu hỏi | Kết luận | Bằng chứng |
|---|---|---|
| SQL injection? | **Không phát hiện.** Mọi giá trị qua `$n`; nội suy chỉ là hằng số code | `waitlistRepository.js` (`PRIORITY_RANK`, `entrySelect`), `offerRepository.js` (`offerSelect`), lọc `status/outcome` validate whitelist ở service trước |
| Bệnh nhân A chấp nhận/từ chối lời mời của B? | **Không.** Kiểm tra sở hữu ở service (`findOwnedOffer`), không dựa vào header/vai trò | `offerService.js:135–139`; test AC-02.8, AC-07.10 |
| Nhiều bệnh nhân cùng nhận một slot? | **Không** cho slot (khóa dòng + `one_active_appointment_per_slot`, test AC-02.7 5 vòng). ⚠️ Nhưng **một bệnh nhân nhận 2 slot cho 1 nhu cầu được** — CR-01 | `offerService.js:153–176` |
| Sweeper chạy chồng? | **An toàn.** Trong tiến trình: cờ `running`; giữa kick/sweeper/nhiều bản sao: `for update skip locked` + `update … where status='pending'` + `one_pending_offer_per_slot` | `offerSweeper.js:10–21`, `slotReleaseRepository.js:13–22`; test AC-07.7 |
| Lộ lỗi DB? | Code mới bắt `23505` ⇒ 409 tiếng Việt. Lỗi khác vẫn rơi xuống handler cũ `server.js` (lỗi có sẵn) | `waitlistService.js` `addEntry`, `offerService.js` `accept` |
| XSS ở UI mới? | Không phát hiện — mọi dữ liệu render qua `escapeHtml` | `public/js/views/offers.js`, `waitlist.js` |

## 4. Maintainability Issues
- `offerService.js` ~240 dòng gồm Engine + phản hồi bệnh nhân + đọc — vẫn một trách nhiệm ("vòng đời lời mời") nhưng nên tách `offerEngine` / `offerResponse` nếu thêm tính năng.
- Mẫu `withTransaction` lặp lại ở `appointmentService`/`slotService` (code cũ tự viết begin/commit) — có thể gom về `db/pool.js`.

## 5. Refactoring Suggestions
1. Đưa `withTransaction` vào `src/db/pool.js` và dùng chung (không đổi hành vi).
2. Gom định dạng thời gian về một quy ước: API trả ISO UTC, UI định dạng (giải quyết CR-02 triệt để).
3. Tách `toPatientView` thành mapper riêng nếu thêm vai trò khác xem lời mời.

## 6. Recommended Actions
| Ưu tiên | Hành động |
|---|---|
| 1 | Sửa **CR-01** + test tái hiện (FIX NOW) |
| 2 | Sửa **CR-02** (FIX NOW) |
| 3 | Đưa CR-03…CR-09 vào `development-handoff.md` mục TECH DEBT |

## 7. Điểm chưa chắc chắn / không xác minh được
- Chưa kiểm thử với **nhiều bản sao ứng dụng thật**; độ an toàn suy ra từ cơ chế khóa DB + test song song trong một tiến trình.
- Không đo hiệu năng với dữ liệu lớn (chỉ có chỉ mục theo thiết kế).
- CR-03 suy ra từ code + HT-GAP-01, **chưa tái hiện** bằng khởi động lại thật. *(Cập nhật 03/12: QA tái hiện được ở Activity 2 — DEF-01 — và đã sửa.)*

> **Ghi chú quy trình:** CR-01 và CR-02 được AI sửa trong phiên chạy liên tục **trước** khi có quyết định của nhóm; DEV đã review lại diff và test (`coding-log.md` "Fixes from review") rồi mới xác nhận Accept. Lần sau: dừng sau Bước 5.1 chờ Decision rồi mới sửa (HUONG-DAN dòng 377, WB-3 Bước 4).

## 9. Human Decision

| Vai trò | Người | Trách nhiệm | Ngày |
|---|---|---|---|
| DEV | Vũ Thành Huy | Quyết định Accept/Reject các phát hiện kỹ thuật (CR-01, 02, 05–09); xác nhận bản sửa và kết quả chạy lại test (64/64) | 02/12/2026 |
| PO | Nguyễn Hòa Khiêm | Chấp nhận rủi ro nghiệp vụ còn lại (CR-03, CR-04) và quyết định CR-10 | 02/12/2026 |
| QA | Trần Minh Vương | Ghi nhận CR-03, CR-09 vào phạm vi kiểm thử Hoạt động 2 | 02/12/2026 |

**AI phát hiện giá trị nhất:** CR-01 (62 test xanh vẫn còn lỗi nghiệp vụ). **Đề xuất bị từ chối:** CR-05 (đổi 403 → 404 trái spec đã chốt), CR-10 (không phải lỗi).

---

## 8. Kết quả Bước 5.2 — xử lý các mục Accept + FIX NOW

| ID | Sửa ở | Test chứng minh | Ghi chú |
|---|---|---|---|
| CR-01 | `offerService.accept` khóa mục chờ (`for no key update`) → slot → lời mời; mục chờ không còn `waiting` ⇒ rút + 409; rút lời mời `pending` khác của mục chờ + sự kiện `withdrawn` + kick; `migrate.js` thêm lý do `withdrawn` (idempotent `drop/add constraint`) | `AC-02.12 … lời mời pending khác … bị rút` (trước khi sửa: **đỏ**, accept thứ hai trả 200); `AC-02.12 … chấp nhận đồng thời …` (5 vòng) | Test đồng thời phát hiện thêm **deadlock** (1/5 vòng trả 500) với thứ tự khóa slot → mục chờ ⇒ đổi sang mục chờ → slot. Spec/plan/data-model/tasks cập nhật **trước** code (Nguyên tắc VII) |
| CR-02 | `waitlistRepository`, `slotReleaseRepository` trả ISO-8601 UTC; `public/js/views/waitlist.js` định dạng `toLocaleString("vi-VN")` | AC-06.1, AC-08.3 vẫn xanh | Chỉ đổi định dạng ở 2 endpoint mới |

**Sau sửa:** `npm test` → 64/64 (chạy 3 lần liên tiếp), `npm run lint` → 0 lỗi. Không còn mục Critical nào; mục Major CR-01 đã sửa, CR-03/CR-04 được PO chấp nhận là rủi ro có chủ đích. CR-03…CR-09 giữ nguyên → TECH DEBT trong `development-handoff.md`.

## 10. Cập nhật sau Activity 2 (03/12/2026)

CR-03 được QA tái hiện bằng server thật (QA-04: server thoát `exit code 1`, lỗi `23505` tại `src/db/seed.js:99`) và ghi thành **DEF-01 (High)**. Quyết định "Accept — TECH DEBT" ở §9 được thay bằng **sửa ngay**: seed tạo lịch hẹn mẫu bằng `on conflict (id) do nothing` và giữ trạng thái slot hiện tại trừ khi có lịch hoạt động. Kết quả: `npm test` 66/66, `npm run test:qa` 8/8, lint 0. Chi tiết: `coding-log.md` "Fix DEF-01", `../activity2-qa/test-analysis-report.md`.

> **Ghi chú đọc:** số liệu ở đầu báo cáo (62/62 test, 48/48 AC) là tại thời điểm review (trước Bước 5.2). Số liệu hiện tại: 66/66 test, 50/50 AC — xem §8, §10.
