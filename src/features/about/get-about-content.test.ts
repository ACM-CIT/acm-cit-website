import { describe, expect, it } from "vitest";
import { getAboutSections, parseAboutSection } from "@/features/about/get-about-content";

const VALID_SECTION = '---\ntitle: "ACM"\norder: 1\n---\nAbout ACM.';

describe("about content", () => {
  it("loads and validates every real section in declared order", () => {
    const sections = getAboutSections();
    expect(sections.length).toBeGreaterThan(0);
    expect(sections.map((section) => section.order)).toEqual(
      [...sections.map((section) => section.order)].sort((a, b) => a - b),
    );
    for (const section of sections) {
      expect(section.title).not.toBe("");
      expect(section.body).not.toBe("");
    }
  });

  it("rejects nonconforming paths and excess fields", () => {
    expect(() => parseAboutSection(VALID_SECTION, "../acm.md")).toThrow(/file name/);
    expect(() =>
      parseAboutSection(VALID_SECTION.replace("order: 1", "order: 1\nextra: true"), "acm.md"),
    ).toThrow(/unexpected field/);
  });

  it("requires exact title and order types", () => {
    expect(() =>
      parseAboutSection(VALID_SECTION.replace('title: "ACM"', "title: 42"), "acm.md"),
    ).toThrow(/"title"/);
    expect(() =>
      parseAboutSection(VALID_SECTION.replace("order: 1", "order: 1.5"), "acm.md"),
    ).toThrow(/"order"/);
  });
});
