# Quickstart — Danh sách chờ

```bash
docker compose up db -d
export DATABASE_URL="postgres://medbook:medbook@localhost:55432/medbook"
npm ci && npm run db:migrate && npm run db:seed
npm test && npm run lint
npm start   # http://localhost:4300 — mật khẩu demo123
```

Biến môi trường mới: `OFFER_TTL_MINUTES=15`, `OFFER_MIN_LEAD_MINUTES=30`, `OFFER_SWEEP_INTERVAL_SECONDS=15`, `APP_TIMEZONE=Asia/Ho_Chi_Minh`, `OFFER_ENGINE_ENABLED=true`.

## Kịch bản kiểm tra thủ công
1. `mai.staff@` → Lịch làm việc: tạo slot Tim mạch (BS. Phạm Mạnh Hùng) ngày mai.
2. `mai.staff@` → Danh sách chờ: thêm `Nguyễn Minh An`, Tim mạch, mức `urgent`.
3. `linh@` → đặt slot vừa tạo → Hủy.
4. `an@` → thẻ "Lời mời khám" có đếm ngược → Chấp nhận → thấy lịch ở "Lịch của tôi".
5. `mai.staff@` → bảng lời mời: `accepted`; bảng sự kiện: `cancel → offered`.
