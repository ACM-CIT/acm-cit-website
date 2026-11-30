# Security

## Reporting a vulnerability

Do not open a public issue for security problems. Contact the chapter's faculty sponsor or current repository administrators through the ACM-CIT GitHub organization, and include steps to reproduce. `[DECISION REQUIRED]` A dedicated institutional security contact address has not been designated yet.

## Secrets

- Never commit passwords, API keys, cPanel or database credentials, deploy keys, session tokens or private keys.
- `.env` and `.env.*` files are ignored by Git. Only a `.env.example` without real values may be committed.
- Deployment credentials belong in GitHub Secrets.
- If a secret is committed, treat it as compromised: rotate it first, then remove it from history with the repository administrators.

## Privacy

- Do not publish personal student phone numbers, personal email addresses or private messaging group links.
- Use institutional or role-based contacts (`@cit.edu.in`) where contact details are needed.
- Review all migrated content for personal data before committing it.

## Application security

- The production site is static files only: no server runtime, no database, no sessions.
- `dangerouslySetInnerHTML` is prohibited (`react/no-danger` lint error) unless a reviewed requirement exists.
- Markdown must be rendered through a sanitizing pipeline.
- Third-party scripts and services need explicit review.
- Dependencies are pinned in `package-lock.json` and installed with `npm ci`. Run `npm audit` before releases.
