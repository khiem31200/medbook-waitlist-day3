# QA Context — Danh sách chờ (Activity 2 · Bước 1)

> **Vai trò:** QA Lead — Trần Minh Vương. **Đầu vào:** Business Context (`WB-3.docx`, `context/yeu-cau-chuc-nang-moi.md`), Business Rules & AC (`specs/001-waiting-list/spec.md`), Development Package (`bai-nop/day3/activity1-dev/`: `development-handoff.md`, `api-specification.md`, `unit-test-report.md`, `coding-log.md`), source code liên quan.
> **Nguyên tắc:** chỉ thông tin cần cho kiểm thử; không thiết kế test case ở bước này. Thiếu thông tin ⇒ `[Cần xác nhận]`.

## 1. Feature Summary

Khi một khung giờ khám trống (bệnh nhân/nhân viên hủy lịch, nhân viên mở lại slot), hệ thống tự mời **một** bệnh nhân phù hợp nhất trong danh sách chờ (ưu tiên y tế → thời gian đăng ký → chuyên khoa/bác sĩ). Bệnh nhân có 15 phút để chấp nhận (tạo lịch hẹn) hoặc từ chối; từ chối/hết hạn ⇒ tự mời người kế tiếp. Nhân viên thêm bệnh nhân vào danh sách chờ và theo dõi kết quả.
Development Package bàn giao với quyết định **PASS – Ready for QA** (`development-handoff.md` §9), kèm 2 điểm QA phải kiểm kỹ: **CR-03** (khởi động lại server) và **CR-09** (sweeper chạy thật).

## 2. QA Scope

| Trong phạm vi | Ngoài phạm vi |
|---|---|
| US1 mời & chấp nhận · US2 từ chối/hết hạn/chuyển lượt · US3 nhân viên theo dõi (50 AC — gồm AC-07.12 bổ sung sau DEF-01) | Đổi lịch (US-11), bệnh nhân tự rời danh sách (US-04/05), báo bác sĩ, admin, SMS/email (spec §Out of Scope) |
| 8 API mới + 2 API cũ đổi hành vi nội bộ (`cancel`, `PUT /slots/:id`) | Các API cũ không bị chạm (chỉ chạy hồi quy) |
| Tác vụ nền: kick sau response, sweeper định kỳ, xử lý tồn đọng khi khởi động | Hiệu năng tải lớn, nhiều bản sao ứng dụng thật |
| UI tối thiểu: thẻ lời mời (bệnh nhân), màn hình danh sách chờ (nhân viên) | Responsive mobile, trình duyệt khác Chrome |

## 3. Components Under Test

| Thành phần | Vì sao kiểm thử | Nguồn |
|---|---|---|
| `POST/GET /api/waitlist`, `GET /api/patients`, `GET /api/offers`, `GET /api/slot-releases` (staff) | Hợp đồng API mới | `api-specification.md` §1 |
| `GET /api/my-offers`, `POST /api/offers/:id/accept|decline` (patient) | Luồng chính + quyền sở hữu | `api-specification.md` §1 |
| `POST /api/appointments/:id/cancel`, `PUT /api/slots/:id` | Điểm tích hợp với luồng cũ — phải giữ hợp đồng | `api-specification.md` §2 |
| Offer Engine (`offerService`) + outbox `slot_release_events` | Kích hoạt sau commit, chọn ứng viên | `development-handoff.md` §4 |
| Sweeper (`src/jobs/offerSweeper.js`) | Hết hạn tự động, xử lý khi khởi động — **unit test chưa phủ timer thật (CR-09)** | `unit-test-report.md` §4 |
| Khởi động server (`server.js` migrate + seed) | **CR-03**: seed có thể làm crash | `review-report.md` CR-03 |
| UI `public/js/views/offers.js`, `waitlist.js` | Không có test tự động cho UI | `unit-test-report.md` §2b |

## 4. Critical Business Rules

| BR | Quy tắc | Vì sao quan trọng với QA |
|---|---|---|
| BR-06 | Một slot tối đa một lịch hoạt động | Tranh chấp chấp nhận vs đặt trực tiếp — lỗi = 2 người cùng giờ |
| BR-03 | Thứ tự: ưu tiên ↓ → đăng ký sớm ↑ → id ↑ | Mời sai người = khiếu nại công bằng |
| BR-04, BR-05 | Hạn 15 phút; từ chối/hết hạn ⇒ người kế tiếp, không mời lại đúng slot | Phụ thuộc sweeper chạy thật |
| BR-07 | Không mời/không chấp nhận khi trùng giờ | Tránh xung đột lịch |
| BR-09 | Chỉ chủ lời mời được thao tác | Bảo mật |
| BR-10 | Không mời nếu còn < 30 phút (giờ VN) | Múi giờ — DB chạy UTC (HT-GAP-23) |
| BR-11 | Không giữ chỗ; slot mất ⇒ rút lời mời | Hành vi khác trực giác — dễ bị báo lỗi nhầm |
| DA-03 | Mục chờ đã đáp ứng không được mời/chấp nhận thêm | Lỗi CR-01 từng xảy ra ở đây |

## 5. Acceptance Criteria to Verify

- Toàn bộ 50 AC đã có unit/API test ở tầng một tiến trình (`unit-test-report.md` §2). QA **không lặp lại** từng AC mà xác minh ở mức **tích hợp thật** (server chạy như production, Engine/sweeper chạy theo timer):
  - AC-01.1, AC-01.15 (kích hoạt qua luồng cũ, không gọi Engine thủ công)
  - AC-02.1, AC-02.7 (chấp nhận, tranh chấp nhiều người)
  - AC-07.1, AC-07.2, AC-07.8, AC-07.12 (chuyển lượt, hết hạn bằng sweeper thật, khởi động lại — AC-07.12 bổ sung sau DEF-01)
  - AC-01.9 (biên lead time 30 phút theo giờ VN)
  - AC-01.16 (công tắc tắt Engine) + xử lý tồn đọng khi bật lại
  - AC-08.1–08.5 (quyền xem)

## 6. High-Risk Areas

| # | Rủi ro | Mức | Căn cứ |
|---|---|---|---|
| R1 | Server **không khởi động lại được** sau khi slot mẫu được lấp lại (seed ghi đè) | Cao | CR-03, HT-GAP-01 |
| R2 | Sweeper không chạy/chạy sai khi dùng timer thật | Cao | CR-09 — chỉ kiểm E2E thủ công |
| R3 | Tranh chấp nhiều người cùng lấy 1 slot qua HTTP thật | Cao | BR-06 |
| R4 | Lead time lệch múi giờ | Trung bình | HT-GAP-23 |
| R5 | Hồi quy hợp đồng API cũ (`cancel`, `PUT /slots`) | Trung bình | Nguyên tắc I |
| R6 | Vòng lặp nghiệp vụ dài: chấp nhận → nhân viên xác nhận → hủy → mời người kế tiếp | Trung bình | Chưa có test xuyên suốt |
| R7 | Quyền truy cập / dữ liệu đầu vào độc hại | Trung bình | BR-09, CR-04, CR-05 |

## 7. Recommended Testing Strategy

| Loại | Áp dụng cho | Lý do |
|---|---|---|
| **Integration Testing** (server thật chạy như production: `node server.js`, Engine + sweeper theo timer, khởi động/dừng tiến trình) | R1, R2, R6, AC-07.2/07.8, AC-01.16 | Unit test gọi Engine trực tiếp nên không phủ được timer và vòng đời tiến trình |
| **API Testing** (HTTP thật, hộp đen theo `api-specification.md`) | R3, R4, R5, R7 | Kiểm hợp đồng và biên mà không phụ thuộc chi tiết cài đặt |
| **End-to-End Testing** (trình duyệt Chrome) | Luồng chính trên UI | UI không có test tự động |

Đề xuất thực hiện **cả 3 loại**, ưu tiên Integration + API (tự động hóa bằng `node:test`, tách khỏi bộ unit test: `npm run test:qa`).

## 8. Open Questions

| # | Câu hỏi | Ảnh hưởng | Trạng thái |
|---|---|---|---|
| OQ-QA-1 | File spec chính thức `waitlist-feature.md` (NFR-01→08) chưa có — chưa có ngưỡng NFR chính thức để kiểm | Không kiểm được NFR theo đúng ngưỡng của khóa học | Đã xử lý tạm: đã tìm trên máy, Google Drive, lịch sử git, remote khóa học — không có file. QA kiểm theo spec nhóm tự xây (`specs/001-waiting-list/spec.md`); NFR chính thức ghi thành rủi ro RR-4 (`qa-assessment.md`). Khiêm (PO) xin file từ giảng viên |
| OQ-QA-2 | CR-03 đã được PO chấp nhận là nợ kỹ thuật — nếu QA tái hiện được, có chặn phát hành không? | Quyết định Release Readiness | ✅ Đã giải quyết: QA tái hiện (DEF-01) ⇒ nhóm quyết định sửa ngay (03/12/2026) |
| OQ-QA-3 | Header `X-Demo-User-Id` chấp nhận giá trị dạng `"2abc"` (HT-GAP-11, có sẵn) — có tính là lỗi của feature mới không? | Phân loại defect | ✅ Đã giải quyết: **không** tính là lỗi của feature — ghi thành quan sát OBS-01 (lỗi có sẵn HT-GAP-11; xác thực demo cố ý yếu theo constitution), giữ làm nợ kỹ thuật (OI-2) |

## Human Review (👤)

| Người | Nội dung xác nhận |
|---|---|
| Trần Minh Vương (QA) | Xác nhận phạm vi kiểm thử §2, rủi ro ưu tiên §6 và chọn 3 loại kiểm thử §7 (Integration + API + E2E UI) — 03/12/2026 |
