# QA Assessment — Danh sách chờ (Activity 2 · Bước 4)

> **Đầu vào:** [`qa-context.md`](qa-context.md), [`test-execution-report.md`](test-execution-report.md), [`test-analysis-report.md`](test-analysis-report.md), `bai-nop/day3/activity1-dev/development-handoff.md`.
> **Nguyên tắc:** AI tổng hợp bằng chứng và **khuyến nghị**; QA Lead và nhóm quyết định.

## 1. QA Summary

Tính năng đã được kiểm thử ở 3 mức: **Integration** (server thật, Engine + sweeper theo timer, vòng đời tiến trình), **API** (hộp đen theo `api-specification.md`) và **E2E trên UI** (Chrome). Luồng nghiệp vụ chính hoạt động đúng từ đầu đến cuối; tranh chấp, biên múi giờ, hồi quy API cũ và bảo mật đều đạt. Phát hiện **1 defect High (DEF-01)**: server không khởi động lại được trong một tình huống dữ liệu cụ thể — trước đây là rủi ro CR-03, nay đã tái hiện ổn định.

## 2. Test Coverage Summary

| Mức | Kịch bản | Kết quả | Ghi chú |
|---|:-:|---|---|
| Unit + API (Activity 1) | 66 test, 50 AC | 66/66 pass | Chạy lại ngày 03/12/2026 sau khi sửa DEF-01 |
| Integration (server thật) | 3 | **3 pass** | QA-02 sweeper ✅ · QA-03 rollback ✅ · QA-04 khởi động lại ✅ (lần 1 ❌ — DEF-01, đã sửa) |
| E2E qua API | 1 | Pass | Vòng lặp hủy → mời → chấp nhận → xác nhận → hủy → mời tiếp |
| API | 4 | 4 pass | Đồng thời 5 yêu cầu × 3 vòng, lead time, hồi quy, bảo mật |
| E2E UI | 2 | 2 pass | Ảnh trong `assets/` |
| Thăm dò | 1 | Quan sát OBS-01 | Lỗi có sẵn HT-GAP-11 |

## 3. Acceptance Criteria Verification

| Nhóm | AC | Xác minh | Bằng chứng | Rủi ro còn lại |
|---|---|:-:|---|---|
| US-06 Nhân viên ghi nhận | AC-06.1–06.5 | ✅ | Unit; QA-01 (qua API), QA-E2E-2 | — |
| US-01 Được mời | AC-01.1–01.16 | ✅ | Unit; QA-01 (kick thật), QA-03 (AC-01.16), QA-06 (AC-01.9 giờ VN) | — |
| US-02 Chấp nhận | AC-02.1–02.12 | ✅ | Unit; QA-01, QA-05 (AC-02.7, 3 vòng), QA-08 (AC-02.8), QA-E2E-1 | — |
| US-07 Chuyển lượt | AC-07.1–07.12 | ✅ | Unit; QA-01, QA-02 (sweeper thật), QA-03 (tồn đọng khi khởi động), QA-04 + AC-07.12 (khởi động lại) | — |
| US-08/09 Theo dõi | AC-08.1–08.5 | ✅ | Unit; QA-08, QA-E2E-2 | — |

| Business Rule | Xác minh | Bằng chứng |
|---|:-:|---|
| BR-06 Một lịch / slot | ✅ | QA-05 |
| BR-03 Thứ tự chọn | ✅ | Unit AC-01.2–01.4; QA-01 |
| BR-04, BR-05 Hạn & chuyển lượt | ✅ | QA-02, QA-01 |
| BR-09 Quyền sở hữu | ✅ | QA-08 (OBS-01 thuộc phạm vi xác thực demo đã chấp nhận) |
| BR-10 Lead time giờ VN | ✅ | QA-06 |
| BR-11 Không giữ chỗ | ✅ | Unit AC-02.5, AC-07.5; QA-05 |
| Ràng buộc seed không ghi đè dữ liệu người dùng (constitution, FR-019) | ✅ | QA-04, AC-07.12 — sau khi sửa DEF-01 |

## 4. Remaining Risks

| # | Rủi ro | Mức | Xử lý đề xuất |
|---|---|---|---|
| RR-1 | ~~DEF-01 — khởi động lại có thể sập toàn bộ ứng dụng~~ | ~~High~~ | ✅ **Đã sửa và xác minh 03/12/2026** |
| RR-2 | OBS-01 — header xác thực dạng lỏng | Low | Giữ làm nợ kỹ thuật (xác thực demo cố ý yếu) |
| RR-3 | Chưa kiểm nhiều bản sao ứng dụng thật | Low | Theo dõi khi triển khai thật |
| RR-4 | Chưa có NFR chính thức (`waitlist-feature.md`) | Medium | Đối chiếu khi nhận được file |
| RR-5 | Nợ kỹ thuật từ Activity 1: CR-04…CR-09 | Low | Đã có người chấp nhận (`review-report.md` §9) |

## 5. Recommendations

1. **Sửa DEF-01 trước khi chuyển giai đoạn tiếp theo** — chi phí thấp (1 câu SQL trong `src/db/seed.js`), tác động cao (mất dịch vụ). Theo Nguyên tắc VII: cập nhật spec/tasks trước, thêm regression test, rồi chạy lại `npm test` + `npm run test:qa`.
2. Giữ OBS-01, RR-3, RR-5 làm nợ kỹ thuật có ghi nhận.
3. Bổ sung kiểm thử NFR khi có spec chính thức.

## 6. QA Assessment (khuyến nghị của AI)

**Ready for Next Stage** *(cập nhật 03/12/2026)*.

Căn cứ: 50/50 AC và 12 BR được xác minh; 10/10 kịch bản QA pass sau khi sửa; defect High duy nhất (DEF-01) đã sửa, có test hồi quy ở cả mức unit (AC-07.12) và server thật (QA-04); không còn defect mở. Rủi ro còn lại (OBS-01, RR-3, RR-4, RR-5) mức thấp/trung bình, đã ghi nhận và có người chịu trách nhiệm.

*Lịch sử:* lần đánh giá đầu (trước khi sửa DEF-01) AI khuyến nghị **Not Ready**.

## Human Decision (👤)

| Người phê duyệt | Nội dung |
|---|---|
| Trần Minh Vương (QA — kiểm soát đầu ra) | **Ready for Next Stage** — đồng ý với khuyến nghị AI: 50/50 AC, 10/10 kịch bản QA pass sau sửa, không còn defect mở; rủi ro còn lại (OBS-01, RR-3, RR-4, RR-5) đã ghi nhận — 03/12/2026 |
| Nguyễn Hòa Khiêm (PO) | Đồng ý **sửa DEF-01 ngay** và chấp nhận kết quả sửa đã được QA xác minh; chấp nhận rủi ro còn lại OBS-01 (nợ kỹ thuật) và RR-4 (chưa có NFR chính thức) — 03/12/2026 |
| Vũ Thành Huy (DEV) | **Xác nhận nguyên nhân gốc:** `src/db/seed.js` chạy ở mọi lần khởi động (`server.js:56`), upsert lịch hẹn mẫu bằng `on conflict … do update` nên hồi sinh lịch #1 đã hủy ⇒ trùng `one_active_appointment_per_slot` (`23505`) ⇒ `process.exit(1)`; thêm nguyên nhân phụ: slot mẫu bị đặt lại `booked` (`else excluded.status`). **Ước lượng: S — thực tế đã sửa xong 03/12/2026:** 1 file (`seed.js`, 2 câu SQL) + 2 test AC-07.12 + tài liệu (FR-019, T043–T044); hồi quy `npm test` 66/66, `npm run test:qa` 8/8, lint 0 |
