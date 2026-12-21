# Golden Break 3D Zone

An independent 3D experience prototype for Golden Break Capital, inspired by immersive agent/workspace experiences such as hannn.my.id/agents.

## Project status
- Versi 0.10.0: kantor 3D interaktif (10 ruangan, 6 workstation agent, NPC dengan jadwal acak, pintu animasi), layar live TradingView / YouTube lewat CSS3D, Portfolio Wall 3D, serta panel Live Portfolio dengan riwayat signal (ringkasan akun MT5 via `/api/portfolio`).
- Chat agent masih **demo lokal** dengan jawaban tetap. Tidak ada AI, autentikasi, atau data member yang terhubung.
- Typecheck dan build produksi lolos (Node 22). QA browser manual (Chrome/Edge, tablet, mobile) masih perlu dilakukan; lihat `TESTING-CHECKLIST.md`.
- Deployment pengujian: https://3d-testing-lab.vercel.app (Vercel, Root Directory `./`).
- Repository ini independen dari aplikasi Mystery Gacha.

## Local development
Run these commands from the repository root:

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

Production verification:

```bash
npm run typecheck
npm run build
npm start
```

## Documentation
- [Dokumentasi teknis lengkap / handoff Claude](./DOKUMENTASI.md)
- [Project scope](./PROJECT-SCOPE.md)
- [Design system](./DESIGN-SYSTEM.md)
- [Architecture](./ARCHITECTURE.md)
- [Development roadmap](./DEVELOPMENT-ROADMAP.md)
- [Testing checklist](./TESTING-CHECKLIST.md)
- [Changelog](./CHANGELOG.md)
- [Skills](./skills/)

## Deployment
Hubungkan repository ke project Vercel dengan Root Directory `./` (root repository) dan branch `main`. Environment variable (lihat `.env.local.example`): `YOUTUBE_API_KEY` (YouTube TV), `GBC_LIVE_PORTFOLIO_URL` (override sumber portfolio, https), `MG_BASE_URL` dan `NEXT_PUBLIC_MG_SITE_URL` (Golden Break Hub), serta `NEXT_PUBLIC_FIREBASE_*` untuk login. Login harus memakai project Firebase yang sama dengan Mystery Gacha dan domain web 3D harus didaftarkan di Authorized domains.

## Repository boundary
This repository contains only the standalone Golden Break 3D Zone project. Do not add Mystery Gacha production files, credentials, API keys, or private user data.
