# MedBook Constitution

> **Version:** 1.0.0 · **Ratified:** 2026-12-02 · **Last Amended:** 2026-12-02
> **Nguồn:** `context/boi-canh-chung/10-nguyen-tac-va-rang-buoc.md` (CTX-NT v0.1). Tài liệu này có hiệu lực cao hơn mọi tài liệu khác khi mâu thuẫn về ràng buộc bất biến.

## Core Principles

### I. Không phá hợp đồng đang chạy
16 endpoint hiện có PHẢI giữ nguyên request, response và mã lỗi; chỉ được **thêm** endpoint mới. 14 test trong `tests/api.test.js` PHẢI luôn xanh — phần việc làm đỏ 14 test này coi như chưa xong.

### II. Không thêm dependency runtime
Chỉ `express` và `pg`. Thêm thư viện runtime là thay đổi kiến trúc, phải có ADR, không tự quyết trong một task.

### III. Kiến trúc phân lớp, không nhảy tầng
Route ↔ HTTP, gọi service; không SQL, không luật nghiệp vụ. Service chứa luật nghiệp vụ + giao dịch; không đụng `req`/`res`; **không gọi service khác**. Repository chỉ chứa SQL tham số hóa; không quyết định mã HTTP.

### IV. SQL thuần, tham số hóa, không ORM
Mọi câu lệnh dùng `$1, $2…`. Nối chuỗi giá trị người dùng vào SQL bị từ chối khi review. Không ORM/query builder.

### V. Đổi trạng thái đồng thời phải an toàn
Đổi `slots.status` PHẢI trong giao dịch có khóa dòng (`for update`). Các chuyển trạng thái khác dùng `update … where <trạng thái nguồn> returning`. Ràng buộc sống còn PHẢI có unique index ở DB làm lớp phòng thủ cuối.

### VI. Mọi quy tắc nghiệp vụ có mã và nguồn quyết định
Mỗi quy tắc có mã ổn định, nguồn quyết định, một thành phần chịu trách nhiệm. Thiếu thông tin ⇒ gắn `[CẦN XÁC NHẬN]`, không tự bịa.

### VII. Tài liệu trước, code sau
Phát hiện yêu cầu/thiết kế sai khi code ⇒ dừng, sửa `spec.md`/`plan.md`/`tasks.md` trước, rồi mới sửa code.

### VIII. Kiểm thử từ tiêu chí chấp nhận, không từ code
Mỗi AC có ≥ 1 test trỏ đúng mã AC. Luồng chạm unique index ở DB PHẢI có test đồng thời.

## Ràng buộc kỹ thuật bổ sung

- Ngăn xếp cố định: Node.js 20+, Express 4, PostgreSQL 16, frontend HTML/CSS/JS thuần (ES module, không build).
- Xác thực demo (`X-Demo-User-Id`) giữ nguyên; **kiểm tra quyền sở hữu dữ liệu ở tầng service**, có test.
- Thông báo lỗi tiếng Việt, ngắn, không lộ SQL/tên bảng/stack.
- Migrate & seed chạy lại nhiều lần không lỗi, không ghi đè dữ liệu người dùng đã tạo.

## Governance

Sửa constitution cần nâng phiên bản (SemVer) và ghi lý do. Mọi review PHẢI đối chiếu tám nguyên tắc; vi phạm phải được giải thích và có phương án đơn giản hơn đã bị loại vì sao.
