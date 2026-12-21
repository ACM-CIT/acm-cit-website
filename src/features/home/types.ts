export interface ActivityTrackSummary {
  id: "hackathons" | "contests" | "workshops" | "speakers";
  label: string;
  summary: string;
  eventCount: number;
  exampleSlug: string;
  exampleTitle: string;
}

export interface HomeEventSummary {
  slug: string;
  title: string;
  date: string;
  formattedDate: string;
  academicYear: string;
  description: string;
  tags: readonly string[];
  speakers: readonly {
    name: string;
    role?: string;
    organization?: string;
  }[];
}

export interface HomeYearSummary {
  academicYear: string;
  eventCount: number;
}

export interface MonumentStratumSummary {
  academicYear: string;
  shortLabel: string;
  eventCount: number;
  eventSlugs: readonly string[];
}

export interface ChapterAnnouncementItem {
  id: string;
  title: string;
  publishedDate: string;
  summary: string;
  href?: string;
  ctaLabel?: string;
}

export interface InstitutionalPillar {
  id: string;
  title: string;
  summary: string;
}

export interface HomeFacultySponsor {
  name: string;
  designation: string;
  role: string;
  email: string;
}
