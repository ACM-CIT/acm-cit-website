import type { EventRecord } from "@/features/events/types";
import { formatDate } from "@/lib/format-date";

export type EventTrackId = "hackathons" | "contests" | "workshops" | "speakers";

export interface TopologyTrackSummary {
  index: number;
  id: EventTrackId;
  label: string;
  shortLabel: string;
  summary: string;
  eventCount: number;
  exampleSlug: string;
  exampleTitle: string;
  eventSlugs: readonly string[];
}

export interface ChronicleFeaturedEvent {
  slug: string;
  title: string;
  date: string;
  formattedDate: string;
  description: string;
  speakers: readonly {
    name: string;
    role?: string;
    organization?: string;
  }[];
}

export interface ChronicleYearChapter {
  bayCode: string;
  academicYear: string;
  shortLabel: string;
  eventCount: number;
  featuredEvent: ChronicleFeaturedEvent;
  eventTitles: readonly { slug: string; title: string; formattedDate: string }[];
  href: string;
}

/** Deterministic mutually exclusive classification across all 25 documented chapter events. */
export function classifyEventTrack(tags: readonly string[]): EventTrackId {
  if (tags.includes("hackathon")) return "hackathons";
  if (tags.includes("contest") || tags.includes("quiz") || tags.includes("coding"))
    return "contests";
  if (tags.includes("workshop") || tags.includes("webinar")) return "workshops";
  return "speakers";
}

/** Builds the four programme domain summaries directly from authoritative Markdown records. */
export function buildTopologyTracks(events: readonly EventRecord[]): TopologyTrackSummary[] {
  const buckets: Record<EventTrackId, EventRecord[]> = {
    hackathons: [],
    contests: [],
    workshops: [],
    speakers: [],
  };

  for (const event of events) {
    buckets[classifyEventTrack(event.tags)].push(event);
  }

  return [
    {
      index: 0,
      id: "hackathons",
      label: "Hackathons",
      shortLabel: "Hackathons",
      summary:
        "Two-round campus and national engineering sprints solving real problem statements in teams.",
      eventCount: buckets.hackathons.length,
      exampleSlug: buckets.hackathons[0]?.slug ?? "",
      exampleTitle: buckets.hackathons[0]?.title ?? "",
      eventSlugs: buckets.hackathons.map(({ slug }) => slug),
    },
    {
      index: 1,
      id: "contests",
      label: "Coding Contests",
      shortLabel: "Contests",
      summary:
        "Algorithmic challenges, app development, ideathons, quizzes, and competitive design rounds.",
      eventCount: buckets.contests.length,
      exampleSlug: buckets.contests[0]?.slug ?? "",
      exampleTitle: buckets.contests[0]?.title ?? "",
      eventSlugs: buckets.contests.map(({ slug }) => slug),
    },
    {
      index: 2,
      id: "workshops",
      label: "Workshops & Webinars",
      shortLabel: "Workshops",
      summary:
        "Hands-on technical sessions and webinars covering cloud infrastructure, data, and algorithms.",
      eventCount: buckets.workshops.length,
      exampleSlug: buckets.workshops[0]?.slug ?? "",
      exampleTitle: buckets.workshops[0]?.title ?? "",
      eventSlugs: buckets.workshops.map(({ slug }) => slug),
    },
    {
      index: 3,
      id: "speakers",
      label: "ACM Speaker Programmes",
      shortLabel: "Speaker Talks",
      summary:
        "Distinguished Speaker, Eminent Speaker talks, and chapter meets connecting students with researchers.",
      eventCount: buckets.speakers.length,
      exampleSlug: buckets.speakers[0]?.slug ?? "",
      exampleTitle: buckets.speakers[0]?.title ?? "",
      eventSlugs: buckets.speakers.map(({ slug }) => slug),
    },
  ];
}

function shortAcademicYear(academicYear: string): string {
  const parts = academicYear.split("-");
  const start = parts[0] ?? academicYear;
  const end = parts[1]?.slice(-2) ?? "";
  return end ? `${start}–${end}` : academicYear;
}

/** Derives chronological Sanctum chapters (`2019-2020` -> `2025-2026`) solely from verified events. */
export function buildChronicleChapters(
  events: readonly EventRecord[],
  academicYearsNewestFirst: readonly string[],
): ChronicleYearChapter[] {
  const chronological = [...academicYearsNewestFirst].reverse();
  const chapters: ChronicleYearChapter[] = [];

  chronological.forEach((academicYear, idx) => {
    const matching = events.filter((event) => event.academicYear === academicYear);
    const featured = matching[0];
    if (!featured) return;

    chapters.push({
      bayCode: String(idx + 1).padStart(2, "0"),
      academicYear,
      shortLabel: shortAcademicYear(academicYear),
      eventCount: matching.length,
      featuredEvent: {
        slug: featured.slug,
        title: featured.title,
        date: featured.date,
        formattedDate: formatDate(featured.date),
        description: featured.description,
        speakers: featured.speakers,
      },
      eventTitles: matching.map((item) => ({
        slug: item.slug,
        title: item.title,
        formattedDate: formatDate(item.date),
      })),
      href: `/events/year/${academicYear}/`,
    });
  });

  return chapters;
}
