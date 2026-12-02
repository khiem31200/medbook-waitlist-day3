# Activity 2 · Bước 4 — API & Event Catalogue

> **Quy ước giữ nguyên:**
> - 16 endpoint cũ không đổi request, response, mã lỗi.
> - Endpoint mới dùng header `X-Demo-User-Id`. Thành công trả `{ data }`; lỗi trả `{ error }` bằng tiếng Việt, không lộ SQL.
> - Endpoint mới **không** ghép `...req.body` vào tham số (tránh HT-GAP-07); kiểm tra số nguyên chặt (tránh HT-GAP-11).

## 1. Endpoint cũ chạm tới (chỉ thêm hành vi nội bộ)

| ID | Endpoint | Thay đổi nội bộ | Hợp đồng |
| --- | --- | --- | --- |
| HT-API-16 | `POST /api/appointments/:id/cancel` | Ghi sự kiện `cancel` trong giao dịch; đánh thức Engine sau response | Không đổi |
| HT-API-11 | `PUT /api/slots/:id` | Chạy trong giao dịch; ghi sự kiện `reopen` khi `booked → available` | Không đổi (kể cả lỗi HT-GAP-07, trừ khi Human quyết khác — R-17) |
| HT-API-12 | `POST /api/appointments` | Không đổi | Không đổi |

## 2. Endpoint mới

| ID | Method · Path | Vai trò | Request | Response `data` | Lỗi | Requirement |
| --- | --- | --- | --- | --- | --- | --- |
| API-01 | `POST /api/waitlist` | staff | `{ patientId, specializationId, doctorId?, priority }` | Mục chờ vừa tạo | 400 thiếu/sai trường, `priority` không thuộc `urgent/high/normal`, bác sĩ không thuộc chuyên khoa · 404 bệnh nhân/chuyên khoa/bác sĩ không tồn tại | US-06 · AS-02, 03, 08 |
| API-02 | `GET /api/waitlist?status=` | staff | — | Danh sách mục chờ kèm tên bệnh nhân, chuyên khoa, bác sĩ, ưu tiên, thời điểm đăng ký, trạng thái | 403 | US-08 |
| API-03 | `GET /api/patients` | staff | — | `[{ id, name }]` | 403 | US-06 · **Cần xác nhận** R-19, Q24 |
| API-04 | `GET /api/my-offers` | patient | — | Lời mời của tôi, mới nhất trước: `id, status, slot` (bác sĩ, chuyên khoa, phòng, ngày, giờ), `expiresAt, serverNow`. **Không** trả mức ưu tiên hay vị trí trong hàng | 403 | US-01 · AS-09 · Q24 |
| API-05 | `POST /api/offers/:id/accept` | patient | `{ type? }` (`in_person`/`online`, mặc định `in_person`) | Lịch hẹn (cùng hình dạng với HT-API-12) | 400 `type` sai · 403 không phải chủ · 404 không tồn tại · 409 đã xử lý / hết hạn / slot không còn trống / trùng giờ | US-02 · AC-02.x · DA-02 |
| API-06 | `POST /api/offers/:id/decline` | patient | — | Lời mời đã từ chối | 403 · 404 · 409 đã xử lý | US-03 · AC-07.1, 07.11 |
| API-07 | `GET /api/offers?date=&status=` | staff | — | Lời mời kèm bệnh nhân, slot, trạng thái, thời điểm gửi/hết hạn/phản hồi | 403 | US-08, US-09 |
| API-08 | `GET /api/slot-releases?date=&outcome=` | staff | — | Sự kiện slot kèm lý do, kết quả (`offered`, `no_candidate`, `skipped`), thời điểm | 403 | US-09 · AC-01.6, 07.4 · DA-10 |

Mức `403` của bệnh nhân với lời mời người khác thống nhất với HT-BR-09. Nếu Human muốn không để lộ sự tồn tại của lời mời thì đổi thành `404` (Q24).

## 3. Event Catalogue (nội bộ)

Các sự kiện này không đi qua broker. `SlotReleased` được lưu thành dòng trong `slot_release_events`; các sự kiện còn lại là thay đổi trạng thái của `slot_offers`, ghi trong cùng giao dịch.

| Event | Phát bởi | Khi nào | Payload | Người tiêu thụ | Đảm bảo |
| --- | --- | --- | --- | --- | --- |
| `SlotReleased` | `appointmentService.cancelAppointment` (`cancel`), `slotService.updateSlot` (`reopen`), Offer Engine (`declined`, `expired`) | Trong giao dịch làm slot cần ứng viên | `slotId, reason, createdAt` | Offer Engine (`processReleases`) | Ít nhất một lần (outbox); xử lý idempotent nhờ unique index |
| `OfferCreated` | Offer Engine | Tìm được ứng viên | `offerId, slotId, patientId, expiresAt` | Bệnh nhân qua API-04; nhân viên qua API-07 | Cùng giao dịch với đánh dấu sự kiện |
| `OfferAccepted` | API-05 | Chấp nhận hợp lệ | `offerId, appointmentId` | Nhân viên (API-07, HT-API-14) | Cùng giao dịch với tạo lịch |
| `OfferDeclined` | API-06 | Bệnh nhân từ chối | `offerId, slotId` | Engine (qua `SlotReleased(declined)`) | Cùng giao dịch |
| `OfferExpired` | Vòng quét | `expires_at <= now()` | `offerId, slotId` | Engine (qua `SlotReleased(expired)`) | Cùng giao dịch |
| `OfferWithdrawn` | API-05 hoặc vòng quét | Slot không còn `available` | `offerId, slotId` | Bệnh nhân (API-04 hiển thị "đã rút") | — |
| `WaitlistExhausted` | Engine | Không còn ứng viên | `slotId` (sự kiện `no_candidate`) | Nhân viên (API-08) | — |
