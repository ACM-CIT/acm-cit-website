# Historical media recovery & prioritized approval batch

> **Status note:** This document preserves the initial DEU-04/DEU-05 intake triage inventory before media derivative publication. Subsequent chapter-authorized derivatives (`141` EXIF-stripped WebP files with approval references and SHA-256 checksums) are registered in `src/lib/approved-media.json` and validated against `public/images/approved/`. Excluded/withheld items (student portraits without term/consent confirmation, raw PDFs/archives, and the undated `"26th Sep"` `IT-213` Half-Yearly Meet invitation source SHA-256 `f7ace6e73413bd973a0c976989bdd8f914a40b7faa78840cea87025c1c38c234` detached from `2019-10-26`) remain out of the static release while preserving original evidence.

`public_html` contains **142 image files (245.20 MB)** plus **4 PDFs** (`acmHackathon2025-26.pdf`, `CODING_CONTEST.pdf`, `Panel 1 screen shots.pdf`, and unreferenced `Panel 3.pdf`) and **2 unreferenced `.docx` archives**.

Rather than treating historical visual media as absent, this audit separated **previously published assets already displayed on `public_html`** (`96` referenced media URLs in `docs/migration-manifest.json` + `3` official brand/campus slots = `99` present manifest items) from **unreferenced files on disk (`46` files)**, **template placeholders**, **exact SHA-256 duplicates (`10` duplicate groups, ~27 MB)**, **EXIF-bearing camera originals**, **PII-bearing posters**, **missing references (`20` URLs + `5` case mismatches)**, and **recent events genuinely lacking photo coverage**.

---

## Batch A — Immediate approval candidate (previously published institutional & campus views)

Clean institutional scenes previously published on the legacy homepage and About pages (`no student phone PII` observed in pixels). Approve first alongside owner-supplied `cit-logo.png` and `acm-logo.png`.

| Legacy URL      | Published on                               | Dimensions & size   | EXIF / Privacy note                                                                                               | Target slot in convergence                               |
| :-------------- | :----------------------------------------- | :------------------ | :---------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------- |
| `/img/cit1.jpg` | `index.html`, `check2.html`                | `894x599` · `53 KB` | No EXIF detected; architectural front gate photograph.                                                            | `/about/` CIT section & `/` overview strip               |
| `/img/cit.jpg`  | `amtcit.html`                              | `332x186` · `20 KB` | No EXIF detected; low-res CIT collage. Use thumbnail/accent slot or supply higher-res institutional campus photo. | `/about/` CIT card (`width <= 332px` to avoid upscaling) |
| `/img/acm.jpg`  | `index.html`, `amtacm.html`, `check2.html` | `764x430` · `89 KB` | **Strip EXIF at build time**; CIT ACM Student Chapter institutional banner graphic.                               | `/about/` Chapter section                                |

---

## Batch B — Previously published historical event photography (2019–2025 galleries)

Previously displayed across legacy annual listings and event detail pages (`no poster phone numbers`; camera originals require **build-time EXIF removal** and **WebP downscaling to <= 1600px**, `< 150 KB` hero / `< 80 KB` gallery).

| Event slug & academic year                                                                 | Legacy gallery files (on disk & published)                                                                                                                           | Audit findings & action                                                                                                                                                                                                                                              |
| :----------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `eminent-speaker-program-2020` (`2019-2020`)                                               | `/img/EMINENTSPEAKER/8.JPG` (`5184x3456`, `5.7 MB`), `/img/EMINENTSPEAKER/10.JPG` (`6000x4000`, `9.2 MB`), `/img/EMINENTSPEAKER/3.JPG` (`6000x4000`, `10.0 MB`)      | All `exif:true` — strip EXIF & export WebP. **Note duplicates:** `10.JPG == /img/event-3.JPG` and `3.JPG == /img/event-2.JPG`; `/img/EMINENTSPEAKER/2,4,5,6,9.JPG` are missing on disk (`retire`). `/img/event-1.JPG` is unreferenced (`event-1.jpg` case mismatch). |
| `half-yearly-meet-2019` (`2019-2020`)                                                      | `/img/half_yearly/1..5.JPG`, `/img/half_yearly/10..15.JPG` (`5184x3456`, `5.3–6.5 MB` each)                                                                          | Strip EXIF & curate best 3–4 non-repetitive auditorium shots (`/img/half_yearly/6,7,8.JPG` are missing on disk).                                                                                                                                                     |
| `hour-of-code-contest-2020` & `problem-solving-real-world-applications-2020` (`2019-2020`) | `/img/2_event/1,2,3,4,5,6,7,8,10,11,12,14.jpg`                                                                                                                       | `1..10.jpg` have `exif:true` (`884 KB–4.8 MB`); `11,12,14.jpg` (`1152x532`, `~80 KB`, `exif:false`) duplicate `/img/2022/hourofcoding/1,2.jpg`. Select curated classroom/contest photos and strip EXIF. (`/img/3_event/1..3.jpg` are unreferenced).                  |
| `aws-workshop-2019` & `coding-contest-2019` (`2019-2020`)                                  | `/img/aws-seminar1.jpg`, `/img/aws-seminar2.jpg` (`== /img/event-4.jpg`, `1032x774`, `~70 KB`, `exif:false`); `/img/event-coding-w1..3.jpg`, `/img/event-coding.jpg` | Clean EXIF-free lab/hall screenshots & photos. Wait on `/img/CODING_CONTEST.pdf` review before linking download. (Wrong-case `event-coding-w1..3.JPG` stay retired).                                                                                                 |
| `app-development-contest-2022` (`2021-2022`)                                               | `/img/2021/AppDevelopment/1.jpg`, `2.jpg`, `runners.jpg`, `winners.jpg` (`4000x3000+`, `exif:true`), `App Development.jpeg` poster                                   | Strip EXIF on event photos; verify student winner photo publication consent (`AGENTS.md` §11 / `handover.md`).                                                                                                                                                       |
| `reverse-coding-2022` & `big-data-analytics-webinar-2021` (`2021-2022`)                    | `/img/2021/reversecoding/1.jpeg`, `2.jpeg`, `Reverse coding.jpeg`; `/img/2021/Webinar/1.jpg`, `2.jpg`, `webinar.jpg`                                                 | `exif:false`, reasonable size (`99–218 KB`). Webinar captures speaker slide frames cleanly.                                                                                                                                                                          |
| `distinguished-speaker-program-2023` & `hour-of-coding-2023` (`2022-2023`)                 | `/img/2022/ACM DSP/1.png`, `2.png`, `DSP_Poster.png`; `/img/2022/hourofcoding/1.jpg`, `2.jpg`, `HOC Event.png`                                                       | `1,2.png` (`exif:false`) are speaker screen captures; `hourofcoding/1,2.jpg` duplicate `2_event/11,12.jpg`.                                                                                                                                                          |
| `code-clash-2024` & `data-structure-quest-2024` (`2023-2024`)                              | `/img/2023/CODECLASH/1.jpeg`, `CodeClash_2.jpeg` (`4000x3000`, `exif:false`); `/img/2023/DS_QUEST/DS_quest_1.jpeg`, `DS_quest_2.jpeg`                                | Authentic event venue & session photography (`exif:false`, `~800 KB`). Downscale & convert to WebP (`< 120 KB`).                                                                                                                                                     |
| `acm-dsp-talk-2024`, `code-arena-2024`, `algorithms-seminar-2025` (`2024-2025`)            | `/img/2024/acm_dsp/img1..3.jpg` (`exif:true`), `/img/2024/code_arena/img01,02,1,2.JPG` (`exif:true`), `/img/2024/seminar/img1..4.jpeg` (`exif:false`)                | Strong authentic hall/lab coverage (`code_arena` `img03,04,3,4` and `seminar/img5` exist on disk unreferenced). Strip EXIF and optimize to WebP.                                                                                                                     |

---

## Batch C — Previously published portraits (institutional policy & consent check)

| Group                                        | Published files                                                                                                                            | Privacy / Governance status                                                                                                                    | Required action before publish                                                                      |
| :------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------- |
| Faculty Sponsors (`Officers.html`)           | `/img/dr.sangeetha.jpg` (`300x360`, `exif:true`), `/img/geetha.jpg` (`300x360`, `exif:true`, duplicates unreferenced `/img/officer-1.jpg`) | Previously published on legacy Officers page; phone numbers scrubbed in `/people/`.                                                            | Confirm faculty consent for republication + strip EXIF.                                             |
| External Faculty Portrait (`Officers.html`)  | `https://adm.cit.edu.in/.../1720174421.jpg` (`Ms. S. Nithya`)                                                                              | External origin violates `default-src 'self'` CSP and `AGENTS.md` §12 auto-mirror rule.                                                        | Obtain an authorized local portrait file directly from faculty/institution (`[DECISION REQUIRED]`). |
| Student Office Bearers (`officer-grid.html`) | `/img/office_bearers/harish.jpg`, `adhithya.jpg`, `radesh.jpg`, `faizan.jpg`, `fateen.jpeg`, `jefrina.jpg` (`exif:false`)                  | Previously displayed on `officer-grid.html`; personal phones/emails scrubbed in `people.json`. `adhithya.jpg` is low-res (`276x354`, `10 KB`). | Confirm office bearer term and student photo publication approval (`[VERIFICATION REQUIRED]`).      |

---

## Batch D — Previously published posters & PDFs (visible-PII audit required before approval)

Contact sheet `sheet-posters_brochures.png` shows several historical brochures/posters embed student coordinator phone numbers or personal email addresses directly in the artwork:

- **High PII risk (redaction/cropping mandatory):**
  - `/img/hackblitz_poster.jpg` & `/files/acmHackathon2025-26.pdf`: visible student phone contacts in brochure layout.
  - `/img/poster-making1.jpg`, `/img/poster-making2.jpg`: visible coordinator personal email addresses and phone contacts.
  - `/img/resume.jpg`: check bottom contact strip before approval.
- **Event brochures/posters requiring quick crop/check prior to publish:**
  - `/img/2022/ACM DSP/DSP_Poster.png`, `/img/2022/hourofcoding/HOC Event.png`, `/img/2023/DSA_Quest_Brochure.png`, `/img/2023/Code_Clash_Brochure.jpeg`, `/img/2024/acm_dsp/post_acm_dsp.png`, `/img/2024/code_arena/post_code_arena.PNG`, `/img/2024/hackathon/post_hackathon.jpg`, `/img/2024/seminar/post_seminar.png`, `/img/2025/code_challengers/poster.jpeg`, `/img/2025/data_structure_quest/poster.jpeg`, `/img/ideathon/ideathon.jpeg`, `/img/speaker_22_apr/poster.jpg`, `/img/webinar_july_8/asymptotic_poster.jpg`, `/files/CODING_CONTEST.pdf`, `/img/2024/hackathon/Panel 1 screen shots.pdf`.

---

## Excluded / restricted assets (`do not migrate`)

1. **Unreferenced student/alumni/faculty portraits (not linked by any HTML page):** `/img/office_bearers/{anuvarshini,boopika,Gopikasri,gowtham,jayanth,jeeva,NAVEEN,Vaibhav,Vyshnavi}.*`, `/img/{afridy,brindha,innacy,jeeva,prabha,kumutha,prabhakar,Sridharan,thanigai,officer-1,officer-2}.jpg`, `/img/gowtham.jpeg`, `/img/_DSC0713-01.jpeg`, `/img/office_bearers/user.png`.
2. **Template stock placeholders:** `/img/poster.jpg`, `/img/poster1.jpg`, `/img/poster2.jpg`, `/img/poster3.png`, `/img/temp.jpg`, `/img/tem.png`, `/img/pos.jpg`.
3. **Unreferenced documents containing raw participant/panel info:** `/img/2024/hackathon/Panel 1 screen shots.docx`, `/img/2024/hackathon/Panel 3.docx`, `/img/2024/hackathon/Panel 3.pdf`, `/img/ems.png`.
4. **Vendor icon SVGs/sprites & 25 retired/missing/wrong-case paths:** `/lib/*`, `/img/favicon.png`, `/img/apple-touch-icon.png`, `/files/ESP.pdf`, `/img/img/*`, wrong-case `event-1.jpg`, `event-3.jpg`, `event-coding-w1..3.JPG`.

---

## Separate recent missing-media collection list

Distinct from recoverable `public_html` assets above, these documented events lack authentic photographic event/session coverage in `public_html` and should be collected separately if desired:

- `hackblitz-2026` (`2025-2026`): has poster & PDF brochure only; zero event/finale photography.
- `code-challengers-2025` & `data-structure-quest-2025` (`2025-2026`): have event posters only; zero session/participant photos.
- `prayatna-2025` (`2024-2025`): has poster & judging PDF/DOCX only; zero live hackathon photos (note `Panel 1`/`Panel 3` docs likely hold team screenshots/names requiring PII vetting).
- `ideathon-2021` (`2020-2021`): poster only (`ideathon.jpeg`), no detail page or event photos.
- `eminent-speaker-program-2021` (`2020-2021`) & `asymptotic-analysis-webinar-2020` (`2020-2021`): posters only (`speaker_22_apr/poster.jpg`, `asymptotic_poster.jpg`).
- `poster-making-contest-2019` & `resume-building-contest-2019` (`2019-2020`): templates/posters only; no verified session photos.

## Build-time ingestion protocol (when approved)

1. Approve specific items from Batches A–D above (including any cropped poster versions).
2. Convert approved originals into `public/images/<domain>/` at **build time only** (resize max width `1600px`, target `< 150 KB` hero / `< 80 KB` cards, strip all EXIF/XMP/IPTC metadata, preserve explicit `width`/`height`).
3. Render exclusively through `@/components/ui/OptimizedImage` with descriptive `alt` text and update `docs/migration-manifest.json` dispositions from `authorization-required`/`replace` to `preserve`.
