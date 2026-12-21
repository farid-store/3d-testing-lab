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
- [ ] Vercel Root Directory is `./` and production branch is `main`.
- [ ] Required environment variables are configured in the correct Vercel environments.
- [ ] Production deployment corresponds to the merged commit.
- [ ] Smoke test the deployed site and inspect browser console/network errors.
