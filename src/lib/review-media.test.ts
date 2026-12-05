import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getReviewPhotos, validateApprovedImage } from "@/lib/review-media";

const originalManifest = process.env.ACM_REVIEW_MEDIA_MANIFEST;

afterEach(() => {
  if (originalManifest === undefined) {
    delete process.env.ACM_REVIEW_MEDIA_MANIFEST;
  } else {
    process.env.ACM_REVIEW_MEDIA_MANIFEST = originalManifest;
  }
  vi.restoreAllMocks();
});

describe("local review media manifest", () => {
  it("preserves explicit media classification", () => {
    const directory = mkdtempSync(path.join(tmpdir(), "acm-review-media-"));
    const manifestPath = path.join(directory, "manifest.json");
    writeFileSync(
      manifestPath,
      JSON.stringify({
        "event/example": [
          {
            src: "/images/review-media/example.webp",
            smallSrc: "/images/review-media/example-small.webp",
            smallWidth: 420,
            width: 800,
            height: 600,
            alt: "An event photograph.",
            mediaKind: "photograph",
          },
        ],
      }),
    );

    try {
      process.env.ACM_REVIEW_MEDIA_MANIFEST = manifestPath;
      expect(getReviewPhotos("event/example")[0]?.mediaKind).toBe("photograph");
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  it("rejects images without a media classification", () => {
    const directory = mkdtempSync(path.join(tmpdir(), "acm-review-media-"));
    const manifestPath = path.join(directory, "manifest.json");
    writeFileSync(
      manifestPath,
      JSON.stringify({
        "event/example": [
          {
            src: "/images/review-media/example.webp",
            width: 800,
            height: 600,
            alt: "An event image.",
          },
        ],
      }),
    );

    try {
      process.env.ACM_REVIEW_MEDIA_MANIFEST = manifestPath;
      expect(() => getReviewPhotos("event/example")).toThrow(
        "Invalid local review media: event/example",
      );
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  it("rejects a thumbnail without its actual width", () => {
    const directory = mkdtempSync(path.join(tmpdir(), "acm-review-media-"));
    const manifestPath = path.join(directory, "manifest.json");
    writeFileSync(
      manifestPath,
      JSON.stringify({
        "event/example": [
          {
            src: "/images/review-media/example.webp",
            smallSrc: "/images/review-media/example-small.webp",
            width: 800,
            height: 600,
            alt: "An event photograph.",
            mediaKind: "photograph",
          },
        ],
      }),
    );

    try {
      process.env.ACM_REVIEW_MEDIA_MANIFEST = manifestPath;
      expect(() => getReviewPhotos("event/example")).toThrow(
        "Invalid local review media: event/example",
      );
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });
});

it("accepts only approved derivatives and omits internal approval metadata from image output", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "acm-approved-media-"));
  const bytes = Buffer.from("fixture");
  const src = "/images/approved/example.webp";
  const media = {
    src,
    width: 800,
    height: 500,
    alt: "Event photo",
    mediaKind: "photograph" as const,
    approvalRef: "approved fixture",
    sha256: createHash("sha256").update(bytes).digest("hex"),
  };
  try {
    mkdirSync(path.join(dir, "images", "approved"), { recursive: true });
    writeFileSync(path.join(dir, src.slice(1)), bytes);
    expect(validateApprovedImage(media, dir)).not.toHaveProperty("approvalRef");
    expect(() => validateApprovedImage({ ...media, approvalRef: "" }, dir)).toThrow();
    expect(() =>
      validateApprovedImage({ ...media, src: "/images/review-media/example.webp" }, dir),
    ).toThrow();
    expect(() => validateApprovedImage({ ...media, sha256: "0".repeat(64) }, dir)).toThrow();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
