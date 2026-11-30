# Contributing

Read `AGENTS.md` and `ARCHITECTURE.md` first. They define what each module owns and what it may import.

## Development workflow

`main` is the only long-lived branch. There is no `develop` branch.

1. **Work on a feature branch.** Branch from the latest `main` as `feature/<topic>`, for example `feature/events-archive`. CI runs on every push to `feature/**` and on every pull request into `main`.
2. **Commit coherent milestones.** Each commit should be one working step, made only after the quality gates that apply to it pass:
   ```bash
   npm run typecheck
   npm run lint
   npm run format:check
   npm test
   npm run build
   ```
   Use Conventional Commit messages, for example `feat(events): add year archive route`.
3. **Inspect staged changes before pushing.** Review `git diff --cached` for secrets (keys, tokens, passwords, `.env` content), personal data (student phone numbers, personal email addresses) and generated files (`out/`, `.next/`, `node_modules/`, `coverage/`).
4. **Push validated checkpoints progressively.** Push the feature branch after each validated milestone rather than holding work locally.
5. **Monitor CI.** Check the result of the `CI` workflow on GitHub (Actions tab, or `gh run list --branch <branch>`). Fix failures before continuing.
6. **Open a pull request into `main`** for independent review.
7. **Owner approval is required before merging.** Merge with **squash merge only**; the merged branch is deleted automatically.
8. **Never force push** to a shared branch, and **never deploy automatically**. Deployment is a separate, explicitly authorized step (see `DEPLOYMENT.md`).

GitHub Free does not enforce branch protection or rulesets on private repositories, so steps 6 and 7 are a team rule, not a technical control.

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
