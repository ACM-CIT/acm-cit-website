import { createHash } from "node:crypto";
import {
  lstatSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  realpathSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { unzipSync, zipSync } from "fflate";

const REPOSITORY_ROOT = path.resolve(import.meta.dirname, "..");
const DEFAULT_OUT_DIRECTORY = path.join(REPOSITORY_ROOT, "out");
const DEFAULT_RELEASE_DIRECTORY = path.join(REPOSITORY_ROOT, "release");
const PACKAGE_NAME = "acm-cit-website.zip";
const CHECKSUM_NAME = `${PACKAGE_NAME}.sha256`;
const MANIFEST_NAME = "release-manifest.json";
const INTERNAL_CHECKSUM_NAME = "SHA256SUMS";
const FIXED_MTIME = new Date(1980, 0, 1, 0, 0, 0);
const ALLOWED_EXTENSIONS = new Set([
  ".avif",
  ".css",
  ".gif",
  ".html",
  ".ico",
  ".jpeg",
  ".jpg",
  ".js",
  ".json",
  ".mp4",
  ".otf",
  ".pdf",
  ".png",
  ".svg",
  ".ttf",
  ".txt",
  ".vtt",
  ".webm",
  ".webmanifest",
  ".webp",
  ".woff",
  ".woff2",
  ".xml",
]);
const FORBIDDEN_SEGMENTS = new Set([
  ".agents",
  ".git",
  ".github",
  ".local-evidence",
  ".next",
  "coverage",
  "diagnostic",
  "diagnostics",
  "docs",
  "evidence",
  "legacy",
  "node_modules",
  "playwright-report",
  "public_html",
  "review-media",
  "raw-legacy",
  "release",
  "scripts",
  "src",
  "test-results",
  "tests",
]);

function ordinalCompare(left, right) {
  return left < right ? -1 : left > right ? 1 : 0;
}

function sha256(data) {
  return createHash("sha256").update(data).digest("hex");
}

function assertSafePackagePath(relativePath) {
  if ([MANIFEST_NAME, INTERNAL_CHECKSUM_NAME, CHECKSUM_NAME].includes(relativePath))
    throw new Error(`Forbidden verification metadata in the webroot: ${relativePath}.`);
  if (
    relativePath.length === 0 ||
    relativePath.startsWith("/") ||
    relativePath.includes("\\") ||
    relativePath.includes("\0")
  ) {
    throw new Error(`Unsafe release path: ${JSON.stringify(relativePath)}.`);
  }

  const segments = relativePath.split("/");
  if (segments.some((segment) => segment === "" || segment === "." || segment === "..")) {
    throw new Error(`Unsafe release path: ${relativePath}.`);
  }
  if (segments.some((segment) => FORBIDDEN_SEGMENTS.has(segment.toLowerCase()))) {
    throw new Error(`Forbidden source, development, or diagnostic path: ${relativePath}.`);
  }

  const baseName = segments.at(-1);
  const lowerBaseName = baseName.toLowerCase();
  if (relativePath === MANIFEST_NAME || relativePath === INTERNAL_CHECKSUM_NAME) {
    throw new Error(`Export may not provide reserved package metadata: ${relativePath}.`);
  }
  if (baseName.startsWith(".") && relativePath !== ".htaccess") {
    throw new Error(`Unexpected hidden file in export: ${relativePath}.`);
  }
  if (
    lowerBaseName === ".env" ||
    lowerBaseName.startsWith(".env.") ||
    /(?:^|[-_.])(?:credential|password|secret|token)(?:[-_.]|$)/i.test(baseName) ||
    /\.(?:bak|crt|key|log|map|md|pem|pfx|p12|php|ps1|sh|ts|tsx|yaml|yml|zip)$/i.test(baseName)
  ) {
    throw new Error(`Forbidden secret, source, archive, or diagnostic file: ${relativePath}.`);
  }
  if (
    relativePath !== ".htaccess" &&
    !ALLOWED_EXTENSIONS.has(path.posix.extname(relativePath).toLowerCase())
  ) {
    throw new Error(`Unexpected release file type: ${relativePath}.`);
  }
}

export function collectExportFiles(outDirectory) {
  const root = path.resolve(outDirectory);
  const rootStat = lstatSync(root);
  if (!rootStat.isDirectory() || rootStat.isSymbolicLink()) {
    throw new Error(`Static export root must be a real directory: ${root}.`);
  }
  const canonicalRoot = realpathSync(root);
  const files = [];

  function visit(directory, relativeDirectory = "") {
    for (const entry of readdirSync(directory, { withFileTypes: true }).sort((left, right) =>
      ordinalCompare(left.name, right.name),
    )) {
      const relativePath = relativeDirectory ? `${relativeDirectory}/${entry.name}` : entry.name;
      const absolutePath = path.join(directory, entry.name);
      const stat = lstatSync(absolutePath);

      if (stat.isSymbolicLink()) {
        throw new Error(`Symbolic links are forbidden in release input: ${relativePath}.`);
      }
      if (stat.isDirectory()) {
        visit(absolutePath, relativePath);
        continue;
      }
      if (!stat.isFile()) {
        throw new Error(`Non-file release input is forbidden: ${relativePath}.`);
      }

      assertSafePackagePath(relativePath);
      const canonicalPath = realpathSync(absolutePath);
      if (!canonicalPath.startsWith(`${canonicalRoot}${path.sep}`)) {
        throw new Error(`Release input escapes the export root: ${relativePath}.`);
      }
      const data = readFileSync(absolutePath);
      files.push({ path: relativePath, data, size: data.length, sha256: sha256(data) });
    }
  }

  visit(root);
  files.sort((left, right) => ordinalCompare(left.path, right.path));
  if (!files.some((file) => file.path === ".htaccess")) {
    throw new Error("Static export is missing required hidden file .htaccess.");
  }
  if (!files.some((file) => file.path === "index.html")) {
    throw new Error("Static export is missing required index.html.");
  }
  return files;
}

function manifestBytes(files) {
  return Buffer.from(
    `${JSON.stringify(
      {
        schemaVersion: 1,
        source: "Next.js static export (out/)",
        files: files.map(({ path: filePath, size, sha256: fileSha256 }) => ({
          path: filePath,
          size,
          sha256: fileSha256,
        })),
      },
      null,
      2,
    )}\n`,
  );
}

function checksumBytes(entries) {
  return Buffer.from(
    `${entries
      .map(({ path: filePath, data }) => ({ path: filePath, sha256: sha256(data) }))
      .sort((left, right) => ordinalCompare(left.path, right.path))
      .map((entry) => `${entry.sha256}  ${entry.path}`)
      .join("\n")}\n`,
  );
}

function zipEntries(entries) {
  const zippable = {};
  for (const entry of [...entries].sort((left, right) => ordinalCompare(left.path, right.path))) {
    zippable[entry.path] = [
      new Uint8Array(entry.data),
      { mtime: FIXED_MTIME, os: 3, attrs: 0o644 << 16 },
    ];
  }
  return zipSync(zippable, { level: 9, mtime: FIXED_MTIME, os: 3, attrs: 0o644 << 16 });
}

export function verifyReleasePackage({
  outDirectory = DEFAULT_OUT_DIRECTORY,
  releaseDirectory = DEFAULT_RELEASE_DIRECTORY,
} = {}) {
  const packagePath = path.join(releaseDirectory, PACKAGE_NAME);
  const checksumPath = path.join(releaseDirectory, CHECKSUM_NAME);
  const packageBytes = readFileSync(packagePath);
  const packageSha256 = sha256(packageBytes);
  const expectedExternalChecksum = `${packageSha256}  ${PACKAGE_NAME}\n`;
  if (readFileSync(checksumPath, "utf8") !== expectedExternalChecksum) {
    throw new Error("External release package checksum does not match the ZIP bytes.");
  }

  const expectedFiles = collectExportFiles(outDirectory);
  const archive = unzipSync(new Uint8Array(packageBytes));
  const archivePaths = Object.keys(archive).sort(ordinalCompare);
  for (const archivePath of archivePaths) assertSafePackagePath(archivePath);

  const manifestPath = path.join(releaseDirectory, MANIFEST_NAME);
  const inventoryPath = path.join(releaseDirectory, INTERNAL_CHECKSUM_NAME);
  const expectedManifest = manifestBytes(expectedFiles);
  if (!readFileSync(manifestPath).equals(expectedManifest)) {
    throw new Error("Detached release manifest does not exactly match the static export.");
  }
  if (!readFileSync(inventoryPath).equals(checksumBytes(expectedFiles))) {
    throw new Error("Detached SHA256SUMS does not exactly match the static export.");
  }
  if (JSON.stringify(archivePaths) !== JSON.stringify(expectedFiles.map((file) => file.path))) {
    throw new Error("Release ZIP paths do not exactly match the deployable export.");
  }
  for (const file of expectedFiles) {
    const packagedData = archive[file.path];
    if (
      !packagedData ||
      packagedData.length !== file.size ||
      sha256(packagedData) !== file.sha256
    ) {
      throw new Error(`Packaged file does not match export: ${file.path}.`);
    }
  }

  return { packagePath, checksumPath, packageSha256, fileCount: expectedFiles.length };
}

export function createReleasePackage({
  outDirectory = DEFAULT_OUT_DIRECTORY,
  releaseDirectory = DEFAULT_RELEASE_DIRECTORY,
} = {}) {
  const files = collectExportFiles(outDirectory);
  const packageBytes = zipEntries(files);

  mkdirSync(releaseDirectory, { recursive: true });
  const packagePath = path.join(releaseDirectory, PACKAGE_NAME);
  const checksumPath = path.join(releaseDirectory, CHECKSUM_NAME);
  writeFileSync(packagePath, packageBytes);
  writeFileSync(path.join(releaseDirectory, MANIFEST_NAME), manifestBytes(files));
  writeFileSync(path.join(releaseDirectory, INTERNAL_CHECKSUM_NAME), checksumBytes(files));
  writeFileSync(checksumPath, `${sha256(packageBytes)}  ${PACKAGE_NAME}\n`);

  return verifyReleasePackage({ outDirectory, releaseDirectory });
}

function runCli() {
  const verifyOnly = process.argv.slice(2).includes("--verify");
  const result = verifyOnly ? verifyReleasePackage() : createReleasePackage();
  console.log(
    `${verifyOnly ? "Verified" : "Created and verified"} ${result.packagePath}: ${result.fileCount} export files, SHA-256 ${result.packageSha256}.`,
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    runCli();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
