import { execFileSync } from "node:child_process";
import { existsSync, lstatSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const REPOSITORY_ROOT = path.resolve(import.meta.dirname, "..");
const GENERATED_DIRECTORIES = new Set([
  ".next",
  "out",
  "build",
  "coverage",
  "release",
  "node_modules",
]);
const PERSONAL_EMAIL = new RegExp(
  String.raw`\b[A-Z0-9._%+-]+@(?:gmail|yahoo|hotmail|outlook)\.[A-Z]{2,}\b`,
  "i",
);
const INDIAN_PHONE = /\b(?:\+?91[\s.-]?)?[6-9]\d{4}[\s.-]?\d{5}\b/;
const PRIVATE_KEY = /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/;
const CREDENTIAL_ASSIGNMENT =
  /\b(?:password|passwd|secret|api[_-]?key|access[_-]?token|client[_-]?secret)\s*[:=]\s*["'][^"'\r\n]{4,}["']/i;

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

function contentViolations(contents) {
  const violations = [];
  if (PRIVATE_KEY.test(contents)) violations.push("private-key block");
  if (CREDENTIAL_ASSIGNMENT.test(contents)) violations.push("credential assignment");
  if (PERSONAL_EMAIL.test(contents)) violations.push("personal email address");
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

function inspectTextBuffer(buffer, label, violations) {
  if (buffer.includes(0)) return false;
  const contents = buffer.toString("utf8");
  for (const reason of contentViolations(contents)) violations.push(`${label}: ${reason}`);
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
        `${entry.fileName} (index${entry.stage === "0" ? "" : ` stage ${entry.stage}`})`,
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

  for (const fileName of fileNames) {
    const filePath = path.join(repositoryRoot, fileName);
    if (!existsSync(filePath) || !lstatSync(filePath).isFile()) continue;
    const buffer = readFileSync(filePath);
    if (inspectTextBuffer(buffer, `${fileName} (working tree)`, violations)) {
      textFileCount += 1;
    }
  }

  return { textFileCount, violations };
}

function runSelfTests() {
  const probes = [
    ["private key", `-----BEGIN ${"PRIVATE"} KEY-----`, "private-key block"],
    ["credential", `api_${"key"}="example-value"`, "credential assignment"],
    ["personal email", `student${"@"}gmail.com`, "personal email address"],
    ["phone", `+${"91"} ${["98765", "43210"].join(" ")}`, "Indian phone number"],
  ];
  for (const [name, contents, expected] of probes) {
    if (!contentViolations(contents).includes(expected)) {
      throw new Error(`Sensitive-data self-test failed: ${name}.`);
    }
  }
  if (contentViolations("security policy discusses passwords and secret handling").length !== 0) {
    throw new Error("Sensitive-data self-test failed: security prose false positive.");
  }
  if (contentViolations("chapter@cit.edu.in").length !== 0) {
    throw new Error("Sensitive-data self-test failed: institutional email false positive.");
  }

  const probeRepository = mkdtempSync(path.join(REPOSITORY_ROOT, ".sensitive-data-probe-"));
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
  } finally {
    rmSync(probeRepository, { recursive: true, force: true });
  }

  return probes.length + 3;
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
