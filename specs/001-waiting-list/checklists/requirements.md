# Requirements Quality Checklist: Danh sách chờ

**Purpose**: Kiểm tra chất lượng **yêu cầu** (đầy đủ, rõ ràng, nhất quán, đo được) — không kiểm tra code.
**Created**: 2026-12-02 · **Feature**: [spec.md](../spec.md)

## Lựa chọn ứng viên
- [x] CHK001 Tiêu chí "phù hợp" chuyên khoa/bác sĩ được định nghĩa rõ, không mơ hồ? — *Bằng chứng: spec FR-006, Clarifications Q03, AC-01.5*
- [x] CHK002 Thứ tự chọn ứng viên xác định hoàn toàn (kể cả hòa tuyệt đối)? — *Bằng chứng: spec FR-007, BR-03, AC-01.2–01.4*
- [x] CHK003 Định nghĩa "trùng giờ" (giao một phần, liền kề) được nêu rõ? — *Bằng chứng: spec FR-011, Clarifications Q10, AC-01.7/01.8*
- [x] CHK004 Quy tắc mời lại người đã từ chối / để hết hạn được nêu rõ? — *Bằng chứng: spec BR-05, Q07/Q08, AC-01.11/01.12, AC-07.9*
- [x] CHK005 Hành vi khi danh sách chờ trống / hết ứng viên được nêu rõ? — *Bằng chứng: spec Edge Cases, Q23, AC-01.6, AC-07.4*

## Vòng đời lời mời
- [x] CHK006 Tất cả trạng thái lời mời và chuyển trạng thái hợp lệ được liệt kê? — *Bằng chứng: data-model §State transitions; spec Key Entities*
- [x] CHK007 Thời hạn X có giá trị cụ thể và cách cấu hình? — *Bằng chứng: spec FR-009, BR-04 (15 phút, env OFFER_TTL_MINUTES)*
- [x] CHK008 Ranh giới đúng thời điểm hết hạn (`=`) được xác định? — *Bằng chứng: spec FR-009 (DA-11: `expires_at > now()`), AC-02.4*
- [x] CHK009 Độ trễ tối đa từ lúc hết hạn tới lúc mời người kế tiếp được định lượng (SLA)? — *Bằng chứng: spec SC-001 (≤ 1 chu kỳ quét = 15 s), FR-013*
- [x] CHK010 Hành vi khi slot không còn trống trong lúc lời mời đang chờ được xác định (giữ chỗ hay không)? — *Bằng chứng: spec BR-11 (Q11), AC-02.5, AC-07.5, Edge Cases*
- [x] CHK011 Trạng thái lịch hẹn và hình thức khám khi chấp nhận được xác định? — *Bằng chứng: spec BR-12, AC-02.1 (Q13/Q28)*

## Đồng thời
- [x] CHK012 Yêu cầu cho tranh chấp chấp nhận vs đặt trực tiếp có kết quả đo được? — *Bằng chứng: spec AC-02.7 (đúng 1 thành công, không 500)*
- [x] CHK013 Yêu cầu cho chấp nhận vs hết hạn đồng thời có kết quả đo được? — *Bằng chứng: spec AC-07.6*
- [x] CHK014 Yêu cầu chống tạo lời mời trùng khi xử lý chạy lặp/song song? — *Bằng chứng: spec AC-07.7, FR-008*
- [x] CHK015 Mỗi ràng buộc sống còn có lớp phòng thủ ở DB được yêu cầu? — *Bằng chứng: spec FR-002, FR-008; data-model 3 unique index + `one_active_appointment_per_slot`*

## Thời gian & múi giờ
- [x] CHK016 Múi giờ chuẩn của giờ khám được xác định (HT-GAP-23)? — *Bằng chứng: spec Clarifications Q22, research R2*
- [x] CHK017 Ngưỡng "sát giờ khám" có giá trị cụ thể? — *Bằng chứng: spec BR-10 (30 phút, OFFER_MIN_LEAD_MINUTES), AC-01.9*

## Thông báo
- [x] CHK018 Kênh thông báo cho bệnh nhân được xác định? — *Bằng chứng: spec Clarifications Q16 (trong ứng dụng), FR-017*
- [x] CHK019 Nhân viên được biết những sự kiện nào, bằng cách nào? — *Bằng chứng: spec Q17, FR-016, AC-08.2/08.3*
- [x] CHK020 Lịch sử từ chối/hết hạn có được lưu cho nhân viên theo dõi? — *Bằng chứng: spec FR-016, AC-08.2 (lời mời `declined/expired` lưu trong `slot_offers`)*
- [x] CHK021 Trạng thái đã đọc/chưa đọc của lời mời có thuộc phạm vi? — *Bằng chứng: spec Clarifications Bước 2.2 + Out of Scope (quyết định Bước 2.2)*
- [x] CHK022 Thông báo cho bác sĩ: trong hay ngoài phạm vi? — *Bằng chứng: spec Clarifications Q18, Out of Scope*

## Quyền sở hữu & riêng tư
- [x] CHK023 Quyền sở hữu lời mời được yêu cầu kiểm tra ở tầng service, có mã lỗi? — *Bằng chứng: spec FR-014, AC-02.8, AC-07.10 (403)*
- [x] CHK024 Bệnh nhân thấy/không thấy thông tin nào (ưu tiên, vị trí hàng chờ)? — *Bằng chứng: spec AC-08.5, Q24*
- [x] CHK025 Thời hạn lưu trữ dữ liệu lời mời/sự kiện được nêu? — *Bằng chứng: spec Q24 ("không xóa dữ liệu trong bản đầu")*

## Hợp đồng & phạm vi
- [x] CHK026 Endpoint cũ nào thay đổi hành vi nội bộ được liệt kê, khẳng định hợp đồng không đổi? — *Bằng chứng: contracts/api.md §Endpoint cũ; FR-018*
- [x] CHK027 Luật trùng giờ có áp vào đặt trực tiếp hiện có hay không được nêu rõ? — *Bằng chứng: spec Q29, FR-018*
- [x] CHK028 Phạm vi ngoài (rescheduling, bệnh nhân tự rời danh sách, admin) được nêu rõ? — *Bằng chứng: spec Out of Scope*
- [x] CHK029 Chỉ số thành công đo được? — *Bằng chứng: spec SC-001…003 (SC-004 ghi rõ ngoài phạm vi)*
- [x] CHK030 Công tắc tắt tính năng (rollback) được yêu cầu? — *Bằng chứng: spec Edge Cases, AC-01.16*
