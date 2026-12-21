# Architecture

## Isolation model
Aplikasi Next.js mandiri. Manifest, konfigurasi, source, dokumentasi, dan skills berada di root repository. Mystery Gacha adalah repository terpisah dan bukan dependency.

## Structure
```text
.
  app/
    api/portfolio/route.ts        proxy + sanitasi snapshot akun MT5
    api/youtube/search/route.ts   pencarian YouTube Data API (key hanya di server)
    api/mg/[...path]/route.ts     proxy allowlist ke API Mystery Gacha (events, partner, misi, gacha, check-in, signals, notifikasi)
    globals.css  layout.tsx  page.tsx
  components/
    AgentChatDemo.tsx             chat demo lokal (jawaban tetap)
    PortfolioPanel.tsx            panel portfolio + riwayat signal (DOM biasa)
    hub/                          useHub (data+login), HubPanel (7 tab), types
  lib/                            firebaseClient (Auth, dimuat dinamis), links
    usePortfolio.ts               hook polling /api/portfolio
    WorldCanvas.tsx               Canvas, kamera, cahaya, polling portfolio, fallback WebGL
    world/
      layout.ts                   data murni: denah, dinding, pintu, graf navigasi, spot aktivitas
      Office.tsx  parts.tsx       ruangan, furnitur, dinding, pintu, sistem Interactive
      Characters.tsx              jadwal & animasi NPC
      cssLayer.tsx                jembatan CSS3D (iframe YouTube, widget TradingView, React root)
      PortfolioWallScreen.tsx     dashboard portfolio (dengan error boundary)
      boards.tsx                  papan/standee kanvas dinamis (event, misi, partner, signals)
      screens.ts  materials.ts  markets.ts  context.tsx  Hud.tsx
  docs/  skills/
```

## Rendering strategy
- Next.js App Router; scene 3D hanya di client component (React Three Fiber + Three.js 0.170).
- Layar live memakai CSS3DRenderer di belakang canvas; canvas diberi "lubang" transparan pada bidang layar.
  **Aturan geometri:** semua benda opaque (bezel, rangka) harus berada di belakang bidang layar. Benda yang lebih dekat ke kamera daripada lubang akan menutupi layar.
- Konten React pada layar (Portfolio Wall) dirender di React root terpisah dalam elemen host sendiri; tidak mewarisi context R3F, jadi komponen menerima data lewat props.
- Fallback: pesan khusus bila WebGL tidak tersedia; karyawan dijeda bila `prefers-reduced-motion`.

## Data
- Portfolio: hook `usePortfolio` (di `page.tsx`) polling `/api/portfolio` tiap 30 detik, hasilnya dibagi ke panel dan dinding 3D. Riwayat signal bersifat opsional (`signals: null` = sumber tidak mengirim) (dijeda saat tab tersembunyi). Bila sinkronisasi gagal, data terakhir tetap tampil dengan peringatan.
- Market: widget TradingView; pair dikonfigurasi di `world/markets.ts`.
- Agent: respons demo lokal; tanpa penyedia AI atau secret.

## Integrasi Golden Break Hub
Objek 3D memanggil `api.openPanel(id)` (context `WorldApi`) untuk membuka panel 2D; data ringkas (`api.hub`) dipakai papan 3D. Semua panggilan ke Mystery Gacha melewati `/api/mg/*` (server-ke-server) karena Mystery Gacha tidak mengaktifkan CORS. Token Firebase pengguna diteruskan sebagai `Authorization: Bearer`; level dan kredit selalu diputuskan oleh server Mystery Gacha.

## Deployment
Project Vercel terpisah, Root Directory `./`, branch `main`. Periksa build log dan lakukan uji browser sebelum menyatakan fitur selesai.
