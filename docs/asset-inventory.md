# Legacy asset inventory (not migrated)

Representative images from the legacy site, recorded for approval. **No assets have been copied into this repository.** Paths are relative to the legacy `public_html/`. Size is the original file in KB. "Images" is the number of distinct local images on that event's legacy page.

## Approval rules

- **Faculty photos** (`dr.sangeetha.jpg`, `geetha.jpg`, `officer-*.jpg` and the external `adm.cit.edu.in` image): not migrated. Needs written consent or an approved replacement.
- **Student photos** (office bearers, winners such as `event-coding-w*.jpg`, `office_bearers/`, group photos showing identifiable students): not migrated without consent from the people shown or an institutional photo policy.
- **Posters and brochures:** lower risk, but posters can contain phone numbers, roll numbers or registration links. Review each one before approval. [RISK] For example, the HackBlitz page lists student coordinator phone numbers, and its poster may too.
- **Branding:**
  - `img/acm.jpg` (764×430, 89 KB) is a stock-style composite with the ACM logo. ACM marks are subject to ACM's brand guidelines, so use the official chapter logo kit instead. [DECISION REQUIRED]
  - `img/cit.jpg` (332×186, 20 KB) shows the CIT entrance gate. It is too small for a hero image. Get institutional approval and a higher-resolution original.
- **Metadata:** camera photos (multi-MB JPEGs) may contain EXIF data such as GPS location, timestamps and device. Strip it during optimization.
- **Not to migrate:** whole image directories, PDFs, DOCX files, `ems.png`, `temp.jpg`, `tem.png`, and duplicate camera exports (`_DSC0713-01.jpeg` and `gowtham.jpeg` are byte-identical).

## Representative event images

| Event record                       | First image on legacy page                 | Dimensions |    KB | Images | Recommendation                                                           |
| :--------------------------------- | :----------------------------------------- | :--------- | ----: | -----: | :----------------------------------------------------------------------- |
| eminent-speaker-program-2020       | `img/EMINENTSPEAKER/3.JPG`                 | 6000x4000  | 10057 |      3 | Camera original; resize and strip EXIF. Check for identifiable students. |
| half-yearly-meet-2019              | `img/half_yearly/1.JPG`                    | 5184x3456  |  5583 |     11 | Group photos; consent needed.                                            |
| hour-of-code-contest-2020          | `img/2_event/4.jpg`                        | 4128x1908  |  1804 |      9 | Student participants; consent needed.                                    |
| coding-contest-2019                | `img/event-coding.jpg`                     | 865x865    |   218 |      5 | Poster-style; review text. Winner photos excluded.                       |
| poster-making-contest-2019         | `img/poster.jpg`                           | 1280x720   |   152 |      4 | Student-designed posters; credit and consent needed.                     |
| resume-building-contest-2019       | `img/resume.jpg`                           | 808x661    |    97 |      1 | Event graphic; review.                                                   |
| aws-workshop-2019                  | `img/aws-seminar1.jpg`                     | 1032x774   |    67 |      2 | Event photo; check for identifiable students.                            |
| asymptotic-analysis-webinar-2020   | `img/webinar_july_8/asymptotic_poster.jpg` | 1587x2245  |   370 |      1 | Poster; good candidate after review.                                     |
| eminent-speaker-program-2021       | `img/speaker_22_apr/poster.jpg`            | 612x866    |    97 |      1 | Poster; good candidate after review.                                     |
| big-data-analytics-webinar-2021    | `img/2021/Webinar/1.jpg`                   | 1366x768   |   100 |      3 | Screen capture; may show attendee names. Review.                         |
| reverse-coding-2022                | `img/2021/reversecoding/1.jpeg`            | 1600x720   |   105 |      3 | Event photo; check for students.                                         |
| app-development-contest-2022       | `img/2021/AppDevelopment/1.jpg`            | 4160x3120  |  3096 |      5 | Includes winner photos; consent needed.                                  |
| distinguished-speaker-program-2023 | `img/2022/ACM DSP/1.png`                   | 601x379    |   150 |      3 | Screen capture; review. Path contains a space.                           |
| hour-of-coding-2023                | `img/2022/hourofcoding/1.jpg`              | 1152x532   |    85 |      3 | Event photo; check for students.                                         |
| code-clash-2024                    | `img/2023/CODECLASH/1.jpeg`                | 4096x3072  |   922 |      3 | Camera original; resize. Check for students.                             |
| data-structure-quest-2024          | `img/2023/DS_QUEST/DS_quest_1.jpeg`        | 4000x3000  |   898 |      3 | Camera original; resize. Check for students.                             |
| acm-dsp-talk-2024                  | `img/2024/acm_dsp/img1.jpg`                | 4032x3024  |  3656 |      4 | Speaker photo; speaker consent preferred.                                |
| code-arena-2024                    | `img/2024/code_arena/img01.JPG`            | 4032x3024  |  3406 |      5 | Award photos of students; consent needed.                                |
| algorithms-seminar-2025            | `img/2024/seminar/img1.jpeg`               | 4032x2268  |  1284 |      5 | Speaker and audience; review.                                            |
| hackblitz-2026                     | `img/hackblitz_poster.jpg`                 | 3510x2482  |  2761 |      1 | Poster; check for phone numbers before approval.                         |

No local images: ideathon-2021 (listing image only), problem-solving-real-world-applications-2020 (reuses the Hour of Code image), prayatna-2025 (PDF panels), data-structure-quest-2025 and code-challengers-2025 (posters only on the listing pages).

## Optimization approach for approved assets

The approach must stay reproducible and build-time only, without the runtime Next.js image optimization API.

1. Add approved originals to a source folder outside `public/`, for example `assets/images/{event-slug}/`, with a short `SOURCE.md` recording the origin, approver and consent.
2. Add a Node build script (`scripts/optimize-images.mjs`) using `sharp` (a new dependency; justify it in the PR). It should:
   - resize to 640, 1080 and 1920 pixels wide, never upscaling;
   - convert to WebP (with AVIF optional);
   - strip all metadata (sharp drops EXIF unless asked to keep it);
   - write output to `public/images/{event-slug}/`.
3. Render through a `components/ui/OptimizedImage` component with explicit `width` and `height`, `srcset`, and `loading="lazy"` (except the above-the-fold image). Keep the above-the-fold image under 150 KB.
4. Reference images from event frontmatter (`images:`, as listed in v2.2) and validate that the paths exist in tests.
5. Run the script before `next build` in CI, so the output is reproducible from committed originals.
