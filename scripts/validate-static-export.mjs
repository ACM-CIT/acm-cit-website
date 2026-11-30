import path from "node:path";
import {
  ROUTE_JAVASCRIPT_BUDGET_BYTES,
  validateStaticExport,
} from "./static-export-validation.mjs";

const outDirectory = path.resolve("out");
const result = validateStaticExport({ outDirectory });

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
  console.warn(
    `[BUDGET VIOLATION] out/${route.file} has ${route.rawBytes} bytes raw / ${route.gzipBytes} bytes gzip / ${route.brotliBytes} bytes Brotli initial JavaScript. The limit is < ${ROUTE_JAVASCRIPT_BUDGET_BYTES} bytes under each compression.`,
  );
}
if (result.performanceViolations.length > 0) {
  console.warn(
    "[PRODUCTION BLOCKER] The route JavaScript check is advisory and does not fail CI; the budget is NOT satisfied. Production acceptance requires a formal resolution or an owner-approved exception (docs/decisions/001-route-javascript-budget.md).",
  );
}

console.log(`Legacy redirects: ${result.redirectCount} explicit RedirectMatch rules checked.`);

if (result.failures.length > 0) {
  throw new Error(`Static export validation failed:\n- ${result.failures.join("\n- ")}`);
}
