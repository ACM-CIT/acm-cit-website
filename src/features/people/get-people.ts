import { lstatSync, readFileSync } from "node:fs";
import path from "node:path";
import type { FacultySponsor, OfficeBearer, PeopleDirectory } from "@/features/people/types";

const PEOPLE_FILE = path.join(process.cwd(), "src", "content", "people", "people.json");
const PEOPLE_SOURCE = "src/content/people/people.json";
const MAX_PEOPLE_DOCUMENT_BYTES = 64 * 1024;
const INSTITUTIONAL_EMAIL = /^[^\s@]+@cit\.edu\.in$/i;
const DIRECTORY_KEYS = new Set(["facultySponsors", "officeBearers"]);
const HISTORICAL_KEYS = new Set([...DIRECTORY_KEYS, "pastFacultySponsors"]);
const SPONSOR_KEYS = new Set(["name", "designation", "role", "email"]);
const OFFICE_KEYS = new Set(["term", "members"]);
const MEMBER_KEYS = new Set(["name", "programme", "role"]);

let cachedPeople: PeopleDirectory | undefined;

function fail(source: string, message: string): never {
  throw new Error(`Invalid people content ${source}: ${message}`);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function assertExactKeys(
  value: Record<string, unknown>,
  keys: ReadonlySet<string>,
  source: string,
): void {
  const unexpected = Object.keys(value).filter((key) => !keys.has(key));
  if (unexpected.length > 0) {
    fail(source, `unexpected field "${unexpected.join('", "')}".`);
  }
  const missing = [...keys].filter((key) => !(key in value));
  if (missing.length > 0) {
    fail(source, `missing field "${missing.join('", "')}".`);
  }
}

function requireString(value: Record<string, unknown>, key: string, source: string): string {
  const field = value[key];
  if (typeof field !== "string" || field.trim() === "") {
    fail(source, `"${key}" must be a non-empty string.`);
  }
  return field.trim();
}

function parseFacultySponsors(value: unknown, source: string): FacultySponsor[] {
  if (!Array.isArray(value)) fail(source, '"facultySponsors" must be a list.');
  return value.map((entry, index) => {
    const itemSource = `${source}.facultySponsors[${index}]`;
    if (!isRecord(entry)) fail(itemSource, "must be an object.");
    assertExactKeys(entry, SPONSOR_KEYS, itemSource);
    const email = requireString(entry, "email", itemSource);
    if (!INSTITUTIONAL_EMAIL.test(email)) {
      fail(itemSource, '"email" must be an institutional @cit.edu.in address.');
    }
    return {
      name: requireString(entry, "name", itemSource),
      designation: requireString(entry, "designation", itemSource),
      role: requireString(entry, "role", itemSource),
      email,
    };
  });
}

function parseMembers(value: unknown, source: string): OfficeBearer[] {
  if (!Array.isArray(value)) fail(source, '"members" must be a list.');
  return value.map((entry, index) => {
    const itemSource = `${source}.members[${index}]`;
    if (!isRecord(entry)) fail(itemSource, "must be an object.");
    assertExactKeys(entry, MEMBER_KEYS, itemSource);
    return {
      name: requireString(entry, "name", itemSource),
      programme: requireString(entry, "programme", itemSource),
      role: requireString(entry, "role", itemSource),
    };
  });
}

export function parsePeopleDirectory(sourceText: string, source = PEOPLE_SOURCE): PeopleDirectory {
  if (new TextEncoder().encode(sourceText).byteLength > MAX_PEOPLE_DOCUMENT_BYTES) {
    fail(source, `document exceeds ${MAX_PEOPLE_DOCUMENT_BYTES} bytes.`);
  }

  let value: unknown;
  try {
    value = JSON.parse(sourceText) as unknown;
  } catch (error) {
    fail(source, error instanceof Error ? `malformed JSON: ${error.message}` : "malformed JSON.");
  }
  if (!isRecord(value)) fail(source, "root must be an object.");
  assertExactKeys(value, "pastFacultySponsors" in value ? HISTORICAL_KEYS : DIRECTORY_KEYS, source);
  if (!isRecord(value.officeBearers)) fail(`${source}.officeBearers`, "must be an object.");
  assertExactKeys(value.officeBearers, OFFICE_KEYS, `${source}.officeBearers`);

  const term = value.officeBearers.term;
  if (term !== null && (typeof term !== "string" || term.trim() === "")) {
    fail(`${source}.officeBearers`, '"term" must be a non-empty string or null.');
  }

  return {
    facultySponsors: parseFacultySponsors(value.facultySponsors, source),
    ...("pastFacultySponsors" in value
      ? { pastFacultySponsors: parseFacultySponsors(value.pastFacultySponsors, source) }
      : {}),
    officeBearers: {
      term: typeof term === "string" ? term.trim() : null,
      members: parseMembers(value.officeBearers.members, `${source}.officeBearers`),
    },
  };
}

/** Returns the strictly validated people directory. */
export function getPeople(): PeopleDirectory {
  if (cachedPeople) return cachedPeople;
  const stats = lstatSync(PEOPLE_FILE);
  if (stats.isSymbolicLink() || !stats.isFile()) {
    fail(PEOPLE_SOURCE, "must be a regular file and not a symbolic link.");
  }
  cachedPeople = parsePeopleDirectory(readFileSync(PEOPLE_FILE, "utf8"));
  return cachedPeople;
}
