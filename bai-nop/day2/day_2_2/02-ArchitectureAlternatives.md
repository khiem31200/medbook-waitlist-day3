# Activity 2 · Bước 2 — Architecture Exploration

> **Trạng thái:** Nháp, **chưa chọn phương án** (việc chọn thuộc Bước 3).
> Ba phương án khác nhau ở **cách điều phối**: cái gì kích hoạt việc chọn ứng viên và ai xử lý việc hết hạn. Cả ba cùng dùng lại khóa dòng slot và unique index hiện có.

## 1. Tóm tắt ba phương án

**Option A — Xử lý đồng bộ, hết hạn "lười"**
- Việc chọn ứng viên và tạo lời mời chạy ngay **trong giao dịch** hủy lịch hoặc mở lại slot.
- Lời mời quá hạn chỉ được xử lý khi có người gọi API liên quan (đọc lời mời, chấp nhận, xem danh sách).
- Không có tác vụ nền.

**Option B — Offer Engine trong cùng tiến trình, CSDL là nguồn sự thật**
- Hủy lịch, mở lại, từ chối, hết hạn đều chỉ ghi một **sự kiện "slot cần ứng viên"** vào bảng trong CSDL, cùng giao dịch với thay đổi gây ra nó.
- Offer Engine (một service mới) xử lý sự kiện **sau commit**, theo hai đường:
  - được "đánh thức" ngay sau mỗi request;
  - một vòng quét `setInterval` trong cùng tiến trình Node, xử lý luôn lời mời hết hạn.
- Engine không giữ trạng thái trong bộ nhớ.

**Option C — Message broker và worker riêng**
- Hủy lịch hoặc mở lại phát message lên broker (Redis/RabbitMQ).
- Một tiến trình worker riêng tiêu thụ message, chọn ứng viên và tạo lời mời.
- Hết hạn dùng hàng đợi trễ (delayed queue).

## 2. Architecture Alternatives

| | Option A | Option B | Option C |
| --- | --- | --- | --- |
| **Ý tưởng chính** | Mọi thứ đồng bộ trong request; hết hạn xử lý khi có người truy cập | Sự kiện lưu trong DB, xử lý sau commit; vòng quét định kỳ trong cùng tiến trình | Hướng sự kiện qua broker; worker tách tiến trình |
| **Reuse** | `appointmentService`, `slotService`, repository slot/lịch hẹn, khóa dòng, unique index | Như A, cộng mẫu giao dịch của `bookAppointment` cho luồng chấp nhận | Repository, unique index; route và service cũ chỉ thêm bước phát message |
| **Extend / New** | Extend `cancelAppointment`, `updateSlot` (chứa logic chọn ứng viên); New: bảng danh sách chờ và lời mời, route lời mời | Extend `cancelAppointment`, `updateSlot` (chỉ ghi sự kiện); New: bảng danh sách chờ, lời mời, sự kiện slot; `offerService`, `waitlistService`, vòng quét, route mới | New: broker, worker, thư viện client broker, cấu hình triển khai; bảng như B |
| **Integration Approach** | Gọi trực tiếp trong giao dịch. Logic chọn ứng viên phải nằm ở repository hoặc lặp ở hai service (nguyên tắc III cấm service gọi service) | Ghi sự kiện trong giao dịch cũ (outbox). Engine đọc sự kiện bằng khóa `skip locked` | Phát message sau commit, hoặc dùng outbox để chuyển lên broker |
| **Thay đổi API / dữ liệu** | Thêm endpoint mới; thêm 2 bảng | Thêm endpoint mới; thêm 3 bảng; thêm biến môi trường | Thêm endpoint mới; thêm bảng; thêm hạ tầng broker |
| **Requirement chính** | US-01, US-02, US-03; **US-07 chỉ một phần** (AC-07.2 không đạt khi không ai truy cập) | US-01, US-02, US-03, US-07, US-08; AC-07.2, 07.6–07.8 | Như B; thêm khả năng mở rộng và kênh SMS/email về sau |
| **US/AC/BR** | BR-01–07, 09; AC-01.x, 02.x; AC-07.2 ⚠ | BR-01–09; AC-01.x, 02.x, 07.x | BR-01–09; AC-01.x, 02.x, 07.x |
| **Ưu điểm** | Ít thành phần; dễ hiểu; kết quả có ngay trong response | Hết hạn chạy độc lập với người dùng; chịu được lỗi sau commit (sự kiện còn trong DB); khởi động lại không mất việc; không thêm dependency; hủy lịch vẫn nhanh | Mở rộng ngang tốt; tách biệt lỗi; hợp với tích hợp kênh ngoài |
| **Hạn chế** | Giao dịch hủy lịch dài hơn và dễ lỗi hơn (lỗi chọn ứng viên làm hủy lịch thất bại: rủi ro phá HT-BR-09); hết hạn phụ thuộc lưu lượng; logic nghiệp vụ rải trong service cũ | Thêm một tác vụ nền cần vận hành; độ trễ phụ thuộc chu kỳ quét; nhiều bản sao ứng dụng cùng quét cần khóa đúng | **Vi phạm nguyên tắc II** (thêm dependency) và cam kết chạy một lệnh; thêm hạ tầng; khó kiểm thử trong khóa học |
| **Trade-off** | Đơn giản đổi lấy độ tin cậy về thời hạn | Tin cậy và ít xâm lấn, đổi lấy một tác vụ nền và độ trễ vài giây | Khả năng mở rộng đổi lấy độ phức tạp và vi phạm ràng buộc |
| **Risk / Assumption** | Giả định luôn có người truy cập (sai vào ban đêm); nguy cơ khóa lâu khi hủy lịch | Giả định chạy một hoặc vài bản sao; chu kỳ quét chưa có yêu cầu (R-07) — **Cần xác nhận** | Cần Human chấp nhận phá nguyên tắc II; quy mô chưa có yêu cầu biện minh |

## 3. Điểm chung của cả ba phương án (phụ thuộc Open Question)

| Điểm | Ảnh hưởng | Q |
| --- | --- | --- |
| Không giữ slot trong lúc chờ phản hồi: slot vẫn `available` | Giữ nguyên HT-BR-09, 12; người ngoài có thể đặt trước | Q11 |
| Lịch tạo khi chấp nhận ở trạng thái `booked` | Giữ HT-BR-10 (nhân viên xác nhận) | Q13 |
| Mỗi slot chỉ có một lời mời đang chờ | Phục vụ AC-02.7, BR-06 | — |

## 4. Human Checkpoint

| Câu hỏi | AI tự đánh giá | Human |
| --- | --- | :---: |
| Ba phương án khác nhau về cách tiếp cận? | Khác ở cơ chế kích hoạt và xử lý hết hạn | ☐ |
| Mỗi phương án giải quyết Requirement quan trọng? | A không đạt đầy đủ AC-07.2 | ☐ |
| Bỏ sót khả năng Reuse? | Không thấy | ☐ |
| Có component mới chưa cần thiết? | Bảng sự kiện của B cần lý do: xem Bước 3 | ☐ |
| Phương án thay đổi quá lớn? | C | ☐ |
| Assumption làm đổi tính khả thi? | Q11 (giữ slot) ảnh hưởng cả ba | ☐ |
