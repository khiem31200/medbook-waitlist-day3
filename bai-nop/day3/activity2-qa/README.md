# Buổi 3 – Activity 2: QA & Release Readiness — Danh sách chờ

QA Package cho tính năng danh sách chờ, nhận đầu vào là Development Package ở [`../activity1-dev/`](../activity1-dev/) (Quality Gate: PASS – Ready for QA).

## Kết quả

| Hạng mục | Kết quả |
|---|---|
| Loại kiểm thử | Integration (server thật) · API · E2E UI (Chrome) |
| Kịch bản | 11 (8 tự động + 2 E2E UI + 1 thăm dò) |
| Kết quả | Lần 1: 9 pass · 1 fail · 1 quan sát → **Lần 2 (sau sửa): 10 pass · 0 fail · 1 quan sát** |
| Defect | **DEF-01 (High):** server không khởi động lại được sau khi slot mẫu được đặt lại (CR-03 / HT-GAP-01) — ✅ **đã sửa và xác minh 03/12/2026** |
| Hồi quy | `npm test` 66/66 · `npm run test:qa` 8/8 · lint 0 |
| QA Assessment | **Ready for Next Stage** — AI khuyến nghị, Trần Minh Vương (QA) quyết định 03/12/2026 |

## Nội dung thư mục

| Bước | Tệp | Nội dung |
|---|---|---|
| 1 | [`qa-context.md`](qa-context.md) | Phạm vi, thành phần, BR/AC cần xác minh, rủi ro, chiến lược kiểm thử |
| 2 | [`test-execution-report.md`](test-execution-report.md) | 11 kịch bản, kết quả Pass/Fail, defect, AC đã xác minh, phần chưa kiểm |
| 3 | [`test-analysis-report.md`](test-analysis-report.md) | Mức ảnh hưởng, nguyên nhân gốc, hướng sửa, regression tests |
| 4 | [`qa-assessment.md`](qa-assessment.md) | Đối chiếu AC/BR, rủi ro còn lại, khuyến nghị Release Readiness |
| — | [`presentation-qa-5phut.html`](presentation-qa-5phut.html) | Slide trình bày 5 phút theo khung WB-3: QA Strategy · Findings · Human–AI · Assessment |
| — | `assets/` | Ảnh E2E trên UI |
| — | [`tests/qa/waitlist.qa.test.js`](../../../tests/qa/waitlist.qa.test.js) | Test source tự động |

## Cách chạy

```bash
docker compose up db -d
export DATABASE_URL="postgres://medbook:medbook@localhost:55432/medbook"
npm run test:qa     # 8 kịch bản, ~30 s — 8/8 pass
```

## Phê duyệt (👤)

| Người | Đã quyết định / xác nhận | Vị trí |
|---|---|---|
| Trần Minh Vương (QA) | Phạm vi & chiến lược kiểm thử (Integration + API + E2E UI); kết quả thực thi; DEF-01 là defect thật mức High; **Release Readiness: Ready for Next Stage** | `qa-context.md` Human Review · `test-execution-report.md` Human Review · `test-analysis-report.md` Human Decision · `qa-assessment.md` Human Decision |
| Nguyễn Hòa Khiêm (PO) | OI-1: **sửa DEF-01 ngay**; OI-2: giữ OBS-01 làm nợ kỹ thuật; OI-3 (spec chính thức) còn mở — Khiêm phụ trách | `test-analysis-report.md` §6, Human Decision · `qa-assessment.md` Human Decision |
| Vũ Thành Huy (DEV) | Nguyên nhân gốc và hướng sửa DEF-01; ước lượng S, đã sửa | `test-analysis-report.md` Human Decision · `qa-assessment.md` Human Decision · `../activity1-dev/coding-log.md` "Fix DEF-01" |

Ngày: 03/12/2026.
