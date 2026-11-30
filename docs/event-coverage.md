# Migration coverage: events, people, about, contact

Sanitized record of what was migrated from the legacy website (2019–2026) and what remains open. Legacy file names are listed so the mapping can be checked; no legacy content is copied here.

**Sources:** the seven annual listing pages (`events_2019.html` to `events_2025.html`, one per academic year), the homepage/announcement listing, and the detail pages they link to.

## Privacy treatment

- [FACT] Student winner names, register/roll numbers, student coordinator names and all phone numbers were **not** migrated.
- [FACT] Faculty sponsor phone numbers, the legacy landline and the student address on the legacy contact page were not migrated. Only `@cit.edu.in` faculty addresses are published.
- [FACT] Office bearer names and roles are published without phone numbers, email addresses or photos.
- Speaker names, titles and organisations are published as they appeared on the public legacy pages.

## Event coverage matrix

Content path: `src/content/events/{year}/{slug}.md`, where `{year}` is the calendar year of the event date (storage only). Archive membership comes from the explicit `academicYear` frontmatter field, taken from the legacy annual listing that lists the event, and drives `/events/year/{academicYear}/` (for example `/events/year/2019-2020/`). The "Legacy listing" column below is the listing page year; e.g. `2019` means `events_2019.html`, headed "2019-2020".

| Legacy listing           | Legacy detail page          | Event                                      | Date       | Record (slug)                                  | Action  | Notes                                                                                                                                                                          |
| :----------------------- | :-------------------------- | :----------------------------------------- | :--------- | :--------------------------------------------- | :------ | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2019                     | (none linked)               | AWS Workshop                               | 2019-08-08 | `aws-workshop-2019`                            | MIGRATE | [RISK] Listing says "AWS Workshop, 08 Aug 2019"; orphan `aws_workshop.html` says "AWS Seminar (13-Sep-2019)". Listing date used.                                               |
| Homepage / `check2.html` | `resume_building.html`      | Resume Building Contest                    | 2019-08-20 | `resume-building-contest-2019`                 | MIGRATE | [INFERENCE] Not on any annual listing; assigned to 2019-2020 because `events_2019.html` ("2019-2020") lists the earlier 8 Aug 2019 AWS Workshop. Student winner names omitted. |
| 2019                     | `poster_making.html`        | Poster Making Contest                      | 2019-09-06 | `poster-making-contest-2019`                   | MIGRATE | Winner names omitted.                                                                                                                                                          |
| 2019                     | `coding_event.html`         | Coding Contest                             | 2019-09-13 | `coding-contest-2019`                          | MIGRATE | Winner names omitted.                                                                                                                                                          |
| 2019                     | `half_yearly.html`          | Half Yearly Meet                           | 2019-10-26 | `half-yearly-meet-2019`                        | MIGRATE | Detail page has photos only.                                                                                                                                                   |
| 2019                     | `2_event.html`              | Hour of Code Contest                       | 2020-02-20 | `hour-of-code-contest-2020`                    | MIGRATE | [RISK] Homepage announcements swap the dates of this event and the next one; listing and detail pages agree with the dates used.                                               |
| 2019                     | `3_event.html`              | Problem Solving on Real World Applications | 2020-02-27 | `problem-solving-real-world-applications-2020` | MIGRATE | Listing reuses the Hour of Code image.                                                                                                                                         |
| 2019                     | `eminent_speaker.html`      | ACM Eminent Speaker Program                | 2020-03-06 | `eminent-speaker-program-2020`                 | MIGRATE |                                                                                                                                                                                |
| 2020                     | `webinar_july_8.html`       | Webinar: Asymptotic Analysis of Algorithms | 2020-07-08 | `asymptotic-analysis-webinar-2020`             | MIGRATE |                                                                                                                                                                                |
| 2020                     | `acmesp21.html`             | ACM Eminent Speaker Program                | 2021-04-22 | `eminent-speaker-program-2021`                 | MIGRATE |                                                                                                                                                                                |
| 2020                     | (none)                      | Ideathon                                   | 2021-04-29 | `ideathon-2021`                                | MIGRATE | [UNKNOWN] Listing entry only; no description.                                                                                                                                  |
| 2021                     | `webinar_dec_16.html`       | Webinar: Big Data Analytics                | 2021-12-16 | `big-data-analytics-webinar-2021`              | MIGRATE |                                                                                                                                                                                |
| 2021                     | `reversecoding.html`        | Reverse Coding                             | 2022-05-12 | `reverse-coding-2022`                          | MIGRATE | Winner names and roll numbers omitted.                                                                                                                                         |
| 2021                     | `appdevelopment.html`       | App Development Contest                    | 2022-05-26 | `app-development-contest-2022`                 | MIGRATE | Winner names and roll numbers omitted.                                                                                                                                         |
| 2022                     | `acmdsp.html`               | ACM Distinguished Speaker Program          | 2023-05-25 | `distinguished-speaker-program-2023`           | MIGRATE |                                                                                                                                                                                |
| 2022                     | `hourofcoding.html`         | Hour of Coding                             | 2023-06-28 | `hour-of-coding-2023`                          | MIGRATE | Winner names and roll numbers omitted.                                                                                                                                         |
| 2023                     | `dsaquest2024.html`         | Data Structure Quest                       | 2024-05-10 | `data-structure-quest-2024`                    | MIGRATE | Winner names omitted.                                                                                                                                                          |
| 2023                     | `codeclash2024.html`        | Code Clash                                 | 2024-05-14 | `code-clash-2024`                              | MIGRATE | Winner names omitted.                                                                                                                                                          |
| 2024                     | `acm_dsp.html`              | ACM Distinguished Speaker Talk             | 2024-10-15 | `acm-dsp-talk-2024`                            | MIGRATE |                                                                                                                                                                                |
| 2024                     | `code_arena.html`           | Code Arena                                 | 2024-10-24 | `code-arena-2024`                              | MIGRATE | Award winners, roll numbers and amounts omitted.                                                                                                                               |
| 2024                     | `prayatna.html`             | Prayatna 2.0 National Hackathon            | 2025-02-13 | `prayatna-2025`                                | MIGRATE | [RISK] Detail page says only "February 2025"; listing date used. Shortlisted team members omitted.                                                                             |
| 2024                     | `seminar.html`              | Seminar: Algorithms, What and Why          | 2025-02-27 | `algorithms-seminar-2025`                      | MIGRATE | Speaker role not stated in source, so none recorded.                                                                                                                           |
| 2025                     | `data_structure_quest.html` | Data Structure Quest                       | 2025-09-17 | `data-structure-quest-2025`                    | MIGRATE | Winners and coordinators omitted.                                                                                                                                              |
| 2025                     | `code_challengers.html`     | Code Challengers                           | 2025-09-18 | `code-challengers-2025`                        | MIGRATE | Winners and coordinators omitted.                                                                                                                                              |
| 2025                     | `hackblitz.html`            | HackBlitz '26                              | 2026-01-02 | `hackblitz-2026`                               | MIGRATE | Date is the preliminary round (listing date); finale 2026-01-09. Phone numbers omitted.                                                                                        |

**Total migrated:** 25 event records. [FACT] Every event on the seven annual listing pages, plus the Resume Building Contest found in the homepage announcements, has a record.

**Count reconciliation with the legacy manifest:** the manifest classifies 42 legacy files, of which 34 are MIGRATE. Those 34 are pages, not events: 7 annual listings, 3 about/people pages and 24 event detail pages (manifest rows 15–38). The 24 detail pages map one-to-one to 24 event records. The 25th record, Ideathon (29 April 2021), appears only on `events_2020.html` and has no detail page. No events were split or invented to reach a target count. The boundary audit's "~28 entities" figure was explicitly labelled an unverified assumption.

### Additional legacy page classification (reconciled with the manifest)

The earlier draft of this document labelled the pages below CONSOLIDATE. They now follow the manifest, because the evidence supports it:

- `coding_none.html`: manifest INVESTIGATE, resolved as RETIRE (no redirect). [FACT] Its content duplicates `coding_event.html` (same date, problems and winners) and it has no inbound links. The manifest recommends retiring it if it has no unique content.
- `event.html`: RETIRE with a redirect to `/events/`, as the manifest specifies. [FACT] It shows only the 2022-2023 entries, which already have records.
- `check2.html`: RETIRE (no redirect), as the manifest specifies. [FACT] It is an unlinked test page whose four announcements all have records.
- `img/event.html` and `a2-default-index.php`: RETIRE, as the manifest specifies.
- `resume_building.html`: MIGRATE as `resume-building-contest-2019`. Student winner names and roll numbers were omitted.
- `amtcit.html`: CONSOLIDATE into `/about/`, as the manifest specifies. (Corrected below; this document previously said MIGRATE.)
- `index.html` and `contact.html`: REBUILD, as the manifest specifies.

The full URL mapping is in `docs/legacy-url-map.md`.

- Event images: [DECISION REQUIRED] not migrated yet. Legacy image paths are known per page; images need selection, metadata review and build-time optimization before they are added.

## People, about and contact

| Legacy page         | Target                                    | Action      | Notes                                                                                                                                                                                                                     |
| :------------------ | :---------------------------------------- | :---------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Officers.html`     | `src/content/people/people.json`          | MIGRATE     | Faculty sponsors: names, designations, institutional emails. Phones and photos omitted; external `adm.cit.edu.in` image not used.                                                                                         |
| `officer-grid.html` | `src/content/people/people.json`          | MIGRATE     | [UNKNOWN] Term not stated in source, so the page labels them as last listed, not current.                                                                                                                                 |
| `amtacm.html`       | `src/content/about/chapter.md`            | MIGRATE     | Team size count not migrated (undated).                                                                                                                                                                                   |
| `amtcit.html`       | `src/content/about/cit.md`                | CONSOLIDATE |                                                                                                                                                                                                                           |
| (none)              | `src/content/about/acm.md`                | REBUILD     | Short neutral description of ACM written for the new site.                                                                                                                                                                |
| `contact.html`      | `src/features/contact/contact-details.ts` | MIGRATE     | REBUILD. Faculty `@cit.edu.in` emails kept. [UNKNOWN] The legacy landline could not be verified against an authoritative institutional source, so it is withheld. Student address omitted. Broken PHP form not recreated. |

## Open decisions

- [DECIDED] Archives follow the legacy academic-year grouping via `academicYear`.
- [VERIFICATION REQUIRED] Ownership of the legacy landline before it is republished.
- [DECISION REQUIRED] Contact form provider.
- [VERIFICATION REQUIRED] Current office bearers and their term.
