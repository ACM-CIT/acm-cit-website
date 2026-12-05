# ACM CIT Student Chapter Website

The website for the Association for Computing Machinery Student Chapter at Coimbatore Institute of Technology. It documents chapter programmes, supports discovery by year and activity, and lists verified faculty contact channels.

| Home                                                                | Events                                                                 | Chronicle                                                              | Gallery                                                |
| ------------------------------------------------------------------- | ---------------------------------------------------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------ |
| ![Monument with 2024–2025 selected](docs/screenshots/monument.webp) | ![Topology with Prayatna 2.0 selected](docs/screenshots/topology.webp) | ![Sanctum showing a historical exhibit](docs/screenshots/sanctum.webp) | ![Gallery album covers](docs/screenshots/gallery.webp) |

## Features

- Browse the chapter event archive, including hackathons, contests, workshops, and speaker programmes.
- Explore the archive on Home, Events, or Chronicle. Each page opens in Standard mode and offers an optional 3D experience. Keyboard-accessible controls and archive links support selection on every page.
- Find faculty sponsors, campus directions, and an inquiry composer that prepares a draft for your email app.
- Find current and former faculty sponsors in the People directory. The chapter archive records year and programme from the same source used in the interactive views.
- Browse the [Gallery](docs/handover.md#gallery-albums), including date and programme filters, event albums, and a keyboard- and touch-operable viewer.

[ACM CIT GitHub organization](https://github.com/ACM-CIT) · [Website repository (private)](https://github.com/ACM-CIT/acm-cit-website)

## Development

Use Node.js 24.22.3 and npm 12.2.3.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. Next.js, React, and TypeScript generate a static export under out/. Each 3D page loads its own Three.js renderer on request. The target is Apache/LiteSpeed on cPanel. [Architecture](ARCHITECTURE.md)

## Updating chapter content

- Add events in `src/content/events/<calendar-year>/<slug>.md`. Set academicYear explicitly. The site derives archive links and maps from the same records.
- Update faculty and officer records in `src/content/people/people.json`. Leave unknown terms unset.
- Edit chapter and institute information in `src/content/about/`. Use announcements.json for verified public notices.
- Register cleared derivatives in `src/lib/approved-media.json`. Record the approval and SHA-256 and store the derivatives under `public/images/approved/`. [Content workflow](docs/handover.md)

## Verification and contributions

```sh
npm run check:architecture
npm run check:security
npm run typecheck
npm run lint
npm run format:check
npm test
npm run build
npm run validate:export
npm run test:browser
```

Use Linux and the pinned Playwright Chromium for export verification. Serve the export locally with node scripts/serve-static-export.mjs. [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md)

## Release status

Release preparation for **`v1.0.0`** builds from `main` cleanly (`git tag v1.0.0` and GitHub Release are held pending authenticated cPanel staging acceptance). Enforced release gates require raw HTML `< 40,000 B` and initial route JavaScript `< 150,000 B` gzip / `< 130,000 B` Brotli under [`docs/decisions/001-initial-release-amendment.md`](docs/decisions/001-initial-release-amendment.md) (`< 100,000 B` remains tracked as a long-term optimization objective). See [`RELEASE-READINESS.md`](RELEASE-READINESS.md) for pre-cutover cPanel staging verification, verification limitations, private repository visibility governance, and [Deployment](DEPLOYMENT.md) for backup rehearsal, staging, controlled cutover, and rollback procedures.

Original authorized software is available under the [MIT License](LICENSE). Institutional marks, photographs and separately governed media are covered by the [asset and third-party notices](ASSET-NOTICES.md).
