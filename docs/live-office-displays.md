# 3D Office live displays

Status fitur integrasi Claude untuk 3D Office:

- **Portfolio Wall**: ringkasan akun Golden Break dari endpoint yang sudah disanitasi melalui `/api/portfolio`; polling 30 detik, berhenti saat tab tersembunyi, mempertahankan data terakhir saat refresh gagal, serta menampilkan loading/error/empty state. Konten dirender pada React root terpisah di permukaan CSS3D.
- **10 monitor trading**: TradingView Advanced Chart dimuat saat kamera mendekat. Mapping default per urutan monitor: XAU/USD, EUR/USD, GBP/USD, USD/JPY, AUD/USD, USD/CAD, BTC/USDT, ETH/USDT, XAG/USD, DXY. Pair dan timeframe tetap dapat diubah dari remote monitor.
- **Ticker dinding**: TradingView Ticker Tape dengan daftar simbol yang sama.
- **Meeting display**: TradingView Economic Calendar, difilter untuk US, UK, EU, dan Japan serta seluruh tingkat kepentingan. Widget dimuat saat kamera mendekat dan fallback canvas dipakai saat belum aktif.
- **TV ruang media**: remote pencarian YouTube dan Bilibili, pemutaran langsung melalui embed, serta input URL HTTPS M3U8. Daftar hasil menampilkan thumbnail, judul, channel/sumber, dan status live.
- **HLS proxy**: `/api/hls?url=<https-m3u8-url>` menulis ulang URI playlist dan meneruskan segmen. Proxy membatasi HTTPS/port standar, memeriksa DNS publik untuk setiap redirect, mem-pin alamat hasil DNS pada request upstream, membatasi redirect, ukuran playlist, timeout, dan laju permintaan. Gunakan hanya stream yang memang berhak diakses.
- **Server room**: indikator rak mengikuti status koneksi portfolio dan guard. Area akses dari koridor tetap dibiarkan kosong; rak berada lebih dalam di ruang server.

## Environment

- `YOUTUBE_API_KEY`: diperlukan untuk pencarian YouTube; tidak diperlukan untuk pemutaran link YouTube langsung.
- Pencarian Bilibili menggunakan endpoint publik dari server tanpa API key.
- HLS playback memakai hls.js dari CDN pada browser tanpa dukungan HLS native; Safari dapat memakai pemutar native.
- `GBC_LIVE_PORTFOLIO_URL`: optional override untuk sumber ringkasan portfolio.

## Notes

- TradingView widgets dan video embeds adalah konten pihak ketiga; availability, wilayah, embed permission, dan delay data mengikuti provider.
- URL M3U8 harus HTTPS. Playlist/segmen yang membutuhkan cookie, header khusus, DRM, atau skema kunci yang tidak didukung dapat gagal diputar.
- Economic Calendar adalah widget pihak ketiga, bukan feed kalender internal.
- CSS3D screens harus tetap berada di dalam bezel monitor dan mengikuti depth/occlusion objek 3D. Jangan mengganti layar dengan floating overlay di atas canvas.
