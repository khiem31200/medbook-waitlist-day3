# API Contracts — Danh sách chờ

Header: `X-Demo-User-Id`. Thành công `{ "data": … }` (tạo mới 201, còn lại 200). Lỗi `{ "error": "<tiếng Việt>" }`. Id trên path/body phải là số nguyên dương (regex `^\d+$`), sai ⇒ 400.

## Endpoint cũ thay đổi hành vi nội bộ (hợp đồng không đổi)
| Endpoint | Thay đổi |
|---|---|
| `POST /api/appointments/:id/cancel` | Ghi sự kiện `cancel` trong giao dịch; kick Engine sau response |
| `PUT /api/slots/:id` | Chạy trong giao dịch khóa slot; `booked → available` ghi sự kiện `reopen`; kick sau response |

## Endpoint mới
| ID | Method · Path | Vai trò | Request | 2xx `data` | Lỗi |
|---|---|---|---|---|---|
| API-01 | `POST /api/waitlist` | staff | `{ patientId, specializationId, doctorId?, priority }` | 201 mục chờ | 400 thiếu/sai · 400 bác sĩ không thuộc chuyên khoa · 404 không tồn tại · 409 trùng mục chờ |
| API-02 | `GET /api/waitlist?status=waiting\|fulfilled` | staff | — | mục chờ, sắp theo thứ tự xét chọn | 400 status sai · 403 |
| API-03 | `GET /api/patients` | staff | — | `[{ id, name }]` | 403 |
| API-04 | `GET /api/my-offers` | patient | — | `[{ id, status, expiresAt, offeredAt, respondedAt, appointmentId, serverNow, slot:{ id, doctorName, specialization, room, date, startTime, endTime } }]` | 403 |
| API-05 | `POST /api/offers/:id/accept` | patient | `{ type? }` | lịch hẹn (hình dạng như `POST /api/appointments`) | 400 · 403 · 404 · 409 |
| API-06 | `POST /api/offers/:id/decline` | patient | — | lời mời đã từ chối | 400 · 403 · 404 · 409 |
| API-07 | `GET /api/offers?status=` | staff | — | lời mời kèm bệnh nhân, slot, thời điểm | 400 · 403 |
| API-08 | `GET /api/slot-releases?outcome=` | staff | — | sự kiện kèm slot, lý do, kết quả | 400 · 403 |

### Thông báo lỗi chuẩn
- "Mã lời mời không hợp lệ" (400), "Hình thức khám không hợp lệ" (400), "Không tìm thấy lời mời" (404), "Không đủ quyền" (403)
- "Lời mời đã được xử lý" (409), "Lời mời đã hết hạn" (409), "Khung giờ không còn trống" (409), "Bạn đã có lịch hẹn trùng giờ" (409)
- "Thiếu <trường>" / "<trường> không hợp lệ" (400), "Mức ưu tiên không hợp lệ" (400), "Bác sĩ không thuộc chuyên khoa đã chọn" (400)
- "Không tìm thấy bệnh nhân|chuyên khoa|bác sĩ" (404), "Bệnh nhân đã có trong danh sách chờ cho nhu cầu này" (409)
