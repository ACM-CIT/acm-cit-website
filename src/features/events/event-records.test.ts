import { describe, expect, it } from "vitest";
import {
  assertUniqueSlugs,
  getAcademicYears,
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
  'academicYear: "2023-2024"',
  "slug: code-clash-2024",
  'description: "A coding contest."',
  "speakers:",
  '  - name: "Dr. Example"',
  '    organization: "Example Institute"',
  "tags:",
  "  - contest",
].join("\n");

function record(slug: string, date: string, academicYear = "2023-2024"): EventRecord {
  return {
    slug,
    date,
    datePrecision: "day",
    academicYear,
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
      datePrecision: "day",
      academicYear: "2023-2024",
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
    expect(() => parseEventRecord(eventSource(fields), "2024/code-clash-2024.md")).toThrow(
      /kebab-case/,
    );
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

  it("rejects traversal and nonconforming relative paths", () => {
    expect(() => parseEventRecord(eventSource(VALID_FIELDS), "../2024/code-clash-2024.md")).toThrow(
      /path must be exactly/,
    );
    expect(() => parseEventRecord(eventSource(VALID_FIELDS), "2024\\code-clash-2024.md")).toThrow(
      /path must be exactly/,
    );
  });

  it("rejects unexpected frontmatter and speaker fields", () => {
    expect(() =>
      parseEventRecord(eventSource(`${VALID_FIELDS}\nunapproved: true`), "2024/code-clash-2024.md"),
    ).toThrow(/unexpected field "unapproved"/);
    expect(() =>
      parseEventRecord(
        eventSource(VALID_FIELDS.replace('    organization: "Example Institute"', "    phone: 1")),
        "2024/code-clash-2024.md",
      ),
    ).toThrow(/unexpected field "phone"/);
  });

  it("rejects wrong optional field types", () => {
    expect(() =>
      parseEventRecord(
        eventSource(VALID_FIELDS.replace('    organization: "Example Institute"', "    role: 42")),
        "2024/code-clash-2024.md",
      ),
    ).toThrow(/"role" must be a non-empty string/);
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

describe("getAcademicYears", () => {
  it("returns distinct academic years, newest first", () => {
    expect(
      getAcademicYears([
        record("a", "2019-09-06", "2019-2020"),
        record("b", "2020-02-20", "2019-2020"),
        record("c", "2024-10-24", "2024-2025"),
        record("d", "2025-02-13", "2024-2025"),
      ]),
    ).toEqual(["2024-2025", "2019-2020"]);
  });
});

describe("academic-year membership", () => {
  const path = "2020/hour-of-code-2020.md";
  const fields = (academicYear: string, date = "2020-02-20") =>
    [
      'title: "Hour of Code"',
      `date: "${date}"`,
      `academicYear: "${academicYear}"`,
      "slug: hour-of-code-2020",
      'description: "A contest."',
    ].join("\n");

  it("keeps a spring event in the academic year that started the previous calendar year", () => {
    const event = parseEventRecord(eventSource(fields("2019-2020")), path);
    expect(event.academicYear).toBe("2019-2020");
    expect(event.date).toBe("2020-02-20");
  });

  it("rejects non-consecutive academic years", () => {
    expect(() => parseEventRecord(eventSource(fields("2019-2021")), path)).toThrow(
      /consecutive years/,
    );
  });

  it("rejects an academic year that does not contain the event date", () => {
    expect(() => parseEventRecord(eventSource(fields("2021-2022")), path)).toThrow(
      /outside academic year/,
    );
  });

  it("requires academicYear", () => {
    const withoutYear = fields("2019-2020").replace('academicYear: "2019-2020"\n', "");
    expect(() => parseEventRecord(eventSource(withoutYear), path)).toThrow(/"academicYear"/);
  });
});

describe("date precision", () => {
  const fields = (date: string) =>
    [
      'title: "Prayatna"',
      `date: "${date}"`,
      'academicYear: "2024-2025"',
      "slug: prayatna-2025",
      'description: "A hackathon."',
    ].join("\n");

  it("accepts a month-only date without inventing a day", () => {
    const event = parseEventRecord(eventSource(fields("2025-02")), "2025/prayatna-2025.md");
    expect(event.date).toBe("2025-02");
    expect(event.datePrecision).toBe("month");
  });

  it("marks full dates as day precision", () => {
    const event = parseEventRecord(eventSource(fields("2025-02-13")), "2025/prayatna-2025.md");
    expect(event.datePrecision).toBe("day");
  });

  it("rejects an invalid month", () => {
    expect(() => parseEventRecord(eventSource(fields("2025-13")), "2025/prayatna-2025.md")).toThrow(
      /YYYY-MM/,
    );
  });
});
