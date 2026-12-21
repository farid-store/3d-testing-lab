# Development Roadmap

## Phase 0 — Isolation and safety
- [x] Create a dedicated feature branch.
- [x] Establish the isolated project folder and baseline documentation.
- [x] Verify no paths outside the isolated project are changed.
- [x] Record baseline repository and deployment assumptions.

## Phase 1 — Product and design specification
- [x] Define the initial experience scope and design direction.
- [x] Define the initial destination areas and agent roles.
- [x] Document architecture and development standards.

## Phase 2 — Standalone application foundation
- [x] Add isolated package manifest and app configuration.
- [x] Add Next.js App Router shell and global styles.
- [x] Add Three.js / React Three Fiber scene foundation.
- [x] Verify local install, typecheck, and production build (v0.8.0).
- [ ] Verify dev server in a real browser.

## Phase 3 — 3D world
- [x] Build the first central command-room environment prototype.
- [x] Add six workstation zones with differentiated base materials, accent strips, and individual backboard display identities; separate architectural rooms remain future work.
- [x] Add initial lighting, materials, room structure, and orbital camera controls.
- [x] Add WebGL-unavailable fallback and reduced-motion handling.
- [ ] Add low-performance quality tier (instancing, shadow map, chart count).

## Phase 4 — Agents and interactions
- [x] Add six agent identities and workstation placements.
- [x] Add click interactions for 3D workstations and destination cards.
- [x] Add contextual agent profile panels.
- [x] Add local canned-response conversation previews (AI is not connected).
- [x] Add zone navigation from specialist cards with smooth camera focus and return-to-overview behavior.
- [x] Add subtle animated activity beacons and on-screen interaction guidance.
- [x] Escape closes agent panel / exits screen focus; ARIA state on agent and area buttons.
- [ ] Full keyboard navigation inside the 3D scene.

## Phase 5 — Quality and performance
- [ ] Test desktop, tablet, and mobile.
- [ ] Test keyboard and pointer interaction.
- [ ] Optimize geometry, textures, draw calls, and loading.
- [ ] Check WebGL fallback and reduced-motion behavior.
- [ ] Pass production build and browser smoke tests.

## Phase 6 — Independent preview deployment
- [x] Create separate Vercel project.
- [x] Root Directory `./`.
- [ ] Configure only required environment variables.
- [ ] Deploy and verify preview URL.
- [ ] Record deployment details in this README.

## Phase 7 — Review and optional integration
- [ ] User reviews the standalone experience.
- [ ] Document approved changes.
- [ ] Consider integration with the main site only after explicit approval.
