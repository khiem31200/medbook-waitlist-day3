# Bước 5 — Requirement Review & Gap Analysis

> **Phạm vi review:** BusinessProblem, RequirementClarificationLog, BusinessRules, UserStories, AcceptanceCriteria, hệ thống hiện tại (`context/boi-canh-chung/`), API hiện có.
> **Nguyên tắc:** chỉ nêu vấn đề, tác động và điều cần xác nhận; không sửa Business Rule hay Requirement.
> Cột cuối: **Cần** = chờ Human quyết định (chưa quyết).

## 1. Requirement Review Report

| ID | Loại vấn đề | Mô tả và tác động | Mức độ ảnh hưởng | Đề xuất xử lý | Human cần quyết định |
| --- | --- | --- | :---: | --- | :---: |
| R-01 | Missing | Chưa rõ slot có được giữ riêng khi chờ phản hồi. `slots.status` chỉ có `available`/`booked`. Không giữ thì người ngoài có thể đặt mất. Giữ bằng `booked` thì không phân biệt được với slot bị chặn giờ, và nhân viên vẫn mở lại được vì không có lịch hoạt động (HT-BR-15). Giữ còn làm thay đổi kết quả hủy lịch hiện có (HT-BR-09, 12) | High | Trả lời Q11; sau đó rà AC-02.5, 02.7, 07.5 | ☐ Cần |
| R-02 | Conflict | Đề nói bệnh nhân không được đặt trùng giờ, code cho phép (HT-GAP-03). Áp vào `POST /api/appointments` thì đổi hành vi endpoint cũ (nguyên tắc I); không áp thì BR-07 chỉ đúng ở luồng mới | High | Trả lời Q29 | ☐ Cần |
| R-03 | Ambiguous | Tên chức năng có "Rescheduling", yêu cầu thô chỉ có danh sách chờ; hệ thống không có đổi lịch | High | Trả lời Q19; giữ hay bỏ US-11 | ☐ Cần |
| R-04 | Missing (edge case) | Nhân viên hủy lịch vì bác sĩ bận vẫn đưa slot về `available`, có thể kích hoạt lời mời vào giờ không có bác sĩ. Hệ thống không lưu lý do hủy | High | Trả lời Q20 | ☐ Cần |
| R-05 | Missing (NFR) | Máy chủ UTC, giờ slot không kèm múi giờ; AC-01.9 có thể lệch 7 giờ (HT-GAP-23) | High | Trả lời Q22 | ☐ Cần |
| R-06 | Missing (Privacy, Security) | Chưa định nghĩa ai thấy mức ưu tiên, vị trí, lịch sử phản hồi; không có nhật ký. Xác thực demo giả mạo được (HT-GAP-12), nên kiểm tra sở hữu không chống được mạo danh | High | Trả lời Q24; ghi nhận rủi ro nếu chấp nhận cho bản demo | ☐ Cần |
| R-07 | Missing (NFR) | Chưa có yêu cầu về độ trễ gửi lời mời/xử lý hết hạn, chịu khởi động lại, quy mô. Hệ thống không có tác vụ nền; HT-GAP-01 có thể làm ứng dụng không khởi động lại được | High | Xác định chỉ tiêu đo được cho AC-07.2, 07.8 | ☐ Cần |
| R-08 | Missing (Fairness) | Không có tiêu chí gán ưu tiên và người kiểm soát; người mức thấp có thể không bao giờ được mời; X phút bất lợi cho người ít mở ứng dụng hoặc vào ban đêm | High | Trả lời Q04, Q25; hỏi thêm khung giờ được phép mời | ☐ Cần |
| R-09 | Conflict | "Lịch xác nhận phải báo bác sĩ" và "thông báo tất cả các bên" mâu thuẫn với việc bác sĩ không đăng nhập và hệ thống không có thông báo | Medium | Trả lời Q17, Q18; giữ hay bỏ US-12 | ☐ Cần |
| R-10 | Conflict | Đề liệt kê Admin nhưng cũng nói chỉ có 2 vai trò | Medium | Trả lời Q27; giữ hay bỏ US-13 | ☐ Cần |
| R-11 | Assumption | AS-01…AS-11 lấy từ phương án ví dụ, chưa được xác nhận; nhiều AC dựa vào chúng. 18 trên 30 câu hỏi còn Open | High | Duyệt từng câu Proposed và Open | ☐ Cần |
| R-12 | Missing | Chưa rõ trạng thái lịch sau chấp nhận và hình thức khám (lịch hẹn bắt buộc có). Nếu là `booked` thì nhân viên vẫn phải xác nhận | High | Trả lời Q13, Q28 | ☐ Cần |
| R-13 | Missing (edge case) | Nhiều slot cùng trống, một người nhiều lời mời; các lời mời có thể trùng giờ nhau | Medium | Trả lời Q12 (AC-01.14) | ☐ Cần |
| R-14 | Missing (edge case) | Người vừa hủy lịch nếu đang chờ có thể được mời lại chính slot vừa hủy | Medium | Xác nhận có loại trừ không | ☐ Cần |
| R-15 | Missing (edge case) | Nhân viên đổi giờ slot bằng `PUT /api/slots/:id` khi lời mời đang chờ; bệnh nhân có thể chấp nhận một giờ khác giờ đã thấy | Medium | Xác nhận hệ quả với lời mời | ☐ Cần |
| R-16 | Missing (edge case) | Chưa rõ mục chờ khi bệnh nhân tự đặt lịch, đăng ký trùng, hoặc chờ quá lâu | Medium | Trả lời Q14 | ☐ Cần |
| R-17 | Conflict (API) | `PUT /api/slots/:id` là nguồn kích hoạt theo AS-01 nhưng kiểm tra rồi ghi ngoài giao dịch (HT-GAP-10, suy ra từ code) và `id` trong body ghi đè đường dẫn (HT-GAP-07): có thể kích hoạt sai slot hoặc lệch trạng thái | High | Xác nhận có sửa lỗi hiện có trong phạm vi này không | ☐ Cần |
| R-18 | Missing (API) | Giá trị slot không được kiểm tra (HT-GAP-05); slot quá khứ vẫn đặt được (HT-GAP-04): có thể mời vào slot đã qua hoặc giờ vô nghĩa | Medium | Xác nhận có loại các slot này khỏi kích hoạt | ☐ Cần |
| R-19 | Missing (API) | Không có API cho danh sách chờ, lời mời, thông báo, và cho nhân viên tra cứu bệnh nhân (US-06) | Medium | Xác nhận nguồn chọn bệnh nhân; chỉ được thêm endpoint mới | ☐ Cần |
| R-20 | Ambiguous | Định nghĩa trùng giờ; chấp nhận đúng thời điểm hết hạn tính là còn hay hết hạn | Medium | Trả lời Q10; thêm câu hỏi về biên thời hạn | ☐ Cần |
| R-21 | Ambiguous (chồng lấn) | US-03 và US-07 cùng chạm việc từ chối; US-08 và US-09 cùng phục vụ theo dõi | Low | Đã ghi ranh giới; xác nhận tách hay gộp | ☐ Cần |
| R-22 | Missing | Business Goal không có giá trị nền và mục tiêu | Medium | Trả lời Q26 | ☐ Cần |
| R-23 | Missing | US-03, 06, 08, 09 là ứng viên MVP nhưng chưa có AC (đề chỉ yêu cầu 3 story); phần thông báo nhân viên của BR-08 vì vậy chưa có AC | Medium | Bổ sung AC sau khi duyệt phạm vi | ☐ Cần |
| R-24 | Missing (Reliability) | Thông báo không tới nhưng thời hạn vẫn đếm; chưa rõ thời hạn tính từ lúc gửi hay lúc xem | Medium | Xác nhận mốc tính thời hạn | ☐ Cần |

## 2. Đối chiếu API/Service hiện có

| Nhu cầu | API hiện có | Nhận xét |
| --- | --- | --- |
| Hủy lịch (kích hoạt) | HT-API-16 `POST /api/appointments/:id/cancel` | Có; giữ nguyên hợp đồng (R-04) |
| Mở lại slot (kích hoạt) | HT-API-11 `PUT /api/slots/:id` | Có; xem R-17 |
| Đặt lịch trực tiếp | HT-API-12 `POST /api/appointments` | Có; không kiểm tra trùng giờ (R-02) |
| Xem lịch sau khi chấp nhận | HT-API-13, HT-API-14 | Có |
| Danh sách chờ, lời mời, thông báo, đổi lịch | Không có | R-03, R-19 |

## 3. Bao phủ các nội dung đề yêu cầu kiểm tra

| Nội dung kiểm tra | Phát hiện |
| --- | --- |
| Missing Requirements | R-01, 12, 22, 23 |
| Ambiguous Requirements | R-03, 20 |
| Conflicting Requirements | R-02, 09, 10 |
| Story trùng/chồng lấn | R-21 |
| Assumptions và Open Questions | R-11 |
| Edge cases | R-04, 13, 14, 15, 16 |
| Chưa phù hợp hệ thống/API | R-17, 18, 19 |
| Thiếu yêu cầu phi chức năng | R-05, 06, 07, 24 |
| Privacy, Security, Fairness | R-06, 08 |
| Cần stakeholder quyết định | Cả 24 mục |

## 4. Human Checkpoint

| Tiêu chí | AI đánh giá | Human |
| --- | --- | :---: |
| Không còn mơ hồ hoặc mâu thuẫn | **Chưa đạt** — R-02, 03, 09, 10, 17, 20, 21 | ☐ |
| Assumption/Open Question đã xử lý hoặc ghi nhận | Đã ghi nhận; chưa xử lý | ☐ |
| User Story và AC nhất quán | Đạt trong 3 story đã có AC | ☐ |
| NFR quan trọng đã xem xét | Đã xem xét, chưa có chỉ tiêu | ☐ |
| Security, Privacy, Fairness đã đánh giá | Đã đánh giá, chưa có quyết định | ☐ |
| Phù hợp hệ thống/API hiện có | Một phần — R-17, 18, 19 | ☐ |
| **Sẵn sàng thiết kế kiến trúc** | **Chưa** — cần quyết trước các mục High: R-01 đến R-08, R-11, R-12, R-17 | ☐ |
