import type { ReactNode } from "react";
import { AcademicYearExplorer } from "@/features/home/components/AcademicYearExplorer";
import { ChapterMissionBand } from "@/features/home/components/ChapterMissionBand";
import { ChapterOverviewAndNotices } from "@/features/home/components/ChapterOverviewAndNotices";
import { FeaturedArchiveShowcase } from "@/features/home/components/FeaturedArchiveShowcase";
import { LeadershipAndParticipation } from "@/features/home/components/LeadershipAndParticipation";
import { MembershipSection } from "@/features/home/components/MembershipSection";
import { MonumentHero } from "@/features/home/components/MonumentHero";
import type { ReviewImage } from "@/lib/archive-preview";
import type {
  ActivityTrackSummary,
  ChapterAnnouncementItem,
  HomeEventSummary,
  HomeFacultySponsor,
  HomeYearSummary,
  InstitutionalPillar,
  MonumentStratumSummary,
} from "@/features/home/types";

export interface HomePageSectionsProps {
  institutionalPillars: readonly InstitutionalPillar[];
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
  campusMediaSlot?: ReactNode;
}

export function HomePageSections({
  institutionalPillars,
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
  campusMediaSlot,
}: HomePageSectionsProps) {
  return (
    <>
      <MonumentHero
        strata={monumentStrata}
        totalEvents={totalEvents}
        yearRangeLabel={yearRangeLabel}
      />

      <ChapterOverviewAndNotices
        institutionalPillars={institutionalPillars}
        announcements={announcements}
        totalEvents={totalEvents}
        yearCount={yearSummaries.length}
        campusMediaSlot={campusMediaSlot}
      />

      <MembershipSection />

      <FeaturedArchiveShowcase
        leadEvent={leadEvent}
        activitySpotlight={activitySpotlight}
        spotlightImage={spotlightImage}
        secondaryEvents={secondaryEvents}
        totalEvents={totalEvents}
      />

      <ChapterMissionBand tracks={tracks} />

      <AcademicYearExplorer yearSummaries={yearSummaries} />

      <LeadershipAndParticipation
        facultySponsors={facultySponsors}
        officeBearersTerm={officeBearersTerm}
      />
    </>
  );
}
