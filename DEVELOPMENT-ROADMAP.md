# Development Roadmap

## Phase 0 — Repository and integration foundation
- [x] Import the v0.10.0 archive into a dedicated branch and verify all 49 archive files before overlay.
- [x] Keep changes isolated from `main` until review and validation.
- [x] Identify the 3D frontend, Mystery Gacha backend, MT5 portfolio source, and deployment boundary.
- [ ] Complete code review and production validation before merging to `main`.

## Phase 1 — 3D experience
- [x] Next.js App Router and React Three Fiber scene.
- [x] Virtual office, rooms, NPCs, doors, interactive monitors, and CSS3D live screens.
- [x] Six workspace identities and responsive overlay navigation.
- [x] WebGL fallback and reduced-motion handling.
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
- [ ] Run `npm ci`, `npm run typecheck`, and `npm run build` in CI with the supported Node version.
- [ ] Resolve every build/type/runtime issue before merge.
- [ ] Verify required Vercel environment variables and Firebase Authorized Domains.
- [ ] Browser smoke test and inspect console/network errors.
- [ ] Verify accessibility, keyboard operation, responsive layouts, and reduced-motion behavior.
- [ ] Confirm no secrets or private account data are committed.

## Phase 5 — Release
- [ ] Review the complete diff against `main`.
- [ ] Merge only after checks and user approval.
- [ ] Deploy `main` to the intended Vercel project and verify the production URL.
- [ ] Record the deployed commit and remaining known limitations.
