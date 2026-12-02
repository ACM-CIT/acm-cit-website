# Deployment

**Production deployment is not authorized.** This document defines a candidate package and the evidence required before an owner can authorize a release. Local tests validate configuration intent, not Apache/LiteSpeed execution.

## Target

- Host: existing cPanel account serving `cit.acm.org` through LiteSpeed with Apache-compatible `.htaccess` behavior.
- Production runtime: static files only. No Node.js process, database or environment variables.
- Build toolchain uses Node.js 24.22.3 and npm 12.2.3 with exact dependencies from `package-lock.json`.

## Build and package

Verify `node --version` and `npm --version` before running the commands below. CI verifies both pins before installing project dependencies.

```bash
npm ci
npm run build
npm run validate:export
npm run package:release
npm run verify:release
```

| Item              | Value                                                 |
| :---------------- | :---------------------------------------------------- |
| Approved branch   | `[DECISION REQUIRED]` (`main` is the intended source) |
| Export directory  | `out/` (generated, never committed)                   |
| Candidate archive | `release/acm-cit-website.zip`                         |
| External checksum | `release/acm-cit-website.zip.sha256`                  |
| Runtime variables | None                                                  |

The package script accepts only deployable web-file types from `out/`, rejects symlinks and source/development/diagnostic/secret paths, uses sorted paths and fixed ZIP metadata, then reopens the archive. It verifies exact paths, byte lengths and SHA-256 hashes against `release-manifest.json` and `SHA256SUMS`. Repeating the command over unchanged `out/` must produce the same external ZIP checksum.

The ZIP deliberately includes the hidden `.htaccess`. Some upload and extraction tools omit dotfiles. Before staging, list the archive and confirm `.htaccess`, `release-manifest.json`, `SHA256SUMS`, `404.html` and `index.html` are present. Upload only the archive's static site payload. The two package metadata files may remain on the host, but they must not replace or alter site files.

## Deployment mechanism

`[DECISION REQUIRED]` Choose either a reviewed manual cPanel upload or an owner-approved SFTP/rsync process with a limited deploy credential. No deploy job or secret exists in CI. Package generation does not authorize upload.

## `.htaccess` candidate

`public/.htaccess`, copied to `out/.htaccess`, contains:

- 37 literal, case-sensitive legacy redirects with canonical trailing-slash destinations;
- no catch-all redirect;
- `Options -Indexes`, `DirectoryIndex index.html` and `ErrorDocument 404 /404.html`;
- HTTP-to-HTTPS intent through `mod_rewrite`;
- CSP, Permissions-Policy, Referrer-Policy, X-Content-Type-Options and X-Frame-Options candidates through `mod_headers`;
- no-cache behavior for HTML/RSC `.txt` responses and long immutable caching for fingerprinted Next CSS, JavaScript and fonts;
- fallback expiry intent through `mod_expires`.

The static Next export contains inline scripts, inline styles and local React Server Component navigation payloads. The candidate CSP therefore includes `'unsafe-inline'` for scripts and styles. This is an explicit compatibility trade-off, not proof that the policy works on the host.

## Staging verification matrix

Every row remains **[VERIFICATION REQUIRED]** until observed on a LiteSpeed staging location.

| Area                  | Staging check                                                                                                                   | Required evidence                                                                  |
| :-------------------- | :------------------------------------------------------------------------------------------------------------------------------ | :--------------------------------------------------------------------------------- |
| Modules and overrides | Confirm `mod_rewrite`, `mod_alias`, `mod_headers`, `mod_expires`, `Options`, `DirectoryIndex` and `ErrorDocument` are permitted | Request/response transcript and host configuration note                            |
| HTTPS and proxy       | Request an HTTP URL through the real proxy path; confirm one redirect to the same trusted host/path with no loop                | HTTP status and `Location` header                                                  |
| Redirect mapping      | Probe all 37 exact legacy paths, mixed-case negative probes, chains and retired paths                                           | Expected 301 destinations or 404 responses                                         |
| Legacy asset casing   | Probe the five retired URLs marked `case-mismatch` in the migration manifest                                                    | Exact URL response and status recorded for each path                               |
| Trailing slash        | Request canonical and noncanonical route forms                                                                                  | No loops; exported `index.html` resolves                                           |
| Custom 404            | Request unknown and retired paths                                                                                               | HTTP 404 with the exported custom page                                             |
| Directory listing     | Request directories without an index                                                                                            | Listing remains disabled                                                           |
| Security headers      | Inspect HTML, JavaScript, CSS, `.txt`, 404 and redirect responses                                                               | Candidate headers present once with intended values                                |
| CSP compatibility     | Navigate every representative route and use client navigation                                                                   | No blocked required script/style/RSC resource or console error                     |
| Cache behavior        | Inspect HTML/RSC and fingerprinted `_next` assets                                                                               | Revalidation for HTML/`.txt`; immutable year caching only for fingerprinted assets |
| Hidden file           | Inspect staged document root                                                                                                    | `.htaccess` exists after extraction/upload                                         |
| Browser suite         | Run representative mobile/tablet/desktop checks against staging                                                                 | No accessibility, link, asset, console or layout regression                        |

## Release blockers and owner decisions

- **[RISK]/[DECISION REQUIRED]** Every current route exceeds the unchanged `<100000`-byte JavaScript budget: 138,284 bytes gzip and 118,218 bytes Brotli. Decision 001 remains unapproved.
- **[DECISION REQUIRED]** Deployment mechanism and credential ownership.
- **[DECISION REQUIRED]** Contact submission provider and current officer term.
- **[DECISION REQUIRED]** Asset publication approvals and legacy landline ownership.
- **[VERIFICATION REQUIRED]** Every staging matrix row above.

## Backup, release and rollback

Before any authorized first deployment:

1. An owner takes and validates a complete cPanel backup of the current live `public_html`.
2. Record the source commit SHA, ZIP SHA-256 and staging evidence.
3. Keep the previous verified ZIP and checksum outside the document root.
4. Upload to a staging target first. Production cutover requires separate owner authorization.
5. If checks fail, stop and restore the previous verified package or cPanel backup. Do not patch generated production files in place.

The backup owner, retention location, deployment operator and rollback approver remain `[DECISION REQUIRED]`.
