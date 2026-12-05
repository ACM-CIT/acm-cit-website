# ACM CIT Website — Agent and Contributor Governance

This file is the engineering contract for this repository. Every AI coding agent and every student contributor must read it before changing anything. It is adapted from the workspace-level governance document used during legacy reconnaissance, updated for the state of this repository.

---

## 1. Project purpose

This is a **migration and modernization project**, not only a visual redesign. The goal is to preserve legitimate historical and public content from the legacy ACM CIT Student Chapter website (2019–2026) while replacing the legacy implementation (static HTML plus PHP 7.4 artifacts) with a modern, maintainable, statically exported site.

## 2. Current state

| Area                                | State                                                                                                                                                                           |
| :---------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Architecture                        | FROZEN (see `ARCHITECTURE.md`)                                                                                                                                                  |
| Implemented routes                  | Home, events, event detail, academic-year archive, chronicle exhibition, gallery & album routes, people, about, contact, custom 404, and static `archive-preview.json`          |
| Feature modules                     | `home`, `events`, `people`, `about`, and `contact`                                                                                                                              |
| Historical coverage                 | 25 reconciled event records, seven academic-year archives and a migration manifest for events, entry points and asset URLs                                                      |
| Initial release budgets (`v1.0.0`)  | Approved `< 40,000 B` raw HTML and `< 150,000 B` gzip / `< 130,000 B` Brotli initial JS enforced in CI; `< 100,000 B` retained as optimization objective                        |
| Media & brand assets                | Authentic CIT crest and ACM emblem plus 141 approved WebP derivatives in `public/images/approved/`; unverified portraits, raw PDFs, and undated Half-Yearly invitation withheld |
| CI and browser validation           | Ubuntu CI runs quality checks and Chromium tests of the strict static export and browser navigation (desktop WebGL lifecycle tests skip mobile/tablet)                          |
| Release packaging                   | Deterministic ZIP packaging over an unchanged Linux `out/` tree (`package:release` / `verify:release`)                                                                          |
| PII scrubbing                       | Active migration gate (section 11)                                                                                                                                              |
| Contact workflow                    | Truthful `mailto:` draft composer active for `v1.0.0`; static-safe remote form relay remains `[DECISION REQUIRED]` if desired later                                             |
| `.htaccess` / host rewrite behavior | Requires authenticated cPanel staging verification (includes `.well-known/acme-challenge/` AutoSSL exemption)                                                                   |
| Release tag & cutover               | `git tag v1.0.0`, GitHub Release publication, and production cutover held until authenticated staging verification passes (see `DEPLOYMENT.md`)                                 |

## 3. Legacy protection rule

The legacy baseline lives **outside** this repository, in the parent workspace (`public_html/`). It is a read-only evidence source.

Never edit, rename, delete, overwrite, reformat, install packages into, deploy from, or change production configuration through the legacy tree. Never copy legacy source files, raw forensic reports or production infrastructure details into this repository. Extracted content must be classified, PII-scrubbed and converted into structured Markdown or JSON first.

## 4. Evidence discipline

Every important engineering conclusion must be labelled:

- `[FACT]` directly observed.
- `[INFERENCE]` deduced but not observed.
- `[UNKNOWN]` cannot be verified currently.
- `[RISK]` potential issue requiring attention.
- `[DECISION REQUIRED]` needs explicit project approval.
- `[VERIFICATION REQUIRED]` needs staging or production testing.

Never present an inference as a fact. Never invent missing legacy behavior.

## 5. Frozen target architecture

- Next.js App Router, React, TypeScript (strict).
- Static export (`output: "export"`), served by Apache/LiteSpeed-compatible cPanel hosting.
- No production Node.js runtime, no production database.
- Tailwind CSS for styling.
- Plain Markdown with YAML frontmatter (not MDX) for historical content, plus JSON where records are uniform.
- Build-time image processing only. `images.unoptimized: true`; no runtime image optimization API.
- Git and GitHub (`ACM-CIT/acm-cit-website`) are the authoritative source.
- No SSR, ISR, Server Actions, runtime API routes, microservices, Redis, Kafka, GraphQL, Docker-based production infrastructure or AI/ML infrastructure.

Architecture changes require a written decision record (section 25), not ad-hoc implementation.

## 6. Modularity principles

High cohesion, low coupling, explicit ownership, narrow public contracts, minimal dependencies, independent changeability, and no unnecessary abstraction.

For every module you must be able to answer: what it owns, what it does not own, its public contract, what it may import, what it must never import, whether it can change independently, and whether the abstraction is necessary.

## 7. Directory and ownership contract

All application code lives under `src/`. Directories are created **only** when they receive a real file. The eventual structure is:

```text
src/
  app/                 routing, layouts, page composition. Zero domain logic.
  features/
    home/              landing composition, Monument hero stage
    events/            event domain, archive/chronicle/gallery components, Topology & Sanctum stages
    people/            people domain, people content access, people components
    about/             about content access and presentation
    contact/           contact UI, validation, submission adapter
  components/
    ui/                domain-agnostic presentation primitives
    shell/             global navigation, footer, layout-level UI
  content/             pure data (Markdown/JSON). No code.
    events/{year}/{slug}.md
    about/{section}.md
  lib/                 genuinely shared, domain-agnostic utilities (keep to ~5-8 focused files)
  types/               only types that genuinely cross module boundaries
public/
  images/
```

## 8. Dependency rules

Enforced by `no-restricted-imports` rules in `eslint.config.mjs`.

**Allowed:**

- `app` → `features/*`, `components/shell`, `components/ui`, `lib`, `types`
- `features/home` → `components/ui`, `lib`, `types`
- `features/events` → `content/events`, `components/ui`, `lib`, `types`
- `features/people` → `content/people`, `components/ui`, `lib`, `types`
- `features/about` → `content/about`, `components/ui`, `lib`, `types`
- `features/contact` → `components/ui`, `lib`, `types`
- `components/ui` → `lib`
- `components/shell` → `components/ui`, `lib`, `types`
- `lib` → `types`
- `types` → nothing
- `content` → nothing

**Forbidden:** feature → another feature, feature → app, feature → unrelated content, `app` → `content` directly, content → code, lib → feature or content, UI → feature, shell → feature, types → anything, circular dependencies, and any generic global content accessor (for example `src/content.ts`).

**No barrel files (`index.ts`).** Import directly from the file that owns the symbol.

## 9. Domain boundaries

Legacy pages are not domain boundaries, not content entities and not React components. Legacy page counts are not event counts. Model historical events by their actual semantics. Speaker details stay local to the event record's frontmatter; do not create `speakerId`/`personId` relationships unless explicitly required.

## 10. Content and migration rules

Content is data. Do not put large historical content inside React components. Do not silently discard historical content. Do not migrate content without classification: **MIGRATE, CONSOLIDATE, REBUILD, RETIRE, INVESTIGATE**. Historical event coverage must be verified with a coverage matrix. The final number of event entities is `[UNKNOWN]` until extraction is complete.

## 11. Privacy / PII gate

PII scrubbing is a strict migration gate. Before migrated content is committed, inspect it for personal phone numbers, personal email addresses (for example Gmail), unnecessary student personal information and other sensitive data. Do not publish personal student contact details. Institutional contact information (`@cit.edu.in`) may be kept where appropriate. Do not reproduce raw PII in documentation.

## 12. Image rules

Images are assets, not a domain. Do not create `features/media/` or `lib/media/`. Use `components/ui/OptimizedImage` (when first needed), `public/images/` and build-time processing. Do not download or republish external faculty imagery (`adm.cit.edu.in`) without authorization or an approved replacement decision.

## 13. Security rules

Never commit passwords, API keys, database or cPanel credentials, session tokens, private keys or `.env` files with secrets. Do not use `dangerouslySetInnerHTML` (ESLint `react/no-danger` is an error) unless a reviewed requirement exists. Markdown must be rendered through a sanitizing pipeline. See `SECURITY.md`.

## 14. Contact boundary

The legacy `contactform.php` is broken in production. Do not recreate a PHP mailer because it existed historically. For `v1.0.0`, `/contact/` uses a verified local `mailto:` draft composer isolated behind the narrow adapter in `features/contact/`; adding a static-compatible remote relay later remains `[DECISION REQUIRED]` so the provider can be swapped without touching domain logic or adding a database.

## 15. URL and routing rules

Public routes: `/`, `/events/`, `/events/[slug]/`, `/events/year/[year]/`, `/chronicle/`, `/gallery/`, `/gallery/[...section]/`, `/people/`, `/about/`, `/contact/`. Archive filtering is path-based; no query parameters. `trailingSlash: true` emits `route/index.html`. Legacy URLs must be redirected from an explicit migration manifest at the web-server level (`.htaccess`); do not invent redirects.

## 16. Static export rules

The app must stay compatible with `output: "export"`. Use build-time generation (`generateStaticParams`) only. Never add server actions, route handlers that run at request time, server-only runtime dependencies, or anything that needs a Node.js server in production.

## 17. Performance budgets

LCP < 2.0 s (p75), CLS < 0.05, INP < 100 ms, FCP < 1.2 s, initial HTML < 40,000 B, enforced `v1.0.0` initial route JS < 150,000 B gzip / < 130,000 B Brotli (with < 100,000 B retained as a long-term optimization objective in `docs/decisions/001-route-javascript-budget.md`), above-the-fold images < 150 KB, Lighthouse >= 95.

## 18. Legacy dependency rule

Do not carry forward Bootstrap, jQuery, Owl Carousel, Animate.css, Ionicons, legacy Font Awesome or duplicated legacy CSS/JS. Every dependency needs a current, requirement-based justification. Do not port legacy markup line-for-line.

## 19. Code quality rules

TypeScript strict mode, clear names, small cohesive modules, narrow interfaces. No giant components, god utilities, dumping-ground helpers (`utils/`, `helpers/`, `common/`, `misc/`, `shared/`, `services/`), unnecessary wrappers, premature abstraction, duplicated business rules, hidden global state, dead code or commented-out legacy code. Naming conventions are in `CONTRIBUTING.md`.

## 20. Testing rules

A successful build is not proof of migration correctness. Before a feature is complete it needs, as applicable: typecheck, lint, unit tests where logic warrants them, static export validation, link and content validation, accessibility checks, redirect tests, security/header checks and image/path checks. Do not write placeholder tests to report success.

## 21. Migration validation

The new site must eventually be compared against the legacy baseline for navigation, event coverage, people coverage, about content, contact behavior, assets, metadata, accessibility and redirects. Migration is not complete because the UI looks right.

## 22. Git rules

GitHub is authoritative; production is never a development environment. Do not commit build output (`.next/`, `out/`), `node_modules/`, coverage, local evidence or secrets. Use meaningful Conventional Commit messages. The repository allows squash merges only. No force-pushes or destructive Git operations without explicit approval.

## 23. Deployment rules

Target: cPanel static hosting. See `DEPLOYMENT.md`. Do not assume `.htaccess` behavior until staging verification is complete. No production deployment without explicit authorization.

## 24. Student handover rule

A future student must be able to add an event by adding content only, update people or about content by editing content only, change navigation without touching domain logic, replace images without understanding the whole app, and identify the owner of every module. If a routine content change needs knowledge of unrelated internals, treat it as an architecture smell.

## 25. Change control

A proposed architecture change must document: requirement, known facts, constraints, options, trade-offs, decision, verification required and consequences. Do not silently move boundaries during implementation.

## 26. Agent behavior

Before changing code, an agent must:

1. Identify the module being changed and its owner.
2. Check its dependency contract and whether the change crosses a boundary.
3. Avoid unnecessary abstractions and unrelated modules.
4. Report unresolved assumptions.
5. Preserve the architecture and migration evidence.
6. Never touch the legacy baseline or production.

If a request conflicts with this contract, stop and name the conflict.

## 27. Definition of done

Correct ownership, preserved boundaries, passing `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test` (where tests exist) and `npm run build`, accessibility checks, PII review, correct content sourcing, recorded migration mapping and updated documentation.

## 28. Architectural smell checklist

- [ ] Feature-to-feature coupling
- [ ] Circular imports
- [ ] Generic `lib` or `types` dumping grounds
- [ ] Giant React components
- [ ] Content embedded in JSX
- [ ] Duplicated business logic
- [ ] Unnecessary abstraction or premature normalization
- [ ] Runtime dependencies in a static architecture
- [ ] Hidden external service dependencies
- [ ] Unreviewed PII
- [ ] Legacy code copied without justification
