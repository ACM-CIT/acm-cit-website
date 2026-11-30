# Deployment

**Production deployment is not authorized yet.** This document records the intended mechanism and what must be verified first.

## Target

- Host: existing A2 Hosting cPanel account serving `cit.acm.org` (LiteSpeed, Apache-compatible `.htaccess`).
- Production runtime: none. The host serves static files only.

## Build

| Item             | Value                     |
| :--------------- | :------------------------ |
| Branch           | `main`                    |
| Install          | `npm ci`                  |
| Build            | `npm run build`           |
| Output directory | `out/`                    |
| Node.js          | 24.x (build machine only) |
| Environment      | No variables required yet |

The contents of `out/` are uploaded as-is. Nothing else in the repository is deployed.

## Deployment mechanism

`[DECISION REQUIRED]` Options documented in the target architecture: GitHub Actions over SFTP/rsync with a limited-privilege deploy key, or manual upload through cPanel. Neither is set up. Deployment credentials must live in GitHub Secrets, never in the repository.

## Redirects and headers

Legacy URLs are redirected by explicit `RedirectMatch 301` rules in `public/.htaccess` (a **candidate**, copied to `out/.htaccess` at build time). The mapping and retired URLs are in `docs/legacy-url-map.md`, and `npm run validate:export` checks that every destination exists. Static export cannot issue redirects itself.

`[VERIFICATION REQUIRED]` on a staging location before production:

- `AllowOverride` permits `RewriteEngine`, `Header`, `ErrorDocument` and `Options`.
- HTTP to HTTPS redirect.
- `Options -Indexes` (directory listing is currently enabled on some legacy directories).
- Security headers (CSP, Referrer-Policy, Permissions-Policy).
- Trailing-slash behavior with `trailingSlash: true`.

## Backup and rollback

`[DECISION REQUIRED]` Before the first production deployment:

1. Take a full backup of the current live `public_html` through cPanel.
2. Keep the previous `out/` build (or the previous Git tag) so a rollback is a re-upload of a known-good build.
3. Record each deployment with the commit SHA that produced it.
