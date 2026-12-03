# Bước 6.1 — Converge (`/speckit-converge`)

> So sánh mã nguồn hiện tại với `spec.md` / `plan.md` / `tasks.md` / `contracts/api.md`; bổ sung task cho thiếu sót trong phạm vi. Spec-Kit CLI chưa cài ⇒ AI thực hiện thủ công theo quy trình của lệnh.

## 1. Đối chiếu

| Hạng mục | Spec / Plan | Code | Kết quả |
|---|---|---|---|
| Task | 41 task (T001–T041) | 41/41 `[X]` | ✅ |
| AC | 49 AC (US1 32 · US2 11 · US3 4 + AC-08.5, AC-02.12) | 49 mã AC có test (50 test) | ✅ |
| FR-001…018 | 18 FR | Mỗi FR có vị trí hiện thực (xem `development-handoff.md` §3) | ✅ |
| Endpoint mới | 8 (API-01…08) | 8 route trong `waitlist.routes.js`, `offers.routes.js` | ✅ |
| Endpoint cũ | 16 không đổi hợp đồng | 14 test cũ xanh; `cancel` & `PUT /slots/:id` chỉ thêm hành vi nội bộ | ✅ |
| Bảng / index | 3 bảng, 3 unique index, 5 index | `migrate.js` | ✅ |
| Cấu hình | 5 biến env | `src/config.js`, `.env.example`, `docker-compose.yml` | ✅ |
| Thứ tự khóa | plan (đã sửa sau CR-01) | `offerService.accept` | ✅ |

## 2. Lệch phát hiện

| # | Lệch | Xử lý |
|---|---|---|
| G1 | `contracts/api.md` chưa liệt kê thông báo 409 "Khung giờ đã được đặt" của `accept` (AC-02.10, lớp phòng thủ unique index) | Ghi vào `api-specification.md` (nguồn sự thật = code) — không cần task code |
| G2 | `contracts/api.md` chưa nêu định dạng thời gian (ISO UTC sau CR-02) | Ghi vào `api-specification.md` |
| G3 | Sự kiện `withdrawn` (AC-02.12) chưa có trong bảng lý do của UI nhân viên (`REASON_LABELS`) ⇒ hiện mã thô `withdrawn` | **Task mới trong phạm vi: T042** — thêm nhãn "Rút (đã nhận lịch khác)" |
| G4 | `offerSweeper.start()` chưa có test tự động | Ngoài phạm vi bắt buộc — TECH DEBT (CR-09) |
| G5 | HT-GAP-01 (seed ghi đè khi khởi động lại) | Ngoài phạm vi — TECH DEBT (CR-03) |

## 3. Task bổ sung

- [X] T042 Nhãn UI cho lý do `withdrawn` — `public/js/views/waitlist.js` — (AC-02.12, G3)

## 4. Phân tích lại (re-run analyze)

CRITICAL 0 · HIGH 0 · MEDIUM 0 · LOW 3 (A8–A10 như Bước 1.2). Constitution I–VIII ✅.

---

## 5. Cập nhật 03/12/2026 (sau Activity 2)

Số liệu ở §1 là tại thời điểm converge. Sau đó QA tái hiện CR-03 (G5) thành **DEF-01** và nhóm đã sửa: thêm FR-019, AC-07.12, T043–T044. Hiện tại: **44/44 task `[X]` · 50/50 AC có test · `npm test` 66/66 · `npm run test:qa` 8/8**. G5 không còn là nợ kỹ thuật.
