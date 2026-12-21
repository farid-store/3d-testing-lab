# 3D Office live displays

## Trading floor
- **10 physical trading monitors** render TradingView Advanced Chart only when the camera approaches the screen. Default monitor mapping is fixed: XAU/USD, EUR/USD, GBP/USD, USD/JPY, AUD/USD, USD/CAD, BTC/USDT, ETH/USDT, XAG/USD, and DXY.
- Pair and timeframe are configurable per monitor from the monitor remote. Each screen remains embedded in its physical bezel; it is not rendered as a floating page overlay.
- **Ticker Tape** uses the same configured symbol set.

## Meeting room
- The meeting display mounts TradingView Economic Calendar when enabled and the camera is within its activation distance.
- Calendar country filter: US, UK, EU, and Japan; all importance levels. This is a third-party widget, not an internal event feed.
- The 3D Hub boards for Events, Misi, Partner, and Signals remain part of the main app and are not replaced by the calendar.

## Media room
- **YouTube**: search via `/api/youtube/search`, direct watch/shorts/live/embed links, and duration metadata. API key remains server-side.
- **Bilibili**: search via `/api/bilibili/search` and playback via the Bilibili player embed. Availability may depend on region, account, and embed restrictions.
- **HLS / M3U8**: paste a direct HTTPS playlist URL. Safari uses native HLS when available; other supported browsers load hls.js. Playback is proxied through `/api/hls`.
- Search results can be displayed as Grid or List. Results show thumbnail, title, channel/provider, duration when available, and live indicator for YouTube.
- Some sources block embedding, require cookies/headers, use DRM, or restrict geographic access. Such sources cannot be guaranteed to play.

## HLS proxy security boundaries
- Accepts HTTPS URLs on standard port only; rejects credentials and local/private IP destinations.
- Resolves every redirect destination and pins the resolved public IP for the upstream TLS request to reduce DNS-rebinding/SSRF risk.
- Redirects are limited to four hops; request timeout is 12 seconds.
- Playlist body is limited to 2 MiB; proxied media segments are limited to 32 MiB.
- Only recognized HLS/media content types are passed through. Playlist URIs are rewritten to the same-origin proxy.
- Basic in-memory rate limiting is best-effort only. Serverless instances do not share this memory; production abuse controls must also exist at the hosting/WAF layer.
- Use only stream URLs that the site operator is authorized to access and redistribute. This proxy does not bypass DRM, login, or access controls.

## Mobile controls
- One-finger gesture rotates the 3D camera.
- Two-finger gesture uses dolly/zoom and pan.
- Desktop OrbitControls remain available. Actual gesture behavior must be verified on mobile Safari and Chrome Android.

## Environment variables
- `YOUTUBE_API_KEY`: required for YouTube search. Direct YouTube playback does not require it.
- `GBC_LIVE_PORTFOLIO_URL`: optional HTTPS override for the public portfolio snapshot endpoint.
- Firebase variables are documented in the root README and `DOKUMENTASI.md`.

## Verification checklist
- [ ] All 10 monitor symbols load in TradingView and remain inside their physical bezels.
- [ ] Monitor pair/timeframe controls update the correct monitor only.
- [ ] Economic Calendar appears on the meeting display when approached.
- [ ] YouTube search, direct links, duration labels, and playback work.
- [ ] Bilibili search returns results and playable items work in the target region.
- [ ] HLS works with a known, authorized, non-DRM HTTPS test stream in Safari and Chrome/Edge.
- [ ] Invalid HTTP, localhost, private IP, redirect to private IP, oversized playlist, and oversized segment requests are rejected.
- [ ] One-finger rotate and two-finger pan/zoom work on mobile without breaking desktop controls.
