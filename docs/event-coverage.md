# Migration coverage

`docs/migration-manifest.json` is the canonical structured migration evidence. It maps the current event content to the immutable legacy annual listings and detail pages. `tests/migration-manifest.test.ts` requires the manifest-derived event set and fields to equal the content-derived set without fixing an expected event count.

## Event scope

[FACT] The manifest currently reconciles 25 event records. The number follows from the supported records in `src/content/events/`; it is not a target count. Annual archive membership comes from each record's explicit `academicYear`, while the calendar year in the content path is storage only.

[FACT] Each event row records its content path, legacy source paths, title, date, academic year, description, speakers, canonical destination, classification and evidence labels. Student winners, coordinators, roll numbers and personal contacts are excluded.

## Reconciled evidence

- **AWS Workshop:** [FACT] `events_2019.html` titles the card AWS Workshop and dates it 8 August 2019. [RISK] The orphan `aws_workshop.html` titles it AWS Seminar on 13 September 2019 but copies Coding Contest prose. The listing title and date are retained; the conflict remains recorded.
- **February 2020 announcements:** [FACT] The annual listing and detail pages agree that Hour of Code was 20 February and Problem Solving was 27 February. [RISK] Homepage announcements swap those dates, so they are not used for date selection.
- **Prayatna 2.0:** [FACT] The annual listing and detail heading give 13 February 2025. [RISK] The detail narrative says only February 2025. The agreeing exact heading/listing date is retained without inventing further precision.
- **Resume Building Contest:** [FACT] The homepage and detail page support 20 August 2019. [INFERENCE] Its 2019-2020 archive membership follows from its date and the archive containing the earlier August event because no annual listing includes it.
- **HackBlitz '26:** [FACT] The listing and primary event date are the online preliminary round on 2 January 2026. The offline grand finale followed on 9 January 2026. [RISK] Treating the finale as a replacement event date would discard the listing evidence.
- **Half-Yearly Meet & invitation poster:** [FACT] `half_yearly.html` and `events_2019.html` document the Half-Yearly Meet on 26 October 2019 using five cleared auditorium photographs (`ev-halfyearly-2019-1..2`, `half-yearly-meet-2019-1..3`). [RISK] An undated invitation graphic (`sourceId: ev-halfyearly-2019-poster`, source SHA-256 `f7ace6e73413bd973a0c976989bdd8f914a40b7faa78840cea87025c1c38c234`) lists `"Date : 26th Sep"` (`2:30 p.m.`, Venue `IT - 213`, no printed year) and had previously been published under `event/half-yearly-meet-2019` with erroneous `28 September` alt text. [FACT] That invitation has been detached and withheld from `src/lib/approved-media.json` and `public/images/approved/` while preserving its original backup evidence until year and event provenance are independently verified.
- **Ideathon:** [FACT] The 2020-2021 listing supplies its title and date. [UNKNOWN] No detail page or fuller description was observed.

## Other migrated domains

- [FACT] `Officers.html` and `officer-grid.html` support the sanitized people records. Personal emails, phone numbers and photographs were not migrated. [UNKNOWN] The current officer term still requires verification.
- [FACT] `amtacm.html` and `amtcit.html` support the chapter and institution sections on `/about/`.
- [FACT] The contact page retains approved institutional email addresses only. The legacy landline and student contact data remain withheld.
- [DECISION REQUIRED] The contact submission provider remains unselected. The broken legacy PHP mailer is retired rather than recreated.

## Remaining decisions

- [VERIFICATION REQUIRED] Confirm the current office bearers and their term.
- [VERIFICATION REQUIRED] Confirm ownership of the legacy landline before publication.
- [DECISION REQUIRED] Select a contact submission provider through the existing contact boundary.
- [DECISION REQUIRED] Review each legacy asset according to the dispositions in the manifest before any file is migrated.
