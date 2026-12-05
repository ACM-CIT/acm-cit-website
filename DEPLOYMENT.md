# Deployment (`v1.0.0` Release Candidate)

**Production cutover, Git tag `v1.0.0`, and GitHub Release publication remain held pending authenticated LiteSpeed/cPanel staging acceptance and explicit owner authorization.** Local tests and CI verify the static export, source integrity, and `.htaccess` configuration rules, not live Apache/LiteSpeed runtime execution.

## Target environment

- Host: existing cPanel account serving canonical `https://cit.acm.org` through LiteSpeed/Apache with `.htaccess` support. Keep `https://cit.acm.org` canonical; any unresolved `www.cit.acm.org` DNS or virtual-host routing requires separate verification and must never be assumed.
- Production runtime: static files only (`out/`). Zero Node.js runtime, database, server sessions, or environment secrets.
- Build toolchain: Node.js `24.22.3` and npm `12.2.3` with exact dependencies locked in `package-lock.json`.
- Authoritative release source: exact verified `main` commit (`ACM-CIT/acm-cit-website`, tagged `v1.0.0` only after staging acceptance).

## Build, provenance, and deterministic packaging

Build the deployable release strictly from the clean verified `main` commit on **Ubuntu Linux x64 on a case-sensitive Linux filesystem**, matching GitHub Actions. On Windows + WSL, export cleanly into a Linux directory (e.g., `/var/tmp/...` or `~/...`), verify `node --version` and `npm --version`, and run:

[FACT] With Next.js `16.4.6`, Chromium requests `/about/__next.about.__PAGE__.txt`. A Linux build emits that exact filename, whereas a native Windows NTFS build emits a nested directory (`out/about/__next.about/__PAGE__.txt`) that returns 404 under strict static serving ([upstream Windows issue #85374](https://github.com/vercel/next.js/issues/85374)). Never package a native Windows export for staging or production.

```bash
npm ci
npm run build
npm run validate:export
npx playwright install --with-deps chromium
npm run test:browser
npm run package:release
npm run verify:release
```

| Item              | Value                                                                           |
| :---------------- | :------------------------------------------------------------------------------ |
| Release source    | Verified `main` commit (`v1.0.0` tag held until staging passes)                 |
| Export directory  | `out/` (generated cleanly from `main`, never committed)                         |
| Release archive   | `release/acm-cit-website.zip`                                                   |
| External checksum | `release/acm-cit-website.zip.sha256`                                            |
| Verification data | `release/release-manifest.json`, `release/SHA256SUMS` (never upload to webroot) |
| Runtime variables | None                                                                            |

- **Deterministic packaging vs. independent build reproducibility:** `npm run package:release` guarantees **deterministic ZIP packaging over an unchanged `out/` directory** (re-running `package:release` over identical `out/` yields identical `SHA256SUMS`, `release-manifest.json`, and `acm-cit-website.zip.sha256`). It does **not** claim independent bit-for-bit Next.js/Turbopack bundle identity across separate build invocations or machines. Record the exact promoted `main` commit SHA, Git tree SHA, `package-lock.json` SHA-256, toolchain versions, CI run URL, `release-manifest.json`, `SHA256SUMS`, and final `acm-cit-website.zip.sha256` together as a single immutable release provenance record.
- **Performance measurement layers:** `npm run validate:export` enforces deterministic build-time ceilings (`< 40,000 B` raw HTML; `< 150,000 B` gzip and `< 130,000 B` Brotli initial route JS per approved [`docs/decisions/001-initial-release-amendment.md`](docs/decisions/001-initial-release-amendment.md), while logging `< 100,000 B` under `[OPTIMIZATION OBJECTIVE]`). Local static preview CDP captures reflect uncompressed identity HTTP transport (raw payload + HTTP headers), whereas actual LiteSpeed HTTPS wire transfer (`br` or `gzip`) must be verified on authenticated staging.
- **Hidden files & public exclusions:** `release/acm-cit-website.zip` intentionally embeds `.htaccess` while excluding source (`src/`), `.git/`, `.env*`, docs, diagnostics, `release-manifest.json`, `SHA256SUMS`, and `.sha256`. Never extract verification metadata, source archives, internal evidence, or backups inside `public_html/`.

## Deployment mechanism

`[DECISION REQUIRED]` Choose an owner-operated cPanel upload/extract workflow (File Manager or least-privilege SFTP/rsync). GitHub Actions holds zero deploy credentials and never pushes to cPanel.

## `.htaccess` directive order and candidate hardening

`public/.htaccess` (emitted as `out/.htaccess`) places directives in explicit order:

1. Directory and error defaults: `Options -Indexes`, `DirectoryIndex index.html`, `ErrorDocument 404 /404.html`.
2. AutoSSL-safe HTTP-to-HTTPS redirect (`mod_rewrite`):
   - Exempts `^/\.well-known/acme-challenge/` so cPanel AutoSSL / Let's Encrypt HTTP-01 renewals continue working without HTTPS redirect interference.
   - `[VERIFICATION REQUIRED]` Confirm `%{HTTPS} !=on` vs reverse-proxy headers (`X-Forwarded-Proto`) on the actual host and confirm untrusted `Host` values cannot spoof `HTTP_HOST`.
3. Security headers (`<IfModule mod_headers.c>`):
   - Sets `Content-Security-Policy`, `Permissions-Policy`, `Referrer-Policy`, `X-Content-Type-Options`, and `X-Frame-Options`, plus `Cache-Control "no-cache"` on `.html`/`.txt` files.
   - Next.js static output embeds inline hydration scripts and styles (`'unsafe-inline'` in `script-src` and `style-src`; `connect-src 'self'`).
   - `[VERIFICATION REQUIRED]` Inspect live response headers to detect **header collisions** (e.g., if cPanel/LiteSpeed/proxy already injects `X-Frame-Options` or `Referrer-Policy`, adjust upstream or use `Header always unset` before `set`).
   - `[VERIFICATION REQUIRED]` Confirm `Cache-Control` and content-negotiated compression (`br`/`gzip`) for `_next/static/*` vs `.html`/`.txt`, and verify MIME types (`.webp`, `.woff2`, `.txt`, `.json`, `.xml`).
4. Explicit legacy 301 redirects (`mod_alias`, `RedirectMatch 301`):
   - 37 literal, case-sensitive rules derived from `docs/migration-manifest.json`, with no catch-all rule so retired paths cleanly return `404`.

## Owner-operated preflight, staging, cutover, and rollback procedure

### 1. Read-only preflight and live drift reconciliation

1. Inspect live `public_html` read-only via SSH/SFTP or cPanel File Manager; compare against the baseline legacy inventory (`266` files in `docs/handover.md`) to check for post-audit live edits, cron outputs, custom `.well-known/` files, or legacy PHP scripts.
2. Verify current `cit.acm.org` TLS certificate, AutoSSL status, PHP handler/cPanel overrides, and separate DNS status of `cit.acm.org` vs `www.cit.acm.org`.

### 2. Fresh backup, checksums, and restoration rehearsal

1. Take a complete cPanel backup / tarball of the current live `public_html/` (including hidden `.htaccess`, `.well-known/`, and any non-archived files).
2. Store the backup **outside `public_html/`** (and download an offline copy), compute SHA-256 (`sha256sum`), and perform a **restoration rehearsal** into an isolated temporary folder (`tar -tzf` / sample extract + permissions + hidden file `.htaccess` check) to prove the backup is intact and restorable before modifying anything.

### 3. Authenticated staging verification matrix (`[VERIFICATION REQUIRED]`)

Extract `release/acm-cit-website.zip` into an isolated staging location (never public `cit.acm.org` root) and verify every row:

| Area                   | Staging check                                                                                                                             | Required evidence                                                                             |
| :--------------------- | :---------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------- |
| Modules and overrides  | Confirm `mod_rewrite`, `mod_alias`, `mod_headers`, `Options`, `DirectoryIndex`, and `ErrorDocument` are active                            | Curl headers & HTTP status transcript                                                         |
| AutoSSL exemption      | Request `http://<staging-host>/.well-known/acme-challenge/probe` and confirm it is NOT 301-redirected to HTTPS                            | Curl `-I` output (`404` directly without `301 Location: https://...`)                         |
| HTTPS, Host & `www`    | Confirm single HTTP->HTTPS 301 to canonical host without loops; document `www` DNS status separately                                      | HTTP status, `Location` header, DNS lookup record                                             |
| Redirect mapping       | Probe all 37 `RedirectMatch 301` legacy `.html` paths, mixed-case negative probes, and retired paths (`coding_none.html`, `check2.html`)  | Expected single-hop `301` -> canonical route or `404` on retired/unknown paths                |
| Legacy asset casing    | Probe the five `case-mismatch` URLs recorded in `docs/migration-manifest.json`                                                            | Documented HTTP behavior on case-sensitive Linux/LiteSpeed                                    |
| Trailing slash & RSC   | Navigate `/`, `/events/`, `/chronicle/`, `/gallery/`, `/people/`, `/about/`, `/contact/` and open album/event links                       | `200` on HTML and `__next.*.__PAGE__.txt` payloads, verified `Content-Encoding` (`br`/`gzip`) |
| Custom 404 & Indexes   | Request `/nonexistent-test-path/` and `/images/` directory root                                                                           | `404` rendering `out/404.html`; directory index blocked (`403`/`404`)                         |
| Header collision & CSP | Inspect response headers on HTML, `.txt`, `_next/static/*.js`, `.css`; browse all routes with browser devtools console open               | Each security header appears once; zero CSP violations or console errors                      |
| Exclusions & dotfile   | Inspect staged root: `.htaccess` present; confirm `.env*`, `.git`, `src/`, `release-manifest.json`, `SHA256SUMS` absent                   | Directory listing + SHA-256 verification against detached `release-manifest.json`             |
| WebGL, physical & a11y | Check Standard/3D on desktop and **physical mobile/tablet hardware** (plus Safari/WebKit), keyboard flow, gallery viewer, and `141` WebPs | Physical-device interaction sign-off, zero broken images, manual a11y notes                   |

### 4. Controlled cutover (non-atomic) & failure handling

Note: sequential directory renames (`mv` / File Manager rename) in cPanel/POSIX are **not atomic** — there is a brief sub-second window between moving the outgoing directory out of `public_html` and placing the new directory at `public_html`. Perform cutover strictly during an announced low-traffic window:

1. Extract and verify `release/acm-cit-website.zip` in a sibling directory beside `public_html` (e.g., `public_html_candidate/`), verify `.htaccess` is present and matches detached `SHA256SUMS`, and keep `SHA256SUMS`/`release-manifest.json` outside `public_html_candidate/`.
2. Copy/preserve `.well-known/` into `public_html_candidate/` if AutoSSL relies on files inside `public_html/.well-known/`. Confirm zero forbidden/non-deployable files exist inside `public_html_candidate/`.
3. **Directory swap + explicit failure handling:**
   - Move `public_html` -> `public_html_backup_<timestamp>` (if this step fails, abort immediately without touching `public_html`).
   - Move `public_html_candidate` -> `public_html` (if this second move fails, immediately rename `public_html_backup_<timestamp>` back to `public_html`, verify restoration, and stop).
4. **Immediate post-cutover verification:** Run scripted/CLI `curl -sI` + browser spot checks on `https://cit.acm.org/`, `/events/`, `/chronicle/`, `/gallery/`, `/people/`, `/about/`, `/contact/`, `/robots.txt`, `/sitemap.xml`, legacy `.html` 301s, `/nonexistent` (`404`), headers, CSP, and TLS within 60 seconds. Verify no `.env*`, `SHA256SUMS`, `release-manifest.json`, or `src/` is publicly reachable.
5. **Tag `v1.0.0` only after staging/cutover sign-off:** Once verified, push annotated tag `git tag -a v1.0.0 <main-sha>` as recorded release history.

### 5. Immediate rollback

If ANY post-cutover health, TLS, redirect, AutoSSL, CSP, or asset check fails (or on incomplete swap):

1. Rename/move the failing `public_html` out to `public_html_failed_<timestamp>` and rename `public_html_backup_<timestamp>` back to `public_html` (or extract the rehearsed backup archive cleanly).
2. Re-verify `https://cit.acm.org/` returns HTTP `200` with valid TLS, `.well-known/` intact, and expected legacy content.
3. Preserve `public_html_failed_<timestamp>` and response transcripts outside the webroot for offline diagnosis on staging. Never patch generated HTML/JS in place on production.
