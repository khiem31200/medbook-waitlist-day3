# Activity 2 · Bước 3 — Architecture Evaluation and Decision

> **Trạng thái:** AI đánh giá và khuyến nghị. **Quyết định cuối cùng thuộc Software Architect của nhóm.** Trọng số và điểm dưới đây là đề xuất của AI, nhóm cần sửa theo bối cảnh của mình.

## 1. Tiêu chí thực sự quan trọng trong bối cảnh này

| Tiêu chí | Vì sao quan trọng ở MedBook | Bỏ hay giữ |
| --- | --- | --- |
| Đáp ứng Requirement | AC-07.2: lời mời phải hết hạn và chuyển lượt kể cả khi không ai truy cập | Giữ (gộp vào "Độ tin cậy") |
| Phù hợp kiến trúc hiện tại | Nguyên tắc I–III: không phá hợp đồng, không thêm dependency, phân lớp | Giữ, trọng số cao |
| Độ tin cậy, nhất quán dữ liệu | Tranh chấp slot, hết hạn và chấp nhận đồng thời, khởi động lại | Giữ, trọng số cao nhất |
| Khả năng rollback | Bản demo dạy học, không có môi trường thử riêng | Giữ |
| Khả năng mở rộng | Không có yêu cầu quy mô; 12 slot mẫu | Giữ, trọng số thấp |
| Chi phí vận hành, đội ngũ | Đội học viên, một lệnh `docker compose up` | Giữ, trọng số thấp |

## 2. Đánh giá từng phương án

**Option A — Xử lý đồng bộ**
- **Điểm mạnh:** ít thành phần; dễ đọc.
- **Hạn chế:**
  - Hết hạn chỉ xử lý khi có người truy cập, nên AC-07.2 không bảo đảm.
  - Logic chọn ứng viên nằm trong giao dịch hủy lịch: lỗi ở đó làm hủy lịch thất bại, đổi hành vi HT-API-16 (nguyên tắc I).
  - Nguyên tắc III cấm service gọi service, nên logic chọn bị nhân bản ở `appointmentService`, `slotService` và luồng từ chối.
- **Rủi ro:** giao dịch dài khiến các luồng đặt lịch phải chờ khóa lâu hơn.

**Option B — Offer Engine trong cùng tiến trình, có outbox**
- **Điểm mạnh:**
  - Service cũ chỉ thêm đúng một lệnh ghi sự kiện trong giao dịch sẵn có, kết quả trả về không đổi.
  - Mọi lý do cần ứng viên mới (hủy, mở lại, từ chối, hết hạn) đi qua một chỗ xử lý duy nhất, nên không vi phạm nguyên tắc III.
  - Sự kiện nằm trong DB, nên chịu được lỗi sau commit và khởi động lại (AC-07.8).
- **Hạn chế:**
  - Có một tác vụ nền.
  - Độ trễ phụ thuộc chu kỳ quét: lần đánh thức ngay sau request giảm độ trễ, nhưng không bảo đảm.
  - Bảng sự kiện cần dọn dẹp dần.
- **Rủi ro:** nhiều bản sao cùng quét. Khóa `for update skip locked` và các câu lệnh cập nhật có điều kiện đã xử lý điều này.

**Option C — Broker và worker riêng**
- **Điểm mạnh:** mở rộng tốt; về sau tích hợp SMS/email dễ.
- **Hạn chế:** phá nguyên tắc II và cam kết chạy một lệnh; vẫn cần outbox để không mất message; hạ tầng thừa so với quy mô hiện tại.
- **Rủi ro:** thời gian triển khai vượt phạm vi khóa học.

**Thông tin còn thiếu cần Human xác nhận:**
- Số bản sao ứng dụng sẽ chạy.
- Độ trễ chấp nhận được từ lúc hết hạn đến lúc mời người kế tiếp (R-07).
- Có cần SMS/email trong tương lai gần không (Q16).

**Khuyến nghị của AI: Option B.** Đây là phương án duy nhất đáp ứng AC-07.2 và AC-07.8 mà không thêm dependency và không làm luồng hủy lịch có thể thất bại vì tính năng mới.

## 3. Phản biện độc lập (Architecture Reviewer)

| Nội dung | Phản biện |
| --- | --- |
| Giả định chưa hợp lý | "Một tiến trình" có thể sai nếu triển khai nhiều bản sao; vòng quét khi đó chạy song song. Polling mỗi vài giây được coi là đủ, trong khi chưa ai đặt mục tiêu độ trễ. "Không giữ slot" được chọn vì đơn giản, chưa phải vì nghiệp vụ muốn vậy (Q11) |
| Rủi ro còn bỏ sót | Đồng hồ: `now()` của PostgreSQL là nguồn thời gian duy nhất, không dùng giờ của Node. Bảng sự kiện tăng mãi. Seed ghi đè lịch mẫu có thể xung đột với lịch tạo từ lời mời (HT-GAP-01). Lần đánh thức chạy sau response, nếu ném lỗi không được bắt có thể làm sập tiến trình |
| Khi nào phương án khác hợp hơn | **A:** nếu nghiệp vụ bỏ thời hạn tự động (nhân viên xử lý thủ công khi hết hạn). **C:** nếu có nhiều bản sao, tích hợp SMS/email, hoặc nhiều bệnh viện dùng chung |
| Câu hỏi Architect nên xem xét | (1) Bao nhiêu bản sao? (2) Độ trễ tối đa chấp nhận được? (3) Có được đổi hành vi HT-API-16/11 không nếu giữ slot? (4) Ai vận hành tác vụ nền, xem log ở đâu? (5) Có cần tắt tính năng bằng cấu hình để rollback không? |

## 4. Trade-off Matrix

Thang điểm 1 (kém) – 5 (tốt). Tổng điểm = Σ(trọng số × điểm) / 100.

| Tiêu chí | Trọng số | Phương án A | Phương án B | Phương án C |
| --- | ---: | :---: | :---: | :---: |
| Phù hợp kiến trúc hiện tại | 15 | 4 | 5 | 1 |
| Độ đơn giản triển khai | 10 | 4 | 3 | 1 |
| Khả năng bảo trì | 10 | 2 | 4 | 3 |
| Khả năng mở rộng | 5 | 2 | 3 | 5 |
| Độ tin cậy | 20 | 2 | 4 | 4 |
| Security & Privacy | 10 | 3 | 4 | 3 |
| Chi phí vận hành | 5 | 5 | 4 | 1 |
| Khả năng rollback | 10 | 3 | 4 | 2 |
| Mức độ phù hợp với đội ngũ | 5 | 4 | 4 | 2 |
| Thời gian triển khai | 10 | 4 | 3 | 1 |
| **Tổng điểm** | **100** | **3,15** | **3,90** | **2,35** |

Kết quả nhạy với trọng số "Độ tin cậy". Hạ trọng số này xuống 5 và chuyển 15 điểm sang "Độ đơn giản" thì A (3,45) gần bằng B (3,75). Nhóm cần tự quyết điều gì quan trọng hơn.

## 5. Architecture Decision

| Nội dung | Quyết định của nhóm |
| --- | --- |
| Phương án AI đề xuất cao nhất | **Option B** — Offer Engine trong cùng tiến trình, outbox trong DB, vòng quét định kỳ |
| Phương án nhóm lựa chọn | ☐ *Chờ Software Architect quyết định.* Các bước 4–5 dùng tạm Option B làm giả định |
| Lý do lựa chọn | *(nhóm điền)* — Gợi ý: đáp ứng AC-07.2/07.8; không thêm dependency; không làm hủy lịch thất bại vì tính năng mới |
| Trade-off chấp nhận | *(nhóm điền)* — Gợi ý: thêm một tác vụ nền; độ trễ chuyển lượt tới một chu kỳ quét; thêm 3 bảng |
| Rủi ro còn lại | *(nhóm điền)* — Gợi ý: nhiều bản sao; chưa có mục tiêu độ trễ; không giữ slot (Q11); múi giờ (Q22); seed ghi đè (HT-GAP-01) |

## 6. Human Checkpoint

- ☐ Đã rà soát đánh giá của AI và phần phản biện
- ☐ Đã thảo luận trade-off, nguồn lực, thời gian
- ☐ Đã chốt trọng số và điểm của nhóm
- ☐ **Đã quyết định phương án cuối cùng**
- ☐ Đã ghi nhận rủi ro chấp nhận và giả định cần theo dõi
