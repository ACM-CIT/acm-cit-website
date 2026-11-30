# ACM CIT Student Chapter Website

Source for the website of the ACM Student Chapter of Coimbatore Institute of Technology. The site is built with Next.js and exported as static files for cPanel hosting. It replaces the legacy 2019–2026 website.

**Status:** core site in development on `feature/core-website`; **not production-ready**. All public routes and a legacy redirect candidate exist. Images, the contact form, staging verification and the JavaScript budget are open. See `docs/handover.md`.

## Adding an event

Add `src/content/events/{calendar-year}/{slug}.md` with `title`, `date` (`YYYY-MM-DD`, or `YYYY-MM` if the day is unknown), `academicYear` (for example `"2025-2026"`), `slug` (same as the file name), `description`, optional `speakers` and `tags`, then a Markdown body. `npm test` and `npm run build` validate the record. No code changes are needed. Full instructions: `docs/handover.md`.

## Prerequisites

- Node.js 24 or newer (developed on 24.22.3)
- npm (developed on 12.2.3; on Windows PowerShell use `npm.cmd` if script execution policy blocks `npm`)

## Getting started

```bash
npm ci
npm run dev
```

Open http://localhost:3000.

## Scripts

| Command                   | What it does                                   |
| :------------------------ | :--------------------------------------------- |
| `npm run dev`             | Development server with hot reload             |
| `npm run build`           | Static export to `out/`                        |
| `npm run validate:export` | Checks routes, local links and the HTML budget |
| `npm run lint`            | ESLint, including module-boundary import rules |
| `npm run typecheck`       | Generates Next.js route types, then runs `tsc` |
| `npm test`                | Vitest unit tests                              |
| `npm run format`          | Formats files with Prettier                    |
| `npm run format:check`    | Checks formatting without writing              |

Run `typecheck`, `lint`, `format:check`, `test`, `build` and `validate:export` before opening a pull request.

## Documentation

- `ARCHITECTURE.md`: frozen architecture, module ownership and dependency rules
- `CONTRIBUTING.md`: workflow, naming conventions and content rules
- `DEPLOYMENT.md`: static hosting deployment (not yet authorized)
- `SECURITY.md`: secrets, privacy and vulnerability reporting
- `AGENTS.md`: rules for AI agents and contributors
- `CHANGELOG.md`: release history
