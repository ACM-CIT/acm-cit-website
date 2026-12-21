# Decision 002: Native Direct-3D Initialization and Direct Manipulation (`v1.1.0`)

- **Status:** Accepted by project owner (2026-12-21) for `r9` / `v1.1.0`.
- **Requirement:** Remove the `Standard` / `Immersive 3D` mode toggle and visible camera-control toolbars (`Pause/Resume`, `Reset view`, `Rotate`, `Zoom`, `Corridor overview`, `Step back/forward`). Initialize Monument (`/`), Events Topology (`/events/`), and Spatial Sanctum (`/chronicle/`) directly as interactive 3D scenes with intuitive mouse, trackpad, touch, and keyboard manipulation, readable responsive HTML labels, and daylight-calibrated Light Mode alongside preserved Black & Amber Dark Mode.
- **Known facts:**
  - `r8` required explicit radio opt-in and displayed a multi-button camera bar.
  - On `360px` viewports, miniature world-space `CanvasTexture` sprite labels in Topology were unreadable (`~6–8px`).
  - Dynamic `import()` keeps all Three.js/R3F code outside the initial route JS chunks measured by `validate:export`.
- **Constraints:** Preserve `output: 'export'`, static SEO/semantic HTML, zero new dependencies (`@react-three/drei` remains excluded), existing HTML (`< 40,000 B`) and initial route JS (`< 150,000 B` gzip / `< 130,000 B` Brotli) ceilings, strict dependency boundaries, and WCAG 2.1 AA accessibility.
- **Options evaluated:**
  1. _Keep dual-mode toggle_ — rejected by owner; adds friction and hides the chapter's flagship spatial work behind an extra click.
  2. _Synchronous SSR/initial-bundle 3D import_ — rejected; breaks static export SSR and blows initial route JS budgets.
  3. _Post-hydration lazy direct 3D with automatic fallback + direct gestures + projected HTML annotations_ — **selected**.
- **Trade-offs & consequences:**
  - Capable WebGL2 browsers automatically download the lazy 3D chunk and allocate one WebGL2 context per page after initial HTML paint (vs zero contexts before opt-in in `v1.0.0`).
  - Removing continuous nonessential autoplay (`frameloop="demand"` after damped settle / entrance stagger) eliminates the need for a `Pause motion` button and substantially reduces idle GPU/battery draw on mobile devices.
  - `Save-Data`, missing WebGL2, chunk errors, render exceptions, and `webglcontextlost` degrade automatically to static semantic posters and full archive HTML.
  - Wheel zoom engages only on pinch (`ctrlKey`), `Shift`+wheel, or after the visitor engages/focuses the canvas, preventing accidental vertical page-scroll trapping.
- **Verification required:** Full pinned Linux `Node v24.22.3 / npm 12.2.3` gates, `validate:export`, deterministic packaging, multi-viewport (`1920`, `1440`, `1024`, `768`, `430`, `390`, `360`) Light+Dark WebGL2 visual/gesture/fallback/context-recovery testing, Axe WCAG 2.1 AA, and independent review.
