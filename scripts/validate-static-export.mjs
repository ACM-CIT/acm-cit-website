import path from "node:path";
import { readFileSync } from "node:fs";
import { verifyPublishedMedia } from "./verify-published-media.mjs";
import {
  APPROVED_RELEASE_BROTLI_BUDGET_BYTES,
  APPROVED_RELEASE_GZIP_BUDGET_BYTES,
  ROUTE_JAVASCRIPT_BUDGET_BYTES,
  validateStaticExport,
} from "./static-export-validation.mjs";

const outDirectory = path.resolve("out");
const result = validateStaticExport({ outDirectory });
const robots = readFileSync(path.join(outDirectory, "robots.txt"), "utf8");
const sitemap = readFileSync(path.join(outDirectory, "sitemap.xml"), "utf8");
if (!/^Sitemap: https:\/\/cit\.acm\.org\/sitemap\.xml$/m.test(robots))
  throw new Error("robots.txt must reference the production sitemap.");
const indexed = new Set();
for (const [, canonical] of sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)) {
  const url = new URL(canonical);
  if (url.origin !== "https://cit.acm.org" || !url.pathname.endsWith("/") || url.search || url.hash)
    throw new Error("Invalid sitemap canonical route: " + canonical);
  const file = url.pathname.slice(1) + "index.html";
  if (indexed.has(file)) throw new Error("Duplicate sitemap route: " + canonical);
  const html = readFileSync(path.join(outDirectory, file), "utf8");
  if (!html.includes(`<link rel="canonical" href="${canonical}"`))
    throw new Error("Canonical markup differs from sitemap: " + canonical);
  indexed.add(file);
}
const expected = result.htmlFiles.filter((file) => !/^(404(?:\.html|\/)|_not-found\/)/.test(file));
if (indexed.size !== expected.length || expected.some((file) => !indexed.has(file)))
  throw new Error("Sitemap routes differ from the exported canonical pages.");
console.log(`Canonical metadata: ${indexed.size} sitemap and HTML routes verified.`);

const mediaCount = verifyPublishedMedia(
  outDirectory,
  JSON.parse(readFileSync("src/lib/approved-media.json", "utf8")),
);
console.log(
  `Published derivatives: ${mediaCount} verified against the production media inventory.`,
);

console.log(
  `Static export: ${result.htmlFiles.length} HTML files, ${result.checkedReferences} local references, largest HTML ${result.maximumHtml.bytes} bytes (${result.maximumHtml.file}).`,
);
console.log(
  `Largest route JavaScript: ${result.maximumJavaScript.rawBytes} bytes raw / ${result.maximumJavaScript.gzipBytes} bytes gzip / ${result.maximumJavaScript.brotliBytes} bytes Brotli (${result.maximumJavaScript.file}).`,
);

const sharedResources = result.resources
  .filter((resource) => resource.routes.length > 1)
  .sort((left, right) => right.gzipBytes - left.gzipBytes);
console.log(
  `Initial route scripts: ${result.resources.filter((resource) => resource.routes.length > 0).length} unique resources; ${sharedResources.length} reused by multiple routes.`,
);
for (const resource of sharedResources) {
  console.log(
    `  shared ${resource.file}: ${resource.rawBytes} raw / ${resource.gzipBytes} gzip / ${resource.brotliBytes} Brotli, ${resource.routes.length} routes`,
  );
}

const nomoduleResources = result.resources.filter((resource) => resource.nomoduleRoutes.length > 0);
console.log(
  `Nomodule fallback: ${nomoduleResources.length} unique resources excluded from initial route totals.`,
);
for (const resource of nomoduleResources) {
  console.log(
    `  nomodule ${resource.file}: ${resource.rawBytes} raw / ${resource.gzipBytes} gzip / ${resource.brotliBytes} Brotli, ${resource.nomoduleRoutes.length} routes`,
  );
}

for (const route of result.performanceViolations) {
  console.log(
    `[OPTIMIZATION OBJECTIVE] out/${route.file} has ${route.rawBytes} bytes raw / ${route.gzipBytes} bytes gzip / ${route.brotliBytes} bytes Brotli initial JavaScript (long-term target < ${ROUTE_JAVASCRIPT_BUDGET_BYTES} bytes).`,
  );
}
if (result.performanceViolations.length > 0) {
  console.log(
    "[OBJECTIVE NOTE] Long-term <100,000-byte target remains tracked for future Next.js/React releases; v1.0.0 release acceptance is governed by the approved Decision 001 amendment (docs/decisions/001-initial-release-amendment.md).",
  );
}

console.log(`Legacy redirects: ${result.redirectCount} explicit RedirectMatch rules checked.`);
console.log(
  `Enforced v1.0.0 release ceilings (<${APPROVED_RELEASE_GZIP_BUDGET_BYTES.toLocaleString("en-US")} B gzip and <${APPROVED_RELEASE_BROTLI_BUDGET_BYTES.toLocaleString("en-US")} B Brotli): ${result.releaseBudgetViolations.length} route violations.`,
);
for (const route of result.releaseBudgetViolations) {
  console.error(
    `[RELEASE CEILING VIOLATION] out/${route.file}: ${route.gzipBytes} B gzip, ${route.brotliBytes} B Brotli`,
  );
}

if (result.failures.length > 0) {
  throw new Error(`Static export validation failed:\n- ${result.failures.join("\n- ")}`);
}
