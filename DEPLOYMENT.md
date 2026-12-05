# Deployment (`v1.0.0`)

**Production cutover requires explicit owner authorization and completed LiteSpeed staging verification.** This document defines the authoritative `v1.0.0` release build, deterministic packaging verification, cPanel staging matrix, production cutover procedure, and rollback steps. Local tests and CI validate exported files and configuration syntax, not Apache/LiteSpeed runtime execution.

## Target environment

- Host: cPanel account serving `https://cit.acm.org` through LiteSpeed/Apache with `.htaccess` support.
- Production runtime: static files only (`out/`). Zero Node.js runtime, database, server sessions, or environment secrets.
- Build toolchain: Node.js `24.22.3` and npm `12.2.3` with exact dependencies locked in `package-lock.json`.
- Target release source: clean `main` branch commit on GitHub (`ACM-CIT/acm-cit-website`, tagged `v1.0.0`).

## Build and package

Build authoritative releases on **Ubuntu Linux x64 on a case-sensitive Linux filesystem**, matching GitHub Actions. On Windows + WSL, clone or export cleanly into a Linux filesystem directory (e.g., `/var/tmp/...` or `~/...`), verify `node --version` and `npm --version`, and run:

[FACT] With Next.js `16.4.6`, Chromium requests `/about/__next.about.__PAGE__.txt`. A Linux build emits that exact filename, whereas a native Windows NTFS build emits a nested folder structure (`out/about/__next.about/__PAGE__.txt`) that returns 404 under strict static serving ([upstream Windows issue #85374](https://github.com/vercel/next.js/issues/85374)). Never package a Windows build for staging or production.

```bash
npm ci
npm run build
npm run validate:export
npx playwright install --with-deps chromium
npm run test:browser
npm run package:release
npm run verify:release
```

| Item              | Value                                             |
| :---------------- | :------------------------------------------------ |
| Release branch    | `main` (tagged `v1.0.0`)                          |
| Export directory  | `out/` (generated cleanly from `main`, untracked) |
| Release archive   | `release/acm-cit-website.zip`                     |
| External checksum | `release/acm-cit-website.zip.sha256`              |
| Runtime variables | None                                              |

`npm run validate:export` enforces `< 40,000 B` raw HTML and the approved `v1.0.0` initial route JavaScript ceilings (`< 150,000 B` gzip and `< 130,000 B` Brotli per [`docs/decisions/001-initial-release-amendment.md`](docs/decisions/001-initial-release-amendment.md)), while logging the long-term `< 100,000 B` optimization objective cleanly.

`npm run package:release` validates `out/`, rejects symlinks and non-deployable paths, packs sorted deterministic ZIP entries including hidden `.htaccess`, writes detached verification metadata (`release/release-manifest.json` and `release/SHA256SUMS`) alongside `release/acm-cit-website.zip.sha256` outside the archive, and reopens the ZIP to verify every entry hash. Re-running `npm run package:release` over unchanged `out/` must produce the exact same ZIP SHA-256.

The archive intentionally contains hidden dotfile `.htaccess`. Tools that skip dotfiles omit redirects and security headers. Never copy `release-manifest.json`, `SHA256SUMS`, or `.sha256` files into the webroot (`public_html/`).

## Deployment mechanism

`[DECISION REQUIRED]` Choose between a verified cPanel File Manager archive upload/extraction or an owner-approved SFTP/rsync workflow with a least-privilege deploy account. GitHub Actions has zero deploy credentials and never pushes to cPanel automatically.

## `.htaccess` directive order and candidate hardening

`public/.htaccess` (emitted as `out/.htaccess`) places directives in explicit order:

1. Directory and error defaults: `Options -Indexes`, `DirectoryIndex index.html`, `ErrorDocument 404 /404.html`.
2. AutoSSL-safe HTTP-to-HTTPS redirect (`mod_rewrite`):
   - Exempts `^/\.well-known/acme-challenge/` so cPanel AutoSSL / Let's Encrypt HTTP-01 renewals continue working without HTTPS redirect interference.
   - `[VERIFICATION REQUIRED]` Confirm `%{HTTPS} !=on` vs reverse-proxy headers (`X-Forwarded-Proto`) on the actual host and confirm untrusted `Host` values cannot spoof `HTTP_HOST`.
3. Security headers (`<IfModule mod_headers.c>`):
   - Sets `Content-Security-Policy`, `Permissions-Policy`, `Referrer-Policy`, `X-Content-Type-Options`, and `X-Frame-Options`, plus `Cache-Control "no-cache"` on `.html`/`.txt` files.
   - Next.js static output embeds inline hydration scripts and styles (`'unsafe-inline'` in `script-src` and `style-src`; `connect-src 'self'`).
   - `[VERIFICATION REQUIRED]` Inspect live response headers to detect **header collisions** (e.g., if cPanel/LiteSpeed/Cloudflare already injects `X-Frame-Options` or `Referrer-Policy`, producing duplicate headers — if duplicated, use `Header always unset ...` or adjust panel defaults).
   - `[VERIFICATION REQUIRED]` Confirm `Cache-Control` and content-negotiated compression (`gzip`/`br`) for `_next/static/*` vs `.html`/`.txt`, and verify MIME types for `.webp`, `.woff2`, `.txt`, `.json`, and `.xml`.
4. Explicit legacy 301 redirects (`mod_alias`, `RedirectMatch 301`):
   - 37 literal, case-sensitive rules derived from `docs/migration-manifest.json`, with no catch-all rule so retired paths cleanly return `404`.

## Staging verification matrix (`[VERIFICATION REQUIRED]`)

Complete and log every row on an isolated cPanel staging directory or subdomain before touching `cit.acm.org` production:

| Area                   | Staging check                                                                                                                            | Required evidence                                                                    |
| :--------------------- | :--------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------- |
| Modules and overrides  | Confirm `mod_rewrite`, `mod_alias`, `mod_headers`, `Options`, `DirectoryIndex`, and `ErrorDocument` are active                           | Curl headers & HTTP status transcript                                                |
| AutoSSL exemption      | Request `http://<host>/.well-known/acme-challenge/probe` and confirm it is NOT 301-redirected to HTTPS                                   | Curl `-I` output (`404` directly without `301 Location: https://...`)                |
| HTTPS and proxy        | Request HTTP URL (`http://<host>/`); confirm single 301 to trusted HTTPS origin with zero redirect loop                                  | HTTP status and `Location` header                                                    |
| Redirect mapping       | Probe all 37 `RedirectMatch 301` legacy `.html` paths, mixed-case negative probes, and retired paths (`coding_none.html`, `check2.html`) | Expected single-hop `301` -> canonical route or `404` on retired/unknown paths       |
| Legacy asset casing    | Probe the five `case-mismatch` URLs recorded in `docs/migration-manifest.json`                                                           | Documented HTTP behavior on case-sensitive Linux/LiteSpeed                           |
| Trailing slash & RSC   | Navigate `/`, `/events/`, `/chronicle/`, `/gallery/`, `/people/`, `/about/`, `/contact/` and open album/event links                      | `200` on HTML and `__next.*.__PAGE__.txt` payloads, `Content-Encoding: br` or `gzip` |
| Custom 404 & Indexes   | Request `/nonexistent-test-path/` and `/images/` directory root                                                                          | `404` rendering `out/404.html`; directory index blocked (`403`/`404`)                |
| Header collision & CSP | Inspect response headers on HTML, `.txt`, `_next/static/*.js`, `.css`; browse all routes with browser devtools console open              | Each security header appears once; zero CSP violations or console errors             |
| Hidden file            | Verify `.htaccess` in staged document root after ZIP extraction                                                                          | Exact SHA-256 match against `release/release-manifest.json`                          |
| Browser sanity check   | Verify `/` Standard/3D Monument, `/events/` Topology, `/chronicle/` Sanctum, `/gallery/` lightbox, `/contact/` `mailto:` composer        | Visual layout, keyboard navigation, zero broken images (`143` approved WebPs)        |

## Production cutover procedure

Perform cutover only after explicit owner approval and 100% green staging verification:

1. **Pre-cutover backup (Mandatory):** Back up the entire live cPanel `public_html/` directory (including hidden `.htaccess`, `.well-known/`, and legacy files) and download + checksum verify the backup archive outside the webroot before making any change. Record live `cit.acm.org` DNS/SSL certificate status.
2. **Stage into a sibling directory:** Extract `release/acm-cit-website.zip` into a clean temporary directory beside `public_html` (e.g., `public_html_v1_0_0/`), verify `.htaccess` is present, and run `sha256sum -c` against detached `SHA256SUMS` outside the webroot without copying `SHA256SUMS` or `release-manifest.json` into the served tree.
3. **Preserve `.well-known/`:** Confirm `.well-known/` (if used by cPanel AutoSSL/DCV on `public_html`) is carried/preserved across cutover so SSL renewal never breaks.
4. **Atomic cutover:** Swap/move old `public_html` to `public_html_legacy_backup_<date>` (retained outside served document root for instant rollback) and rename `public_html_v1_0_0/` to `public_html/` (or clean atomic sync preserving `.well-known/`). Never edit generated HTML/JS files in place.
5. **Post-cutover live smoke checks:** Immediately run non-destructive `curl -I` checks against `https://cit.acm.org/`, `/events/`, `/chronicle/`, `/gallery/`, `/people/`, `/about/`, `/contact/`, `/robots.txt`, `/sitemap.xml`, key 301 legacy redirects (`/contact.html`, `/events_2024.html`, `/hackblitz.html`), `/nonexistent` (404), and verify TLS, CSP headers, zero duplicate security headers, and compression.

## Rollback procedure

If any post-cutover health, redirect, SSL, or CSP check fails:

1. Restore `public_html` immediately from the verified `public_html_legacy_backup_<date>` snapshot (including legacy `.htaccess` and `.well-known/`).
2. Re-verify `https://cit.acm.org/` serves HTTP 200 with valid TLS and expected headers.
3. Keep the failing release archive and incident logs for offline root-cause diagnosis on staging before attempting another cutover.
