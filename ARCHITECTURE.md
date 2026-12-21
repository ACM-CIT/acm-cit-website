# Architecture

This document records the frozen architecture for the ACM CIT website. It is adapted from Repository Structure & Naming Convention Proposal v2.2 (2026-09-25) and the final architecture boundary audit (v2). Governance rules for contributors and agents are in `AGENTS.md`.

## 1. System shape

- **Framework:** Next.js App Router with React Server Components, TypeScript strict mode.
- **Output:** static export (`output: "export"`) to `out/`. Every page is HTML generated at build time.
- **Hosting:** existing Apache/LiteSpeed-compatible cPanel hosting for `cit.acm.org`. The host serves files only. There is no Node.js process and no database in production.
- **Content:** plain Markdown with YAML frontmatter (not MDX) and JSON, stored in `src/content/` and read at build time by the feature that owns it.
- **Styling:** Tailwind CSS v4. Design tokens are declared with `@theme` in `src/app/globals.css`.
- **No `tailwind.config.*` (intentional):** Tailwind v4 is configured CSS-first. `@import "tailwindcss"` in `globals.css` loads the framework, `@theme` defines tokens (colors, fonts), and source files are detected automatically. PostCSS loads Tailwind through `@tailwindcss/postcss` in `postcss.config.mjs`. Add a JavaScript config only if a future requirement needs a v4 feature that CSS cannot express, and record the reason here.
- **Images:** `images.unoptimized: true`. Optimization happens at build time; `components/ui/OptimizedImage.tsx` renders native `<img>` without pulling `next/image` client runtime JS into static exports.
- **Spatial Experiences (Native Direct-3D Architecture, `v1.1.0`):** Post-hydration lazy direct-3D WebGL2 initialization with automatic resilient fallbacks (`Save-Data`, missing WebGL2, chunk errors, render exceptions, and `webglcontextlost` recovery), direct mouse/touch/pinch/keyboard manipulation, and `frameloop="demand"` after damped settle (per [`docs/decisions/002-native-direct-3d.md`](docs/decisions/002-native-direct-3d.md)). Shared lifecycle and gesture helpers live in `src/lib/experience-capabilities.ts`, `src/components/ui/{ImmersiveStageHost,RendererBoundary}.tsx`, `src/components/ui/{useCanvasGestures,useSiteTheme}.ts`, and procedural studio helpers in `src/lib/three-studio.ts` (imported only inside lazy Three.js scene modules).
  - Home (`/`) — **Computational Monument** (`src/features/home/monument/`, daylight-calibrated light mode & obsidian dark mode)
  - Events (`/events/`) — **Computational Topology** (`src/features/events/topology/`, projected screen-space HTML cluster pins)
  - Chronicle (`/chronicle/`, permanent exhibition route) — **Spatial Sanctum** (`src/features/events/sanctum/`, reading solely from `features/events/`, preserved cinematic dark corridor)
- **Content dependencies:** `yaml` parses frontmatter (`src/lib/frontmatter.ts`). `react-markdown` renders Markdown bodies at build time in a Server Component with raw HTML skipped (`src/components/ui/Markdown.tsx`), so no Markdown code ships to the browser and no `dangerouslySetInnerHTML` is used.
- **Event archives** follow the legacy academic-year grouping. Each record has an explicit `academicYear` (for example `"2019-2020"`) separate from its chronological `date`, and `/events/year/[year]/` is generated per academic year. Narrow schema amendment to v2.2: `academicYear` is required, and `date` may be `YYYY-MM` when the source gives no day. Storage stays `src/content/events/{calendar year of date}/{slug}.md`.
- **Legacy redirects and host hardening** live in `public/.htaccess`, which the build copies to `out/.htaccess`. The production package carries 37 explicit mappings plus HTTPS, security and cache headers, directory index settings and custom 404 behavior. Source tests validate the manifest contract. [Release readiness](RELEASE-READINESS.md) records live acceptance, and [deployment](DEPLOYMENT.md) defines host checks for future releases.
- **Release boundary:** `scripts/package-release.mjs` reads allowed deployable files from `out/` only, rejects symlinks and non-deployable paths, and writes an ignored deterministic ZIP with internal and external SHA-256 evidence. This build-time tool does not change the production architecture or authorize deployment.
- **Performance (`v1.0.0`):** the HTML budget (`< 40,000 B`) and the approved `v1.0.0` initial route JavaScript ceilings (`< 150,000 B` gzip and `< 130,000 B` Brotli, per [`docs/decisions/001-initial-release-amendment.md`](docs/decisions/001-initial-release-amendment.md)) are enforced blocking gates in CI. The original `< 100,000 B` threshold remains visible as an optimization objective (`docs/decisions/001-route-javascript-budget.md`).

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
│   ├── app/             App Router routes, layouts, metadata, heritage.css, globals.css, local WOFF2 fonts
│   ├── features/        home, events, people, about, contact
│   ├── components/      ui/ (Container, PageHeader, Markdown, Gallery/Stage primitives), shell/ (header, footer, lockup)
│   ├── content/         events/{year}/*.md, people/people.json, about/*.md, about/announcements.json
│   └── lib/             frontmatter.ts, format-date.ts, approved-media.json, review-media.ts, experience-capabilities.ts, three-studio.ts
├── docs/                migration evidence, decisions, parity matrices and handover
├── public/              .htaccess (packaged hosting rules), robots.txt, third-party-notices.txt, images/
├── scripts/             architecture/security/export/server/package/media build-time tools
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
└── README.md, ARCHITECTURE.md, ASSET-NOTICES.md, CONTRIBUTING.md, CHANGELOG.md, DEPLOYMENT.md, DESIGN.md, LICENSE, RELEASE-READINESS.md, SECURITY.md, THIRD-PARTY-NOTICES.txt, AGENTS.md
```

### Target (active application structure)

```text
src/
├── app/
│   ├── layout.tsx, page.tsx, not-found.tsx, sitemap.ts, globals.css, heritage.css, fonts/
│   ├── archive-preview.json/route.ts
│   ├── events/page.tsx, events/[slug]/page.tsx, events/year/[year]/page.tsx
│   ├── chronicle/page.tsx
│   ├── gallery/page.tsx, gallery/[...section]/page.tsx
│   ├── people/page.tsx
│   ├── about/page.tsx
│   └── contact/page.tsx
├── features/
│   ├── home/     components/, home-content.ts, monument/, types.ts
│   ├── events/   components/, get-events.ts, event-taxonomy.ts, gallery-catalog.ts, topology/, sanctum/, types.ts
│   ├── people/   components/, get-people.ts, types.ts
│   ├── about/    components/, get-about-content.ts, get-announcements.ts
│   └── contact/  components/, contact-details.ts, contact-submission.ts
├── components/ui/, components/shell/
├── content/events/{year}/{slug}.md, content/people/people.json, content/about/{section}.md
├── lib/
└── types/
public/ images/{approved,brand,experiences}/, .htaccess, robots.txt, third-party-notices.txt
docs/
```

**Directory creation policy:** a directory is created only when a concrete file goes into it. No empty folders, no folders for symmetry.

**Continuous integration:** `.github/workflows/ci.yml` runs once for pull requests into `main` and on pushes to `main`; feature pushes do not create a duplicate run while a pull request is open. It has read-only repository permissions, SHA-pinned actions and no secrets or deployment job. In one serial job it installs exact dependencies, validates the dependency tree/audit, architecture and security boundaries, types/lint/format/Vitest, static build/export (`< 40 KB` HTML and `< 150 KB` gzip / `< 130 KB` Brotli enforced), Chromium browser coverage (with desktop-only WebGL lifecycle skips on mobile/tablet documented explicitly), and deterministic ZIP packaging over identical `out/` output. The long-term `< 100 KB` objective diagnostic remains logged cleanly.

## 3. Module ownership

| Module              | Owns                                                                 | Does not own                                        |
| :------------------ | :------------------------------------------------------------------- | :-------------------------------------------------- |
| `app/`              | Routing, layouts, page composition, metadata, `generateStaticParams` | Domain logic, content parsing, filesystem reads     |
| `features/home/`    | Landing band composition and Computational Monument experience       | Direct `content/` access or other domains           |
| `features/events/`  | Event types, event content, gallery/chronicle, Topology & Sanctum    | People data, routing, shared UI                     |
| `features/people/`  | People types, roster content access, people components               | Event data, routing                                 |
| `features/about/`   | About & announcement content access and presentation                 | Other domains                                       |
| `features/contact/` | Form UI, validation, submission adapter                              | Content, other domains, provider lock-in            |
| `components/ui/`    | Domain-agnostic primitives (`OptimizedImage`, Viewer, StageHost)     | Domain logic, data access                           |
| `components/shell/` | Navigation, footer, brand lockup, layout-level UI                    | Domain features                                     |
| `content/`          | Pure data files                                                      | Any code                                            |
| `lib/`              | Shared domain-agnostic utilities (Markdown, dates, media, 3D studio) | Domain logic                                        |
| `types/`            | Only types that genuinely cross module boundaries                    | Feature types (those stay in `features/*/types.ts`) |

Routes never read the filesystem. For example, `app/events/[slug]/page.tsx` calls `getEventBySlug()` from `features/events/get-events.ts`.

## 4. Dependency matrix

```text
             app  home  events  people  about  contact  ui  shell  lib  types  content
app           —    ✅    ✅      ✅      ✅     ✅      ✅   ✅     ✅   ✅     ❌
home          ❌   —     ❌      ❌      ❌     ❌      ✅   ❌     ✅   ✅     ❌
events        ❌   ❌    —       ❌      ❌     ❌      ✅   ❌     ✅   ✅     ✅ events only
people        ❌   ❌    ❌      —       ❌     ❌      ✅   ❌     ✅   ✅     ✅ people only
about         ❌   ❌    ❌      ❌      —      ❌      ✅   ❌     ✅   ✅     ✅ about only
contact       ❌   ❌    ❌      ❌      ❌     —       ✅   ❌     ✅   ✅     ❌
ui            ❌   ❌    ❌      ❌      ❌     ❌      —    ❌     ✅   ❌     ❌
shell         ❌   ❌    ❌      ❌      ❌     ❌      ✅   —      ✅   ✅     ❌
lib           ❌   ❌    ❌      ❌      ❌     ❌      ❌   ❌     —    ✅     ❌
types         ❌   ❌    ❌      ❌      ❌     ❌      ❌   ❌     ❌   —      ❌
content       ❌   ❌    ❌      ❌      ❌     ❌      ❌   ❌     ❌   ❌     —
```

ESLint checks import boundaries and prohibits all module references from shared types. The architecture check also validates source layout, resolved dependencies, cycles and runtime Node built-ins reachable from a `"use client"` entry. Feature-owned Server Components and build-time loaders may use Node built-ins. Use `./` for permitted sibling imports and `@/` across module boundaries. A file under `src/types/` is self-contained. Parent-relative imports and barrel files are prohibited.

## 5. Routing

| Route                    | Purpose                                                                                  |
| :----------------------- | :--------------------------------------------------------------------------------------- |
| `/`                      | Landing page & Computational Monument hero stage                                         |
| `/events/`               | Event archive & Computational Topology                                                   |
| `/chronicle/`            | Historical exhibition (Spatial Sanctum across 7 academic terms)                          |
| `/gallery/`              | Approved album wall, pagination, year/programme filters                                  |
| `/gallery/[...section]/` | Paginated gallery views, filtered subsets & individual event albums with lightbox viewer |
| `/events/[slug]/`        | Single event                                                                             |
| `/events/year/[year]/`   | Academic-year archive, e.g. `/events/year/2019-2020/` (path-based, no query string)      |
| `/people/`               | Chapter people                                                                           |
| `/about/`                | About the chapter, ACM and CIT                                                           |
| `/contact/`              | Contact                                                                                  |

Path-based year archives replace the query-string form (`/events?year=2019`) shown in an earlier draft of the target architecture. Static export cannot emit separate files for query states, so the boundary audit v2 decision is authoritative.

Legacy URLs are redirected with server-level 301 rules in `.htaccess`, built from the migration manifest. `redirects()` in `next.config.ts` does not work with static export.

## 6. Content model

- Events: `src/content/events/{year}/{slug}.md`. Slugs are kebab-case and globally unique. Required frontmatter fields are `title`, `date`, `academicYear`, `slug` and `description`; optional `speakers` stay local to the event, and `tags` is optional. Unknown fields, including unapproved image references, are rejected.
- About: `src/content/about/{section}.md`. Each section declares a `title` and non-negative integer `order`; the Markdown body contains the section copy.
- People: `src/content/people/people.json` contains faculty sponsors with institutional contact details and the historical office-bearer list. The current officer term remains `[DECISION REQUIRED]`; the stored `term` stays `null` until verified.

One legacy page can hold several events. Event records are extracted per event using the Event Coverage Matrix, not per legacy page.

### Build-generated archive previews

The Events feature owns the Gallery projection alongside the event archive. Album, year and programme routes read the existing event Markdown and approved-media registry. Pagination bounds the HTML payload. Only album pages register an image activation handler. That handler loads the Motion viewer on demand. The Monument renderer loads Anime.js with its scene. [Design and motion ownership](DESIGN.md) · [Initial release budgets](docs/decisions/001-initial-release-amendment.md)

Home and Events load the same static archive-preview JSON when a visitor selects an archive item. The route is forced static at build time and is served as a file from the export. Event Markdown remains authoritative. Home passes compact year and event IDs, and route-local renderers receive only their scene input. Standard archive links and the Chronicle index remain available in HTML.

Local review imagery uses an external manifest and pre-sized local WebP derivatives staged only in a review build. Normal builds use the explicit approved-media registry. Approved derivatives have a recorded approval reference and verified SHA-256. Review builds may add a separate local manifest and overlay. The release packager rejects any review-media directory.

## 7. Open items

- `[VERIFICATION REQUIRED]` Repeat the relevant host checks after changes to LiteSpeed, proxies, TLS, or `.htaccess`. Track actual certificate renewal and remaining device coverage separately from the completed v1.0.0 checks.
- `[VERIFICATION REQUIRED]` Physical-device mobile/tablet testing and manual accessibility verification beyond headless desktop Chromium WebGL tests and automated axe checks.
- `[DECISION REQUIRED]` Confirm operational ownership, staging and backup retention, and unresolved `www` DNS alongside canonical `cit.acm.org`. [Operational handover](docs/handover.md#operational-handover)
- `[DECISION REQUIRED]` Future static-compatible contact form relay if replacing the `v1.0.0` `mailto:` draft composer, confirmation of current student officer term, and post-`v1.0.0` decomposition of large WebGL scene modules (`MonumentScene.tsx`, `TopologyScene.tsx`, `SanctumScene.tsx`).
- `[DECISION REQUIRED]` Publication review for remaining excluded legacy student portraits, raw PDFs, the detached undated `"26th Sep"` Half-Yearly Meet invitation, and legacy landline verification.

The event/entry/asset evidence is executable in `docs/migration-manifest.json`; outstanding authorization records must not be interpreted as approval to publish assets.
