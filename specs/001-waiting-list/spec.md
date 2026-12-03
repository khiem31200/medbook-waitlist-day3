# Feature Specification: Quản lý linh hoạt danh sách chờ (Waiting List)

**Feature Branch**: `feature/waitlist`
**Created**: 2026-12-02
**Status**: Draft → Clarified
**Input**: `context/yeu-cau-chuc-nang-moi.md` + Specification Package Buổi 2 (`bai-nop/day2/`: UserStories, AcceptanceCriteria, BusinessRules, RequirementClarificationLog, `day_2_2/01…10`).

> Mã AC giữ nguyên từ `bai-nop/day2/AcceptanceCriteria.md` (AC-01.x, AC-02.x, AC-07.x) để truy vết; AC mới cho nhân viên dùng AC-06.x, AC-08.x.

## Vấn đề

Khi một khung giờ khám bị trống đột ngột (bệnh nhân hủy), nhân viên phải gọi điện thủ công cho từng bệnh nhân trong danh sách chờ. Slot bị bỏ phí, bệnh nhân chờ lâu, thứ tự mời không minh bạch.

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Slot trống được mời đúng người và bệnh nhân chấp nhận (Priority: P1, MVP)

Gộp US-06 (nhân viên ghi nhận danh sách chờ), US-01 (được mời), US-02 (chấp nhận) của Buổi 2.

Nhân viên thêm bệnh nhân vào danh sách chờ (chuyên khoa, bác sĩ tùy chọn, mức ưu tiên). Khi một lịch hẹn bị hủy hoặc nhân viên mở lại slot, hệ thống tự chọn **một** ứng viên phù hợp nhất và tạo lời mời có hạn X phút. Bệnh nhân thấy thẻ lời mời trong ứng dụng và chấp nhận ⇒ có lịch hẹn ở slot đó.

**Why this priority**: Đây là giá trị cốt lõi — lấp slot trống không cần gọi điện. Không có US1 thì US2/US3 không có dữ liệu.

**Independent Test**: Nhân viên thêm `an@` (urgent, Tim mạch) → `linh@` đặt rồi hủy slot Tim mạch → `an@` thấy lời mời → Chấp nhận → thấy lịch hẹn `booked`.

**Acceptance Scenarios — nhân viên ghi nhận (US-06)**

| AC | Given | When | Then |
|---|---|---|---|
| AC-06.1 | Nhân viên đăng nhập | Thêm bệnh nhân hợp lệ (patientId, specializationId, priority, doctorId tùy chọn) | 201; mục chờ `waiting`, có `createdAt` |
| AC-06.2 | — | Thiếu trường / `priority` ngoài `urgent|high|normal` / id không phải số nguyên | 400, thông báo tiếng Việt |
| AC-06.3 | — | Bác sĩ không thuộc chuyên khoa đã chọn; hoặc bệnh nhân/chuyên khoa/bác sĩ không tồn tại | 400 (bác sĩ sai chuyên khoa) / 404 (không tồn tại) |
| AC-06.4 | Bệnh nhân đã có mục `waiting` cùng chuyên khoa + cùng bác sĩ | Thêm lại (kể cả 2 yêu cầu đồng thời) | Đúng 1 mục tồn tại; yêu cầu còn lại 409 |
| AC-06.5 | Bệnh nhân đăng nhập | Gọi API thêm mục chờ | 403 "Không đủ quyền" |

**Acceptance Scenarios — được mời (US-01)** — *S = slot Tim mạch tương lai; P, P1, P2 chờ Tim mạch, cùng mức, đăng ký theo thứ tự số, trừ khi nêu khác.*

| AC | Given | When | Then |
|---|---|---|---|
| AC-01.1 | S có lịch; P là người duy nhất chờ Tim mạch | Lịch của S bị hủy | Đúng 1 lời mời `pending` cho P; P xem được bác sĩ, ngày, giờ, `expiresAt` |
| AC-01.2 | P1 `normal` đăng ký trước, P2 `urgent` | S trống | P2 được mời |
| AC-01.3 | P1, P2 cùng mức, P1 đăng ký trước | S trống | P1 được mời |
| AC-01.4 | P1, P2 cùng mức, cùng `createdAt` | S trống | Mục chờ có id nhỏ hơn được mời; lặp lại cho cùng kết quả |
| AC-01.5 | P1 chỉ chờ BS khác của Tim mạch; P2 chờ bất kỳ BS Tim mạch | S trống | P2 được mời, P1 không |
| AC-01.6 | Danh sách chỉ có người chờ Da liễu | S (Tim mạch) trống | Không có lời mời; S vẫn `available`; sự kiện ghi `no_candidate` |
| AC-01.7 | P1 có lịch hoạt động giao giờ với S | S trống | P1 bị bỏ qua; P2 được mời |
| AC-01.8 | Lịch của P1 **liền kề** S (kết thúc đúng lúc S bắt đầu) | S trống | P1 vẫn được mời (liền kề không tính trùng — FR-011) |
| AC-01.9 | S bắt đầu sau ít hơn `OFFER_MIN_LEAD_MINUTES` (30') hoặc đã qua | S trống | Không có lời mời; sự kiện `skipped` |
| AC-01.10 | Mã lịch hẹn không tồn tại | Gọi hủy | 404 như cũ; không tạo sự kiện/lời mời |
| AC-01.11 | P1 đã từ chối lời mời cho S | S trống lại | P1 không được mời lại S |
| AC-01.12 | P1 đã để hết hạn lời mời cho S | S trống lại | P1 không được mời lại S (như từ chối) |
| AC-01.13 | S vừa trống nhưng đã có người đặt trực tiếp trước khi Engine xử lý | Engine xử lý | Không có lời mời; lịch đã đặt giữ nguyên; sự kiện `skipped` |
| AC-01.14 | P1 đang có lời mời `pending` cho slot A; slot B trùng giờ A cũng trống | Engine xử lý B | P1 không được mời B (DA-07); người kế tiếp được mời |
| AC-01.15 | Slot có lịch bị nhân viên mở lại (`PUT /slots/:id` status `available` sau khi hủy) hoặc slot `booked` không lịch được nhân viên mở lại | Mở lại | Sự kiện `reopen` được ghi và xử lý như hủy |
| AC-01.16 | `OFFER_ENGINE_ENABLED=false`; P chờ Tim mạch | Lịch của S bị hủy | Response hủy như cũ; sự kiện `cancel` được ghi nhưng **chưa xử lý**; không có lời mời (công tắc rollback DA-06) |

**Acceptance Scenarios — chấp nhận (US-02)**

| AC | Given | When | Then |
|---|---|---|---|
| AC-02.1 | P có lời mời còn hạn; S `available` | P chấp nhận (type tùy chọn) | 200; lịch `booked` cho P ở S, type mặc định `in_person`; S `booked`; lời mời `accepted` gắn `appointmentId`; mục chờ `fulfilled` |
| AC-02.2 | P đã chấp nhận | Chấp nhận lần nữa | 409 "Lời mời đã được xử lý"; không có lịch thứ hai |
| AC-02.3 | P đã từ chối | Chấp nhận | 409; không tạo lịch |
| AC-02.4 | `expires_at <= now()` | Chấp nhận | 409 "Lời mời đã hết hạn"; không tạo lịch; trạng thái lời mời **không đổi bởi accept** — sweeper là thành phần duy nhất chuyển `expired` |
| AC-02.5 | Lời mời còn hạn nhưng S đã bị đặt/chặn | Chấp nhận | 409 "Khung giờ không còn trống"; lời mời `withdrawn`; lịch hiện có giữ nguyên |
| AC-02.6 | P đã có lịch hoạt động giao giờ với S | Chấp nhận | 409 "Bạn đã có lịch hẹn trùng giờ"; không tạo lịch; lời mời giữ `pending` (không tự chuyển lượt) |
| AC-02.7 | P có lời mời; bệnh nhân khác đặt trực tiếp S cùng lúc | Hai yêu cầu đồng thời | Đúng 1 thành công; S có đúng 1 lịch hoạt động; không có 500 |
| AC-02.8 | Lời mời thuộc P1 | P2 chấp nhận | 403 "Không đủ quyền"; không đổi dữ liệu |
| AC-02.9 | Mã lời mời không tồn tại / không phải số; `type` lạ | Chấp nhận | 404 / 400, tiếng Việt, không lộ SQL |
| AC-02.10 | Lỗi xảy ra giữa chừng — fixture: S `available` nhưng đã có lịch hoạt động của người khác (dữ liệu lệch dựng bằng SQL) nên lệnh tạo lịch vi phạm unique index | Chấp nhận | 409, không 500; giao dịch rollback: lời mời vẫn `pending`, S vẫn `available`, không có lịch mới của P |
| AC-02.11 | P đã chấp nhận (mục chờ `fulfilled`) | Slot phù hợp khác trống | P không được mời nữa |
| AC-02.12 *(bổ sung sau review CR-01)* | P giữ 2 lời mời `pending` không trùng giờ (A, B) cho cùng một mục chờ (DA-07) | P chấp nhận A; rồi chấp nhận B (kể cả gửi đồng thời) | Đúng 1 lịch hẹn; lời mời B `withdrawn`; B nhận 409; slot B được mời người kế tiếp (sự kiện `withdrawn`) |

### User Story 2 — Từ chối / hết hạn và chuyển lượt (Priority: P2)

Gộp US-03 (từ chối) và US-07 (chuyển lượt). Bệnh nhân từ chối hoặc không phản hồi trong X phút ⇒ hệ thống mời người kế tiếp, không cần nhân viên can thiệp; chạy cả khi không ai truy cập.

**Independent Test**: Hai người chờ; người 1 từ chối ⇒ người 2 có lời mời mới hạn X phút. Lời mời quá hạn ⇒ sweeper đánh dấu `expired` và mời người kế tiếp.

| AC | Given | When | Then |
|---|---|---|---|
| AC-07.1 | P1 đang được mời S; P2 kế tiếp | P1 từ chối | Lời mời P1 `declined`; P2 có lời mời mới `pending`, hạn X phút |
| AC-07.2 | P1 đang được mời; P2 kế tiếp | Quá hạn, sweeper chạy | Lời mời P1 `expired`; P2 được mời (độ trễ ≤ 1 chu kỳ quét) |
| AC-07.3 | P2 có lịch trùng giờ S; P3 hợp lệ | P1 từ chối | P3 được mời |
| AC-07.4 | P1 là ứng viên cuối | P1 từ chối | Không còn lời mời `pending` cho S; S `available`, đặt trực tiếp được; sự kiện `no_candidate` |
| AC-07.5 | S đã bị đặt/chặn | P1 từ chối hoặc hết hạn | P2 không được mời S |
| AC-07.6 | Lời mời P1 tới hạn | P1 chấp nhận đồng thời với sweeper | Lời mời có đúng 1 kết quả cuối; không vừa có lịch của P1 vừa có lời mời cho P2 |
| AC-07.7 | Lời mời P1 hết hạn | Xử lý sự kiện chạy 2 lần / song song | Chỉ 1 lời mời cho P2 |
| AC-07.8 | P1 đang được mời | Ứng dụng khởi động lại, rồi quá hạn | Sweeper sau khởi động vẫn xử lý (trạng thái nằm trong DB) |
| AC-07.9 | P1 đã từ chối S | Slot phù hợp khác trống | P1 vẫn được xét |
| AC-07.10 | Lời mời thuộc P1 | P2 từ chối | 403; không chuyển lượt |
| AC-07.11 | Lời mời đã `accepted/declined/expired/withdrawn` | Từ chối | 409; trạng thái không đổi; không tạo lời mời mới |
| AC-07.12 *(bổ sung sau QA — DEF-01)* | Lịch mẫu #1 đã bị hủy; slot #2 (a) đã có lịch hoạt động của người khác, hoặc (b) vẫn trống / đang có lời mời chờ | Khởi động lại ứng dụng (migrate + seed chạy lại) | Ứng dụng khởi động bình thường; lịch #1 vẫn `cancelled`; (a) lịch mới giữ nguyên, (b) slot #2 vẫn `available` và lời mời không bị rút |

### User Story 3 — Nhân viên theo dõi và giao diện (Priority: P3)

Gộp US-08, US-09: nhân viên xem danh sách chờ, các lời mời và kết quả xử lý slot trống (gồm `no_candidate`) để can thiệp thủ công khi cần.

| AC | Given | When | Then |
|---|---|---|---|
| AC-08.1 | Có mục chờ | Nhân viên xem danh sách chờ (lọc theo `status`) | Thấy tên bệnh nhân, chuyên khoa, bác sĩ, ưu tiên, thời điểm đăng ký, trạng thái; sắp theo thứ tự xét chọn |
| AC-08.2 | Có lời mời | Nhân viên xem lời mời | Thấy bệnh nhân, slot, trạng thái, gửi/hết hạn/phản hồi |
| AC-08.3 | Có sự kiện slot trống | Nhân viên xem kết quả xử lý | Thấy lý do (`cancel/reopen/declined/expired`), kết quả (`offered/no_candidate/skipped`) |
| AC-08.4 | Bệnh nhân | Gọi các API nhân viên | 403 |
| AC-08.5 *(thuộc US1 — cần cho MVP)* | Bệnh nhân xem lời mời của mình | `GET /my-offers` | Chỉ thấy lời mời của mình; **không** thấy mức ưu tiên/vị trí trong hàng; có `expiresAt` + `serverNow` cho đếm ngược |

### Edge Cases

- Danh sách chờ trống ⇒ `no_candidate`, slot giữ `available` (AC-01.6, AC-07.4).
- Tất cả đều từ chối ⇒ mỗi người chỉ được mời S một lần; sau người cuối ⇒ `no_candidate`.
- Slot sắp bắt đầu / đã qua ⇒ không mời (AC-01.9). Giờ khám hiểu theo `APP_TIMEZONE` (HT-GAP-23).
- Nhân viên chặn giờ khi có lời mời đang chờ ⇒ lời mời bị `withdrawn` (sweeper hoặc khi bệnh nhân chấp nhận).
- Engine tắt (`OFFER_ENGINE_ENABLED=false`) ⇒ sự kiện vẫn ghi, không tạo lời mời; hệ thống cũ chạy như trước.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001** Nhân viên PHẢI thêm được bệnh nhân vào danh sách chờ với chuyên khoa (bắt buộc), bác sĩ (tùy chọn, phải thuộc chuyên khoa), mức ưu tiên `urgent > high > normal` (BR-02, AS-02, AS-08).
- **FR-002** Mỗi bệnh nhân tối đa một mục `waiting` cho cùng (chuyên khoa, bác sĩ) — unique index ở DB.
- **FR-003** Hủy lịch hẹn (bởi bệnh nhân hoặc nhân viên) và nhân viên mở lại slot (`booked → available`) PHẢI ghi một sự kiện "slot trống" **trong cùng giao dịch** gây ra nó (AS-01, Q20).
- **FR-004** Offer Engine PHẢI xử lý sự kiện **sau commit**, ngoài giao dịch của luồng gọi; lỗi Engine KHÔNG làm hỏng response của luồng cũ (Nguyên tắc I).
- **FR-005** Engine chỉ tạo lời mời khi slot `available`, bắt đầu sau `now() + OFFER_MIN_LEAD_MINUTES` theo `APP_TIMEZONE`, và chưa có lời mời `pending` cho slot đó.
- **FR-006** Ứng viên hợp lệ: mục `waiting`, cùng chuyên khoa, đúng bác sĩ nếu có chọn, chưa từng được mời slot này, không có lịch hoạt động giao giờ, không có lời mời `pending` giao giờ.
- **FR-007** Thứ tự chọn: ưu tiên giảm dần → `createdAt` tăng dần → `id` tăng dần (BR-03, AS-05).
- **FR-008** Mỗi slot tối đa **một** lời mời `pending`; mỗi cặp (slot, mục chờ) tối đa **một** lời mời — unique index.
- **FR-009** Lời mời hết hạn sau `OFFER_TTL_MINUTES` (mặc định 15), tính bằng `now()` của DB; chấp nhận hợp lệ khi `expires_at > now()` (DA-11).
- **FR-010** Chấp nhận PHẢI trong một giao dịch khóa mục chờ → slot → lời mời: tạo lịch `booked`, slot `booked`, lời mời `accepted`, mục chờ `fulfilled`, **rút mọi lời mời `pending` khác của cùng mục chờ và ghi sự kiện `withdrawn` cho slot của chúng**. Mục chờ không còn `waiting` ⇒ lời mời bị rút, 409 (AC-02.12, DA-03).
- **FR-011** "Trùng giờ" = cùng ngày và `start < other_end AND end > other_start` (khoảng nửa mở); liền kề không trùng (Q10).
- **FR-012** Từ chối / hết hạn ⇒ ghi sự kiện mới (`declined`/`expired`) để mời người kế tiếp.
- **FR-013** Sweeper định kỳ (`OFFER_SWEEP_INTERVAL_SECONDS`, mặc định 15): hết hạn lời mời quá hạn, rút lời mời có slot không còn trống, xử lý sự kiện tồn đọng; không chạy chồng; chỉ khởi động khi chạy server (không trong test).
- **FR-014** Mọi kiểm tra quyền sở hữu lời mời ở tầng service; bệnh nhân không phải chủ ⇒ 403.
- **FR-015** Lỗi tiếng Việt, không lộ SQL; id đường dẫn/body kiểm tra số nguyên chặt.
- **FR-016** Nhân viên xem danh sách chờ, lời mời, sự kiện slot; bệnh nhân xem lời mời của mình (không thấy ưu tiên).
- **FR-017** UI tối thiểu: nhân viên thêm/xem danh sách chờ, lời mời, sự kiện; bệnh nhân thấy thẻ lời mời có đếm ngược + Chấp nhận (chọn hình thức) / Từ chối.
- **FR-018** 16 endpoint cũ không đổi request/response/mã lỗi; `POST /appointments` (đặt trực tiếp) không thêm luật trùng giờ (Q29).
- **FR-019** *(bổ sung sau QA — DEF-01)* Seed chạy lúc khởi động PHẢI không ghi đè trạng thái do người dùng tạo ra: lịch hẹn mẫu chỉ được tạo nếu chưa tồn tại; trạng thái slot mẫu đã tồn tại chỉ được đổi sang `booked` khi có lịch hoạt động, ngoài ra giữ nguyên (ràng buộc constitution; HT-GAP-01, HT-GAP-02).

### Key Entities

- **WaitlistEntry** — bệnh nhân, chuyên khoa, bác sĩ (tùy chọn), ưu tiên, trạng thái `waiting|fulfilled`, người tạo, thời điểm đăng ký.
- **SlotOffer** — slot, mục chờ, bệnh nhân, trạng thái `pending|accepted|declined|expired|withdrawn`, gửi lúc, hết hạn lúc, phản hồi lúc, lịch hẹn tạo ra.
- **SlotReleaseEvent** (outbox) — slot, lý do `cancel|reopen|declined|expired`, thời điểm, đã xử lý lúc, kết quả `offered|no_candidate|skipped`.

### Business Rules (mã + nguồn)

| ID | Quy tắc | Nguồn quyết định | Thành phần |
|---|---|---|---|
| BR-01 | Slot trống ⇒ tự chọn ứng viên | Yêu cầu thô | offerService.processReleases |
| BR-02 | Phù hợp chuyên khoa/bác sĩ | Yêu cầu thô + AS-03 | waitlistRepository.findBestCandidate |
| BR-03 | Ưu tiên ↓ rồi đăng ký sớm ↑, hòa ⇒ id ↑ | WB-2 Q05 + AS-05 | waitlistRepository.findBestCandidate |
| BR-04 | Phản hồi trong X = 15 phút (cấu hình) | AS-04 | offerRepository.create / config |
| BR-05 | Từ chối/hết hạn ⇒ người kế tiếp; không mời lại cùng slot | Yêu cầu thô + AS-06 + DA-08 | offerService.decline/expireDue |
| BR-06 | Một slot tối đa một lịch hoạt động | HT-BR-07/08 | unique index + accept |
| BR-07 | Không mời / không chấp nhận khi trùng giờ (chỉ luồng mới) | WB-2, HT-GAP-03, FR-011 | candidate query + accept |
| BR-09 | Chỉ thao tác dữ liệu của chính mình | Constitution | offerService |
| BR-10 | Không mời nếu còn < 30 phút tới giờ khám | AS-10, DA-09 | offerService.processReleases |
| BR-11 | Không giữ slot khi chờ phản hồi | DA-01 (Q11) | — (slot vẫn `available`) |
| BR-12 | Lịch từ lời mời ở `booked`; hình thức do bệnh nhân chọn | DA-02 (Q13, Q28) | offerService.accept |

## Success Criteria *(mandatory)*

- **SC-001** 100% slot trống có ứng viên phù hợp nhận lời mời trong ≤ 1 chu kỳ quét (≤ 15 giây; thường tức thì nhờ "kick" sau hủy).
- **SC-002** 0 trường hợp hai lịch hoạt động trên một slot trong test đồng thời.
- **SC-003** 14 test cũ + toàn bộ test mới xanh; lint 0 lỗi.
- **SC-004** Nhân viên không cần gọi điện cho luồng lấp slot chuẩn (đo nghiệp vụ thực tế: ngoài phạm vi bản demo — Q26).

## Clarifications

### Session 2026-12-02 (Buổi 3 — chốt từ thiết kế Buổi 2)

> Các câu trả lời dưới đây lấy từ phương án `Proposed`/`DA-xx` của Buổi 2. **Nhóm xác nhận ở Bước 2.2** (`bai-nop/day3/activity1-dev/development-context.md` §Quyết định).

- Q01/Q20 Sự kiện kích hoạt? → Hủy lịch (bất kỳ ai hủy) và nhân viên mở lại slot. Slot mới tạo không kích hoạt.
- Q02 Mức ưu tiên? → `urgent > high > normal`, nhân viên gán khi thêm.
- Q03 Phù hợp? → Cùng chuyên khoa; đúng bác sĩ nếu có chọn.
- Q04 X? → 15 phút, env `OFFER_TTL_MINUTES`.
- Q06 Hòa tuyệt đối? → id mục chờ nhỏ hơn.
- Q07/Q08 Sau từ chối / hết hạn? → Không mời lại đúng slot đó; vẫn `waiting` cho slot khác.
- Q09 Ứng viên trùng lịch? → Bỏ qua, xét người kế tiếp.
- Q10 Định nghĩa trùng? → Khoảng nửa mở; liền kề không trùng.
- Q11 Giữ chỗ? → Không giữ; slot vẫn đặt trực tiếp được; lời mời bị rút khi slot không còn trống.
- Q12 Nhiều slot cùng lúc? → Một bệnh nhân không nhận lời mời giao giờ với lời mời `pending` của mình; không giao giờ thì được.
- Q13/Q28 Trạng thái & hình thức? → `booked`; bệnh nhân chọn khi chấp nhận, mặc định `in_person`.
- Q14 Sau khi chấp nhận? → Mục chờ `fulfilled`, không mở lại. Bệnh nhân tự đặt trực tiếp không đóng mục chờ (ngoài phạm vi).
- Q15 Ai thêm? → Nhân viên.
- Q16/Q17 Thông báo? → Trong ứng dụng; bệnh nhân qua thẻ lời mời, nhân viên qua màn hình lời mời + sự kiện. Không SMS/email/push.
- Q18 Bác sĩ? → Ngoài phạm vi (bác sĩ không đăng nhập).
- Q19 Rescheduling? → Ngoài phạm vi; chỉ lấp slot trống.
- Q21 Sát giờ? → Không mời nếu còn < 30 phút (`OFFER_MIN_LEAD_MINUTES`).
- Q22 Múi giờ? → `date + start_time` hiểu theo `APP_TIMEZONE=Asia/Ho_Chi_Minh`; mọi phép so sánh dùng `now()` của PostgreSQL.
- Q23 Hết ứng viên? → Slot giữ `available`; sự kiện `no_candidate`.
- Q24 Quyền riêng tư? → Bệnh nhân không thấy ưu tiên/vị trí; nhân viên thấy hết; lời mời người khác ⇒ 403; không xóa dữ liệu trong bản đầu.
- Q25/Q30 Sửa ưu tiên, bệnh nhân tự rời danh sách? → Ngoài phạm vi (US-04, 05, 10).
- Q26 Chỉ số thành công? → SC-001…003 đo được trong demo; SC-004 ngoài phạm vi.
- Q27 Admin? → Không có vai trò; cấu hình qua biến môi trường.
- Q29 Luật trùng giờ cho đặt trực tiếp? → Không áp (giữ Nguyên tắc I); chỉ áp cho luồng lời mời.

### Session 2026-12-02 (Bước 2.2 — quyết định cho mục checklist còn mở)

- CHK021 Trạng thái đã đọc/chưa đọc của lời mời? → **Ngoài phạm vi.** Thẻ lời mời hiển thị mỗi lần bệnh nhân mở/làm mới trang; không lưu "đã xem". Mặc định chung cho các nội dung còn lại: chọn phương án đơn giản nhất, không thêm quy tắc nghiệp vụ mới.

## Out of Scope

US-04/05 (bệnh nhân xem/rời danh sách), US-10 (sửa ưu tiên), US-11 (dời lịch), US-12 (báo bác sĩ), US-13 (admin), SMS/email, dọn dữ liệu lịch sử, trạng thái đã đọc/chưa đọc của lời mời.
