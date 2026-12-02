# Bước 4 — Acceptance Criteria

> **Trạng thái:** Nháp, **chờ Human phê duyệt**.
> **Ba story được chọn (AI đề xuất):** US-01 (mời đúng người), US-02 (chấp nhận), US-07 (chuyển lượt). Chúng tạo thành luồng lõi: slot trống → mời → phản hồi → lấp slot hoặc người kế tiếp.
> **Quy ước:** X là thời hạn phản hồi, chưa chốt (Q04). Cột cuối: `BR/HT` = có căn cứ; `AS` = kết quả còn dựa trên giả định; `OQ` = Open Question, chưa kết luận.
> **Dữ liệu dùng chung:** slot S = slot 2 của seed (Tim mạch, 08:30–09:00), dời sang một ngày đủ xa trong tương lai. P, P1, P2, P3 đang chờ Tim mạch, cùng mức ưu tiên, đăng ký theo thứ tự số, không có lịch trùng S — trừ khi nêu khác. "S trống" = lịch của S bị hủy.

## User Story ID: US-01 — Được mời khi có khung giờ phù hợp

| AC ID | Loại tình huống | Given | When | Then | Căn cứ / phụ thuộc |
| --- | --- | --- | --- | --- | --- |
| AC-01.1 | Happy Path | S đang có lịch; P là người duy nhất chờ Tim mạch | Lịch của S bị hủy | Có đúng một lời mời cho S gửi tới P; P xem được bác sĩ, ngày, giờ và thời điểm hết hạn | BR-01, 02, 04 · AS-01, 03, 09 |
| AC-01.2 | Happy Path | P1 mức khẩn cấp thấp hơn P2; P1 đăng ký trước | S trống | P2 được mời, P1 không | BR-03 · AS-02 |
| AC-01.3 | Alternative | P1, P2 cùng mức; P1 đăng ký trước | S trống | P1 được mời | BR-03 |
| AC-01.4 | Alternative | P1, P2 cùng mức và cùng thời điểm | S trống | Người có mã mục chờ nhỏ hơn được mời; lặp lại cho cùng kết quả | AS-05 |
| AC-01.5 | Alternative | P1 chỉ chờ BS. Tuấn (cùng Tim mạch); P2 chờ bất kỳ bác sĩ Tim mạch | S (của bác sĩ khác) trống | P2 được mời | BR-02 · AS-03 |
| AC-01.6 | Exception | Danh sách chờ chỉ có người chờ Da liễu | S trống | Không có lời mời nào; S vẫn `available` | BR-02 · AS-03, 11 |
| AC-01.7 | Conflict | P1 có lịch `booked` hoặc `confirmed` đúng khung giờ của S | S trống | P1 không được mời; P2 được mời | BR-07 · AS-07 |
| AC-01.8 | Conflict | Lịch của P1 chỉ giao một phần hoặc liền kề S | S trống | **Open Question Q10** | OQ |
| AC-01.9 | Alternative | S còn dưới 30 phút tới giờ khám | S trống | Không có lời mời | AS-10 · OQ Q22 |
| AC-01.10 | Dữ liệu không hợp lệ | Mã lịch không tồn tại | Gọi hủy lịch đó | 404 như hiện tại; không có lời mời nào được tạo | HT-BR-09 |
| AC-01.11 | Bệnh nhân từ chối | P1 đã từ chối lời mời cho S | S lại trống lần nữa | P1 không được mời lại S | AS-06 |
| AC-01.12 | Timeout | P1 đã để hết hạn lời mời cho S | S lại trống lần nữa | **Open Question Q08** | OQ |
| AC-01.13 | Slot không còn khả dụng | S vừa trống nhưng đã được người khác đặt trước khi lời mời được tạo | Hệ thống xét S | Không có lời mời cho S; lịch đã đặt giữ nguyên | BR-01, 06 |
| AC-01.14 | Conflict | Hai slot phù hợp cùng trống; chỉ một người chờ | Hệ thống xử lý | **Open Question Q12** | OQ |

## User Story ID: US-02 — Chấp nhận lời mời

| AC ID | Loại tình huống | Given | When | Then | Căn cứ / phụ thuộc |
| --- | --- | --- | --- | --- | --- |
| AC-02.1 | Happy Path | P có lời mời còn hạn cho S; S chưa có lịch hoạt động | P chấp nhận | P có đúng một lịch hoạt động ở S; S không còn đặt được; lời mời ở trạng thái đã chấp nhận. *Trạng thái lịch và hình thức khám: **OQ Q13, Q28*** | BR-04, 06 · OQ |
| AC-02.2 | Alternative | P đã chấp nhận thành công | P gửi chấp nhận lần nữa | Không có lịch thứ hai; P được cho biết lời mời đã được xử lý | BR-06 |
| AC-02.3 | Bệnh nhân từ chối | P đã từ chối lời mời | P chấp nhận lời mời đó | Bị từ chối kèm lý do; không tạo lịch cho P | BR-05 |
| AC-02.4 | Timeout | Lời mời của P đã quá hạn X phút | P chấp nhận | Bị từ chối với lý do hết hạn; không tạo lịch; lời mời của người kế tiếp (nếu có) không đổi | BR-04, 05 |
| AC-02.5 | Slot không còn khả dụng | Lời mời còn hạn nhưng S đã có lịch của người khác hoặc bị nhân viên chặn | P chấp nhận | Bị từ chối với lý do slot không còn trống; không tạo lịch; lịch hiện có ở S giữ nguyên. *Tình huống này có được phép xảy ra không: **OQ Q11*** | BR-06, HT-BR-05 · OQ |
| AC-02.6 | Conflict | P nhận lời mời, rồi có thêm một lịch đúng khung giờ của S | P chấp nhận | Bị từ chối với lý do trùng lịch; không tạo lịch mới. *Có chuyển lượt ngay không: **OQ Q09*** | BR-07 · OQ |
| AC-02.7 | Conflict | P có lời mời còn hạn; bệnh nhân khác cũng gửi yêu cầu lấy S | Hai yêu cầu đến gần như đồng thời | Đúng một yêu cầu thành công; S có đúng một lịch hoạt động; không có lỗi 500 | BR-06, HT-BR-08 · OQ Q11 |
| AC-02.8 | Exception | Lời mời thuộc P1 | P2 chấp nhận lời mời của P1 | Bị từ chối; lời mời và S không đổi | BR-09 |
| AC-02.9 | Dữ liệu không hợp lệ | Mã lời mời không tồn tại hoặc không phải số | P chấp nhận | Báo lỗi tiếng Việt, không lộ SQL; dữ liệu không đổi | Ràng buộc `10-nguyen-tac` |
| AC-02.10 | Exception | Có lỗi xảy ra giữa lúc xử lý chấp nhận | P chấp nhận | Lịch, slot và lời mời giữ nguyên như trước yêu cầu | HT-BR-06, nguyên tắc V |
| AC-02.11 | Alternative | P đã chấp nhận thành công | Slot phù hợp khác lại trống | **Open Question Q14** | OQ |

## User Story ID: US-07 — Chuyển lời mời sang người kế tiếp

| AC ID | Loại tình huống | Given | When | Then | Căn cứ / phụ thuộc |
| --- | --- | --- | --- | --- | --- |
| AC-07.1 | Happy Path / Từ chối | P1 đang được mời S; P2 là người kế tiếp | P1 từ chối | Lời mời của P1 thành đã từ chối; P2 nhận lời mời cho S với thời hạn X phút mới | BR-04, 05 |
| AC-07.2 | Timeout | P1 đang được mời S; P2 kế tiếp | Quá X phút, P1 không phản hồi | Lời mời của P1 thành hết hạn; P2 nhận lời mời. *Độ trễ tối đa: chưa định lượng (R-07)* | BR-04, 05 |
| AC-07.3 | Alternative | P2 kế tiếp nhưng có lịch đúng khung giờ S; P3 hợp lệ | P1 từ chối | P3 nhận lời mời, P2 không | BR-05, 07 · AS-07 |
| AC-07.4 | Exception | P1 là ứng viên cuối cùng | P1 từ chối | Không còn lời mời chờ nào cho S; S `available`, đặt trực tiếp được | BR-05 · AS-11 |
| AC-07.5 | Slot không còn khả dụng | P1 đang được mời; S đã bị chặn hoặc có người đặt | P1 từ chối hoặc lời mời hết hạn | P2 **không** được mời S | BR-01, 06 · OQ Q11 |
| AC-07.6 | Conflict | Lời mời của P1 tới hạn | P1 chấp nhận gần như cùng lúc với xử lý hết hạn | Lời mời có đúng một kết quả cuối; không vừa có lịch của P1 vừa có lời mời mới cho P2 | BR-04, 05, 06 |
| AC-07.7 | Conflict | Lời mời của P1 đã hết hạn; P2 kế tiếp | Việc xử lý hết hạn chạy hai lần | Chỉ một lời mời được tạo cho P2 | BR-05, 06 |
| AC-07.8 | Exception | P1 đang được mời | Ứng dụng khởi động lại, rồi quá hạn | **Open Question R-07:** chưa có yêu cầu chịu khởi động lại | OQ |
| AC-07.9 | Alternative | P1 đã từ chối S | Slot phù hợp khác trống | P1 vẫn được xét | AS-06 |
| AC-07.10 | Exception | P1 đang được mời | P2 gửi từ chối lời mời của P1 | Bị từ chối xử lý; không chuyển lượt | BR-09 |
| AC-07.11 | Dữ liệu không hợp lệ | Lời mời đã chấp nhận, đã từ chối hoặc hết hạn | Bệnh nhân gửi từ chối | Không xử lý; trạng thái không đổi; không tạo lời mời mới | BR-05 |

## Bao phủ theo yêu cầu đề

| Tình huống | US-01 | US-02 | US-07 |
| --- | --- | --- | --- |
| Happy Path | 01.1, 01.2 | 02.1 | 07.1 |
| Alternative | 01.3–01.5, 01.9 | 02.2, 02.11 | 07.3, 07.9 |
| Exception | 01.6 | 02.8, 02.10 | 07.4, 07.8, 07.10 |
| Từ chối | 01.11 | 02.3 | 07.1 |
| Không phản hồi | 01.12 (OQ) | 02.4 | 07.2 |
| Slot không còn khả dụng | 01.13 | 02.5 | 07.5 |
| Dữ liệu không hợp lệ | 01.10 | 02.9 | 07.11 |

**Tổng:** 36 AC (14 + 11 + 11). Năm AC chưa kiểm thử được vì toàn bộ kết quả là OQ: 01.8, 01.12, 01.14, 02.11, 07.8.

## Human Checkpoint

- ☐ Đã rà soát và hoàn thiện AC
- ☐ Mỗi AC quan sát và kiểm thử được (trừ 5 AC nêu trên)
- ☐ Không còn tiêu chí mơ hồ, không đo được
- ☐ Nhất quán với User Story, Business Rules, Business Goal
- ☐ AC phụ thuộc OQ/Assumption đã được đánh dấu
- ☐ **Phê duyệt AC**
