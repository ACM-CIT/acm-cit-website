import type { ReactNode } from "react";
import { AcademicYearExplorer } from "@/features/home/components/AcademicYearExplorer";
import { ChapterMissionBand } from "@/features/home/components/ChapterMissionBand";
import { ChapterOverviewAndNotices } from "@/features/home/components/ChapterOverviewAndNotices";
import { FeaturedArchiveShowcase } from "@/features/home/components/FeaturedArchiveShowcase";
import { LeadershipAndParticipation } from "@/features/home/components/LeadershipAndParticipation";
import { MonumentHero } from "@/features/home/components/MonumentHero";
import type { ReviewImage } from "@/lib/archive-preview";
import type {
  ActivityTrackSummary,
  ChapterAnnouncementItem,
  HomeEventSummary,
  HomeFacultySponsor,
  HomeYearSummary,
  MonumentStratumSummary,
} from "@/features/home/types";

export interface HomePageSectionsProps {
  chapterParagraphs: readonly string[];
  announcements: readonly ChapterAnnouncementItem[];
  tracks: readonly ActivityTrackSummary[];
  leadEvent: HomeEventSummary | null;
  activitySpotlight: HomeEventSummary | null;
  spotlightImage?: ReviewImage;
  secondaryEvents: readonly HomeEventSummary[];
  yearSummaries: readonly HomeYearSummary[];
  monumentStrata: readonly MonumentStratumSummary[];
  facultySponsors: readonly HomeFacultySponsor[];
  officeBearersTerm: string | null;
  totalEvents: number;
  yearRangeLabel: string;
  activityMediaSlot?: ReactNode;
}

export function HomePageSections({
  chapterParagraphs,
  announcements,
  tracks,
  leadEvent,
  activitySpotlight,
  spotlightImage,
  secondaryEvents,
  yearSummaries,
  monumentStrata,
  facultySponsors,
  officeBearersTerm,
  totalEvents,
  yearRangeLabel,
  activityMediaSlot,
}: HomePageSectionsProps) {
  return (
    <>
      <MonumentHero
        strata={monumentStrata}
        totalEvents={totalEvents}
        yearRangeLabel={yearRangeLabel}
      />

      <ChapterOverviewAndNotices
        chapterParagraphs={chapterParagraphs}
        announcements={announcements}
        activityMediaSlot={activityMediaSlot}
      />

      <ChapterMissionBand tracks={tracks} />

      <FeaturedArchiveShowcase
        leadEvent={leadEvent}
        activitySpotlight={activitySpotlight}
        spotlightImage={spotlightImage}
        secondaryEvents={secondaryEvents}
        totalEvents={totalEvents}
      />

      <AcademicYearExplorer yearSummaries={yearSummaries} />

      <LeadershipAndParticipation
        facultySponsors={facultySponsors}
        officeBearersTerm={officeBearersTerm}
      />
    </>
  );
}
