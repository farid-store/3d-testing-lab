# Architecture — Golden Break Capital 3D Trading World

## Application boundary

This repository contains the Next.js frontend for the Golden Break Capital 3D web experience. It is a separate deployment from the Mystery Gacha backend, but it is **integrated with that backend** through server-side API routes.

- 3D frontend and server proxy: this repository.
- Member authentication validation, level, credits, Gacha, rewards, notifications, and gated signals: Mystery Gacha backend.
- Public MT5 portfolio snapshot: Golden Break Hub public portfolio endpoint.
- YouTube search: this app's server route and YouTube Data API.

The browser must not become the source of truth for member permissions, credits, reward outcomes, or gated trading data.

## Runtime structure

```text
Next.js App Router
├── app/page.tsx
│   ├── Homepage / workspace navigation / overlays
│   └── components/WorldCanvas.tsx
│       └── React Three Fiber Canvas
│           ├── World context
│           ├── Office / rooms / furniture / screens
│           ├── Characters / animation / doors
│           └── CSS3D bridge for embedded live DOM screens
├── app/api
│   ├── portfolio/route.ts       public portfolio proxy + DTO sanitization
│   ├── mg/[...path]/route.ts    allowlisted Mystery Gacha backend proxy
│   └── youtube/search/route.ts  server-side YouTube search
├── components
│   ├── hub/                     Golden Break Hub data, auth, panels, types
│   ├── world/                   3D scene, layout, materials, markets, screens
│   ├── PortfolioPanel.tsx       live portfolio and available trade history
│   ├── usePortfolio.ts          polling hook
│   └── AgentChatDemo.tsx        local canned-response preview, not live AI
└── lib
    ├── firebaseClient.ts        lazy Firebase Auth client
    └── links.ts                 Golden Break Hub external link
```

## Rendering strategy

- Next.js App Router; the 3D scene is client-rendered with React Three Fiber and Three.js.
- Live monitor content uses a CSS3DRenderer layer behind the WebGL canvas. Transparent holes in the canvas expose the CSS3D DOM at the physical monitor plane.
- Opaque bezel/frame geometry must remain behind the screen plane. Geometry closer to the camera than the transparent aperture can occlude the live display.
- Portfolio Wall React content mounts in an isolated DOM root. It does not inherit the R3F context; pass its data through props.
- WebGL fallback and reduced-motion handling are provided.

## Data flows

### Portfolio

```text
Golden Break Hub /api/admin/live-portofolio
  -> this app /api/portfolio
  -> sanitized PortfolioSnapshot
  -> usePortfolio polling hook
  -> PortfolioPanel + PortfolioWallScreen
```

The endpoint is a public showcase source. Only approved public DTO fields should be displayed. Do not add open-position details, private ticket data, or other gated information unless the backend exposes an authenticated endpoint and enforces access on the server.

### Mystery Gacha / Golden Break Hub

```text
Browser UI (useHub / HubPanel / 3D boards)
  -> same-origin /api/mg/*
  -> fixed HTTPS Mystery Gacha backend origin
  -> backend authentication + authorization + business rules
```

The proxy:
- Uses a fixed backend origin (optionally overridden by HTTPS `MG_BASE_URL`).
- Allows only explicitly listed paths and HTTP methods.
- Forwards the Firebase ID token as `Authorization: Bearer`; it does not forward browser cookies.
- Applies request size limits, a basic in-memory POST rate limit, timeout, and short cache for selected public GET requests.
- Does not decide member level, credits, reward outcomes, or signals access. The backend must make those decisions.

Before adding an endpoint, review its exact backend contract, allowed method, token requirement, response shape, caching, and abuse controls. An in-memory rate limiter is best-effort and is not a substitute for backend authorization or a distributed abuse-control layer.

### Firebase Auth

The client loads Firebase Auth lazily. The Firebase project must be the same project trusted by the Mystery Gacha backend. Configure the web app values with `NEXT_PUBLIC_FIREBASE_*` and add the deployed 3D domain to Firebase Authentication Authorized Domains. Never put service-account credentials or admin secrets in `NEXT_PUBLIC_*` variables.

### YouTube

The browser calls `/api/youtube/search`; `YOUTUBE_API_KEY` remains server-side. Do not expose the key in client components or HTML.

### Agent chat

Current agent chat is a local demonstration with fixed responses. It is not connected to an AI provider. Keep its status explicit until a secure server-side provider integration is implemented and approved.

## Deployment

Deploy this repository to the intended Vercel project with Root Directory `./` and production branch `main`. Configure required environment variables in Vercel. A successful build is necessary but does not prove that Firebase, backend API permissions, upstream portfolio freshness, or browser rendering work; complete the manual checklist before release.
