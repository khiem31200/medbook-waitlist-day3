# Unit Test Package — Danh sách chờ (Bước 4)

> **Căn cứ thiết kế test:** AC trong `specs/001-waiting-list/spec.md` + task test trong `tasks.md` (T012–T014, T027, T033) — **không** viết từ code (Nguyên tắc VIII).
> **Tệp:** `tests/waitlist.test.js` (50 test, mỗi tên test bắt đầu bằng mã AC) · Phong cách: như `tests/api.test.js` — `node:test`, HTTP thật qua `fetch`, PostgreSQL thật.
> **Lệnh:** `DATABASE_URL=postgres://medbook:medbook@localhost:55432/medbook npm test`
> Coverage: `node --test --experimental-test-coverage --test-concurrency=1 tests/*.test.js`

## 1. Kết quả kiểm thử

| Bộ test | Số test | Đạt | Không đạt | Thời gian |
|---|:-:|:-:|:-:|---|
| `tests/api.test.js` (14 test cũ — **không sửa**) | 14 | 14 | 0 | — |
| `tests/waitlist.test.js` (mới) | 50 | 50 | 0 | — |
| **Tổng** | **64** | **64** | **0** | ~17 s |

> Cập nhật sau Bước 5.2: +2 test AC-02.12 (CR-01). Số liệu coverage ở §4 đo trước khi thêm 2 test này.

Lint: `npm run lint` → 0 lỗi. Ổn định: chạy lặp ≥ 3 lần, test đồng thời không chập chờn.

## 2. Test cases & bảng truy vết AC → test

**Loại:** HP = luồng thuận · AL = thay thế/biên · INV = dữ liệu không hợp lệ · EXP = hết hạn · CON = đồng thời · SEC = quyền sở hữu/phân quyền

| AC | Loại | Test (`tests/waitlist.test.js`) | KQ |
|---|---|---|:-:|
| AC-06.1 | HP | `AC-06.1 nhân viên thêm bệnh nhân vào danh sách chờ` | ✅ |
| AC-06.2 | INV | `AC-06.2 thiếu trường, priority sai, id không phải số nguyên ⇒ 400` | ✅ |
| AC-06.3 | INV | `AC-06.3 bác sĩ sai chuyên khoa ⇒ 400; … không tồn tại ⇒ 404` | ✅ |
| AC-06.4 | CON | `AC-06.4 trùng mục chờ (kể cả đồng thời) ⇒ đúng 1 mục, còn lại 409` | ✅ |
| AC-06.5 | SEC | `AC-06.5 bệnh nhân không được thêm vào danh sách chờ` | ✅ |
| AC-01.1 | HP | `AC-01.1 hủy lịch ⇒ đúng một lời mời …` (qua HTTP cancel + kick) | ✅ |
| AC-01.2 | HP | `AC-01.2 mức ưu tiên cao hơn được mời trước` | ✅ |
| AC-01.3 | AL | `AC-01.3 cùng mức ⇒ đăng ký trước được mời` | ✅ |
| AC-01.4 | AL | `AC-01.4 hòa tuyệt đối ⇒ id nhỏ hơn; lặp lại cùng kết quả` (2 vòng) | ✅ |
| AC-01.5 | AL | `AC-01.5 chờ bác sĩ cụ thể khác ⇒ không được mời` | ✅ |
| AC-01.6 | AL | `AC-01.6 chỉ có người chờ chuyên khoa khác ⇒ no_candidate` (danh sách trống với chuyên khoa) | ✅ |
| AC-01.7 | AL | `AC-01.7 lịch hoạt động giao giờ ⇒ bỏ qua` (trùng lịch hẹn) | ✅ |
| AC-01.8 | AL | `AC-01.8 lịch liền kề không tính trùng` (biên khoảng nửa mở) | ✅ |
| AC-01.9 | AL | `AC-01.9 còn < 30 phút hoặc đã qua ⇒ không mời` (slot sắp bắt đầu; đối chứng múi giờ HT-GAP-23) | ✅ |
| AC-01.10 | INV | `AC-01.10 hủy lịch không tồn tại ⇒ 404 như cũ` | ✅ |
| AC-01.11 | AL | `AC-01.11 đã từ chối ⇒ không mời lại slot đó` | ✅ |
| AC-01.12 | EXP | `AC-01.12 đã để hết hạn ⇒ không mời lại slot đó` | ✅ |
| AC-01.13 | AL | `AC-01.13 slot đã được đặt trực tiếp trước khi Engine xử lý` | ✅ |
| AC-01.14 | AL | `AC-01.14 lời mời pending trùng giờ ⇒ không mời slot thứ hai` | ✅ |
| AC-01.15 | HP | `AC-01.15 mở lại slot đã chặn ⇒ sự kiện reopen và lời mời` | ✅ |
| AC-01.16 | AL | `AC-01.16 Engine tắt ⇒ sự kiện được ghi, không lời mời` | ✅ |
| AC-02.1 | HP | `AC-02.1 chấp nhận ⇒ lịch booked, slot booked, accepted, fulfilled` | ✅ |
| AC-02.2 | AL | `AC-02.2 chấp nhận lần hai ⇒ 409` (idempotent) | ✅ |
| AC-02.3 | INV | `AC-02.3 chấp nhận lời mời đã từ chối ⇒ 409` | ✅ |
| AC-02.4 | EXP | `AC-02.4 chấp nhận khi đã quá hạn ⇒ 409` | ✅ |
| AC-02.5 | AL | `AC-02.5 slot đã bị đặt ⇒ withdrawn` | ✅ |
| AC-02.6 | AL | `AC-02.6 trùng giờ ⇒ 409, lời mời vẫn pending` | ✅ |
| AC-02.7 | CON | `AC-02.7 chấp nhận và đặt trực tiếp đồng thời ⇒ đúng một thành công` (5 vòng) | ✅ |
| AC-02.8 | SEC | `AC-02.8 bệnh nhân khác chấp nhận ⇒ 403` | ✅ |
| AC-02.9 | INV | `AC-02.9 mã sai / không tồn tại / type lạ` | ✅ |
| AC-02.10 | AL | `AC-02.10 lỗi giữa giao dịch ⇒ 409, rollback toàn bộ` | ✅ |
| AC-02.11 | AL | `AC-02.11 đã chấp nhận ⇒ không được mời slot khác` | ✅ |
| AC-07.1 | HP | `AC-07.1 từ chối ⇒ người kế tiếp nhận lời mời mới hạn X phút` | ✅ |
| AC-07.2 | EXP | `AC-07.2 quá hạn ⇒ sweeper expired và mời người kế tiếp` | ✅ |
| AC-07.3 | AL | `AC-07.3 người kế tiếp trùng giờ ⇒ người sau nữa được mời` | ✅ |
| AC-07.4 | AL | `AC-07.4 ứng viên cuối từ chối ⇒ slot available` (tất cả đều từ chối) | ✅ |
| AC-07.5 | AL | `AC-07.5 slot đã bị chặn/đặt ⇒ không mời người kế tiếp` | ✅ |
| AC-07.6 | CON | `AC-07.6 chấp nhận đồng thời với sweeper lúc tới hạn` (5 vòng) | ✅ |
| AC-07.7 | CON | `AC-07.7 xử lý hết hạn chạy song song ⇒ chỉ một lời mời` | ✅ |
| AC-07.8 | EXP | `AC-07.8 sau khởi động lại, lần quét đầu vẫn xử lý` | ✅ |
| AC-07.9 | AL | `AC-07.9 đã từ chối S vẫn được xét slot khác` | ✅ |
| AC-07.10 | SEC | `AC-07.10 bệnh nhân khác từ chối ⇒ 403` | ✅ |
| AC-07.11 | INV | `AC-07.11 từ chối lời mời đã xử lý ⇒ 409` | ✅ |
| AC-02.12 | AL + CON | `AC-02.12 (CR-01) … lời mời pending khác … bị rút` · `AC-02.12 (CR-01) … chấp nhận đồng thời …` (5 vòng) — *thêm sau review* | ✅ |
| AC-08.1 | HP | `AC-08.1 nhân viên xem danh sách chờ theo thứ tự xét chọn` | ✅ |
| AC-08.2 | HP | `AC-08.2 nhân viên xem lời mời` | ✅ |
| AC-08.3 | HP | `AC-08.3 nhân viên xem kết quả xử lý slot trống` | ✅ |
| AC-08.4 | SEC | `AC-08.4 bệnh nhân không truy cập API nhân viên` | ✅ |
| AC-08.5 | SEC | `AC-08.5 bệnh nhân chỉ thấy lời mời của mình, không thấy ưu tiên` | ✅ |

**AC trong phạm vi chưa có test: 0 / 49.** Test đồng thời (Nguyên tắc VIII): AC-06.4, 02.7, 02.12, 07.6, 07.7 — **kết quả mong đợi: đúng 1 thành công**, không có 500.

## 3. Test data

| Dữ liệu | Nguồn |
|---|---|
| 5 bệnh nhân, 3 staff, 6 bác sĩ, 5 chuyên khoa | `src/db/seed.js` (reset trước mỗi test) |
| Slot tương lai `2099-01-20` (tránh phụ thuộc ngày chạy) | tạo qua `POST /api/slots` |
| Slot theo giờ địa phương ±10/120 phút | tính bằng `now() at time zone 'Asia/Ho_Chi_Minh'` |
| Hết hạn | fixture SQL `expires_at = now() - 1s` (không chờ 15 phút thật) |
| Hòa tuyệt đối | fixture SQL hai mục chờ cùng `created_at` |
| Dữ liệu lệch (AC-02.10) | fixture SQL: lịch hoạt động trên slot `available` |

## 4. Coverage

| Tệp mới / sửa | Line % | Branch % | Ghi chú |
|---|--:|--:|---|
| `src/services/offerService.js` | 97,56 | 95,59 | Chưa phủ: nhánh `catch` của `kick()`, nhánh Engine tắt trong `runCycle()` |
| `src/services/waitlistService.js` | 94,44 | 91,43 | |
| `src/services/slotService.js` | 93,06 | 81,25 | |
| `src/repositories/offerRepository.js` | 100 | 76,19 | |
| `src/repositories/waitlistRepository.js` | 100 | 90,00 | |
| `src/repositories/slotReleaseRepository.js` | 98,46 | 75,00 | |
| `src/routes/offers.routes.js` | 95,56 | 80,00 | |
| `src/routes/waitlist.routes.js` | 91,94 | 92,31 | |
| `src/jobs/offerSweeper.js` | **57,50** | 50,00 | `start()/stop()` (timer) không chạy trong test — chỉ `runOnce()` được phủ; đã kiểm bằng E2E thật (coding-log Batch 3) |
| **Toàn repo** | **87,87** | **83,83** | |

## 5. AI viết đúng / phải sửa

| Test | Tình trạng | Lý do |
|---|---|---|
| 46/48 test | Đúng ngay lần đầu | Viết từ Given-When-Then của spec |
| AC-01.9 | **Phải bổ sung** | Bản đầu chỉ kiểm "còn 10 phút ⇒ không mời" — vẫn xanh nếu code so sánh nhầm theo UTC. Thêm slot đối chứng "còn 2 giờ ⇒ phải mời" để bắt lỗi múi giờ |
| AC-07.5(b) | **Phải sửa** | Có lệnh SQL thừa không thuộc Given — đã xóa |
| (hạ tầng) | **Phải sửa** | Test chạy song song giữa 2 tệp gây deadlock ⇒ `--test-concurrency=1` (không nới assertion) |

## 6. Accept results (👤)

- [ ] Bảng AC → test đầy đủ, không AC trong phạm vi bị bỏ trống
- [ ] Coverage chấp nhận được (ghi chú `offerSweeper.start()` được kiểm bằng E2E)
- Người chấp nhận / ngày: ______________________
