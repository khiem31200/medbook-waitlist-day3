# Coding Log — Danh sách chờ

> Vòng lặp AI ↔ Lập trình viên theo slide "Code generation": **AI sinh gì → review phát hiện gì → yêu cầu đổi gì & vì sao → xác nhận**. Chỉ ghi những gì thực sự đã xảy ra.
> Ngữ cảnh: `dev-context.md` · Lệnh test: `DATABASE_URL=postgres://medbook:medbook@localhost:55432/medbook npm test`

---

## Batch 1 — Nền tảng dữ liệu & lựa chọn ứng viên

**Task hoàn thành:** T001–T012, T015, T016, T022, T024; T013 một phần (AC-01.2–01.9, 01.11–01.14).

### AI đã sinh
| Tệp | Thay đổi |
|---|---|
| `src/config.js` *(mới)* | `getConfig()` đọc env mỗi lần gọi (để test bật/tắt Engine — AC-01.16) |
| `src/db/migrate.js` | 3 bảng `waitlist_entries`, `slot_offers`, `slot_release_events`; 3 unique index partial; 5 chỉ mục (gồm HT-GAP-15) |
| `src/db/seed.js` | `resetData` truncate thêm 3 bảng mới |
| `src/repositories/{slotRelease,waitlist,offer,patient}Repository.js` *(mới)* | Outbox `for update skip locked`; `findBestCandidate` (ORDER BY ưu tiên ↓, `created_at` ↑, `id` ↑; loại trùng giờ nửa mở; loại đã mời slot này; loại lời mời pending trùng giờ); chuyển trạng thái lời mời `where status='pending' returning` |
| `src/repositories/{slot,appointment,doctor}Repository.js` | `findContextForUpdate` (khóa slot + `leadTimeOk` tính `at time zone`), `updateSlotTx`, `hasActiveOverlap`, `countActiveBySlotTx`, `findById`, `specializationExists` |
| `src/services/waitlistService.js` *(mới)* | Validate chặt, bác sĩ thuộc chuyên khoa, map `23505` ⇒ 409 tiếng Việt |
| `src/services/offerService.js` *(mới)* | `processReleases()` (mỗi sự kiện một giao dịch: khóa sự kiện → khóa slot → kiểm tra → ứng viên → lời mời → outcome), `kick()`, `idle()` |
| `src/routes/waitlist.routes.js` *(mới)*, `server.js` | `POST/GET /api/waitlist`, `GET /api/patients` — không ghép `...req.body` |
| `src/utils/validate.js` | `toStrictId` (regex `^\d+$`) |
| `.env.example`, `docker-compose.yml` | 5 biến `OFFER_*`, `APP_TIMEZONE` |
| `package.json` | script test thêm `--test-concurrency=1` (T011) |
| `tests/waitlist.test.js` *(mới)* | 17 test: AC-06.1–06.5, AC-01.2–01.9, 01.11–01.14 |

### Lập trình viên phát hiện khi review
| # | Phát hiện | Loại | Yêu cầu đổi & lý do |
|---|---|---|---|
| R1 | `findContextForUpdate` ban đầu trả `s.date` kiểu `date` ⇒ `pg` chuyển thành JS `Date` theo múi giờ máy; truyền ngược làm tham số `$4` cho truy vấn ứng viên có thể lệch ngày | Logic / thời gian (HT-GAP-23) | Trả `to_char(s.date,'YYYY-MM-DD')`, `to_char(start_time,'HH24:MI:SS')` — so sánh hoàn toàn trong SQL |
| R2 | Kiểm tra AC-01.9 nếu chỉ dùng slot "còn 10 phút" thì code so sánh theo UTC vẫn xanh (vì UTC còn bị lệch nhiều hơn) | Thiết kế test | Thêm slot đối chứng "còn 2 giờ theo giờ địa phương ⇒ phải được mời": code dùng UTC sẽ coi slot này đã qua ⇒ test bắt được lỗi múi giờ |
| R3 | Lỗi DB `23505` nếu rơi xuống `server.js:41` sẽ lộ tên index | Bảo mật (ràng buộc bổ sung của constitution) | `waitlistService.addEntry` bắt `23505` ⇒ 409 tiếng Việt |

### Lỗi gặp phải & nguyên nhân gốc (Bước 3.2)
- **Triệu chứng:** lần chạy đầu `npm test` (script gốc `node --test tests/*.test.js`): `tests 31 · pass 17 · fail 14` — **toàn bộ 14 test cũ** đỏ với `error: deadlock detected` trong hook `before`.
- **Nguyên nhân gốc:** `node --test` chạy mỗi tệp test trong **một tiến trình riêng, song song**. Cả `api.test.js` và `waitlist.test.js` đều gọi `migrateAndSeed({ reset: true })` (DDL + `truncate … restart identity cascade` 9 bảng + upsert seed) trên **cùng một DB**. Hai tiến trình xin khóa các bảng theo thứ tự khác nhau ⇒ PostgreSQL phát hiện deadlock và hủy một bên. Đây là lỗi cách thiết lập kiểm thử, không phải lỗi nghiệp vụ.
- **Cách sửa:** chạy các tệp test tuần tự `--test-concurrency=1` (T011). **Không** xóa test, **không** nới assertion, **không** đổi 14 test cũ. Các test đồng thời *bên trong* một tệp (AC-06.4, …) vẫn chạy song song như thiết kế.

### Kết quả
```text
npm run db:migrate (2 lần)  → OK (idempotent)
npm test   → tests 31 · pass 31 · fail 0   (14 cũ + 17 mới)
npm run lint → 0 lỗi
```

### Developer decisions (👤)
- [ ] Chấp nhận đổi script test sang `--test-concurrency=1`
- [ ] Chấp nhận `GET /api/patients` trả mọi bệnh nhân cho staff (G3)
- Ghi chú: ______________________________________________

**Commit:** `feat(waitlist): batch 1`

---

## Batch 2 — Kích hoạt sau commit, chấp nhận/từ chối, xung đột, tranh chấp

**Task hoàn thành:** T013 (phần còn lại: AC-01.1, 01.10, 01.15, 01.16), T014, T017–T021, T023, T028, T031; T027 một phần (AC-07.1, 07.3, 07.4, 07.9–07.11).

### AI đã sinh
| Tệp | Thay đổi |
|---|---|
| `src/services/appointmentService.js` | `cancelAppointment`: thêm 1 lệnh `slotReleaseRepository.create(client, slot_id, 'cancel')` **trong** giao dịch, trước `commit`; kết quả trả về không đổi |
| `src/services/slotService.js` | `updateSlot` chuyển vào giao dịch: khóa slot (`findForUpdate`) → kiểm tra lịch hoạt động bằng `client` → `updateSlotTx` → `booked → available` ghi sự kiện `reopen`. Giữ nguyên 3 thông báo lỗi cũ (vá HT-GAP-10) |
| `src/routes/appointments.routes.js`, `doctors.routes.js` | `offerService.kick()` **sau** `res.json` — không đổi response; `PUT /slots/:id` vẫn giữ `...req.body` (HT-GAP-07, Nguyên tắc I) |
| `src/services/offerService.js` | `accept` (khóa slot → lời mời; nhánh lỗi nghiệp vụ trả về giá trị để commit việc `withdrawn`; `23505` ⇒ 409), `decline` (+ sự kiện `declined`), `listMyOffers` (ẩn ưu tiên) |
| `src/routes/offers.routes.js` *(mới)*, `server.js` | `GET /api/my-offers`, `POST /api/offers/:id/accept`, `POST /api/offers/:id/decline` (+ kick) |
| `tests/waitlist.test.js` | +22 test: AC-01.1, 01.10, 01.15, 01.16, AC-02.1–02.11, AC-08.5, AC-07.1, 07.3, 07.4, 07.9–07.11 |

### Lập trình viên phát hiện khi review
| # | Phát hiện | Loại | Yêu cầu đổi & lý do |
|---|---|---|---|
| R4 | Nếu `accept` `throw` lỗi 409 ngay trong giao dịch khi slot không còn trống thì `withTransaction` sẽ **rollback** luôn việc đánh dấu `withdrawn` ⇒ AC-02.5 không đạt | Logic nghiệp vụ | Nhánh lỗi nghiệp vụ trả về `{ status, message }`, commit, rồi mới throw ngoài giao dịch |
| R5 | `slotService.updateSlot` cũ (2 lệnh rời) không thể ghi sự kiện `reopen` nguyên tử | Thiết kế / đồng thời | Chuyển vào giao dịch có khóa dòng — đúng Nguyên tắc V; xác nhận 4 test cũ về slot vẫn xanh (Nguyên tắc I) |
| R6 | `decline`/`cancel`/`PUT slot` kick Engine chạy nền; nếu test không chờ thì giao dịch của kick có thể chạy chồng với bước kiểm tra kế tiếp | Thiết kế test | Mọi test gọi các luồng này đều `await offerService.idle()` trước khi khẳng định; `beforeEach` cũng chờ `idle()` trước khi reset |
| R7 | AC-02.7 chỉ chạy 1 vòng có thể "xanh may mắn" | Thiết kế test đồng thời | Lặp 5 vòng, mỗi vòng reset dữ liệu; khẳng định không có 500 và đúng 1 thành công |

### Lỗi gặp phải
- Không có test đỏ ở đợt này. Chạy 3 lần liên tiếp để kiểm tra test đồng thời không chập chờn: 3/3 lần `pass 53 · fail 0`.

### Kết quả
```text
npm test   → tests 53 · pass 53 · fail 0   (14 cũ + 39 mới)
npm run lint → 0 lỗi
```

### Developer decisions (👤)
- [ ] Chấp nhận `PUT /slots/:id` luôn kick Engine (kể cả khi không mở lại) — chi phí 1 truy vấn rỗng
- [ ] Chấp nhận lời mời giữ `pending` khi bệnh nhân bị trùng giờ (AC-02.6)
- Ghi chú: ______________________________________________

**Commit:** `feat(waitlist): batch 2`

---

## Batch 3 — Hết hạn (sweeper), API theo dõi, UI

**Task hoàn thành:** T025–T027 (phần còn lại: AC-07.2, 07.5–07.8), T029, T030, T032–T038. `tasks.md`: 38/38 `[X]`.

### AI đã sinh
| Tệp | Thay đổi |
|---|---|
| `src/services/offerService.js` | `expireDue`, `withdrawStale`, `runCycle` (hết hạn → rút → mời tiếp); tôn trọng `OFFER_ENGINE_ENABLED` |
| `src/jobs/offerSweeper.js` *(mới)* | `setInterval` theo `OFFER_SWEEP_INTERVAL_SECONDS`, cờ `running` chống chạy chồng, `unref()`, chạy ngay 1 lần khi khởi động (AC-07.8), lỗi chỉ log |
| `server.js` | `offerSweeper.start()` trong `start()` — test không gọi `start()` nên không có timer nền |
| `src/services/waitlistService.js`, `src/routes/waitlist.routes.js` | `GET /api/offers`, `GET /api/slot-releases` (validate filter ⇒ 400) |
| `public/js/views/offers.js` *(mới)* | Thẻ lời mời: đếm ngược theo giờ **máy chủ** (`serverNow` bù lệch đồng hồ), chọn hình thức, Chấp nhận/Từ chối, khóa nút khi hết giờ |
| `public/js/views/waitlist.js` *(mới)* | Form thêm (bác sĩ lọc theo chuyên khoa, "Bất kỳ"), bảng danh sách chờ, bảng lời mời, bảng slot được giải phóng (tô đỏ "Không còn ứng viên") |
| `public/index.html`, `public/js/main.js`, `public/styles.css` | 2 panel + 2 chỉ số mới, mục điều hướng "Lời mời"/"Danh sách chờ" |
| `MEDBOOK.md` | Bảng API mới + biến môi trường |
| `tests/waitlist.test.js` | +9 test: AC-07.2, 07.5, 07.6 (5 vòng đồng thời), 07.7 (3 tiến trình xử lý song song), 07.8, AC-08.1–08.4 |

### Lập trình viên phát hiện khi review
| # | Phát hiện | Loại | Yêu cầu đổi & lý do |
|---|---|---|---|
| R8 | Test AC-07.5(b) có một lệnh SQL thừa (đặt lại `pending` cho lời mời vốn đã `pending`) | Phong cách test | Xóa — test phải mô tả đúng Given của AC, không thêm bước vô nghĩa |
| R9 | Kiểm tra UI thật (Chrome, `localhost:4300`): cột "Đăng ký lúc" hiển thị giờ **UTC** (12:28) trong khi "Gửi lúc" hiển thị giờ địa phương (19:28) — do `to_char(timestamptz)` chạy trong phiên DB múi giờ UTC (giống `appointments.createdAt` cũ, HT-GAP-23) | Thời gian / UX | Ghi vào `review-report.md` để quyết định (không tự sửa — đụng quy ước hiển thị cũ) |
| R10 | Đếm ngược ban đầu dùng đồng hồ máy người dùng ⇒ lệch nếu máy sai giờ | Logic | Dùng `serverNow` để bù lệch (`clockSkewMs`) |

### Kiểm tra end-to-end (server thật, `OFFER_SWEEP_INTERVAL_SECONDS=3`)
```text
staff tạo slot ngày mai → staff thêm An (urgent, Tim mạch)
Linh đặt rồi hủy       → sự kiện cancel → offered (kick ngay sau response)
An GET /my-offers      → 1 lời mời pending, hạn 15 phút
An accept (online)     → lịch booked, type online
Ép lời mời của Huy hết hạn → sau 1 chu kỳ: Huy expired, Nhi pending   ✅ sweeper chuyển lượt
UI: ảnh assets/ui-patient-offer.jpg, assets/ui-staff-waitlist.jpg
```

### Kết quả
```text
npm test   → tests 62 · pass 62 · fail 0   (14 cũ + 48 mới)
npm run lint → 0 lỗi
```

### Developer decisions (👤)
- [ ] Chấp nhận UI tối thiểu (chưa responsive kỹ trên mobile)
- [ ] Quyết định R9 (múi giờ hiển thị) — xem `review-report.md`
- Ghi chú: ______________________________________________

**Commit:** `feat(waitlist): batch 3`

---

## Fixes from review (Bước 5.2)

**Task:** T039–T041 (thêm vào `tasks.md` Phase 5b **trước** khi sửa code — Nguyên tắc VII).

| Review ID | Điều đã xảy ra |
|---|---|
| CR-01 | 1) Viết test AC-02.12 từ kịch bản lỗi → chạy: **đỏ** (`actual: 200, expected: 409`) — chứng minh lỗi thật. 2) Cập nhật spec (AC-02.12, FR-010), data-model (lý do `withdrawn`), plan (thứ tự khóa), tasks (T039–T041). 3) Sửa `accept`. 4) Lần chạy tiếp còn 2 test đỏ — **lỗi do test**: bệnh nhân 1 có sẵn lịch seed nên đếm ra 2; sửa phép đếm chỉ tính slot A/B (không nới assertion). 5) Test đồng thời đỏ 1/5 vòng với **500**: nguyên nhân gốc là deadlock — A giữ `slotA FOR UPDATE` + mục chờ, ghi sự kiện cho slotB cần `KEY SHARE` (khóa FK) trên slotB mà B đang giữ `FOR UPDATE`; B chờ khóa mục chờ của A. Sửa: khóa mục chờ **trước** slot, dùng `FOR NO KEY UPDATE` để không chặn insert có FK của Engine. Cập nhật plan trước. 6) 64/64 xanh, 3 lần liên tiếp |
| CR-02 | Đổi định dạng thời gian 2 endpoint mới sang ISO UTC; UI định dạng giờ địa phương |

**Bài học:** cả 62 test ban đầu đều xanh nhưng **review** mới phát hiện CR-01; và chính **test đồng thời** viết cho bản sửa mới phát hiện deadlock — lỗi mà review bằng mắt bỏ sót.

**Kết quả:** `npm test` → tests 64 · pass 64 · fail 0 · `npm run lint` → 0 lỗi.
