# Golden Break Capital — 3D Trading World

Aplikasi web 3D interaktif Golden Break Capital, dibangun dengan Next.js App Router, React, TypeScript, Three.js, dan React Three Fiber.

## Status versi 0.10.0

Versi ini menggabungkan virtual trading office 3D dengan Golden Break Hub (Mystery Gacha) dan live portfolio MT5.

- Dunia kantor 3D: 10 ruangan, workstation, NPC, pintu animasi, monitor market, YouTube TV, dan Portfolio Wall.
- Workspace agent: Market Intelligence, Research, Strategy, Risk Management, Education, dan Trading Lounge. Chat agent masih demo lokal; belum terhubung ke model AI.
- Live portfolio: proxy server ke endpoint publik Golden Break Hub, polling berkala, statistik, pair, MTF, dan riwayat yang tersedia dari upstream.
- Golden Break Hub: event, partner, misi, paket gacha, check-in, notifikasi, akun/login Google, dan signals yang aksesnya tetap divalidasi oleh API Mystery Gacha.
- API YouTube: pencarian video dilakukan server-side agar API key tidak dikirim ke browser.

## Repository dan deployment

- Repository: https://github.com/farid-store/3d-testing-lab
- Aplikasi web 3D: https://3d-testing-lab.vercel.app
- Backend/member hub: https://golden-break-capital.vercel.app
- Root Directory Vercel: `./`
- Production branch: `main`

Aplikasi ini merupakan frontend web 3D terpisah, tetapi **terintegrasi dengan backend Mystery Gacha/Golden Break Hub** melalui route proxy `/api/mg/*`. Data, saldo kredit, level member, validasi gacha, dan izin signals tetap menjadi tanggung jawab backend Mystery Gacha. Jangan memindahkan rahasia backend ke client.

## Persiapan lokal

Gunakan Node.js 24.12.0 atau versi 24.x yang kompatibel dengan dependency Firebase pada lockfile.

```bash
npm ci
cp .env.local.example .env.local
npm run dev
```

Buka http://localhost:3000.

Verifikasi sebelum deployment:

```bash
npm run typecheck
npm run build
npm start
```

## Environment variables

Atur di Vercel Project Settings → Environment Variables:

| Variable | Kegunaan |
|---|---|
| `YOUTUBE_API_KEY` | YouTube Data API v3, hanya server-side; dipakai untuk pencarian YouTube. |
| `GBC_LIVE_PORTFOLIO_URL` | Opsional: override endpoint snapshot portfolio; harus HTTPS. |
| `MG_BASE_URL` | Opsional: origin backend Mystery Gacha; harus HTTPS. Default mengarah ke Golden Break Hub production. |
| `NEXT_PUBLIC_MG_SITE_URL` | URL halaman Golden Break Hub untuk tautan keluar. |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Firebase Web API key dari project yang sama dengan Mystery Gacha. |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | Firebase Auth domain. |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Firebase project ID. |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | Firebase Web App ID. |

Firebase Auth wajib menggunakan project yang sama dengan Mystery Gacha. Tambahkan domain deployment 3D ke Firebase Authentication → Authorized domains. Variabel `NEXT_PUBLIC_*` memang tersedia pada bundle browser; jangan pernah menaruh service-account key, private key, atau token admin di sana.

## Dokumentasi

- [Arsitektur](./ARCHITECTURE.md)
- [Dokumentasi teknis / handoff](./DOKUMENTASI.md)
- [Sumber data Mystery Gacha](./docs/data-source-mystery-gacha.md)
- [Scope proyek](./PROJECT-SCOPE.md)
- [Design system](./DESIGN-SYSTEM.md)
- [Roadmap](./DEVELOPMENT-ROADMAP.md)
- [Checklist pengujian](./TESTING-CHECKLIST.md)
- [Changelog](./CHANGELOG.md)
- [Panduan skills](./skills/)
- [Live office displays: monitor, calendar, YouTube/Bilibili/HLS](./docs/live-office-displays.md)

## Batasan dan keamanan integrasi

- Browser hanya memanggil route internal Next.js. `/api/mg/*` meneruskan request ke backend melalui allowlist endpoint.
- Jangan menambah endpoint proxy secara bebas; pastikan endpoint, metode, autentikasi, dan batas ukuran request ditinjau.
- Backend Mystery Gacha adalah sumber kebenaran untuk autentikasi, level, saldo, hadiah, gacha, dan izin data sensitif.
- Endpoint portfolio publik hanya boleh mengirim data showcase yang memang aman untuk publik. Jangan menampilkan detail posisi gated tanpa autentikasi dan otorisasi server.
- Jangan commit `.env.local`, API key, Firebase service account, token, atau data akun pribadi.
- Fitur AI agent masih prototype lokal dan tidak boleh dipromosikan sebagai AI live sebelum provider dan kontrol keamanan benar-benar diintegrasikan.
