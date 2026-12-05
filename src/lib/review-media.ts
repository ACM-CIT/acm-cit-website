import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import approvedManifest from "./approved-media.json";
import type { EventMedia, ReviewImage } from "@/lib/archive-preview";

/** Local review only. The normal static export has no manifest or review image payload. */
function readManifest(): Record<string, readonly ReviewImage[]> {
  const file = process.env.ACM_REVIEW_MEDIA_MANIFEST;
  if (!file) return {};
  const data = JSON.parse(readFileSync(file, "utf8")) as Record<string, readonly ReviewImage[]>;
  const validPath = (path: string) => /^\/images\/review-media\/[a-z0-9-]+\.webp$/.test(path);
  for (const [key, images] of Object.entries(data)) {
    if (
      !Array.isArray(images) ||
      !images.every(
        ({ src, smallSrc, smallWidth, width, height, alt, mediaKind, credit }) =>
          validPath(src) &&
          ((smallSrc === undefined && smallWidth === undefined) ||
            (typeof smallSrc === "string" &&
              validPath(smallSrc) &&
              Number.isInteger(smallWidth) &&
              smallWidth > 0 &&
              smallWidth < width)) &&
          Number.isInteger(width) &&
          Number.isInteger(height) &&
          width > 0 &&
          height > 0 &&
          typeof alt === "string" &&
          alt.length > 0 &&
          (mediaKind === "photograph" || mediaKind === "poster" || mediaKind === "graphic") &&
          (credit === undefined || (typeof credit === "string" && credit.length > 0)),
      )
    )
      throw new Error("Invalid local review media: " + key);
  }
  return Object.fromEntries(
    Object.entries(data).map(([key, images]) => [
      key,
      images.map((image) => ({
        ...image,
        credit: image.credit?.replace(/\blegacy archive\s*\([^)]+\)/i, "archive"),
      })),
    ]),
  );
}

export function getReviewPhotos(key: string): readonly ReviewImage[] {
  return readManifest()[key] ?? [];
}

interface ApprovedImage extends ReviewImage {
  approvalRef: string;
  sha256: string;
  smallSha256?: string;
  coverSha256?: string;
  sourceId?: string;
  sourceSha256?: string;
  video?: {
    src: string;
    captions?: string;
    sha256: string;
    captionsSha256?: string;
    silent?: true;
  };
}

export function validateApprovedImage(entry: ApprovedImage, publicDirectory: string): ReviewImage {
  const { approvalRef, sha256, smallSha256, coverSha256, sourceId, sourceSha256, video, ...image } =
    entry;
  const assetPath = /^\/images\/approved\/[a-z0-9-]+\.webp$/;
  const digest = /^[a-f0-9]{64}$/;
  const check = (url: string, expected: string, allowed = assetPath) => {
    if (!allowed.test(url) || !digest.test(expected))
      throw new Error("Invalid approved media path or checksum");
    const bytes = readFileSync(path.join(publicDirectory, url.slice(1)));
    if (createHash("sha256").update(bytes).digest("hex") !== expected) {
      throw new Error("Approved media checksum mismatch: " + url);
    }
  };
  if (
    typeof approvalRef !== "string" ||
    !approvalRef.trim() ||
    (sourceId !== undefined && !/^[a-z0-9-]+$/.test(sourceId)) ||
    (sourceSha256 !== undefined && !digest.test(sourceSha256)) ||
    typeof image.alt !== "string" ||
    !image.alt.trim() ||
    !Number.isInteger(image.width) ||
    image.width < 1 ||
    !Number.isInteger(image.height) ||
    image.height < 1 ||
    !["photograph", "poster", "graphic"].includes(image.mediaKind)
  )
    throw new Error("Invalid approved media record");
  check(image.src, sha256);
  if (
    image.smallSrc &&
    smallSha256 &&
    typeof image.smallWidth === "number" &&
    Number.isInteger(image.smallWidth) &&
    image.smallWidth > 0 &&
    image.smallWidth < image.width
  ) {
    check(image.smallSrc, smallSha256);
  } else if (
    image.smallSrc !== undefined ||
    smallSha256 !== undefined ||
    image.smallWidth !== undefined
  ) {
    throw new Error("Invalid approved media thumbnail");
  }
  if (
    image.coverSrc &&
    coverSha256 &&
    typeof image.coverWidth === "number" &&
    Number.isInteger(image.coverWidth) &&
    image.coverWidth > (image.smallWidth ?? 0) &&
    image.coverWidth < image.width
  ) {
    check(image.coverSrc, coverSha256);
  } else if (
    image.coverSrc !== undefined ||
    image.coverWidth !== undefined ||
    coverSha256 !== undefined
  ) {
    throw new Error("Invalid approved album cover");
  }
  if (!video) return image;
  check(video.src, video.sha256, /^\/images\/approved\/[a-z0-9-]+\.(?:mp4|webm)$/);
  if (video.captions && video.captionsSha256) {
    check(video.captions, video.captionsSha256, /^\/images\/approved\/[a-z0-9-]+\.vtt$/);
  } else if (!video.silent || video.captions !== undefined || video.captionsSha256 !== undefined) {
    throw new Error("Approved video requires captions or a verified silent track");
  }
  return { ...image, video: { src: video.src, captions: video.captions } };
}

const checkedMedia = new Map<string, readonly ReviewImage[]>();

export function getApprovedPhotos(key: string): readonly ReviewImage[] {
  const cached = checkedMedia.get(key);
  if (cached) return cached;
  const data = approvedManifest as Record<string, ApprovedImage[]>;
  const images = (data[key] ?? []).map((entry) =>
    validateApprovedImage(entry, path.join(process.cwd(), "public")),
  );
  checkedMedia.set(key, images);
  return images;
}

export function getPhotos(key: string): readonly ReviewImage[] {
  return [...getApprovedPhotos(key), ...getReviewPhotos(key)];
}

export function getEventMedia(slugs: readonly string[]): EventMedia {
  const data = readManifest();
  return Object.fromEntries(
    slugs.flatMap((slug) => {
      const key = "event/" + slug;
      const photos = [...getApprovedPhotos(key), ...(data[key] ?? [])];
      return photos?.length ? [[slug, photos]] : [];
    }),
  );
}
