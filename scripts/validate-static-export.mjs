import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { brotliCompressSync, gzipSync } from "node:zlib";

const OUT_DIRECTORY = path.resolve("out");
const HTML_BUDGET_BYTES = 40_000;
const ROUTE_JAVASCRIPT_BUDGET_BYTES = 100_000;
const REQUIRED_FILES = [
  "index.html",
  "404.html",
  "events/index.html",
  "people/index.html",
  "about/index.html",
  "contact/index.html",
];

function walkFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(directory, entry.name);
    return entry.isDirectory() ? walkFiles(fullPath) : [fullPath];
  });
}

function localTarget(pagePath, reference) {
  if (/^(?:https?:|mailto:|tel:|data:)/.test(reference) || reference.startsWith("#")) {
    return undefined;
  }

  const pageRoute = `/${path.relative(OUT_DIRECTORY, pagePath).replaceAll(path.sep, "/")}`;
  const url = new URL(reference, `https://static.invalid${pageRoute}`);
  let target = path.join(OUT_DIRECTORY, decodeURIComponent(url.pathname).replace(/^\//, ""));
  if (url.pathname.endsWith("/")) target = path.join(target, "index.html");
  if (!path.extname(target) && !existsSync(target)) target = path.join(target, "index.html");

  const relativeTarget = path.relative(OUT_DIRECTORY, target);
  if (relativeTarget.startsWith("..") || path.isAbsolute(relativeTarget)) {
    throw new Error(`Reference escapes the static export: ${reference}`);
  }
  return target;
}

if (!existsSync(OUT_DIRECTORY)) {
  throw new Error('Static export directory "out" does not exist. Run "npm run build" first.');
}

const failures = [];
for (const requiredFile of REQUIRED_FILES) {
  const filePath = path.join(OUT_DIRECTORY, requiredFile);
  if (!existsSync(filePath) || statSync(filePath).size === 0) {
    failures.push(`Missing or empty required file: out/${requiredFile}`);
  }
}

const allFiles = walkFiles(OUT_DIRECTORY);
const htmlFiles = allFiles.filter((file) => file.endsWith(".html"));
let checkedReferences = 0;
let maximumHtml = { bytes: 0, file: "" };
let maximumJavaScript = { gzipBytes: 0, brotliBytes: 0, file: "" };

for (const htmlFile of htmlFiles) {
  const source = readFileSync(htmlFile, "utf8");
  const relativeFile = path.relative(OUT_DIRECTORY, htmlFile).replaceAll(path.sep, "/");
  const htmlBytes = Buffer.byteLength(source);
  if (htmlBytes > maximumHtml.bytes) maximumHtml = { bytes: htmlBytes, file: relativeFile };
  if (htmlBytes >= HTML_BUDGET_BYTES) {
    failures.push(
      `HTML budget exceeded: out/${relativeFile} is ${htmlBytes} bytes (limit < ${HTML_BUDGET_BYTES}).`,
    );
  }

  for (const match of source.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const reference = match[1];
    if (!reference) continue;
    const target = localTarget(htmlFile, reference);
    if (!target) continue;
    checkedReferences += 1;
    if (!existsSync(target)) {
      failures.push(`Broken local reference in out/${relativeFile}: ${reference}`);
    }
  }

  const routeScripts = new Set();
  for (const match of source.matchAll(/<script\b[^>]*\bsrc="([^"]+\.js)"[^>]*>/gi)) {
    if (!/\bnomodule\b/i.test(match[0]) && match[1]?.startsWith("/_next/")) {
      routeScripts.add(match[1]);
    }
  }
  let gzipBytes = 0;
  let brotliBytes = 0;
  for (const script of routeScripts) {
    const scriptPath = path.join(OUT_DIRECTORY, script.replace(/^\//, ""));
    if (!existsSync(scriptPath)) continue;
    const contents = readFileSync(scriptPath);
    gzipBytes += gzipSync(contents).length;
    brotliBytes += brotliCompressSync(contents).length;
  }
  if (gzipBytes > maximumJavaScript.gzipBytes) {
    maximumJavaScript = { gzipBytes, brotliBytes, file: relativeFile };
  }
}

console.log(
  `Static export: ${htmlFiles.length} HTML files, ${checkedReferences} local references, largest HTML ${maximumHtml.bytes} bytes (${maximumHtml.file}).`,
);
console.log(
  `Largest route JavaScript: ${maximumJavaScript.gzipBytes} bytes gzip / ${maximumJavaScript.brotliBytes} bytes Brotli (${maximumJavaScript.file}).`,
);

if (
  maximumJavaScript.gzipBytes >= ROUTE_JAVASCRIPT_BUDGET_BYTES &&
  maximumJavaScript.brotliBytes >= ROUTE_JAVASCRIPT_BUDGET_BYTES
) {
  console.warn(
    `[BUDGET VIOLATION] Route JavaScript exceeds ${ROUTE_JAVASCRIPT_BUDGET_BYTES} bytes under both gzip and Brotli. ` +
      "This check is advisory and does not fail CI; the budget is NOT satisfied. Production acceptance requires a formal resolution or an approved exception (docs/handover.md).",
  );
}

// Legacy redirects: every RedirectMatch destination must exist in the export, and each
// source must be an anchored, literal path (no catch-all patterns).
const htaccessPath = path.join(OUT_DIRECTORY, ".htaccess");
let redirectCount = 0;
if (!existsSync(htaccessPath)) {
  failures.push("Missing out/.htaccess (copied from public/.htaccess).");
} else {
  for (const line of readFileSync(htaccessPath, "utf8").split(/\r?\n/)) {
    const match = /^RedirectMatch\s+301\s+(\S+)\s+(\S+)$/.exec(line.trim());
    if (!match) continue;
    const [, pattern = "", destination = ""] = match;
    redirectCount += 1;
    if (!/^\^\/[\w./\\-]+\$$/.test(pattern) || /[*+?]/.test(pattern.replaceAll("\\.", ""))) {
      failures.push(`Redirect source is not an anchored literal path: ${pattern}`);
    }
    const target = path.join(OUT_DIRECTORY, destination.replace(/^\//, ""), "index.html");
    if (!destination.endsWith("/") || !existsSync(target)) {
      failures.push(`Redirect destination missing from export: ${pattern} -> ${destination}`);
    }
  }
}
console.log(`Legacy redirects: ${redirectCount} explicit RedirectMatch rules checked.`);

if (failures.length > 0) {
  throw new Error(`Static export validation failed:\n- ${[...new Set(failures)].join("\n- ")}`);
}
