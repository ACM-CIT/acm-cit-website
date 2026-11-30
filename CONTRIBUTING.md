# Contributing

Read `AGENTS.md` and `ARCHITECTURE.md` first. They define what each module owns and what it may import.

## Workflow

1. Create a branch from `main`: `feat/...`, `fix/...`, `docs/...`, `chore/...` or `content/...`.
2. Make a focused change inside one module where possible.
3. Run the quality gates:
   ```bash
   npm run typecheck
   npm run lint
   npm run format:check
   npm test
   npm run build
   ```
4. Use Conventional Commit messages, for example `feat(events): add year archive route`.
5. Open a pull request. The repository allows **squash merges only**, and merged branches are deleted automatically.

## Naming conventions

| Element                 | Convention                        | Example                  |
| :---------------------- | :-------------------------------- | :----------------------- |
| Directories             | lowercase kebab-case              | `events/`, `year/`       |
| Route segments          | lowercase, `[param]` for dynamic  | `[slug]/`, `[year]/`     |
| React component files   | PascalCase `.tsx`                 | `EventCard.tsx`          |
| Other TypeScript files  | kebab-case `.ts`                  | `get-events.ts`          |
| Functions and variables | camelCase                         | `getEventBySlug()`       |
| Booleans                | `is`/`has`/`can`/`should` prefix  | `hasEvents`              |
| Types and interfaces    | PascalCase                        | `NavItem`                |
| Constants               | UPPER_SNAKE_CASE                  | `SITE_TITLE`             |
| Hooks                   | `use` + camelCase                 | `useContactForm()`       |
| Content files and slugs | kebab-case, globally unique slugs | `prayatna-2025.md`       |
| Images                  | kebab-case, descriptive           | `prayatna-2025-hero.jpg` |
| Tests                   | `*.test.ts` / `*.test.tsx`        | `get-events.test.ts`     |

Not allowed: abbreviations such as `evt`, `cfg`, `utils`, `helpers`; spaces in filenames; legacy filenames; names differing only by case; dumping-ground folders (`utils/`, `helpers/`, `common/`, `misc/`, `shared/`, `services/`); barrel files (`index.ts`).

## Content changes

Content is data under `src/content/`. Adding or editing an event should only require a Markdown file change, once the events feature exists.

Before committing migrated content:

- Remove personal phone numbers, personal email addresses and other unnecessary student personal data. Institutional `@cit.edu.in` contacts may stay where appropriate.
- Record the legacy source and migration classification (MIGRATE, CONSOLIDATE, REBUILD, RETIRE, INVESTIGATE).
- Do not copy raw legacy HTML.

## Dependencies

Every new dependency needs a written justification in the pull request. Do not add legacy libraries (Bootstrap, jQuery, Owl Carousel, Animate.css, Ionicons, legacy Font Awesome). Commit `package-lock.json` changes produced by npm; never edit it by hand.
