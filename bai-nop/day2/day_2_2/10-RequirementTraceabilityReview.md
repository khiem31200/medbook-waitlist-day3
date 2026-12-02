# Activity 2 · Bước 5.2 — Requirement Traceability Review

> Đánh giá thiết kế ở `04`–`09` so với Requirement Context của Activity 1. **Status:** Có / Một phần / Chưa có.

## 1. Requirement Traceability Matrix — User Story

| Requirement | Component | Status | Notes |
| --- | --- | :---: | --- |
| US-01 Được mời khi có slot phù hợp | `appointmentService`/`slotService` (ghi sự kiện), `offerService.processReleases`, `waitlistRepository`, API-04, `patient.js` | Có | AC-01.8, 01.12, 01.14 dùng giả định DA-07/DA-08 vì Q08, Q10, Q12 còn Open |
| US-02 Chấp nhận lời mời | `offerService.accept`, API-05, `slotRepository`, `appointmentRepository` | Có | Trạng thái lịch và hình thức khám dựa trên DA-02; AC-02.11 dựa trên DA-03 |
| US-03 Từ chối lời mời | `offerService.decline`, API-06 | Có | Chưa có AC riêng (R-23) |
| US-04 Xem mình còn trong danh sách chờ | — | Chưa có | Không thuộc MVP; Q30 |
| US-05 Rời danh sách chờ | — | Chưa có | Không thuộc MVP; Q30 |
| US-06 Nhân viên thêm vào danh sách chờ | `waitlistService`, API-01, API-03, `staff.js` | Có | API-03 **Cần xác nhận** (R-19) |
| US-07 Chuyển lượt khi từ chối/hết hạn | `offerSweeper`, `offerService.expireDue/processReleases`, `slot_release_events` | Có | Độ trễ phụ thuộc chu kỳ quét (DA-05); AC-07.8 được hỗ trợ nhưng còn là OQ ở Activity 1 |
| US-08 Nhân viên xem danh sách chờ và lời mời | API-02, API-07, `staff.js` | Có | — |
| US-09 Nhân viên được báo kết quả | API-07, API-08 | Một phần | Chỉ xem chủ động, không có thông báo đẩy (DA-10, Q17) |
| US-10 Sửa mức ưu tiên | — | Chưa có | Không thuộc MVP |
| US-11 Dời lịch | — | Chưa có | Bị chặn bởi Q19 |
| US-12 Báo bác sĩ | — | Chưa có | Bị chặn bởi Q18 |
| US-13 Admin cấu hình | Biến môi trường `OFFER_TTL_MINUTES` | Một phần | Không có vai trò Admin (Q27); cấu hình chỉ đổi khi triển khai |

## 2. Business Rule

| Rule | Component | Status | Notes |
| --- | --- | :---: | --- |
| BR-01 Tự xác định người phù hợp khi slot khả dụng | Sự kiện `cancel`/`reopen` → Engine | Có | Q20 chưa giải quyết (B-1) |
| BR-02 Ba tiêu chí chọn | Truy vấn ứng viên | Có | — |
| BR-03 Ưu tiên rồi thời gian đăng ký | `order by` ưu tiên, `created_at`, `id` | Có | — |
| BR-04 Mời và phản hồi trong X phút | `expires_at`, API-05 | Có | — |
| BR-05 Từ chối/không phản hồi ⇒ người kế tiếp | Sự kiện `declined`/`expired` | Có | — |
| BR-06 Một slot tối đa một bệnh nhân | Khóa dòng, C-1, C-2 | Có | — |
| BR-07 Không trùng giờ | `hasActiveOverlap` khi chọn và khi chấp nhận | Một phần | Chỉ ở luồng mới; luồng đặt trực tiếp vẫn cho trùng (Q29, R-02) |
| BR-08 Xử lý xung đột và thông báo các bên | Bệnh nhân: API-04; nhân viên: API-07, 08 | Một phần | Không có bác sĩ; nhân viên không nhận thông báo đẩy |
| BR-09 Chỉ thao tác dữ liệu của mình | Kiểm tra sở hữu ở `offerService` | Có | Mạo danh header là rủi ro được chấp nhận (S-2) |
| HT-BR-09, 12, 15 (giữ nguyên) | `appointmentService`, `slotService` | Có | Nhờ DA-01 không giữ slot; giữ slot sẽ đổi kết quả (Q11) |

## 3. Acceptance Criteria

| AC | Hỗ trợ bởi | Status |
| --- | --- | :---: |
| AC-01.1–01.7, 01.9–01.11, 01.13 | Engine, truy vấn ứng viên, C-3, DA-09 | Có |
| AC-01.8, 01.12, 01.14 | DA-07, DA-08 (giả định thay cho OQ) | Một phần |
| AC-02.1–02.10 | `offerService.accept`, E5–E12 | Có |
| AC-02.11 | DA-03 | Một phần |
| AC-07.1–07.7, 07.9–07.11 | Vòng quét, sự kiện, C-2, C-4, C-6 | Có |
| AC-07.8 | Outbox (E13) | Một phần (yêu cầu còn là OQ) |

**Tổng:** 36 AC — Có 31 · Một phần 5 · Chưa có 0.

## 4. Component không phục vụ requirement nào

| Component | Đánh giá |
| --- | --- |
| `slot_release_events` | Có requirement: BR-01, BR-05, AC-07.7, 07.8 |
| API-03 `GET /api/patients` | Phục vụ US-06 nhưng chưa được xác nhận (R-19) |
| Chỉ mục mới | Phục vụ hiệu năng, chưa có NFR định lượng |
| Biến `OFFER_ENGINE_ENABLED` | Phục vụ rollback, không gắn US; là quyết định vận hành |
| **Không thấy component thừa** | — |

## 5. Tổng hợp

**Missing Requirements**
- Yêu cầu độ trễ chuyển lượt (R-07).
- Hành vi khi nhân viên đổi giờ slot có lời mời đang chờ (R-15, K-5).
- Có loại trừ người vừa tự hủy khỏi danh sách ứng viên của chính slot đó không (R-14).

**Missing Acceptance Criteria**
- US-03, US-06, US-08, US-09 (R-23).
- Kiểm tra dữ liệu đầu vào của API-01.
- Rút lời mời khi slot bị chặn trong lúc chờ (đã thiết kế E6, chưa có AC riêng ngoài AC-07.5).

**Missing Business Rules**
- Thời điểm bắt đầu tính hạn (R-24).
- Hủy do bác sĩ bận (Q20).
- Áp luật trùng giờ cho luồng đặt trực tiếp (Q29).

**Unused Components**
- Không có.

**Open Questions chặn thiết kế**
- Q11 giữ slot · Q13 trạng thái lịch · Q22 múi giờ · R-17 sửa `updateSlot` · số bản sao ứng dụng.

**Improvement Suggestions**
1. Thêm `first_seen_at` cho lời mời (T2).
2. Rút lời mời khi đổi giờ slot (K-5).
3. Bổ sung AC cho 4 story MVP còn thiếu.
4. Viết test đồng thời cho T1, T3, K-1 ngay từ đầu.

## 6. Human Checkpoint

| Tiêu chí | AI đánh giá | Human |
| --- | --- | :---: |
| Mọi Requirement có ít nhất một component | Đạt cho story MVP; story bị chặn chưa có | ☐ |
| Mọi AC truy vết được tới thiết kế | Đạt (5 AC "Một phần" do OQ) | ☐ |
| Không bỏ sót Business Rule quan trọng | BR-07, BR-08 chỉ một phần | ☐ |
| Không có component/API dư thừa | Đạt; API-03 chờ xác nhận | ☐ |
| Khoảng trống đã xác nhận hoặc lên kế hoạch | Chưa — chờ các mục ở §5 | ☐ |
