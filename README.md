# ACM CIT Student Chapter Website

Source for the website of the ACM Student Chapter of Coimbatore Institute of Technology. The site is built with Next.js and exported as static files for cPanel hosting. It replaces the legacy 2019–2026 website.

**Status:** initial foundation. Only the landing page exists. Events, people, about and contact are migrated in later phases.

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

| Command                | What it does                                   |
| :--------------------- | :--------------------------------------------- |
| `npm run dev`          | Development server with hot reload             |
| `npm run build`        | Static export to `out/`                        |
| `npm run lint`         | ESLint, including module-boundary import rules |
| `npm run typecheck`    | Generates Next.js route types, then runs `tsc` |
| `npm test`             | Vitest unit tests                              |
| `npm run format`       | Formats files with Prettier                    |
| `npm run format:check` | Checks formatting without writing              |

Run `typecheck`, `lint`, `format:check`, `test` and `build` before opening a pull request.

## Documentation

- `ARCHITECTURE.md`: frozen architecture, module ownership and dependency rules
- `CONTRIBUTING.md`: workflow, naming conventions and content rules
- `DEPLOYMENT.md`: static hosting deployment (not yet authorized)
- `SECURITY.md`: secrets, privacy and vulnerability reporting
- `AGENTS.md`: rules for AI agents and contributors
- `CHANGELOG.md`: release history
