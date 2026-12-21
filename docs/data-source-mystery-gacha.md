# Sumber data: Mystery Gacha / Golden Break Member Hub

Dicatat dari pemeriksaan repo `mystery-gacha` (Next.js + Firebase). Web 3D mengambil data portfolio dari sana; dokumen ini merangkum apa yang ada dan apa yang boleh dipakai di web 3D.

## Alur data
```text
EA MT5 ──webhook──> Firestore project "funded-journey"
                      accounts/{accountId}                 snapshot akun (balance, equity, positions[], pendingOrders[], bars{tf}, mtf[], stats, guard flags, updatedAt)
                      accounts/{accountId}/history/{ticket} trade tertutup (type, symbol, volume, openPrice, closePrice, sl, tp, profit, swap, commission, netProfit, openTime, closeTime, durationSec)
                      (juga disebut di dokumentasi: dailyPnl, equityCurve, signals, commands)
Mystery Gacha ──> GET /api/admin/live-portofolio   (publik, tanpa auth, cache 60 dtk, fallback stale 5 mnt)
              ──> GET /api/member/realtime-signals  (wajib login, level >= Verified)
              ──> GET /api/member/realtime-signals/trade-detail?ticket=…  (wajib login, level >= Verified)
Web 3D        ──> GET /api/portfolio (proxy + sanitasi dari live-portofolio)
```

## Bentuk respons `live-portofolio` (yang dikonsumsi web 3D)
Akun: `label, broker, leverage, currency, connectionStatus (LIVE <=45 dtk, STALE <=120 dtk, OFFLINE), lastUpdatedMs, eaEnabled, eaVersion, sessionNow, guardStatus (SAFE|GUARD_ACTIVE|LOCKOUT|NEWS_BLACKOUT), openPositionsCount, balance, equity, floatingProfitUsd, dailyLossPct/Limit, overallLossPct/Limit`.
Statistik: `winRatePct, profitFactor, totalTrades, winsCount, lossesCount, tradingDays, netProfitUsd, profitPct, profitTargetPct, targetProgressPct, totalVolume, avgDurationSec`.
Daftar: `topPairs[5]` (symbol, trades, volume, winRatePct, netProfitUsd), `mtfSummary[]` (tf, dir, valid), **`recentTrades[5]`** (symbol, side, volume, closeTimeSec, durationSec, moveValue, moveUnit pts|pips, netProfitUsd, returnPct, isWin).

Catatan: `recentTrades` hanya 5 trade tertutup dan tidak memuat harga entry/SL/TP. Riwayat lebih panjang ada di sub-koleksi `history` (sumber membaca 150 dokumen tetapi hanya meneruskan 5).

## Batas akses (penting untuk web 3D)
- Level member: Member(1) < Verified(2) < VIP(3). Sinyal berjalan/pending (entry, SL, TP, RR) dan detail trade adalah konten **gated**; di Mystery Gacha hanya untuk Verified ke atas dan diperiksa di server.
- `live-portofolio` sengaja publik (showcase) walau berada di folder `api/admin`. Dokumentasi Mystery Gacha (AUD-05) merekomendasikan DTO publik tanpa data sensitif.
- Karena itu web 3D publik **hanya** menampilkan data setara `live-portofolio`. Menampilkan posisi berjalan / pending / detail ticket di web 3D publik akan melewati gating level; lakukan hanya setelah ada login Firebase + pemeriksaan level di server.
- Web API key Firebase project `funded-journey` tertanam di source Mystery Gacha. Itu key publik, tetapi keamanannya bergantung pada Firestore Rules; jangan menyalinnya ke repo 3D, gunakan env var bila perlu akses langsung.

## Status penerapan di web 3D (v0.10.0)
Selesai: events, partner & banner, misi (daftar + progres), gacha (paket, undi, reveal), check-in harian, signals berjalan (Verified+), notifikasi, login & level, lampu status server dari data portfolio. Lihat CHANGELOG 0.10.0 untuk yang sengaja belum dikerjakan.

## Yang bisa diterapkan di web 3D (urutan saran)
1. (Selesai v0.9.0) Riwayat trade tertutup, statistik, top pair, tren MTF dari `live-portofolio`.
2. Minta Mystery Gacha menaikkan `recentTrades` dari 5 menjadi mis. 30–50 dan menambah DTO publik (tanpa accountId).
3. Kurva ekuitas / PnL harian (`equityCurve`, `dailyPnl`) sebagai grafik di panel atau di layar dinding.
4. Feed alert publik terbatas (event "posisi ditutup") dari `system/vipSignalTracker`, tanpa detail entry/SL/TP.
5. Login Firebase + level (Member/Verified/VIP) untuk membuka panel sinyal berjalan di web 3D, memakai pola `requireUser` + `LEVEL_RANK` dari Mystery Gacha.
6. Terminal/alat dari Mystery Gacha (`/t/terminal`, backtest, akun) sebagai layar interaktif di kantor 3D, mengikuti `minLevel` tiap alat.
