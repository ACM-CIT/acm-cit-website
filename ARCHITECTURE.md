# Architecture

This document records the frozen architecture for the ACM CIT website. It is adapted from Repository Structure & Naming Convention Proposal v2.2 (2026-09-25) and the final architecture boundary audit (v2). Governance rules for contributors and agents are in `AGENTS.md`.

## 1. System shape

- **Framework:** Next.js App Router with React Server Components, TypeScript strict mode.
- **Output:** static export (`output: "export"`) to `out/`. Every page is HTML generated at build time.
- **Hosting:** existing Apache/LiteSpeed-compatible cPanel hosting for `cit.acm.org`. The host serves files only. There is no Node.js process and no database in production.
- **Content:** plain Markdown with YAML frontmatter (not MDX) and JSON, stored in `src/content/` and read at build time by the feature that owns it.
- **Styling:** Tailwind CSS v4. Design tokens are declared with `@theme` in `src/app/globals.css`.
- **No `tailwind.config.*` (intentional):** Tailwind v4 is configured CSS-first. `@import "tailwindcss"` in `globals.css` loads the framework, `@theme` defines tokens (colors, fonts), and source files are detected automatically. PostCSS loads Tailwind through `@tailwindcss/postcss` in `postcss.config.mjs`. Add a JavaScript config only if a future requirement needs a v4 feature that CSS cannot express, and record the reason here.
- **Images:** `images.unoptimized: true`. Optimization happens at build time when real assets are introduced.
- **Content dependencies:** `yaml` parses frontmatter (`src/lib/frontmatter.ts`). `react-markdown` renders Markdown bodies at build time in a Server Component with raw HTML skipped (`src/components/ui/Markdown.tsx`), so no Markdown code ships to the browser and no `dangerouslySetInnerHTML` is used.
- **Event archives** follow the legacy academic-year grouping. Each record has an explicit `academicYear` (for example `"2019-2020"`) separate from its chronological `date`, and `/events/year/[year]/` is generated per academic year. Narrow schema amendment to v2.2: `academicYear` is required, and `date` may be `YYYY-MM` when the source gives no day. Storage stays `src/content/events/{calendar year of date}/{slug}.md`.
- **Legacy redirects and host hardening** are deployment configuration in `public/.htaccess`, copied to `out/.htaccess` by the build and kept out of `src/`. The candidate has 37 explicit mappings plus HTTPS, security-header, cache, directory-index and 404 intent. Source tests validate the manifest/configuration contract; every Apache/LiteSpeed directive remains [VERIFICATION REQUIRED] on staging.
- **Release boundary:** `scripts/package-release.mjs` reads allowed deployable files from `out/` only, rejects symlinks and non-deployable paths, and writes an ignored deterministic ZIP with internal and external SHA-256 evidence. This build-time tool does not change the production architecture or authorize deployment.
- **Performance:** the HTML budget (under 40 KB) is enforced in CI. The route JavaScript budget (under 100,000 bytes under both gzip and Brotli) is **not met** (138,284 bytes gzip / 118,218 bytes Brotli) and is reported as advisory only. Production acceptance remains blocked pending the unapproved owner decision in [`docs/decisions/001-route-javascript-budget.md`](docs/decisions/001-route-javascript-budget.md).

### `next.config.ts` contract

| Setting              | Value      | Reason                                                                 |
| :------------------- | :--------- | :--------------------------------------------------------------------- |
| `output`             | `"export"` | Static files only; no production server.                               |
| `trailingSlash`      | `true`     | Emits `route/index.html`, which Apache/LiteSpeed serves for `/route/`. |
| `images.unoptimized` | `true`     | The Next.js image optimization API needs a server.                     |
| `poweredByHeader`    | `false`    | No framework fingerprint (only relevant to `next dev`/`next start`).   |

## 2. Repository tree

### Current

```text
ACM-CIT-Website/
├── src/
│   ├── app/             all seven public routes plus not-found.tsx
│   ├── features/        events, people, about, contact
│   ├── components/      ui/ (Container, PageHeader, Markdown), shell/ (header, footer, navigation)
│   ├── content/         events/{year}/*.md, people/people.json, about/*.md
│   └── lib/             frontmatter.ts, format-date.ts
├── docs/                migration evidence, decisions and handover
├── public/.htaccess     deployment candidate (staging verification required)
├── scripts/             architecture/security/export/server/package build-time tools
├── tests/               cross-cutting migration, export, deployment, package and browser tests
├── playwright.config.ts localhost-only browser test configuration
├── vitest.config.mts    unit/cross-cutting test configuration
├── package.json / package-lock.json
├── tsconfig.json
├── next.config.ts
├── postcss.config.mjs
├── eslint.config.mjs    Next.js rules plus module-boundary import rules
├── .prettierrc.json / .prettierignore
├── .gitignore / .gitattributes
├── .github/workflows/ci.yml
└── README.md, ARCHITECTURE.md, CONTRIBUTING.md, CHANGELOG.md, DEPLOYMENT.md, SECURITY.md, AGENTS.md
```

### Target (created on demand only)

```text
src/
├── app/
│   ├── layout.tsx, page.tsx, not-found.tsx, globals.css
│   ├── events/page.tsx
│   ├── events/[slug]/page.tsx
│   ├── events/year/[year]/page.tsx
│   ├── people/page.tsx
│   ├── about/page.tsx
│   └── contact/page.tsx
├── features/
│   ├── events/   components/, get-events.ts, types.ts
│   ├── people/   components/, get-people.ts, types.ts
│   ├── about/    components/, get-about-content.ts
│   └── contact/  components/, contact-adapter.ts, validation.ts, types.ts
├── components/ui/, components/shell/
├── content/events/{year}/{slug}.md, content/about/{section}.md
├── lib/
└── types/
public/ images/, fonts/, .htaccess
docs/
```

**Directory creation policy:** a directory is created only when a concrete file goes into it. No empty folders, no folders for symmetry.

**Continuous integration:** `.github/workflows/ci.yml` runs once for pull requests into `main` and on pushes to `main`; feature pushes do not create a duplicate run while a pull request is open. It has read-only repository permissions, SHA-pinned actions and no secrets or deployment job. In one serial job it installs exact dependencies, validates the dependency tree/audit, architecture and security boundaries, types/lint/format/Vitest, static build/export, Chromium browser coverage, and deterministic release packaging. The JavaScript budget warning remains visible and unapproved.

## 3. Module ownership

| Module              | Owns                                                                 | Does not own                                        |
| :------------------ | :------------------------------------------------------------------- | :-------------------------------------------------- |
| `app/`              | Routing, layouts, page composition, metadata, `generateStaticParams` | Domain logic, content parsing, filesystem reads     |
| `features/events/`  | Event types, event content access, event components                  | People data, routing, shared UI                     |
| `features/people/`  | People types, roster content access, people components               | Event data, routing                                 |
| `features/about/`   | About content access and presentation                                | Other domains                                       |
| `features/contact/` | Form UI, validation, submission adapter                              | Content, other domains, provider lock-in            |
| `components/ui/`    | Domain-agnostic primitives (for example `OptimizedImage`)            | Domain logic, data access                           |
| `components/shell/` | Navigation, footer, layout-level UI                                  | Domain features                                     |
| `content/`          | Pure data files                                                      | Any code                                            |
| `lib/`              | Shared domain-agnostic utilities (Markdown parsing, dates, slugs)    | Domain logic. Keep to ~5-8 focused files.           |
| `types/`            | Only types that genuinely cross module boundaries                    | Feature types (those stay in `features/*/types.ts`) |

Routes never read the filesystem. For example, `app/events/[slug]/page.tsx` calls `getEventBySlug()` from `features/events/get-events.ts`.

## 4. Dependency matrix

```text
             app  events  people  about  contact  ui  shell  lib  types  content
app           —    ✅      ✅      ✅      ✅     ✅    ✅    ✅    ✅      ❌
events        ❌    —      ❌      ❌      ❌     ✅    ❌    ✅    ✅      ✅ events only
people        ❌   ❌       —      ❌      ❌     ✅    ❌    ✅    ✅      ✅ people only
about         ❌   ❌      ❌       —      ❌     ✅    ❌    ✅    ✅      ✅ about only
contact       ❌   ❌      ❌      ❌       —     ✅    ❌    ✅    ✅      ❌
ui            ❌   ❌      ❌      ❌      ❌      —    ❌    ✅    ❌      ❌
shell         ❌   ❌      ❌      ❌      ❌     ✅     —    ✅    ✅      ❌
lib           ❌   ❌      ❌      ❌      ❌     ❌    ❌     —    ✅      ❌
types         ❌   ❌      ❌      ❌      ❌     ❌    ❌    ❌    ❌      ❌
content       ❌   ❌      ❌      ❌      ❌     ❌    ❌    ❌    ❌       —
```

ESLint checks import boundaries and prohibits all module references from shared types. The architecture check also validates source layout, resolved dependencies, cycles and runtime Node built-ins reachable from a `"use client"` entry. Feature-owned Server Components and build-time loaders may use Node built-ins. Use `./` for permitted sibling imports and `@/` across module boundaries. A file under `src/types/` is self-contained. Parent-relative imports and barrel files are prohibited.

## 5. Routing

| Route                 | Purpose                                                                             |
| :-------------------- | :---------------------------------------------------------------------------------- |
| `/`                   | Landing page                                                                        |
| `/events`             | Event archive                                                                       |
| `/events/[slug]`      | Single event                                                                        |
| `/events/year/[year]` | Academic-year archive, e.g. `/events/year/2019-2020/` (path-based, no query string) |
| `/people`             | Chapter people                                                                      |
| `/about`              | About the chapter, ACM and CIT                                                      |
| `/contact`            | Contact                                                                             |

Path-based year archives replace the query-string form (`/events?year=2019`) shown in an earlier draft of the target architecture. Static export cannot emit separate files for query states, so the boundary audit v2 decision is authoritative.

Legacy URLs are redirected with server-level 301 rules in `.htaccess`, built from the migration manifest. `redirects()` in `next.config.ts` does not work with static export.

## 6. Content model

- Events: `src/content/events/{year}/{slug}.md`. Slugs are kebab-case and globally unique. Required frontmatter fields are `title`, `date`, `academicYear`, `slug` and `description`; optional `speakers` stay local to the event, and `tags` is optional. Unknown fields, including unapproved image references, are rejected.
- About: `src/content/about/{section}.md`. Each section declares a `title` and non-negative integer `order`; the Markdown body contains the section copy.
- People: `src/content/people/people.json` contains faculty sponsors with institutional contact details and the historical office-bearer list. The current officer term remains `[DECISION REQUIRED]`; the stored `term` stays `null` until verified.

One legacy page can hold several events. Event records are extracted per event using the Event Coverage Matrix, not per legacy page.

## 7. Open items

- `[VERIFICATION REQUIRED]` All `.htaccess` HTTPS, redirect, header, cache, index and error behavior on LiteSpeed staging, including proxy and CSP compatibility.
- `[DECISION REQUIRED]` Resolve the route JavaScript budget through a supported reduction or explicit owner decision; approval is currently unapproved.
- `[DECISION REQUIRED]` Deployment mechanism, backup/rollback ownership and release approval.
- `[DECISION REQUIRED]` Contact submission provider and current officer term.
- `[DECISION REQUIRED]` Publication authorization for legacy images/documents and verification of the retired landline.

The event/entry/asset evidence is executable in `docs/migration-manifest.json`; outstanding authorization records must not be interpreted as approval to publish assets.
