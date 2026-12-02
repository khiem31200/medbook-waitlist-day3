# Data Model: Danh sách chờ

Sáu bảng cũ **không đổi cột, không đổi CHECK**. Nguồn: `bai-nop/day2/day_2_2/07-DataModel.md`, bổ sung FR-002.

## waitlist_entries
| Cột | Kiểu | Ghi chú |
|---|---|---|
| id | serial PK | hòa tuyệt đối ⇒ id nhỏ trước (BR-03) |
| patient_id | int FK patients | |
| specialization_id | int FK specializations | bắt buộc |
| doctor_id | int FK doctors, null | null = bác sĩ nào cũng được |
| priority | varchar(10) check `urgent/high/normal` | |
| status | varchar(12) default `waiting` check `waiting/fulfilled` | |
| created_by | int FK users | nhân viên tạo |
| created_at | timestamptz default now() | "thời gian đăng ký" |

Chỉ mục: `waitlist_match_idx (specialization_id, status, created_at)`; **unique** `one_waiting_entry_per_need (patient_id, specialization_id, coalesce(doctor_id,0)) where status='waiting'` (FR-002).

## slot_offers
| Cột | Kiểu | Ghi chú |
|---|---|---|
| id | serial PK | |
| slot_id | int FK slots | |
| waitlist_entry_id | int FK waitlist_entries | |
| patient_id | int FK patients | dư thừa có chủ ý để kiểm tra sở hữu |
| status | `pending/accepted/declined/expired/withdrawn` | |
| offered_at | timestamptz default now() | |
| expires_at | timestamptz not null | `now() + OFFER_TTL_MINUTES` |
| responded_at | timestamptz null | |
| appointment_id | int FK appointments null | |

Chỉ mục: **unique** `one_pending_offer_per_slot (slot_id) where status='pending'`; **unique** `one_offer_per_slot_entry (slot_id, waitlist_entry_id)`; `slot_offers_patient_idx (patient_id, status)`; `slot_offers_expiry_idx (expires_at) where status='pending'`.

## slot_release_events (outbox)
| Cột | Kiểu | Ghi chú |
|---|---|---|
| id | serial PK | |
| slot_id | int FK slots | |
| reason | `cancel/reopen/declined/expired/withdrawn` | `withdrawn`: lời mời bị rút vì mục chờ đã được đáp ứng (AC-02.12) |
| created_at | timestamptz default now() | |
| processed_at | timestamptz null | null = chưa xử lý |
| outcome | `offered/no_candidate/skipped` null | |

Chỉ mục: `slot_release_pending_idx (id) where processed_at is null`. Thêm `appointments_patient_idx (patient_id)`, `slots_doctor_date_idx (doctor_id, date)` (HT-GAP-15).

## State transitions
- `slot_offers`: `pending → accepted | declined | expired | withdrawn` (đều là trạng thái cuối, cập nhật có điều kiện `where status='pending'`).
- `waitlist_entries`: `waiting → fulfilled` (khi chấp nhận).
- `slot_release_events`: `processed_at null → offered | no_candidate | skipped`.
- `slots.status`: thêm chuyển `available → booked` khi chấp nhận (khóa dòng).

## Reset dữ liệu test
`resetData()` truncate thêm `slot_release_events, slot_offers, waitlist_entries` (trước bảng cũ) — `restart identity cascade`.
