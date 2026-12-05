import { createHash } from "node:crypto";
import { existsSync, lstatSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";

export function verifyPublishedMedia(outDirectory, manifest) {
  const registered = new Map();
  for (const assets of Object.values(manifest)) {
    for (const item of assets) {
      if (!item.approvalRef?.trim())
        throw new Error("Published media requires an approval reference");
      for (const [url, expected] of [
        [item.src, item.sha256],
        [item.smallSrc, item.smallSha256],
        [item.coverSrc, item.coverSha256],
        [item.video?.src, item.video?.sha256],
        [item.video?.captions, item.video?.captionsSha256],
      ]) {
        if (url === undefined && expected === undefined) continue;
        if (
          !/^\/images\/approved\/[a-z0-9-]+\.(?:webp|mp4|webm|vtt)$/.test(url) ||
          !/^[a-f0-9]{64}$/.test(expected)
        )
          throw new Error("Invalid published media registration");
        const filename = path.basename(url);
        if (registered.has(filename) && registered.get(filename) !== expected)
          throw new Error("Inconsistent published media checksum for " + filename);
        registered.set(filename, expected);
      }
    }
  }

  const directory = path.join(outDirectory, "images", "approved");
  const contents = existsSync(directory) ? readdirSync(directory, { withFileTypes: true }) : [];
  if (contents.length !== registered.size)
    throw new Error("Published media does not match the registered inventory");
  for (const file of contents) {
    const target = path.join(directory, file.name);
    if (!file.isFile() || !lstatSync(target).isFile())
      throw new Error("Invalid published media file");
    const actual = createHash("sha256").update(readFileSync(target)).digest("hex");
    if (actual !== registered.get(file.name))
      throw new Error("Unregistered or altered published media " + file.name);
  }
  return registered.size;
}
