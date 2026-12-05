import { describe, expect, it } from "vitest";
import {
  buildChronicleChapters,
  buildTopologyTracks,
  classifyEventTrack,
} from "@/features/events/event-taxonomy";
import { getAllEvents, getEventAcademicYears } from "@/features/events/get-events";
import { buildTopologyConstellation } from "@/features/events/topology/geometry-topology";

describe("authoritative event taxonomy and chronicle derivation", () => {
  it("classifies all documented events into four exhaustive programme domains without duplication", () => {
    const events = getAllEvents();
    const tracks = buildTopologyTracks(events);

    expect(tracks).toHaveLength(4);
    const totalCategorized = tracks.reduce((sum, track) => sum + track.eventCount, 0);
    expect(totalCategorized).toBe(events.length);
    for (const track of tracks) {
      expect(track.eventCount).toBeGreaterThan(0);
      expect(track.exampleSlug).not.toBe("");
    }
    expect(classifyEventTrack(["quiz", "data-structures"])).toBe("contests");
    expect(classifyEventTrack(["meeting"])).toBe("speakers");
  });

  it("maps every emitted pickable instance to exactly one authoritative event slug", () => {
    const events = getAllEvents();
    const tracks = buildTopologyTracks(events);
    const constellation = buildTopologyConstellation(tracks);
    try {
      expect(constellation.nodes.map((node) => node.slug).sort()).toEqual(
        events.map((event) => event.slug).sort(),
      );
      for (const node of constellation.nodes) {
        expect(tracks[node.trackIndex]?.eventSlugs.includes(node.slug)).toBe(true);
      }
    } finally {
      constellation.dispose();
    }
  });

  it("builds chronological Sanctum chapters preserving exact verified event counts", () => {
    const events = getAllEvents();
    const years = getEventAcademicYears();
    const chapters = buildChronicleChapters(events, years);

    expect(chapters).toHaveLength(years.length);
    expect(chapters[0]?.academicYear).toBe("2019-2020");
    expect(chapters.at(-1)?.academicYear).toBe("2025-2026");
    expect(chapters.reduce((sum, ch) => sum + ch.eventCount, 0)).toBe(events.length);
  });
});
