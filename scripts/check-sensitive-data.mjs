import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, lstatSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const REPOSITORY_ROOT = path.resolve(import.meta.dirname, "..");
const GENERATED_DIRECTORIES = new Set([
  ".next",
  "out",
  "build",
  "coverage",
  "release",
  "node_modules",
  "playwright-report",
  "test-results",
  ".local-evidence",
  "public_html",
]);
const PERSONAL_EMAIL = new RegExp(
  String.raw`\b[A-Z0-9._%+-]+@(?:gmail|yahoo|hotmail|outlook|icloud|protonmail|proton)\.[A-Z]{2,}\b`,
  "i",
);
const EMAIL_ADDRESS =
  /\b[A-Z0-9._%+-]+(?:@|%40|&#(?:0*64|x0*40);?|&commat;)([A-Z0-9-]+(?:\.[A-Z0-9-]+)*\.[A-Z]{2,})\b/gi;
const LICENSE_NOTICE_PATH = "public/third-party-notices.txt";
const LICENSE_NOTICE_SHA256 = "50538bb8eeb25835a11c5619104b9acf6d66d263320155e32efc83290f149439";
const INDIAN_PHONE = /\b(?:\+?91[\s.-]?)?[6-9]\d{4}[\s.-]?\d{5}\b/;
const PRIVATE_KEY = /-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----/;
const CREDENTIAL_ASSIGNMENT =
  /\b(?:password|passwd|secret|api[_-]?key|access[_-]?token|client[_-]?secret)\s*[:=]\s*["'][^"'\r\n]{4,}["']/i;
const RAW_CREDENTIALS = [
  /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{60,})\b/,
  /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/,
  /\bxox[baprs]-[A-Za-z0-9-]{20,}\b/,
  /\b(?:npm_[A-Za-z0-9]{36}|glpat-[A-Za-z0-9_-]{20,})\b/,
  /\b(?:sk|rk)_live_[A-Za-z0-9]{20,}\b/,
  /\bsk-proj-[A-Za-z0-9_-]{40,}\b/,
  /\beyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{20,}\b/,
];

function pathViolations(fileName) {
  const normalized = fileName.replaceAll("\\", "/");
  const parts = normalized.split("/");
  const baseName = parts.at(-1) ?? "";
  const violations = [];

  if (parts.some((part) => GENERATED_DIRECTORIES.has(part))) {
    violations.push("committed generated artifact");
  }
  if ((baseName === ".env" || baseName.startsWith(".env.")) && baseName !== ".env.example") {
    violations.push("forbidden environment file");
  }
  if (/\.(?:pem|key|p12|pfx)$/i.test(baseName)) {
    violations.push("forbidden key or certificate file");
  }
  return violations;
}

function requiresInstitutionalEmail(fileName) {
  return (
    fileName.startsWith("public/") ||
    fileName === "docs/migration-manifest.json" ||
    (fileName.startsWith("src/") && !/\.(?:test|spec)\.[cm]?[jt]sx?$/.test(fileName))
  );
}

function contentViolations(contents, fileName) {
  const violations = [];
  // The reviewed ISC text includes its author's published copyright contact.
  // A byte change re-enables normal contact checks for the complete notice.
  const reviewedNotice =
    fileName === LICENSE_NOTICE_PATH &&
    createHash("sha256").update(contents.replaceAll("\r\n", "\n")).digest("hex") ===
      LICENSE_NOTICE_SHA256;
  const contactContents = reviewedNotice
    ? contents.replace(/^Copyright Eemeli Aro <[^>]+>/m, "Copyright Eemeli Aro")
    : contents;
  if (PRIVATE_KEY.test(contents)) violations.push("private-key block");
  if (CREDENTIAL_ASSIGNMENT.test(contents)) violations.push("credential assignment");
  if (RAW_CREDENTIALS.some((pattern) => pattern.test(contents)))
    violations.push("raw credential format");
  if (PERSONAL_EMAIL.test(contactContents)) violations.push("personal email address");
  if (
    requiresInstitutionalEmail(fileName) &&
    [...contactContents.matchAll(EMAIL_ADDRESS)].some(
      (match) => match[1].toLowerCase() !== "cit.edu.in",
    )
  ) {
    violations.push("unauthorized email domain in publishable or migration content");
  }
  if (INDIAN_PHONE.test(contents)) violations.push("Indian phone number");
  return violations;
}

function listIndexEntries(repositoryRoot) {
  const records = execFileSync("git", ["-C", repositoryRoot, "ls-files", "--stage", "-z"], {
    encoding: "utf8",
  })
    .split("\0")
    .filter(Boolean);

  return records.map((record) => {
    const separator = record.indexOf("\t");
    const metadata = record.slice(0, separator).split(" ");
    if (separator < 0 || metadata.length !== 3) {
      throw new Error("Could not parse a NUL-delimited Git index record.");
    }
    return {
      objectId: metadata[1],
      stage: metadata[2],
      fileName: record.slice(separator + 1),
    };
  });
}

function inspectTextBuffer(buffer, fileName, location, violations) {
  if (buffer.includes(0)) return false;
  const contents = buffer.toString("utf8");
  for (const reason of contentViolations(contents, fileName)) {
    violations.push(`${fileName} (${location}): ${reason}`);
  }
  return true;
}

function scanIndex(repositoryRoot) {
  const entries = listIndexEntries(repositoryRoot);
  const violations = [];
  const fileNames = new Set();
  let textBlobCount = 0;

  for (const entry of entries) {
    fileNames.add(entry.fileName);
    for (const reason of pathViolations(entry.fileName)) {
      violations.push(`${entry.fileName} (index): ${reason}`);
    }
    const buffer = execFileSync("git", ["-C", repositoryRoot, "cat-file", "blob", entry.objectId], {
      encoding: "buffer",
      maxBuffer: 10 * 1024 * 1024,
    });
    if (
      inspectTextBuffer(
        buffer,
        entry.fileName,
        `index${entry.stage === "0" ? "" : ` stage ${entry.stage}`}`,
        violations,
      )
    ) {
      textBlobCount += 1;
    }
  }

  return { entries, fileNames, textBlobCount, violations };
}

function scanWorkingTree(repositoryRoot, fileNames) {
  const violations = [];
  let textFileCount = 0;
  const untrackedFiles = execFileSync(
    "git",
    ["-C", repositoryRoot, "ls-files", "--others", "--exclude-standard", "-z"],
    { encoding: "utf8" },
  )
    .split("\0")
    .filter(Boolean);
  fileNames = new Set([...fileNames, ...untrackedFiles]);

  for (const fileName of fileNames) {
    for (const reason of pathViolations(fileName))
      violations.push(fileName + " (working tree): " + reason);
    const filePath = path.join(repositoryRoot, fileName);
    if (!existsSync(filePath) || !lstatSync(filePath).isFile()) continue;
    const buffer = readFileSync(filePath);
    if (inspectTextBuffer(buffer, fileName, "working tree", violations)) {
      textFileCount += 1;
    }
  }

  return { textFileCount, violations };
}

function runSelfTests() {
  // Assemble inert sentinels so the scanner never encounters a complete token in its own source.
  const probes = [
    ["private key", `-----BEGIN ${"PRIVATE"} KEY-----`, "private-key block"],
    ["credential", `api_${"key"}="example-value"`, "credential assignment"],
    ["personal email", `student${"@"}gmail.com`, "personal email address"],
    [
      "changed third-party notice",
      ["sample", "student.example"].join("@"),
      "unauthorized email domain",
      LICENSE_NOTICE_PATH,
    ],
    ["phone", `+${"91"} ${["98765", "43210"].join(" ")}`, "Indian phone number"],
    ["GitHub token", ["ghp_", "Z".repeat(36)].join(""), "raw credential format"],
    ["AWS access identifier", ["AKIA", "Z".repeat(16)].join(""), "raw credential format"],
    ["npm token", ["npm_", "Z".repeat(36)].join(""), "raw credential format"],
    ["live payment key", ["sk_", "live_", "Z".repeat(24)].join(""), "raw credential format"],
    [
      "signed token",
      [`eyJ${"Z".repeat(12)}`, `eyJ${"Z".repeat(12)}`, "Z".repeat(24)].join("."),
      "raw credential format",
    ],
    [
      "unauthorized contact",
      ["sample", "student.example"].join("@"),
      "unauthorized email domain",
      "src/content/about/sample.md",
    ],
    [
      "encoded unauthorized contact",
      ["mailto:sample", "student.example"].join("%40"),
      "unauthorized email domain",
      "public/sample.html",
    ],
  ];
  for (const [name, contents, expected, fileName = "scripts/probe.txt"] of probes) {
    if (
      !contentViolations(contents, fileName).some((violation) => violation.startsWith(expected))
    ) {
      throw new Error(`Sensitive-data self-test failed: ${name}.`);
    }
  }
  if (
    contentViolations("security policy discusses passwords and secret handling", "SECURITY.md")
      .length !== 0
  ) {
    throw new Error("Sensitive-data self-test failed: security prose false positive.");
  }
  if (contentViolations("chapter@cit.edu.in", "src/content/about/sample.md").length !== 0) {
    throw new Error("Sensitive-data self-test failed: institutional email false positive.");
  }

  const temporaryRoot = path.resolve(tmpdir());
  const probePrefix = "acm-sensitive-data-";
  const probeRepository = mkdtempSync(path.join(temporaryRoot, probePrefix));
  try {
    execFileSync("git", ["-C", probeRepository, "init", "--quiet"]);
    const probePath = path.join(probeRepository, "probe.txt");
    writeFileSync(probePath, `api_${"key"}="staged-example-value"`);
    execFileSync("git", ["-C", probeRepository, "add", "--", "probe.txt"]);
    writeFileSync(probePath, "clean working-tree copy");

    const indexResult = scanIndex(probeRepository);
    const workingResult = scanWorkingTree(probeRepository, indexResult.fileNames);
    if (!indexResult.violations.some((message) => message.includes("credential assignment"))) {
      throw new Error("Sensitive-data self-test failed: staged index divergence was not detected.");
    }
    if (workingResult.violations.length !== 0) {
      throw new Error("Sensitive-data self-test failed: clean working-tree divergence probe.");
    }
    writeFileSync(path.join(probeRepository, "untracked.txt"), "api_" + 'key="untracked-example"');
    const untrackedResult = scanWorkingTree(probeRepository, indexResult.fileNames);
    if (!untrackedResult.violations.some((message) => message.startsWith("untracked.txt"))) {
      throw new Error("Sensitive-data self-test failed: untracked candidate was not checked.");
    }
  } finally {
    if (
      path.dirname(probeRepository) !== temporaryRoot ||
      !path.basename(probeRepository).startsWith(probePrefix)
    ) {
      throw new Error("Refusing to remove a path outside the scanner's temporary directory.");
    }
    rmSync(probeRepository, { recursive: true, force: true });
  }

  return probes.length + 4;
}

const selfTestCount = runSelfTests();
const indexResult = scanIndex(REPOSITORY_ROOT);
const workingResult = scanWorkingTree(REPOSITORY_ROOT, indexResult.fileNames);
const violations = [...indexResult.violations, ...workingResult.violations];

if (violations.length > 0) {
  console.error("Sensitive-data violations:");
  for (const violation of violations) console.error(`  - ${violation}`);
  process.exitCode = 1;
} else {
  console.log(
    `Sensitive-data check passed: ${indexResult.fileNames.size} index files (${indexResult.textBlobCount} text blobs), ${workingResult.textFileCount} working-tree text copies and ${selfTestCount} regression probes checked.`,
  );
}
