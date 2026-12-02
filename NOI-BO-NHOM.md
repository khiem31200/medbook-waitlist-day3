# Nội bộ nhóm — Buổi 3 · Hoạt động 1 (Waiting List)

> **Chỉ dùng trong nhóm.** File này để cả nhóm theo dõi việc còn lại và tự đối chiếu phê duyệt trước khi bàn giao. Không thuộc Development Package — tài liệu nộp nằm ở [`bai-nop/day3/activity1-dev/`](bai-nop/day3/activity1-dev/README.md).

| Thành viên | Vai trò |
|---|---|
| Nguyễn Hòa Khiêm | PO |
| Vũ Thành Huy | DEV |
| Trần Minh Vương | QA — kiểm soát đầu ra |

## 1. Việc còn lại

| # | Người làm | Việc | Ở đâu | Xong |
|---|---|---|---|------|
| T1 | Huy | Tick ☐ → ☑ cột "Xác nhận" G1–G6 nếu đồng ý (đã duyệt chiến lược §5 kèm điều chỉnh G6) | [`development-context.md`](bai-nop/day3/activity1-dev/development-context.md) §8 (dòng 104–109) | Done |
| T2 | Khiêm | Đọc lại các mục K1–K6 ở §2.1 | §2.1 bên dưới | ☐    |
| T3 | Huy | Đọc lại các mục H1–H8 ở §2.2 | §2.2 bên dưới | ☐    |
| T4 | Vương | Đọc lại các mục V1–V3 ở §2.3 | §2.3 bên dưới | ☐    |
| T5 | Cả nhóm | Sau T1–T4: commit + tag `day3-activity1-done` + push | Lệnh ở [`development-handoff.md`](bai-nop/day3/activity1-dev/development-handoff.md) / `HUONG-DAN-ACTIVITY-1.md` §6.4 | ☐    |

Không đồng ý mục nào thì ghi vào §3 và báo nhóm để sửa **trước khi** bàn giao cho QA.

## 2. Phê duyệt theo từng thành viên 👤

> Mỗi người mở đúng file và dòng bên dưới để **đọc lại nội dung đã được ghi dưới tên mình**. Ngày phê duyệt: 02/12/2026.

### 2.1. Nguyễn Hòa Khiêm — PO

| # | Đã phê duyệt | File · vị trí | Trạng thái |
|---|---|---|---|
| K1 | Dùng repo riêng `medbook-waitlist-day3`; Specification Package đầu vào đạt; baseline 14/14 test | [`00-setup.md`](bai-nop/day3/activity1-dev/00-setup.md) · mục "👤 Kiểm tra đầu vào" (dòng 38–43) | ✅ Đã duyệt |
| K2 | **Phạm vi:** US1 + US2 + US3 (T001–T038, 3 đợt) · **Ưu tiên:** US1 > US2 > US3 · **Điều chỉnh ước lượng:** T020 L→XL, T011 S→M, phát sinh T039–T042 | [`task-plan.md`](bai-nop/day3/activity1-dev/task-plan.md) · §8 Team decision (dòng 103–110) | ✅ Đã duyệt |
| K3 | Quyết định nghiệp vụ còn mở ở Bước 2.2: trạng thái đã đọc/chưa đọc → ngoài phạm vi; SLA ≤ 15 s; lưu lịch sử từ chối/hết hạn; không mời lời mời trùng giờ (DA-07); mặc định chọn phương án đơn giản nhất | [`02-checklist-review.md`](bai-nop/day3/activity1-dev/02-checklist-review.md) · "Quyết định 2.2" (dòng 28–37), ô ký (dòng 43) | ✅ Đã ký |
| K4 | 26 quyết định nghiệp vụ Q01–Q30 (hạn 15 phút, không giữ chỗ, không làm đổi lịch, lead time 30 phút, múi giờ VN, …) | `specs/001-waiting-list/spec.md` · §Clarifications (dòng 168, 197) | ✅ Đã duyệt qua K3 |
| K5 | Chấp nhận rủi ro nghiệp vụ là nợ kỹ thuật: **CR-03** (seed có thể làm server không khởi động lại được), **CR-04** (staff xem danh sách mọi bệnh nhân) · **Reject CR-10** (không phải lỗi) | [`review-report.md`](bai-nop/day3/activity1-dev/review-report.md) · cột Decision (dòng 19–32) và §9 Human Decision (dòng 70) | ✅ Đã quyết định |
| K6 | Đồng ý các ngoại lệ CR-03, CR-04 khi chốt Quality Gate; xác nhận phạm vi bàn giao | [`quality-gate.md`](bai-nop/day3/activity1-dev/quality-gate.md) §5 (dòng 40) · [`development-handoff.md`](bai-nop/day3/activity1-dev/development-handoff.md) §9 (dòng 129) | ✅ Đã đồng ý |

### 2.2. Vũ Thành Huy — DEV

| # | Đã phê duyệt | File · vị trí | Trạng thái |
|---|---|---|---|
| H1 | **Chiến lược lập trình** (§5): Offer Engine gọi sau response + sweeper 15 s, mỗi sự kiện một giao dịch, outbox `skip locked`, thời gian theo `now()` của DB, **kèm điều chỉnh G6** (thứ tự khóa mục chờ → slot → lời mời) | [`development-context.md`](bai-nop/day3/activity1-dev/development-context.md) · dòng Approved (dòng 113) | ✅ Đã duyệt |
| H2 | Giả định G1–G6 (quyết định từ Buổi 2, múi giờ, `/api/patients`, lỗi 500 cũ, test tuần tự, thứ tự khóa) | [`development-context.md`](bai-nop/day3/activity1-dev/development-context.md) · §8 cột "Xác nhận" (dòng 100–109) | ⚠️ **Còn ☐ — xem việc T1** |
| H3 | Developer decisions **Đợt 1**: script `--test-concurrency=1`; `/api/patients` trả id + tên; sửa đổi R1–R3 | [`coding-log.md`](bai-nop/day3/activity1-dev/coding-log.md) · dòng 78–83 | ✅ Đã ký |
| H4 | Developer decisions **Đợt 2**: `PUT /slots` luôn kick Engine; lời mời giữ `pending` khi trùng giờ; sửa đổi R4–R7 | [`coding-log.md`](bai-nop/day3/activity1-dev/coding-log.md) · dòng 120–125 | ✅ Đã ký |
| H5 | Developer decisions **Đợt 3**: UI tối thiểu; R9 → sửa ngay (CR-02); sửa đổi R8, R10 | [`coding-log.md`](bai-nop/day3/activity1-dev/coding-log.md) · dòng 171–176 | ✅ Đã ký |
| H6 | Bản sửa sau review: CR-01, CR-02; sửa phép đếm trong test AC-02.12 | [`coding-log.md`](bai-nop/day3/activity1-dev/coding-log.md) · "Fixes from review" (dòng 195–199) | ✅ Đã ký |
| H7 | Decision review kỹ thuật: **Accept** CR-01, CR-02 (đã sửa); **Accept – nợ kỹ thuật** CR-06…CR-09; **Reject CR-05** (giữ 403 theo spec) | [`review-report.md`](bai-nop/day3/activity1-dev/review-report.md) · cột Decision (dòng 19–32), §9 (dòng 70) | ✅ Đã quyết định |
| H8 | Xác nhận code và bản sửa khi chốt Quality Gate | [`quality-gate.md`](bai-nop/day3/activity1-dev/quality-gate.md) §5 · [`development-handoff.md`](bai-nop/day3/activity1-dev/development-handoff.md) §9 | ✅ Đã xác nhận |

### 2.3. Trần Minh Vương — QA (kiểm soát đầu ra)

| # | Đã phê duyệt | File · vị trí | Trạng thái |
|---|---|---|---|
| V1 | **Accept results:** 49/49 AC có test; 64/64 test pass; coverage 87,98%; test chạy DB thật, không mock; `offerSweeper.start()` kiểm bằng E2E | [`unit-test-report.md`](bai-nop/day3/activity1-dev/unit-test-report.md) · §6 Accept results (dòng 143–149) | ✅ Đã chấp nhận |
| V2 | Ghi nhận CR-03, CR-09 vào phạm vi kiểm thử Hoạt động 2 | [`review-report.md`](bai-nop/day3/activity1-dev/review-report.md) · §9 Human Decision (dòng 70) | ✅ Đã ghi nhận |
| V3 | **Quyết định cuối cùng: PASS – Ready for QA**; điều kiện: Hoạt động 2 kiểm kỹ khởi động lại server (CR-03) và sweeper chạy thật (CR-09) | [`quality-gate.md`](bai-nop/day3/activity1-dev/quality-gate.md) · §5 Final decision (dòng 40) · [`development-handoff.md`](bai-nop/day3/activity1-dev/development-handoff.md) · §9 (dòng 111–135) | ✅ **PASS** |

## 3. Ghi chú / góp ý nội bộ

| Ngày | Người ghi | Nội dung | Xử lý |
|---|---|---|---|
| | | | |
