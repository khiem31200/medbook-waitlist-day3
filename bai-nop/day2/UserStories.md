# Bước 3 — User Story Backlog

> **Trạng thái:** Nháp, **chờ Human phê duyệt**. Cột "Ứng viên MVP" là đề xuất của AI, chưa phải xếp hạng MoSCoW (thuộc Bước 6).
> `AS` = Assumption (`BusinessRules.md`) · `Q` = câu hỏi (`RequirementClarificationLog.md`).

## Patient

| ID | Actor | User Story | Business Value | Ứng viên MVP | Assumption / Open Question |
| --- | --- | --- | --- | :---: | --- |
| US-01 | Patient | Là **bệnh nhân trong danh sách chờ**, tôi muốn **được mời khám khi có khung giờ phù hợp với tôi vừa trống**, để **được khám sớm hơn mà không phải liên tục kiểm tra lịch** | Giảm thời gian chờ, tăng sử dụng lịch | ✔ | AS-01, 02, 03, 05, 06, 07, 09, 10, 11 · Q08, Q10, Q12, Q20, Q22 |
| US-02 | Patient | Là **bệnh nhân được mời**, tôi muốn **chấp nhận lời mời trong thời hạn**, để **có lịch khám ở khung giờ đó** | Lấp slot không cần gọi điện | ✔ | AS-04 · Q09–Q11, Q13, Q14, Q28 |
| US-03 | Patient | Là **bệnh nhân được mời**, tôi muốn **từ chối lời mời không phù hợp**, để **không bị giữ một lịch mà tôi không đến được** | Giải phóng slot sớm | ✔ | AS-06 |
| US-04 | Patient | Là **bệnh nhân**, tôi muốn **xem mình còn trong danh sách chờ không**, để **biết yêu cầu của mình còn hiệu lực** | Minh bạch | | Q24, Q30 |
| US-05 | Patient | Là **bệnh nhân**, tôi muốn **rời danh sách chờ**, để **không nhận lời mời khi không còn nhu cầu** | Giảm lời mời vô ích | | Q30 |

## Medical Staff

| ID | Actor | User Story | Business Value | Ứng viên MVP | Assumption / Open Question |
| --- | --- | --- | --- | :---: | --- |
| US-06 | Medical Staff | Là **nhân viên**, tôi muốn **ghi nhận bệnh nhân vào danh sách chờ với mức ưu tiên và nguyện vọng chuyên khoa/bác sĩ**, để **họ được xét khi có slot trống** | Đưa danh sách thủ công vào hệ thống | ✔ | AS-02, 03, 08 · Q14, Q25 |
| US-07 | Medical Staff | Là **nhân viên**, tôi muốn **lời mời được chuyển sang người kế tiếp khi người trước từ chối hoặc không phản hồi**, để **không phải gọi từng người** | Giảm điều phối thủ công | ✔ | AS-04, 06, 07, 11 · Q08, Q11, Q12 |
| US-08 | Medical Staff | Là **nhân viên**, tôi muốn **xem danh sách chờ và tình trạng các lời mời**, để **nắm được slot nào cần can thiệp** | Kiểm soát vận hành | ✔ | Q24 |
| US-09 | Medical Staff | Là **nhân viên**, tôi muốn **được báo kết quả xử lý slot trống**, để **xử lý tiếp khi cần** | Đáp ứng yêu cầu thông báo | ✔ | AS-09, 11 · Q17 |
| US-10 | Medical Staff | Là **nhân viên**, tôi muốn **cập nhật mức ưu tiên của một người đang chờ**, để **thứ tự phản ánh tình trạng hiện tại** | Giảm chọn sai | | AS-02 · Q25 |
| US-11 | Medical Staff | Là **nhân viên**, tôi muốn **dời lịch đã đặt của bệnh nhân sang khung giờ khác**, để **đáp ứng khi lịch làm việc thay đổi** | Phần "Rescheduling" của mục tiêu | | **Bị chặn:** Q19 |

## Doctor

| ID | Actor | User Story | Business Value | Ứng viên MVP | Assumption / Open Question |
| --- | --- | --- | --- | :---: | --- |
| US-12 | Doctor | Là **bác sĩ**, tôi muốn **được báo khi lịch khám của tôi đã được xác nhận**, để **nắm lịch làm việc của mình** | Đáp ứng luật "báo bác sĩ" của đề | | **Bị chặn:** Q18, bác sĩ không đăng nhập |

## System Administrator

| ID | Actor | User Story | Business Value | Ứng viên MVP | Assumption / Open Question |
| --- | --- | --- | --- | :---: | --- |
| US-13 | System Administrator | Là **quản trị viên**, tôi muốn **điều chỉnh thời hạn phản hồi**, để **phù hợp thực tế vận hành** | Linh hoạt vận hành | | AS-04 · **Bị chặn:** Q27, chưa có vai trò này |

## Ranh giới giữa các story dễ chồng lấn

- US-03 là hành động từ chối của bệnh nhân; US-07 là việc chuyển lượt sau đó.
- US-08 là chủ động tra cứu; US-09 là được báo.

## Human Checkpoint

| Tiêu chí | AI tự kiểm | Human |
| --- | --- | :---: |
| Actor rõ ràng | Đạt; Doctor/Admin bị chặn vì chưa có vai trò | ☐ |
| Không trộn giải pháp kỹ thuật | Đạt | ☐ |
| Thể hiện giá trị nghiệp vụ | Đạt | ☐ |
| Không chứa Business Rule chưa xác nhận | Đạt; phụ thuộc đã đánh dấu | ☐ |
| Phát triển và kiểm thử độc lập | Một phần: US-01 cần dữ liệu từ US-06; US-02, US-03, US-07 cần lời mời từ US-01 | ☐ |
| Không trùng lặp | Xem ranh giới ở trên | ☐ |
| Phù hợp phạm vi phiên bản | Chờ Q19 | ☐ |
| **Phê duyệt backlog** | | ☐ |
