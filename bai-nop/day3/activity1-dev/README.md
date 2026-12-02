# Buổi 3 – Hoạt động 1: Danh sách chờ (Waiting List) cho MedBook

Development Package của tính năng **Quản lý linh hoạt danh sách chờ**: khi một khung giờ khám trống, hệ thống tự mời bệnh nhân phù hợp nhất trong danh sách chờ. Bệnh nhân có 15 phút để chấp nhận; nếu từ chối hoặc không phản hồi, lời mời tự chuyển cho người kế tiếp.

- **Repo:** https://github.com/khiem31200/medbook-waitlist-day3 — nhánh `feature/waitlist`
- **Spec:** [`specs/001-waiting-list/`](../../../specs/001-waiting-list/)
- **Trình bày:** [`presentation.html`](presentation.html) — mở bằng trình duyệt, chuyển slide bằng phím ← →, xuất PDF bằng Ctrl+P

## Kết quả

| Hạng mục | Kết quả |
|---|---|
| Task | 42/42 hoàn thành |
| Tiêu chí chấp nhận (AC) | 49/49 có test |
| Test | 64/64 đạt (14 test cũ giữ nguyên, 50 test mới) |
| Lint | 0 lỗi |
| Coverage | 88% dòng (Offer Engine 96%) |
| Dependency mới | 0 |
| Quality Gate | AI đề xuất **PASS có điều kiện** — chờ nhóm quyết định |

- Đã chạy thử trên UI thật: hủy lịch → bệnh nhân trong danh sách chờ nhận lời mời → chấp nhận → có lịch hẹn. Lời mời quá hạn tự chuyển cho người kế tiếp.
- Review phát hiện lỗi "một mục chờ sinh ra 2 lịch hẹn" mà test chưa bắt được. Khi sửa thì lộ ra deadlock; cả hai đã sửa xong.

## Nội dung thư mục

| Bước | Tệp | Nội dung |
|---|---|---|
| 0 | [`00-setup.md`](00-setup.md) | Thiết lập môi trường, dựng Specification Package |
| 1 | [`01-analyze-report.md`](01-analyze-report.md) | Kết quả analyze (2 lỗi CRITICAL đã sửa trong tài liệu) |
| 1 | [`task-plan.md`](task-plan.md) | Kế hoạch lập trình, chia 3 đợt |
| 2 | [`02-checklist-review.md`](02-checklist-review.md) | Rà soát checklist 30/30 |
| 2 | [`dev-context.md`](dev-context.md) | Ngữ cảnh phát triển |
| 3 | [`coding-log.md`](coding-log.md) | Nhật ký 3 đợt code và các sửa đổi sau review |
| 4 | [`unit-test-report.md`](unit-test-report.md) | Bảng AC → test, độ bao phủ |
| 5 | [`review-report.md`](review-report.md) | 10 phát hiện từ review (1 High, đã sửa) |
| 6 | [`06-converge-report.md`](06-converge-report.md) | Đối chiếu code với spec |
| 6 | [`api-specification.md`](api-specification.md) | 8 API mới và 2 API cũ có hành vi thay đổi |
| 6 | [`dev-handoff.md`](dev-handoff.md) | Tài liệu bàn giao QA — **QA đọc file này trước** |
| 6 | [`quality-gate.md`](quality-gate.md) | Đánh giá 7 tiêu chí, quyết định cuối |
| — | [`presentation.html`](presentation.html) | Slide trình bày (13 slide) |
| — | `assets/` | Ảnh chụp UI |

## Cách chạy

```bash
docker compose up db -d
export DATABASE_URL="postgres://medbook:medbook@localhost:55432/medbook"
npm ci && npm run db:migrate && npm run db:seed
npm test && npm run lint     # kỳ vọng: 64 pass, 0 lỗi lint
npm start                    # http://localhost:4300 — mật khẩu demo: demo123
```

Kịch bản thử nhanh: xem [`dev-handoff.md` §2](dev-handoff.md).

## Việc nhóm cần xác nhận 👤

- [ ] `task-plan.md` — mục **Team decision** (phạm vi, người duyệt)
- [ ] `dev-context.md` — dòng **Approved** ở cuối file
- [ ] `coding-log.md` — các mục **Developer decisions**
- [ ] `review-report.md` — cột **Decision**
- [ ] `unit-test-report.md` — mục **Accept results**
- [ ] `quality-gate.md` — **Final decision** (PASS/FAIL). Điều kiện PASS: nhóm chấp nhận CR-03 (seed có thể làm server không khởi động lại được) là nợ kỹ thuật
- [ ] Các quyết định nghiệp vụ trong mục **Clarifications** của `specs/001-waiting-list/spec.md` (lấy từ thiết kế Buổi 2)
