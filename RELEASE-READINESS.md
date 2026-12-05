# Release Readiness (`v1.0.0` Release Candidate)

This checklist prepares the modernized ACM CIT Student Chapter static website from verified chapter records as of 5 December 2026 (`25` historical events from `2019–2026`, `2` current faculty sponsors + `2` historical former sponsors, scrubbed office-bearer roster, local `mailto:` inquiry composer, Standard-first Monument/Topology/Sanctum 3D experiences, and Gallery).

## Verified engineering & compliance state

- **Approved initial-release budgets (`v1.0.0`):** [`docs/decisions/001-initial-release-amendment.md`](docs/decisions/001-initial-release-amendment.md) is **approved**, enforcing `< 40,000 B` raw HTML and `< 150,000 B` gzip / `< 130,000 B` Brotli initial external route JavaScript in `npm run validate:export` and GitHub Actions CI. The original `< 100,000 B` threshold stays tracked in [`docs/decisions/001-route-javascript-budget.md`](docs/decisions/001-route-javascript-budget.md) as a long-term `[OPTIMIZATION OBJECTIVE]`.
- **Three distinct performance layers:** Build-time export compression checks (`gzip`/`Brotli` in `validate:export`), local identity-encoded `serve-static-export.mjs` CDP wire bytes (raw bodies + HTTP headers), and live LiteSpeed/cPanel compressed wire transfer (`[VERIFICATION REQUIRED]` on staging) are tracked separately without conflation.
- **Release provenance vs. packaging determinism:** `npm run package:release` guarantees deterministic ZIP output across repeated invocations over identical `out/` files, not independent cross-machine build reproducibility. Final provenance binds the exact `main` commit SHA, Git tree SHA, `package-lock.json` SHA-256, toolchain (`Node 24.22.3`, `npm 12.2.3`, Ubuntu Linux), CI run, `release-manifest.json`, `SHA256SUMS`, and final ZIP SHA-256 together.
- **Media intake, institutional marks & historical accuracy:** Official CIT crest and ACM emblem are approved in authentic colors (`public/images/brand/`). The production media registry (`src/lib/approved-media.json`) registers `141` EXIF-stripped verified WebP derivatives in `public/images/approved/` verified by SHA-256 at export validation. An undated `"26th Sep"` `IT-213` Half-Yearly Meet invitation (`ev-halfyearly-2019-poster`, previously carrying incorrect `28 September` alt text under `2019-10-26`) has been detached and withheld while preserving source evidence (`f7ace6e73413bd973a0c976989bdd8f914a40b7faa78840cea87025c1c38c234`). Unverified student portraits and raw legacy PDFs remain withheld outside the repository.
- **Security, private repo hygiene & modularity:** Secret/PII checks (`npm run check:security`), ESLint module boundaries + AST graph verification (`npm run check:architecture`), and exclusion of private GitHub repository links from public navigation (`src/components/shell/navigation.ts`) keep the public export clean. Large 3D scene-module decomposition (`MonumentScene.tsx`, `TopologyScene.tsx`, `SanctumScene.tsx`) is explicitly deferred to post-`v1.0.0` maintenance.

## Verification limitations (`[VERIFICATION REQUIRED]`)

Automated CI checks pass on Ubuntu headless Chromium, which **does not cover**:

1. **Mobile/tablet live WebGL lifecycle tests:** Playwright skips the desktop `WebGL Immersive 3D lifecycle` suite on mobile (`360x800`) and tablet (`768x1024`) viewports (`20 skipped` of `114` total browser cases).
2. **Physical hardware & Safari/iOS WebKit:** Headless SwiftShader Chromium cannot substitute for real mobile/tablet touch, WebGL context limits, and Safari/WebKit testing on physical devices.
3. **Full WCAG 2.2 AA conformance:** `@axe-core/playwright` (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`) verifies automated rules on tested views; it does **not** prove full manual WCAG 2.2 AA compliance (screen-reader narration, focus/reflow with dynamic states, cognitive checks).

## Held promotion, staging & institutional confirmations

- **Held until staging acceptance:** Git tag `v1.0.0`, GitHub Release creation, public repository visibility change (kept `PRIVATE`), and production cutover on `cit.acm.org` (`www.cit.acm.org` DNS treated separately).
- **Pre-cutover staging & operational checks:** Complete every row of [`DEPLOYMENT.md`](DEPLOYMENT.md) (read-only preflight, backup + SHA-256 + restoration rehearsal, authenticated LiteSpeed staging, header collisions, AutoSSL `.well-known/acme-challenge/`, compression, exclusions, controlled non-atomic cutover, rollback readiness).
- **Institutional confirmations remaining:** Confirm current student office-bearer term (`term: null`), assign backup/deployment/rollback owners, optionally choose a static-compatible remote contact relay later beyond the shipped `mailto:` composer, and decide future disposition of withheld student portraits, raw PDFs, legacy landline, and the detached undated `"26th Sep"` Half-Yearly invitation. See [`ASSET-NOTICES.md`](ASSET-NOTICES.md).
