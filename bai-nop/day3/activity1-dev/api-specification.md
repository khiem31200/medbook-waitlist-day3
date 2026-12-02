# API Specification — Danh sách chờ

> **Nguồn sự thật:** mã nguồn (`src/routes/waitlist.routes.js`, `src/routes/offers.routes.js`, `src/services/*.js`) tại commit cuối nhánh `feature/waitlist`. Đã đối chiếu với `specs/001-waiting-list/contracts/api.md` — điểm lệch ở §4.
> **Quy ước chung (giữ như hệ thống cũ):** header `X-Demo-User-Id: <userId>`; thành công `{ "data": … }`; lỗi `{ "error": "<tiếng Việt>" }`; không đủ vai trò ⇒ `403 {"error":"Không đủ quyền"}`; thiếu header ⇒ `401`. Thời gian của API mới: **ISO-8601 UTC** (`2026-12-02T12:28:51.753Z`). Id trên path/body của API mới phải là chuỗi số nguyên dương (`^\d+$`).
> Tài khoản demo: staff `mai.staff@` = user **2**; bệnh nhân `an@` = user **1** (patientId 1), `linh@` = user **3** (patientId 2), `huy@` 4 (3), `nhi@` 5 (4), `nam@` 6 (5).

## 1. Endpoint mới

### API-01 `POST /api/waitlist` — staff
Thêm bệnh nhân vào danh sách chờ.

```http
POST /api/waitlist
X-Demo-User-Id: 2
Content-Type: application/json

{ "patientId": 1, "specializationId": 1, "doctorId": 4, "priority": "urgent" }
```
`doctorId` tùy chọn (`null`/bỏ trống = bác sĩ nào cùng chuyên khoa cũng được). `priority` ∈ `urgent | high | normal`.

**201**
```json
{ "data": { "id": 1, "patientId": 1, "patientName": "Nguyễn Minh An", "specializationId": 1,
  "specialization": "Tim mạch", "doctorId": 4, "doctorName": "BS. Hoàng Anh Tuấn",
  "priority": "urgent", "status": "waiting", "createdAt": "2026-12-02T12:28:51.120Z" } }
```
| Mã | `error` |
|---|---|
| 400 | `Thiếu patientId` · `Thiếu specializationId` · `Thiếu priority` · `patientId không hợp lệ` · `specializationId không hợp lệ` · `doctorId không hợp lệ` · `Mức ưu tiên không hợp lệ` · `Bác sĩ không thuộc chuyên khoa đã chọn` |
| 404 | `Không tìm thấy bệnh nhân` · `Không tìm thấy chuyên khoa` · `Không tìm thấy bác sĩ` |
| 409 | `Bệnh nhân đã có trong danh sách chờ cho nhu cầu này` (cùng bệnh nhân + chuyên khoa + bác sĩ đang `waiting`) |

### API-02 `GET /api/waitlist?status=waiting|fulfilled` — staff
Danh sách chờ, sắp theo **thứ tự xét chọn**: `waiting` trước; ưu tiên `urgent > high > normal`; `createdAt` tăng; `id` tăng. Phần tử cùng hình dạng API-01. `400 Trạng thái không hợp lệ` nếu `status` khác.

### API-03 `GET /api/patients` — staff
`200 { "data": [ { "id": 2, "name": "Trần Hà Linh" }, … ] }` — sắp theo tên.

### API-04 `GET /api/my-offers` — patient
Lời mời của **chính** bệnh nhân gọi, mới nhất trước. **Không** chứa mức ưu tiên, vị trí hàng chờ, mã mục chờ.
```json
{ "data": [ { "id": 1, "status": "pending", "offeredAt": "2026-12-02T12:28:51.753Z",
  "expiresAt": "2026-12-02T12:43:51.753Z", "respondedAt": null, "appointmentId": null,
  "serverNow": "2026-12-02T12:28:53.016Z",
  "slot": { "id": 13, "doctorName": "BS. Phạm Mạnh Hùng", "specialization": "Tim mạch",
            "room": "A-201", "date": "2026-12-03", "startTime": "09:00", "endTime": "09:30" } } ] }
```
`status` ∈ `pending | accepted | declined | expired | withdrawn`. UI đếm ngược bằng `expiresAt − serverNow`.

### API-05 `POST /api/offers/:id/accept` — patient
```http
POST /api/offers/1/accept
X-Demo-User-Id: 1
Content-Type: application/json

{ "type": "online" }
```
`type` tùy chọn: `in_person` (mặc định) | `online`.

**200** — lịch hẹn, **cùng hình dạng** với `POST /api/appointments`:
```json
{ "data": { "id": 4, "patientId": 1, "patientName": "Nguyễn Minh An", "patientPhone": "0901 000 001",
  "slotId": 13, "status": "booked", "type": "online", "createdAt": "2026-12-02 12:28",
  "doctorId": 1, "doctorName": "BS. Phạm Mạnh Hùng", "specialization": "Tim mạch", "room": "A-201",
  "date": "2026-12-03", "startTime": "09:00", "endTime": "09:30" } }
```
Tác dụng (một giao dịch): slot → `booked`; lời mời → `accepted` (gắn `appointmentId`); mục chờ → `fulfilled`; lời mời `pending` **khác** của cùng mục chờ → `withdrawn` + sự kiện `withdrawn` cho slot của chúng (mời người kế tiếp).

| Mã | `error` | Khi nào |
|---|---|---|
| 400 | `Mã lời mời không hợp lệ` · `Hình thức khám không hợp lệ` | id không phải số; `type` lạ |
| 403 | `Không đủ quyền` | lời mời của bệnh nhân khác; hoặc user staff |
| 404 | `Không tìm thấy lời mời` | |
| 409 | `Lời mời đã được xử lý` | đã accepted/declined/expired/withdrawn; hoặc mục chờ đã được đáp ứng bằng lời mời khác (lời mời bị rút) |
| 409 | `Lời mời đã hết hạn` | `expires_at <= now()` (trạng thái chưa đổi — sweeper sẽ chuyển `expired`) |
| 409 | `Khung giờ không còn trống` | slot đã bị đặt/chặn — lời mời chuyển `withdrawn` |
| 409 | `Bạn đã có lịch hẹn trùng giờ` | có lịch hoạt động giao giờ (nửa mở) — lời mời giữ `pending` |
| 409 | `Khung giờ đã được đặt` | lớp phòng thủ cuối: vi phạm unique index ⇒ rollback toàn bộ |

### API-06 `POST /api/offers/:id/decline` — patient
**200** — lời mời (hình dạng như API-04) với `status: "declined"`. Ghi sự kiện `declined` và kích hoạt Engine mời người kế tiếp ngay sau response.
Lỗi: `400 Mã lời mời không hợp lệ` · `403 Không đủ quyền` · `404 Không tìm thấy lời mời` · `409 Lời mời đã được xử lý`.

### API-07 `GET /api/offers?status=` — staff
Tối đa 200 lời mời mới nhất. Mỗi phần tử: `id, status, slotId, waitlistEntryId, patientId, patientName, appointmentId, offeredAt, expiresAt, respondedAt, serverNow, doctorName, specialization, room, date, startTime, endTime`. `400 Trạng thái không hợp lệ` nếu `status` ngoài 5 giá trị.

### API-08 `GET /api/slot-releases?outcome=` — staff
Tối đa 200 sự kiện "slot trống" mới nhất: `id, slotId, reason (cancel|reopen|declined|expired|withdrawn), outcome (offered|no_candidate|skipped|null), createdAt, processedAt, doctorName, specialization, date, startTime, endTime`. `outcome=pending` lọc sự kiện chưa xử lý. `400 Kết quả không hợp lệ`.

## 2. Endpoint cũ có hành vi nội bộ thay đổi (hợp đồng KHÔNG đổi)

| Endpoint | Thay đổi | Ảnh hưởng QA cần kiểm |
|---|---|---|
| `POST /api/appointments/:id/cancel` (patient, staff) | Trong cùng giao dịch ghi sự kiện `cancel`; sau response kích hoạt Engine | Hủy xong ⇒ người chờ phù hợp có lời mời gần như ngay lập tức; response y như cũ |
| `PUT /api/slots/:id` (staff) | Chạy trong giao dịch có khóa slot (vá HT-GAP-10); `booked → available` ghi sự kiện `reopen`; sau response kích hoạt Engine | "Mở lại" slot đã chặn ⇒ có lời mời. Lỗi giữ nguyên: 400 `Trạng thái slot không hợp lệ`, 404 `Không tìm thấy khung giờ`, 409 `Không thể mở lại khung giờ đang có lịch hẹn`. **HT-GAP-07 vẫn còn** (`id` trong body ghi đè path) |
| `POST /api/appointments` | Không đổi. **Không** áp luật trùng giờ (Q29) | Đặt trực tiếp vẫn được khi đang có lời mời cho slot đó (không giữ chỗ — BR-11) |

## 3. Tác vụ nền (không phải HTTP)

| Thành phần | Chu kỳ | Việc |
|---|---|---|
| `src/jobs/offerSweeper.js` | `OFFER_SWEEP_INTERVAL_SECONDS` (15 s) + 1 lần khi khởi động | `expired` cho lời mời quá hạn (+ sự kiện) → `withdrawn` cho lời mời có slot không còn trống → xử lý sự kiện tồn đọng |
| Kick sau response | Mỗi lần hủy / mở lại / từ chối / chấp nhận có rút lời mời | `processReleases()` |

Biến môi trường: `OFFER_TTL_MINUTES=15`, `OFFER_MIN_LEAD_MINUTES=30`, `OFFER_SWEEP_INTERVAL_SECONDS=15`, `APP_TIMEZONE=Asia/Ho_Chi_Minh`, `OFFER_ENGINE_ENABLED=true` (đặt `false` để tắt tính năng: sự kiện vẫn ghi, không tạo lời mời).

## 4. Điểm lệch so với `contracts/api.md`

| # | Lệch | Kết luận |
|---|---|---|
| D1 | Code có thêm 409 `Khung giờ đã được đặt` cho API-05 (AC-02.10) | Bổ sung tài liệu; code đúng spec |
| D2 | Thời gian của API-02/07/08 là ISO UTC (sau CR-02) | Bổ sung tài liệu |
| D3 | Lý do sự kiện thêm `withdrawn` (AC-02.12, CR-01) | Đã cập nhật data-model; contracts cần bổ sung |
| D4 | API-08 hỗ trợ thêm `outcome=pending` | Mở rộng nhỏ, không phá hợp đồng |
