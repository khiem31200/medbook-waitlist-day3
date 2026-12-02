# Bước 1.2 — Specification Analysis Report (`/speckit-analyze`)

> **Chế độ:** CHỈ ĐỌC — đối chiếu `spec.md`, `plan.md`, `tasks.md`, `.specify/memory/constitution.md`.
> **Ngày:** 2026-12-02 · Spec-Kit CLI chưa cài nên AI chạy thủ công theo đúng quy trình của lệnh analyze (phát hiện → phân loại CRITICAL…LOW → bảng bao phủ).

## Findings

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|---|---|---|---|---|---|
| A1 | Coverage gap / Constitution VIII | **CRITICAL** | spec AC-08.5; tasks T021, T033 | AC-08.5 (bệnh nhân chỉ thấy lời mời của mình, không thấy ưu tiên) được hiện thực ở T021 nhưng **không có task test nào** (T033 chỉ phủ 08.1–08.4) | Thêm AC-08.5 vào task test của US1 (T014) |
| A2 | Coverage gap / Constitution VIII | **CRITICAL** | spec Edge Cases ("Engine tắt"), FR-004, DA-06 | Công tắc rollback `OFFER_ENGINE_ENABLED=false` là yêu cầu (CHK030) nhưng không có AC ⇒ không có test | Thêm AC-01.16 Given Engine tắt When hủy lịch Then sự kiện ghi, không lời mời, response như cũ; T001 phải đọc cấu hình động để test bật/tắt |
| A3 | Underspecification | HIGH | spec AC-02.10; T014 | AC-02.10 "lỗi giữa chừng ⇒ rollback" không nói cách gây lỗi quan sát được ⇒ không kiểm thử được | Mô tả fixture: slot `available` nhưng đã có lịch hoạt động (dữ liệu lệch dựng bằng SQL) ⇒ insert lịch vi phạm unique index ⇒ 409, lời mời vẫn `pending`, slot không đổi |
| A4 | Inconsistency | HIGH | tasks "Implementation Strategy" vs Phase 4 | Đợt 2 gồm T028 (decline service) nhưng route decline T031 nằm ở đợt 3 ⇒ đợt 2 không kiểm thử decline qua HTTP được | Chuyển T031 vào đợt 2 |
| A5 | Inconsistency | MEDIUM | spec AC-08.5 thuộc US3; tasks T021 thuộc US1 | Story mapping lệch | Ghi rõ AC-08.5 thuộc US1 (cần cho MVP: bệnh nhân phải thấy lời mời) |
| A6 | Ambiguity | MEDIUM | spec AC-02.4 | Chấp nhận khi hết hạn trả 409 nhưng không nói trạng thái lời mời sau đó | Ghi rõ: trạng thái không đổi bởi accept; sweeper chuyển `expired` (một chủ sở hữu duy nhất cho chuyển này — Nguyên tắc VI) |
| A7 | Ambiguity | MEDIUM | spec AC-02.6 | Trùng giờ khi chấp nhận: lời mời giữ `pending` hay bị rút? | Giữ `pending` (bệnh nhân có thể hủy lịch kia rồi chấp nhận, hoặc từ chối); không tự chuyển lượt |
| A8 | Constitution I (giải thích) | LOW | T011 `package.json` | Đổi script test không chạm endpoint/test cũ, nhưng là thay đổi hạ tầng test | Giữ, ghi lý do trong coding-log (gốc rễ: các file test dùng chung DB) |
| A9 | Duplication | LOW | AC-02.3 vs AC-07.11 | Đều là "phản hồi lời mời đã xử lý ⇒ 409" (một cho accept, một cho decline) | Giữ cả hai — khác endpoint |
| A10 | Coverage (đo lường) | LOW | SC-001 | "≤ 1 chu kỳ quét" không có test thời gian thực | Chấp nhận: test chứng minh kick tạo lời mời ngay sau hủy (AC-01.1) và sweeper xử lý hết hạn (AC-07.2) |

## Coverage Summary

| Nhóm yêu cầu | Có task? | Task IDs | Ghi chú |
|---|:-:|---|---|
| FR-001, 002 | ✅ | T004, T009, T015, T022 | |
| FR-003, 004 | ✅ | T006, T017–T019 | FR-004 thiếu AC tắt Engine (A2) |
| FR-005…008, 011 | ✅ | T007, T010, T016 | |
| FR-009, 010 | ✅ | T008, T020 | |
| FR-012, 013 | ✅ | T028–T031 | |
| FR-014, 015 | ✅ | T003, T020, T028 | |
| FR-016 | ✅ | T021, T034, T035 | AC-08.5 thiếu test (A1) |
| FR-017 | ✅ | T025, T026, T032, T036 | |
| FR-018 | ✅ | T038 | |
| AC-06.x, 01.x, 02.x, 07.x, 08.1–08.4 | ✅ | T012–T014, T027, T033 | |
| AC-08.5 | ❌ | — | A1 |

## Constitution Alignment
- I ✅ · II ✅ · III ✅ (route gọi 2 service, không service→service) · IV ✅ · V ✅ · VI ⚠️ A6 · VII ✅ · **VIII ❌ A1, A2**

## Metrics
- Requirements: 18 FR · 45 AC · 38 task
- Coverage (FR có ≥ 1 task): 100% · AC có task test: 44/45 (97,8%)
- Ambiguity: 2 · Duplication: 1 · **CRITICAL: 2** · HIGH: 2 · MEDIUM: 3 · LOW: 3

## Next Actions
Phải xử lý A1, A2 (CRITICAL) và A3, A4 (HIGH) **trước** `/speckit-implement` → Bước 1.3. MEDIUM xử lý luôn vì rẻ; LOW chỉ ghi nhận.

---

# Bước 1.3 — Xử lý phát hiện (chỉ sửa tài liệu — Nguyên tắc VII)

> Phạm vi sửa: CRITICAL + HIGH bắt buộc; MEDIUM sửa luôn; LOW chỉ ghi nhận. Chỉ sửa `spec.md` / `tasks.md` (không sửa `src/` — Nguyên tắc VII "Tài liệu trước, code sau"). Không thêm quy tắc nghiệp vụ ngoài Clarifications.

| Finding | Tệp | Mục đã sửa |
|---|---|---|
| A1 (CRITICAL) | `tasks.md` T014; `spec.md` AC-08.5 | T014 phủ thêm AC-08.5; AC-08.5 ghi rõ "thuộc US1 — cần cho MVP" (đồng thời xử lý A5) |
| A2 (CRITICAL) | `spec.md` US1 (thêm **AC-01.16**); `tasks.md` T001, T014 | AC mới cho công tắc `OFFER_ENGINE_ENABLED=false` (đã có trong DA-06/Edge Cases — không phải quy tắc mới); T001 đọc cấu hình động; T014 phủ AC-01.16 |
| A3 (HIGH) | `spec.md` AC-02.10; `tasks.md` T014 | Mô tả fixture gây lỗi giữa giao dịch (dữ liệu lệch ⇒ vi phạm unique index) và kết quả quan sát được |
| A4 (HIGH) | `tasks.md` Implementation Strategy | Đợt 2 thêm T023, T031; Đợt 1 thêm T022, T024 (route waitlist cần cho test AC-06) |
| A6 (MEDIUM) | `spec.md` AC-02.4 | Accept không đổi trạng thái; sweeper là chủ sở hữu duy nhất của chuyển `expired` |
| A7 (MEDIUM) | `spec.md` AC-02.6 | Lời mời giữ `pending` khi trùng giờ |
| A8, A9, A10 (LOW) | — | Ghi nhận, không sửa |

**Phân tích lại (re-run):** CRITICAL 0 · HIGH 0 · MEDIUM 0 · LOW 3. AC có task test: 46/46 (100%). Constitution VIII ✅.
