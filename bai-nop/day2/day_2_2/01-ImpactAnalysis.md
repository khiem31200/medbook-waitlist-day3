# Activity 2 · Bước 1 — Impact Analysis

> **Trạng thái:** Nháp do AI đề xuất, **chờ Human duyệt**.
> **Đầu vào:** Requirement Context ở `../` (Activity 1) · Current System Context ở `context/boi-canh-chung/` và mã nguồn.
> Bước này chưa đề xuất phương án kiến trúc. Điều thiếu căn cứ ghi **"Cần xác nhận"** kèm mã Q/R.

## 1. Task-specific Context

### 1.1 User Story và AC liên quan

| Nhóm | Mục | Ghi chú |
| --- | --- | --- |
| Có AC | US-01 (AC-01.1–14), US-02 (AC-02.1–11), US-07 (AC-07.1–11) | Luồng lõi: slot trống → mời → phản hồi → lấp slot hoặc mời người kế tiếp |
| Ứng viên MVP, chưa có AC | US-03, US-06, US-08, US-09 | R-23 |
| Bị chặn | US-11 (Q19), US-12 (Q18), US-13 (Q27) | Không đưa vào phân tích tác động |

### 1.2 Business Rules liên quan

- **Luật mới:** BR-01 … BR-09.
- **Luật hiện có phải giữ:** HT-BR-03, 05, 06, 07/08, 09, 10, 12, 15, 16.
- **Giả định đang dùng:** AS-01 … AS-11.

### 1.3 Module, API và dữ liệu hiện có liên quan

| Loại | Mục | Vì sao liên quan |
| --- | --- | --- |
| Service | `appointmentService.cancelAppointment` (HT-CMP-14) | Nguồn kích hoạt 1: hủy lịch (AS-01) |
| Service | `slotService.updateSlot` (HT-CMP-13) | Nguồn kích hoạt 2: nhân viên mở lại slot (AS-01). **Không có giao dịch** (HT-GAP-10) |
| Service | `appointmentService.bookAppointment` | Tranh chấp với luồng chấp nhận lời mời (AC-02.7); mẫu giao dịch có khóa dòng để dùng lại |
| Repository | `slotRepository`, `appointmentRepository` (HT-CMP-17, 18) | Có sẵn `findForUpdate`, `updateStatus`, `create`, `countActiveBySlot` |
| API | HT-API-11, 12, 13, 14, 16 | Kích hoạt, tranh chấp, xem kết quả |
| Dữ liệu | `slots`, `appointments`, `patients`, `doctors`, `specializations`, `users` | Không có cột nào cho ưu tiên, danh sách chờ hay lời mời |
| Ràng buộc DB | `one_active_appointment_per_slot` | Lớp phòng thủ cuối cho BR-06 |
| Khởi động | `server.js` `start()` | Hiện chưa có tác vụ nền nào |

### 1.4 Ràng buộc kỹ thuật, bảo mật và quyền riêng tư

- **Hợp đồng cũ:** giữ 16 endpoint và 14 test (nguyên tắc I).
- **Dependency:** không thêm dependency runtime (II).
- **Phân lớp:** route → service → repository; service không gọi service (III).
- **SQL:** SQL tham số hóa (IV).
- **Trạng thái slot:** đổi `slots.status` trong giao dịch có khóa dòng; ràng buộc sống còn phải có unique index (V).
- **Quyền sở hữu:** kiểm tra ở service; xác thực demo giả mạo được (HT-GAP-12).
- **Lỗi trả về:** tiếng Việt, không lộ SQL; lỗi 500 hiện tại đang lộ (HT-GAP-06).
- **Seed:** không ghi đè dữ liệu người dùng (HT-GAP-01, 02).
- **Múi giờ:** máy chủ chạy UTC (HT-GAP-23).

### 1.5 Open Question ảnh hưởng thiết kế

| Q/R | Ảnh hưởng tới thiết kế |
| --- | --- |
| Q11 / R-01 | Có giữ slot trong lúc chờ phản hồi không — quyết định có đổi trạng thái slot hay không |
| Q13, Q28 / R-12 | Trạng thái và hình thức của lịch tạo ra khi chấp nhận |
| Q12 / R-13 | Một bệnh nhân có thể nhận nhiều lời mời cùng lúc không |
| Q14 | Mục chờ có đóng sau khi chấp nhận không |
| Q20 / R-04 | Có kích hoạt khi hủy lịch vì bác sĩ bận không |
| Q22 / R-05 | Quy ước múi giờ cho việc so giờ khám |
| R-07 | Độ trễ xử lý hết hạn; chịu được khởi động lại |
| R-17 | Đường mở lại slot có lỗi sẵn |
| Q17, Q24 | Nhân viên được báo gì; ai được xem dữ liệu gì |

## 2. Impact Analysis

| Requirement | Module/Component Impact | Loại thay đổi | API/Data liên quan | Mức độ |
| --- | --- | --- | --- | :---: |
| US-01 / AC-01.1, BR-01, AS-01 | `appointmentService.cancelAppointment` — phải phát tín hiệu "slot vừa trống" mà không đổi kết quả trả về | Extend | HT-API-16; `appointments`, `slots` | High |
| US-01 / AS-01, R-17 | `slotService.updateSlot` — phát tín hiệu khi mở lại slot; việc kiểm tra rồi ghi hiện **không** trong giao dịch (nguyên tắc V) | Modify | HT-API-11; `slots` | High |
| US-01 / AC-01.1–14, BR-01–03, 07 | Thành phần chọn ứng viên và tạo lời mời | New | Dữ liệu danh sách chờ (mới), `slots`, `doctors`, `appointments` | High |
| US-06, BR-02, AS-02, 03, 08 | Lưu danh sách chờ: bệnh nhân, chuyên khoa, bác sĩ (tùy chọn), mức ưu tiên, thời điểm đăng ký | New | Bảng mới; API thêm và xem danh sách | High |
| US-06 / R-19 | Nhân viên cần tra cứu bệnh nhân để thêm vào danh sách; hiện chưa có API | New (**Cần xác nhận**) | `patients` | Medium |
| US-02 / AC-02.1–10, BR-04, 06, 09 | Chấp nhận lời mời: tạo lịch và đổi slot trong một giao dịch, dùng lại logic của luồng đặt lịch | New, dùng lại `slotRepository`, `appointmentRepository` | `slots`, `appointments`, lời mời | High |
| US-03, US-07 / AC-07.1, 07.4, BR-05 | Từ chối lời mời và chuyển lượt | New | Lời mời | High |
| US-07 / AC-07.2, 07.6–07.8, BR-05 | Xử lý hết hạn định kỳ: hiện chưa có tác vụ nền | New | `server.js` (khởi động tác vụ), lời mời | High |
| US-02 / AC-02.7, BR-06 | `bookAppointment` — không cần sửa; khóa dòng slot và unique index đã bảo vệ | Reuse | HT-API-12 | Low |
| BR-07 / AC-01.7, 02.6, R-02 | Kiểm tra trùng giờ cho ứng viên và khi chấp nhận. Có áp vào luồng đặt trực tiếp không: **Cần xác nhận** (Q29) | New (truy vấn) | `appointments` ⋈ `slots` | Medium |
| US-08, US-09, BR-08 | Nhân viên xem danh sách chờ, lời mời, slot không còn ứng viên | New | API mới chỉ đọc | Medium |
| BR-08 / AS-09 | Thông báo trong ứng dụng: bệnh nhân thấy lời mời khi tải dữ liệu | New | API lời mời của tôi | Medium |
| BR-09 | Kiểm tra quyền sở hữu lời mời ở service | New | — | High |
| AC-01.9 / AS-10, Q22 | Tính "giờ khám" từ `date` + `start_time` theo một múi giờ quy ước | New (cấu hình) | `slots` | Medium |
| US-02, US-08 (giao diện) | `public/js/views/patient.js`, `staff.js`, `index.html` | Extend | — | Medium |
| Toàn bộ | `src/db/migrate.js` (bảng/chỉ mục mới), `seed.js` (không nạp dữ liệu chờ hoặc nạp không ghi đè) | Extend | — | Medium |
| Toàn bộ | `server.js`: gắn route mới, khởi động tác vụ nền | Extend | — | Medium |
| HT-BR-09, 12 / Q11 | Nếu chọn giữ slot thì kết quả hủy lịch và danh sách slot trống thay đổi, ảnh hưởng hợp đồng cũ | Phụ thuộc quyết định | HT-API-07, 08, 16 | High |

## 3. Business Flow và Integration Point bị ảnh hưởng

| Luồng hiện có | Điểm tích hợp | Tác động |
| --- | --- | --- |
| F-2 Hủy lịch | Sau khi slot về `available` | Thêm tín hiệu kích hoạt |
| F-4 Sửa slot | Khi đặt `available` | Thêm tín hiệu kích hoạt; cần giao dịch |
| F-1 Đặt lịch | Cùng tranh slot với luồng chấp nhận | Không sửa; dựa vào khóa dòng |
| F-6 Khởi động | Sau khi migrate và seed | Khởi động tác vụ xử lý hết hạn |

## 4. Dependency, constraint và risk

| # | Nội dung | Liên quan |
| --- | --- | --- |
| D-1 | Hủy lịch khóa lịch hẹn trước rồi slot; đặt lịch khóa slot trước. Luồng mới phải chọn thứ tự khóa không gây bế tắc | AC-02.7, 07.6 |
| D-2 | `npm test` xóa sạch dữ liệu bằng `truncate … cascade`; bảng mới có khóa ngoại tới `slots`/`appointments` sẽ bị xóa theo. Tác vụ nền không được chạy trong test | HT-GAP-14 |
| D-3 | Seed ghi đè lịch mẫu 1 và 2 khi khởi động; có thể làm lời mời đã chấp nhận lệch với dữ liệu | HT-GAP-01, 02 |
| D-4 | Trạng thái `booked` của slot không phân biệt "có lịch" và "bị chặn giờ" | ADR-003, Q11 |
| D-5 | Biến môi trường mới phải thực sự được đọc (hiện có biến đặt mà không đọc) | HT-GAP-13 |

## 5. Human Checkpoint

| Câu hỏi | AI tự đánh giá | Human |
| --- | --- | :---: |
| Task-specific Context đúng và đủ? | Đủ cho 3 story có AC; 4 story MVP chưa có AC | ☐ |
| Có bỏ sót Requirement/AC/BR? | Phần thông báo nhân viên của BR-08 chỉ một phần (Q17) | ☐ |
| Module/API/data bị ảnh hưởng chính xác? | Đã đối chiếu code | ☐ |
| Phân loại Reuse/Extend/New hợp lý? | `updateSlot` là Modify vì phải thêm giao dịch | ☐ |
| Bỏ sót constraint/risk? | D-1 … D-5 | ☐ |
| Open Question cần làm rõ trước thiết kế? | Q11, Q13, Q22 | ☐ |
