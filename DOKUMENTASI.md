# DOKUMENTASI PROJECT — GOLDEN BREAK CAPITAL 3D TESTING LAB

> Dokumen handoff teknis untuk audit, debugging, dan pengembangan lanjutan bersama Claude atau engineer lain.
> **Sumber kebenaran:** source code pada branch `main`. Dokumen ini mencatat kondisi repository pada commit `23fc3ab9a62d4b4e7022ee11a7b627143f69ae59` (19 Desember 2026). Selalu cek HEAD terbaru sebelum mengedit.

## 1. Identitas dan status project

| Item | Nilai |
|---|---|
| Repository | [farid-store/3d-testing-lab](https://github.com/farid-store/3d-testing-lab) |
| Branch kerja utama | `main` |
| Website yang digunakan untuk pengecekan | https://3d-testing-lab.vercel.app |
| Framework | Next.js 15 App Router |
| UI | React 19 + TypeScript |
| 3D | Three.js 0.170 + React Three Fiber 9 + Drei |
| Package manager yang dipakai workflow | npm |
| Runtime CI | Node.js 22 |
| Scope | Aplikasi 3D Golden Break Capital yang berdiri sendiri |

Project ini terpisah dari repository Mystery Gacha. Jangan memindahkan, mengubah, atau mengintegrasikan kode Mystery Gacha kecuali diminta secara eksplisit.

### Status verifikasi saat dokumen dibuat

- Website pernah dibuka dan diperiksa melalui browser; screenshot terakhir menunjukkan dunia 3D tampil, tetapi Portfolio Wall besar masih hitam/kosong.
- Commit terakhir yang diketahui adalah `23fc3ab` (`Restore isolated React rendering for portfolio wall`).
- Status runtime portfolio setelah commit tersebut **belum terverifikasi berhasil**.
- Jangan menyimpulkan bahwa deployment/build sukses hanya dari keberadaan commit. Periksa deployment Vercel terbaru dan browser console.
- README sebelumnya menyebut belum ada deployment. Itu merupakan dokumentasi lama yang tidak sinkron dengan website yang sekarang digunakan. URL di atas adalah URL yang dipakai untuk pengujian, bukan bukti bahwa semua fitur telah lolos QA.

## 2. Tujuan produk dan pengalaman

Membangun virtual trading office 3D dengan identitas Golden Break Capital. Pengguna dapat menjelajahi ruangan, workstation, monitor market, dan area kerja.

Area/konsep utama:
1. Lobby / command hub.
2. Trading floor dan workstation.
3. Market Intelligence.
4. Research.
5. Strategy.
6. Risk Management.
7. Education.
8. Meeting room.
9. Trading Lounge.
10. Media room / YouTube TV.
11. Portfolio Wall Monitor.

Enam profil workspace/agent di homepage:
- Market Intelligence — Market Analyst.
- Research — Research Analyst.
- Strategy — Strategy Assistant.
- Risk Management — Risk Manager.
- Education — Trading Educator.
- Trading Lounge — Community Host.

Beberapa respons chat masih berupa demo lokal. Jangan mengklaim AI agent, autentikasi, data member, atau semua market feed telah terhubung bila belum ada implementasi dan bukti aktual.

## 3. Struktur repository aktual

Struktur berikut diambil dari Git tree branch `main` pada commit yang disebut di atas. Ini adalah daftar file project yang terlihat di tree tersebut; bukan daftar dependency internal di `node_modules`.

```text
3d-testing-lab/
├── .env.local.example
├── .github/
│   └── workflows/
│       └── validate-office-enhancements.yml
├── ARCHITECTURE.md
├── CHANGELOG.md
├── DESIGN-SYSTEM.md
├── DEVELOPMENT-ROADMAP.md
├── DOKUMENTASI.md
├── PROJECT-SCOPE.md
├── README.md
├── TESTING-CHECKLIST.md
├── app/
│   ├── api/
│   │   ├── portfolio/
│   │   │   └── route.ts
│   │   └── youtube/
│   │       └── search/
│   │           └── route.ts
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── AgentChatDemo.tsx
│   ├── WorldCanvas.tsx
│   └── world/
│       ├── Characters.tsx
│       ├── Hud.tsx
│       ├── Office.tsx
│       ├── PortfolioWallScreen.tsx
│       ├── context.tsx
│       ├── cssLayer.tsx
│       ├── layout.ts
│       ├── markets.ts
│       ├── materials.ts
│       ├── parts.tsx
│       └── screens.ts
├── docs/
│   ├── 3d-office-integration.md
│   └── live-office-displays.md
├── skills/
│   ├── interaction-system.md
│   ├── performance-optimization.md
│   ├── threejs-development.md
│   └── visual-design.md
├── next-env.d.ts
├── next.config.mjs
├── package.json
└── tsconfig.json
```

## 4. Peta file dan tanggung jawab

### Root dan konfigurasi

| File | Fungsi |
|---|---|
| `package.json` | Scripts dan dependency Next, React, Three, R3F, Drei, HLS.js, TypeScript. |
| `next.config.mjs` | Konfigurasi Next.js; React Strict Mode aktif. |
| `tsconfig.json` | TypeScript strict, alias `@/*` mengarah ke root project. |
| `.env.local.example` | Contoh nama environment variable untuk YouTube API; tidak berisi secret. |
| `.github/workflows/validate-office-enhancements.yml` | GitHub Actions: checkout, setup Node 22, install npm, typecheck, build. |

### App Router dan API

| File | Fungsi |
|---|---|
| `app/page.tsx` | Homepage shell: brand card, workspace rail, detail panel, navigation, dan mount `WorldCanvas`. Menggunakan `showHud={false}` karena UI utama berada di luar Canvas. |
| `app/layout.tsx` | Root layout Next.js dan metadata/font/global CSS setup. |
| `app/globals.css` | Styling homepage, overlay UI, workspace, panel, navigation, dan layout viewport. |
| `app/api/portfolio/route.ts` | Server route yang mengambil snapshot portfolio dari upstream dan mengembalikan data yang disanitasi. |
| `app/api/youtube/search/route.ts` | Server route pencarian video YouTube menggunakan YouTube Data API key. |

### Scene dan world 3D

| File | Fungsi |
|---|---|
| `components/WorldCanvas.tsx` | Root React Three Fiber Canvas; membuat World Context, kamera/orbit controls, lighting, CSS bridge, office, characters, UI state, polling portfolio, monitor POV, dan screen focus. |
| `components/AgentChatDemo.tsx` | Panel percakapan contoh lokal untuk profil agent; bukan koneksi AI live. |
| `components/world/Office.tsx` | Susunan fisik office, trading floor, monitor, ticker, Portfolio Wall, meeting room, lounge, media room, dan objek 3D lain. |
| `components/world/Characters.tsx` | Karakter/karyawan 3D dan pergerakannya. |
| `components/world/Hud.tsx` | HUD, kontrol objek, remote/TV controls, dan panel interaksi 3D. |
| `components/world/context.tsx` | Tipe dan provider context: `WorldApi`, `PortfolioSnapshot`, UI state, simulation, selection, dan `useWorld()`. |
| `components/world/cssLayer.tsx` | CSS3DRenderer/CSS3DObject bridge untuk memasang DOM iframe/widget/React content pada bidang layar 3D. File paling penting untuk investigasi layar blank. |
| `components/world/PortfolioWallScreen.tsx` | Tampilan HTML/React dashboard portfolio pada monitor besar. |
| `components/world/layout.ts` | Definisi geometri/layout ruangan, posisi, area, pintu, dan konfigurasi spasial. |
| `components/world/markets.ts` | Daftar simbol/pair, label, konfigurasi market, dan mapping tampilan monitor. |
| `components/world/materials.ts` | Material, tekstur, warna, dan helper material untuk scene. |
| `components/world/parts.tsx` | Komponen primitive/parts 3D reusable seperti box, furniture, monitor, dan elemen bangunan. |
| `components/world/screens.ts` | Screen texture/config/state untuk display yang dirender di mesh/monitor. |

### Dokumentasi dan standar internal

| File | Fungsi |
|---|---|
| `ARCHITECTURE.md` | Gambaran arsitektur awal. Beberapa bagian dapat lebih lama dari implementasi sekarang. |
| `PROJECT-SCOPE.md` | Visi, scope, non-goals, dan batas integrasi. |
| `DESIGN-SYSTEM.md` | Prinsip visual dan design system. |
| `DEVELOPMENT-ROADMAP.md` | Tahapan pengembangan dan checklist roadmap. |
| `TESTING-CHECKLIST.md` | Checklist verifikasi manual/teknis. |
| `CHANGELOG.md` | Catatan perubahan historis. |
| `docs/3d-office-integration.md` | Catatan integrasi Office/WorldCanvas. |
| `docs/live-office-displays.md` | Ringkasan live displays dan sumber data. |
| `skills/*.md` | Panduan interaksi, optimasi, Three.js, dan visual design. |

## 5. Arsitektur runtime

### 5.1 Alur aplikasi

```text
Next.js App Router
  └── app/page.tsx
       ├── Homepage UI / workspace rail / detail panel
       └── components/WorldCanvas.tsx
            └── React Three Fiber <Canvas>
                 └── Scene
                      ├── WorldCtx.Provider
                      ├── Rig (camera + OrbitControls)
                      └── CssBridge
                           ├── Lights
                           ├── Office
                           ├── Characters
                           └── ScreenUpdater
```

Catatan penting: React context dari luar R3F Canvas tidak otomatis tersedia di dalam Canvas. Karena itu `WorldCanvas.tsx` memasang `WorldCtx.Provider` di dalam komponen Scene. Komponen dalam world yang memanggil `useWorld()` harus berada di bawah provider tersebut.

### 5.2 Render layar

Terdapat dua mekanisme tampilan layar yang berbeda:

1. **Mesh/texture screen**: layar menggunakan material/texture Three.js, dengan konfigurasi/state dari `screens.ts`.
2. **CSS3D live screen**: DOM ditempelkan ke scene CSS3D terpisah melalui `CssBridge`, `CSS3DRenderer`, `CSS3DObject`, dan `CssScreen`.

Di `cssLayer.tsx`:
- `CssBridge` membuat scene CSS3D dan renderer yang menempel ke root DOM.
- `CssScreen` membuat elemen DOM dan `CSS3DObject`.
- Untuk konten `youtube`, `chart`, dan `ticker`, fungsi `mount()` memasang iframe atau widget script.
- Prop `portal` digunakan untuk memasang komponen React seperti PortfolioWallScreen ke elemen DOM terpisah.
- Mesh fallback dan mesh hole dipakai agar layar tetap menjadi permukaan fisik di world 3D dan objek 3D di depannya dapat menutupi tampilan CSS3D.

**Jangan mengubah sistem ini secara luas tanpa memahami urutan render, transform matrix, depth/occlusion, clipping, dan pointer events.** Hindari mengganti monitor fisik dengan floating overlay HTML.

### 5.3 Data portfolio

Alur data yang diimplementasikan:

```text
Upstream portfolio endpoint
  └── GET /api/admin/live-portofolio (default upstream)
       └── app/api/portfolio/route.ts
            └── JSON sanitized PortfolioSnapshot
                 └── components/WorldCanvas.tsx
                      └── React state: portfolio + portfolioError
                           └── WorldApi / WorldCtx
                                └── Office.tsx / TradingFloor
                                     └── CssScreen portal
                                          └── PortfolioWallScreen.tsx
```

Rincian:
- Client `WorldCanvas` memanggil `/api/portfolio` saat mount dan melakukan polling tiap 30 detik.
- Route server mengambil sumber dari `GBC_LIVE_PORTFOLIO_URL` jika diset; jika tidak, memakai default upstream di source.
- Fetch upstream menggunakan `cache: "no-store"` dan timeout 9 detik.
- Route mengembalikan `item` atau `error`.
- Bentuk data `PortfolioSnapshot` didefinisikan di `components/world/context.tsx`.
- Dashboard menampilkan Balance, Equity, Floating P/L, posisi terbuka, daily/overall loss, guard status, EA state/version, dan status koneksi sesuai data yang tersedia.

Jangan menambahkan credential upstream ke client. Jangan menyalin token atau isi environment secrets ke dokumentasi, commit, atau prompt.

## 6. Bug Portfolio Wall monitor hitam — DIPERBAIKI di v0.8.0 (menunggu verifikasi browser)

**Akar masalah (analisis geometri):** di `Office.tsx` bezel `M.dark` berada di `z = -0.055` dengan tebal `0.14`, sehingga permukaan depannya di `z = +0.015`, sedangkan lubang CSS3D berada di `z = 0`. Bezel opaque yang lebih dekat ke kamera menutupi lubang, jadi layar tampak hitam walaupun DOM dashboard ada. TV dan monitor tidak terkena karena bezel mereka berada di belakang bidang layar. **Perbaikan:** seluruh rangka dipindah ke belakang bidang layar; lifecycle React root juga diperkuat (lihat CHANGELOG 0.8.0). Konfirmasi akhir tetap perlu uji browser. Catatan di bawah dipertahankan sebagai arsip.

### Arsip investigasi sebelumnya

### Gejala yang teramati

Screenshot browser pada 19 Desember 2026:
- Scene kantor 3D dan karakter tetap terlihat.
- Ticker monitor tetap tampil.
- Portfolio Wall besar di dinding belakang terlihat hitam/kosong.
- Label profil karyawan seperti “Arif — Market Analyst” tetap terlihat pada UI scene.
- Jadi bukan seluruh Canvas yang blank; masalah yang dilaporkan terlokalisasi pada isi Portfolio Wall.

### Riwayat diagnosis/perbaikan yang telah dicoba

| Commit | Pesan commit | Perubahan / catatan |
|---|---|---|
| `248da67ded45` | Add visible exit control for focused screens | Riwayat perbaikan screen focus/exit dan perubahan layar CSS3D. |
| `28d88f088645` | Fix PortfolioWallScreen JSX build error | Memperbaiki extra closing JSX tag. |
| `caa160a3eae7` | Render portfolio screen in isolated DOM root | Mengganti `createPortal` dari `react-dom` dengan root DOM terpisah karena error R3F: `Div is not part of the THREE namespace`. |
| `33c08debba41` | Fix portfolio API scope in TradingFloor | Menambahkan `const api = useWorld()` di dalam `TradingFloor()` karena `api` sebelumnya tidak terdefinisi. |
| `792a0b2f2a44` | Fix blank portfolio wall rendering | Percobaan render HTML statis menggunakan `renderToStaticMarkup`. Gejala blank masih dilaporkan. |
| `23fc3ab9a62d` | Restore isolated React rendering for portfolio wall | Mengembalikan `createRoot` terpisah dan render komponen React. Belum terbukti menyelesaikan masalah. |

**Peringatan:** Riwayat ini adalah catatan percobaan, bukan bukti bahwa salah satu solusi sudah benar. Audit source terbaru dan uji langsung sebelum mengubah lagi.

### Titik investigasi wajib

1. **Lifecycle root DOM di `CssScreen`**
   - Root dibuat dalam `useEffect` ketika prop `portal` bukan null.
   - Periksa urutan effect createRoot, render, cleanup, dan scene.add/remove.
   - Periksa React Strict Mode double mount/unmount.
   - Pastikan root tidak dibuat berulang atau di-unmount sebelum CSS3D renderer memakainya.
   - Pastikan render error tertangkap dan dilaporkan.

2. **Visibilitas CSS3DObject**
   - `useFrame` mengatur `el.style.visibility`, hole mesh, dan fallback mesh.
   - Ketika `portal != null`, key layar menjadi `react-portal` dan layar dimaksudkan selalu live.
   - Pastikan CSS3DObject benar-benar terpasang pada scene CSS3D yang sedang dirender.
   - Pastikan ukuran DOM, transform, scale, z-index, clipping, dan CSS root benar.

3. **React context boundary**
   - Root yang dibuat dengan `createRoot(el)` adalah React root terpisah.
   - Context `WorldCtx` dari tree R3F **tidak otomatis diwariskan** ke root tersebut.
   - Saat ini `PortfolioWallScreen` menerima props `portfolio` dan `portfolioError` secara langsung dan tidak memanggil `useWorld()`. Pertahankan prinsip ini jika masih menggunakan root terpisah.
   - Jika komponen turunan nanti membutuhkan context, desain ulang dengan sadar; jangan mengasumsikan provider utama melintasi root.

4. **Props dan data**
   - Pastikan `TradingFloor` memanggil `useWorld()` dalam provider.
   - Pastikan prop `portfolio` dan `portfolioError` berubah saat polling.
   - Pastikan error upstream tidak membuat render throw.
   - Pastikan dashboard dapat menampilkan empty/error state.

5. **CSS dan font**
   - Periksa apakah CSS global hanya berlaku pada React root utama atau juga pada elemen CSS3D.
   - Periksa apakah style inline pada PortfolioWallScreen cukup untuk membuat layout terlihat.
   - Periksa apakah elemen punya dimensi 100% yang valid dan tidak ter-collapse.

6. **Browser runtime**
   - Uji browser dengan console terbuka.
   - Periksa exception saat root mount, warning React, request `/api/portfolio`, status HTTP, dan response body.
   - Bedakan kegagalan render DOM dari kegagalan upstream portfolio API.
   - Gunakan screenshot/DevTools untuk memastikan DOM ada di dalam elemen CSS3D walaupun tidak terlihat.

### Hipotesis yang harus diuji, bukan diasumsikan

- Root React terpisah berhasil dibuat tetapi tidak ter-render/terpasang seperti yang diharapkan.
- Error di dalam subtree PortfolioWallScreen membuat render gagal.
- CSS3D renderer/root/visibility/transform menyebabkan elemen ada tetapi tidak terlihat.
- Props/data upstream kosong atau error; namun kondisi ini seharusnya tetap menghasilkan fallback, bukan layar hitam.
- Lifecycle effect dan cleanup menghapus isi DOM pada timing yang salah.

Claude harus membuktikan hipotesis melalui inspeksi source dan browser, bukan langsung memilih satu lalu mengganti arsitektur.

## 7. Fitur lain yang harus dipertahankan

### TradingView dan monitor trading
- Beberapa monitor fisik memiliki chart TradingView.
- Pair default diurutkan:
  1. XAU/USD
  2. XAG/USD
  3. US100
  4. S&P 500
  5. BTC/USD
  6. ETH/USD
  7. DXY
  8. USD/JPY
  9. USD/IDR
  10. GBP/USD
- Widget chart menggunakan TradingView Advanced Chart dan konfigurasi toolbar.
- Monitor memiliki interaksi focus/POV dan pemilihan monitor.
- Jangan merusak chart, pemilihan pair/timeframe, atau click-through interaksi ketika memperbaiki Portfolio Wall.

### YouTube TV
- Ada tombol/remote YouTube TV pada UI.
- Pencarian video menggunakan route `/api/youtube/search`.
- Playback memakai iframe YouTube; API key diperlukan untuk pencarian, bukan untuk memutar iframe.
- Environment variable: `YOUTUBE_API_KEY`.
- Jangan menaruh key pada source code atau dokumentasi.

### Kamera, POV, dan interaksi
- Kamera menggunakan OrbitControls dengan damping, zoom, pan, dan batas sudut.
- Focus dapat diarahkan ke agent, room, atau screen.
- Ada pemilih Monitor POV untuk mendekati layar tertentu.
- Saat mode screen focus aktif tersedia tombol keluar fokus dan shortcut Escape.
- Jangan mengubah navigasi kamera/POV kecuali dibutuhkan dan sudah diuji.

### Homepage UI
- Homepage mengelola workspace rail, agent detail, bottom/world navigation, brand card, dan overlay.
- `WorldCanvas` dipanggil dengan `showHud={false}` agar HUD internal tidak bertumpuk dengan UI homepage.
- Jangan membuat overlay tambahan yang menutupi monitor fisik.

## 8. Environment variables dan layanan eksternal

| Variable | Digunakan oleh | Keterangan |
|---|---|---|
| `YOUTUBE_API_KEY` | `app/api/youtube/search/route.ts` | YouTube Data API v3 key untuk pencarian video. |
| `GBC_LIVE_PORTFOLIO_URL` | `app/api/portfolio/route.ts` | Opsional: override URL upstream portfolio. Jika tidak ada, route menggunakan default URL yang ditulis di source. |

- Buat `.env.local` secara lokal berdasarkan `.env.local.example` dan tambahkan variable yang benar-benar diperlukan.
- Atur production environment variable melalui Vercel Project Settings.
- Jangan commit `.env.local`, API key, token, credential, data akun pribadi, atau secret.
- Jangan menyalin nilai secret ke dokumen handoff Claude.

## 9. Dependency dan perintah pengembangan

Dependency utama dari `package.json`:

| Paket | Versi/Range |
|---|---|
| `next` | `15.5.9` |
| `react` | `19.1.2` |
| `react-dom` | `19.1.2` |
| `three` | `0.170.0` |
| `@react-three/fiber` | `9.0.0` |
| `@react-three/drei` | `^10.7.9` |
| `hls.js` | `^1.7.5` |
| `typescript` | `^5.6.0` |

Scripts:
- `npm run dev` — development server.
- `npm run typecheck` — `tsc --noEmit`.
- `npm run build` — production build.
- `npm start` — jalankan production server setelah build.

Urutan verifikasi yang disarankan:
```bash
npm install
npm run typecheck
npm run build
npm run dev
```

Kemudian buka `http://localhost:3000` dan lakukan browser QA. CI workflow menjalankan install, typecheck, dan build menggunakan Node.js 22. Build sukses tidak otomatis membuktikan interaksi WebGL/CSS3D berjalan benar di browser.

## 10. Deployment dan cara memverifikasi

- Website yang digunakan untuk pengujian: https://3d-testing-lab.vercel.app
- Pastikan Vercel project terhubung ke repository yang benar dan branch production yang benar.
- Setelah commit, periksa deployment yang dibuat dari SHA commit terbaru.
- Buka build log dan pastikan install/typecheck/build berhasil.
- Setelah deploy selesai, hard refresh browser (`Ctrl + Shift + R`).
- Buka DevTools Console dan Network.
- Periksa request `/api/portfolio`, response, error JavaScript, dan elemen CSS3D.
- Jangan menyatakan fix selesai hanya karena deployment berstatus Ready. Uji langsung layar dan fitur yang terkait.

## 11. Riwayat commit terbaru yang relevan

Berikut riwayat teratas yang terlihat saat dokumen ini dibuat:

| SHA pendek | Pesan |
|---|---|
| `23fc3ab9a6` | Restore isolated React rendering for portfolio wall |
| `792a0b2f2a` | Fix blank portfolio wall rendering |
| `33c08debba` | Fix portfolio API scope in TradingFloor |
| `caa160a3ea` | Render portfolio screen in isolated DOM root |
| `28d88f0886` | Fix PortfolioWallScreen JSX build error |
| `248da67ded` | Add visible exit control for focused screens |
| `d2011dda66` | Stabilize CSS3D displays and enable screen controls |
| `e2d1587b35` | Add POV selector for trading monitors |
| `71e0dd1e7a` | Expose YouTube TV remote in custom homepage UI |
| `31e88e1f37` | Order default trading pairs from the main entrance |
| `3ce50151aa` | Expose YouTube TV remote from the main HUD |
| `ceaa55c9c9` | Replace YouTube and TradingView displays with Claude CSS3D implementation |

Lihat Git history untuk diff lengkap. SHA di atas adalah identifikasi historis, bukan instruksi untuk melakukan reset atau revert tanpa audit.

## 12. Instruksi kerja untuk Claude / engineer penerus

### Sebelum mengedit
1. Baca dokumen ini dan README, Architecture, Scope, Design System, Changelog, Testing Checklist, serta dokumen di `docs/`.
2. Jalankan `git status` dan catat branch serta HEAD aktual.
3. Periksa tree repository dan bandingkan dengan struktur dokumen ini.
4. Baca source aktual untuk `WorldCanvas.tsx`, `Office.tsx`, `cssLayer.tsx`, `PortfolioWallScreen.tsx`, `context.tsx`, dan `app/api/portfolio/route.ts`.
5. Jalankan aplikasi lokal dan reproduksi masalah sebelum mengubah kode jika memungkinkan.
6. Jangan menganggap ringkasan ini lebih benar daripada source terbaru.

### Batasan perubahan
- Prioritas utama hanya memperbaiki Portfolio Wall blank.
- Pertahankan bentuk fisik, posisi, ukuran, orientasi, dan lokasi monitor.
- Pertahankan semua fitur TradingView, YouTube TV, monitor POV, workspace, karakter, kamera, dan navigasi.
- Jangan menghapus database, API, route, atau file.
- Jangan melakukan rewrite besar atau mengganti renderer tanpa alasan teknis dan rencana migrasi.
- Jangan membuat floating HTML overlay sebagai workaround.
- Jangan mengubah project Mystery Gacha.
- Buat backup/diff sebelum perubahan besar.
- Kerjakan perbaikan kecil dan terisolasi; jangan gabungkan refactor yang tidak relevan.

### Kriteria selesai
- Portfolio dashboard tampil di permukaan monitor fisik 3D.
- Data aktual dan status koneksi terlihat; loading, empty, dan error state tidak menjadi layar hitam.
- Polling/update props tetap bekerja.
- Tidak ada error `Div is not part of the THREE namespace`.
- Tidak ada error mount/unmount React root.
- CSS3D object tetap berada pada posisi dan skala yang benar serta mengikuti kamera.
- Objek 3D tetap dapat menutupi layar sesuai depth/occlusion yang dirancang.
- TradingView chart dan toolbar tetap berfungsi.
- YouTube search dan playback tetap berfungsi.
- Monitor POV, focus, exit focus, dan Escape tetap berfungsi.
- `npm run typecheck` dan `npm run build` berhasil.
- Browser QA desktop dilakukan; mobile/responsive diuji sejauh didukung.
- Semua perubahan dan hasil test dicatat di changelog.

### Format laporan akhir yang diminta
1. Akar masalah yang terbukti.
2. Langkah reproduksi.
3. Penjelasan kenapa implementasi lama gagal.
4. Solusi dan alasan pemilihan arsitektur.
5. Daftar file yang diubah beserta alasan.
6. Hasil typecheck dan build.
7. Hasil browser QA dan screenshot bila tersedia.
8. Fitur yang diuji ulang.
9. Risiko atau pekerjaan lanjutan yang masih tersisa.

**Jangan menyatakan pekerjaan selesai jika hanya build yang berhasil tetapi Portfolio Wall belum diuji langsung di browser.**
