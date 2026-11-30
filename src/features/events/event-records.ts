import { parseFrontmatter } from "@/lib/frontmatter";
import type { EventRecord, EventSpeaker } from "@/features/events/types";

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

function fail(source: string, message: string): never {
  throw new Error(`Invalid event record ${source}: ${message}`);
}

function requireString(record: Record<string, unknown>, key: string, source: string): string {
  const value = record[key];
  if (typeof value !== "string" || value.trim() === "") {
    fail(source, `"${key}" must be a non-empty string.`);
  }
  return value.trim();
}

function isValidIsoDate(value: string): boolean {
  const match = ISO_DATE_PATTERN.exec(value);
  if (!match) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value);
}

function parseSpeakers(value: unknown, source: string): EventSpeaker[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) fail(source, '"speakers" must be a list.');
  return value.map((entry: unknown, index) => {
    if (typeof entry !== "object" || entry === null) {
      fail(source, `speaker ${index + 1} must be an object.`);
    }
    const speaker = entry as Record<string, unknown>;
    const name = requireString(speaker, "name", source);
    const role = typeof speaker.role === "string" ? speaker.role.trim() : undefined;
    const organization =
      typeof speaker.organization === "string" ? speaker.organization.trim() : undefined;
    return { name, ...(role ? { role } : {}), ...(organization ? { organization } : {}) };
  });
}

function parseTags(value: unknown, source: string): string[] {
  if (value === undefined) return [];
  if (!Array.isArray(value) || !value.every((tag) => typeof tag === "string" && tag !== "")) {
    fail(source, '"tags" must be a list of non-empty strings.');
  }
  return value as string[];
}

/**
 * Parses and validates one event Markdown file.
 * `relativePath` is `{year}/{slug}.md`, relative to the events content directory.
 */
export function parseEventRecord(fileContents: string, relativePath: string): EventRecord {
  const source = relativePath;
  const { data, body } = parseFrontmatter(fileContents);
  if (typeof data !== "object" || data === null) fail(source, "frontmatter must be a mapping.");
  const record = data as Record<string, unknown>;

  const slug = requireString(record, "slug", source);
  if (!SLUG_PATTERN.test(slug)) fail(source, `slug "${slug}" must be lowercase kebab-case.`);

  const date = requireString(record, "date", source);
  if (!isValidIsoDate(date)) fail(source, `date "${date}" must be a valid YYYY-MM-DD date.`);
  const year = Number(date.slice(0, 4));

  const [directory, fileName] = relativePath.split(/[\\/]/);
  if (fileName !== `${slug}.md`) fail(source, `file name must be "${slug}.md".`);
  if (directory !== String(year)) fail(source, `file must be in the "${year}" directory.`);

  return {
    slug,
    title: requireString(record, "title", source),
    date,
    year,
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

/** Distinct event years, newest first. */
export function getArchiveYears(events: readonly EventRecord[]): number[] {
  return [...new Set(events.map((event) => event.year))].sort((a, b) => b - a);
}
