# Legacy URL map

`docs/migration-manifest.json` is the source of truth for legacy entry-point actions and canonical destinations. `tests/migration-manifest.test.ts` verifies that each manifest redirect has exactly one matching `RedirectMatch 301` rule in `public/.htaccess`.

## Coverage

[FACT] The manifest assigns one action to all 42 observed HTML/PHP entry files and the additional `contactform/` endpoint:

- 37 entry files redirect to canonical trailing-slash routes.
- `index.html` is served directly as the exported homepage.
- `coding_none.html`, `check2.html`, `img/event.html`, `a2-default-index.php` and `contactform/` are explicitly retired and return the static 404 response.

The retired `coding_none.html` duplicates `coding_event.html`; `check2.html` is an unlinked test page; `img/event.html` is misplaced and contains broken relative paths; `a2-default-index.php` is a hosting provisioning artifact; and `contactform/` points to the broken mailer boundary that is not being recreated.

## Redirect rules

- Each source uses one anchored, literal, case-sensitive rule. `Officers.html` therefore remains distinct by case.
- Every redirect destination ends in `/`, matching `trailingSlash: true` static output.
- There is no catch-all redirect. Retired and unknown legacy URLs use `/404.html`.
- `npm run validate:export` checks that every configured destination exists in the export.
- Image and PDF URLs are not redirected. Every observed local image/PDF URL has an explicit disposition in the manifest and is summarized in `docs/asset-inventory.md`.

[VERIFICATION REQUIRED] Staging must confirm Apache/LiteSpeed support for `RedirectMatch`, `ErrorDocument`, `Options -Indexes`, case-sensitive matching and trailing-slash behavior before production use. The rules remain a deployment candidate, not a production-readiness claim.
