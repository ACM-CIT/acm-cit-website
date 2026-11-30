# Decision 001: Route JavaScript budget

- **Status:** `[DECISION REQUIRED]` Unapproved
- **Owner approval:** **Not approved**
- **Production effect:** **Block production acceptance until the owner resolves this decision or explicitly approves an exception.**

## Requirement

Each exported route must load less than 100,000 bytes of compressed initial JavaScript. A route at or above 100,000 bytes under gzip or Brotli violates the budget. The limit remains unchanged.

## Known facts

- `[FACT]` The Turbopack production export measured **138,284 bytes gzip** and **118,218 bytes Brotli** for the largest route.
- `[FACT]` A supported `next build --webpack` comparison measured **136,873 bytes gzip** and **113,885 bytes Brotli**. Changing from Turbopack to webpack therefore did not satisfy the budget.
- `[FACT]` Application pages and components are React Server Components. The site has no `"use client"` boundary, so Markdown parsing, content loading and feature rendering do not ship as application JavaScript.
- `[FACT]` The export emitted six distinct initial script resources, and every resource appeared on all 40 HTML routes. It emitted no route-specific external script resource. The separate `nomodule` fallback also appeared on all 40 routes and is excluded from modern-browser initial totals.
- `[INFERENCE]` The fully shared set is the Next.js/React framework and runtime floor for this supported build. Public hashed filenames do not expose internal module ownership, so the validator reports reuse rather than guessing chunk contents.
- `[FACT]` `scripts/static-export-validation.mjs` measures only public, emitted, non-`nomodule` script resources. It deduplicates a resource within each route and reports raw, gzip and Brotli sizes independently. It reports shared reuse and excludes `nomodule` fallback resources from initial totals.
- `[FACT]` The validator does not use `.next` manifests, private chunk APIs or undocumented Next.js internals.

## Navigation interpretation

The reported route total models a **cold first navigation**: every distinct non-`nomodule` external script in that route's emitted HTML is counted once. Gzip and Brotli are alternative transfer encodings, so their totals are evaluated separately and are never added together.

On a **subsequent navigation**, a browser can reuse cacheable shared framework resources already downloaded for the first route. The additional transfer can therefore be much smaller than the cold-route total. Cache reuse does not make the first-navigation budget pass, and the validator does not subtract resources based on an assumed cache state.

## Constraints

- The frozen architecture remains Next.js App Router with static export and no production Node.js runtime.
- The budget cannot be raised or silently treated as passed.
- An exception requires explicit owner approval.
- Validation must rely on stable public output, not experimental configuration or private framework internals.
- Removing accessibility, security or required browser behavior to reduce bytes is not acceptable.

## Options considered

### 1. Keep the current supported build and require an explicit exception

This keeps the frozen architecture and accurately records the framework floor. It is operationally simple, but production acceptance remains blocked unless the owner explicitly accepts the measured first-navigation cost and records that approval here.

### 2. Re-evaluate on a supported Next.js release

A future supported Next.js/React release may emit smaller shared resources. This preserves the architecture, but the result is unknown and must be demonstrated by the same public-output measurement before it resolves the blocker.

### 3. Remove application client JavaScript

This is normally the first corrective option. The current application already has no Client Components, and its content pipeline runs at build time. There is no identified application client feature whose removal would recover the required 38,284 gzip bytes. Future client features must still justify their cost.

### 4. Use webpack for production builds

The supported webpack probe was slightly smaller but remained 36,873 bytes gzip and 13,885 bytes Brotli over the limit. Switching bundlers would add a build-policy change without resolving the requirement, so this option is rejected.

### 5. Use experimental flags, private manifests or chunk surgery

Rejected. These approaches are fragile across framework upgrades, are not supported public contracts and would make release evidence hard for future student maintainers to reproduce.

### 6. Replace Next.js or add a custom runtime

Rejected. Either choice changes the frozen architecture. A production runtime also conflicts with static cPanel hosting. Such a change requires a separate architecture decision and is outside this audit.

### 7. Raise the budget or count only cached navigation

Rejected. Raising the threshold changes an approved requirement. Counting only a warm navigation hides the cold first-navigation violation.

## Decision

`[DECISION REQUIRED]` No performance exception is approved. Keep the 100,000-byte threshold and the advisory CI measurement. CI must print each violating route and a production-blocker warning while allowing non-performance export validation to complete.

## Consequences

- The export can pass link, asset, HTML and redirect validation while still reporting a route-JavaScript violation.
- A green CI run does not mean the JavaScript budget passed.
- Release documentation must carry this blocker until a supported build measures below the threshold under both compression methods or the owner explicitly approves an exception in this record.
- Shared-resource reporting makes the framework floor and browser cache reuse visible without claiming that cached navigation satisfies the cold-navigation requirement.

## Verification required

For each candidate release:

1. Run `npm run build` and `npm run validate:export`.
2. Record the largest route's exact gzip and Brotli totals.
3. Confirm the threshold in `scripts/static-export-validation.mjs` is still 100,000 bytes.
4. Confirm the output contains `[BUDGET VIOLATION]` and `[PRODUCTION BLOCKER]` while all non-performance checks pass.
5. If the owner approves an exception, replace **Not approved** above with the approver, date, accepted measurements and rationale. Do not infer approval from a merge or deployment request.
