# Activity 2 · Bước 4.3 — Data & State View: Data Model

> Chỉ ghi phần thay đổi. Sáu bảng cũ **không đổi cột, không đổi CHECK** (giữ nguyên `slots.status` gồm `available`/`booked`).

## 1. Tổng quan

| Entity | Reuse / Extend / New | Purpose | Requirement / Rule |
| --- | :---: | --- | --- |
| `patients`, `users`, `doctors`, `specializations` | Reuse | Bệnh nhân, quyền, bác sĩ, chuyên khoa để lọc ứng viên | BR-02, BR-09 |
| `slots` | Reuse | Slot được mời; trạng thái vẫn là nguồn sự thật cho "còn trống" | BR-01, BR-06 |
| `appointments` | Reuse | Lịch tạo ra khi chấp nhận; dùng để kiểm tra trùng giờ | BR-06, BR-07 |
| `one_active_appointment_per_slot` | Reuse | Lớp phòng thủ cuối cho tranh chấp | BR-06, AC-02.7 |
| `waitlist_entries` | **New** | Ai chờ, chờ gì, mức ưu tiên, từ khi nào | US-06, BR-02, BR-03 |
| `slot_offers` | **New** | Lời mời và vòng đời của nó; cũng là lịch sử phản hồi | US-01, 02, 03, 07; BR-04, 05 |
| `slot_release_events` | **New** | Outbox: slot cần ứng viên; giúp không mất việc khi lỗi hoặc khởi động lại | BR-01, 05; R-07, AC-07.8 |
| Bảng thông báo | **Không tạo** | Lời mời đã là thông báo in-app (AS-09); nhân viên xem qua API-07, API-08 (DA-10) | Q16, Q17 |
| Chỉ mục `appointments(patient_id)`, `slots(doctor_id, date)` | **New** (chỉ mục) | Truy vấn ứng viên và trùng giờ (HT-GAP-15) | Hiệu năng |

## 2. ERD (phần mới)

```mermaid
erDiagram
    PATIENTS ||--o{ WAITLIST_ENTRIES : "chờ"
    SPECIALIZATIONS ||--o{ WAITLIST_ENTRIES : "chuyên khoa cần"
    DOCTORS |o--o{ WAITLIST_ENTRIES : "bác sĩ mong muốn (tùy chọn)"
    USERS ||--o{ WAITLIST_ENTRIES : "nhân viên tạo"
    SLOTS ||--o{ SLOT_OFFERS : "được mời"
    WAITLIST_ENTRIES ||--o{ SLOT_OFFERS : "nhận lời mời"
    APPOINTMENTS |o--o| SLOT_OFFERS : "tạo khi chấp nhận"
    SLOTS ||--o{ SLOT_RELEASE_EVENTS : "cần ứng viên"
```

## 3. Định nghĩa bảng mới (bản thiết kế, chưa phải migration)

```sql
create table if not exists waitlist_entries (
  id serial primary key,
  patient_id integer not null references patients(id),
  specialization_id integer not null references specializations(id),
  doctor_id integer references doctors(id),                 -- null = bác sĩ nào cũng được (AS-03)
  priority varchar(10) not null check (priority in ('urgent','high','normal')),  -- AS-02
  status varchar(12) not null default 'waiting' check (status in ('waiting','fulfilled')),  -- DA-03
  created_by integer not null references users(id),
  created_at timestamptz not null default now()             -- "thời gian đăng ký" (BR-03)
);
create index if not exists waitlist_match_idx
  on waitlist_entries(specialization_id, status, created_at);

create table if not exists slot_offers (
  id serial primary key,
  slot_id integer not null references slots(id),
  waitlist_entry_id integer not null references waitlist_entries(id),
  patient_id integer not null references patients(id),      -- dư thừa có chủ ý để kiểm tra sở hữu nhanh
  status varchar(12) not null default 'pending'
    check (status in ('pending','accepted','declined','expired','withdrawn')),
  offered_at timestamptz not null default now(),
  expires_at timestamptz not null,                          -- now() + OFFER_TTL_MINUTES, tính bằng giờ DB
  responded_at timestamptz,
  appointment_id integer references appointments(id)
);
-- Mỗi slot tối đa một lời mời đang chờ (BR-06, AC-02.7, AC-07.7)
create unique index if not exists one_pending_offer_per_slot
  on slot_offers(slot_id) where status = 'pending';
-- Không mời lại cùng một mục chờ cho cùng slot (AS-06, DA-08)
create unique index if not exists one_offer_per_slot_entry
  on slot_offers(slot_id, waitlist_entry_id);
create index if not exists slot_offers_patient_idx on slot_offers(patient_id, status);
create index if not exists slot_offers_expiry_idx on slot_offers(expires_at) where status = 'pending';

create table if not exists slot_release_events (
  id serial primary key,
  slot_id integer not null references slots(id),
  reason varchar(12) not null check (reason in ('cancel','reopen','declined','expired')),
  created_at timestamptz not null default now(),
  processed_at timestamptz,
  outcome varchar(16) check (outcome in ('offered','no_candidate','skipped'))
);
create index if not exists slot_release_pending_idx
  on slot_release_events(created_at) where processed_at is null;
```

## 4. Ràng buộc consistency, concurrency, idempotency

| # | Ràng buộc | Cơ chế | Rule / AC |
| ---: | --- | --- | --- |
| C-1 | Mỗi slot tối đa một lịch hoạt động | Unique index sẵn có, cộng khóa dòng slot khi chấp nhận | BR-06, AC-02.7 |
| C-2 | Mỗi slot tối đa một lời mời `pending` | `one_pending_offer_per_slot` | AC-07.7, E14 |
| C-3 | Không mời lại cùng mục chờ cho cùng slot | `one_offer_per_slot_entry` | AS-06, DA-08, AC-01.11 |
| C-4 | Lời mời chỉ có một kết quả cuối | Mọi chuyển trạng thái dùng `update … where status = 'pending' returning` | AC-07.6, E12 |
| C-5 | Thứ tự khóa trong luồng mới: **slot → lời mời → mục chờ** (giống luồng đặt lịch khóa slot trước) | Quy ước code, cần review | D-1 |
| C-6 | Sự kiện không bị hai worker xử lý cùng lúc | `select … for update skip locked` | AC-07.7 |
| C-7 | Thời gian chỉ lấy từ `now()` của DB; giờ khám tính theo `APP_TIMEZONE` | Quy ước SQL | DA-04, AC-01.9 |
| C-8 | Chấp nhận là idempotent về kết quả: gọi lại ⇒ 409, không tạo lịch thứ hai | C-4 | AC-02.2 |
| C-9 | `npm test` xóa bảng mới theo `truncate … cascade` | Thêm tên bảng vào `resetData` cho rõ ràng | D-2 |

## 5. Dọn dẹp và lưu trữ

`slot_release_events` đã xử lý và `slot_offers` tăng dần theo thời gian. Thời hạn lưu trữ: **Cần xác nhận** (Q24). Đề xuất: chưa xóa trong bản đầu, vì đây là nhật ký tối thiểu cho kiểm toán.
