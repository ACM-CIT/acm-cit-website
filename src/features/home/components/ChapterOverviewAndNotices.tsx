import type { ReactNode } from "react";
import { ChapterAnnouncements } from "@/features/home/components/ChapterAnnouncements";
import type { ChapterAnnouncementItem } from "@/features/home/types";

export interface ChapterOverviewAndNoticesProps {
  chapterParagraphs: readonly string[];
  announcements: readonly ChapterAnnouncementItem[];
  activityMediaSlot?: ReactNode;
}

export function ChapterOverviewAndNotices({
  chapterParagraphs,
  announcements,
  activityMediaSlot,
}: ChapterOverviewAndNoticesProps) {
  return (
    <section aria-labelledby="chapter-overview-heading" className="hb-section bg-black">
      <div className="hb-wrap home-overview-grid">
        <div className="home-overview-copy">
          <h2 id="chapter-overview-heading" className="hb-h2">
            A campus community built around computing
          </h2>
          <div className="prose-content mt-5 max-w-2xl">
            {chapterParagraphs.map((paragraph, idx) => (
              <p key={idx}>{paragraph}</p>
            ))}
          </div>
          <div className="mt-6">
            <ChapterAnnouncements items={announcements} />
          </div>
        </div>
        {activityMediaSlot ? <div>{activityMediaSlot}</div> : null}
      </div>
    </section>
  );
}
