# ACM CIT Student Chapter Website

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/home-dark.webp" />
  <source media="(prefers-color-scheme: light)" srcset="docs/screenshots/home-light.webp" />
  <img alt="ACM CIT Student Chapter v1.1.0 homepage showing the Monument interactive 3D timeline layered over the Coimbatore Institute of Technology entrance arch." src="docs/screenshots/home-light.webp" width="1280" />
</picture>

The official statically exported website of the **Association for Computing Machinery Student Chapter at Coimbatore Institute of Technology** (`ACM Group ID 65644`, established 2008). Built for fast static hosting, accessibility, strict architecture boundaries, and straightforward student-maintainer handover.

**[Live Website](https://cit.acm.org/)** · **[Latest Release (`v1.1.0`)](https://github.com/ACM-CIT/acm-cit-website/releases/tag/v1.1.0)** · **[ACM CIT Organization](https://github.com/ACM-CIT)** · **[Documentation](#documentation)**

[![CI on main](https://github.com/ACM-CIT/acm-cit-website/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/ACM-CIT/acm-cit-website/actions/workflows/ci.yml)
[![Latest Release](https://img.shields.io/github/v/release/ACM-CIT/acm-cit-website?label=release&color=b45309)](https://github.com/ACM-CIT/acm-cit-website/releases/latest)
[![MIT Software License](https://img.shields.io/badge/license-MIT-444038)](LICENSE)
[![Official Website](https://img.shields.io/badge/website-cit.acm.org-141311)](https://cit.acm.org/)

## Interface showcase (`v1.1.0`)

|                                                                        Events Topology (Light Mode)                                                                        |                                                                     Chronicle — Spatial Sanctum                                                                     |
| :------------------------------------------------------------------------------------------------------------------------------------------------------------------------: | :-----------------------------------------------------------------------------------------------------------------------------------------------------------------: |
| ![Events page displaying the interactive 3D Topology cluster map across hackathons, contests, workshops, and speaker talks in light mode.](docs/screenshots/topology.webp) | ![Chronicle page presenting the recessed obsidian Spatial Sanctum exhibition corridor framed inside the warm alabaster light theme.](docs/screenshots/sanctum.webp) |

|                                                             Home — Monument (Dark Mode)                                                              |                                                                 Chapter Photo Gallery                                                                 |
| :--------------------------------------------------------------------------------------------------------------------------------------------------: | :---------------------------------------------------------------------------------------------------------------------------------------------------: |
| ![Homepage in preserved Black and Amber dark mode with the 2024–25 stratum highlighted on the Monument 3D timeline.](docs/screenshots/monument.webp) | ![Gallery page displaying the variable-size editorial album cover wall with titles, academic years, and image counts.](docs/screenshots/gallery.webp) |

## Overview

This repository modernizes and replaces the legacy PHP 7.4 chapter website with a statically exported Next.js application while preserving verified institutional history from 2019–2020 through 2025–2026 (`25` documented events across `7` academic terms, plus `15` curated photo albums). No production Node.js server, database, or runtime API is required.

### Key capabilities

- **Dual-theme institutional identity:** Warm alabaster and burnt amber light mode on first visit, with persistent **Black & Amber** dark mode applied before first paint (`public/theme-init.js`), self-hosted **Space Grotesk** and **Inter** variable fonts, and the approved CIT entrance arch photograph framing the hero.
- **Direct-3D computational heritage:** **Monument** (`/`), **Events Topology** (`/events/`), and **Spatial Sanctum** (`/chronicle/`) initialize directly as interactive WebGL2 scenes after hydration using mouse/trackpad/touch gestures and keyboard controls (`002-native-direct-3d.md`), with automatic degradation to static semantic posters and archive HTML when WebGL2 is unavailable or `Save-Data` is enabled.
- **Structured chapter archive:** Browse sessions by programme track or academic year (`/events/year/[year]/`), open individual event records, and explore approved photo albums with keyboard-accessible lightbox navigation and focus restoration.
- **Institutional information and membership:** Dedicated `About`, `People`, and `Contact` pages covering CIT, ACM, the chapter, faculty sponsors, ACM India vs. global student membership guidance, and a client-side contact draft composer.
- **Legacy URL preservation:** `37` explicit Apache/LiteSpeed `RedirectMatch` rules in `public/.htaccess` map historical legacy URLs to their modern static routes.

## Technology stack

| Layer               | Technology (pinned in `package.json`)                                                                    |
| :------------------ | :------------------------------------------------------------------------------------------------------- |
| Framework & UI      | Next.js `16.4.6` (App Router, `output: 'export'`), React `19.3.1`, TypeScript `6.0.3`                    |
| Styling & fonts     | Tailwind CSS `4.3.5`, self-hosted Space Grotesk & Inter Variable (`.woff2`)                              |
| 3D & motion         | Three.js `0.187.0`, `@react-three/fiber` `9.8.2`, Anime.js `5.0.0`, Motion `15.0.1`                      |
| Content             | Local Markdown (`react-markdown` `10.1.0`, `yaml` `2.9.1`) and validated JSON                            |
| Testing & QA        | Vitest `5.1.2`, Playwright `1.65.1`, `@axe-core/playwright` `4.14.1`, ESLint `9.39.5`, Prettier `3.10.1` |
| Packaging & hosting | `fflate` `0.8.3` deterministic ZIP packaging, cPanel/LiteSpeed static hosting (`.htaccess`)              |

## Architecture

Feature-owned modules keep routing, domain logic, shared primitives, and pure data separated without circular dependencies (enforced by `npm run check:architecture`):

```text
src/
  app/          # Next.js App Router pages, layouts, and route composition
  features/     # Domain modules: home, events, people, about, contact
  components/   # Shared shell (header/footer) and presentation primitives (ui)
  content/      # Pure Markdown/JSON chapter data (events, people, about)
  lib/          # Shared utilities and approved media registry
  types/        # Shared foundational contracts
docs/           # Architecture decisions, handover, migration records, README screenshots
scripts/        # Architecture, security, export validation, and release packaging checks
tests/          # Unit, contract, deployment, and Playwright browser/a11y tests
```

See [`ARCHITECTURE.md`](ARCHITECTURE.md) and [`AGENTS.md`](AGENTS.md) for the complete ownership contract and dependency rules.

## Local development

Requires **Node.js `24.22.3`** (`.nvmrc`) and **npm `12.2.3`**.

```sh
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Use Linux on a case-sensitive filesystem when running static export and release packaging verification (`Next.js 16.4.6` static export payload filenames differ on native Windows NTFS — see [`DEPLOYMENT.md#build-and-package`](DEPLOYMENT.md#build-and-package)).

## Testing and verification

| Command                                              | Purpose                                                                                     |
| :--------------------------------------------------- | :------------------------------------------------------------------------------------------ |
| `npm run check:architecture`                         | Verifies module ownership boundaries and absence of dependency cycles                       |
| `npm run check:security`                             | Scans tracked and untracked text for secrets, forbidden paths, and non-institutional emails |
| `npm run typecheck`                                  | Runs `next typegen` and strict TypeScript checking (`tsc --noEmit`)                         |
| `npm run lint` / `npm run format:check`              | Runs ESLint and Prettier verification                                                       |
| `npm test`                                           | Runs Vitest unit, content, deployment, and packaging tests                                  |
| `npm run build`                                      | Produces the static export in `out/`                                                        |
| `npm run validate:export`                            | Checks route budgets, approved media parity, legacy redirects, and static invariants        |
| `npm run test:browser`                               | Runs Playwright navigation, WebGL, responsive, and automated axe checks (Chromium)          |
| `npm run package:release` / `npm run verify:release` | Builds and re-verifies the deterministic release archive from `out/`                        |

> **Verification scope:** Automated checks run on headless Chromium; physical mobile/tablet hardware, Safari/WebKit, and full manual WCAG 2.2 AA conformance are documented separately in [`RELEASE-READINESS.md`](RELEASE-READINESS.md).

## Deployment model

Production serves the verified Linux static export on **cPanel/LiteSpeed** alongside `public/.htaccess` (security headers, CSP, HTTPS rewrite, cache policy, custom 404, and legacy redirects). GitHub Actions (`CI`) validates source and packaging only and performs **no** automatic deployment. Production cutover and rollback are owner-operated from verified immutable GitHub Releases; see [`DEPLOYMENT.md`](DEPLOYMENT.md).

## Content maintenance

- **Events:** `src/content/events/<calendar-year>/<slug>.md` with an explicit `academicYear`.
- **People & notices:** `src/content/people/people.json` and `src/content/about/announcements.json`.
- **Approved media:** Metadata-stripped WebP derivatives under `public/images/approved/`, registered with checksums in `src/lib/approved-media.json`.

Documentation screenshots under `docs/screenshots/` are repository documentation assets only and are excluded from the static export and deployment ZIP (`scripts/package-release.mjs`).

## Documentation

| Document                                                                           | Topic                                                                     |
| :--------------------------------------------------------------------------------- | :------------------------------------------------------------------------ |
| [`ARCHITECTURE.md`](ARCHITECTURE.md)                                               | Frozen static-export architecture and module boundaries                   |
| [`DESIGN.md`](DESIGN.md)                                                           | Dual-theme visual language, typography, motion, and direct-3D principles  |
| [`CONTRIBUTING.md`](CONTRIBUTING.md)                                               | Contributor workflow, naming conventions, and full release gate checklist |
| [`docs/handover.md`](docs/handover.md)                                             | Student-maintainer intake, content updates, and operational handover      |
| [`DEPLOYMENT.md`](DEPLOYMENT.md)                                                   | Build, staging, in-place cutover, and rollback procedures                 |
| [`RELEASE-READINESS.md`](RELEASE-READINESS.md)                                     | Verified release identities, test coverage, and known limitations         |
| [`SECURITY.md`](SECURITY.md)                                                       | Vulnerability reporting, privacy/PII controls, and package boundary       |
| [`CHANGELOG.md`](CHANGELOG.md)                                                     | Dated release history and deferred maintenance notes                      |
| [`docs/decisions/002-native-direct-3d.md`](docs/decisions/002-native-direct-3d.md) | Architectural decision record for direct-3D initialization                |
| [`docs/fonts-provenance.md`](docs/fonts-provenance.md)                             | Self-hosted font sources, licenses, and hashes                            |

## Contributing

Read [`CONTRIBUTING.md`](CONTRIBUTING.md) before opening a pull request against `main`. Organization-wide defaults (Code of Conduct, support guidance, and issue/PR templates) are maintained in [`ACM-CIT/.github`](https://github.com/ACM-CIT/.github). Please do not open public issues for security vulnerabilities — follow [`SECURITY.md`](SECURITY.md).

## Licensing and asset notices

Original authorized website software and software documentation in this repository are licensed under the **[MIT License](LICENSE)**.

Institutional marks (ACM emblem and CIT crest), campus photographs, event photography, portraits, posters, and third-party materials are **excluded** from the MIT license — including where they appear in `docs/screenshots/`. See [`ASSET-NOTICES.md`](ASSET-NOTICES.md) and [`THIRD-PARTY-NOTICES.txt`](THIRD-PARTY-NOTICES.txt) for exact terms and upstream runtime notices.

## Acknowledgments

Maintained by the **ACM CIT Student Chapter**, hosted within the Department of Computer Science and Engineering and Information Technology, Coimbatore Institute of Technology. Interaction patterns drew design inspiration from Kokonut UI, Bklit UI, and UPES ACM as documented in [`ASSET-NOTICES.md`](ASSET-NOTICES.md); no upstream component source or benchmark photography is redistributed.
