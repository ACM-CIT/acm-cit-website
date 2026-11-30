import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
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
  return probes.length + 2;
}

const selfTestCount = runSelfTests();
const trackedFiles = execFileSync(
  "git",
  ["-C", REPOSITORY_ROOT, "ls-files", "--cached", "--deduplicate", "-z"],
  { encoding: "utf8" },
)
  .split("\0")
  .filter(Boolean);
const violations = [];
let textFileCount = 0;

for (const fileName of trackedFiles) {
  for (const reason of pathViolations(fileName)) violations.push(`${fileName}: ${reason}`);

  const buffer = readFileSync(path.join(REPOSITORY_ROOT, fileName));
  if (buffer.includes(0)) continue;
  textFileCount += 1;
  const contents = buffer.toString("utf8");
  for (const reason of contentViolations(contents)) violations.push(`${fileName}: ${reason}`);
}

if (violations.length > 0) {
  console.error("Sensitive-data violations:");
  for (const violation of violations) console.error(`  - ${violation}`);
  process.exitCode = 1;
} else {
  console.log(
    `Sensitive-data check passed: ${trackedFiles.length} tracked/staged files (${textFileCount} text) and ${selfTestCount} regression probes checked.`,
  );
}
