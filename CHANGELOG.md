# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

No unreleased application changes. Deferred maintenance tracked separately: removing unused devDependency `@fontsource-variable/plus-jakarta-sans@5.3.0`, optional gallery lightbox backdrop opacity/focus refinements, live compression optimization, upstream React Three Fiber `THREE.Clock` deprecation remediation, physical-device/Safari/WebKit checks, and hosting lifecycle/permissions monitoring.

## [1.1.0] - 2026-12-22

Deployed to [cit.acm.org](https://cit.acm.org/) on December 22, 2026 and published as the immutable [v1.1.0 release](https://github.com/ACM-CIT/acm-cit-website/releases/tag/v1.1.0) (commit `de4f1acb1d2939fe0c619890fe948d52137b6ed4`, tree `0b7766e63752b616cf45877e804d702fe4a65173`, `acm-cit-website.zip` SHA-256 `48387a6d1b40dbe1f8893dbd938bf442c7368d2c7e03c32f1ab17709b642417b`). [Release readiness](RELEASE-READINESS.md) records verified checks and deferred items.

### Added

- Light-first warm alabaster editorial theme paired with persistent Black & Amber dark mode (`public/theme-init.js` pre-paint bootstrap and `ThemeToggle` with `aria-label="Dark theme"` / `aria-pressed`).
- Homepage institutional narrative (`About the chapter`, `About CIT`, `About ACM`), approved CIT entrance arch hero/section photography (`campus-cit-gate-sm.webp`, `campus-cit-gate.webp`), verified chapter statistics (`2008`, `25`, `7` separated from identifier `Group ID 65644`), `Join ACM` CTA, and `MembershipSection` with official ACM India/global registration links accurately distinguishing ACM India student Digital Library Premium inclusion versus global optional add-on.
- Native direct-3D architecture decision (`docs/decisions/002-native-direct-3d.md`), shared `useCanvasGestures` direct-manipulation controller (drag, swipe, pinch, focused/ctrl-wheel zoom, keyboard arrows/`+`/`-`/`0`), projected screen-space HTML annotations/cluster pins, Sanctum HUD caption, and `public/favicon.ico`.
- Self-hosted **Inter Variable** (`src/app/fonts/inter-latin-wght-normal.woff2`, OFL-1.1) paired with **Space Grotesk Variable** (`docs/fonts-provenance.md`), with a strict `12px` UI/SVG typography floor.

### Changed

- Converted Computational Monument (`/`), Events Topology (`/events/`), and Spatial Sanctum (`/chronicle/`) to direct lazy WebGL2 initialization post-hydration with `frameloop="demand"` after damped settle and automatic technical fallbacks (`Save-Data`, missing WebGL2, chunk failure, render error, context loss + `Retry 3D`).
- Calibrated daylight studio palettes for Monument and Topology while preserving the cinematic dark Sanctum corridor; switched Monument stage to normal document scroll flow (preventing desktop overlap with the archive index bar).
- Reconciled `/events/` (single-row desktop filter tabs, visible filtered count + `Show all 25`, duplicate `Data Structure Quest` year disambiguation, preview above picker, reduced dais bump moiré, brightened selected dark beacon), `/chronicle/` (clean museum plate copy, word-wrapped plaques, `2025–26` framing, bordered exhibit controls, `390px` waypoint grid, first `Next exhibit` step), `/about/` (sharp auditorium hero `ev-seminar-2025-1.webp`), `/contact/` (rerouted SVG schematic with `≥12px` labels and opaque backing rects, single coordinate row, named email CTA, single-row compact map/copy buttons), `/people/` (softened dark-mode portrait filter), `/events/year/[year]/`, mobile drawer borders/active highlight, and footer metadata (`641014`, `© 2026`, external `↗` links).
- Updated `public/third-party-notices.txt` and pinned its reviewed LF SHA-256 strictly in `scripts/check-sensitive-data.mjs`; synced `ARCHITECTURE.md`, `DESIGN.md`, `SECURITY.md`, and `ASSET-NOTICES.md`.
- Updated `package.json` and `package-lock.json` package version from `1.0.0` to `1.1.0` without changing dependency specifications, and patched transitive dev dependencies `minimatch` (`11.0.9 → 11.0.20`, `GHSA-3924-r96c-gp9w`) and `@isaacs/nonrecursive-glob-match` (`1.1.0 → 1.1.9`).

### Removed

- User-facing dual-mode selectors and camera toolbars (`src/components/ui/ExperienceSelector.tsx`, `src/components/ui/CameraControlBar.tsx`).
- Bundled `src/app/fonts/plus-jakarta-sans-latin-wght-normal.woff2` asset (superseded by Inter Variable; unused `devDependency` entry retained untouched in lockfile for separate follow-up cleanup).

## [1.0.0] - 2026-12-06

The initial static export went live at [cit.acm.org](https://cit.acm.org/) and was published as the immutable [v1.0.0 release](https://github.com/ACM-CIT/acm-cit-website/releases/tag/v1.0.0). [Release readiness](RELEASE-READINESS.md) records the deployed source, verified package, and browser acceptance scope.

### Added

- Standard-first landing, archive, and heritage showcase routes (`/`, `/events/`, `/events/[slug]/`, `/events/year/[year]/`, `/chronicle/`, `/gallery/`, `/gallery/[...section]/`, `/people/`, `/about/`, `/contact/`, `/404.html`, `/archive-preview.json`, `/sitemap.xml`).
- Deliberately activated WebGL stages (Computational Monument, Computational Topology, Spatial Sanctum), Anime.js Monument offsets, and Motion lightbox viewer with zero initial WebGL contexts or speculative route prefetches.
- Chapter GitHub organization link, announcements schema (`src/content/about/announcements.json`), verified campus coordinate map links, and local `mailto:` contact inquiry composer isolated behind `ContactSubmissionAdapter` (keeping the private repository URL out of public footer links).
- Deterministic Linux static export packaging (`npm run package:release`, `npm run verify:release`) producing byte-identical `acm-cit-website.zip` packages over an unchanged `out/` build alongside detached `release-manifest.json`, `SHA256SUMS`, and `acm-cit-website.zip.sha256` (see `DEPLOYMENT.md` for build-reproducibility vs. packaging-determinism scope).
- Enforced release ceilings (`< 40,000 B` HTML, `< 150,000 B` gzip and `< 130,000 B` Brotli initial route JavaScript) in `scripts/static-export-validation.mjs` per approved Decision 001 Amendment, while preserving `< 100,000 B` as a tracked optimization objective.
- `.well-known/acme-challenge/` AutoSSL HTTP-01 exemption alongside 37 explicit legacy 301 redirects and security and cache directives in `public/.htaccess`.
- Cleared institutional brand marks (`public/images/brand/`) and 141 EXIF-stripped verified WebP media derivatives (`public/images/approved/`) tracked via `src/lib/approved-media.json`.

### Changed

- Reconciled faculty roster (`2` current faculty sponsors and `2` historical former faculty sponsors), 25 historical event records (`2019–2026`), Half-Yearly Meet (`2019-10-26`) auditorium alt texts, responsive grids, 3D camera framing, and permanent project documentation. Large 3D scene-module decomposition is deferred to post-release maintenance.
- Initial repository foundation per Repository Structure Proposal v2.2 with Next.js 16 App Router static export, React 19, TypeScript 6 strict mode, Tailwind CSS v4, ESLint 9 architecture rules, security scanning, Vitest, Playwright/axe verification, and SHA-pinned GitHub Actions CI.

### Removed

- Unverified legacy landline, broken PHP `contactform.php` stub, private-repository footer link, undated `"26th Sep"` Half-Yearly Meet invitation association (`ev-halfyearly-2019-poster`, withheld while preserving source evidence), unapproved student portrait/PDF exposure, and legacy prototype/unused dependencies (`@react-three/drei`).

[Unreleased]: https://github.com/ACM-CIT/acm-cit-website/compare/v1.1.0...HEAD
[1.1.0]: https://github.com/ACM-CIT/acm-cit-website/releases/tag/v1.1.0
[1.0.0]: https://github.com/ACM-CIT/acm-cit-website/releases/tag/v1.0.0
