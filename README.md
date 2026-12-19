# Golden Break 3D Zone

An independent 3D experience prototype for Golden Break Capital, inspired by immersive agent/workspace experiences such as hannn.my.id/agents.

## Project status
- Current phase: interactive 3D world prototype; local verification and deployment remain.
- Current implementation: six specialist workstations, distinct zone displays, selectable agent profiles, local-only conversation previews, animated activity beacons, and smooth camera focus navigation.
- AI services, authentication, member data, and live market feeds are not connected.
- Build/browser verification: pending; do not treat the prototype as production-ready yet.
- Deployment: not configured yet; no preview URL exists.
- This repository is independent from the Mystery Gacha application.

## Local development
Run these commands from the repository root:

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

Production verification:

```bash
npm run typecheck
npm run build
npm start
```

## Documentation
- [Dokumentasi teknis lengkap / handoff Claude](./DOKUMENTASI.md)
- [Project scope](./PROJECT-SCOPE.md)
- [Design system](./DESIGN-SYSTEM.md)
- [Architecture](./ARCHITECTURE.md)
- [Development roadmap](./DEVELOPMENT-ROADMAP.md)
- [Testing checklist](./TESTING-CHECKLIST.md)
- [Changelog](./CHANGELOG.md)
- [Skills](./skills/)

## Deployment
Import this repository into a new Vercel project and keep Root Directory set to `./` (repository root). The project uses Next.js defaults. No preview URL exists yet; record it here only after deployment succeeds.

## Repository boundary
This repository contains only the standalone Golden Break 3D Zone project. Do not add Mystery Gacha production files, credentials, API keys, or private user data.
