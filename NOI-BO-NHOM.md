# Nội bộ nhóm — Buổi 3 · Hoạt động 1 & 2 (Waiting List)

> **Chỉ dùng trong nhóm.** File này để cả nhóm theo dõi việc còn lại và tự đối chiếu phê duyệt trước khi bàn giao. Không thuộc bài nộp — tài liệu nộp nằm ở [`bai-nop/day3/activity1-dev/`](bai-nop/day3/activity1-dev/README.md) (Development Package) và [`bai-nop/day3/activity2-qa/`](bai-nop/day3/activity2-qa/README.md) (QA Package).
> **Cập nhật:** 03/12/2026 — sau Activity 2 và sửa DEF-01.

| Thành viên | Vai trò |
|---|---|
| Nguyễn Hòa Khiêm | PO |
| Vũ Thành Huy | DEV |
| Trần Minh Vương | QA — kiểm soát đầu ra |

## 0. Trạng thái nhanh

| Hạng mục | Trạng thái |
|---|---|
| Activity 1 — Quality Gate | **PASS – Ready for QA** (Vương, 02/12/2026) |
| Activity 2 — QA Assessment | **Ready for Next Stage** (Vương, 03/12/2026) |
| Task | 44/44 `[X]` (gồm T043–T044 sửa DEF-01) |
| AC | 50/50 có test |
| Test | `npm test` 66/66 · `npm run test:qa` 8/8 · lint 0 |
| Defect mở | 0 (DEF-01 đã sửa — Closed / Verified) |
| Còn mở thật sự | OI-3: chưa có spec chính thức `waitlist-feature.md` (Khiêm xin giảng viên) |

## 1. Việc còn lại

| # | Người làm | Việc | Ở đâu | Xong |
|---|---|---|---|------|
| T1 | Huy | Tick ☐ → ☑ cột "Xác nhận" G1–G6 | [`development-context.md`](bai-nop/day3/activity1-dev/development-context.md) §8 (dòng 104–109) | Done |
| T2 | Khiêm | Đọc lại các mục K1–K10 ở §2.1 | §2.1 bên dưới | ☐ |
| T3 | Huy | Đọc lại các mục H1–H11 ở §2.2 | §2.2 bên dưới | ☐ |
| T4 | Vương | Đọc lại các mục V1–V8 ở §2.3 | §2.3 bên dưới | ☐ |
| T5 | Khiêm | Xin giảng viên file spec chính thức `waitlist-feature.md` (OI-3); có file thì đối chiếu NFR | [`test-analysis-report.md`](bai-nop/day3/activity2-qa/test-analysis-report.md) §6 | ☐ |
| T6 | Cả nhóm | Sau T2–T4: commit + tag `day3-activity1-done` + push (lệnh ở §4) | `HUONG-DAN-ACTIVITY-1.md` §6.4 | ☐ |

Không đồng ý mục nào thì ghi vào §3 và báo nhóm để sửa **trước khi** nộp.

## 2. Phê duyệt theo từng thành viên 👤

> Mỗi người mở đúng file và dòng bên dưới để **đọc lại nội dung đã được ghi dưới tên mình**. Activity 1: 02/12/2026 · DEF-01 và Activity 2: 03/12/2026. Đường dẫn: `A1` = `bai-nop/day3/activity1-dev/`, `A2` = `bai-nop/day3/activity2-qa/`.

### 2.1. Nguyễn Hòa Khiêm — PO

| # | Đã phê duyệt | File · vị trí | Trạng thái |
|---|---|---|---|
| K1 | Dùng repo riêng `medbook-waitlist-day3`; Specification Package đầu vào đạt; baseline 14/14 test | [A1 `00-setup.md`](bai-nop/day3/activity1-dev/00-setup.md) · "Kiểm tra đầu vào" (dòng 38–45) | ✅ Đã ký |
| K2 | **Phạm vi** US1 + US2 + US3 · **Ưu tiên** US1 > US2 > US3 · **Điều chỉnh ước lượng** T020 L→XL, T011 S→M, phát sinh T039–T042 | [A1 `task-plan.md`](bai-nop/day3/activity1-dev/task-plan.md) · §8 Team decision (dòng 103–110) | ✅ Đã ký |
| K3 | Quyết định nghiệp vụ Bước 2.2: đã đọc/chưa đọc → ngoài phạm vi; SLA ≤ 15 s; lưu lịch sử; DA-07; mặc định chọn phương án đơn giản nhất | [A1 `02-checklist-review.md`](bai-nop/day3/activity1-dev/02-checklist-review.md) · "Quyết định 2.2" (dòng 28–37), ô ký (dòng 43) | ✅ Đã ký |
| K4 | 26 quyết định nghiệp vụ Q01–Q30 (hạn 15 phút, không giữ chỗ, không làm đổi lịch, lead time 30 phút, múi giờ VN, …) | `specs/001-waiting-list/spec.md` · §Clarifications (dòng 170, 199) | ✅ Đã duyệt qua K3 |
| K5 | Review: chấp nhận **CR-04** làm nợ kỹ thuật; **Reject CR-10**; CR-03 ban đầu chấp nhận là nợ kỹ thuật (02/12) | [A1 `review-report.md`](bai-nop/day3/activity1-dev/review-report.md) · cột Decision (dòng 19–34), §9 (dòng 70), §10 cập nhật (dòng 91) | ✅ Đã quyết định |
| K6 | Đồng ý ngoại lệ khi chốt Quality Gate Activity 1; xác nhận phạm vi bàn giao | [A1 `quality-gate.md`](bai-nop/day3/activity1-dev/quality-gate.md) §5 (dòng 40), §7 cập nhật (dòng 63) · [A1 `development-handoff.md`](bai-nop/day3/activity1-dev/development-handoff.md) §9 (dòng 130) | ✅ Đã đồng ý |
| K7 | **OI-1: sửa ngay DEF-01** (đảo quyết định chấp nhận CR-03 sau khi QA tái hiện) | [A2 `test-analysis-report.md`](bai-nop/day3/activity2-qa/test-analysis-report.md) · §6 Open Issues (dòng 58), Human Decision (dòng 66) | ✅ Đã quyết định |
| K8 | **OI-2:** giữ header dạng `"2abc"` (OBS-01, HT-GAP-11) làm nợ kỹ thuật | [A2 `test-analysis-report.md`](bai-nop/day3/activity2-qa/test-analysis-report.md) · §6 (dòng 58), Human Decision (dòng 66) · [A2 `qa-context.md`](bai-nop/day3/activity2-qa/qa-context.md) OQ-QA-3 (dòng 83) | ✅ Đã quyết định |
| K9 | **OI-3:** chưa có spec chính thức — phụ trách xin file; tạm ghi rủi ro RR-4 | [A2 `test-analysis-report.md`](bai-nop/day3/activity2-qa/test-analysis-report.md) §6 · [A2 `qa-context.md`](bai-nop/day3/activity2-qa/qa-context.md) OQ-QA-1 (dòng 81) | ⏳ Còn mở (việc T5) |
| K10 | Đồng ý kết quả sửa DEF-01 đã được QA xác minh; chấp nhận rủi ro OBS-01, RR-4 | [A2 `qa-assessment.md`](bai-nop/day3/activity2-qa/qa-assessment.md) · Human Decision (dòng 65) | ✅ Đã ký |

### 2.2. Vũ Thành Huy — DEV

| # | Đã phê duyệt | File · vị trí | Trạng thái |
|---|---|---|---|
| H1 | **Chiến lược lập trình** (§5) kèm điều chỉnh G6 (thứ tự khóa mục chờ → slot → lời mời) | [A1 `development-context.md`](bai-nop/day3/activity1-dev/development-context.md) · dòng Approved (dòng 113) | ✅ Đã ký |
| H2 | Giả định G1–G6 | [A1 `development-context.md`](bai-nop/day3/activity1-dev/development-context.md) · §8 cột "Xác nhận" (dòng 104–109) | ✅ Đã tick |
| H3 | Developer decisions **Đợt 1** | [A1 `coding-log.md`](bai-nop/day3/activity1-dev/coding-log.md) · dòng 78–83 | ✅ Đã ký |
| H4 | Developer decisions **Đợt 2** | [A1 `coding-log.md`](bai-nop/day3/activity1-dev/coding-log.md) · dòng 120–125 | ✅ Đã ký |
| H5 | Developer decisions **Đợt 3** | [A1 `coding-log.md`](bai-nop/day3/activity1-dev/coding-log.md) · dòng 171–176 | ✅ Đã ký |
| H6 | Bản sửa sau review (CR-01, CR-02) | [A1 `coding-log.md`](bai-nop/day3/activity1-dev/coding-log.md) · "Fixes from review" (dòng 195–199) | ✅ Đã ký |
| H7 | Decision review kỹ thuật: Accept CR-01, CR-02; Accept – nợ kỹ thuật CR-06…CR-09; **Reject CR-05** | [A1 `review-report.md`](bai-nop/day3/activity1-dev/review-report.md) · cột Decision (dòng 19–34), §9 (dòng 70) | ✅ Đã quyết định |
| H8 | Xác nhận code và bản sửa khi chốt Quality Gate Activity 1 | [A1 `quality-gate.md`](bai-nop/day3/activity1-dev/quality-gate.md) §5 · [A1 `development-handoff.md`](bai-nop/day3/activity1-dev/development-handoff.md) §9 | ✅ Đã xác nhận |
| H9 | **Fix DEF-01:** chấp nhận cách sửa seed (lịch mẫu `do nothing`, giữ trạng thái slot) | [A1 `coding-log.md`](bai-nop/day3/activity1-dev/coding-log.md) · "Fix DEF-01" (dòng 203–219) | ✅ Đã ký |
| H10 | Nguyên nhân gốc và hướng sửa DEF-01 | [A2 `test-analysis-report.md`](bai-nop/day3/activity2-qa/test-analysis-report.md) · Human Decision (dòng 66) | ✅ Đã ký |
| H11 | Nguyên nhân gốc và ước lượng sửa DEF-01 (S — đã sửa) | [A2 `qa-assessment.md`](bai-nop/day3/activity2-qa/qa-assessment.md) · Human Decision (dòng 65) | ✅ Đã ký |

### 2.3. Trần Minh Vương — QA (kiểm soát đầu ra)

| # | Đã phê duyệt | File · vị trí | Trạng thái |
|---|---|---|---|
| V1 | **Accept results** Activity 1: 49/49 AC, 64/64 test lúc ký; cập nhật sau DEF-01: 50/50 AC, 66/66 | [A1 `unit-test-report.md`](bai-nop/day3/activity1-dev/unit-test-report.md) · §6 (dòng 145–151), §7 cập nhật (dòng 153) | ✅ Đã ký |
| V2 | Ghi nhận CR-03, CR-09 vào phạm vi kiểm thử Activity 2 | [A1 `review-report.md`](bai-nop/day3/activity1-dev/review-report.md) · §9 (dòng 70) | ✅ Đã ghi nhận |
| V3 | **Quality Gate Activity 1: PASS – Ready for QA** | [A1 `quality-gate.md`](bai-nop/day3/activity1-dev/quality-gate.md) · §5 (dòng 40) · [A1 `development-handoff.md`](bai-nop/day3/activity1-dev/development-handoff.md) · §9 (dòng 112–135) | ✅ **PASS** |
| V4 | Phạm vi kiểm thử, rủi ro ưu tiên, chọn 3 loại kiểm thử (Integration + API + E2E UI) | [A2 `qa-context.md`](bai-nop/day3/activity2-qa/qa-context.md) · Human Review (dòng 85) | ✅ Đã ký |
| V5 | Kết quả thực thi 2 lần (9/1/1 → 10/0); DEF-01 là defect thật; OBS-01 chỉ là quan sát | [A2 `test-execution-report.md`](bai-nop/day3/activity2-qa/test-execution-report.md) · Human Review (dòng 60), Lần chạy 2 (dòng 68) | ✅ Đã ký |
| V6 | DEF-01 mức High; nguyên nhân §4; regression §5 | [A2 `test-analysis-report.md`](bai-nop/day3/activity2-qa/test-analysis-report.md) · Human Decision (dòng 66) | ✅ Đã ký |
| V7 | **Release Readiness: Ready for Next Stage** | [A2 `qa-assessment.md`](bai-nop/day3/activity2-qa/qa-assessment.md) · §6 (dòng 57), Human Decision (dòng 65) | ✅ **Ready** |
| V8 | Trình bày Activity 2 (5 phút) | [A2 `presentation-qa-5phut.html`](bai-nop/day3/activity2-qa/presentation-qa-5phut.html) | ☐ Xem lại trước buổi học |

## 3. Ghi chú / góp ý nội bộ

| Ngày | Người ghi | Nội dung | Xử lý |
|---|---|---|---|
| 03/12/2026 | (AI hỗ trợ) | CR-03 được PO chấp nhận khi chưa tái hiện; QA tái hiện thành DEF-01 (mất dịch vụ khi khởi động lại) ⇒ PO đổi quyết định thành sửa ngay | Đã sửa, xác minh — K7, H9–H11, V5–V7 |
| 03/12/2026 | (AI hỗ trợ) | Các biên bản ngày 02/12 (quality-gate §5, review §9) giữ nguyên nội dung đã ký; trạng thái mới ghi ở mục "Cập nhật" ngay trong file | — |
| | | | |

## 4. Lệnh bàn giao (việc T6)

```bash
cd D:/pro-sto/medbook-waitlist-day3
npm test && npm run test:qa && npm run lint     # 66 pass · 8 pass · 0 lỗi
git add NOI-BO-NHOM.md package.json src specs tests bai-nop   # không add WB-3.docx
git commit -m "feat(waitlist): Development + QA Package — DEF-01 fixed, Ready for Next Stage"
git tag day3-activity1-done
git push -u origin feature/waitlist --tags
```
