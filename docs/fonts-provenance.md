# Prototype Self-Hosted Font Provenance

Fonts live locally under `src/app/fonts/` and are bundled at build time via `next/font/local`. Zero runtime CDN requests (`font-src 'self'` CSP intact).

| Family                       | File                                                      | Upstream Source                                | License                               |  Bytes | SHA-256                                                            |
| :--------------------------- | :-------------------------------------------------------- | :--------------------------------------------- | :------------------------------------ | -----: | :----------------------------------------------------------------- |
| Space Grotesk (Variable)     | `src/app/fonts/space-grotesk-latin-wght-normal.woff2`     | `@fontsource-variable/space-grotesk@5.3.0`     | SIL Open Font License 1.1 (`OFL-1.1`) | 22,288 | `0640890476FC1198AB4DE571FB658DE443C4D85B66466EC09534A8737AB1CE9D` |
| Plus Jakarta Sans (Variable) | `src/app/fonts/plus-jakarta-sans-latin-wght-normal.woff2` | `@fontsource-variable/plus-jakarta-sans@5.3.0` | SIL Open Font License 1.1 (`OFL-1.1`) | 27,348 | `153FC85B70298BEEB1D61A5F723331649E7F23BB77302A66E61CB3E2FBDB5E79` |

Total self-hosted font payload (all weights): **49,636 bytes (~48.5 KB)** compressed WOFF2.
