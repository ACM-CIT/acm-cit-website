import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import manifest from "../docs/migration-manifest.json";
import {
  classifyLegacyAssetPath,
  collectLegacyAssetReferences,
} from "../scripts/check-legacy-assets.mjs";
import { getAllEvents } from "@/features/events/get-events";

const EVIDENCE_LABELS = new Set([
  "FACT",
  "INFERENCE",
  "UNKNOWN",
  "RISK",
  "DECISION REQUIRED",
  "VERIFICATION REQUIRED",
]);
const ASSET_DISPOSITIONS = new Set(["preserve", "replace", "retire", "authorization-required"]);

function expectUnique(values: string[]): void {
  expect(new Set(values).size).toBe(values.length);
}

function eventEvidence(slug: string) {
  const event = manifest.events.find((candidate) => candidate.slug === slug);
  expect(event).toBeDefined();
  return event!;
}

describe("migration manifest events", () => {
  it("matches the complete content-derived event set and fields", () => {
    const contentEvents = getAllEvents();
    const manifestEvents = [...manifest.events].sort((left, right) =>
      left.slug.localeCompare(right.slug),
    );
    const expectedEvents = [...contentEvents]
      .sort((left, right) => left.slug.localeCompare(right.slug))
      .map(({ slug, title, date, academicYear, description, speakers }) => ({
        slug,
        title,
        date,
        academicYear,
        description,
        speakers,
      }));

    expect(
      manifestEvents.map(({ slug, title, date, academicYear, description, speakers }) => ({
        slug,
        title,
        date,
        academicYear,
        description,
        speakers,
      })),
    ).toEqual(expectedEvents);
    expect(manifestEvents).toHaveLength(contentEvents.length);
  });

  it("uses unique slugs, content paths, canonical routes, and labelled evidence", () => {
    expectUnique(manifest.events.map((event) => event.slug));
    expectUnique(manifest.events.map((event) => event.contentPath));
    expectUnique(manifest.events.map((event) => event.canonicalDestination));

    for (const event of manifest.events) {
      expect(event.classification).toBe("MIGRATE");
      expect(event.contentPath).toMatch(
        new RegExp(`^src/content/events/\\d{4}/${event.slug}\\.md$`),
      );
      expect(event.canonicalDestination).toBe(`/events/${event.slug}/`);
      expect(event.sourcePaths.length).toBeGreaterThan(0);
      expect(event.evidenceLabels).toContain("FACT");
      for (const label of event.evidenceLabels) expect(EVIDENCE_LABELS.has(label)).toBe(true);
    }
  });

  it("records the reconciled conflicts without changing supported dates", () => {
    expect(eventEvidence("aws-workshop-2019")).toMatchObject({
      date: "2019-08-08",
      evidenceLabels: ["FACT", "RISK"],
    });
    expect(eventEvidence("aws-workshop-2019").evidence).toMatch(/13 September.*copies/i);

    expect(eventEvidence("hour-of-code-contest-2020")).toMatchObject({
      date: "2020-02-20",
      evidenceLabels: ["FACT", "RISK"],
    });
    expect(eventEvidence("problem-solving-real-world-applications-2020")).toMatchObject({
      date: "2020-02-27",
      evidenceLabels: ["FACT", "RISK"],
    });

    expect(eventEvidence("prayatna-2025")).toMatchObject({
      date: "2025-02-13",
      evidenceLabels: ["FACT", "RISK"],
    });
    expect(eventEvidence("resume-building-contest-2019")).toMatchObject({
      academicYear: "2019-2020",
      evidenceLabels: ["FACT", "INFERENCE"],
    });
    expect(eventEvidence("hackblitz-2026")).toMatchObject({
      date: "2026-01-02",
      evidenceLabels: ["FACT", "RISK"],
    });
    expect(eventEvidence("hackblitz-2026").evidence).toMatch(/9 January 2026/);
  });
});

describe("migration manifest entry points", () => {
  const entrySources = manifest.entries.flatMap((entry) => entry.sourcePaths);
  const fileEntries = manifest.entries.filter((entry) =>
    entry.sourcePaths[0]?.match(/\.(?:html|php)$/),
  );

  it("assigns one action to every scoped legacy entry point", () => {
    expect(fileEntries).toHaveLength(manifest.scope.legacyEntryFiles);
    expect(manifest.scope.additionalLegacyEndpoints).toEqual(["contactform/"]);
    expect(manifest.entries).toHaveLength(
      manifest.scope.legacyEntryFiles + manifest.scope.additionalLegacyEndpoints.length,
    );
    expectUnique(entrySources);

    for (const entry of manifest.entries) {
      expect(entry.sourcePaths).toHaveLength(1);
      expect(entry.evidenceLabels.length).toBeGreaterThan(0);
      for (const label of entry.evidenceLabels) expect(EVIDENCE_LABELS.has(label)).toBe(true);

      if (entry.urlAction === "redirect") {
        expect(entry.canonicalDestination).toMatch(/^\/.+\/$/);
      } else if (entry.urlAction === "serve-directly") {
        expect(entry).toMatchObject({ sourcePaths: ["index.html"], canonicalDestination: "/" });
      } else {
        expect(entry.urlAction).toBe("retire");
        expect(entry.canonicalDestination).toBeNull();
      }
    }
  });

  it("matches every redirect action to exactly one .htaccess rule", () => {
    const htaccess = readFileSync(path.join(process.cwd(), "public", ".htaccess"), "utf8");
    const rules = [...htaccess.matchAll(/^RedirectMatch 301 (\S+) (\S+)$/gm)].map((match) => ({
      source: match[1]!,
      destination: match[2]!,
    }));
    const redirects = manifest.entries.filter((entry) => entry.urlAction === "redirect");

    expect(rules).toHaveLength(redirects.length);
    expectUnique(rules.map((rule) => rule.source));
    for (const entry of redirects) {
      const sourcePath = entry.sourcePaths[0]!;
      const expectedSource = `^/${sourcePath.replaceAll(".", "\\.")}$`;
      expect(rules).toContainEqual({
        source: expectedSource,
        destination: entry.canonicalDestination,
      });
    }
  });
});

describe("migration manifest asset URLs", () => {
  it("gives every local image and PDF URL one safe explicit disposition", () => {
    const entrySources = new Set(manifest.entries.flatMap((entry) => entry.sourcePaths));
    expectUnique(manifest.assets.map((asset) => asset.url));

    for (const asset of manifest.assets) {
      expect(asset.url).toMatch(/^\/.+\.(?:avif|gif|jpe?g|png|svg|webp|pdf)$/i);
      expect(ASSET_DISPOSITIONS.has(asset.disposition)).toBe(true);
      expect(asset.sourcePaths.length).toBeGreaterThan(0);
      for (const sourcePath of asset.sourcePaths) expect(entrySources.has(sourcePath)).toBe(true);
      for (const label of asset.evidenceLabels) expect(EVIDENCE_LABELS.has(label)).toBe(true);

      if (asset.legacyStatus === "missing" || asset.legacyStatus === "case-mismatch") {
        expect(asset.disposition).toBe("retire");
        expect(asset.evidenceLabels).toContain("RISK");
      } else {
        expect(asset.legacyStatus).toBe("present");
        expect(["replace", "authorization-required", "preserve"]).toContain(asset.disposition);
      }
    }
  });

  it("keeps differently cased references and their source pages separate", () => {
    const assets = collectLegacyAssetReferences([
      { sourcePath: "half_yearly.html", markup: '<img src="img/example.JPG">' },
      {
        sourcePath: "nested/gallery.html",
        markup: `<a href="../img/example.jpg#photo"><div style="background:url('../img/example.jpg')"></div>`,
      },
    ]);
    expect([...assets]).toEqual([
      ["/img/example.JPG", new Set(["half_yearly.html"])],
      ["/img/example.jpg", new Set(["nested/gallery.html"])],
    ]);

    const filePaths = new Set(["/img/example.jpg"]);
    expect(classifyLegacyAssetPath("/img/example.JPG", filePaths)).toEqual({
      legacyStatus: "case-mismatch",
      caseMatches: ["/img/example.jpg"],
    });
    expect(classifyLegacyAssetPath("/img/example.jpg", filePaths)).toEqual({
      legacyStatus: "present",
    });
    expect(classifyLegacyAssetPath("/img/absent.jpg", filePaths)).toEqual({
      legacyStatus: "missing",
    });
  });

  it("records exact paths and sources for the five observed case mismatches", () => {
    const caseMismatches = manifest.assets.filter(
      (asset) => asset.legacyStatus === "case-mismatch",
    );
    expect(caseMismatches).toHaveLength(5);
    for (const [url, sourcePath, diskPath] of [
      ["/img/event-1.jpg", "index.html", "/img/event-1.JPG"],
      ["/img/event-3.jpg", "index.html", "/img/event-3.JPG"],
      ...[1, 2, 3].map((number) => [
        `/img/event-coding-w${number}.JPG`,
        "half_yearly.html",
        `/img/event-coding-w${number}.jpg`,
      ]),
    ]) {
      expect(caseMismatches.find((asset) => asset.url === url)).toMatchObject({
        sourcePaths: [sourcePath],
        caseMatches: [diskPath],
        evidenceLabels: ["FACT", "RISK", "VERIFICATION REQUIRED"],
      });
    }

    for (const number of [1, 2, 3]) {
      expect(
        manifest.assets.find((asset) => asset.url === `/img/event-coding-w${number}.jpg`),
      ).toMatchObject({
        legacyStatus: "present",
        disposition: "authorization-required",
        sourcePaths: [
          ...(number === 1 ? ["2_event.html"] : []),
          "aws_workshop.html",
          "coding_event.html",
          "coding_none.html",
        ],
      });
    }
  });
});
