# Development Quality Gate — Danh sách chờ (Bước 6.3)

> AI kiểm checklist, thu thập bằng chứng **mới chạy** (2026-12-02, commit cuối nhánh `feature/waitlist`) và **đề xuất**; **Tech Lead / người phê duyệt quyết định**. Nguyên tắc: không kết luận PASS khi thiếu bằng chứng.
> *Ghi chú:* 7 tiêu chí dưới đây theo khung "Quality Checklist" của slide "Development Quality Gate" (tên tiêu chí diễn đạt lại — nhóm đối chiếu với slide).

## 1. Bằng chứng mới nhất

```text
npm test        → tests 64 · pass 64 · fail 0      (14 cũ + 50 mới)
npm run lint    → 0 lỗi
coverage        → all files 87,98% line · 83,72% branch · offerService.js 96,21% · waitlistService.js 94,44%
git diff main -- package.json   → chỉ đổi script "test" (thêm --test-concurrency=1); dependencies không đổi
git diff main -- tests/api.test.js → 0 dòng (14 test cũ nguyên vẹn)
```

## 2. Quality Checklist

| # | Tiêu chí | Đánh giá | Bằng chứng |
|---|---|:-:|---|
| 1 | **Đáp ứng yêu cầu & tiêu chí chấp nhận** (mọi task trong phạm vi xong, mọi AC có kết quả) | ✅ Met | `tasks.md` 42/42 `[X]`; 49/49 AC có test xanh (`unit-test-report.md` §2); E2E quickstart trên server thật (`coding-log.md` Batch 3); `06-converge-report.md`: không còn thiếu sót trong phạm vi |
| 2 | **Unit test đạt** | ✅ Met | 64/64 pass, ổn định ≥ 3 lần; 5 test đồng thời (AC-06.4, 02.7, 02.12, 07.6, 07.7) |
| 3 | **Độ bao phủ kiểm thử** | ✅ Met *(với ghi chú)* | 87,98% dòng toàn repo; module mới ≥ 94% trừ `offerSweeper.js` 57,5% (`start()` timer — kiểm bằng E2E, CR-09) |
| 4 | **Code review hoàn tất, không còn lỗi Critical chưa xử lý** | ✅ Met | `review-report.md`: 10 phát hiện; CR-01 (Major) & CR-02 (Minor) đã sửa + test; còn lại TECH DEBT có ghi nhận |
| 5 | **Tuân thủ chuẩn code & kiến trúc** (lint, constitution I–VIII) | ✅ Met | lint 0; review §1 đối chiếu I–VIII ✅; không service→service; SQL tham số hóa |
| 6 | **Bảo mật** (SQL injection, quyền sở hữu, lộ lỗi) | ✅ Met *(với ghi chú)* | `review-report.md` §3: không SQLi, sở hữu kiểm ở service (AC-02.8, 07.10), lỗi DB của code mới đã map tiếng Việt. Ghi chú: CR-04 (riêng tư `/api/patients`), CR-05 (dò id) — TECH DEBT chờ quyết định |
| 7 | **Tài liệu & bàn giao** (API, handoff, không phá hợp đồng/không thêm dependency) | ✅ Met | `api-specification.md`, `development-handoff.md`, `MEDBOOK.md`; 16 endpoint cũ không đổi hợp đồng; không thêm dependency |

## 3. Thiếu sót / rủi ro còn lại (không chặn gate)

| ID | Nội dung | Đề xuất |
|---|---|---|
| CR-03 | Seed có thể làm crash khi khởi động lại sau khi slot mẫu 2 được lấp qua lời mời (HT-GAP-01) | Đưa vào sprint kế; QA lưu ý (`development-handoff.md` §6) |
| CR-04 | Riêng tư danh sách bệnh nhân | Cần quyết định chính sách (Q24) |
| P1 | Các quyết định Clarifications (DA-xx) và cột Decision của review được AI **đề xuất** trong phiên chạy liên tục | ✅ Đã xác nhận: Clarifications — Nguyễn Hòa Khiêm (PO) (`02-checklist-review.md`); Decision — Vũ Thành Huy (DEV) / Nguyễn Hòa Khiêm (PO) (`review-report.md` §9) |

## 4. Đề xuất của AI

**PASS (có điều kiện)** — mọi tiêu chí có bằng chứng "Met". Điều kiện: nhóm xác nhận các mục 👤 còn trống (Team decision trong `task-plan.md`, phê duyệt `development-context.md`, Developer decisions trong `coding-log.md`, Decision trong `review-report.md`, Accept results trong `unit-test-report.md`). Nếu nhóm không chấp nhận CR-03 là TECH DEBT ⇒ **FAIL**, quay lại Bước 5.2 sửa seed.

## 5. Final decision (Human) 👤

**Quyết định: PASS – Ready for QA** — ngày 02/12/2026

| Người phê duyệt | Nội dung |
|---|---|
| **Trần Minh Vương** (QA — kiểm soát đầu ra) | **Quyết định cuối cùng: PASS – Ready for QA.** Lý do: 7/7 tiêu chí có bằng chứng "Met" — 42/42 task, 49/49 AC có test, 64/64 test pass, lint 0, coverage 87,98%, 0 dependency mới, 14 test cũ không đổi; review xong, lỗi Major về nghiệp vụ (CR-01) đã sửa và có test hồi quy, không có phát hiện Critical. Điều kiện kèm theo: ở Hoạt động 2 kiểm kỹ khởi động lại server (CR-03) và sweeper chạy thật (CR-09) |
| **Nguyễn Hòa Khiêm** (PO) | Chấp nhận rủi ro nghiệp vụ còn lại làm nợ kỹ thuật: CR-03 (seed có thể làm crash khi khởi động lại — HT-GAP-01), CR-04 (danh sách bệnh nhân cho staff — chờ chính sách Q24). Xác nhận phạm vi bàn giao US1 + US2 + US3 |
| **Vũ Thành Huy** (DEV) | Xác nhận code và các bản sửa từ review (CR-01, CR-02); chấp nhận CR-06…CR-09 làm nợ kỹ thuật; từ chối CR-05 (giữ 403 theo spec AC-02.8). Danh sách nợ kỹ thuật ghi trong `development-handoff.md` §6 |

---

## 6. Tổng kết Hoạt động 1 (slide "Activity 1 – Summary") — AI gợi ý, nhóm chỉnh

1. **Development Context còn thiếu gì khiến AI sai?** Context mô tả thứ tự khóa slot → lời mời → mục chờ nhưng **không nói rõ** trường hợp một mục chờ giữ nhiều lời mời (DA-07). Hệ quả: AI sinh `accept` cho phép một mục chờ ra hai lịch (CR-01), và thứ tự khóa ban đầu bị deadlock. Context cũng không cảnh báo `pg` trả cột `date` thành JS `Date` (R1).
2. **Coding Plan ngăn sinh code thừa ở đâu?** Chia 3 đợt với phạm vi rõ: Đợt 1 không đụng UI/route bệnh nhân; Analyze (A4) phát hiện route decline nằm sai đợt **trước** khi code. Ràng buộc "không tạo task ngoài tasks.md" giữ UI tối thiểu, không sinh SMS/email.
3. **Review phát hiện lỗi nào mà test không bắt được?** CR-01 — cả 62 test đều xanh nhưng một mục chờ vẫn sinh được hai lịch hẹn. CR-02 (giờ UTC trên UI) — chỉ thấy khi xem UI thật.
4. **Test nào phát hiện lỗi sớm?** Test đồng thời AC-02.12 phát hiện deadlock (500) trong chính bản sửa CR-01. Test đối chứng múi giờ AC-01.9 chặn trước lỗi so sánh UTC. Lần chạy đầu `npm test` lộ deadlock giữa hai tệp test chạy song song.
5. **Quality Gate có ngăn việc gì không?** Gate yêu cầu bằng chứng mới nên phát hiện `unit-test-report.md` lệch số test sau Bước 5 (48 → 50) và nhãn UI `withdrawn` còn thiếu (converge G3) — cả hai đã sửa trước khi đề xuất PASS. CR-03 được nêu là điều kiện có thể FAIL.
6. **Prompt nào phải viết lại nhiều nhất / thiếu mục nào trong khung 1.4?** Prompt sửa CR-01: lần đầu thiếu mục **(4) Ràng buộc** về thứ tự khóa và **(6) Điểm dừng** "chạy test đồng thời nhiều vòng trước khi dừng", nên bản sửa đầu gây deadlock.

---

## 7. Cập nhật sau Activity 2 (03/12/2026)

Quyết định §5 (02/12/2026) giữ nguyên làm biên bản. Sau đó QA tái hiện CR-03 thành **DEF-01 (High)** và nhóm quyết định sửa: **DEF-01 / CR-03 đã sửa ngày 03/12/2026** (T043–T044, FR-019, AC-07.12). Ngoại lệ CR-03 trong §5 **không còn cần thiết**. Bằng chứng mới: `npm test` 66/66 · `npm run test:qa` 8/8 · lint 0.
