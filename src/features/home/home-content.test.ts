import { describe, expect, it } from "vitest";
import { firstSentence } from "@/features/home/home-content";

describe("firstSentence", () => {
  it("extracts the opening sentence while stripping markdown links", () => {
    expect(
      firstSentence("Founded by [VRET](https://example.org) in 1956. It serves students."),
    ).toBe("Founded by VRET in 1956.");
  });

  it("does not split prematurely on titles, initials, or domains", () => {
    expect(firstSentence("Dr. S. Raman spoke at acm.org today. Next session follows.")).toBe(
      "Dr. S. Raman spoke at acm.org today.",
    );
    expect(firstSentence("Tracks cover e.g. systems and AI. Join the chapter.")).toBe(
      "Tracks cover e.g. systems and AI.",
    );
  });

  it("returns empty string for blank input and full text without terminal period", () => {
    expect(firstSentence("\n\n  ")).toBe("");
    expect(firstSentence("Single clause without a stop")).toBe("Single clause without a stop");
  });
});
