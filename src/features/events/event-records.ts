import { parseFrontmatter } from "@/lib/frontmatter";
import type { DatePrecision, EventRecord, EventSpeaker } from "@/features/events/types";

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const RELATIVE_EVENT_PATH = /^(\d{4})\/([a-z0-9]+(?:-[a-z0-9]+)*)\.md$/;
const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const ISO_MONTH_PATTERN = /^(\d{4})-(0[1-9]|1[0-2])$/;
const ACADEMIC_YEAR_PATTERN = /^(\d{4})-(\d{4})$/;
const EVENT_KEYS = new Set([
  "title",
  "date",
  "academicYear",
  "slug",
  "description",
  "speakers",
  "tags",
]);
const SPEAKER_KEYS = new Set(["name", "role", "organization"]);

function fail(source: string, message: string): never {
  throw new Error(`Invalid event record ${source}: ${message}`);
}

function assertExactKeys(
  record: Record<string, unknown>,
  allowed: ReadonlySet<string>,
  source: string,
  label: string,
): void {
  const unexpected = Object.keys(record).filter((key) => !allowed.has(key));
  if (unexpected.length > 0) {
    fail(
      source,
      `${label} has unexpected field${unexpected.length === 1 ? "" : "s"} "${unexpected.join('", "')}".`,
    );
  }
}

function requireString(record: Record<string, unknown>, key: string, source: string): string {
  const value = record[key];
  if (typeof value !== "string" || value.trim() === "") {
    fail(source, `"${key}" must be a non-empty string.`);
  }
  return value.trim();
}

function optionalString(
  record: Record<string, unknown>,
  key: string,
  source: string,
): string | undefined {
  const value = record[key];
  if (value === undefined) return undefined;
  if (typeof value !== "string" || value.trim() === "") {
    fail(source, `"${key}" must be a non-empty string when present.`);
  }
  return value.trim();
}

function isValidIsoDate(value: string): boolean {
  const match = ISO_DATE_PATTERN.exec(value);
  if (!match) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value);
}

/** Accepts YYYY-MM-DD, or YYYY-MM when the source states only the month. Never adds precision. */
function parseDate(value: string, source: string): DatePrecision {
  if (isValidIsoDate(value)) return "day";
  if (ISO_MONTH_PATTERN.test(value)) return "month";
  return fail(source, `date "${value}" must be a valid YYYY-MM-DD or YYYY-MM date.`);
}

/** Academic year "YYYY-YYYY" with consecutive years, containing the event's calendar year. */
function parseAcademicYear(value: string, date: string, source: string): string {
  const match = ACADEMIC_YEAR_PATTERN.exec(value);
  const start = Number(match?.[1]);
  if (!match || Number(match[2]) !== start + 1) {
    fail(source, `academicYear "${value}" must be consecutive years such as "2019-2020".`);
  }
  const calendarYear = Number(date.slice(0, 4));
  if (calendarYear !== start && calendarYear !== start + 1) {
    fail(source, `date ${date} is outside academic year ${value}.`);
  }
  return value;
}

/** Sort key for academic years: the starting calendar year. */
function academicYearStart(academicYear: string): number {
  return Number(academicYear.slice(0, 4));
}

function parseSpeakers(value: unknown, source: string): EventSpeaker[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) fail(source, '"speakers" must be a list.');
  return value.map((entry: unknown, index) => {
    if (typeof entry !== "object" || entry === null || Array.isArray(entry)) {
      fail(source, `speaker ${index + 1} must be an object.`);
    }
    const speaker = entry as Record<string, unknown>;
    assertExactKeys(speaker, SPEAKER_KEYS, source, `speaker ${index + 1}`);
    const name = requireString(speaker, "name", source);
    const role = optionalString(speaker, "role", source);
    const organization = optionalString(speaker, "organization", source);
    return { name, ...(role ? { role } : {}), ...(organization ? { organization } : {}) };
  });
}

function parseTags(value: unknown, source: string): string[] {
  if (value === undefined) return [];
  if (
    !Array.isArray(value) ||
    !value.every((tag) => typeof tag === "string" && tag.trim() !== "")
  ) {
    fail(source, '"tags" must be a list of non-empty strings.');
  }
  return value.map((tag) => tag.trim());
}

/**
 * Parses and validates one event Markdown file.
 * `relativePath` is exactly `{year}/{slug}.md`, relative to the events content directory.
 */
export function parseEventRecord(fileContents: string, relativePath: string): EventRecord {
  const source = relativePath;
  const pathMatch = RELATIVE_EVENT_PATH.exec(relativePath);
  if (!pathMatch) {
    fail(source, 'path must be exactly "{year}/{lowercase-kebab-slug}.md".');
  }

  const { data, body } = parseFrontmatter(fileContents, `event record ${source}`);
  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    fail(source, "frontmatter must be a mapping.");
  }
  const record = data as Record<string, unknown>;
  assertExactKeys(record, EVENT_KEYS, source, "frontmatter");

  const slug = requireString(record, "slug", source);
  if (!SLUG_PATTERN.test(slug)) fail(source, `slug "${slug}" must be lowercase kebab-case.`);

  const date = requireString(record, "date", source);
  const datePrecision = parseDate(date, source);
  const calendarYear = date.slice(0, 4);
  const academicYear = parseAcademicYear(
    requireString(record, "academicYear", source),
    date,
    source,
  );

  const [, directory, pathSlug] = pathMatch;
  if (pathSlug !== slug) fail(source, `file name must be "${slug}.md".`);
  if (directory !== calendarYear) fail(source, `file must be in the "${calendarYear}" directory.`);

  return {
    slug,
    title: requireString(record, "title", source),
    date,
    datePrecision,
    academicYear,
    description: requireString(record, "description", source),
    speakers: parseSpeakers(record.speakers, source),
    tags: parseTags(record.tags, source),
    body,
  };
}

/** Newest first; ties broken by slug for a stable order. */
export function sortEventsNewestFirst(events: readonly EventRecord[]): EventRecord[] {
  return [...events].sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
}

/** Throws if two events share a slug. Slugs must be unique across all years. */
export function assertUniqueSlugs(events: readonly EventRecord[]): void {
  const seen = new Set<string>();
  for (const event of events) {
    if (seen.has(event.slug)) throw new Error(`Duplicate event slug "${event.slug}".`);
    seen.add(event.slug);
  }
}

/** Distinct academic years, newest first. */
export function getAcademicYears(events: readonly EventRecord[]): string[] {
  return [...new Set(events.map((event) => event.academicYear))].sort(
    (a, b) => academicYearStart(b) - academicYearStart(a),
  );
}
