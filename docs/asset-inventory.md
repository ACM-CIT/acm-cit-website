# Legacy asset URL inventory

`docs/migration-manifest.json` is the source of truth for every distinct local image or PDF URL referenced by the 42 observed HTML/PHP entry files. No legacy asset bytes have been copied into this repository.

## Coverage and disposition

[FACT] The manifest classifies 121 distinct local URLs: 117 images and 4 PDFs.

| Disposition              | URLs | Meaning                                                                                                               |
| :----------------------- | ---: | :-------------------------------------------------------------------------------------------------------------------- |
| `authorization-required` |   98 | The legacy file exists, but ownership, visible personal data, consent and metadata must be reviewed before migration. |
| `replace`                |    3 | Replace the legacy ACM/CIT imagery with approved official chapter or institutional material.                          |
| `retire`                 |   20 | The referenced URL is already broken in the immutable legacy tree; do not recreate it without new evidence.           |
| `preserve`               |    0 | No asset has yet received the approval needed for direct preservation.                                                |

The machine-readable rows include the normalized URL, every referring entry page, legacy presence status, evidence labels and the reason for the disposition. This includes broken gallery paths, missing favicon paths, event posters, PDFs, faculty/officer photographs and student/event photographs.

## Approval rules

- [DECISION REQUIRED] Faculty and student photographs need documented authorization or an approved institutional photo policy. Historical publication alone is not approval for republication.
- [RISK] Posters and PDFs can expose phone numbers, registration links, roll numbers or participant names. Review visible content before approval.
- [RISK] Camera originals can contain EXIF location, timestamp and device data. Approved images must be resized and stripped of metadata during reproducible build-time processing.
- [DECISION REQUIRED] Replace legacy ACM and CIT imagery with authorized, current assets rather than treating the old files as an approved brand kit.
- [FACT] Broken URLs are explicit `retire` records rather than silently omitted assets.

## Implementation rule for future approvals

Add only approved originals with source and approval evidence, process them at build time, and publish optimized derivatives under `public/images/`. Keep explicit dimensions, responsive sources and the above-the-fold image budget. Do not add a runtime image service or republish external faculty imagery without authorization.
