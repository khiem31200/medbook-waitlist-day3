# Activity 2 · Bước 4.2 — Interaction View

> **Critical business flow:** Khi một slot trở nên khả dụng, hệ thống chọn bệnh nhân phù hợp, gửi lời mời và xử lý phản hồi.
> **Quy ước:** `(sự kiện X)` là một dòng trong `slot_release_events`; *Evt:* là sự kiện nội bộ tương ứng (xem `06-APIEventCatalogue.md`).

## 1. Sequence diagram (Main Flow)

```mermaid
sequenceDiagram
    actor U as Bệnh nhân/Nhân viên hủy
    participant RA as appointments.routes
    participant AS as appointmentService
    participant OS as offerService (Engine)
    participant DB as PostgreSQL
    actor P as Bệnh nhân được mời

    U->>RA: POST /api/appointments/:id/cancel
    RA->>AS: cancelAppointment
    AS->>DB: begin · khóa lịch · lịch=cancelled · slot=available · ghi sự kiện cancel · commit
    AS-->>RA: lịch đã hủy
    RA-->>U: 200 (như cũ)
    RA--)OS: kick() — không chờ
    OS->>DB: begin · lấy sự kiện (skip locked) · khóa slot · kiểm tra
    OS->>DB: chọn ứng viên theo ưu tiên, thời điểm, mã
    OS->>DB: tạo lời mời pending, expires_at = now()+TTL · đánh dấu sự kiện · commit
    P->>OS: GET /api/my-offers (polling)
    OS-->>P: lời mời + expiresAt
    P->>OS: POST /api/offers/:id/accept
    OS->>DB: begin · khóa slot · khóa lời mời · kiểm tra hạn/chủ/slot/trùng giờ
    OS->>DB: slot=booked · tạo lịch booked · lời mời=accepted · mục chờ=fulfilled · commit
    OS-->>P: 200 lịch hẹn mới
```

## 2. Main Flow

| Step | Actor/Comp. | Action | API/Event | Input → Output | State tạo/đổi |
| ---: | --- | --- | --- | --- | --- |
| 1 | Bệnh nhân hoặc nhân viên | Hủy lịch | HT-API-16 (giữ nguyên) | `appointmentId` → lịch đã hủy | — |
| 2 | `appointmentService` | Giao dịch hủy như cũ, thêm ghi sự kiện | *Evt:* `SlotReleased(cancel)` | — | Lịch `cancelled`; slot `available`; sự kiện chưa xử lý |
| 3 | Route | Trả response như cũ, rồi đánh thức Engine | `offerService.kick()` | — | — |
| 4 | Offer Engine | Lấy sự kiện chưa xử lý (`for update skip locked`), khóa slot | — | — | — |
| 5 | Offer Engine | Kiểm tra: slot `available`; chưa qua; còn ≥ lead time (DA-09); chưa có lời mời `pending` | — | — | — |
| 6 | Offer Engine | Chọn ứng viên: mục `waiting`, cùng chuyên khoa, đúng bác sĩ nếu có; chưa từng được mời slot này (DA-08); không có lịch hoạt động trùng giờ (BR-07); không có lời mời chờ trùng giờ (DA-07). Sắp: ưu tiên ↓, `created_at` ↑, `id` ↑ | — | Slot → ứng viên hoặc không có ai | — |
| 7 | Offer Engine | Tạo lời mời, đánh dấu sự kiện xử lý xong | *Evt:* `OfferCreated` | — | Lời mời `pending`; sự kiện `offered` |
| 8 | Bệnh nhân được mời | Xem lời mời (thông báo trong ứng dụng) | `GET /api/my-offers` | — → bác sĩ, chuyên khoa, phòng, ngày, giờ, `expiresAt` | — |
| 9 | Bệnh nhân được mời | Chấp nhận | `POST /api/offers/:id/accept` `{type?}` | → lịch hẹn | — |
| 10 | Offer Engine | Khóa slot, rồi khóa lời mời (cùng thứ tự "slot trước" với luồng đặt lịch); kiểm tra chủ sở hữu, `pending`, `expires_at > now()`, slot `available`, không trùng giờ | — | — | — |
| 11 | Offer Engine | Ghi trong cùng giao dịch | *Evt:* `OfferAccepted` | — | Slot `booked`; lịch `booked` (DA-02); lời mời `accepted`, gắn mã lịch; mục chờ `fulfilled` (DA-03) |
| 12 | Bệnh nhân / nhân viên | Xem kết quả | HT-API-13, HT-API-14, `GET /api/offers` | — | — |

## 3. Exception / Alternative Flows

| # | Tình huống | Luồng | API/Event | State | AC |
| --- | --- | --- | --- | --- | --- |
| E1 | Nhân viên mở lại slot | `updateSlot` trong giao dịch; khi `booked → available` thì ghi sự kiện `reopen`; sau đó như bước 3–11 | HT-API-11 · *Evt:* `SlotReleased(reopen)` | Slot `available`; sự kiện | AS-01 |
| E2 | Bệnh nhân từ chối | `update … set status='declined' where id=$1 and patient_id=$2 and status='pending'`; ghi sự kiện `declined`; đánh thức Engine; quay lại bước 4 | `POST /api/offers/:id/decline` · *Evt:* `OfferDeclined` | Lời mời `declined`; sự kiện mới | AC-07.1, 07.11 |
| E3 | Không phản hồi | Vòng quét: `update … set status='expired' where status='pending' and expires_at <= now() returning slot_id`; ghi sự kiện `expired`; quay lại bước 4 | *Evt:* `OfferExpired` | Lời mời `expired` | AC-07.2 |
| E4 | Không còn ứng viên | Sự kiện được đánh dấu `no_candidate`; slot giữ `available`; nhân viên thấy ở danh sách sự kiện slot | `GET /api/slot-releases` · *Evt:* `WaitlistExhausted` | Sự kiện `no_candidate` | AC-01.6, 07.4 |
| E5 | Slot đã bị đặt hoặc chặn khi chấp nhận | Lời mời chuyển `withdrawn` (commit), trả 409 "Khung giờ không còn trống" | *Evt:* `OfferWithdrawn` | Lời mời `withdrawn` | AC-02.5, 07.5 |
| E6 | Slot bị đặt hoặc chặn khi lời mời đang chờ | Vòng quét rút các lời mời `pending` có slot không còn `available`; **không** mời người kế tiếp | *Evt:* `OfferWithdrawn` | Lời mời `withdrawn` | AC-07.5 |
| E7 | Chấp nhận sau hạn | `expires_at <= now()` ⇒ 409 "Lời mời đã hết hạn"; không ghi gì; vòng quét sẽ xử lý | — | Không đổi | AC-02.4 |
| E8 | Chấp nhận khi đã xử lý | Trạng thái khác `pending` ⇒ 409 "Lời mời đã được xử lý" | — | Không đổi | AC-02.2, 02.3 |
| E9 | Lời mời của người khác | Không khớp `patient_id` ⇒ 403 "Không đủ quyền" | — | Không đổi | AC-02.8, 07.10 |
| E10 | Trùng giờ khi chấp nhận | 409 "Bạn đã có lịch trùng giờ"; lời mời giữ `pending` tới hạn (**Cần xác nhận** Q09) | — | Không đổi | AC-02.6 |
| E11 | Chấp nhận và đặt trực tiếp đồng thời | Khóa dòng slot xếp hàng hai giao dịch; giao dịch sau thấy slot `booked` ⇒ 409; unique index là lớp cuối | HT-API-12 | Đúng một lịch | AC-02.7 |
| E12 | Chấp nhận đúng lúc vòng quét hết hạn | Cả hai cập nhật có điều kiện `status='pending'` trên dòng đã khóa ⇒ chỉ một bên thắng | — | Một kết quả cuối | AC-07.6 |
| E13 | Đánh thức lỗi, tiến trình chết, khởi động lại | Sự kiện vẫn chưa xử lý trong DB; vòng quét kế tiếp xử lý | — | — | AC-07.8 |
| E14 | Sự kiện bị xử lý hai lần | `skip locked`, cộng unique index "một lời mời `pending` mỗi slot", cộng unique (slot, mục chờ) ⇒ chỉ một lời mời | — | — | AC-07.7 |
