# Requirements Quality Checklist: Danh sách chờ

**Purpose**: Kiểm tra chất lượng **yêu cầu** (đầy đủ, rõ ràng, nhất quán, đo được) — không kiểm tra code.
**Created**: 2026-12-02 · **Feature**: [spec.md](../spec.md)

## Lựa chọn ứng viên
- [ ] CHK001 Tiêu chí "phù hợp" chuyên khoa/bác sĩ được định nghĩa rõ, không mơ hồ?
- [ ] CHK002 Thứ tự chọn ứng viên xác định hoàn toàn (kể cả hòa tuyệt đối)?
- [ ] CHK003 Định nghĩa "trùng giờ" (giao một phần, liền kề) được nêu rõ?
- [ ] CHK004 Quy tắc mời lại người đã từ chối / để hết hạn được nêu rõ?
- [ ] CHK005 Hành vi khi danh sách chờ trống / hết ứng viên được nêu rõ?

## Vòng đời lời mời
- [ ] CHK006 Tất cả trạng thái lời mời và chuyển trạng thái hợp lệ được liệt kê?
- [ ] CHK007 Thời hạn X có giá trị cụ thể và cách cấu hình?
- [ ] CHK008 Ranh giới đúng thời điểm hết hạn (`=`) được xác định?
- [ ] CHK009 Độ trễ tối đa từ lúc hết hạn tới lúc mời người kế tiếp được định lượng (SLA)?
- [ ] CHK010 Hành vi khi slot không còn trống trong lúc lời mời đang chờ được xác định (giữ chỗ hay không)?
- [ ] CHK011 Trạng thái lịch hẹn và hình thức khám khi chấp nhận được xác định?

## Đồng thời
- [ ] CHK012 Yêu cầu cho tranh chấp chấp nhận vs đặt trực tiếp có kết quả đo được?
- [ ] CHK013 Yêu cầu cho chấp nhận vs hết hạn đồng thời có kết quả đo được?
- [ ] CHK014 Yêu cầu chống tạo lời mời trùng khi xử lý chạy lặp/song song?
- [ ] CHK015 Mỗi ràng buộc sống còn có lớp phòng thủ ở DB được yêu cầu?

## Thời gian & múi giờ
- [ ] CHK016 Múi giờ chuẩn của giờ khám được xác định (HT-GAP-23)?
- [ ] CHK017 Ngưỡng "sát giờ khám" có giá trị cụ thể?

## Thông báo
- [ ] CHK018 Kênh thông báo cho bệnh nhân được xác định?
- [ ] CHK019 Nhân viên được biết những sự kiện nào, bằng cách nào?
- [ ] CHK020 Lịch sử từ chối/hết hạn có được lưu cho nhân viên theo dõi?
- [ ] CHK021 Trạng thái đã đọc/chưa đọc của lời mời có thuộc phạm vi?
- [ ] CHK022 Thông báo cho bác sĩ: trong hay ngoài phạm vi?

## Quyền sở hữu & riêng tư
- [ ] CHK023 Quyền sở hữu lời mời được yêu cầu kiểm tra ở tầng service, có mã lỗi?
- [ ] CHK024 Bệnh nhân thấy/không thấy thông tin nào (ưu tiên, vị trí hàng chờ)?
- [ ] CHK025 Thời hạn lưu trữ dữ liệu lời mời/sự kiện được nêu?

## Hợp đồng & phạm vi
- [ ] CHK026 Endpoint cũ nào thay đổi hành vi nội bộ được liệt kê, khẳng định hợp đồng không đổi?
- [ ] CHK027 Luật trùng giờ có áp vào đặt trực tiếp hiện có hay không được nêu rõ?
- [ ] CHK028 Phạm vi ngoài (rescheduling, bệnh nhân tự rời danh sách, admin) được nêu rõ?
- [ ] CHK029 Chỉ số thành công đo được?
- [ ] CHK030 Công tắc tắt tính năng (rollback) được yêu cầu?
