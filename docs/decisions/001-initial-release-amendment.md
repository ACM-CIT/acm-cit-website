# Decision 001 amendment for the initial release (`v1.0.0`)

- **Status:** **Approved for `v1.0.0` (5 December 2026)**
- **Owner approval:** Approved as the initial release ceiling amendment alongside [`001-route-javascript-budget.md`](001-route-javascript-budget.md).
- **Enforcement:** Active blocking gate in `scripts/static-export-validation.mjs`, `scripts/validate-static-export.mjs`, and `.github/workflows/ci.yml`.

## Approved `v1.0.0` release ceilings

| Measure                                   | Approved `v1.0.0` release ceiling | Enforced in CI |
| ----------------------------------------- | --------------------------------: | -------------: |
| Each emitted route, raw HTML              |                      `< 40,000 B` |            Yes |
| Initial external route JavaScript, gzip   |                     `< 150,000 B` |            Yes |
| Initial external route JavaScript, Brotli |                     `< 130,000 B` |            Yes |

Any exported route equal to or exceeding `40,000 B` raw HTML, `150,000 B` gzip initial script, or `130,000 B` Brotli initial script fails `npm run validate:export` and CI. The original `< 100,000 B` compressed threshold stays visible in validation output and documentation as an explicit historical and future optimization objective (`[OPTIMIZATION OBJECTIVE]`), not a production blocker for `v1.0.0`.

## Measurement basis and CDP reconciliation

- `[FACT]` The protected-core Decision 001 baseline measured `138,284 B` gzip and `118,218 B` Brotli. The latest static export candidate before canonical integration measured across `69` HTML files (`39,540 B` largest HTML on `index.html`; `493,162 B` raw / `147,286 B` gzip / `126,187 B` Brotli largest initial JavaScript on `chronicle/index.html`; `0` violations against `< 150,000 B` gzip and `< 130,000 B` Brotli).
- `[FACT]` Measurements evaluate distinct modern non-`nomodule` external `<script src>` resources referenced by each route's emitted HTML, deduplicated per route.
- `[FACT]` Chromium CDP cold-navigation network measurements against the uncompressed local static preview (`serve-static-export.mjs`, `Cache-Control` unset) recorded `7` initial scripts on `/chronicle/` totaling `494,597 B` wire bytes: exactly the `493,162 B` raw script bodies plus `1,435 B` (`7 * 205 B`) of HTTP response headers, with `0` extra hover/speculative prefetch requests. Over HTTPS gzip or Brotli on LiteSpeed/Apache, initial cold script transfer drops to the `< 150,000 B` gzip / `< 130,000 B` Brotli envelope.

## Architecture and deferred loading

Next.js App Router static export and existing domain ownership remain unchanged. The three WebGL engines (Monument on `/`, Topology on `/events/`, Sanctum on `/chronicle/`), Anime.js (Monument), and Motion lightbox viewer (album routes) load strictly after deliberate visitor activation. Speculative prefetching is disabled on interactive triggers (`prefetch={false}`), and Gallery pages emit bounded HTML slices. All post-activation chunk costs remain separately measured and tracked.

Production staging verification on the target LiteSpeed/cPanel host and explicit owner cutover authorization remain mandatory operational gates in `DEPLOYMENT.md`.
