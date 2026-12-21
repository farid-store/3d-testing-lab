# Project Scope — Golden Break Capital 3D Trading World

## Vision
Build the Golden Break Capital virtual trading office as a production-oriented web experience: an explorable 3D environment connected to the existing Golden Break Hub / Mystery Gacha backend.

## Product boundaries
- This repository owns the 3D frontend, scene, UI, and its Next.js server-side integration routes.
- The Mystery Gacha repository remains the source of truth for authentication validation, member levels, credits, gacha economy, rewards, notifications, and gated trading signals.
- MT5 showcase portfolio data is read from the approved public portfolio endpoint and sanitized by this app's server route.
- YouTube search is proxied server-side; API keys must never be exposed to the browser.
- AI agent conversations remain local demonstrations until a real provider, privacy model, and server-side credential handling are approved.

## Core experience
1. Virtual office with rooms, workstations, NPC activity, animated doors, and interactive 3D screens.
2. Six workspaces: Market Intelligence, Research, Strategy, Risk Management, Education, and Trading Lounge.
3. Live portfolio panel and Portfolio Wall, using only fields approved for public display.
4. Golden Break Hub panels: Events, Partner, Misi, Gacha, Signals, Notifikasi, and Akun.
5. Responsive navigation, keyboard shortcuts, reduced-motion support, and WebGL fallback.

## Integration and security rules
- All Mystery Gacha browser requests go through `/api/mg/*`; the server route uses a fixed HTTPS origin and endpoint/method allowlists.
- The Mystery Gacha backend remains authoritative. Never calculate or trust member level, credits, rewards, or authorization in the browser.
- Gated signals and account-specific information require Firebase ID token verification and backend level checks. Never bypass backend authorization.
- Do not add service-account credentials, admin tokens, private keys, or user account data to this repository.
- Environment variables with `NEXT_PUBLIC_` are public browser configuration only.
- Any new proxied endpoint must be checked for method, authentication, request size, response size, caching, and rate-limit behavior.

## Non-goals
- Replacing or copying the Mystery Gacha backend.
- Moving Gacha/economy/business rules into the 3D frontend.
- Claiming AI agents are live while they still use demo responses.
- Embedding gated Mystery Gacha trading tools through cross-domain session-cookie workarounds.
- Adding paid AI/API services without explicit approval.

## Completion principle
A feature is complete only after source review, TypeScript check, production build, and browser/API verification appropriate to its risk. A successful build alone does not prove live Firebase, backend, or Vercel configuration works.
