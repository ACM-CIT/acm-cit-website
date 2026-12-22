# ACM CIT Computational Heritage

First-visit presentation uses the warm alabaster and linen light theme paired
with high-contrast burnt amber defined on `:root` in `src/app/globals.css`,
while preserving the original Black & Amber computational heritage palette under
`[data-theme="dark"]` (toggled from the header and persisted via `localStorage`
before first paint through `public/theme-init.js`). In light mode, Monument
(`/`) and Events Topology (`/events/`) adopt daylight-calibrated architectural
studio palettes (anodized slate strata, warm limestone-sand ground, soft
contact shadows, and high-contrast screen-space HTML annotations) blended with
the warm alabaster shell, while Spatial Sanctum (`/chronicle/`) intentionally
preserves its cinematic dark obsidian exhibition corridor inside a recessed
gallery frame. The owner-approved CIT entrance arch photograph layers behind
the homepage hero with a calibrated directional scrim. Preserve photographic
color and use institutional marks in their authentic colors. Space Grotesk sets
large headlines and Inter Variable supports reading, labels, tabular numerals
and controls (with a 12px floor across UI hints and diagram labels).

The chapter's archive defines the visual hierarchy. Give photo albums a
variable-size cover wall with their titles, years and image counts in HTML.
Place human activity near the institutional story. Keep image captions factual,
keep poster aspect ratios intact and prefer direct chapter and event links.
Weathering, metallic surfaces and amber light are reserved for the three
heritage scenes, where they explain layers, groups or exhibitions.

Use steady layouts for reading and use motion to confirm an action. Native CSS
owns small hover, focus and press transitions. The Gallery's deferred Motion
viewer owns image projection, slide changes and swipe response. Anime.js
owns Monument assembly group offsets. React Three Fiber owns camera motion,
render scheduling (`frameloop="demand"` after damped settle) and WebGL
lifecycle. A single property has one animation owner. All three heritage
experiences initialize directly as interactive WebGL2 after hydration — with
zero user-facing Standard/Immersive selectors or camera-control toolbars —
driven by direct manipulation (mouse/touch drag orbit or horizontal corridor
scrub, pinch or focused/ctrl-wheel zoom, click/tap selection, double-click
reset, and keyboard arrows/`+`/`-`/`0`). Static semantic HTML, archival
posters, `Save-Data`, WebGL unavailability, chunk failure, render errors, and
context-loss recovery remain automatic technical safeguards.

All design reviews use the verified rendered site in desktop, tablet and
mobile compositions. Review selection states, the corresponding record links,
focus order and document scroll alongside the initial view.
