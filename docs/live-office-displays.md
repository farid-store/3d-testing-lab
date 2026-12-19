# 3D Office live displays

- Account wall: fetches only the sanitized portfolio summary through `/api/portfolio`.
- Individual desk screens: lazy-load distinct TradingView advanced-chart symbols when the camera approaches a workstation.
- Meeting display: TradingView economic calendar with USD/EUR/GBP/JPY event filters.
- Media room: YouTube embed or an authorized HLS/M3U8 stream through the same-origin HLS proxy.
- Server-room storage racks are positioned to leave the door approach unobstructed.

The portfolio endpoint is polled by the client every 30 seconds. The upstream Mystery Gacha portfolio route uses its own approximately 60-second cache, so freshness follows the upstream account timestamp/status rather than tick-by-tick chart prices.

The IPTV proxy is derived from the existing Telegram Drive HLS proxy and keeps its URL validation, private-host blocking, redirect checks, and rate limiting. Use only streams you are authorized to view.
