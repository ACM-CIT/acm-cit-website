import { describe, expect, it } from "vitest";
import {
  assertUniqueSlugs,
  getArchiveYears,
  parseEventRecord,
  sortEventsNewestFirst,
} from "@/features/events/event-records";
import type { EventRecord } from "@/features/events/types";

function eventSource(fields: string, body = "Body text."): string {
  return `---\n${fields}\n---\n\n${body}\n`;
}

const VALID_FIELDS = [
  'title: "Code Clash"',
  'date: "2024-05-14"',
  "slug: code-clash-2024",
  'description: "A coding contest."',
  "speakers:",
  '  - name: "Dr. Example"',
  '    organization: "Example Institute"',
  "tags:",
  "  - contest",
].join("\n");

function record(slug: string, date: string): EventRecord {
  return {
    slug,
    date,
    year: Number(date.slice(0, 4)),
    title: slug,
    description: "",
    speakers: [],
    tags: [],
    body: "",
  };
}

describe("parseEventRecord", () => {
  it("parses a valid record", () => {
    const event = parseEventRecord(eventSource(VALID_FIELDS), "2024/code-clash-2024.md");
    expect(event).toEqual({
      slug: "code-clash-2024",
      title: "Code Clash",
      date: "2024-05-14",
      year: 2024,
      description: "A coding contest.",
      speakers: [{ name: "Dr. Example", organization: "Example Institute" }],
      tags: ["contest"],
      body: "Body text.",
    });
  });

  it("rejects a file in the wrong year directory", () => {
    expect(() => parseEventRecord(eventSource(VALID_FIELDS), "2023/code-clash-2024.md")).toThrow(
      /"2024" directory/,
    );
  });

  it("rejects a file name that does not match the slug", () => {
    expect(() => parseEventRecord(eventSource(VALID_FIELDS), "2024/code-clash.md")).toThrow(
      /file name/,
    );
  });

  it("rejects an impossible calendar date", () => {
    const fields = VALID_FIELDS.replace("2024-05-14", "2024-02-30");
    expect(() => parseEventRecord(eventSource(fields), "2024/code-clash-2024.md")).toThrow(/date/);
  });

  it("rejects a slug that is not kebab-case", () => {
    const fields = VALID_FIELDS.replace("slug: code-clash-2024", "slug: Code_Clash");
    expect(() => parseEventRecord(eventSource(fields), "2024/Code_Clash.md")).toThrow(/kebab-case/);
  });

  it("rejects a missing title", () => {
    const fields = VALID_FIELDS.replace('title: "Code Clash"\n', "");
    expect(() => parseEventRecord(eventSource(fields), "2024/code-clash-2024.md")).toThrow(
      /"title"/,
    );
  });

  it("rejects a file without frontmatter", () => {
    expect(() => parseEventRecord("No frontmatter", "2024/code-clash-2024.md")).toThrow(
      /frontmatter/,
    );
  });
});

describe("sortEventsNewestFirst", () => {
  it("orders by date descending and breaks ties by slug", () => {
    const sorted = sortEventsNewestFirst([
      record("b-event", "2024-05-10"),
      record("old-event", "2019-09-06"),
      record("a-event", "2024-05-10"),
      record("new-event", "2026-01-02"),
    ]);
    expect(sorted.map((event) => event.slug)).toEqual([
      "new-event",
      "a-event",
      "b-event",
      "old-event",
    ]);
  });
});

describe("assertUniqueSlugs", () => {
  it("throws on a duplicate slug across years", () => {
    expect(() =>
      assertUniqueSlugs([record("quest", "2024-05-10"), record("quest", "2025-09-17")]),
    ).toThrow(/Duplicate event slug "quest"/);
  });
});

describe("getArchiveYears", () => {
  it("returns distinct years, newest first", () => {
    expect(
      getArchiveYears([
        record("a", "2019-09-06"),
        record("b", "2024-05-10"),
        record("c", "2024-10-24"),
      ]),
    ).toEqual([2024, 2019]);
  });
});
