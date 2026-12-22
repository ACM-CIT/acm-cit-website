# Self-Hosted Font Provenance

Fonts live locally under `src/app/fonts/` and are bundled at build time via `next/font/local`. Zero runtime CDN requests (`font-src 'self'` CSP intact).

| Family                   | File                                                  | Upstream Source                            | License                               |  Bytes | SHA-256                                                            |
| :----------------------- | :---------------------------------------------------- | :----------------------------------------- | :------------------------------------ | -----: | :----------------------------------------------------------------- |
| Space Grotesk (Variable) | `src/app/fonts/space-grotesk-latin-wght-normal.woff2` | `@fontsource-variable/space-grotesk@5.3.0` | SIL Open Font License 1.1 (`OFL-1.1`) | 22,288 | `0640890476FC1198AB4DE571FB658DE443C4D85B66466EC09534A8737AB1CE9D` |
| Inter (Variable `wght`)  | `src/app/fonts/inter-latin-wght-normal.woff2`         | `@fontsource-variable/inter@5.3.2`         | SIL Open Font License 1.1 (`OFL-1.1`) | 48,368 | `7607354F1C7C3AFFAA83D5EFBC70B35528D5F4A9D2976F5537C21A5FFC9CAA90` |

Total self-hosted font payload (all weights): **70,656 bytes (~69.0 KB)** compressed WOFF2.

## Selection Rationale (`r12` A/B Evaluation)

Compared five systems side-by-side on rendered `r11` pages (`evidence/screenshots/font-ab/`):

1. **Space Grotesk + Plus Jakarta Sans** (`49.6 KB`, baseline): warm, friendly, slightly softer small-text hinting at 1× desktop.
2. **Space Grotesk + Inter** (`69.0 KB`, **selected**): preserves `Space Grotesk` computational-heritage display identity while upgrading UI/body copy, tabular numerals, and glyph disambiguation (`1`/`l`/`I`/`0`) with identical 3-line hero balance (`leadH: 82px`).
3. **Space Grotesk + IBM Plex Sans** (`66.4 KB`): wider horizontal metrics pushed the hero lead onto a 4th line (`leadH: 110px`), disrupting vertical symmetry beside the Monument.
4. **Inter single-family** (`47.2 KB`): crisp and neutral, but removes the chapter's distinctive display voice.
5. **IBM Plex Sans single-family** (`44.6 KB`): institutional, but wraps the hero lead onto 4 lines and drops the geometric display contrast.
