# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added

- Initial repository foundation per Repository Structure Proposal v2.2.
- Next.js 16 App Router with static export, React 19, TypeScript 6 strict mode, Tailwind CSS 4.
- ESLint 9.39.5 with Next.js rules and module-boundary restrictions, Prettier 3, Vitest 5.
- TypeScript-AST architecture enforcement and tracked/staged sensitive-data checks.
- GitHub Actions CI workflow with SHA-pinned actions, read-only permissions and serial dependency, architecture, security, quality, browser, export and package gates; one run per pull-request update and no deploy job.
- Feature-branch development workflow in CONTRIBUTING.
- Site shell: header with no-JavaScript mobile menu, footer, skip link, focus styles, reduced-motion support, custom 404.
- Static routes: `/`, `/events`, `/events/[slug]`, `/events/year/[year]`, `/people`, `/about`, `/contact`.
- 25 historical event records, faculty sponsors, office bearers and about content migrated from the legacy site, with student personal data removed. Coverage in `docs/event-coverage.md`.
- Vitest tests for event record validation, ordering, slug uniqueness, archive years and content privacy checks.
- Static export validation for required routes, local links/assets and the 40 KB HTML budget; route JavaScript compression is measured and reported.
- Dependencies: `yaml` (frontmatter) and `react-markdown` (build-time Markdown rendering).
- Academic-year archives (`/events/year/2019-2020/` and so on) driven by an explicit `academicYear` field; month-precision dates supported.
- `public/.htaccess` candidate with 37 explicit legacy redirects plus staging-marked HTTPS, security-header, cache, directory-index and custom-404 intent.
- Executable deployment configuration tests for exact manifest mappings, literal/case-sensitive sources, canonical destinations, chain/loop rejection and required hardening directives.
- Deterministic static release packaging with exact `fflate` 0.8.3, hidden `.htaccess`, internal `release-manifest.json`/`SHA256SUMS`, an external ZIP checksum and byte-reproducibility/package-boundary tests.
- Localhost-only Playwright/axe coverage for eight route classes at mobile, tablet and desktop widths, including keyboard, reduced-motion, links, assets, console, accessibility and custom-404 checks.
- Reproducible route JavaScript measurements with the unresolved `<100000`-byte requirement retained as an explicit production blocker.
- Canonical machine-readable migration evidence for events, entry points and every observed local image/PDF URL.

### Removed

- Unverified legacy landline from the contact page.
