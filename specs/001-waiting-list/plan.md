# Implementation Plan: Quản lý linh hoạt danh sách chờ

**Branch**: `feature/waitlist` | **Date**: 2026-12-02 | **Spec**: [spec.md](./spec.md)
**Input**: spec.md + `bai-nop/day2/day_2_2/03-ArchitectureDecision.md` (Option B), `04-ComponentDesign.md`, `07-DataModel.md`, `08-StateTransition.md`

## Summary

Thêm Offer Engine **trong cùng tiến trình Node** với **outbox trong PostgreSQL** (`slot_release_events`) và **sweeper** `setInterval`. Luồng cũ (hủy lịch, mở lại slot) chỉ ghi thêm một dòng sự kiện trong giao dịch sẵn có; route "kick" Engine sau khi trả response. Engine chọn ứng viên, tạo lời mời có hạn; bệnh nhân chấp nhận/từ chối qua API mới; sweeper hết hạn và chuyển lượt.

## Technical Context

**Language/Version**: Node.js 20+ (CommonJS backend, ES module frontend) · **Primary Dependencies**: express 4, pg 8 (không thêm) · **Storage**: PostgreSQL 16 · **Testing**: `node:test` + `fetch` qua HTTP thật, DB thật (`DATABASE_URL`) · **Target Platform**: Docker compose / localhost:4300 · **Project Type**: web app một khối (Express phục vụ API + static) · **Performance Goals**: chuyển lượt ≤ 1 chu kỳ quét (15 s) · **Constraints**: 16 endpoint cũ & 14 test cũ không đổi; không dependency mới · **Scale/Scope**: demo, 1 bản sao ứng dụng (nhiều bản sao vẫn an toàn nhờ `skip locked` + unique index).

## Constitution Check

| Nguyên tắc | Áp dụng | Trạng thái |
|---|---|---|
| I. Hợp đồng | Chỉ thêm endpoint; hủy/mở lại giữ response; kick chạy sau response, nuốt lỗi | ✅ |
| II. Dependency | Chỉ express + pg | ✅ |
| III. Phân lớp | `offerService`, `waitlistService` mới chỉ gọi repository; route gọi `offerService.kick()` sau service cũ (route → 2 service, không service → service) | ✅ |
| IV. SQL | Tất cả tham số hóa; lọc động dùng `$n` như `listForStaff` | ✅ |
| V. Đồng thời | Accept khóa slot → offer; `updateSlot` chuyển vào giao dịch có khóa slot (vá HT-GAP-10); unique index: 1 pending/slot, 1 offer/(slot, entry), 1 waiting/(patient, spec, doctor) | ✅ |
| VI. Mã quy tắc | BR-01…12 trong spec, mỗi BR có thành phần | ✅ |
| VII. Tài liệu trước | Mọi thay đổi yêu cầu sửa spec/plan/tasks trước | ✅ |
| VIII. Test từ AC | `tests/waitlist.test.js`, mỗi test ghi mã AC; test đồng thời cho AC-02.7, 07.6, 07.7, 06.4 | ✅ |

## Project Structure

```text
specs/001-waiting-list/   spec.md plan.md research.md data-model.md quickstart.md contracts/api.md checklists/ tasks.md
src/
├── config.js                         NEW  đọc env OFFER_* / APP_TIMEZONE
├── db/migrate.js                     EXT  3 bảng + chỉ mục
├── db/seed.js                        EXT  resetData thêm bảng mới
├── repositories/
│   ├── waitlistRepository.js         NEW
│   ├── offerRepository.js            NEW
│   ├── slotReleaseRepository.js      NEW
│   ├── patientRepository.js          NEW  (danh sách rút gọn cho nhân viên)
│   ├── slotRepository.js             EXT  findWithContextForUpdate, updateSlotTx
│   └── appointmentRepository.js      EXT  hasActiveOverlap, countActiveBySlotTx
├── services/
│   ├── offerService.js               NEW  Offer Engine: processReleases, accept, decline, expireDue, withdrawStale, runCycle, kick, idle, listMyOffers
│   ├── waitlistService.js            NEW  addEntry, listEntries, listOffers, listReleases, listPatients
│   ├── appointmentService.js         EXT  cancel ghi sự kiện `cancel`
│   └── slotService.js                MOD  updateSlot trong giao dịch + sự kiện `reopen`
├── jobs/offerSweeper.js              NEW  setInterval, chống chạy chồng
├── routes/waitlist.routes.js         NEW  staff
├── routes/offers.routes.js           NEW  patient
├── routes/appointments.routes.js     EXT  kick sau cancel
└── routes/doctors.routes.js          EXT  kick sau PUT /slots/:id
server.js                             EXT  gắn router, start sweeper
public/index.html, js/views/{patient,staff}.js, js/main.js, js/state.js   EXT UI
tests/waitlist.test.js                NEW
```

## Luồng chính

1. **Cancel** (`appointmentService.cancelAppointment`): trong giao dịch cũ, sau khi slot về `available` ⇒ `slotReleaseRepository.create(client, slotId, 'cancel')`. Route trả response rồi `offerService.kick()`.
2. **processReleases**: lặp — giao dịch: lấy 1 sự kiện chưa xử lý `for update skip locked` → khóa slot (`for update`) → kiểm tra FR-005 → tìm ứng viên (FR-006/007) → insert lời mời (`expires_at = now() + ttl`) → đánh dấu sự kiện `offered|no_candidate|skipped` → commit.
3. **accept**: đọc lời mời (404/403) → giao dịch: khóa slot → khóa lời mời → kiểm tra `pending`, `expires_at > now()`, slot `available` (không ⇒ `withdrawn` + commit + 409), trùng giờ → slot `booked`, insert lịch, lời mời `accepted`, mục chờ `fulfilled` → commit.
4. **decline**: giao dịch: khóa lời mời → chủ? `pending`? → `declined` + sự kiện `declined` → commit → kick.
5. **Sweeper** (`runCycle`): `expireDue` (một câu `update … returning` + insert sự kiện `expired`) → `withdrawStale` → `processReleases`.

**Thứ tự khóa** (tránh deadlock): luồng `accept` khóa **waitlist entry (`for no key update`) → slot → offer**; các luồng khác: sự kiện (chỉ Engine) → slot → offer. *(Sửa sau review CR-01: test đồng thời AC-02.12 phát hiện deadlock khi khóa slot trước — lệnh ghi sự kiện cho slot thứ hai cần khóa KEY SHARE (FK) trên slot mà giao dịch kia đang giữ `for update`. Khóa mục chờ trước tuần tự hóa hai lần chấp nhận của cùng mục chờ; `no key update` không chặn insert có FK tới mục chờ của Engine.)* Sự kiện khóa trước slot chỉ trong Engine (accept/decline không khóa sự kiện).

## Test strategy

- `node --test` chạy file song song trên cùng DB ⇒ đặt `--test-concurrency=1` trong script `test` (gốc rễ: hai file cùng `truncate`) — xem coding-log.
- Engine được gọi trực tiếp trong test (`offerService.processReleases()`, `runCycle()`), `offerService.idle()` chờ kick xong trước khi reset dữ liệu.
- Hết hạn: test đặt `expires_at` về quá khứ bằng SQL fixture rồi gọi `runCycle()`.

## Complexity Tracking

| Điểm | Vì sao cần | Phương án đơn giản hơn bị loại |
|---|---|---|
| Outbox + sweeper | AC-07.2/07.8 cần hết hạn khi không ai truy cập & chịu khởi động lại | Option A (đồng bộ) không hết hạn được khi không có request |
| Sửa `slotService.updateSlot` vào giao dịch | Ghi sự kiện `reopen` phải cùng giao dịch; vá HT-GAP-10 | Giữ 2 câu lệnh rời ⇒ có thể mất sự kiện |
| `--test-concurrency=1` | Test dùng chung DB | Mỗi file một DB riêng ⇒ phức tạp, đổi cách chạy CI |
