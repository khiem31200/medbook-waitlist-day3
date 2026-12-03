# Buổi 3 – Hoạt động 1: Danh sách chờ (Waiting List) cho MedBook

Development Package của tính năng **Quản lý linh hoạt danh sách chờ**: khi một khung giờ khám trống, hệ thống tự mời bệnh nhân phù hợp nhất trong danh sách chờ. Bệnh nhân có 15 phút để chấp nhận; nếu từ chối hoặc không phản hồi, lời mời tự chuyển cho người kế tiếp.

- **Repo:** https://github.com/khiem31200/medbook-waitlist-day3 — nhánh `feature/waitlist`
- **Spec:** [`specs/001-waiting-list/`](../../../specs/001-waiting-list/)
- **Trình bày 5 phút (WB-3):** [`presentation-5phut.html`](presentation-5phut.html) — 5 nội dung: Task · Implementation · Verification · Human–AI · Quality Gate
- **Bản đầy đủ:** [`presentation.html`](presentation.html) (13 slide). Mở bằng trình duyệt, chuyển slide bằng phím ← →, xuất PDF bằng Ctrl+P
- **Activity 2 (QA):** [`../activity2-qa/`](../activity2-qa/README.md) — QA Assessment: **Ready for Next Stage**

## Kết quả

| Hạng mục | Kết quả |
|---|---|
| Task | 44/44 hoàn thành (gồm T043–T044 sửa DEF-01 từ QA) |
| Tiêu chí chấp nhận (AC) | 50/50 có test |
| Test | 66/66 đạt (14 test cũ giữ nguyên, 52 test mới) · QA tích hợp 8/8 (`npm run test:qa`) |
| Lint | 0 lỗi |
| Coverage | 88% dòng (Offer Engine 96%) |
| Dependency mới | 0 |
| Quality Gate | **PASS – Ready for QA** — Trần Minh Vương (QA), 02/12/2026 |
| Sau QA (Activity 2) | DEF-01 (= CR-03, server không khởi động lại được) đã sửa 03/12/2026 · QA Assessment: **Ready for Next Stage** |

- Đã chạy thử trên UI thật: hủy lịch → bệnh nhân trong danh sách chờ nhận lời mời → chấp nhận → có lịch hẹn. Lời mời quá hạn tự chuyển cho người kế tiếp.
- Review phát hiện lỗi "một mục chờ sinh ra 2 lịch hẹn" mà test chưa bắt được. Khi sửa thì lộ ra deadlock; cả hai đã sửa xong.
- QA (Activity 2) tái hiện rủi ro CR-03 thành DEF-01: seed ghi đè dữ liệu làm server không khởi động lại được. Đã sửa theo quy trình tài liệu trước (FR-019, AC-07.12, T043–T044), test đỏ → sửa → xanh.

## Nội dung thư mục

| Bước | Tệp | Nội dung |
|---|---|---|
| 0 | [`00-setup.md`](00-setup.md) | Thiết lập môi trường, dựng Specification Package |
| 1 | [`01-analyze-report.md`](01-analyze-report.md) | Kết quả analyze (2 lỗi CRITICAL đã sửa trong tài liệu) |
| 1 | [`task-plan.md`](task-plan.md) | Kế hoạch lập trình, chia 3 đợt |
| 2 | [`02-checklist-review.md`](02-checklist-review.md) | Rà soát checklist 30/30 |
| 2 | [`development-context.md`](development-context.md) | Ngữ cảnh phát triển *(HUONG-DAN gọi là `dev-context.md`)* |
| 3 | [`coding-log.md`](coding-log.md) | Nhật ký 3 đợt code và các sửa đổi sau review |
| 4 | [`unit-test-report.md`](unit-test-report.md) | Bảng AC → test, độ bao phủ |
| 5 | [`review-report.md`](review-report.md) | 10 phát hiện từ review (0 Critical; Major CR-01, CR-03 đã sửa) |
| 6 | [`06-converge-report.md`](06-converge-report.md) | Đối chiếu code với spec |
| 6 | [`api-specification.md`](api-specification.md) | 8 API mới và 2 API cũ có hành vi thay đổi |
| 6 | [`development-handoff.md`](development-handoff.md) | Tài liệu bàn giao QA + Quality Gate theo 6 tiêu chí WB-3 (§9) — **QA đọc file này trước** *(HUONG-DAN gọi là `dev-handoff.md`)* |
| 6 | [`quality-gate.md`](quality-gate.md) | Đánh giá 7 tiêu chí, quyết định cuối (§5) + cập nhật sau QA (§7) |
| — | [`presentation-5phut.html`](presentation-5phut.html) | Slide trình bày 5 phút theo khung WB-3 |
| — | [`presentation.html`](presentation.html) | Slide trình bày đầy đủ (13 slide) |
| — | `assets/` | Ảnh chụp UI |

## Cách chạy

```bash
docker compose up db -d
export DATABASE_URL="postgres://medbook:medbook@localhost:55432/medbook"
npm ci && npm run db:migrate && npm run db:seed
npm test && npm run lint     # kỳ vọng: 66 pass, 0 lỗi lint
npm run test:qa              # QA tích hợp trên server thật: 8 pass
npm start                    # http://localhost:4300 — mật khẩu demo: demo123
```

Kịch bản thử nhanh: xem [`development-handoff.md` §2](development-handoff.md).

## Nhóm & vai trò

| Thành viên | Vai trò | Phạm vi phê duyệt |
|---|---|---|
| Nguyễn Hòa Khiêm | **PO** | Phạm vi, quyết định nghiệp vụ, chấp nhận rủi ro nghiệp vụ |
| Vũ Thành Huy | **DEV** | Chiến lược lập trình, quyết định kỹ thuật, review code |
| Trần Minh Vương | **QA — kiểm soát đầu ra** | Chấp nhận kết quả test, quyết định Quality Gate |
