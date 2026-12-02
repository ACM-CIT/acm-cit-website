# ACM CIT Student Chapter Website

Source for the statically exported ACM Student Chapter website of Coimbatore Institute of Technology. Next.js builds files for Apache/LiteSpeed-compatible cPanel hosting; production has no Node.js process or database.

**Status:** core site in development on `feature/core-website`; **not production-ready**. The route JavaScript budget, LiteSpeed staging checks, deployment mechanism, contact provider, current officer term and asset approvals remain open. See `docs/handover.md`.

## Adding an event

Add `src/content/events/{calendar-year}/{slug}.md` with `title`, `date` (`YYYY-MM-DD`, or `YYYY-MM` if the day is unknown), `academicYear` (for example `"2025-2026"`), `slug` (same as the file name), `description`, optional `speakers` and `tags`, then a Markdown body. `npm test` and `npm run build` validate the record. No code changes are needed. Full instructions: `docs/handover.md`.

## Prerequisites

- Node.js 24.22.3 (pinned in `.nvmrc`)
- npm 12.2.3
- Chromium installed by Playwright for browser checks: `npx playwright install chromium`

Verify the pinned versions with `node --version` and `npm --version` before running `npm ci`. On Windows PowerShell, use `npm.cmd` if script execution policy blocks `npm`.

## Getting started

```bash
npm ci
npm run dev
```

Open http://localhost:3000.

## Verification and release commands

| Command                      | What it does                                                                  |
| :--------------------------- | :---------------------------------------------------------------------------- |
| `npm run check:architecture` | Checks dependency direction, cycles, content isolation and runtime leakage    |
| `npm run check:security`     | Scans tracked/staged files for secret, personal-contact and artifact patterns |
| `npm run typecheck`          | Generates Next.js route types, then runs strict TypeScript                    |
| `npm run lint`               | Runs ESLint, including fast import-boundary rules                             |
| `npm run format:check`       | Checks formatting without writing                                             |
| `npm test`                   | Runs unit, content, deployment and package tests once                         |
| `npm run build`              | Writes the static export to ignored `out/`                                    |
| `npm run validate:export`    | Checks routes, links, redirects, HTML and route JavaScript evidence           |
| `npm run test:browser`       | Tests eight route classes at mobile, tablet and desktop widths                |
| `npm run package:release`    | Creates and reopens a deterministic ZIP under ignored `release/`              |
| `npm run verify:release`     | Verifies the ZIP, external checksum, paths, sizes and internal hashes         |

Run the complete sequence in `CONTRIBUTING.md` before review. `validate:export` intentionally reports the unresolved `<100000`-byte route JavaScript violation without hiding it or approving an exception.

## Release package

Use an Ubuntu Linux export for strict browser validation and release packaging. Windows builds support local HTML diagnostics. [Build and package](DEPLOYMENT.md#build-and-package)

`npm run package:release` packages allowed files from `out/` only. The ZIP includes the hidden `.htaccess`, `release-manifest.json` and `SHA256SUMS`; `release/acm-cit-website.zip.sha256` provides an integrity value for the ZIP. The approved SHA-256 must be recorded or distributed through a trusted release record because an adjacent unsigned checksum does not establish artifact origin. Any authenticity mechanism requires separate owner approval. Uploading a ZIP through tooling that omits hidden files would remove redirects and hardening directives, so operators must inspect the archive before staging. Package creation is not deployment authorization.

## Documentation

- `ARCHITECTURE.md`: frozen architecture, ownership and dependency rules
- `CONTRIBUTING.md`: workflow, quality gates and content rules
- `DEPLOYMENT.md`: candidate package, staging matrix and rollback decisions
- `SECURITY.md`: secrets, privacy, headers and vulnerability reporting
- `docs/handover.md`: operating steps, checkpoint evidence and unresolved decisions
- `AGENTS.md`: governance for agents and contributors
- `CHANGELOG.md`: unreleased changes
