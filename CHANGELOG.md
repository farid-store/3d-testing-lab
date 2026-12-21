# Changelog

## 0.10.2 — Claude office features ported to current baseline
- Added fixed mapping for ten physical TradingView monitors and retained per-monitor pair/timeframe controls.
- Added TradingView Economic Calendar to the physical meeting-room display.
- Added YouTube duration metadata, Bilibili search/playback, HLS/M3U8 playback, and Grid/List media results.
- Added mobile OrbitControls gesture mapping: one-finger rotate and two-finger dolly/pan.
- Added HLS proxy hardening: public-IP DNS pinning, redirect validation, playlist/segment size limits, media content-type allowlist, timeout, and best-effort rate limit.
- Preserved current main-branch Hub boards, Portfolio Wall React portal lifecycle, status display, WebGL fallback, and workspace shell.
- CI now validates this feature branch with npm ci, typecheck, and production build.

## 0.10.1 — Integrasi web dan hardening awal
- Menyelaraskan README, scope, roadmap, arsitektur, dokumentasi handoff, dan checklist QA dengan kondisi v0.10.0: frontend 3D terpisah yang terhubung ke backend Mystery Gacha melalui proxy server.
- Memperketat sanitasi snapshot portfolio: angka non-finite dinormalisasi, status koneksi/guard dibatasi ke nilai yang dikenal, dan status trade tidak otomatis dianggap OPEN bila waktu/status tidak tersedia.
- Pemilihan daftar riwayat mengutamakan array yang berisi data agar array kosong lebih awal tidak menutupi riwayat yang tersedia di field berikutnya.
- Konfirmasi hadiah Gacha yang gagal kini mempertahankan reveal/session dan menampilkan pesan error agar pengguna dapat mencoba kembali.
- Menyiapkan CI dengan Node.js 24.12.0 dan `npm ci` sesuai runtime dependency pada lockfile.
- Status typecheck, production build, Firebase live auth, dan browser QA tetap menunggu eksekusi verifikasi pada commit kandidat; perubahan kode tidak dianggap lolos hanya dari commit.

Semua perubahan penting pada prototipe Golden Break 3D Zone dicatat di sini (terbaru di atas).

## 0.10.0 — Integrasi Golden Break Hub (Mystery Gacha)
Fitur-fitur Mystery Gacha kini terhubung ke objek 3D. Logika ekonomi, gacha, dan level tetap di Mystery Gacha; web 3D hanya memanggilnya lewat proxy.
### Objek 3D yang kini fungsional
- **Papan Event** (dinding ruang meeting) → panel Events.
- **Papan Misi** (lounge) → panel Misi, termasuk progres bila login.
- **Standee Partner & Promo** (resepsionis) → panel Partner (banner, kode promo, tautan akun).
- **Standee Live Signals** (resepsionis) → panel Signals; menampilkan status terkunci/terbuka sesuai level.
- **Mesin arcade pertama = Mesin Gacha Mystery** → panel Gacha (paket, rate, garansi, undi 1x/10x, reveal hadiah).
- **Mesin kopi (pantry) = check-in harian** → panel Akun (streak, hadiah 7 hari, bonus level).
- **Rak server** → lampu status menyala sesuai koneksi EA & guard (hijau/kuning/merah); klik membuka panel Portfolio.
### Panel Golden Break Hub (tombol "Hub" / tekan `H`)
Tab Events, Partner, Misi, Gacha, Signals, Notifikasi, Akun. Login Google (Firebase Auth), badge level, saldo kredit.
### Teknis
- Proxy server `app/api/mg/[...path]`: allowlist endpoint, host tujuan tetap, hanya header Authorization yang diteruskan (cookie tidak), cache 30 dtk untuk data publik dengan fallback data lama 5 mnt, rate limit POST, timeout 9 dtk. Diverifikasi terhadap mock Mystery Gacha.
- Mystery Gacha tidak mengaktifkan CORS, sehingga semua panggilan dari browser melewati proxy ini.
- Hook `useHub`, komponen `HubPanel`, papan kanvas dinamis `HubBoard`, klien Firebase dimuat dinamis (tidak membebani muat awal).
- Variabel lingkungan baru: `MG_BASE_URL`, `NEXT_PUBLIC_MG_SITE_URL`, `NEXT_PUBLIC_FIREBASE_*` (lihat `.env.local.example`).
### Belum dikerjakan (sengaja)
- Pintu terkunci per level: pintu dipakai jalur NPC, jadi pembatasan level dilakukan pada konten (Signals) bukan pada pintu.
- Penghitung klik partner (`POST member/partners`): dilewati karena rawan dimanipulasi (AUD-13 di dokumentasi Mystery Gacha).
- Modul PDF, support/live chat, leaderboard & community feed, serta alat trading tertanam (cookie sesi `gb_session` tidak terkirim lintas-domain).
- Login belum teruji end-to-end (butuh kredensial Firebase asli); alurnya baru diuji sampai proxy dan UI dengan mock.

## 0.9.0 — Panel portfolio, riwayat signal, dan UX
### Fitur
- **Panel Live Portfolio** (tombol "Portfolio" / tekan `P`): KPI akun, bar batas loss harian & keseluruhan, status guard/EA, tombol segarkan, dan penanda waktu sinkron.
- **Riwayat signal**: daftar signal/trade dengan ringkasan (jumlah, win rate, net P/L closed) dan filter Semua/Open/Closed/Profit/Loss. Tiga signal terbaru juga tampil di Portfolio Wall 3D.
  - `/api/portfolio` kini menyanitasi daftar signal dari payload sumber (mencoba field `signals`, `recentSignals`, `recentTrades`, `trades`, `history`; menerima nama kolom umum MT5 dan timestamp detik/ms/ISO).
  - Bila sumber tidak mengirim daftar signal, UI menyatakannya terus terang; tidak ada data simulasi.
- Toolbar dunia 3D: Monitor POV, YouTube TV, mode Siang/Malam, Jeda NPC (sebelumnya mode malam & jeda hanya ada di HUD yang tidak dipakai).
- Tooltip hover untuk objek interaktif (sebelumnya hanya muncul di HUD yang disembunyikan).
- Layar loading saat scene disiapkan; indikator status online mengikuti koneksi data.
- Shortcut keyboard: `1–6` workspace, `0` overview, `M` meeting, `P` portfolio, `?` bantuan, `Esc` tutup.
- Chip contoh pertanyaan pada chat agent; fokus keyboard terlihat jelas.
### Teknis
- Polling portfolio dipindah ke hook `usePortfolio` (dipakai bersama oleh panel dan dinding 3D).
- Layout mobile: toolbar menjadi kolom ikon, panel portfolio berada di atas dock.
- Dukungan `prefers-reduced-motion` pada animasi CSS.
- Pemetaan sudah dicocokkan dengan format asli `live-portofolio` dari repo Mystery Gacha (`recentTrades`: `closeTimeSec`, `netProfitUsd`, `moveValue/moveUnit`, `durationSec`, `returnPct`). Diverifikasi dengan mock yang meniru format tersebut.
- Data tambahan dari sumber kini diteruskan dan ditampilkan: win rate, profit factor, total trade, hari trading, progres target profit, pair teratas, tren multi-timeframe, sesi, leverage.
- Dokumen baru `docs/data-source-mystery-gacha.md`: alur data, bentuk respons, batas akses (gating level), dan rencana penerapan.

## 0.8.0 — Perbaikan Portfolio Wall, ketahanan, dan sinkronisasi dokumentasi
### Bug
- **Portfolio Wall hitam**: bezel gelap menonjol ±1,5 cm di depan bidang layar CSS3D sehingga menutup lubang transparan. Rangka dipindah ke belakang bidang layar (`Office.tsx`).
- Lifecycle React root pada `CssScreen`: root memakai elemen host sendiri, unmount ditunda ke microtask, dan isi yang dikelola React tidak lagi dihapus manual (aman untuk Strict Mode).
- Dashboard portfolio punya error boundary; state "feed unavailable" mengisi layar penuh (sebelumnya tinggi tetap 400px).
- Kegagalan polling tidak lagi menyembunyikan data terakhir; muncul banner peringatan.
- Navigasi "Meeting" kini memfokuskan kamera ke ruang meeting.
### Fitur
- Fallback bila WebGL tidak tersedia; karyawan dijeda bila `prefers-reduced-motion`.
- Polling portfolio dijeda saat tab tersembunyi dan menyegarkan saat kembali; tidak ada request bertumpuk.
- Escape menutup panel agent; atribut ARIA pada tombol agent dan area; chat demo auto-scroll.
- Indikator batas loss (>=80% dari limit) pada dashboard.
### Teknis
- API portfolio: header `no-store`, override URL hanya https. API YouTube: cache dibatasi 100 entri.
- Font dimuat lewat `<link>` + preconnect (bukan `@import` CSS); `lang="id"`.
- Dihapus dependency tidak terpakai: `hls.js`, `@react-three/drei`.
- Dokumentasi disinkronkan dengan kode.
- Hasil: `npm run typecheck` dan `npm run build` lolos. QA browser belum dijalankan di lingkungan ini.

## 0.7.0 — Standalone repository migration
- Migrated all 20 project files from `mystery-gacha/3d-testing/` into the root of `farid-store/3d-testing-lab`.
- Updated the project setup and testing documentation for repository-root deployment.
- The original Mystery Gacha repository and its branches remain unchanged.


## 0.6.0 — Zone navigation and ambient activity
- Added smooth camera focus when a specialist zone is selected from the scene or destination cards.
- Closing the profile returns the camera focus to the central overview while preserving the viewing angle.
- Added subtle animated workstation activity beacons and clearer navigation guidance.
- Kept all implementation changes within the standalone repository root.

## Unreleased (arsip)
- Added a standalone Next.js 15 / React 19 application foundation under the standalone repository root.
- Added a responsive Golden Break landing shell and an initial 3D command-room scene with orbit camera controls.
- Added isolated package, Next.js, and TypeScript configuration.
- Updated project documentation and phase checklists.
- No existing Mystery Gacha application files have been modified.


## 0.2.0 — Interactive agent prototype
- Added six named agent profiles for Market Intelligence, Research, Strategy, Risk Management, Education, and Trading Lounge.
- Added clickable workstation interaction in the 3D scene.
- Added responsive agent detail panel with explicit prototype / not-connected status.
- Made destination cards selectable and added active-state styling.
- AI services, chat, live market data, and member authentication remain intentionally disconnected.

## 0.5.0 — Specialist zone visual identities
- Added distinct backboard panels, accent lighting, and display motifs for all six specialist workstations.
- Kept the shared command-room architecture consistent while giving each station its own visual signature.
- Added no external assets or services.

## 0.4.0 — Local agent conversation preview
- Added a local conversation panel to each agent profile.
- Added role-specific fixed sample responses and message history for interaction testing.
- Clearly labelled the experience as a demo; no AI service, user account, or live market data is connected.
- Kept all changes inside the standalone repository root.

## 0.3.0 — Workstation zone identity
- Added distinct workstation base platforms and restrained accent strips to help visually distinguish specialist stations.
- Kept all changes inside the standalone 3D project folder.
- No live AI, account data, or market-data services were connected.
