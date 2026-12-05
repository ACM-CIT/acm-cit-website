import type {
  ActivityTrackSummary,
  HomeEventSummary,
  HomeYearSummary,
  MonumentStratumSummary,
} from "@/features/home/types";
import { formatDate } from "@/lib/format-date";

type EventSource = Pick<
  HomeEventSummary,
  "slug" | "title" | "date" | "academicYear" | "description" | "tags" | "speakers"
>;

function chapterExcerpt(markdown: string) {
  return markdown
    .split(/\n\s*\n/)
    .slice(0, 2)
    .map((paragraph) => paragraph.replace(/\[([^\]]+)\]\(https?:\/\/[^)]+\)/g, "$1").trim())
    .filter(Boolean);
}

function classifyTrack(tags: readonly string[]): ActivityTrackSummary["id"] {
  if (tags.includes("hackathon")) return "hackathons";
  if (tags.includes("contest") || tags.includes("quiz") || tags.includes("coding"))
    return "contests";
  if (tags.includes("workshop") || tags.includes("webinar")) return "workshops";
  return "speakers";
}

function shortYearLabel(academicYear: string): string {
  const parts = academicYear.split("-");
  const start = parts[0] ?? academicYear;
  const end = parts[1]?.slice(-2) ?? "";
  return end ? `${start}–${end}` : academicYear;
}

export function prepareHomeContent(
  allEvents: readonly EventSource[],
  years: readonly string[],
  chapterBody: string,
  spotlightSlug?: string,
) {
  const toFullSummary = (event: (typeof allEvents)[number]): HomeEventSummary => ({
    slug: event.slug,
    title: event.title,
    date: event.date,
    formattedDate: formatDate(event.date),
    academicYear: event.academicYear,
    description: event.description,
    tags: event.tags.slice(0, 3),
    speakers: event.speakers.map((s) => ({ name: s.name })),
  });

  const byTrack = {
    hackathons: allEvents.filter((e) => classifyTrack(e.tags) === "hackathons"),
    contests: allEvents.filter((e) => classifyTrack(e.tags) === "contests"),
    workshops: allEvents.filter((e) => classifyTrack(e.tags) === "workshops"),
    speakers: allEvents.filter((e) => classifyTrack(e.tags) === "speakers"),
  };

  const tracks: ActivityTrackSummary[] = [
    {
      id: "hackathons",
      label: "Hackathons",
      summary:
        "Two-round campus and national engineering sprints solving real problem statements in teams.",
      eventCount: byTrack.hackathons.length,
      exampleSlug: byTrack.hackathons[0]?.slug ?? "hackblitz-2026",
      exampleTitle: byTrack.hackathons[0]?.title ?? "HackBlitz '26",
    },
    {
      id: "contests",
      label: "Coding Contests",
      summary:
        "Algorithmic problem-solving challenges, reverse coding, quizzes, and competitive rounds.",
      eventCount: byTrack.contests.length,
      exampleSlug: byTrack.contests[0]?.slug ?? "code-challengers-2025",
      exampleTitle: byTrack.contests[0]?.title ?? "Code Challengers",
    },
    {
      id: "workshops",
      label: "Workshops & Webinars",
      summary:
        "Hands-on technical sessions and webinars covering cloud infrastructure, data, and algorithms.",
      eventCount: byTrack.workshops.length,
      exampleSlug: byTrack.workshops[0]?.slug ?? "aws-workshop-2019",
      exampleTitle: byTrack.workshops[0]?.title ?? "AWS Workshop",
    },
    {
      id: "speakers",
      label: "ACM Speaker Programmes",
      summary:
        "Distinguished Speaker, Eminent Speaker talks, and chapter meets connecting students with researchers.",
      eventCount: byTrack.speakers.length,
      exampleSlug: byTrack.speakers[0]?.slug ?? "algorithms-seminar-2025",
      exampleTitle: byTrack.speakers[0]?.title ?? "Seminar: Algorithms, What and Why",
    },
  ];

  const leadRecord = allEvents[0];
  const leadEvent = leadRecord ? toFullSummary(leadRecord) : null;
  const spotlightRecord = allEvents.find((event) => event.slug === spotlightSlug);
  const activitySpotlight = spotlightRecord ? toFullSummary(spotlightRecord) : null;
  const secondaryEvents = allEvents
    .filter((event) => event.slug !== leadRecord?.slug && event.slug !== spotlightRecord?.slug)
    .slice(0, 2)
    .map(toFullSummary);

  const yearSummaries: HomeYearSummary[] = years.map((academicYear) => ({
    academicYear,
    eventCount: allEvents.filter((event) => event.academicYear === academicYear).length,
  }));

  // Chronological oldest -> newest for stacking bottom base collar (2019-2020) to crown (2025-2026).
  const chronologicalYears = [...years].reverse();
  const monumentStrata: MonumentStratumSummary[] = chronologicalYears.map((academicYear) => {
    const matching = allEvents.filter((event) => event.academicYear === academicYear);
    return {
      academicYear,
      shortLabel: shortYearLabel(academicYear),
      eventCount: matching.length,
      eventSlugs: matching.map(({ slug }) => slug),
    };
  });

  const earliest = years[years.length - 1] ?? "2019-2020";
  const latest = years[0] ?? "2025-2026";
  const yearRangeLabel = `${earliest} through ${latest}`;

  return {
    chapterParagraphs: chapterExcerpt(chapterBody),
    tracks,
    leadEvent,
    activitySpotlight,
    secondaryEvents,
    yearSummaries,
    monumentStrata,
    totalEvents: allEvents.length,
    yearRangeLabel,
  };
}
