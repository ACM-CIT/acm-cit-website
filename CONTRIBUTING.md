# Contributing

Read `AGENTS.md` and `ARCHITECTURE.md` first. They define what each module owns and what it may import.

## Development workflow

`main` is the only long-lived branch. There is no `develop` branch.

Use Node.js 24.22.3 (`.nvmrc`) and npm 12.2.3. Verify both with `node --version` and `npm --version`. The repository enforces the pins through npm `devEngines` and strict engine checks. This repository (`ACM-CIT-Website`) is completely self-contained and has zero runtime, build, content, or script dependencies on any external prototype directory.

Run the static browser and packaging gates on Linux using a Linux filesystem. Windows can run development and source checks. See [build and package](DEPLOYMENT.md#build-and-package).

## Full contributor and release lifecycle

`Clone -> install (npm ci) -> develop -> local tests & Linux export validation -> feature branch -> PR to main -> GitHub Actions CI -> squash merge to main -> clean Linux release build & deterministic ZIP package -> verify SHA256SUMS -> cPanel staging verification -> annotated tag vX.Y.Z & controlled cutover -> post-cutover verification -> immediate rollback if needed`.

1. **Work on a feature branch.** Branch from the latest `main` as `feature/<topic>`, for example `feature/events-archive`.
2. **Commit coherent milestones.** Use Conventional Commit messages, for example `feat(events): add year archive route`.
3. **Run the applicable gates once.** Before a release checkpoint, run the complete sequence below in order:
   ```bash
   npm ci
   npm ls --all
   npm audit --audit-level=high
   npm run check:architecture
   npm run check:security
   npm run typecheck
   npm run lint
   npm run format:check
   npm test
   npm run build
   npm run validate:export
   npx playwright install chromium
   npm run test:browser
   npm run package:release
   npm run verify:release
   ```
   `validate:export` enforces `< 40,000 B` raw HTML and the approved `v1.0.0` initial JavaScript ceilings (`< 150,000 B` gzip and `< 130,000 B` Brotli), while continuing to log the long-term `< 100,000 B` optimization objective cleanly.
4. **Inspect staged changes before committing.** Review `git diff --cached --check` and `git diff --cached` for secrets, personal data, generated output, browser diagnostics and raw legacy material. `out/`, `release/`, `.next/`, `node_modules/`, reports, `.agents/`, and local evidence must remain untracked.
5. **Push only validated feature checkpoints.** Never force push. The CI workflow runs once for each pull-request update and on pushes to `main`; feature pushes with an open PR do not create a second duplicate run.
6. **Monitor CI.** Fix failures before continuing. A green CI job confirms build/budget/browser/packaging checks only and does not verify host-specific `.htaccess` execution on cPanel.
7. **Use a pull request into `main`** for independent review. Owner approval is required before a squash merge.
8. **Release tagging and deployment.** Build the clean Linux release ZIP from the verified `main` commit, complete authenticated cPanel staging verification first ([`DEPLOYMENT.md`](DEPLOYMENT.md)), and **only after staging acceptance** create annotated release tag `vX.Y.Z` (`git tag -a vX.Y.Z`), record provenance, and execute controlled cutover. Never deploy automatically from CI.

GitHub Free does not enforce branch protection or rulesets on private repositories, so review and squash-merge requirements remain team controls.

## Naming conventions

| Element                 | Convention                        | Example                  |
| :---------------------- | :-------------------------------- | :----------------------- |
| Directories             | lowercase kebab-case              | `events/`, `year/`       |
| Route segments          | lowercase, `[param]` for dynamic  | `[slug]/`, `[year]/`     |
| React component files   | PascalCase `.tsx`                 | `EventCard.tsx`          |
| Other TypeScript files  | kebab-case `.ts`                  | `get-events.ts`          |
| Functions and variables | camelCase                         | `getEventBySlug()`       |
| Booleans                | `is`/`has`/`can`/`should` prefix  | `hasEvents`              |
| Types and interfaces    | PascalCase                        | `NavItem`                |
| Constants               | UPPER_SNAKE_CASE                  | `SITE_TITLE`             |
| Hooks                   | `use` + camelCase                 | `useContactForm()`       |
| Content files and slugs | kebab-case, globally unique slugs | `prayatna-2025.md`       |
| Images                  | kebab-case, descriptive           | `prayatna-2025-hero.jpg` |
| Tests                   | `*.test.ts` / `*.test.tsx`        | `get-events.test.ts`     |

Do not use ambiguous abbreviations, names differing only by case, legacy filenames, barrel files (`index.ts`) or dumping-ground folders (`utils/`, `helpers/`, `common/`, `misc/`, `shared/`, `services/`).

## Content changes

Content is data under `src/content/`. Adding or editing an event should require only a Markdown change.

Before committing migrated content:

- Remove personal phone numbers, personal email addresses and unnecessary student data. Institutional `@cit.edu.in` contacts may stay where appropriate.
- Record the legacy source and migration classification: MIGRATE, CONSOLIDATE, REBUILD, RETIRE or INVESTIGATE.
- Do not copy raw legacy HTML, reports or unapproved assets.

## Dependencies

Every dependency needs a current requirement and review. Do not add legacy libraries such as Bootstrap, jQuery, Owl Carousel, Animate.css, Ionicons or legacy Font Awesome. Commit lockfile changes produced by npm; never edit `package-lock.json` by hand.

[RISK] ESLint 9 is retained for the current lint configuration and Next.js integration. npm reports the pinned version as unsupported. Track an upgrade separately and verify the Next.js presets, import rules and architecture checks together.

## Institutional content changes

Use the documented paths for events, announcements, people, and approved media. Include provenance and approvals in the private review handoff. Keep repository screenshots free of personal or review-only material. [Content handover](docs/handover.md)

For Gallery changes, verify the equivalent static link, image dimensions, keyboard navigation, and reduced-motion behavior. Keep animation dependencies out of initial navigation unless measured and justified. Preserve all third-party notices. [Design guidance](DESIGN.md)
