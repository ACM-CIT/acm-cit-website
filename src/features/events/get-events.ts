import { lstatSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import {
  assertUniqueSlugs,
  getAcademicYears,
  parseEventRecord,
  sortEventsNewestFirst,
} from "@/features/events/event-records";
import type { EventRecord } from "@/features/events/types";

const EVENTS_DIRECTORY = path.join(process.cwd(), "src", "content", "events");
const YEAR_DIRECTORY = /^\d{4}$/;

let cachedEvents: EventRecord[] | undefined;

function fail(source: string, message: string): never {
  throw new Error(`Invalid event content ${source}: ${message}`);
}

function assertDirectory(filePath: string, source: string): void {
  const stats = lstatSync(filePath);
  if (stats.isSymbolicLink() || !stats.isDirectory()) {
    fail(source, "must be a regular directory and not a symbolic link.");
  }
}

function readEventFile(filePath: string, source: string): string {
  const stats = lstatSync(filePath);
  if (stats.isSymbolicLink() || !stats.isFile()) {
    fail(source, "must be a regular file and not a symbolic link.");
  }
  return readFileSync(filePath, "utf8");
}

function loadEvents(): EventRecord[] {
  assertDirectory(EVENTS_DIRECTORY, "src/content/events");
  const events: EventRecord[] = [];

  for (const yearEntry of readdirSync(EVENTS_DIRECTORY, { withFileTypes: true })) {
    const yearSource = `src/content/events/${yearEntry.name}`;
    if (!YEAR_DIRECTORY.test(yearEntry.name)) {
      fail(yearSource, "directory name must be a four-digit calendar year.");
    }
    const yearDirectory = path.join(EVENTS_DIRECTORY, yearEntry.name);
    assertDirectory(yearDirectory, yearSource);

    for (const fileEntry of readdirSync(yearDirectory, { withFileTypes: true })) {
      const relativePath = `${yearEntry.name}/${fileEntry.name}`;
      const source = `src/content/events/${relativePath}`;
      if (!fileEntry.name.endsWith(".md")) {
        fail(source, 'event content files must use the ".md" extension.');
      }
      const filePath = path.join(yearDirectory, fileEntry.name);
      events.push(parseEventRecord(readEventFile(filePath, source), relativePath));
    }
  }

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
