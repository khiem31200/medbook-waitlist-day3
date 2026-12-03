# Development Handoff → QA — Danh sách chờ

> **Đọc file này trước tiên.** Mục tiêu: QA bắt đầu kiểm thử tích hợp mà không phải hỏi lại lập trình viên.
> **Repo:** `medbook-waitlist-day3` · nhánh `feature/waitlist` · spec: `specs/001-waiting-list/` · constitution v1.0.0.

## 1. Phạm vi

| Đã làm | Chưa làm (ngoài phạm vi, theo spec §Out of Scope) |
|---|---|
| US1 (P1, MVP): nhân viên thêm danh sách chờ → slot trống tự mời người phù hợp nhất → bệnh nhân chấp nhận | US-04/05 bệnh nhân tự xem/rời danh sách chờ |
| US2 (P2): từ chối / hết hạn ⇒ tự chuyển lượt (sweeper) | US-10 sửa mức ưu tiên · US-11 dời lịch |
| US3 (P3): nhân viên theo dõi danh sách chờ, lời mời, kết quả xử lý slot trống | US-12 báo bác sĩ · US-13 admin |
| UI tối thiểu cho cả hai vai trò | SMS / email / push; trạng thái đã đọc |
| 50 AC · 44 task · 66 test xanh | Dọn dữ liệu lịch sử |

## 2. Cách chạy

```bash
docker compose up db -d
export DATABASE_URL="postgres://medbook:medbook@localhost:55432/medbook"
npm ci && npm run db:migrate && npm run db:seed
npm test && npm run lint          # kỳ vọng: 66 pass, 0 lint error
npm run test:qa                    # QA tích hợp trên server thật: 8 pass
npm start                          # http://localhost:4300 — mật khẩu demo: demo123
```

**Biến môi trường mới** (mặc định trong ngoặc):

| Biến | Ý nghĩa | Gợi ý khi QA |
|---|---|---|
| `OFFER_TTL_MINUTES` (15) | Hạn phản hồi lời mời | Đặt `1` để thử hết hạn nhanh |
| `OFFER_SWEEP_INTERVAL_SECONDS` (15) | Chu kỳ sweeper | Đặt `3`–`5` khi thử hết hạn |
| `OFFER_MIN_LEAD_MINUTES` (30) | Không mời nếu slot còn < X phút | |
| `APP_TIMEZONE` (`Asia/Ho_Chi_Minh`) | Múi giờ hiểu `date + start_time` của slot | |
| `OFFER_ENGINE_ENABLED` (`true`) | `false` = tắt tính năng (rollback) | Kiểm hệ thống cũ chạy như trước |

**Tài khoản demo:** staff `mai.staff@medbook.local`; bệnh nhân `an@`, `linh@`, `huy@`, `nhi@`, `nam@` (`@medbook.local`).

### Dựng nhanh tình huống "slot được giải phóng → lời mời xuất hiện"
1. `mai.staff@` → **Lịch làm việc**: thêm slot Tim mạch (BS. Phạm Mạnh Hùng) **ngày mai** (slot hôm nay dễ bị chặn bởi luật 30 phút).
2. `mai.staff@` → **Danh sách chờ**: thêm *Nguyễn Minh An*, Tim mạch, *Khẩn cấp*.
3. `linh@` → đặt slot đó → **Hủy**.
4. `an@` → mục **Lời mời khám**: thẻ có đếm ngược → **Chấp nhận** → lịch xuất hiện ở **Lịch của tôi**.
5. `mai.staff@` → bảng **Lời mời đã gửi** (`Đã chấp nhận`) và **Khung giờ được giải phóng** (`Hủy lịch → Đã gửi lời mời`).

Cách khác (không cần đặt lịch): nhân viên bấm **Chặn giờ** rồi **Mở lại** một slot ⇒ sự kiện `reopen`.
Thử chuyển lượt: thêm 2 người chờ → người 1 **Từ chối** ⇒ người 2 có lời mời ngay. Thử hết hạn: `OFFER_TTL_MINUTES=1 OFFER_SWEEP_INTERVAL_SECONDS=5 npm start`, chờ ~1 phút.

## 3. Các tệp đã thay đổi

| Loại | Tệp |
|---|---|
| Mới — backend | `src/config.js`, `src/jobs/offerSweeper.js`, `src/services/{offerService,waitlistService}.js`, `src/repositories/{offer,waitlist,slotRelease,patient}Repository.js`, `src/routes/{offers,waitlist}.routes.js` |
| Sửa — backend | `src/db/{migrate,seed}.js`, `src/services/{appointmentService,slotService}.js`, `src/repositories/{slot,appointment,doctor}Repository.js`, `src/routes/{appointments,doctors}.routes.js`, `src/utils/validate.js`, `server.js` |
| UI | Mới `public/js/views/{offers,waitlist}.js`; sửa `public/index.html`, `public/js/main.js`, `public/styles.css` |
| Test | Mới `tests/waitlist.test.js` (52 test), `tests/qa/waitlist.qa.test.js` (8 kịch bản QA); `tests/api.test.js` **không đổi** |
| Cấu hình | `package.json` (script test `--test-concurrency=1`), `.env.example`, `docker-compose.yml`, `.eslintrc.json` (khôi phục — bản clone bị thiếu) |
| DB | 3 bảng `waitlist_entries`, `slot_offers`, `slot_release_events`; unique index `one_waiting_entry_per_need`, `one_pending_offer_per_slot`, `one_offer_per_slot_entry` |

API chi tiết: [`api-specification.md`](api-specification.md).

## 4. Quyết định quan trọng

| # | Quyết định | Nguồn |
|---|---|---|
| D1 | Kiến trúc Option B: Offer Engine trong tiến trình + outbox `slot_release_events` + sweeper | `research.md` R1 |
| D2 | **Không giữ chỗ** khi đang mời: slot vẫn đặt trực tiếp được; lời mời bị rút nếu slot mất | BR-11 (Q11) |
| D3 | Thứ tự chọn: ưu tiên ↓ → đăng ký sớm ↑ → id ↑; lọc chuyên khoa/bác sĩ; bỏ người trùng giờ (nửa mở; liền kề không trùng) | BR-02/03/07 |
| D4 | Từ chối **hoặc** hết hạn ⇒ không bao giờ được mời lại **đúng slot đó** | BR-05 (DA-08) |
| D5 | Chấp nhận ⇒ lịch `booked` (nhân viên vẫn phải xác nhận), mục chờ `fulfilled`, các lời mời khác của mục chờ bị rút | BR-12, AC-02.12 |
| D6 | Giờ khám hiểu theo `APP_TIMEZONE`, mọi so sánh dùng `now()` của PostgreSQL | Q22, HT-GAP-23 |
| D7 | Đặt lịch trực tiếp **không** áp luật trùng giờ (giữ hợp đồng cũ) | Q29, Nguyên tắc I |

## 5. Kết quả kiểm thử

- `npm test`: **66/66** (14 cũ + 52 mới), ổn định qua ≥ 3 lần chạy liên tiếp. `npm run test:qa`: **8/8**. `npm run lint`: 0 lỗi.
- Coverage: toàn repo 87,87% dòng; `offerService.js` 97,56%. Chi tiết + bảng AC → test: [`unit-test-report.md`](unit-test-report.md).
- E2E thủ công trên server thật + UI Chrome: xem `coding-log.md` Batch 3, ảnh `assets/ui-*.jpg`.

## 6. Known issues & TECH DEBT

| ID | Mô tả | Mức | Ảnh hưởng QA |
|---|---|---|---|
| CR-03 | ~~HT-GAP-01: seed ghi đè lịch mẫu làm server không khởi động lại được~~ — **Đã sửa 03/12/2026** (DEF-01, T044: seed không ghi đè dữ liệu người dùng — FR-019) | — | Hồi quy: QA-04, AC-07.12 |
| CR-04 | `GET /api/patients` trả mọi bệnh nhân cho staff (riêng tư — Q24) | Medium | |
| CR-05 | 403 vs 404 cho lời mời người khác/không tồn tại ⇒ có thể dò id | Low | |
| CR-06 | `type` sai được báo 400 trước khi kiểm tra sở hữu | Low | Thứ tự mã lỗi |
| CR-07 | `PUT /slots/:id` vẫn để `id` trong body ghi đè path (HT-GAP-07, cố ý giữ) | Low | |
| CR-08 | Danh sách staff giới hạn 200 dòng, không phân trang | Low | |
| CR-09 | `offerSweeper.start()` chỉ được kiểm bằng E2E thủ công | Low | |
| — | `createdAt` của lịch hẹn (API cũ) vẫn hiển thị giờ UTC | Low (có sẵn) | |
| — | Lời mời của slot vừa bị chặn còn hiển thị ≤ 1 chu kỳ quét trước khi `withdrawn` | Info | Chấp nhận trả 409 đúng |

## 7. Khu vực rủi ro — cần QA kiểm kỹ

1. **Đồng thời**: hai người cùng lấy một slot (chấp nhận vs đặt trực tiếp); chấp nhận đúng lúc hết hạn; cùng bệnh nhân chấp nhận 2 lời mời cùng lúc; nhiều tab nhân viên mở lại slot liên tiếp.
2. **Thời gian / múi giờ**: slot hôm nay sát giờ (< 30 phút), slot vừa qua, chạy quanh 00:00–07:00 giờ VN (UTC khác ngày), máy client lệch giờ (đếm ngược dùng giờ máy chủ).
3. **Hết hạn**: biên `expires_at = now()`; khởi động lại server khi đang có lời mời quá hạn.
4. **Quyền**: bệnh nhân gọi API staff; bệnh nhân A phản hồi lời mời của B; id lạ (`1abc`, `-1`, `99999999999`).
5. **Hồi quy luồng cũ**: hủy lịch, mở lại / chặn giờ, đặt lịch — response và thông báo lỗi phải y như trước.
6. **Khởi động lại** — DEF-01 (CR-03) đã sửa; QA-04 dùng làm test hồi quy.

## 8. AI đã làm đúng / sai

| Đúng | Sai → đã sửa |
|---|---|
| Sinh đúng mẫu giao dịch/khóa theo `bookAppointment` | Trả `date` kiểu JS `Date` từ `pg` (nguy cơ lệch ngày) — R1 |
| 46/48 test đúng ngay lần đầu, viết từ AC | Test AC-01.9 thiếu đối chứng múi giờ — R2 |
| Không thêm dependency, không đổi 14 test cũ | Rollback mất trạng thái `withdrawn` trong `accept` — R4 |
| Phát hiện CR-01 khi review | **Lỗi nghiệp vụ CR-01** (một mục chờ → hai lịch) do chính AI sinh; bản sửa đầu lại gây **deadlock** — chỉ test đồng thời mới bắt được |

## 9. Development Quality Gate (WB-3 Bước 5)

Bằng chứng chạy lại ngày 02/12/2026: `npm test` → 64/64 pass *(cập nhật 03/12/2026 sau khi sửa DEF-01: 66/66 · QA 8/8)* · `npm run lint` → 0 lỗi · coverage 87,98% dòng.

| # | Tiêu chí (WB-3) | Đánh giá | Bằng chứng |
|---|---|:-:|---|
| 1 | Coding task được thực hiện đúng phạm vi | **Đạt** | Phạm vi PO chốt US1 + US2 + US3 (`task-plan.md` §8); `tasks.md` 44/44 `[X]`; không làm phần ngoài phạm vi (đổi lịch, SMS, admin) — `spec.md` §Out of Scope |
| 2 | Business Rules và Acceptance Criteria liên quan đã được hiện thực | **Đạt** | 12 BR có vị trí hiện thực (`development-context.md` §4, `coding-log.md` §Tổng hợp); 50/50 AC có test xanh (`unit-test-report.md` §2, §2b) |
| 3 | Unit Tests đã được thực thi và đạt yêu cầu | **Đạt** | 66/66 pass (unit) + 8/8 (QA trên server thật), ổn định qua nhiều lần chạy; 5 test đồng thời; QA chấp nhận (`unit-test-report.md` §6) |
| 4 | Code Review đã hoàn thành | **Đạt** | 10 phát hiện, có Decision cho từng mục (`review-report.md` §2, §9) |
| 5 | Không còn Critical Issue chưa được xử lý | **Đạt** | Không có phát hiện Critical; Major CR-01 đã sửa + test hồi quy AC-02.12; Major CR-03 đã sửa sau QA (DEF-01); CR-04 được PO chấp nhận là rủi ro có chủ đích |
| 6 | Các hạn chế, giả định và rủi ro còn lại đã được ghi nhận | **Đạt** | §6 Known issues (CR-03…CR-10), §7 Khu vực rủi ro; giả định G1–G6 (`development-context.md` §8) |

**Tóm tắt đã hoàn thành:** Offer Engine + outbox + sweeper; 8 API mới; UI cho bệnh nhân và nhân viên; 52 test mới + 8 kịch bản QA; 14 test cũ không đổi; 0 dependency mới.
**Rủi ro còn tồn tại:** ~~CR-03~~ (đã sửa 03/12 — DEF-01), CR-04 (riêng tư danh sách bệnh nhân), CR-09 (sweeper chỉ được kiểm bằng E2E).

**Kết luận của AI:** **PASS – Ready for QA** — cả 6 tiêu chí đạt kèm bằng chứng; rủi ro còn lại đã được ghi nhận và có người chấp nhận.

**Quyết định cuối cùng của Human:**

| Người phê duyệt | Nội dung |
|---|---|
| **Trần Minh Vương** (QA — kiểm soát đầu ra) | **PASS – Ready for QA** (02/12/2026). Đồng ý với kết luận của AI; yêu cầu Hoạt động 2 kiểm kỹ khởi động lại server (CR-03) và sweeper chạy thật (CR-09) |
| **Nguyễn Hòa Khiêm** (PO) | Chấp nhận rủi ro nghiệp vụ CR-03, CR-04 làm nợ kỹ thuật; xác nhận phạm vi bàn giao *(cập nhật 03/12/2026: CR-03 được QA tái hiện thành DEF-01 và PO quyết định sửa ngay — đã sửa, xác minh)* |
| **Vũ Thành Huy** (DEV) | Xác nhận code và bản sửa CR-01, CR-02; chấp nhận CR-06…CR-09 làm nợ kỹ thuật; từ chối CR-05 |

Chi tiết 7 tiêu chí theo HUONG-DAN: [`quality-gate.md`](quality-gate.md).

## 10. Development Package

| Tệp | Nội dung |
|---|---|
| [`task-plan.md`](task-plan.md) | Coding Plan, Selected Task, Team decision |
| [`development-context.md`](development-context.md) | Development Context (AI-ready) |
| [`coding-log.md`](coding-log.md) | Nhật ký 3 đợt + Fixes from review |
| [`unit-test-report.md`](unit-test-report.md) | Bảng AC → test, coverage |
| [`review-report.md`](review-report.md) | AI Review Summary (CR-01…CR-10) |
| [`api-specification.md`](api-specification.md) | API mới + API cũ đổi hành vi |
| [`quality-gate.md`](quality-gate.md) | Quyết định Quality Gate |
| Phụ: `00-setup.md`, `01-analyze-report.md`, `02-checklist-review.md`, `06-converge-report.md`, `presentation.html` | Nhật ký từng bước, slide trình bày |
