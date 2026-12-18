# Architecture

## Isolation model
This repository is a standalone Next.js application. Its package manifest, Next.js configuration, TypeScript configuration, app source, components, documentation, and skills all live at the repository root.

The Mystery Gacha application is a separate repository and is not a dependency of this prototype.

## Structure
```text
.
  app/
    globals.css
    layout.tsx
    page.tsx
  components/
    AgentChatDemo.tsx
    WorldCanvas.tsx
  skills/
  package.json
  next.config.mjs
  tsconfig.json
```

## Rendering strategy
- Next.js App Router for the standalone shell and routes.
- React Three Fiber / Three.js for the interactive 3D scene.
- Keep browser-only 3D modules behind client component boundaries.
- Load expensive scene assets progressively.
- Provide a lightweight fallback when WebGL is unavailable.

## Data and agent strategy
Start with local typed configuration and deterministic demo responses. Do not introduce Firebase, authentication, external AI providers, or secrets until a later scope decision.

## Deployment
Create a separate Vercel project connected to this repository. Use the repository root (`./`) as Root Directory and the `main` branch for the initial deployment. Verify build logs before treating the prototype as ready.
