import Link from "next/link";
import type { ReactNode } from "react";
import { ChapterAnnouncements } from "@/features/home/components/ChapterAnnouncements";
import type { ChapterAnnouncementItem, InstitutionalPillar } from "@/features/home/types";

export interface ChapterOverviewAndNoticesProps {
  institutionalPillars: readonly InstitutionalPillar[];
  announcements: readonly ChapterAnnouncementItem[];
  totalEvents: number;
  yearCount: number;
  campusMediaSlot?: ReactNode;
}

export function ChapterOverviewAndNotices({
  institutionalPillars,
  announcements,
  totalEvents,
  yearCount,
  campusMediaSlot,
}: ChapterOverviewAndNoticesProps) {
  return (
    <section aria-labelledby="chapter-overview-heading" className="hb-section bg-black">
      <div className="hb-wrap">
        <div className="home-overview-grid">
          <div>
            <p className="eyebrow-label">ACM Group ID 65644</p>
            <h2 id="chapter-overview-heading" className="hb-h2 mt-2">
              About the chapter, CIT and ACM
            </h2>
            <dl className="inst-stats" aria-label="Chapter facts from documented records">
              <div>
                <dt>Established</dt>
                <dd>2008</dd>
              </div>
              <div>
                <dt>Events</dt>
                <dd>{totalEvents}</dd>
              </div>
              <div>
                <dt>Academic years</dt>
                <dd>{yearCount}</dd>
              </div>
            </dl>
            <Link prefetch={false} href="/about/" className="amber-link mt-4 inline-block">
              Read the full story →
            </Link>
            <ChapterAnnouncements items={announcements} />
          </div>
          {campusMediaSlot}
        </div>

        <ul className="inst-pillars">
          {institutionalPillars.map((pillar) => (
            <li key={pillar.id}>
              <h3>{pillar.title}</h3>
              <p>{pillar.summary}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
