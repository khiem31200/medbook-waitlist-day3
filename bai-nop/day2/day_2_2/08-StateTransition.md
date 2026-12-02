# Activity 2 · Bước 4.3 — State Transition

## 1. `slot_offers.status` (New)

```mermaid
stateDiagram-v2
    [*] --> pending : Engine tạo lời mời
    pending --> accepted : bệnh nhân chấp nhận, còn hạn, slot còn trống
    pending --> declined : bệnh nhân từ chối
    pending --> expired : vòng quét, expires_at <= now()
    pending --> withdrawn : slot không còn trống
    accepted --> [*]
    declined --> [*]
    expired --> [*]
    withdrawn --> [*]
```

| Chuyển | Ai | Điều kiện | Tác dụng phụ (cùng giao dịch) | Rule / AC |
| --- | --- | --- | --- | --- |
| → `pending` | Engine | Slot `available`, đủ lead time, không có lời mời `pending`, có ứng viên | Đánh dấu sự kiện `offered` | BR-01–04, AC-01.1 |
| `pending → accepted` | Bệnh nhân chủ lời mời | `expires_at > now()`, slot `available`, không trùng giờ | Slot `booked`; tạo lịch `booked`; mục chờ `fulfilled` | AC-02.1 |
| `pending → declined` | Bệnh nhân chủ lời mời | — | Ghi `SlotReleased(declined)` | AC-07.1 |
| `pending → expired` | Vòng quét | `expires_at <= now()` | Ghi `SlotReleased(expired)` | AC-07.2 |
| `pending → withdrawn` | Accept (E5) hoặc vòng quét (E6) | Slot không còn `available` | Không mời người kế tiếp | AC-02.5, 07.5 |

Bốn trạng thái cuối không có đường quay lại.

## 2. `waitlist_entries.status` (New)

```mermaid
stateDiagram-v2
    [*] --> waiting : nhân viên thêm (API-01)
    waiting --> fulfilled : chấp nhận một lời mời
    fulfilled --> [*]
```

Trạng thái "rời danh sách" (US-05) và "nhân viên gỡ" chưa thiết kế, vì chưa thuộc MVP (Q30). Từ chối hoặc hết hạn **không** đổi trạng thái mục chờ (AS-06).

## 3. `slot_release_events` (New)

```mermaid
stateDiagram-v2
    [*] --> pending : ghi trong giao dịch gây ra (cancel/reopen/declined/expired)
    pending --> offered : tạo được lời mời
    pending --> no_candidate : không còn ứng viên
    pending --> skipped : slot không trống, sát giờ, đã qua, đã có lời mời chờ, hoặc Engine tắt
```

## 4. `slots.status` (Reuse — chuyển mới)

| Chuyển | Ai gây ra | Điều kiện | Mới hay cũ |
| --- | --- | --- | --- |
| `available → booked` | Bệnh nhân đặt trực tiếp | Như cũ | Cũ |
| `available → booked` | **Chấp nhận lời mời** | Khóa dòng slot; slot `available` | **Mới** |
| `booked → available` | Hủy lịch | Như cũ; **thêm** ghi sự kiện | Cũ, mở rộng |
| `booked → available` | Nhân viên mở lại | **Giờ chạy trong giao dịch**; thêm ghi sự kiện | Cũ, sửa |
| `available → booked` | Nhân viên chặn giờ | Như cũ; lời mời đang chờ sẽ bị rút | Cũ |

Slot **không** có trạng thái "đang giữ cho lời mời" (DA-01 / Q11).

## 5. `appointments.status` (Reuse)

Không thêm trạng thái. Lịch tạo từ lời mời bắt đầu ở `booked` (DA-02), sau đó đi theo vòng đời cũ: `booked → confirmed → cancelled`. Hủy lịch này lại sinh `SlotReleased(cancel)` như mọi lịch khác.
