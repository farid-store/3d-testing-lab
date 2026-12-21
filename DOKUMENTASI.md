# DOKUMENTASI TEKNIS — GOLDEN BREAK CAPITAL 3D TRADING WORLD

Dokumen handoff untuk audit, pengembangan, dan deployment. **Source code pada branch/commit yang sedang diperiksa adalah sumber kebenaran.** Dokumen ini menjelaskan versi 0.10.0 yang diimpor dari arsip proyek; status build, deployment, Firebase, dan browser harus tetap dibuktikan lewat pemeriksaan aktual.

## 1. Identitas proyek

| Item | Nilai |
|---|---|
| Repository | https://github.com/farid-store/3d-testing-lab |
| Website 3D | https://3d-testing-lab.vercel.app |
| Backend Golden Break Hub / Mystery Gacha | https://golden-break-capital.vercel.app |
| Framework | Next.js 15 App Router |
| UI | React 19 + TypeScript |
| 3D | Three.js 0.170 + React Three Fiber 9 |
| Package manager | npm |
| Deployment | Vercel, Root Directory `./`, production branch `main` |

Aplikasi 3D adalah frontend/deployment terpisah, tetapi terintegrasi dengan backend Mystery Gacha. Backend Mystery Gacha tidak dipindahkan ke repository ini dan tetap menjadi sumber kebenaran untuk akun member, level, kredit, gacha, hadiah, notifikasi, serta akses signals.

## 2. Fitur versi 0.10.0

- Virtual office 3D dengan ruangan, workstation, NPC, pintu animasi, furnitur, monitor, dan kamera orbit.
- Enam workspace: Market Intelligence, Research, Strategy, Risk Management, Education, Trading Lounge.
- Monitor live menggunakan CSS3D bridge untuk TradingView/YouTube dan React root terisolasi untuk Portfolio Wall.
- Live portfolio: ringkasan akun MT5, statistik, top pairs, MTF, dan trade history jika upstream menyediakannya.
- Golden Break Hub: Events, Partner, Misi, Gacha, Signals, Notifikasi, Akun.
- Login Google melalui Firebase Auth; harus memakai project Firebase yang sama dengan backend Mystery Gacha.
- YouTube search melalui route server-side.

**Batasan yang diketahui:** agent chat masih demo lokal dengan jawaban tetap. Fitur login dan transaksi Gacha memerlukan uji end-to-end memakai konfigurasi Firebase/backend sebenarnya. Jangan mengklaim semua fitur live sebelum tes produksi dilakukan.

## 3. Peta source code

```text
app/
  page.tsx                         homepage dan state navigasi
  layout.tsx                       root layout dan metadata
  globals.css                      style aplikasi
  api/
    portfolio/route.ts              proxy + sanitasi snapshot MT5
    youtube/search/route.ts          server-side YouTube Data API
    mg/[...path]/route.ts            proxy allowlist ke backend Mystery Gacha
components/
  WorldCanvas.tsx                   root React Three Fiber scene
  AgentChatDemo.tsx                 chat demo lokal
  PortfolioPanel.tsx                panel portfolio dan riwayat trade
  usePortfolio.ts                   polling data portfolio
  hub/
    HubPanel.tsx                     panel 7 tab Golden Break Hub
    useHub.ts                        data fetch, Firebase Auth, actions
    types.ts                         kontrak data dan tipe panel
  world/
    Office.tsx                       susunan ruangan dan objek 3D
    Characters.tsx                   NPC dan animasi
    Hud.tsx                           kontrol scene dan interaksi
    context.tsx                      state/context dunia dan portfolio
    cssLayer.tsx                     CSS3D renderer dan DOM screen mount
    PortfolioWallScreen.tsx          tampilan portfolio pada monitor 3D
    boards.tsx                       papan event, misi, partner, signals
    layout.ts                        denah, pintu, navigasi, posisi
    markets.ts                       simbol dan konfigurasi monitor
    materials.ts                     material dan helper visual
    parts.tsx                        komponen geometri reusable
    screens.ts                       layar dan updater texture
lib/
  firebaseClient.ts                  lazy Firebase Auth client
  links.ts                           URL Golden Break Hub
docs/
  data-source-mystery-gacha.md       sumber data dan batas akses
  3d-office-integration.md           integrasi scene
  live-office-displays.md            live displays
skills/                              panduan design, performance, Three.js, interaction
```

## 4. Arsitektur 3D

`app/page.tsx` merender shell homepage dan `WorldCanvas`. Scene 3D berjalan di client melalui React Three Fiber. Komponen di dalam Canvas memakai `WorldCtx.Provider`; context dari luar Canvas tidak otomatis menembus batas R3F.

Layar monitor live menggunakan dua lapisan:
1. WebGL canvas untuk geometri, bezel, furnitur, dan scene.
2. CSS3DRenderer untuk iframe/widget/DOM pada posisi fisik layar.

Bezel opaque harus berada di belakang bidang layar transparan. Jika rangka lebih dekat ke kamera dibanding bidang layar, rangka dapat menutupi konten CSS3D. Portfolio Wall menggunakan React root tersendiri dan menerima data lewat props, bukan R3F context.

## 5. Alur data portfolio MT5

```text
Golden Break Hub /api/admin/live-portofolio
  -> app/api/portfolio/route.ts
  -> sanitasi payload / PortfolioSnapshot
  -> components/usePortfolio.ts
  -> PortfolioPanel + PortfolioWallScreen
```

Polling berjalan setiap 30 detik, dijeda saat tab tidak terlihat, dan data terakhir dipertahankan jika refresh gagal. Route memakai `GBC_LIVE_PORTFOLIO_URL` jika valid HTTPS, atau endpoint default Golden Break Hub.

Snapshot publik dapat memuat balance, equity, floating P/L, guard, status EA, statistik, top pairs, MTF, dan trade terbaru sesuai payload upstream. Riwayat signal bersifat opsional. Jika upstream tidak mengirim data, UI harus menyatakan data tidak tersedia, bukan membuat angka simulasi.

Jangan menambahkan detail posisi/sinyal yang digate ke DTO publik. Detail sensitif harus melalui endpoint backend yang memverifikasi Firebase token dan level di server.

## 6. Alur integrasi Mystery Gacha

```text
HubPanel / useHub / 3D boards
  -> same-origin /api/mg/*
  -> backend Mystery Gacha (fixed HTTPS origin)
  -> backend checks token, level, credits, reward, and business rules
```

Route `app/api/mg/[...path]/route.ts` membatasi:
- Host tujuan tetap; override `MG_BASE_URL` hanya diterima bila HTTPS.
- Path dan HTTP method menggunakan allowlist.
- Firebase ID token diteruskan sebagai `Authorization: Bearer`.
- Cookie browser tidak diteruskan.
- POST dibatasi ukuran body dan memiliki rate-limit in-memory best-effort.
- Request memiliki timeout; sebagian GET publik memiliki cache singkat.

**Penting:** rate-limit in-memory bukan kontrol keamanan utama dan dapat berbeda antar-instance/serverless. Semua keputusan akses, level, saldo, hadiah, transaksi, dan validasi harus tetap diperiksa oleh backend. Jangan menambah path proxy tanpa memeriksa kontrak API, autentikasi, metode, response, caching, dan penyalahgunaan.

### Panel dan level akses
- Events, Partner, Misi, dan daftar paket Gacha: data publik sesuai backend.
- Gacha pull, check-in, akun, dan notifikasi: memerlukan login sesuai endpoint backend.
- Signals berjalan: backend memverifikasi level Verified/VIP; UI hanya mencerminkan hasil backend dan bukan otoritas akses.
- Member/level/credits yang ditampilkan berasal dari respons backend; jangan mengubahnya sebagai keputusan client.

## 7. Firebase Auth

`lib/firebaseClient.ts` memuat Firebase Auth secara dinamis. Konfigurasi memakai:
- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`

Gunakan Firebase project yang sama dengan Mystery Gacha, lalu tambahkan domain 3D pada Firebase Console → Authentication → Settings → Authorized domains. Nilai `NEXT_PUBLIC_*` akan tersedia pada browser; jangan memasukkan service-account key, admin secret, atau token pribadi.

## 8. Environment variables

| Variable | Keterangan |
|---|---|
| `YOUTUBE_API_KEY` | YouTube Data API v3, server-side only. |
| `GBC_LIVE_PORTFOLIO_URL` | Override endpoint portfolio; harus HTTPS. |
| `MG_BASE_URL` | Override origin backend Mystery Gacha; harus HTTPS. |
| `NEXT_PUBLIC_MG_SITE_URL` | URL untuk tautan keluar ke Golden Break Hub. |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Firebase web API key. |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | Firebase Auth domain. |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Firebase project ID. |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | Firebase Web App ID. |

Lihat `.env.local.example`. Jangan commit `.env.local`.

## 9. Development dan deployment

Gunakan Node.js 24.12.0 / Node 24.x yang kompatibel dengan lockfile Firebase.

```bash
npm ci
cp .env.local.example .env.local
npm run dev
npm run typecheck
npm run build
npm start
```

Vercel harus menggunakan Root Directory `./` dan branch `main`. Set environment variables pada environment Vercel yang sesuai. Setelah deploy, uji halaman, API, login, panel Hub, portfolio, dan semua live screens.

## 10. Kriteria selesai

Pekerjaan tidak dianggap selesai hanya karena file sudah masuk Git atau build berhasil. Minimal:
1. Diff terhadap `main` sudah diaudit.
2. `npm ci`, typecheck, dan production build sukses untuk commit yang sama.
3. Tidak ada secret atau data pribadi yang ikut ter-commit.
4. Browser smoke test desktop/mobile selesai.
5. Endpoint publik, login Firebase, level, Gacha, notifikasi, dan signals diuji dengan akun yang sesuai.
6. Deployment Vercel menunjuk ke commit yang telah diverifikasi.

Lihat `TESTING-CHECKLIST.md` untuk checklist rinci.
