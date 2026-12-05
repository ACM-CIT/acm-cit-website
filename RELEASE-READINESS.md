# Release Readiness (`v1.0.0`)

`v1.0.0` prepares the modernized ACM CIT Student Chapter static website from verified chapter records as of 5 December 2026 (`25` historical events from `2019–2026`, `2` current faculty sponsors + `2` historical former sponsors, scrubbed office-bearer roster, local `mailto:` inquiry composer, Standard-first Monument/Topology/Sanctum 3D experiences, and Gallery).

## Completed release engineering & compliance gates

- **Approved initial-release budgets (`v1.0.0`):** [`docs/decisions/001-initial-release-amendment.md`](docs/decisions/001-initial-release-amendment.md) is **approved** for `v1.0.0`, enforcing `< 40,000 B` raw HTML and `< 150,000 B` gzip / `< 130,000 B` Brotli initial external route JavaScript in `npm run validate:export` and GitHub Actions CI. The original `< 100,000 B` threshold stays tracked in [`docs/decisions/001-route-javascript-budget.md`](docs/decisions/001-route-javascript-budget.md) as a long-term `[OPTIMIZATION OBJECTIVE]`.
- **Cold-browser CDP telemetry reconciliation:** Cold Chromium loads of the static preview without cache/compression headers transfer `6–7` initial external scripts matching `validate:export` resource sets plus `205 B` per HTTP response header (`1,435 B` total across `7` scripts on `/chronicle/` = `494,597 B` CDP vs `493,162 B` raw payload), with `0` extra hover/speculative prefetch bursts.
- **Media intake & institutional marks:** Official CIT crest and ACM emblem are approved in authentic colors (`public/images/brand/`). The production media registry (`src/lib/approved-media.json`) registers `143` EXIF-stripped verified WebP derivatives in `public/images/approved/` verified by SHA-256 at export validation. Unverified student portraits and raw legacy PDFs remain withheld outside the repository.
- **Security & static hygiene:** Secret/PII checks (`npm run check:security`), ESLint module boundaries + AST graph verification (`npm run check:architecture`), and SHA-pinned deterministic ZIP packaging (`npm run package:release` / `npm run verify:release`) run with zero runtime backend, database, or deploy secrets.

## Pre-cutover operational gates (outside GitHub CI)

Before authorizing production cutover on `cit.acm.org` (never deploy automatically from CI):

- `[VERIFICATION REQUIRED]` Complete every row of the LiteSpeed/cPanel staging matrix in [`DEPLOYMENT.md`](DEPLOYMENT.md) against the clean Linux `v1.0.0` ZIP: redirects, case-mismatch probes, HTTP-to-HTTPS proxy behavior, `.well-known/acme-challenge/` AutoSSL exemption, header collision checks, CSP live console verification, custom 404, MIME types (`webp`, `woff2`), and hidden `.htaccess` extraction.
- `[DECISION REQUIRED]` Assign named backup owner, deployment operator, and cutover approver; confirm current student office-bearer term (`term: null` while unconfirmed); decide post-`v1.0.0` whether to replace the local `mailto:` composer with a static-compatible form relay; audit Git history/assets again before ever changing the private GitHub repository to public. See [`ASSET-NOTICES.md`](ASSET-NOTICES.md) for license boundaries.
