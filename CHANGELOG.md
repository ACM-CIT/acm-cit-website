# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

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

[1.0.0]: https://github.com/ACM-CIT/acm-cit-website/releases/tag/v1.0.0
