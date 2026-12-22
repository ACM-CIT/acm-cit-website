# Handover guide (`v1.1.0`)

The [immutable v1.1.0 release](https://github.com/ACM-CIT/acm-cit-website/releases/tag/v1.1.0) is live at [cit.acm.org](https://cit.acm.org/) (deployed 22 December 2026; historical initial launch used `v1.0.0`). [Release readiness](../RELEASE-READINESS.md) records the deployed source and acceptance scope.

## Local setup

Use Node.js 24.22.3 (`.nvmrc`) and npm 12.2.3. On Windows PowerShell, use `npm.cmd` if needed.

```bash
node --version
npm --version
npm ci
npm run dev       # http://localhost:3000
```

## Future maintainer & faculty intake workflow

1. **Events (`src/content/events/{calendar-year}/{slug}.md`):**
   - Set `title`, `date` (`YYYY-MM-DD`, or `YYYY-MM` when the day is unknown), `academicYear`, `slug` (matching the filename), `description`, plus optional `speakers` and `tags` (`hackathon`, `contest`, `quiz`, `coding`, `workshop`, `webinar`).
   - Adding a valid Markdown file automatically updates all archive counts, academic-year pages (`/events/year/[year]/`), Computational Monument strata on `/`, Computational Topology clusters & beacon counts on `/events/`, Spatial Sanctum exhibits on `/chronicle/`, and `/archive-preview.json` with zero source code edits.
2. **People & announcements (`src/content/people/people.json`, `src/content/about/*.md`, `src/content/about/announcements.json`):**
   - Faculty sponsors require verified `@cit.edu.in` emails; student records store `name`, `role`, and `programme` only until explicit publication consent is recorded.
   - Omit raw HTML (`react-markdown` strips it), personal phone numbers, Gmail addresses, roll numbers, and unapproved photos.
3. **Photographs & posters:**
   - Before copying any new chapter photo into `public/images/`, strip EXIF/XMP/ICC metadata, verify orientation and aspect ratio, crop/mask expired registration QR codes or personal contact footers, resize `<= 1600px`, keep file sizes `< 150 KB` WebP, and wire approved entries cleanly through domain content + `OptimizedImage`.
4. **Verify locally before any commit or release:** run `npm run check:architecture`, `npm run check:security`, `npm run format:check`, `npm run typecheck`, `npm run lint`, and `npm test`.

## Complete local gate

Run in this order from the repository root:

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

Then run `npm run package:release` again and confirm `release/acm-cit-website.zip.sha256` is unchanged. Inspect ZIP entries alongside the detached `release/release-manifest.json` and `release/SHA256SUMS`. The package must contain `.htaccess`; verification metadata, source, agent state, local evidence, raw legacy data, logs, secrets and browser diagnostics must be absent from the archive.

## Browser coverage

Playwright serves the Linux export on `127.0.0.1` using exact filenames and directory indexes across `home-experience.spec.ts`, `archive-interaction.spec.ts`, `gallery.spec.ts`, and `site.spec.ts` (`103 passed, 14 viewport-scoped skipped` in post-merge CI run `51138898705`). They cover home, events, event detail, academic-year archives, chronicle, gallery & paginated albums, people, about, contact, and custom 404 across mobile (`360x800`), tablet (`768x1024`), and desktop (`1440x900`) viewports, plus keyboard/skip links, reduced motion, direct-3D initialization with automatic fallback and no-overflow guarantees, automated axe checks (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`), internal links, and HTTP/console errors.

**Known verification boundaries:** live WebGL GPU lifecycle checks run on desktop (`1440x900`) only and are skipped (`14`) on mobile/tablet projects; physical mobile/tablet hardware, Safari/WebKit, and full manual WCAG 2.2 AA conformance remain outside the completed headless and emulated checks. [Build and package](../DEPLOYMENT.md#build-and-package)

## CI behavior

`.github/workflows/ci.yml` runs once for pull requests into `main` and for pushes to `main`. The job has read-only permissions and SHA-pinned actions. It verifies Node.js 24.22.3 and npm 12.2.3 before dependency installation, then runs dependency-tree/audit, architecture/security, type/lint/format/Vitest, build/export, Chromium browser and release-package checks.

`validate:export` enforces `< 40,000 B` raw HTML and `< 150,000 B` gzip / `< 130,000 B` Brotli initial route JavaScript per approved [`decisions/001-initial-release-amendment.md`](decisions/001-initial-release-amendment.md), while logging routes above `100,000 B` under `[OPTIMIZATION OBJECTIVE]`. Future host or deployment changes require renewed cPanel verification.

## Deterministic ZIP packaging vs. build reproducibility

`npm run package:release` reads deployable files from `out/` only, uses sorted paths and fixed ZIP metadata, embeds hidden `.htaccess`, writes detached verification metadata (`release/release-manifest.json` and `release/SHA256SUMS`) alongside `release/acm-cit-website.zip.sha256` outside the ZIP, and reopens the archive to check every entry hash. Repeated runs over an **unchanged `out/` directory** are byte-deterministic; separate Next.js builds across machines are not claimed bit-identical, so promote one verified Linux `out/` + ZIP pair bound by commit SHA, tree SHA, lockfile hash, CI run, and `SHA256SUMS`.

Promote the verified export and package together. Keep the immutable tag at the deployed application commit when documentation is updated separately.

## Audit-hardening checkpoints & indexed historical artifacts

These milestones build cleanly on baseline `ba2bf40cdacc707d9b5d0d61ebfff42bf173e44f`:

| Milestone                    | Commit / Digest Reference                                                                                      | Established scope & evidence                                                                            |
| :--------------------------- | :------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------ |
| Architecture/content trust   | `5069818142bba48355464e059dae5b34c5e4b78a`                                                                     | 44 Vitest tests; valid dependency tree; architecture/security gates                                     |
| Migration reconciliation     | `282285a27ee8954ecec212b88dd6174dfd678fe4`                                                                     | 50 Vitest tests; 25 records, 42 entry files + endpoint, initial asset inventory                         |
| Browser/accessibility        | `493c1bca8b07cb440832481b7a7fe8154e3b18ef`                                                                     | 50 Vitest and 36 Playwright tests                                                                       |
| Performance evidence         | `29436a42165b4731a6919201891432cac430d4be`                                                                     | 61 Vitest tests; build-time route gzip/Brotli compression evidence                                      |
| Deployment/release hardening | `7727cd0ce2098938a234de015509dd8064f6fcc5`                                                                     | 75 Vitest and 36 Playwright tests; deterministic ZIP packaging                                          |
| Convergence documentation    | `f1e070d582b990b2d45c0ed28d0485b0108387f5`                                                                     | Initial reviewed content contracts                                                                      |
| Core branch prerequisites    | `23a670c41ae81c9012de4cbf001e82bff880750a` (`origin/feature/core-website` baseline)                            | Chromium system prerequisites and PR `#1` green baseline (`46907979022`)                                |
| Pre-final-excellence backup  | `pre-final-excellence-20261205.zip` (preserved in `recovery-checkpoints/`)                                     | Snapshot prior to final visual/content consolidation (`experiment/creative-convergence` `fb15817`)      |
| Pre-integration `v1` backup  | `pre-integration-v1-20261205.zip` (`sha256: 49870c6e36c8f2ac7d6d0440b9f02f4d287925c1cd30cfb601ddb5752f748b3d`) | `345`-file Linux-verified `v1.0.0` source snapshot prior to canonical integration (`4198` baseline)     |
| Feature CI milestone         | `a3cd9e01db1025002c59de59086772ae69172a6c` (CI `47541720712`)                                                  | Sanctum stability fix, enforced `<150 KB`/`<130 KB` JS ceilings, `97` Vitest & `94/20` Playwright green |

The verified legacy inventory contains **266 files**, 297,948,153 bytes and inventory hash `2265befec2d025fd4727023941a12006a898daa36ed24b016b1ded25d20971a8`. The parent governance file is counted separately. Check GitHub Actions against the exact candidate SHA when reporting CI status.

## Operational handover

- The institutional owner assigns the deployment operator, backup custodian, rollback approver, incident contact and student maintainer roles. Use role-scoped access and an institutional credential vault.
- The operator retains the verified release, current and previous recovery material, and the approved operational runbook off-webroot. Confirm hashes and restore rehearsal before depending on a backup. Set retention for staging, backups and recovery directories with the owner before any cleanup.
- After a deployment, monitor HTTPS, representative routes and assets, redirect and header behavior, and certificate expiry. Record actual AutoSSL renewal separately from challenge delivery. For an incident, preserve the evidence, notify the operator and owner, and follow the [rollback procedure](../DEPLOYMENT.md#rollback-and-interruption).
- Student maintainers use the content paths above and submit a reviewed PR with approved data and media. Content maintenance does not need hosting credentials.
- Confirm officer terms, permissions for withheld media, and legacy contact ownership through the institutional owner. Track device coverage and release polish in [Release readiness](../RELEASE-READINESS.md).

## Git and release safety

Inspect staged changes for secrets, PII, generated artifacts and raw legacy content. Never commit `out/`, `release/`, browser reports or local evidence. Use reviewed pull requests and squash merge only. Never force push or deploy automatically. Take and validate a full production backup before any separately authorized cutover, and retain the previous verified ZIP/checksum for rollback.

## Adding faculty-supplied announcements and approved media

### Gallery albums

One approved image under an existing `event/<slug>` automatically creates that event's album. Its date and academic year come from Markdown, and its programme filter uses the same taxonomy as Topology. Put the best photograph first. Subsequent derivatives appear in manifest order. Album pages are bounded by pagination, and the same approved media remains available to the event detail and three experiences.

For motion footage, pair an approved still with a local MP4 or WebM video, its SHA-256, and English WebVTT captions with a registered SHA-256. An explicitly verified silent clip may omit captions. Supply a still and convert an animated GIF to a click-to-play video derivative. Run export validation before any release. Keep permission evidence and raw originals in the private handoff.

Add a confirmed notice to `src/content/about/announcements.json` with id (unique kebab-case), title, publishedDate (YYYY-MM-DD), and summary. An optional internal href such as /events/ requires ctaLabel. Notices sort newest first. Use an event record for the event itself.

Keep originals and consent records in private institutional evidence. After approval, strip metadata, generate an optimized WebP, and place the derivative under `public/images/approved/`. Register it in `src/lib/approved-media.json` under `event/<slug>`, `institution/campus`, `institution/acm`, `institution/activity`, or `person/<institutional-address>` for a faculty profile. Supply src, width, height, alt, mediaKind, approvalRef, and sha256. A thumbnail requires smallSrc, smallWidth, and smallSha256. Use a non-sensitive approval reference and an optional human-readable credit. Run the normal Linux build and export checks. Keep the local review manifest external and unset when preparing a release.
