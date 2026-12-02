# Buổi 3 – Hoạt động 1: Danh sách chờ (Waiting List) cho MedBook

Development Package của tính năng **Quản lý linh hoạt danh sách chờ**: khi một khung giờ khám trống, hệ thống tự mời bệnh nhân phù hợp nhất trong danh sách chờ. Bệnh nhân có 15 phút để chấp nhận; nếu từ chối hoặc không phản hồi, lời mời tự chuyển cho người kế tiếp.

- **Repo:** https://github.com/khiem31200/medbook-waitlist-day3 — nhánh `feature/waitlist`
- **Spec:** [`specs/001-waiting-list/`](../../../specs/001-waiting-list/)
- **Trình bày 5 phút (WB-3):** [`presentation-5phut.html`](presentation-5phut.html) — 5 nội dung: Task · Implementation · Verification · Human–AI · Quality Gate
- **Bản đầy đủ:** [`presentation.html`](presentation.html) (13 slide). Mở bằng trình duyệt, chuyển slide bằng phím ← →, xuất PDF bằng Ctrl+P

## Kết quả

| Hạng mục | Kết quả |
|---|---|
| Task | 42/42 hoàn thành |
| Tiêu chí chấp nhận (AC) | 49/49 có test |
| Test | 64/64 đạt (14 test cũ giữ nguyên, 50 test mới) |
| Lint | 0 lỗi |
| Coverage | 88% dòng (Offer Engine 96%) |
| Dependency mới | 0 |
| Quality Gate | **PASS – Ready for QA** — Trần Minh Vương (QA), 02/12/2026 |

- Đã chạy thử trên UI thật: hủy lịch → bệnh nhân trong danh sách chờ nhận lời mời → chấp nhận → có lịch hẹn. Lời mời quá hạn tự chuyển cho người kế tiếp.
- Review phát hiện lỗi "một mục chờ sinh ra 2 lịch hẹn" mà test chưa bắt được. Khi sửa thì lộ ra deadlock; cả hai đã sửa xong.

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
| 5 | [`review-report.md`](review-report.md) | 10 phát hiện từ review (1 High, đã sửa) |
| 6 | [`06-converge-report.md`](06-converge-report.md) | Đối chiếu code với spec |
| 6 | [`api-specification.md`](api-specification.md) | 8 API mới và 2 API cũ có hành vi thay đổi |
| 6 | [`development-handoff.md`](development-handoff.md) | Tài liệu bàn giao QA + Quality Gate theo 6 tiêu chí WB-3 (§9) — **QA đọc file này trước** *(HUONG-DAN gọi là `dev-handoff.md`)* |
| 6 | [`quality-gate.md`](quality-gate.md) | Đánh giá 7 tiêu chí, quyết định cuối |
| — | [`presentation-5phut.html`](presentation-5phut.html) | Slide trình bày 5 phút theo khung WB-3 |
| — | [`presentation.html`](presentation.html) | Slide trình bày đầy đủ (13 slide) |
| — | `assets/` | Ảnh chụp UI |

## Cách chạy

```bash
docker compose up db -d
export DATABASE_URL="postgres://medbook:medbook@localhost:55432/medbook"
npm ci && npm run db:migrate && npm run db:seed
npm test && npm run lint     # kỳ vọng: 64 pass, 0 lỗi lint
npm start                    # http://localhost:4300 — mật khẩu demo: demo123
```

Kịch bản thử nhanh: xem [`development-handoff.md` §2](development-handoff.md).

## Nhóm & vai trò

| Thành viên | Vai trò | Phạm vi phê duyệt |
|---|---|---|
| Nguyễn Hòa Khiêm | **PO** | Phạm vi, quyết định nghiệp vụ, chấp nhận rủi ro nghiệp vụ |
| Vũ Thành Huy | **DEV** | Chiến lược lập trình, quyết định kỹ thuật, review code |
| Trần Minh Vương | **QA — kiểm soát đầu ra** | Chấp nhận kết quả test, quyết định Quality Gate |

## Phê duyệt theo từng thành viên 👤

> Mỗi người mở đúng file và dòng bên dưới để **đọc lại nội dung đã được ghi dưới tên mình**. Không đồng ý mục nào thì báo nhóm để sửa trước khi bàn giao. Ngày phê duyệt: 02/12/2026.

### 1. Nguyễn Hòa Khiêm — PO

| # | Đã phê duyệt | File · vị trí | Trạng thái |
|---|---|---|---|
| K1 | Dùng repo riêng `medbook-waitlist-day3`; Specification Package đầu vào đạt; baseline 14/14 test | [`00-setup.md`](00-setup.md) · mục "👤 Kiểm tra đầu vào" (dòng 38–43) | ✅ Đã duyệt |
| K2 | **Phạm vi:** US1 + US2 + US3 (T001–T038, 3 đợt) · **Ưu tiên:** US1 > US2 > US3 · **Điều chỉnh ước lượng:** T020 L→XL, T011 S→M, phát sinh T039–T042 | [`task-plan.md`](task-plan.md) · §8 Team decision (dòng 103–110) | ✅ Đã duyệt |
| K3 | Quyết định nghiệp vụ còn mở ở Bước 2.2: trạng thái đã đọc/chưa đọc → ngoài phạm vi; SLA ≤ 15 s; lưu lịch sử từ chối/hết hạn; không mời lời mời trùng giờ (DA-07); mặc định chọn phương án đơn giản nhất | [`02-checklist-review.md`](02-checklist-review.md) · "Quyết định 2.2" (dòng 28–37), ô ký (dòng 43) | ✅ Đã ký |
| K4 | 26 quyết định nghiệp vụ Q01–Q30 (hạn 15 phút, không giữ chỗ, không làm đổi lịch, lead time 30 phút, múi giờ VN, …) | `specs/001-waiting-list/spec.md` · §Clarifications (dòng 168, 197) | ✅ Đã duyệt qua K3 |
| K5 | Chấp nhận rủi ro nghiệp vụ là nợ kỹ thuật: **CR-03** (seed có thể làm server không khởi động lại được), **CR-04** (staff xem danh sách mọi bệnh nhân) · **Reject CR-10** (không phải lỗi) | [`review-report.md`](review-report.md) · cột Decision (dòng 19–32) và §9 Human Decision (dòng 70) | ✅ Đã quyết định |
| K6 | Đồng ý các ngoại lệ CR-03, CR-04 khi chốt Quality Gate; xác nhận phạm vi bàn giao | [`quality-gate.md`](quality-gate.md) §5 (dòng 40) · [`development-handoff.md`](development-handoff.md) §9 (dòng 129) | ✅ Đã đồng ý |

### 2. Vũ Thành Huy — DEV

| # | Đã phê duyệt | File · vị trí | Trạng thái |
|---|---|---|---|
| H1 | **Chiến lược lập trình** (§5): Offer Engine gọi sau response + sweeper 15 s, mỗi sự kiện một giao dịch, outbox `skip locked`, thời gian theo `now()` của DB, **kèm điều chỉnh G6** (thứ tự khóa mục chờ → slot → lời mời) | [`development-context.md`](development-context.md) · dòng Approved (dòng 113) | ✅ Đã duyệt |
| H2 | Giả định G1–G6 (quyết định từ Buổi 2, múi giờ, `/api/patients`, lỗi 500 cũ, test tuần tự, thứ tự khóa) | [`development-context.md`](development-context.md) · §8 cột "Xác nhận" (dòng 100–109) | ⚠️ **Còn ☐ — Huy cần tick** |
| H3 | Developer decisions **Đợt 1**: script `--test-concurrency=1`; `/api/patients` trả id + tên; sửa đổi R1–R3 | [`coding-log.md`](coding-log.md) · dòng 79–84 | ✅ Đã ký |
| H4 | Developer decisions **Đợt 2**: `PUT /slots` luôn kick Engine; lời mời giữ `pending` khi trùng giờ; sửa đổi R4–R7 | [`coding-log.md`](coding-log.md) · dòng 121–126 | ✅ Đã ký |
| H5 | Developer decisions **Đợt 3**: UI tối thiểu; R9 → sửa ngay (CR-02); sửa đổi R8, R10 | [`coding-log.md`](coding-log.md) · dòng 172–177 | ✅ Đã ký |
| H6 | Bản sửa sau review: CR-01, CR-02; sửa phép đếm trong test AC-02.12 | [`coding-log.md`](coding-log.md) · "Fixes from review" (dòng 196–200) | ✅ Đã ký |
| H7 | Decision review kỹ thuật: **Accept** CR-01, CR-02 (đã sửa); **Accept – nợ kỹ thuật** CR-06…CR-09; **Reject CR-05** (giữ 403 theo spec) | [`review-report.md`](review-report.md) · cột Decision (dòng 19–32), §9 (dòng 70) | ✅ Đã quyết định |
| H8 | Xác nhận code và bản sửa khi chốt Quality Gate | [`quality-gate.md`](quality-gate.md) §5 · [`development-handoff.md`](development-handoff.md) §9 | ✅ Đã xác nhận |

### 3. Trần Minh Vương — QA (kiểm soát đầu ra)

| # | Đã phê duyệt | File · vị trí | Trạng thái |
|---|---|---|---|
| V1 | **Accept results:** 49/49 AC có test; 64/64 test pass; coverage 87,98%; test chạy DB thật, không mock; `offerSweeper.start()` kiểm bằng E2E | [`unit-test-report.md`](unit-test-report.md) · §6 Accept results (dòng 143–149) | ✅ Đã chấp nhận |
| V2 | Ghi nhận CR-03, CR-09 vào phạm vi kiểm thử Hoạt động 2 | [`review-report.md`](review-report.md) · §9 Human Decision (dòng 70) | ✅ Đã ghi nhận |
| V3 | **Quyết định cuối cùng: PASS – Ready for QA**; điều kiện: Hoạt động 2 kiểm kỹ khởi động lại server (CR-03) và sweeper chạy thật (CR-09) | [`quality-gate.md`](quality-gate.md) · §5 Final decision (dòng 40) · [`development-handoff.md`](development-handoff.md) · §9 (dòng 111–135) | ✅ **PASS** |

### Việc còn tồn đọng
- [ ] **Huy:** tick ☐ → ☑ ở cột "Xác nhận" G1–G6 trong `development-context.md` §8.
- [ ] **Cả nhóm:** đọc lại các mục ghi dưới tên mình; sau đó commit + tag `day3-activity1-done` + push (lệnh ở `development-handoff.md` / HUONG-DAN §6.4).
- [ ] **Khiêm:** xin giảng viên file spec chính thức `waitlist-feature.md` để đối chiếu (hiện chưa có — xem rủi ro ở `development-handoff.md` §9).

> **Ghi chú tên file:** đặt theo đầu vào Activity 2 của WB-3 (`development-context.md`, `development-handoff.md`). Thư mục giữ theo `HUONG-DAN-ACTIVITY-1.md` (`bai-nop/day3/activity1-dev/`), tương ứng `Day03/activity1-development/` của WB-3.
