# Handover guide

Status: **not production-ready.** See "Known technical debt" and "Before production" below.

## Local setup

```bash
npm ci            # Node.js 24; on Windows PowerShell use npm.cmd if needed
npm run dev       # http://localhost:3000
```

## Adding or updating an event

1. Create or edit `src/content/events/{calendar-year}/{slug}.md`. The file name must match `slug`, and the folder must be the year of `date`.
2. Frontmatter fields:
   - `title`
   - `date`: `YYYY-MM-DD`, or `YYYY-MM` if the day is unknown. Never guess a day.
   - `academicYear`: for example `"2025-2026"`. It must contain the date's calendar year.
   - `slug`: kebab-case and unique across all years.
   - `description`
   - Optional: `speakers` (`name`, `role`, `organization`) and `tags`.
3. Write the body in Markdown. Raw HTML is ignored.
4. Do not publish student phone numbers, personal emails, roll numbers or winner lists without consent.
5. Run `npm test` and `npm run build`. Content validation fails the tests if a record is malformed.

## Updating chapter officers

Edit `src/content/people/people.json`.

- Faculty sponsors need `@cit.edu.in` email addresses; a test enforces this.
- For office bearers, record `name`, `role` and `programme` only, and set `officeBearers.term` (for example `"2026-2027"`) once it is confirmed.
- The current list is historical with no stated term, and the page says so. Do not label it as current without evidence.

## Assets

Follow `docs/asset-inventory.md`. No legacy images are migrated yet. Faculty and student photos need consent. Approved images go through the build-time sharp pipeline described there.

## Git workflow

Read `CONTRIBUTING.md`. In short:

- Work on `feature/<topic>` branches.
- Commit only after the quality gates pass.
- Inspect staged changes for secrets and personal data before pushing.
- Merge through a pull request with owner approval, using squash merge.
- Never force push, and never deploy automatically.

## CI

`.github/workflows/ci.yml` runs on pull requests to `main` and on pushes to `main` and `feature/**`. Its steps are:

- `npm ci`
- `typecheck`, `lint`, `format:check` and `test`
- `build`
- `validate:export`, which checks required routes, local links, the 40 KB HTML budget and every `.htaccess` redirect destination. It also prints per-route JavaScript violations, shared-resource reuse and excluded `nomodule` fallbacks. The JavaScript warning is visible but advisory, so a green job does not mean that budget passed.

## Static export

`npm run build` writes the whole site to `out/`, including `out/.htaccess` copied from `public/.htaccess`. Upload the contents of `out/` only; no server runtime is needed.

## Before production (pending)

- **[VERIFICATION REQUIRED]** On staging, check:
  - `.htaccess` support (`RedirectMatch`, `ErrorDocument`, `Options -Indexes`);
  - case-sensitive redirects;
  - trailing-slash behavior;
  - HTTPS redirect and security headers (not yet in the candidate).
- **[DECISION REQUIRED]**
  - Deployment mechanism (SFTP from CI with a limited deploy key, or a manual cPanel upload).
  - Contact form provider.
  - Current office bearers and their term.
  - Approval of image assets.
  - Republishing the landline, once its ownership is verified.
- **Backup and rollback:**
  - Take a full cPanel backup of the live `public_html` first.
  - Keep the previous `out/` build, or tag each deployed commit, so rollback is a re-upload.
  - Record the deployed commit SHA.

## Known technical debt

- **[RISK] JavaScript budget not met.** Route JavaScript is 138,284 bytes gzip and 118,218 bytes Brotli, against a budget of under 100,000 bytes under each compression method. The `validate:export` check is **advisory**: it reports the violation but does not fail CI. The budget is not relaxed. Production acceptance remains blocked; [`decisions/001-route-javascript-budget.md`](decisions/001-route-javascript-budget.md) records the evidence and leaves owner approval explicitly unapproved.
- **ESLint peer mismatch.** `eslint-plugin-react`, `-import` and `-jsx-a11y` declare support only up to ESLint 9, while the project uses ESLint 10. The rules work today. Revisit when the plugins update.
- **No images.** Pages are text-only until assets are approved.
- **Legacy asset URLs** (images, PDFs) will return 404 after cutover.
