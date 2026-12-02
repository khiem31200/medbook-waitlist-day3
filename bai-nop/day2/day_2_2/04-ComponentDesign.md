# Activity 2 · Bước 4.1 — Component Design (Structural View)

> **Giả định:** Option B (chờ Human chốt ở `03-ArchitectureDecision.md`).
> **Thứ tự ưu tiên:** Reuse → Extend → New. Các giả định thiết kế được đặt mã `DA-xx` và tổng hợp ở cuối file.

## 1. Sơ đồ high-level

```mermaid
flowchart LR
    subgraph Browser["Trình duyệt (HTML/JS thuần)"]
        PV["patient.js<br/>+ thẻ lời mời, đếm ngược"]
        SV["staff.js<br/>+ danh sách chờ, lời mời"]
    end
    subgraph Node["Tiến trình Node (Express)"]
        R_OLD["routes cũ<br/>appointments, doctors"]
        R_NEW["routes mới<br/>waitlist, offers"]
        AS["appointmentService<br/>(Extend)"]
        SS["slotService<br/>(Modify)"]
        WS["waitlistService<br/>(New)"]
        OS["offerService = Offer Engine<br/>(New)"]
        SW["offerSweeper<br/>setInterval (New)"]
        REPO["repositories<br/>slot, appointment (Reuse/Extend)<br/>waitlist, offer, slotRelease (New)"]
    end
    DB[("PostgreSQL 16<br/>+ waitlist_entries<br/>+ slot_offers<br/>+ slot_release_events")]
    PV & SV --> R_OLD & R_NEW
    R_OLD --> AS & SS
    R_NEW --> WS & OS
    R_OLD -. "đánh thức sau commit" .-> OS
    SW --> OS
    AS & SS & WS & OS --> REPO --> DB
```

Không service nào gọi service khác (nguyên tắc III). Hai service cũ chỉ **ghi sự kiện** `slot_release_events` qua repository; Offer Engine đọc sự kiện. Route cũ gọi đánh thức Engine sau khi trả response; nếu bỏ bước này thì vòng quét vẫn xử lý được.

## 2. Structural View

| Component | Reuse / New / Extend | Responsibility | Requirement liên quan |
| --- | :---: | --- | --- |
| `routes/appointments.routes.js` | Extend | Sau khi hủy thành công, gọi `offerService.kick()` không chờ kết quả, bắt mọi lỗi. Request và response giữ nguyên | AS-01, HT-API-16 |
| `routes/doctors.routes.js` (`PUT /slots/:id`) | Extend | Như trên sau khi mở lại slot. **Không** sửa lỗi `id` trong body ghi đè đường dẫn (HT-GAP-07) nếu Human chưa đồng ý (R-17) | AS-01, HT-API-11 |
| `routes/waitlist.routes.js` | New | Nhân viên: thêm và xem danh sách chờ; xem lời mời; xem sự kiện slot; tra cứu bệnh nhân | US-06, US-08, US-09, R-19 |
| `routes/offers.routes.js` | New | Bệnh nhân: xem lời mời của tôi; chấp nhận; từ chối | US-01, US-02, US-03 |
| `services/appointmentService.js` | Extend | Trong giao dịch `cancelAppointment` (sau khi slot về `available`): ghi một sự kiện `cancel`. Không đổi kết quả trả về | BR-01, AS-01, HT-BR-09 |
| `services/slotService.js` | Modify | `updateSlot` chạy trong **giao dịch có khóa dòng slot**: kiểm tra lịch hoạt động, ghi, và ghi sự kiện `reopen` khi chuyển `booked → available`. Mã lỗi và thông báo giữ nguyên | AS-01, R-17, nguyên tắc V |
| `services/appointmentService.bookAppointment` | Reuse | Không đổi; khóa dòng slot và unique index tự giải quyết tranh chấp với luồng chấp nhận | BR-06, AC-02.7 |
| `services/waitlistService.js` | New | Kiểm tra dữ liệu và thêm mục chờ (mức ưu tiên hợp lệ, bác sĩ phải thuộc chuyên khoa); liệt kê mục chờ và lời mời cho nhân viên | US-06, US-08, AS-02, 03, 08 |
| `services/offerService.js` (Offer Engine) | New | (1) `processReleases`: chọn ứng viên, tạo lời mời; (2) `accept`, `decline` có kiểm tra quyền sở hữu; (3) `expireDue`: hết hạn lời mời; (4) `withdrawStale`: rút lời mời khi slot không còn trống; (5) `listMyOffers`. Mọi thao tác dùng giao dịch; không giữ trạng thái trong bộ nhớ | US-01, 02, 03, 07; BR-01–07, 09 |
| `jobs/offerSweeper.js` | New | `setInterval` gọi `expireDue`, `withdrawStale`, `processReleases`. Chỉ khởi động trong `start()` (không chạy khi test); chặn chạy chồng trong cùng tiến trình | US-07, AC-07.2, 07.8 |
| `repositories/slotRepository.js` | Extend | Thêm `findWithDoctorForUpdate(client, id)`: slot kèm `doctor_id`, `specialization_id`, thời điểm bắt đầu | BR-02 |
| `repositories/appointmentRepository.js` | Extend | Thêm `hasActiveOverlap(client, patientId, date, start, end)`. Thêm biến thể `countActiveBySlot` dùng `client` trong giao dịch | BR-07 |
| `repositories/waitlistRepository.js` | New | Thêm, liệt kê, khóa mục chờ; truy vấn ứng viên theo thứ tự BR-03 + AS-05 | BR-02, 03 |
| `repositories/offerRepository.js` | New | Tạo lời mời; cập nhật có điều kiện `where status = 'pending'`; liệt kê theo bệnh nhân/slot | BR-04, 05 |
| `repositories/slotReleaseRepository.js` | New | Ghi sự kiện; lấy sự kiện chưa xử lý bằng `for update skip locked`; đánh dấu đã xử lý kèm kết quả | BR-01, 05; R-07 |
| `repositories/patientRepository.js` | New (**Cần xác nhận**, R-19) | Danh sách bệnh nhân rút gọn (mã, tên) cho nhân viên chọn | US-06 |
| `db/migrate.js` | Extend | Thêm 3 bảng và các chỉ mục (`07-DataModel.md`); idempotent | — |
| `db/seed.js` | Extend | Không nạp dữ liệu chờ mẫu, hoặc nạp bằng `on conflict do nothing` (không ghi đè). Thêm bảng mới vào `resetData` | Ràng buộc seed, HT-GAP-01 |
| `server.js` | Extend | Gắn 2 router mới; khởi động `offerSweeper` trong `start()` khi `OFFER_ENGINE_ENABLED` khác `false` | Rollback |
| `public/js/views/patient.js`, `index.html` | Extend | Thẻ "Lời mời khám" có đếm ngược theo `expiresAt` từ máy chủ, nút Chấp nhận / Từ chối; tải lại khi có sự kiện `medbook:reload` | US-01, 02, 03 |
| `public/js/views/staff.js`, `index.html` | Extend | Form thêm vào danh sách chờ; bảng danh sách chờ; bảng lời mời và slot hết ứng viên | US-06, 08, 09 |
| `tests/waitlist.test.js` | New | Test theo AC, có test đồng thời | Nguyên tắc VIII |

## 3. Cấu hình mới (được code đọc thật, khác HT-GAP-13)

| Biến | Mặc định đề xuất | Nguồn |
| --- | --- | --- |
| `OFFER_TTL_MINUTES` | 15 | AS-04 |
| `OFFER_MIN_LEAD_MINUTES` | 30 | AS-10 |
| `OFFER_SWEEP_INTERVAL_SECONDS` | 15 | DA-05, **Cần xác nhận** (R-07) |
| `APP_TIMEZONE` | `Asia/Ho_Chi_Minh` | DA-04, **Cần xác nhận** (Q22) |
| `OFFER_ENGINE_ENABLED` | `true` | DA-06: công tắc rollback |

## 4. Giả định thiết kế (DA)

| ID | Giả định | Phụ thuộc |
| --- | --- | --- |
| DA-01 | Không giữ slot khi chờ phản hồi; slot vẫn `available` và đặt trực tiếp được | Q11 |
| DA-02 | Lịch tạo khi chấp nhận có trạng thái `booked`; hình thức khám do bệnh nhân chọn khi chấp nhận (mặc định `in_person`; giá trị lạ trả 400) | Q13, Q28 |
| DA-03 | Mục chờ chuyển `fulfilled` khi chấp nhận và không mở lại | Q14 |
| DA-04 | Giờ khám = `(date + start_time)` hiểu theo `APP_TIMEZONE`; mọi so sánh thời gian dùng `now()` của PostgreSQL | Q22 |
| DA-05 | Chu kỳ quét 15 giây ⇒ độ trễ chuyển lượt tối đa khoảng 15 giây sau hạn | R-07 |
| DA-06 | Tắt bằng `OFFER_ENGINE_ENABLED=false`: không quét, không tạo lời mời mới; sự kiện vẫn được ghi | Rollback |
| DA-07 | Một bệnh nhân không nhận lời mời mới trùng giờ với lời mời đang chờ của chính họ; lời mời không trùng giờ thì được nhận nhiều | Q12 |
| DA-08 | Một lời mời chỉ tạo cho một cặp (slot, mục chờ) **một lần**, nên người đã từ chối **hoặc để hết hạn** không được mời lại đúng slot đó | AS-06, Q08 |
| DA-09 | Không kích hoạt cho slot đã qua hoặc còn dưới `OFFER_MIN_LEAD_MINUTES` | AS-10, R-18 |
| DA-10 | Nhân viên không có kênh thông báo đẩy; nhân viên xem kết quả qua danh sách lời mời và sự kiện slot | Q17 |
| DA-11 | Chấp nhận đúng thời điểm `expires_at` tính là hết hạn (`expires_at > now()` mới hợp lệ) | R-20 |
