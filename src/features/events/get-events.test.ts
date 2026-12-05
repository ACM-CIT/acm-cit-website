import { describe, expect, it } from "vitest";
import {
  getAllEvents,
  getEventAcademicYears,
  getEventBySlug,
  getEventsByAcademicYear,
} from "@/features/events/get-events";

// Validates the real content in src/content/events. A malformed record fails here before the build.
describe("event content", () => {
  const events = getAllEvents();

  it("loads every event record", () => {
    expect(events.length).toBeGreaterThan(0);
  });

  it("has globally unique slugs", () => {
    const slugs = events.map((event) => event.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("is ordered newest first", () => {
    const dates = events.map((event) => event.date);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  it("assigns every event to exactly one academic-year archive", () => {
    const archived = getEventAcademicYears().flatMap((year) => getEventsByAcademicYear(year));
    expect(archived).toHaveLength(events.length);
    expect(new Set(archived.map((event) => event.slug)).size).toBe(events.length);
  });

  it("preserves the legacy academic-year grouping of the seven annual listings", () => {
    expect(getEventAcademicYears()).toEqual([
      "2025-2026",
      "2024-2025",
      "2023-2024",
      "2022-2023",
      "2021-2022",
      "2020-2021",
      "2019-2020",
    ]);
    // Spring events stay in the academic year that started the previous calendar year.
    expect(getEventBySlug("eminent-speaker-program-2020")?.academicYear).toBe("2019-2020");
    expect(getEventBySlug("hackblitz-2026")?.academicYear).toBe("2025-2026");
    expect(getEventBySlug("hour-of-coding-2023")?.academicYear).toBe("2022-2023");
  });

  it("finds events by slug", () => {
    const first = events[0];
    expect(first).toBeDefined();
    expect(getEventBySlug(first!.slug)).toBe(first);
    expect(getEventBySlug("does-not-exist")).toBeUndefined();
  });

  it("contains no personal phone numbers or personal email addresses", () => {
    const personalData = /(\+91[\s-]?)?[6-9]\d{4}\s?\d{5}|@(gmail|yahoo|hotmail|outlook)\./i;
    for (const event of events) {
      expect(JSON.stringify(event), event.slug).not.toMatch(personalData);
    }
  });
});
