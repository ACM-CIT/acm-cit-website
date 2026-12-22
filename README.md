# ACM CIT Student Chapter Website

The official website of the **Association for Computing Machinery Student Chapter at Coimbatore Institute of Technology**. Explore the chapter’s programmes, event archive, faculty directory, and campus information.

**[Visit the live website](https://cit.acm.org/)** · **[Official v1.1.0 release](https://github.com/ACM-CIT/acm-cit-website/releases/tag/v1.1.0)** · [ACM CIT on GitHub](https://github.com/ACM-CIT)

[![CI on main](https://github.com/ACM-CIT/acm-cit-website/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/ACM-CIT/acm-cit-website/actions/workflows/ci.yml)
[![Release v1.1.0](https://img.shields.io/badge/release-v1.1.0-245481)](https://github.com/ACM-CIT/acm-cit-website/releases/tag/v1.1.0)
[![MIT software license](https://img.shields.io/badge/software%20license-MIT-2a7251)](LICENSE)

## Explore the chapter

- Light-first warm alabaster theme with persistent Black & Amber dark mode (`public/theme-init.js`), self-hosted **Space Grotesk** and **Inter** variable fonts, institutional narrative (`About CIT`, `About ACM`, `About ACM CIT Chapter`), approved campus entrance arch photography, and official ACM India / global student membership guidance.
- Browse talks, workshops, hackathons, and contests by programme or academic year. Open event details and approved photo albums from the same archive.
- **Monument** on Home explores academic years, **Topology** on Events maps programmes, and **Sanctum** on Chronicle presents historical exhibits as direct interactive WebGL2 experiences with mouse/trackpad/touch gestures, keyboard-accessible controls, reduced-motion support, and automatic resilient fallbacks.
- Find current and former faculty sponsors, campus directions, and a contact composer that prepares an email draft for the visitor to send.

## Architecture

Next.js App Router, React, strict TypeScript, and Tailwind CSS render pages from Markdown and JSON records. Three.js and React Three Fiber provide route-specific WebGL. Anime.js and Motion support scene animation and gallery interactions. The verified Linux export runs on cPanel/LiteSpeed as static files without a production Node.js process, database, or application API. [Architecture](ARCHITECTURE.md)

## Develop locally

Use **Node.js 24.22.3** and **npm 12.2.3** from a local clone of this repository.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Use the [contributor checks](CONTRIBUTING.md) before opening a PR. Use Linux on a case-sensitive filesystem for export and package verification.

## Maintain chapter content

- Add events in `src/content/events/<calendar-year>/<slug>.md` with an explicit `academicYear`.
- Update people in `src/content/people/people.json` and add verified notices to `src/content/about/announcements.json`.
- Register cleared, metadata-stripped media in `src/lib/approved-media.json` with its checksum. Retain originals, permissions and unpublished information in the private handover record.

Student maintainers can start with a reviewed content-only PR using the [handover guide](docs/handover.md).

## Project documentation

[Deployment and rollback](DEPLOYMENT.md) · [Release readiness](RELEASE-READINESS.md) · [Security](SECURITY.md) · [Changelog](CHANGELOG.md)

Maintained by the ACM CIT Student Chapter at Coimbatore Institute of Technology. Original authorized software is under the [MIT License](LICENSE). Institutional marks, photography, and other separately governed material retain their terms under the [asset notices](ASSET-NOTICES.md) and [third-party notices](THIRD-PARTY-NOTICES.txt).
