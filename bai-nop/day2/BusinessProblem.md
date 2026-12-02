# Bước 1 — Business Context & Business Problem Canvas

> **Chức năng:** Dynamic Appointment Rescheduling & Waiting List Management
> **Trạng thái:** Bản nháp do AI đề xuất, **chờ Human duyệt**
> **Nguồn:** `[WB2]` đề WB-2 · `[YC]` `context/yeu-cau-chuc-nang-moi.md` · `[HT-…]` `context/boi-canh-chung/`
> Nội dung chưa đủ căn cứ ghi **"Cần xác nhận"** kèm mã câu hỏi ở `RequirementClarificationLog.md`.

## 1. Business Context

### 1.1 Quy trình hiện tại khi có lịch bị hủy

1. Bệnh nhân hoặc nhân viên hủy lịch; lịch thành `cancelled`, slot về `available` trong cùng giao dịch `[HT-BR-09]`.
2. Slot hiện lại ngay cho **mọi** bệnh nhân tìm kiếm `[HT-BR-12]`.
3. Ngoài hệ thống, nhân viên rà danh sách chờ, so sánh từng người, gọi điện hoặc nhắn tin, chờ phản hồi rồi cập nhật lịch `[WB2][YC]`.

Bước 3 không để lại dữ liệu trong MedBook: không có bảng danh sách chờ, đề xuất, thông báo hay nhật ký thao tác `[HT-01 §4]`.

### 1.2 Chỗ đề bài khác hệ thống thật

Đề mô tả hiện trạng có một số thứ code không có. Nếu bỏ qua, yêu cầu sẽ dựa trên năng lực không tồn tại.

| Đề WB-2 nói đã có | Hệ thống thật | Câu hỏi liên quan |
| --- | --- | --- |
| Đổi lịch; nhân viên có thể đổi lịch | Không có, chỉ hủy rồi đặt lại `[HT-GAP-21]` | Q19 |
| Thông báo lịch khám; lịch xác nhận phải báo bác sĩ | Không có thông báo; bác sĩ không đăng nhập `[HT-GAP-21]` | Q16–Q18 |
| Bệnh nhân không đặt hai lịch trùng giờ | Không được kiểm tra; đã đặt trùng được `[HT-GAP-03]` | Q09, Q29 |
| Actor Admin | Chỉ `patient` và `staff`; chính đề cũng ghi "chỉ có 2 vai trò" | Q27 |
| Quản lý bệnh nhân, bác sĩ | Chỉ dữ liệu seed, không có API thêm/sửa | — |

## 2. Business Problem Canvas

| Nội dung | Kết quả |
| --- | --- |
| **Business Problem** | Lịch thay đổi do bệnh nhân hủy, bác sĩ đổi lịch làm việc, bệnh viện điều chỉnh kế hoạch. Slot bị trống trong khi vẫn có người chờ, và việc ghép hai bên làm thủ công `[WB2][YC]` |
| **Pain Points** | **Bệnh nhân:** chờ lâu; chất lượng dịch vụ không ổn định. **Nhân viên:** rà danh sách, so sánh, liên hệ từng người, xử lý phản hồi, cập nhật lịch; dễ sai sót. **Bệnh viện:** khung giờ bị bỏ trống `[WB2]`. Khó khăn riêng của bác sĩ: đề không nêu — **Cần xác nhận** (Q18) |
| **Business Goal** | Tự động xác định bệnh nhân phù hợp; đề xuất khung giờ phù hợp; giảm thời gian điều phối; tăng tỷ lệ sử dụng lịch; cải thiện trải nghiệm bệnh nhân `[WB2]` |
| **Stakeholders** | Bệnh nhân trong danh sách chờ; bệnh nhân đang giữ lịch; nhân viên điều phối; bác sĩ (bị ảnh hưởng, không đăng nhập); quản lý bệnh viện; phụ trách chuyên môn y tế; phụ trách kỹ thuật/bảo mật. Danh sách vai trò ngoài đề — **Cần xác nhận** |
| **Expected Value** | Slot trống được lấp; nhân viên bớt liên hệ thủ công; bệnh nhân bớt phải chờ; giảm sai sót điều phối `[WB2]` |
| **In Scope** | Duy trì danh sách chờ; tự động chọn người phù hợp khi slot khả dụng; gửi đề xuất và nhận phản hồi trong X phút; chuyển người kế tiếp khi từ chối/không phản hồi; xử lý xung đột lịch; thông báo các bên `[YC]` |
| **Out of Scope** (đề xuất, chờ duyệt) | Thay cơ chế đăng nhập demo `[HT-10]`; sửa các HT-GAP không liên quan. Đổi lịch đã đặt (Q19), SMS/email (Q16), đăng nhập cho bác sĩ/Admin (Q18, Q27): **Cần xác nhận** |
| **Constraints** | Giữ nguyên 16 endpoint và 14 test; chỉ `express` + `pg`; route → service → repository; đổi trạng thái slot trong giao dịch có khóa dòng; kiểm tra quyền sở hữu ở service; lỗi tiếng Việt không lộ SQL `[HT-10]` |
| **Success Criteria** | Chỉ số ứng viên: tỷ lệ slot trống được lấp, thời gian từ lúc trống đến lúc lấp, số cuộc gọi thủ công, tỷ lệ chấp nhận đề xuất. **Giá trị nền và mục tiêu: Cần xác nhận (Q26)** |

## 3. Giả định và thông tin còn thiếu

- Tên chức năng có "Rescheduling" nhưng yêu cầu thô chỉ mô tả danh sách chờ (Q19).
- Không có dữ liệu y tế nào trong `patients`, nên mức ưu tiên phải được con người cung cấp (Q02, Q25).
- X phút chưa có giá trị (Q04).
- Chưa rõ slot được giữ riêng trong lúc chờ phản hồi hay vẫn mở cho mọi người (Q11).
- Hủy lịch vì bác sĩ bận vẫn làm slot về `available`, nên có thể mời bệnh nhân vào giờ bác sĩ không khám (Q20).

## 4. Human Checkpoint

| Câu hỏi | AI tự đánh giá | Human |
| --- | --- | :---: |
| Business Context phản ánh đúng bài toán? | Đã đối chiếu đề, yêu cầu thô và tài liệu hiện trạng | ☐ |
| Có bỏ sót thông tin quan trọng? | Đề không có số liệu vận hành (số lượt hủy, thời gian gọi) | ☐ |
| Giả định nào cần xác nhận? | Q11, Q19, Q20 ảnh hưởng phạm vi nhiều nhất | ☐ |
| Đủ để sang Clarification? | Đủ | ☐ |
