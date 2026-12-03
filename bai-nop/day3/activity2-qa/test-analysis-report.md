# Test Analysis Report — Danh sách chờ (Activity 2 · Bước 3)

> **Đầu vào:** [`test-execution-report.md`](test-execution-report.md), Business Context, Development Package (`bai-nop/day3/activity1-dev/development-handoff.md`), source code liên quan.
> **Nguyên tắc:** AI phân tích và đề xuất nguyên nhân; QA/Human xác nhận defect, nguyên nhân và hướng xử lý. **Không** kết luận Release Readiness ở bước này.

## 1. Test Execution Summary

| Loại | Kịch bản | Pass | Fail | Quan sát |
|---|:-:|:-:|:-:|:-:|
| Integration (server thật) | QA-02, QA-03, QA-04 | 2 | **1** | — |
| E2E qua API | QA-01 | 1 | — | — |
| API | QA-05, QA-06, QA-07, QA-08 | 4 | — | — |
| E2E UI (Chrome) | QA-E2E-1, QA-E2E-2 | 2 | — | — |
| Thăm dò | QA-P1 | — | — | **1** |
| **Tổng** | **11** | **9** | **1** | **1** |

Hồi quy Activity 1 (lần chạy 1): `npm test` 64/64 pass, lint 0. *(Sau khi sửa DEF-01: 66/66 — xem §7.)*
Hai rủi ro Development Package yêu cầu QA kiểm kỹ: **CR-09 (sweeper) — đạt** (QA-02, QA-03); **CR-03 (khởi động lại) — tái hiện được lỗi** (QA-04).

## 2. Defects Identified

| ID | Tiêu đề | Mức độ | Trạng thái | Kịch bản |
|---|---|---|---|---|
| **DEF-01** | Server không khởi động lại được sau khi slot mẫu #2 được đặt lại | **High** | ✅ **Closed (Verified)** 03/12/2026 — đã sửa, QA-04 pass | QA-04 |
| OBS-01 | `X-Demo-User-Id` chấp nhận `"2abc"`, `"2 or 1=1"` | Low (quan sát, lỗi có sẵn) | Đã biết (HT-GAP-11) | QA-P1 |

## 3. Impact Assessment

### DEF-01 — High
| Khía cạnh | Đánh giá |
|---|---|
| Ảnh hưởng | **Mất dịch vụ toàn bộ**: `npm start` / `docker compose up` thoát với `exit code 1`, không phục hồi được nếu không can thiệp DB. Ảnh hưởng mọi người dùng, không chỉ tính năng danh sách chờ |
| Business Rule / ràng buộc bị vi phạm | Ràng buộc kỹ thuật của constitution: seed "chạy lại được nhiều lần … KHÔNG BAO GIỜ được ghi đè dữ liệu do người dùng … đã tạo ra"; HT-GAP-01 |
| AC bị ảnh hưởng | **AC-07.8** (sau khởi động lại, lời mời quá hạn vẫn được xử lý) — đúng khi server lên được, nhưng không còn ý nghĩa khi server không lên |
| Khả năng xảy ra | **Cao hơn trước khi có feature**: hủy lịch mẫu #1 giờ có thể khiến slot #2 được tự động lấp lại qua lời mời → chỉ cần 1 lần khởi động lại là sập. Tái hiện ổn định 2/2 lần chạy |
| Phạm vi dữ liệu | Chỉ xảy ra với lịch mẫu id 1, 2 của seed; dữ liệu do người dùng tạo không bị hỏng (giao dịch rollback) |

### OBS-01 — Low
- Xác thực demo **cố ý yếu** theo constitution ("một header … giả mạo được — không thay bằng xác thực thật"). Giá trị đã ép số trước khi vào SQL tham số hóa ⇒ **không** có SQL injection.
- Quyền sở hữu lời mời vẫn kiểm ở tầng service theo `patientId` của user ⇒ BR-09 không bị phá vỡ ngoài phạm vi đã chấp nhận của xác thực demo.

## 4. Possible Root Causes

**DEF-01** (đã đối chiếu code, mức tin cậy cao):
- `src/db/seed.js:99–108` upsert lịch hẹn mẫu bằng `on conflict (id) do update set … status = excluded.status` ⇒ mỗi lần khởi động, lịch #1 (đã bị hủy) bị **hồi sinh** về `booked` trên slot #2.
- Slot #2 lúc đó đã có lịch hoạt động khác (Linh đặt trực tiếp, hoặc người chấp nhận lời mời) ⇒ vi phạm unique index `one_active_appointment_per_slot` ⇒ lỗi `23505` không được bắt ⇒ `server.js:57–62` gọi `process.exit(1)`.
- `server.js:56` chạy `migrateAndSeed()` (không reset) ở **mọi** lần khởi động ⇒ lỗi lặp lại vĩnh viễn.

**OBS-01:** `authService.authenticateByHeader` dùng `toInt` (`parseInt`) thay vì kiểm tra số nguyên chặt như `toStrictId` của code mới.

## 5. Hướng xử lý đề xuất & Regression Tests

| Defect | Hướng xử lý đề xuất | Chi phí | Regression tests cần chạy sau khi sửa |
|---|---|---|---|
| DEF-01 | Seed lịch hẹn mẫu dùng `on conflict (id) do nothing` (chỉ tạo nếu chưa có, không ghi đè trạng thái). Theo Nguyên tắc VII: thêm AC/task vào `spec.md`/`tasks.md` trước khi sửa | Thấp (1 câu SQL) | **QA-04** phải pass · thêm unit test "seed chạy 2 lần sau khi người dùng đã hủy/đặt lại không lỗi" · `npm test` 64/64 (đặc biệt test `cancel appointment returns its slot to available` dùng reset nên không bị ảnh hưởng) · QA-01…QA-08 |
| OBS-01 | Giữ nguyên trong phạm vi demo (TECH DEBT) — hoặc đổi `authenticateByHeader` sang `toStrictId` (ảnh hưởng hợp đồng cũ ⇒ cần quyết định theo Nguyên tắc I) | Thấp | 14 test `api.test.js` (đặc biệt 2 test xác thực demo) + QA-08 |

## 6. Open Issues

| # | Vấn đề | Cần ai quyết |
|---|---|---|
| OI-1 | DEF-01 trước đây được PO chấp nhận là nợ kỹ thuật (CR-03) **khi chưa tái hiện**. Nay đã tái hiện với mức ảnh hưởng "mất dịch vụ" — có giữ quyết định chấp nhận rủi ro hay yêu cầu sửa trước khi phát hành? | PO (Khiêm) + QA (Vương) — ✅ **Quyết định: sửa ngay**; đã sửa và QA xác minh 03/12 (§7) |
| OI-2 | OBS-01 có đưa vào phạm vi sửa không, khi đổi sẽ chạm hành vi xác thực của 16 endpoint cũ? | PO + DEV (Huy) — ✅ **Quyết định: giữ làm nợ kỹ thuật** (xác thực demo cố ý yếu theo constitution; sửa sẽ chạm 16 endpoint cũ — Nguyên tắc I) |
| OI-3 | Chưa có NFR chính thức (`waitlist-feature.md`) để đánh giá hiệu năng / độ trễ | Giảng viên / PO — ⏳ Còn mở: Khiêm (PO) xin file `waitlist-feature.md`; tạm ghi rủi ro RR-4 |

## Human Decision (👤)

| Người | Nội dung xác nhận |
|---|---|
| Trần Minh Vương (QA) | Xác nhận DEF-01 là defect thật mức High; nguyên nhân §4; regression §5 (đã chạy đủ sau khi sửa — §7) — 03/12/2026 |
| Nguyễn Hòa Khiêm (PO) | **OI-1:** yêu cầu sửa DEF-01 ngay (không giữ làm nợ kỹ thuật) — đã sửa và QA xác minh. **OI-2:** giữ header dạng `"2abc"` (HT-GAP-11) làm nợ kỹ thuật. **OI-3:** còn mở, phụ trách xin spec chính thức — 03/12/2026 |
| Vũ Thành Huy (DEV) | **Xác nhận nguyên nhân gốc** như §4: seed upsert lịch hẹn mẫu (`on conflict … do update`) hồi sinh lịch #1 đã hủy ⇒ trùng `one_active_appointment_per_slot` ⇒ `process.exit(1)`; bổ sung nguyên nhân phụ phát hiện khi sửa: slot mẫu bị đặt lại `booked` (`else excluded.status`). **Hướng sửa đã thực hiện** (§7): lịch hẹn mẫu `on conflict (id) do nothing`, slot mẫu giữ trạng thái hiện tại trừ khi có lịch hoạt động; tài liệu cập nhật trước (FR-019, AC-07.12, T043–T044); regression 66/66 unit, 8/8 QA, lint 0 — 03/12/2026 |

---

## 7. Kết quả xử lý DEF-01 (03/12/2026)

| Mục | Nội dung |
|---|---|
| Quyết định | Sửa ngay (không giữ làm nợ kỹ thuật) — OI-1 đã giải quyết |
| Tài liệu sửa trước | `spec.md`: FR-019, AC-07.12 · `tasks.md`: T043, T044 (Nguyên tắc VII) |
| Sửa code | `src/db/seed.js`: lịch hẹn mẫu `on conflict (id) do nothing`; slot mẫu giữ trạng thái hiện tại (`else slots.status`) trừ khi có lịch hoạt động |
| Nguyên nhân thứ hai phát hiện khi sửa | Seed cũng đặt lại slot đã giải phóng về `booked` ⇒ slot bị chặn, lời mời đang chờ bị rút. Đã sửa cùng lúc (AC-07.12 b) |
| Regression đã chạy | QA-04 ✅ · AC-07.12 (a)(b) ✅ (đỏ trước khi sửa) · `npm test` 66/66 · `npm run test:qa` 8/8 · `db:seed` × 3 không lỗi · `tests/api.test.js` không đổi |
| Trạng thái | **Closed (Verified)** |
