# TBS Math Universe (K1–K12 · GDPT 2018 & CV 7991)

Hệ sinh thái Toán học Toàn diện hợp nhất 100% tính năng từ 5 ứng dụng: `BANKQ-HUNGDT`, `tbs-stex-studio-v2`, `CHAM DIEM WEB`, `DTH STUDIO`, và `VUI_HOC_TOAN_TBS`.

## Trạng thái hiện tại: Giai đoạn 0 (Nền tảng, Bảo mật & Di trú dữ liệu)
- **Single Firebase Project:** `tpn123-cb59c` (gói Spark miễn phí + Kiến trúc lưu trữ 4 tầng).
- **Zero Hardcoded Secrets & Hardened Rules:** `firestore.rules` (tách `invites` bảo mật, chống leo thang `/user_roles`) và `database.rules.json` (tách `public_exam` & `answer_key`).
- **Migrated Layer-2 Static CDN Data:** 1.285 câu hỏi BankQ + 105 chương / 385 bài học KNTT K1–K12 chuẩn `tbs-question/v4` tại `public/data/`.
- **Design System 3 Theme & 6 Phân khu:** Academic Light · Studio Dark · Arena LED, Command Palette (`Ctrl+K`), PWA Offline-first (0% CDN runtime).

## Lệnh chạy cục bộ
```powershell
npm install
npm run migrate:bankq
npm run typecheck
npm test
npm run build
npm run dev
```
