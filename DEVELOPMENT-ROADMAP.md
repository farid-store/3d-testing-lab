# Development Roadmap

## Phase 0 — Repository and integration foundation
- [x] Import the v0.10.0 archive into a dedicated branch and verify all 49 archive files before overlay.
- [x] Keep changes isolated from `main` until review and validation.
- [x] Identify the 3D frontend, Mystery Gacha backend, MT5 portfolio source, and deployment boundary.
- [x] Complete initial code review and merge the integrated v0.10.0 + Claude feature set to `main` (PR #1 and PR #2).

## Phase 1 — 3D experience
- [x] Next.js App Router and React Three Fiber scene.
- [x] Virtual office, rooms, NPCs, doors, interactive monitors, and CSS3D live screens.
- [x] Six workspace identities and responsive overlay navigation.
- [x] WebGL fallback and reduced-motion handling.
- [x] Ten TradingView monitor pair mapping and per-monitor controls.
- [x] TradingView Economic Calendar embedded in the meeting-room screen.
- [x] YouTube/Bilibili/HLS media remote with Grid/List result layouts and YouTube duration metadata.
- [x] Mobile one-finger rotate and two-finger dolly/pan mapping.
- [ ] Browser QA on Chrome/Edge desktop, tablet, and mobile.
- [ ] Performance pass for lower-powered devices and mobile GPUs.

## Phase 2 — Portfolio and market displays
- [x] Server-side portfolio proxy and sanitized snapshot DTO.
- [x] Portfolio panel, Portfolio Wall, stats, top pairs, MTF summary, and available trade history.
- [x] Polling pause while tab is hidden and stale-data retention after transient failures.
- [ ] Verify production endpoint payload and freshness against the live MT5 source.
- [ ] Verify TradingView/YouTube screens and all configured market symbols in real browsers.

## Phase 3 — Golden Break Hub integration
- [x] Server proxy with fixed backend origin and endpoint/method allowlists.
- [x] Public Events, Partner, challenge, and Gacha package data.
- [x] Firebase Google sign-in client using the same Firebase project as Mystery Gacha.
- [x] Member profile, check-in, Gacha pull/reveal, notifications, and gated signals UI.
- [x] Keep credit, reward, level, and authorization decisions on Mystery Gacha backend.
- [ ] End-to-end test with production Firebase and real member accounts at each access level.
- [ ] Verify each proxy path and request/response contract against the deployed backend.

## Phase 4 — Production hardening
- [x] Vercel deployment for merged commit `b2562b97c53e1c0e1918c4311fda1b4ddbc75754` reported `success`; production build/deploy completed.
- [ ] Run explicit `npm run typecheck` and browser runtime QA; Vercel build success does not replace all manual tests.
- [ ] Resolve every remaining runtime issue found during manual audit.
- [ ] Verify required Vercel environment variables and Firebase Authorized Domains.
- [ ] Browser smoke test and inspect console/network errors.
- [ ] Verify accessibility, keyboard operation, responsive layouts, and reduced-motion behavior.
- [ ] Confirm no secrets or private account data are committed.

## Phase 5 — Release
- [x] Review the complete feature diff against `main`.
- [x] Merge the Claude office feature integration into `main`.
- [x] Vercel reported successful deployment for the merged `main` commit.
- [ ] Verify the production URL and all third-party widgets in a real browser.
- [ ] Record the deployed commit and remaining known limitations.
