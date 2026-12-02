# Research: Offer Engine cho danh sách chờ

> Tóm tắt từ `bai-nop/day2/day_2_2/02-ArchitectureAlternatives.md` và `03-ArchitectureDecision.md`.

## R1 — Kiến trúc Offer Engine

| Tiêu chí (trọng số) | A. Đồng bộ trong service cũ | B. Engine in-process + outbox + sweeper | C. Broker + worker |
|---|:-:|:-:|:-:|
| Phù hợp kiến trúc (15) | 4 | 5 | 1 |
| Đơn giản (10) | 4 | 3 | 1 |
| Bảo trì (10) | 2 | 4 | 3 |
| Mở rộng (5) | 2 | 3 | 5 |
| Độ tin cậy (20) | 2 | 4 | 4 |
| Bảo mật (10) | 3 | 4 | 3 |
| Chi phí vận hành (5) | 5 | 4 | 1 |
| Rollback (10) | 3 | 4 | 2 |
| Đội ngũ (5) | 4 | 4 | 2 |
| Thời gian (10) | 4 | 3 | 1 |
| **Tổng** | **3,15** | **3,90** | **2,35** |

**Decision**: B. **Rationale**: duy nhất đáp ứng AC-07.2 (hết hạn không cần request) và AC-07.8 (khởi động lại) mà không thêm dependency, không làm luồng hủy lịch thất bại vì tính năng mới. **Loại A**: hết hạn phụ thuộc request; logic chọn bị nhân bản qua nhiều service (vi phạm III). **Loại C**: phá Nguyên tắc II và cam kết một lệnh `docker compose up`.
**Khi nào đổi**: nhiều bản sao lớn / cần SMS-email / nhiều bệnh viện ⇒ C; nghiệp vụ bỏ hết hạn tự động ⇒ A.

## R2 — Múi giờ (HT-GAP-23)
Decision: `((date + start_time) at time zone $APP_TIMEZONE)` so với `now()` của PostgreSQL. Không dùng đồng hồ Node. Alternatives: đổi timezone DB (ảnh hưởng hệ thống cũ — loại).

## R3 — Chống tranh chấp
Decision: khóa dòng slot (giống `bookAppointment`) + unique index partial; chuyển trạng thái lời mời bằng `update … where status='pending' returning`; outbox lấy bằng `for update skip locked`.

## R4 — Test song song trên cùng DB
Decision: `node --test --test-concurrency=1`. Alternatives: advisory lock toàn cục trong test (phức tạp, che giấu lỗi), DB riêng mỗi file (đổi hạ tầng).
