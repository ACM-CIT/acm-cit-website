import { describe, expect, it } from "vitest";
import {
  getAllEvents,
  getEventBySlug,
  getEventYears,
  getEventsByYear,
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

  it("generates one archive page per year that has events", () => {
    const years = getEventYears();
    expect(years).toEqual([...new Set(events.map((event) => event.year))].sort((a, b) => b - a));
    const archived = years.flatMap((year) => getEventsByYear(year));
    expect(archived).toHaveLength(events.length);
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
