# 3D Office live displays

Status sesuai kode saat ini (v0.8.0):

- **Portfolio Wall**: (sumber data dan batas akses: lihat `docs/data-source-mystery-gacha.md`) ringkasan akun yang sudah disanitasi lewat `/api/portfolio` (polling 30 detik, dijeda saat tab tersembunyi). Bila gagal, data terakhir tetap tampil dengan peringatan. Dirender di React root terpisah pada permukaan CSS3D.
- **Monitor meja (10 layar)**: widget TradingView Advanced Chart, dimuat saat kamera mendekat (`near = 11`). Pair dan timeframe dapat diubah dari panel monitor; default di `world/markets.ts`.
- **Ticker dinding**: widget TradingView Ticker Tape.
- **TV ruang media**: iframe YouTube (pencarian lewat `/api/youtube/search`, butuh `YOUTUBE_API_KEY`).
- **Display meeting, layar arcade, mode demo TV**: visual simulasi lokal (canvas), bukan data live.

Belum diimplementasikan (sebelumnya sempat tertulis): stream HLS/M3U8 beserta proxy-nya, dan widget kalender ekonomi TradingView.
