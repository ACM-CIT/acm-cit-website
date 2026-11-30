import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import {
  assertUniqueSlugs,
  getAcademicYears,
  parseEventRecord,
  sortEventsNewestFirst,
} from "@/features/events/event-records";
import type { EventRecord } from "@/features/events/types";

const EVENTS_DIRECTORY = path.join(process.cwd(), "src", "content", "events");

let cachedEvents: EventRecord[] | undefined;

function loadEvents(): EventRecord[] {
  const files = readdirSync(EVENTS_DIRECTORY, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".md"))
    .map((file) => file.split(path.sep).join("/"));

  const events = files.map((file) =>
    parseEventRecord(readFileSync(path.join(EVENTS_DIRECTORY, file), "utf8"), file),
  );
  assertUniqueSlugs(events);
  return sortEventsNewestFirst(events);
}

/** All events, newest first. Read once per build process. */
export function getAllEvents(): EventRecord[] {
  cachedEvents ??= loadEvents();
  return cachedEvents;
}

export function getEventBySlug(slug: string): EventRecord | undefined {
  return getAllEvents().find((event) => event.slug === slug);
}

export function getEventsByAcademicYear(academicYear: string): EventRecord[] {
  return getAllEvents().filter((event) => event.academicYear === academicYear);
}

/** Academic years that have events, newest first. Each one gets a /events/year/[year]/ page. */
export function getEventAcademicYears(): string[] {
  return getAcademicYears(getAllEvents());
}
