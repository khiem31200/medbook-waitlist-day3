# Test Execution Report — Danh sách chờ (Activity 2 · Bước 2)

> **Loại kiểm thử đã chọn** (`qa-context.md` §7): **Integration** + **API** (tự động) và **End-to-End trên UI** (Chrome).
> **Môi trường:** Windows 11 · Node v26.13.1 · PostgreSQL 16 (Docker, cổng 55432) · nhánh `feature/waitlist` · ngày 03/12/2026.
> **Test source:** [`tests/qa/waitlist.qa.test.js`](../../../tests/qa/waitlist.qa.test.js) — chạy `DATABASE_URL=postgres://medbook:medbook@localhost:55432/medbook npm run test:qa`.
> **Điểm khác bộ unit test:** mỗi kịch bản khởi động **`node server.js` thật** trong tiến trình con (migrate + seed + sweeper theo timer), gọi qua HTTP như client thật, **không** gọi Engine trực tiếp.

## 1. Test Scenarios & kết quả

| ID | Loại | Mục tiêu | BR / AC | Test data / điều kiện | Expected | Kết quả |
|---|---|---|---|---|---|:-:|
| QA-01 | E2E-API | Vòng đời đầy đủ qua luồng cũ: hủy → mời → chấp nhận (online) → xuất hiện ở lịch bệnh nhân & nhân viên → nhân viên xác nhận → **nhân viên hủy** → mời người kế tiếp | AC-01.1, AC-02.1, AC-02.11, Q20, BR-05 | Seed reset; slot 2099-01-20 08:30 BS. Hùng; An (urgent), Huy (normal); Linh đặt rồi hủy | An nhận lời mời ≤ 3 s; lịch `online` hiện ở 2 màn hình; sau khi nhân viên hủy, Huy được mời, An không | ✅ Pass |
| QA-02 | Integration | Sweeper **chạy theo timer thật** xử lý hết hạn | AC-07.2, BR-04, BR-05 · CR-09 | `OFFER_SWEEP_INTERVAL_SECONDS=1`; dời `expires_at` về quá khứ (không gọi Engine) | Trong ≤ 5 s: lời mời An `expired`, Huy `pending` | ✅ Pass (~2,2 s) |
| QA-03 | Integration | Công tắc rollback + xử lý tồn đọng khi khởi động | AC-01.16, AC-07.8 | Server 1: `OFFER_ENGINE_ENABLED=false`, hủy lịch; dừng; Server 2: bật lại | Server 1: hủy như cũ, không lời mời. Server 2: lời mời xuất hiện ≤ 3 s sau khởi động | ✅ Pass |
| QA-04 | Integration | Khởi động lại server sau khi slot mẫu #2 được đặt lại | CR-03 · HT-GAP-01 · Nguyên tắc vận hành | Seed reset; An hủy lịch #1 (slot #2); Linh đặt slot #2; dừng và khởi động lại server | Server khởi động lại, `/health` 200 | ❌ **Fail** — xem DEF-01 |
| QA-05 | API | 5 yêu cầu **đồng thời** trên 1 slot: 1 chấp nhận lời mời + 4 bệnh nhân đặt trực tiếp, 3 vòng | BR-06, AC-02.7 | Mỗi vòng reset DB + server mới | Đúng 1 thành công (200/201), còn lại 409, không 5xx, 1 lịch hoạt động | ✅ Pass (3/3 vòng) |
| QA-06 | API | Biên lead time 30 phút theo **giờ Việt Nam** | BR-10, AC-01.9, HT-GAP-23 | Slot hôm nay còn 25 phút và 35 phút (giờ `Asia/Ho_Chi_Minh`) | 25' ⇒ không mời; 35' ⇒ có lời mời | ✅ Pass |
| QA-07 | API | Hồi quy hợp đồng API cũ | Nguyên tắc I, Q29 | `PUT /slots/2|99999|3`, `cancel` 2 lần, đặt 2 lịch trùng giờ | Mã lỗi & thông báo y như cũ; response `cancel` đủ 15 trường; đặt trực tiếp trùng giờ vẫn 201 | ✅ Pass |
| QA-08 | API | Bảo mật: phân quyền, chuỗi tiêm SQL, quyền sở hữu | BR-09, AC-08.4, AC-02.8, AC-07.10 | 5 payload tiêm SQL vào query/body/path; bệnh nhân B thao tác lời mời của A | 403/401 đúng chỗ; payload độc hại ⇒ 400, không lộ SQL, bảng `slots` còn nguyên; B ⇒ 403 | ✅ Pass |
| QA-E2E-1 | E2E UI | Bệnh nhân thấy thẻ lời mời, chọn "Tư vấn online", bấm **Chấp nhận** trên Chrome | AC-01.1, AC-02.1, FR-017 | Đăng nhập `an@medbook.local` qua form; dữ liệu dựng qua API (slot ngày mai 09:00) | Thẻ có đếm ngược; sau khi bấm: thẻ "Đã chấp nhận", lịch mới ở "Lịch của tôi", có toast | ✅ Pass — [`assets/e2e-1`](assets/e2e-1-patient-offer.jpg), [`e2e-2`](assets/e2e-2-patient-accepted.jpg) |
| QA-E2E-2 | E2E UI | Nhân viên xem kết quả trên màn hình "Danh sách chờ" | AC-08.1–08.3, CR-02 | Đăng nhập `mai.staff@` | An không còn trong danh sách chờ; lời mời "Đã chấp nhận"; slot "Hủy lịch → Đã gửi lời mời"; giờ hiển thị theo giờ VN | ✅ Pass — [`assets/e2e-3`](assets/e2e-3-staff-view.jpg) |
| QA-P1 | API (thăm dò) | Header xác thực dạng lỏng trên API mới | OQ-QA-3 · HT-GAP-11 | `X-Demo-User-Id`: `2`, `2abc`, `2 or 1=1`, `abc` gọi `GET /api/waitlist` | `2abc`, `2 or 1=1` nên bị từ chối | ⚠️ **Quan sát** — 200, 200, 200, 401 (xem OBS-01) |

**Tổng:** 10 kịch bản kiểm thử + 1 thăm dò · **Pass 9 · Fail 1 · Quan sát 1**. Bộ tự động `npm run test:qa`: `tests 8 · pass 7 · fail 1` (thời gian ~28 s).

**Hồi quy:** chạy lại bộ unit + API của Activity 1 sau khi thêm script `test:qa`: `npm test` → 64/64 pass; `npm run lint` → 0 lỗi.

## 2. Defects & hành vi bất thường

### DEF-01 — Server không khởi động lại được sau khi slot mẫu được đặt lại (QA-04)
- **Bước tái hiện:** `node src/db/seed.js --reset` → `npm start` → An (`X-Demo-User-Id: 1`) `POST /api/appointments/1/cancel` → Linh (`3`) `POST /api/appointments {slotId: 2}` → dừng server → `npm start`.
- **Thực tế:** tiến trình thoát `exit code 1`, log:
  ```text
  error: duplicate key value violates unique constraint "one_active_appointment_per_slot"
    code: '23505', detail: 'Key (slot_id)=(2) already exists.', table: 'appointments'
    at seed (src/db/seed.js:99)
  ```
- **Mong đợi:** server khởi động bình thường, dữ liệu người dùng giữ nguyên (ràng buộc constitution: seed "KHÔNG BAO GIỜ được ghi đè dữ liệu do người dùng … đã tạo ra").
- **Liên hệ:** trùng với CR-03 / HT-GAP-01 đã biết. Tính năng mới làm tình huống này **dễ xảy ra hơn**: mỗi lần hủy lịch giờ đây có thể khiến slot được lấp lại tự động qua lời mời.

### OBS-01 — `X-Demo-User-Id` chấp nhận giá trị có ký tự thừa (QA-P1)
- `"2abc"` và `"2 or 1=1"` được hiểu là user 2 (staff) vì `parseInt` (`src/services/authService.js:35`, `src/utils/validate.js:3–6`). **Không phải SQL injection** (giá trị đã được ép số trước khi vào SQL tham số hóa).
- Lỗi có sẵn (HT-GAP-11), không do feature tạo ra, nhưng áp dụng cho cả 8 API mới vì dùng chung `demoAuth`.

## 3. Acceptance Criteria đã được xác minh ở mức tích hợp

AC-01.1, AC-01.9, AC-01.16, AC-02.1, AC-02.7, AC-02.8, AC-02.11, AC-07.1, AC-07.2, AC-07.8, AC-07.10, AC-08.1–08.4 (+ toàn bộ 49 AC đã pass ở mức unit/API ở lần chạy 1; sau khi sửa DEF-01 là 50 AC gồm AC-07.12 — `unit-test-report.md`).

## 4. Nội dung chưa được kiểm thử

| Nội dung | Lý do |
|---|---|
| Nhiều bản sao ứng dụng chạy song song thật | Môi trường chỉ có 1 máy; cơ chế an toàn (`skip locked`, unique index) đã được kiểm trong 1 tiến trình |
| Hết hạn với `OFFER_TTL_MINUTES` thật (15 phút) | Rút ngắn bằng cách dời `expires_at`; logic so sánh như nhau |
| Hiệu năng / tải | Ngoài phạm vi (chưa có NFR chính thức — OQ-QA-1) |
| Trình duyệt khác Chrome, màn hình mobile | Ngoài phạm vi UI tối thiểu |
| Luồng từ chối trên UI (nút "Từ chối") | Đã phủ ở mức API (AC-07.1); chưa bấm thử trên UI |
| NFR-01→08 của spec chính thức | Chưa có file `waitlist-feature.md` |

## Human Review (👤)

| Người | Nội dung xác nhận |
|---|---|
| Trần Minh Vương (QA) | Xác nhận kết quả thực thi: lần 1 — 9 pass · 1 fail · 1 quan sát; lần 2 sau sửa — 10 pass · 0 fail. DEF-01 là defect thật (đã sửa, Closed – Verified); OBS-01 chỉ là quan sát (lỗi có sẵn HT-GAP-11) — 03/12/2026 |

---

## 5. Lần chạy 2 — sau khi sửa DEF-01 (03/12/2026)

| Bộ | Kết quả |
|---|---|
| `npm run test:qa` | **8/8 pass** — QA-04 từ ❌ → ✅ (server khởi động lại bình thường, `/health` 200) |
| `npm test` (hồi quy unit + API) | **66/66 pass** (thêm 2 test AC-07.12 cho DEF-01) |
| `npm run lint` | 0 lỗi |
| `npm run db:seed` × 3 | Không lỗi |

**Tổng sau sửa:** 10 kịch bản kiểm thử **Pass 10 · Fail 0** · 1 quan sát (OBS-01, không đổi). DEF-01 chuyển trạng thái **Closed (Verified)**.
