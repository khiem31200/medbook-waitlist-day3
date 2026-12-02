# Activity 2 · Bước 5.1 — Security and Reliability Review

> **Phạm vi:** thiết kế Option B ở `04`–`08`. AI phát hiện rủi ro và đề xuất cách giảm. **Human xác nhận mức độ, chấp nhận hoặc từ chối rủi ro, và chọn biện pháp.**
> Không thay đổi Business Rule. Chỗ thiếu thông tin ghi Open Question.

## 1. Ba tình huống bắt buộc

| Tình huống rủi ro | Tác động | Mitigation đề xuất | Human cần quyết định? |
| --- | --- | --- | --- |
| **T1. Hai bệnh nhân chấp nhận cùng một slot gần như đồng thời** | Hai lịch cho một slot; hoặc một người nhận 500 khi va unique index | (1) Thiết kế chỉ cho mỗi slot **một** lời mời `pending` (C-2), nên hai lời mời hợp lệ cùng lúc không tồn tại. (2) Nếu người kia đặt trực tiếp: hai giao dịch cùng khóa dòng slot, giao dịch sau thấy `booked` và nhận 409 (E11). (3) Unique index `one_active_appointment_per_slot` là lớp cuối. Lỗi vi phạm unique phải được đổi thành 409 tiếng Việt, không để lọt 500 (HT-GAP-06). (4) Test đồng thời: `Promise.all` chấp nhận + đặt trực tiếp ⇒ đúng một 2xx | Có: chấp nhận rằng người đặt trực tiếp **có thể thắng** người được mời vì không giữ slot (DA-01, Q11) |
| **T2. Thông báo gửi thất bại nhưng lời mời vẫn đang đếm thời gian** | Bệnh nhân mất lượt mà không biết có lời mời; bất công với người ít mở ứng dụng | (1) Kênh in-app: lời mời **chính là** thông báo và được ghi cùng giao dịch, nên không có "gửi thất bại" ở phía máy chủ. Rủi ro thật là bệnh nhân **không mở ứng dụng**. (2) Đề xuất ghi `first_seen_at` khi API-04 trả lời mời lần đầu, để nhân viên biết ai chưa xem. (3) Phương án thay thế: tính hạn từ lúc xem (đổi BR-04). (4) Nếu sau này có SMS/email: gửi qua outbox, thất bại thì thử lại, **không** kéo dài hạn tự động | **Có** — tính hạn từ lúc gửi hay lúc xem (R-24); có thêm `first_seen_at` không; có cần kênh ngoài không (Q16) |
| **T3. Bệnh nhân chấp nhận sau khi lời mời đã hết hạn** | Tạo lịch trái BR-04; hoặc người kế tiếp đã nhận lời mời ⇒ hai người cùng giữ quyền | (1) Kiểm tra `expires_at > now()` **trong** giao dịch, sau khi đã khóa dòng lời mời, không phụ thuộc vòng quét đã chạy hay chưa (E7). (2) Vòng quét và chấp nhận dùng cập nhật có điều kiện `status = 'pending'` ⇒ chỉ một bên thắng (E12). (3) Người kế tiếp chỉ được mời **sau** khi lời mời cũ đã `expired` (C-2). (4) Biên đúng thời điểm hết hạn tính là hết hạn (DA-11). (5) Giao diện đếm ngược theo `serverNow` để tránh lệch đồng hồ máy người dùng | Có: chấp nhận DA-11; có cho thời gian ân hạn vài giây không |

## 2. Security & Privacy

| # | Rủi ro | Thành phần / luồng | Mức | Biện pháp giảm | Human? |
| --- | --- | --- | :---: | --- | :---: |
| S-1 | Bệnh nhân A chấp nhận hoặc từ chối lời mời của B | API-05, API-06 | High | So `slot_offers.patient_id` với `req.user.patientId` **ở service**, đặt trong điều kiện `where` của câu cập nhật. Có test 403 (AC-02.8, 07.10) | Không |
| S-2 | Mạo danh bằng header demo (HT-GAP-12) vượt qua mọi kiểm tra sở hữu | Toàn bộ | High (nếu chạy thật) | Ngoài phạm vi (ADR-002). Ghi nhận là rủi ro được chấp nhận cho bản demo | **Có**: chấp nhận rủi ro |
| S-3 | Lộ mức ưu tiên hoặc vị trí trong hàng chờ (dữ liệu gắn với sức khỏe) | API-04, giao diện bệnh nhân | Medium | API-04 không trả mức ưu tiên, vị trí, người chờ khác. Chỉ nhân viên xem API-02, API-07 | Có (Q24) |
| S-4 | API-03 trả danh sách bệnh nhân cho mọi nhân viên | API-03 | Medium | Chỉ trả `id, name`; không trả số điện thoại | Có (R-19, Q24) |
| S-5 | Tiêm SQL qua bộ lọc `status`, `date`, `outcome` | API-02, 07, 08 | Medium | SQL tham số hóa; danh sách trắng cho giá trị enum | Không |
| S-6 | Lỗi 500 lộ thông báo PostgreSQL khi vi phạm unique index mới | Mọi endpoint mới | Medium | Bắt mã lỗi `23505` trong service, đổi thành 409 tiếng Việt; không sửa handler cũ (nguyên tắc I) | Không |
| S-7 | Ghép `...req.body` khiến body ghi đè tham số đường dẫn | Route mới | Low | Chỉ lấy đúng trường cần (khác HT-GAP-07) | Không |
| S-8 | Nhân viên gán ưu tiên sai hoặc thiên vị, không có dấu vết | API-01 | Medium | Lưu `created_by`, `created_at`. Lịch sử sửa ưu tiên chưa có (US-10 không thuộc MVP) | **Có** (Q25) |

## 3. Concurrency & Data Consistency

| # | Rủi ro | Luồng | Mức | Biện pháp giảm | Human? |
| --- | --- | --- | :---: | --- | :---: |
| K-1 | Bế tắc giữa các luồng | Chấp nhận (slot → lời mời), Engine (sự kiện → slot → mục chờ), vòng quét (chỉ khóa lời mời), hủy lịch (lịch → slot, như cũ) | Medium | Mọi luồng mới khóa **slot trước lời mời**. Vòng quét không khóa slot nên không có vòng chờ. Cần test song song | Không |
| K-2 | Hai bản sao cùng quét, tạo hai lời mời | Engine | Medium | `skip locked` cộng C-2 cộng C-3 | Có: số bản sao |
| K-3 | Slot đã được mở lại thì mất lời mời đang chạy, hoặc nhận hai sự kiện | Engine | Low | Bỏ qua khi đã có lời mời `pending` (outcome `skipped`) | Không |
| K-4 | `updateSlot` hiện kiểm tra rồi ghi ngoài giao dịch (HT-GAP-10) | HT-API-11 | High | Chuyển vào giao dịch có khóa dòng; giữ nguyên mã lỗi; chạy lại 14 test cũ | **Có** (R-17) |
| K-5 | Nhân viên đổi giờ slot khi lời mời đang chờ | HT-API-11 | Medium | Chưa xử lý trong thiết kế. Đề xuất: đổi giờ thì rút lời mời `pending` | **Có** (R-15) |
| K-6 | Một người nhận nhiều lời mời trùng giờ rồi chấp nhận cả hai | Engine, API-05 | Medium | DA-07 khi tạo lời mời; kiểm tra trùng giờ lại khi chấp nhận | Có (Q12) |

## 4. Failure Handling & Recovery

| # | Rủi ro | Mức | Biện pháp giảm | Human? |
| --- | --- | :---: | --- | :---: |
| F-1 | Đánh thức Engine sau response ném lỗi và làm sập tiến trình | High | Bọc `try/catch`, `.catch` mọi promise, chỉ ghi log. Hủy lịch đã commit thì không bị ảnh hưởng | Không |
| F-2 | Tiến trình chết giữa chừng | Medium | Giao dịch rollback; sự kiện vẫn chưa xử lý; vòng quét xử lý lại (E13) | Không |
| F-3 | Khởi động lại sau thời gian dài: nhiều lời mời quá hạn | Low | Vòng quét đầu tiên hết hạn hàng loạt rồi mời lần lượt; giới hạn số sự kiện mỗi lượt | Không |
| F-4 | Seed ghi đè lịch mẫu 1, 2 khi khởi động (HT-GAP-01) xung đột với lịch tạo từ lời mời ⇒ ứng dụng không lên | High | Ngoài phạm vi tính năng; ghi nhận. Seed mới không ghi đè | **Có** |
| F-5 | Vòng quét chạy chồng (một lượt quá chu kỳ) | Low | Cờ "đang chạy" trong tiến trình; `skip locked` giữa các tiến trình | Không |
| F-6 | Không quan sát được tác vụ nền | Medium | Log một dòng mỗi lượt có việc (số hết hạn, số lời mời tạo). Không thêm thư viện | Có: mức log |
| F-7 | Tắt tính năng khi có sự cố | Medium | `OFFER_ENGINE_ENABLED=false` (DA-06): luồng cũ chạy như trước, sự kiện vẫn được ghi để xử lý sau | Có |

## 5. Business Risks

| # | Rủi ro | Mức | Biện pháp giảm | Human? |
| --- | --- | :---: | --- | :---: |
| B-1 | Mời vào giờ bác sĩ nghỉ khi nhân viên hủy lịch vì bác sĩ bận | High | Chưa có thông tin để phân biệt. Hướng tạm: nhân viên chặn slot ngay sau khi hủy, vòng quét sẽ rút lời mời (E6) | **Có** (Q20) |
| B-2 | Người mức `normal` không bao giờ được mời | Medium | Theo dõi qua API-02 (thời gian chờ). Không tự thêm luật tăng ưu tiên | **Có** (Q25) |
| B-3 | Lời mời gửi ban đêm, hết hạn trước khi bệnh nhân thức dậy | Medium | Chưa thiết kế khung giờ được phép mời | **Có** (R-08) |
| B-4 | Lệch múi giờ làm sai lead time và hiển thị | High | `APP_TIMEZONE`, mọi phép so bằng SQL (DA-04) | **Có** (Q22) |
| B-5 | Lịch tạo từ lời mời vẫn `booked`, nhân viên phải xác nhận thêm | Low | DA-02 | Có (Q13) |

## 6. Top Risk Review (tóm tắt cho trình bày)

| Tình huống rủi ro | Tác động | Mitigation đề xuất | Human cần quyết định? |
| --- | --- | --- | --- |
| T1 — hai người cùng nhận slot | Hai lịch, hoặc lỗi 500 | Một lời mời `pending` mỗi slot; khóa dòng slot; unique index; đổi `23505` thành 409 | Có (Q11) |
| T2 — thông báo thất bại, hạn vẫn đếm | Mất lượt oan | Lời mời in-app ghi cùng giao dịch; `first_seen_at`; cân nhắc tính hạn từ lúc xem | Có (R-24) |
| T3 — chấp nhận sau hạn | Lịch trái luật, hai người cùng giữ quyền | Kiểm tra hạn trong giao dịch có khóa; cập nhật có điều kiện | Có (DA-11) |
| K-4 — sửa slot ngoài giao dịch | Lệch trạng thái slot, lỗi 500 | Đưa vào giao dịch | Có (R-17) |
| B-1 — hủy vì bác sĩ bận | Mời vào giờ không có bác sĩ | Tạm: chặn slot; chờ Q20 | Có |
| F-4 — seed ghi đè khi khởi động | Ứng dụng không lên | Ngoài phạm vi; ghi nhận | Có |
