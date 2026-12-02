# Bước 2 — Requirement Clarification Log

> **Trạng thái:** Nháp, **chờ Human xác nhận**. AI không trả lời thay stakeholder.

| Status | Nghĩa |
| --- | --- |
| **Answered** | Đề WB-2 đã cho câu trả lời |
| **Proposed** | Phương án ví dụ ở `HUONG-DAN-DAY-DU.md` bước 5, **chưa phải quyết định**; các bước sau dùng như Assumption |
| **Open** | Chưa có câu trả lời |

| ID | Thông tin còn thiếu | Câu hỏi cần làm rõ | Vì sao quan trọng | Stakeholder | Câu trả lời / Quyết định | Status |
| --- | --- | --- | --- | --- | --- | --- |
| Q01 | Sự kiện kích hoạt | Slot "trở nên khả dụng" gồm: hủy lịch, nhân viên mở lại, slot mới tạo? | Xác định khi nào luồng chạy | Medical Staff | Hủy lịch hoặc mở lại; không tính slot mới/seed | Proposed |
| Q02 | Mức ưu tiên y tế | Mấy mức, ai gán, lúc nào? | Tiêu chí chọn đầu tiên; hệ thống không có dữ liệu y tế | Phụ trách y tế, Medical Staff | `urgent > high > normal`; nhân viên gán khi thêm vào danh sách | Proposed |
| Q03 | Sự phù hợp | Thế nào là phù hợp chuyên khoa/bác sĩ? | Lọc sai sẽ mời sai chuyên khoa | Medical Staff | Cùng chuyên khoa; nếu chọn bác sĩ cụ thể thì phải đúng bác sĩ | Proposed |
| Q04 | Thời hạn X | X bằng bao nhiêu, có cấu hình được không? | Quyết định tốc độ lấp slot và độ công bằng | Quản lý bệnh viện | 15 phút, cấu hình được | Proposed |
| Q05 | Cùng mức ưu tiên | Nhiều người cùng mức thì theo tiêu chí nào? | Thứ tự phải xác định được | Medical Staff | Theo mức khẩn cấp, sau đó thời gian đăng ký (dòng mẫu Q1 của WB-2) | Answered |
| Q06 | Hòa tuyệt đối | Cùng mức và cùng thời điểm thì chọn ai? | Kết quả phải lặp lại được | Medical Staff | Mã mục chờ nhỏ hơn | Proposed |
| Q07 | Sau từ chối | Còn trong danh sách? Có được mời lại slot đó? | Tránh mời lặp | Medical Staff | Không mời lại đúng slot đó; vẫn chờ slot khác (phần "vẫn chờ" do AI suy ra, cần xác nhận) | Proposed |
| Q08 | Sau hết hạn | Không phản hồi có được mời lại slot đó, có bị hạ thứ tự/gỡ không? | Phương án ví dụ chỉ nói về từ chối | Medical Staff | | Open |
| Q09 | Ứng viên trùng lịch | Người đã có lịch trùng giờ thì bỏ qua hay cho đổi? | Tránh xung đột lịch | Medical Staff | Bỏ qua, xét người kế tiếp | Proposed |
| Q10 | Định nghĩa trùng | Giao một phần có tính không? Hai khung liền kề (08:30–09:00, 09:00–09:30)? | Cần cho kiểm thử | Medical Staff | | Open |
| Q11 | Giữ chỗ khi chờ | Trong X phút, người khác có đặt trực tiếp slot được không? | Quyết định "slot không còn khả dụng" xảy ra thế nào; chạm HT-BR-09, 12 | Quản lý, Medical Staff | | Open |
| Q12 | Nhiều slot cùng lúc | Ghép theo thứ tự nào? Một người giữ được mấy đề xuất chờ? | Tránh mời chồng | Medical Staff | | Open |
| Q13 | Trạng thái sau chấp nhận | Lịch mới là `booked` (chờ xác nhận) hay `confirmed`? | Ảnh hưởng việc của nhân viên | Medical Staff | | Open |
| Q14 | Mục chờ sau khi có lịch | Chấp nhận hoặc tự đặt lịch xong thì mục chờ có đóng? Lịch mới bị hủy thì có mở lại? Mục chờ có hết hạn hoặc trùng được không? | Tránh mời người đã có lịch | Medical Staff | | Open |
| Q15 | Ai thêm vào danh sách | Nhân viên, bệnh nhân hay cả hai? | Quyền và phạm vi | Medical Staff | Nhân viên | Proposed |
| Q16 | Kênh thông báo | In-app, SMS hay email? | Hệ thống chưa có kênh nào | Quản lý, Kỹ thuật | Trong ứng dụng | Proposed |
| Q17 | Thông báo nhân viên | Nhân viên nhận sự kiện nào, có báo từng lần từ chối không? | "Thông báo tất cả các bên" chưa đo được | Medical Staff | | Open |
| Q18 | Bác sĩ | Khó khăn và nhu cầu thông báo của bác sĩ là gì, nhận bằng cách nào khi không đăng nhập? | Đề yêu cầu báo, hệ thống không có | Quản lý, Bác sĩ | | Open |
| Q19 | "Rescheduling" | Có gồm dời lịch đang có sang giờ khác không, hay chỉ lấp slot? | Thay đổi phạm vi lớn | Quản lý | | Open |
| Q20 | Hủy do bác sĩ bận | Nhân viên hủy vì bác sĩ nghỉ thì có kích hoạt đề xuất không? | Có thể mời vào giờ không có bác sĩ | Medical Staff | | Open |
| Q21 | Sát giờ khám | Slot còn bao lâu tới giờ khám thì ngừng mời? | Bệnh nhân không kịp tới | Medical Staff | Không mời nếu còn dưới 30 phút | Proposed |
| Q22 | Múi giờ | Giờ slot theo múi nào? | Máy chủ UTC; luật Q21 có thể lệch 7 giờ (HT-GAP-23) | Kỹ thuật, Quản lý | | Open |
| Q23 | Hết ứng viên | Không còn ai phù hợp thì sao? | Điểm dừng của luồng | Medical Staff | Slot giữ `available` bình thường | Proposed |
| Q24 | Quyền riêng tư | Ai thấy mức ưu tiên, vị trí, lịch sử phản hồi? Lưu bao lâu? Có nhật ký không? | Dữ liệu liên quan sức khỏe | Pháp chế/Bảo mật | | Open |
| Q25 | Công bằng | Tiêu chí gán từng mức? Ai kiểm soát gán sai? Người `normal` chờ mãi thì sao? | Rủi ro thiên vị và bỏ đói | Phụ trách y tế | | Open |
| Q26 | Tiêu chí thành công | Giá trị nền, mục tiêu, kỳ đo? | Không đo được Business Goal | Quản lý | | Open |
| Q27 | Admin | Có cần vai trò Admin? Nếu không, ai đổi cấu hình? | Đề tự mâu thuẫn | Quản lý, Kỹ thuật | | Open |
| Q28 | Hình thức khám | Lịch tạo từ đề xuất là trực tiếp hay online, ai chọn? | Lịch hẹn bắt buộc có hình thức | Medical Staff | | Open |
| Q29 | Trùng giờ khi tự đặt | Có áp luật trùng giờ vào luồng đặt trực tiếp hiện có? | Đề nói có luật; áp vào sẽ đổi hành vi endpoint cũ | Quản lý, Kỹ thuật | | Open |
| Q30 | Quyền của bệnh nhân với mục chờ | Bệnh nhân có được xem, tự rời danh sách không? | Quyền tự quyết | Medical Staff | | Open |

**Thống kê:** 30 câu — Answered 1 · Proposed 11 · Open 18.
**Nên trả lời trước:** Q11, Q13, Q19, Q20, Q22, Q24.

## Human Checkpoint

- ☐ Đã review log, thêm câu thiếu, bỏ câu không phù hợp
- ☐ Đã xác định đúng stakeholder và ghi Answer/Decision
- ☐ Đã chuyển các câu Proposed được đồng ý thành Answered
