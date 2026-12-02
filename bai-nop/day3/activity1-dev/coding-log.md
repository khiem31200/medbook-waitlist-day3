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
