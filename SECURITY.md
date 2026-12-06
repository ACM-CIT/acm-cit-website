# Security

## Reporting a vulnerability

Do not open a public issue for security problems. Contact the chapter's faculty sponsor or current repository administrators through the ACM-CIT GitHub organization and include reproduction steps. `[DECISION REQUIRED]` A dedicated institutional security contact has not been designated.

## Secrets and privacy

- Never commit passwords, API keys, cPanel/database credentials, deploy keys, session tokens, private keys or environment files containing secrets.
- `.env` and `.env.*` are ignored. Only a secret-free `.env.example` may be tracked.
- Do not publish personal student phone numbers, personal email addresses, private group links, roll numbers or unnecessary student data.
- Use institutional or role-based contacts where details are needed.
- `npm run check:security` scans staged and working-tree text, including non-ignored untracked files for common credential formats, personal contact patterns and forbidden artifact paths. Only `@cit.edu.in` email addresses are allowed in publishable source and migration data. Pattern checks supplement human review and cannot establish that the repository is free of secrets or personal information.
- If a secret is committed, treat it as compromised. Rotate it first, then coordinate history cleanup with repository administrators.

## Application security

- Production consists only of static files. It has no server runtime, database, sessions or runtime API routes.
- `dangerouslySetInnerHTML` is prohibited unless a reviewed requirement exists. Markdown renders through `react-markdown` with raw HTML skipped and unsafe URL schemes rejected.
- Content loaders enforce size limits, exact schemas, bounded YAML aliases, path boundaries and regular non-symlink files.
- Third-party scripts, services and contact providers require explicit review.
- Dependencies are exact in `package-lock.json`. Release gates run `npm ls --all` and `npm audit --audit-level=high` after `npm ci`.
- GitHub Actions has read-only repository permission, SHA-pinned third-party actions, no deployment job and no secrets.

## Development dependency triage

[Dependabot alert #1](https://github.com/ACM-CIT/acm-cit-website/security/dependabot/1) covers minimatch 11.0.9 ([GHSA-3924-r96c-gp9w](https://github.com/advisories/GHSA-3924-r96c-gp9w), CVE-2026-141514, Low). The affected version resolves through the development-only ESLint toolchain, and the review found no evidence of it in the shipped client bundles. Keep the alert open and prefer a separate, compatible Dependabot security PR to 11.0.10 or a later fixed 11.x version. Verify the lockfile resolution and CI before merging. The finding does not require replacement of the deployed static artifact.

## Release package boundary

`npm run package:release` reads `out/` only. It rejects symbolic links, hidden files other than `.htaccess`, source/development/raw-legacy/diagnostic directories, key/environment/log/source/archive file types and unexpected extensions. It creates a deterministic ZIP with internal path/size/SHA-256 evidence and an external checksum, then reopens and verifies it. `release/`, `out/` and browser diagnostics remain ignored and must never be committed.

Review the ZIP entry list before staging. The hidden `.htaccess` is mandatory; tools that omit dotfiles would silently remove redirect and security intent.

## Deployment-header limitations

The v1.0.0 package includes `public/.htaccess` as deployed hosting policy. [Release readiness](RELEASE-READINESS.md) records the sampled live checks. Verify module and override support, HTTPS, redirects, headers, cache and AutoSSL behavior after relevant host changes. The CSP allows inline scripts and styles required by the static export.

No security product, runtime service, deploy credential or contact provider has been introduced.

## Public repository and media review

The static export validator compares every published derivative to the approved registry, including optional clip and caption files. Keep approval evidence outside the repository and use only non-sensitive approval references. The software license is separate from institutional and asset permissions.

Public-disclosure review verified the complete Git history and immutable `v1.0.0` release artifacts, and GitHub secret scanning, push protection, and Dependabot alerts and security updates are active. Keep review exports, operational records and original media outside the repository. The image registry requires approval references and matching checksums. The packager rejects review-media paths.
