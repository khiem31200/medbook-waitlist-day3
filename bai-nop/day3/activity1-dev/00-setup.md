# Bước 0 — Thiết lập môi trường & Specification Package

> **Ngày:** 2026-12-02 · **Repo:** `D:\pro-sto\medbook-waitlist-day3` (repo riêng của nhóm, nhánh `feature/waitlist`)

## 0.1 Nguồn đầu vào

| Mục | Tình trạng | Xử lý |
|---|---|---|
| Codebase MedBook | Clone từ repo khóa học `session_3_activity_1/medbook-day3-activity1-dev` | Tách thành repo git riêng `medbook-waitlist-day3` để chia sẻ cho nhóm |
| Dotfile `.eslintrc.json`, `.gitignore`, `.dockerignore`, `.env.example` | **Thiếu** trong bản clone ⇒ `npm run lint` báo "ESLint couldn't find a configuration file" | Lấy lại từ repo Buổi 2 (`medbook-speckit-hocvien/medbook/`), cùng codebase (`diff -rq src` không khác) |
| Bài Buổi 2 | `medbook/bai-nop/day2/` (6 tài liệu yêu cầu + 10 tài liệu kiến trúc `day_2_2/`) | Copy vào `bai-nop/day2/` |
| Spec-Kit (`.specify/`, `specs/001-waiting-list/`) | **Chưa có**: Buổi 2 làm theo dạng tài liệu tự do; máy chưa cài `specify` CLI (không có `uv`) | Làm **Phụ lục A** (fast-track), dựng tay theo cấu trúc Spec-Kit từ tài liệu Buổi 2 |

## 0.2 Phụ lục A — Specification Package đã tạo

| Bước | Tệp | Nguồn chính |
|---|---|---|
| A.1 Constitution | `.specify/memory/constitution.md` (v1.0.0, đủ 8 nguyên tắc I–VIII) | `context/boi-canh-chung/10-nguyen-tac-va-rang-buoc.md` |
| A.2 Specify | `specs/001-waiting-list/spec.md`: 3 user story P1/P2/P3, 45 AC theo Given-When-Then (giữ mã AC Buổi 2), FR-001…018, BR-01…12 | `UserStories.md`, `AcceptanceCriteria.md`, `BusinessRules.md` |
| A.3 Clarify | Mục `## Clarifications` trong spec: 30 câu Q01–Q30 đã có quyết định (không còn `[NEEDS CLARIFICATION]`) | `RequirementClarificationLog.md` + DA-01…DA-11 (`04-ComponentDesign.md`) |
| A.4 Plan | `plan.md`, `research.md` (ma trận 3 phương án), `data-model.md`, `contracts/api.md`, `quickstart.md` | `day_2_2/02…08` |
| A.5 Checklist | `checklists/requirements.md`: 30 mục, chưa tick, chờ Bước 2.1 | Các khu vực rủi ro: lựa chọn ứng viên, vòng đời lời mời, đồng thời, thông báo, quyền sở hữu |

> ⚠️ Các câu Q còn `Open` ở Buổi 2 được chốt theo phương án mặc định trong thiết kế Buổi 2 (DA-xx). **Nhóm phải xác nhận** ở Bước 2.2.

## 0.3 Baseline

```text
docker compose up db -d                       → container medbook-waitlist-day3-db-1 (cổng 55432)
export DATABASE_URL=postgres://medbook:medbook@localhost:55432/medbook
npm ci && npm run db:migrate && npm run db:seed
npm test   → tests 14 · pass 14 · fail 0
npm run lint → 0 lỗi (sau khi bổ sung .eslintrc.json)
```

Node v26.13.1 (constitution yêu cầu ≥ 20). PostgreSQL 16 (Docker).

## 👤 Kiểm tra đầu vào

- [x] `specs/001-waiting-list/spec.md` không còn `[NEEDS CLARIFICATION]`
- [x] Có `plan.md`, `data-model.md`, `contracts/`, `checklists/`, `.specify/memory/constitution.md`
- [x] Baseline 14/14 test, lint sạch
- [x] Nhóm xác nhận dùng repo `medbook-waitlist-day3` và đã tạo remote GitHub: `git remote add origin <url>`

**Xác nhận:** Nguyễn Hòa Khiêm (PO) — 02/12/2026
