# Testing Checklist

## Repository safety
- [x] Standalone project is isolated in `farid-store/3d-testing-lab`.
- [x] No Mystery Gacha production files were copied or modified.
- [ ] No secrets or production credentials are committed.

## Local application
- [x] `npm install` completes from repository root.
- [ ] `npm run dev` starts successfully.
- [ ] The app loads at localhost without runtime errors.
- [x] `npm run typecheck` completes successfully.
- [x] `npm run build` completes successfully.

## Regression v0.8.0 (uji di browser)
- [ ] Portfolio Wall tampil di dinding belakang (data atau state error, tidak hitam).
- [ ] Tidak ada error konsol saat mount/unmount React root (dev Strict Mode dan produksi).
- [ ] Saat `/api/portfolio` gagal setelah sukses, data terakhir tetap tampil dengan banner.
- [ ] Tombol area "Meeting" memfokuskan ruang meeting; "Overview" kembali ke tampilan umum.
- [ ] Escape menutup panel agent dan keluar dari fokus layar.
- [ ] Tanpa WebGL: pesan fallback tampil.

## Regression v0.9.0 (uji di browser)
- [ ] Tombol/shortcut `P` membuka panel Portfolio; KPI dan bar limit sesuai data.
- [ ] Riwayat signal tampil dan filter bekerja saat sumber mengirim daftar signal; pesan jelas saat tidak ada.
- [ ] Toolbar: Monitor POV, YouTube TV, Siang/Malam, Jeda NPC berfungsi; tooltip hover muncul.
- [ ] Layar loading hilang setelah scene siap.
- [ ] Shortcut `1–6`, `0`, `M`, `?`, `Esc` tidak aktif saat mengetik di input chat.
- [ ] Mobile (≤760px): toolbar kolom, panel portfolio tidak menutupi dock/navigasi.

## Regression v0.10.0 (uji di browser, butuh env Firebase untuk bagian login)
- [ ] Papan Event (meeting), Papan Misi (lounge), standee Partner dan Signals (resepsionis) terbaca, tidak menembus dinding/furnitur, klik membuka panel yang benar.
- [ ] Mesin arcade pertama membuka tab Gacha; mesin kopi membuka tab Akun (check-in).
- [ ] Rak server: lampu status sesuai LIVE/STALE/OFFLINE dan guard; klik membuka Portfolio.
- [ ] Tanpa login: Events, Partner, Misi, daftar paket Gacha tampil; Signals/Notifikasi/Akun menampilkan ajakan masuk.
- [ ] Login Google berhasil (project Firebase sama dengan Mystery Gacha); level dan kredit tampil benar.
- [ ] Check-in harian berhasil sekali per hari; gacha 1x/10x mengurangi kredit; "Ambil hadiah" menutup reveal.
- [ ] Member (bukan Verified) melihat Signals terkunci; Verified/VIP melihat posisi berjalan.
- [ ] NPC tidak menabrak papan/standee baru di meeting, lounge, resepsionis.
- [ ] Mobile: panel Hub tidak menutupi dock/navigasi; tab dapat digeser.

## Experience
- [x] Initial responsive page shell is implemented.
- [x] Initial Three.js scene renders through React Three Fiber.
- [ ] Scene has a robust loading state; WebGL fallback is present but browser verification is pending.
- [x] Basic orbit camera controls are implemented (browser verification pending).
- [x] Selecting a specialist card or 3D workstation requests smooth camera focus.
- [ ] Verify camera focus, return-to-overview, and orbit interaction in a browser.
- [x] Six workstation objects are clickable and expose agent profile feedback.
- [x] Agent panels open from 3D workstations and destination cards, and close correctly.
- [x] Local conversation preview accepts input and displays clearly labelled sample responses.
- [ ] Verify conversation input, scrolling, and responsive layout in a browser.

## Compatibility and performance
- [ ] Chrome desktop.
- [ ] Edge desktop.
- [ ] Tablet viewport.
- [ ] Mobile viewport.
- [ ] WebGL unavailable / unsupported fallback.
- [ ] Reduced-motion preference.
- [ ] No severe console errors or avoidable asset-loading failures.

## Deployment
- [ ] Vercel project uses repository root (`./`).
- [ ] Preview deployment succeeds.
- [ ] Preview URL is reachable independently of the main website.
- [x] Main Mystery Gacha repository and deployment remain separate.
