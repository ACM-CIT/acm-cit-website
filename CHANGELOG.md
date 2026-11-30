# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added

- Initial repository foundation per Repository Structure Proposal v2.2.
- Next.js 16 App Router with static export, React 19, TypeScript 6 strict mode, Tailwind CSS 4.
- ESLint 10 with Next.js rules and module-boundary import restrictions, Prettier 3, Vitest 5.
- Landing page placeholder for the ACM CIT Student Chapter.
- Engineering documentation: README, ARCHITECTURE, CONTRIBUTING, DEPLOYMENT, SECURITY, AGENTS.
- GitHub Actions CI workflow (typecheck, lint, format check, tests, static build) with SHA-pinned actions and read-only permissions.
- Feature-branch development workflow in CONTRIBUTING.
- Site shell: header with no-JavaScript mobile menu, footer, skip link, focus styles, reduced-motion support, custom 404.
- Static routes: `/`, `/events`, `/events/[slug]`, `/events/year/[year]`, `/people`, `/about`, `/contact`.
- 25 historical event records, faculty sponsors, office bearers and about content migrated from the legacy site, with student personal data removed. Coverage in `docs/event-coverage.md`.
- Vitest tests for event record validation, ordering, slug uniqueness, archive years and content privacy checks.
- Static export validation for required routes, local links/assets and the 40 KB HTML budget; route JavaScript compression is measured and reported.
- Dependencies: `yaml` (frontmatter) and `react-markdown` (build-time Markdown rendering).
