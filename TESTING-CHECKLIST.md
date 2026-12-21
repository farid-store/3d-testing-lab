# Testing Checklist

## Repository and secrets
- [ ] Confirm the PR diff contains only intended 3D frontend, integration, documentation, and CI files.
- [ ] Confirm no `.env.local`, service-account key, admin token, or private account data is committed.
- [ ] Confirm Mystery Gacha backend repository and production data are not modified by this repository.

## Automated validation
- [ ] `npm ci --no-audit --no-fund` on supported Node 24.x.
- [ ] `npm run typecheck`.
- [ ] `npm run build`.
- [ ] GitHub Actions reports success for the exact PR head commit.

## Claude office features — newly integrated
- [ ] Verify ten monitor defaults in order: XAU/USD, EUR/USD, GBP/USD, USD/JPY, AUD/USD, USD/CAD, BTC/USDT, ETH/USDT, XAG/USD, DXY.
- [ ] Change pair and timeframe on each monitor; confirm only the selected physical screen changes.
- [ ] Approach the meeting-room display and confirm TradingView Economic Calendar loads inside its bezel.
- [ ] Open YouTube TV, search a video, inspect duration metadata, use Grid and List views, and play a result.
- [ ] Paste supported YouTube watch, youtu.be, Shorts, Live, and Embed URLs.
- [ ] Search Bilibili and play a result; verify region/embed restrictions are reported as provider limitations.
- [ ] Test a known, authorized, non-DRM HTTPS HLS/M3U8 stream in Safari and Chrome/Edge.
- [ ] Confirm HTTP URLs, localhost/private IP destinations, redirects to private IPs, invalid playlists, and oversized media are rejected by the HLS proxy.
- [ ] On mobile, verify one-finger rotation and two-finger dolly/pan; confirm desktop OrbitControls remain functional.
- [ ] Confirm all widgets remain physically embedded in their 3D screens/bezel and no floating duplicate screen appears.

## 3D experience
- [ ] Homepage and 3D scene render without console errors.
- [ ] Orbit, zoom, camera focus, room navigation, and screen focus work.
- [ ] NPCs, doors, furniture, interactive objects, and all ten rooms render correctly.
- [ ] Portfolio Wall and live screens are visible and not occluded by geometry.
- [ ] WebGL-unavailable fallback is readable.
- [ ] Reduced-motion preference pauses character movement.
- [ ] Desktop, tablet, and mobile layouts are usable.

## Portfolio and market data
- [ ] `/api/portfolio` returns the expected sanitized DTO from the live source.
- [ ] LIVE / STALE / OFFLINE states match source freshness.
- [ ] Balance, equity, floating P/L, loss limits, guard, EA status, stats, top pairs, and MTF match source values.
- [ ] Signal history is displayed only when the source provides it; empty/missing data is not fabricated.
- [ ] Polling pauses in hidden tabs and stale data remains visible after transient failure.
- [ ] TradingView symbol configuration and YouTube search work on production domain.

## Mystery Gacha / Golden Break Hub
- [ ] Public Events, Partner, Misi, and Gacha package data load from the backend.
- [ ] Firebase Google sign-in succeeds using the same project as Mystery Gacha.
- [ ] Firebase Authorized Domains include the deployed 3D domain.
- [ ] Member profile and credit balance match backend values.
- [ ] Daily check-in follows backend eligibility and reward response.
- [ ] Gacha 1x/10x, pending reveal recovery, and reward confirmation behave correctly.
- [ ] A failed reward confirmation does not hide the pending reveal.
- [ ] Signals remain locked for Member and are available only to eligible Verified/VIP accounts.
- [ ] Notifications load and mark-read actions are confirmed by backend.
- [ ] Requests not present in the server allowlist are rejected.
- [ ] No client-side code can override level, credits, reward, or authorization decisions.

## Deployment
- [x] PR #2 merged to `main`; merged commit: `b2562b97c53e1c0e1918c4311fda1b4ddbc75754`.
- [x] Vercel reported deployment status `success` for the merged commit.
- [ ] Vercel Root Directory is `./` and production branch is `main`.
- [ ] Required environment variables are configured in the correct Vercel environments.
- [ ] Production deployment corresponds to the merged commit.
- [ ] Smoke test the deployed site and inspect browser console/network errors.
