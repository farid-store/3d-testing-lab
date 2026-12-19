# Golden Break 3D Office — integration notes

## Source layout
- `components/WorldCanvas.tsx`
- `components/world/*` (8 modules)

## Integration requirements
- Keep the existing `app/page.tsx` and `AgentChatDemo` component; the uploaded source is a modular replacement for the 3D renderer, not a replacement for the app shell.
- The existing page already owns its workspace rail, employee detail panel, and bottom navigation. Render the canvas as `<WorldCanvas showHud={false} ... />` to avoid stacking the renderer's optional HUD on top of those controls.
- `WorldCanvas` exports `AgentId` and accepts `onSelect`, `focusAgent`, `showHud`, and `seed`.
- The generated TV / meeting-display canvases are local demo visuals, not live market data.

## Review notes
- Screen textures are initialized in a client effect after the Canvas scene mounts. The 3D scene waits for them before mounting monitors, TV, meeting display, and arcade meshes, preventing a first-render null access.
- Character movement is graph-based with seeded activity selection, animated doors, and basic character-to-character forward-spacing. `OBSTACLES` is currently descriptive navigation/test data; it is not a full continuous collision solver.
- A full dependency-backed TypeScript / Next production build still needs to run in the repository's CI/Vercel environment.
