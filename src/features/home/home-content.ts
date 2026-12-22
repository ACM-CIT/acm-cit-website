import type {
  ActivityTrackSummary,
  HomeEventSummary,
  HomeYearSummary,
  InstitutionalPillar,
  MonumentStratumSummary,
} from "@/features/home/types";
import { formatDate } from "@/lib/format-date";

interface AboutSectionSource {
  id: string;
  title: string;
  body: string;
}

type EventSource = Pick<
  HomeEventSummary,
  "slug" | "title" | "date" | "academicYear" | "description" | "tags" | "speakers"
>;

function stripMarkdownLinks(text: string): string {
  return text.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").trim();
}

export function firstSentence(markdown: string): string {
  const first = markdown
    .split(/\n\s*\n/)
    .map((paragraph) => stripMarkdownLinks(paragraph))
    .find(Boolean);
  if (!first) return "";
  const abbrevPattern = /\b(?:Dr|Prof|Mr|Mrs|Ms|St|Jr|Sr|e\.g|i\.e|vs|etc|No|Fig|Dept)$/i;
  let start = 0;
  while (start < first.length) {
    const dot = first.indexOf(".", start);
    if (dot === -1) return first;
    const before = first.slice(0, dot);
    const nextChar = first[dot + 1] ?? "";
    const isWhitespaceOrEnd = nextChar === "" || /\s/.test(nextChar);
    const isSingleInitial = /(?:^|[\s(])[A-Z]$/.test(before);
    const isAbbrev = abbrevPattern.test(before);
    if (isWhitespaceOrEnd && !isSingleInitial && !isAbbrev) {
      return first.slice(0, dot + 1).trim();
    }
    start = dot + 1;
  }
  return first;
}

function buildInstitutionalPillars(sections: readonly AboutSectionSource[]): InstitutionalPillar[] {
  return sections.map((section) => ({
    id: section.id,
    title: section.title,
    summary: firstSentence(section.body),
  }));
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
  aboutSections: readonly AboutSectionSource[],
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
      summary: "Team engineering sprints on real problem statements.",
      eventCount: byTrack.hackathons.length,
      exampleSlug: byTrack.hackathons[0]?.slug ?? "hackblitz-2026",
      exampleTitle: byTrack.hackathons[0]?.title ?? "HackBlitz '26",
    },
    {
      id: "contests",
      label: "Coding Contests",
      summary:
        "Algorithmic challenges, app development, ideathons, quizzes, and competitive rounds.",
      eventCount: byTrack.contests.length,
      exampleSlug: byTrack.contests[0]?.slug ?? "code-challengers-2025",
      exampleTitle: byTrack.contests[0]?.title ?? "Code Challengers",
    },
    {
      id: "workshops",
      label: "Workshops & Webinars",
      summary: "Hands-on labs in cloud, data and algorithms.",
      eventCount: byTrack.workshops.length,
      exampleSlug: byTrack.workshops[0]?.slug ?? "aws-workshop-2019",
      exampleTitle: byTrack.workshops[0]?.title ?? "AWS Workshop",
    },
    {
      id: "speakers",
      label: "ACM Speaker Programmes",
      summary: "Distinguished and Eminent Speaker talks.",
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
    institutionalPillars: buildInstitutionalPillars(aboutSections),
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
