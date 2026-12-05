# Legacy asset URL inventory

`docs/migration-manifest.json` is the source of truth for every distinct local image or PDF URL referenced by the 42 observed HTML/PHP entry files. No legacy asset bytes have been copied into this repository. For the categorized visual contact-sheet audit and prioritized publication approval batches (distinguishing previously published institutional assets from unreferenced, duplicate, EXIF-bearing, or PII-restricted files), see [`docs/media-review-batch.md`](media-review-batch.md). For full page/capability reconciliation, see [`docs/legacy-parity-matrix.md`](legacy-parity-matrix.md).

## Coverage and disposition

[FACT] The manifest classifies 124 distinct case-sensitive local paths, comprising 120 image URLs and 4 PDF URLs from 42 entry files.

| Disposition              | URLs | Meaning                                                                                                               |
| :----------------------- | ---: | :-------------------------------------------------------------------------------------------------------------------- |
| `authorization-required` |   96 | An exact legacy file exists and needs ownership, visible personal data, consent and metadata review before migration. |
| `replace`                |    3 | Replace the legacy ACM/CIT imagery with approved official chapter or institutional material.                          |
| `retire`                 |   25 | 20 paths have no match in the legacy inventory. Five have only a different-case filesystem match.                     |
| `preserve`               |    0 | No asset has yet received the approval needed for direct preservation.                                                |

The machine-readable rows include the case-preserving URL path, every referring entry page, legacy presence status, evidence labels and disposition rationale. Relative paths are resolved against their referring pages, and query strings and fragments are excluded from the asset path.

- [FACT] `half_yearly.html` refers to three uppercase `event-coding-w*.JPG` paths. The directory lists only the lowercase `.jpg` files, which are referenced from other pages.
- [FACT] `index.html` refers to lowercase `event-1.jpg` and `event-3.jpg`. The directory lists those files with uppercase `.JPG` extensions.
- [RISK] A case-sensitive host can fail to resolve all five URLs. Their `case-mismatch` records include the observed `caseMatches` paths and retire the exact referenced URLs. [VERIFICATION REQUIRED] Confirm host behavior on LiteSpeed staging.

To reconcile the manifest against the read-only legacy baseline from the repository root, run `node scripts/check-legacy-assets.mts ../public_html`. The check extracts quoted HTML `href` and `src` values and CSS `url(...)` references, and compares their exact paths and referring pages with the manifest and actual directory entries.

## Approval rules

- [DECISION REQUIRED] Faculty and student photographs need documented authorization or an approved institutional photo policy. Historical publication alone is not approval for republication.
- [RISK] Posters and PDFs can expose phone numbers, registration links, roll numbers or participant names. Review visible content before approval.
- [RISK] Camera originals can contain EXIF location, timestamp and device data. Approved images must be resized and stripped of metadata during reproducible build-time processing.
- [DECISION REQUIRED] Replace legacy ACM and CIT imagery with authorized, current assets rather than treating the old files as an approved brand kit.

## Implementation rule for future approvals

Add only approved originals with source and approval evidence, process them at build time, and publish optimized derivatives under `public/images/`. Keep explicit dimensions, responsive sources and the above-the-fold image budget. Do not add a runtime image service or republish external faculty imagery without authorization.

## Institutional brand marks and approved media (`v1.0.0`)

- `[FACT]` The owner authorized retention of the official Coimbatore Institute of Technology crest and ACM emblem in their authentic original colors for `v1.0.0`:
  - `public/images/brand/cit-logo.png` — Coimbatore Institute of Technology seal (`223x226` RGBA PNG, `51,890` bytes, unmodified original colors and transparency).
  - `public/images/brand/acm-logo.png` — Association for Computing Machinery emblem (`148x148` RGBA PNG, `26,113` bytes, unmodified original colors and transparency).
- `[FACT]` In addition to the 124 legacy uncopied raw URLs classified above (`preserve: 0` in the raw legacy manifest), 141 EXIF-stripped verified institutional and historical event WebP derivatives are registered with approval references and SHA-256 hashes in `src/lib/approved-media.json` under `public/images/approved/`. Unverified student portraits, raw legacy PDFs, and the undated `"26th Sep"` `IT-213` Half-Yearly Meet invitation (`f7ace6e73413bd973a0c976989bdd8f914a40b7faa78840cea87025c1c38c234`) remain withheld while preserving source evidence.
