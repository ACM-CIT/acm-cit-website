import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { unzipSync } from "fflate";
import { afterEach, describe, expect, it } from "vitest";
import {
  collectExportFiles,
  createReleasePackage,
  verifyReleasePackage,
} from "../scripts/package-release.mjs";

const testRoot = path.join(process.cwd(), ".local-evidence", "release-package-tests");
const fixtures: string[] = [];

function fixture() {
  mkdirSync(testRoot, { recursive: true });
  const root = mkdtempSync(path.join(testRoot, "fixture-"));
  fixtures.push(root);
  const outDirectory = path.join(root, "out");
  const releaseDirectory = path.join(root, "release");
  write(outDirectory, ".htaccess", "Options -Indexes\n");
  write(outDirectory, "index.html", "<!doctype html><title>Home</title>");
  write(outDirectory, "_next/static/chunks/app.js", "console.log('static');\n");
  write(outDirectory, "events/index.txt", "RSC payload");
  return { root, outDirectory, releaseDirectory };
}

function write(directory: string, relativePath: string, contents: string) {
  const filePath = path.join(directory, relativePath);
  mkdirSync(path.dirname(filePath), { recursive: true });
  writeFileSync(filePath, contents);
  return filePath;
}

function sha256(data: Buffer | Uint8Array) {
  return createHash("sha256").update(data).digest("hex");
}

afterEach(() => {
  for (const directory of fixtures.splice(0)) rmSync(directory, { recursive: true, force: true });
  rmSync(testRoot, { recursive: true, force: true });
});

describe("deterministic release packaging", () => {
  it("creates byte-identical verified ZIPs with hidden configuration and detached hashes", () => {
    const { outDirectory, releaseDirectory } = fixture();
    const first = createReleasePackage({ outDirectory, releaseDirectory });
    const firstBytes = readFileSync(first.packagePath);
    const second = createReleasePackage({ outDirectory, releaseDirectory });
    const secondBytes = readFileSync(second.packagePath);

    expect(secondBytes).toEqual(firstBytes);
    expect(second.packageSha256).toBe(first.packageSha256);
    expect(verifyReleasePackage({ outDirectory, releaseDirectory })).toEqual(second);

    const archive = unzipSync(new Uint8Array(secondBytes));
    const paths = Object.keys(archive).sort();
    expect(paths).toContain(".htaccess");
    expect(paths).not.toContain("release-manifest.json");
    expect(paths).not.toContain("SHA256SUMS");
    expect(paths).not.toContain("src/");

    const manifest = JSON.parse(
      readFileSync(path.join(releaseDirectory, "release-manifest.json"), "utf8"),
    );
    expect(manifest.files.map((file: { path: string }) => file.path)).toEqual([
      ".htaccess",
      "_next/static/chunks/app.js",
      "events/index.txt",
      "index.html",
    ]);
    for (const file of manifest.files) {
      expect(file.sha256).toBe(sha256(archive[file.path]!));
      expect(file.size).toBe(archive[file.path]!.length);
    }
  });

  it.each([
    "src/source.ts",
    ".env",
    "diagnostics/report.txt",
    "images/review-media/example.webp",
    "secret.json",
    "diagnostics/app.js.map",
    "archive.zip",
    "release-manifest.json",
    "SHA256SUMS",
  ])("rejects unexpected or sensitive export file %s", (relativePath) => {
    const { outDirectory } = fixture();
    write(outDirectory, relativePath, "forbidden");
    expect(() => collectExportFiles(outDirectory)).toThrow(/Forbidden|Unexpected/);
  });

  it("rejects symbolic links in the export", () => {
    const { root, outDirectory } = fixture();
    const target = path.join(root, "linked-target");
    mkdirSync(target);
    symlinkSync(target, path.join(outDirectory, "linked"), "junction");

    expect(() => collectExportFiles(outDirectory)).toThrow("Symbolic links are forbidden");
  });

  it("rejects an altered detached checksum inventory", () => {
    const { outDirectory, releaseDirectory } = fixture();
    createReleasePackage({ outDirectory, releaseDirectory });
    writeFileSync(path.join(releaseDirectory, "SHA256SUMS"), "unexpected hash");
    expect(() => verifyReleasePackage({ outDirectory, releaseDirectory })).toThrow(
      "Detached SHA256SUMS",
    );
  });

  it("detects package tampering through the external checksum", () => {
    const { outDirectory, releaseDirectory } = fixture();
    const result = createReleasePackage({ outDirectory, releaseDirectory });
    writeFileSync(result.checksumPath, `${"0".repeat(64)}  acm-cit-website.zip\n`);

    expect(() => verifyReleasePackage({ outDirectory, releaseDirectory })).toThrow(
      "External release package checksum",
    );
  });
});
