# Bước 2.1 + 2.2 — Rà soát checklist chất lượng yêu cầu

> **Phạm vi:** `specs/001-waiting-list/checklists/requirements.md` (30 mục).
> **Đối chiếu với:** `spec.md`, `plan.md`, `data-model.md`, `contracts/api.md`, `research.md`.
> **Ba hướng xử lý:** đã đáp ứng ⇒ tick + ghi bằng chứng · thiếu sót nhỏ ⇒ sửa tài liệu rồi tick · cần quyết định ⇒ giữ `[ ]` và liệt kê.
> **Ràng buộc:** không tick mục nào khi chưa có bằng chứng.

## Kết quả 2.1 (AI)

| Nhóm | Số mục | Đáp ứng (có bằng chứng) | Thiếu sót nhỏ đã sửa | Cần con người quyết |
|---|:-:|:-:|:-:|:-:|
| Lựa chọn ứng viên | 5 | 5 | 0 | 0 |
| Vòng đời lời mời | 6 | 6 | 0 | 0 |
| Đồng thời | 4 | 4 | 0 | 0 |
| Thời gian & múi giờ | 2 | 2 | 0 | 0 |
| Thông báo | 5 | 4 | 0 | **1 (CHK021)** |
| Quyền sở hữu & riêng tư | 3 | 3 | 0 | 0 |
| Hợp đồng & phạm vi | 5 | 5 | 0 | 0 |
| **Tổng** | **30** | **29** | **0** | **1** |

> Không cần sửa nhỏ ở bước này vì Bước 1.3 đã bổ sung AC-01.16 (CHK030) và làm rõ AC-02.4/02.6/02.10 (CHK008, CHK010, CHK012).

### Danh sách cần con người quyết định
| Mục | Câu hỏi | Vì sao quan trọng | Phương án |
|---|---|---|---|
| CHK021 | Lời mời có trạng thái đã đọc/chưa đọc không? | Ảnh hưởng data model (thêm cột `seen_at`) và UI (badge) | (a) Ngoài phạm vi — đơn giản nhất · (b) Thêm `seen_at`, hiện badge |

## Quyết định 2.2 (👤 nhóm — AI đề xuất mặc định, **đã xác nhận** bởi Nguyễn Hòa Khiêm (PO), 02/12/2026)

| Chủ đề | Quyết định | Ghi vào |
|---|---|---|
| Trạng thái đã đọc/chưa đọc | **Ngoài phạm vi** (phương án a) | spec Clarifications "Bước 2.2", Out of Scope |
| SLA hiển thị lời mời & xử lý hết hạn | Tức thì sau hủy (kick); tối đa 1 chu kỳ quét = 15 s | Đã có SC-001, FR-013 |
| Lịch sử từ chối/hết hạn cho nhân viên | Có — lưu trong `slot_offers`, xem qua `GET /api/offers` | Đã có FR-016, AC-08.2 |
| Bệnh nhân có lời mời `pending` trùng giờ với slot mới | Không mời thêm (DA-07) | Đã có AC-01.14 |
| Chỉ số thành công | SC-001…003 đo trong demo; SC-004 ngoài phạm vi | Đã có |
| Mặc định cho nội dung còn lại | Chọn phương án đơn giản nhất, không thêm quy tắc nghiệp vụ mới | spec Clarifications |

**Kết quả:** checklist 30/30 `[x]` ⇒ `/speckit-implement` được phép chạy.

| Người xác nhận   | Ngày       | Chữ ký |
|------------------|------------|--------|
| Nguyễn Hòa Khiêm (PO) | 02/12/2026 | Khiêm  |
