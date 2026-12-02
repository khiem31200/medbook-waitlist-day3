# Business Rules

> Dùng chung cho Bước 3–5. Luật mới chỉ gồm điều đề hoặc yêu cầu thô nêu rõ. Điều chưa xác nhận nằm ở bảng Assumption, **không phải luật**.
> Mã `BR-xx` ở đây độc lập với các mã `BR-xx` được nhắc trong `context/`.

## 1. Luật mới đã có căn cứ

| ID | Luật | Nguồn | Phần còn mở |
| --- | --- | --- | --- |
| BR-01 | Khi một slot trở nên khả dụng, hệ thống tự xác định bệnh nhân phù hợp nhất trong danh sách chờ | Yêu cầu thô | Q01, Q20 |
| BR-02 | Tiêu chí chọn: mức ưu tiên y tế, thời gian chờ, phù hợp chuyên khoa/bác sĩ | Yêu cầu thô | Q02, Q03, Q25 |
| BR-03 | Ưu tiên theo mức khẩn cấp trước, sau đó theo thời gian đăng ký (sớm hơn trước) | WB-2, dòng mẫu Q1 (Q05) | Q06 |
| BR-04 | Hệ thống gửi đề xuất; bệnh nhân phản hồi trong X phút | Yêu cầu thô | Q04 |
| BR-05 | Từ chối hoặc không phản hồi trong X phút thì chuyển bệnh nhân tiếp theo | Yêu cầu thô | Q07, Q08 |
| BR-06 | Một slot tối đa một bệnh nhân | WB-2, HT-BR-07/08 | — |
| BR-07 | Một bệnh nhân không có hai lịch trùng giờ | WB-2 (code chưa thực thi: HT-GAP-03) | Q09, Q10, Q29 |
| BR-08 | Xử lý xung đột lịch và thông báo các bên | Yêu cầu thô | Q16–Q18 |
| BR-09 | Bệnh nhân chỉ thao tác được trên dữ liệu của chính mình | `10-nguyen-tac-va-rang-buoc.md` | — |

## 2. Luật hiện có phải giữ

HT-BR-03 phân quyền · HT-BR-05 chỉ đặt slot trống · HT-BR-06 đặt lịch đổi slot cùng giao dịch · HT-BR-07/08 một lịch hoạt động mỗi slot · HT-BR-09 hủy lịch · HT-BR-10 xác nhận · HT-BR-12 hiển thị slot trống · HT-BR-15 không mở lại slot có lịch hoạt động · HT-BR-16 chặn giờ.

## 3. Assumption (từ các câu Proposed)

| ID | Giả định | Câu hỏi |
| --- | --- | --- |
| AS-01 | Kích hoạt khi hủy lịch hoặc nhân viên mở lại slot | Q01 |
| AS-02 | Ba mức `urgent > high > normal`, nhân viên gán | Q02 |
| AS-03 | Phù hợp = cùng chuyên khoa, và đúng bác sĩ nếu có chọn | Q03 |
| AS-04 | X = 15 phút, cấu hình được | Q04 |
| AS-05 | Hòa tuyệt đối: mã mục chờ nhỏ hơn | Q06 |
| AS-06 | Từ chối: không mời lại slot đó, vẫn ở danh sách | Q07 |
| AS-07 | Ứng viên trùng lịch bị bỏ qua | Q09 |
| AS-08 | Nhân viên thêm bệnh nhân vào danh sách | Q15 |
| AS-09 | Thông báo trong ứng dụng | Q16 |
| AS-10 | Không mời nếu còn dưới 30 phút tới giờ khám | Q21 |
| AS-11 | Hết ứng viên: slot giữ `available` | Q23 |
