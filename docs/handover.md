# Handover guide

Status: **not production-ready.** The route JavaScript budget, LiteSpeed staging matrix and owner decisions below remain open.

## Local setup

```bash
npm ci            # Node.js 24; on Windows PowerShell use npm.cmd if needed
npm run dev       # http://localhost:3000
```

## Adding or updating an event

1. Create or edit `src/content/events/{calendar-year}/{slug}.md`. The file name must match `slug`, and the folder must be the year of `date`.
2. Set `title`, `date` (`YYYY-MM-DD`, or `YYYY-MM` when the day is unknown), `academicYear`, `slug` and `description`. `speakers` and `tags` are optional.
3. Write the body in Markdown. Raw HTML is ignored; do not guess missing details.
4. Do not publish student phone numbers, personal emails, roll numbers or winner lists without consent.
5. Run `npm run check:security`, `npm test` and `npm run build`. Content validation rejects malformed records.

## Updating people

Edit `src/content/people/people.json`.

- Faculty sponsors need institutional `@cit.edu.in` addresses.
- Office-bearer records contain `name`, `role` and `programme` only.
- The migrated list is historical with no confirmed term. Do not label it current or choose a term without owner evidence.

## Assets

Follow `docs/asset-inventory.md`. No legacy image has been approved for publication. Faculty/student photos and PDFs need ownership, consent, visible-text, metadata and personal-data review before addition.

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

Then run `npm run package:release` again and confirm `release/acm-cit-website.zip.sha256` is unchanged. Inspect ZIP entries and the internal `release-manifest.json`/`SHA256SUMS`. The package must contain `.htaccess`; source, agent state, local evidence, raw legacy data, logs, secrets and browser diagnostics must be absent.

## Browser coverage

Playwright starts the existing static export on `127.0.0.1` only. It covers home, events, event detail, academic-year archive, people, about, contact and custom 404 at 360×800, 768×1024 and 1440×900, plus keyboard navigation, focus/skip links, mobile disclosure, reduced motion and traversal cases. The established suite has 36 tests: 24 route/viewport cases and 12 interaction/server cases. It checks axe WCAG A/AA, heading order, overflow, internal links, assets and browser errors.

## CI behavior

`.github/workflows/ci.yml` runs once for pull requests into `main` and for pushes to `main`. It does not also run on feature pushes, which avoids duplicate push and pull-request jobs. The job has read-only permissions and SHA-pinned actions. It serially runs dependency-tree/audit, architecture/security, type/lint/format/Vitest, build/export, Chromium browser and release-package checks. It has no deploy job or secrets.

`validate:export` reports each route's JavaScript measurements but leaves the known budget result advisory while an owner decision is pending. A green job does not mean that budget or host-specific `.htaccess` behavior passed.

## Deterministic release candidate

`npm run package:release` creates ignored `release/acm-cit-website.zip` from allowed files in `out/` only. It uses sorted paths and fixed metadata, includes hidden `.htaccess`, `release-manifest.json` and `SHA256SUMS`, writes an external ZIP checksum and reopens the ZIP to verify paths, sizes and hashes. `npm run verify:release` repeats verification without recreating it.

This is a candidate artifact, not a deployment. See `DEPLOYMENT.md` for the hidden-file warning, staging matrix, rollback plan and unresolved owners.

## Audit-hardening checkpoints

These local milestones build on baseline `ba2bf40cdacc707d9b5d0d61ebfff42bf173e44f`:

| Milestone                    | Commit                                               | Established checks                                                                                              |
| :--------------------------- | :--------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------- |
| Architecture/content trust   | `5069818142bba48355464e059dae5b34c5e4b78a`           | 44 Vitest tests; valid dependency tree; architecture/security gates                                             |
| Migration reconciliation     | `282285a27ee8954ecec212b88dd6174dfd678fe4`           | 50 Vitest tests; 25 records, 42 entry files + endpoint, 121 classified asset URLs                               |
| Browser/accessibility        | `493c1bca8b07cb440832481b7a7fe8154e3b18ef`           | 50 Vitest and 36 Playwright tests                                                                               |
| Performance evidence         | `29436a42165b4731a6919201891432cac430d4be`           | 61 Vitest tests; reproducible per-route compression evidence                                                    |
| Deployment/release hardening | `chore(release): harden static deployment packaging` | 75 Vitest and 36 Playwright tests when the final local gate passes; commit SHA is recorded in workflow findings |

The published feature branch/PR still points to the pre-hardening remote checkpoint until the caller integrates and pushes these local commits. Its earlier “267 legacy files” statement must be corrected to the verified **266 files**, 297,948,153 bytes and inventory hash `2265befec2d025fd4727023941a12006a898daa36ed24b016b1ded25d20971a8`. Do not report CI for unpublished commits as passing.

## Before production

- **[VERIFICATION REQUIRED]** Complete every LiteSpeed staging row in `DEPLOYMENT.md`, including redirects, wrong-case probes, HTTPS/proxy behavior, headers, caching, CSP compatibility, 404, directory indexing and hidden-file extraction.
- **[DECISION REQUIRED]** Deployment mechanism, backup/rollback owners and release approver.
- **[DECISION REQUIRED]** Contact provider, current officer term, asset approvals and legacy landline ownership.
- **[RISK]/[DECISION REQUIRED]** Route JavaScript remains 138,284 bytes gzip and 118,218 bytes Brotli on every route against the unchanged `<100000`-byte requirement. [`decisions/001-route-javascript-budget.md`](decisions/001-route-javascript-budget.md) leaves owner approval unapproved.

## Git and release safety

Inspect staged changes for secrets, PII, generated artifacts and raw legacy content. Never commit `out/`, `release/`, browser reports or local evidence. Use reviewed pull requests and squash merge only. Never force push or deploy automatically. Take and validate a full production backup before any separately authorized cutover, and retain the previous verified ZIP/checksum for rollback.
