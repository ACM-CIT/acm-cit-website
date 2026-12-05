import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { brotliCompressSync, gzipSync } from "node:zlib";

export const HTML_BUDGET_BYTES = 40_000;
export const ROUTE_JAVASCRIPT_BUDGET_BYTES = 100_000;
export const APPROVED_RELEASE_GZIP_BUDGET_BYTES = 150_000;
export const APPROVED_RELEASE_BROTLI_BUDGET_BYTES = 130_000;
export const REQUIRED_EXPORT_FILES = [
  "index.html",
  "404.html",
  "events/index.html",
  "chronicle/index.html",
  "gallery/index.html",
  "robots.txt",
  "sitemap.xml",
  "people/index.html",
  "about/index.html",
  "contact/index.html",
];

const EXTERNAL_SCHEMES = new Set(["http:", "https:", "mailto:", "tel:", "data:"]);

export function walkFiles(directory) {
  return readdirSync(directory, { withFileTypes: true })
    .flatMap((entry) => {
      const fullPath = path.join(directory, entry.name);
      return entry.isDirectory() ? walkFiles(fullPath) : [fullPath];
    })
    .sort((left, right) => left.localeCompare(right));
}

function repositoryPath(root, filePath) {
  return path.relative(root, filePath).split(path.sep).join("/");
}

function decodePathname(reference) {
  const referencePath = reference.split(/[?#]/, 1)[0] ?? "";
  let decoded;
  try {
    decoded = decodeURIComponent(referencePath);
  } catch {
    throw new Error(`Malformed encoded URL: ${reference}`);
  }
  if (decoded.includes("\0")) throw new Error(`URL contains a null byte: ${reference}`);
  if (decoded.includes("\\")) throw new Error(`URL contains a backslash: ${reference}`);
  if (decoded.split("/").includes("..")) {
    throw new Error(`Reference contains path traversal: ${reference}`);
  }
  return decoded;
}

export function localTarget(outDirectory, pagePath, reference) {
  if (typeof reference !== "string" || reference.length === 0 || reference.startsWith("#")) {
    return undefined;
  }
  if (reference.startsWith("//")) return undefined;

  const scheme = /^([A-Za-z][A-Za-z\d+.-]*:)/.exec(reference)?.[1]?.toLowerCase();
  if (scheme) {
    if (EXTERNAL_SCHEMES.has(scheme)) return undefined;
    throw new Error(`Unsupported URL scheme: ${reference}`);
  }

  decodePathname(reference);
  const pageRoute = `/${repositoryPath(outDirectory, pagePath)}`;
  let url;
  try {
    url = new URL(reference, `https://static.invalid${pageRoute}`);
  } catch {
    throw new Error(`Malformed URL: ${reference}`);
  }
  if (url.origin !== "https://static.invalid") return undefined;

  let decodedPathname;
  try {
    decodedPathname = decodeURIComponent(url.pathname);
  } catch {
    throw new Error(`Malformed encoded URL: ${reference}`);
  }
  const targetBase = path.resolve(outDirectory, `.${decodedPathname}`);
  let target = targetBase;
  if (url.pathname.endsWith("/") || !path.extname(targetBase)) {
    target = path.join(targetBase, "index.html");
  }

  const relativeTarget = path.relative(outDirectory, target);
  if (relativeTarget.startsWith("..") || path.isAbsolute(relativeTarget)) {
    throw new Error(`Reference escapes the static export: ${reference}`);
  }
  return target;
}

function attributeValue(tag, attribute) {
  const expression = new RegExp(`\\b${attribute}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "i");
  const match = expression.exec(tag);
  return match?.[1] ?? match?.[2];
}

export function collectRouteScripts(source) {
  const initial = new Set();
  const nomodule = new Set();
  for (const match of source.matchAll(/<script\b[^>]*>/gi)) {
    const tag = match[0];
    const reference = attributeValue(tag, "src");
    if (!reference) continue;
    if (/\bnomodule(?:\s|=|>)/i.test(tag)) nomodule.add(reference);
    else initial.add(reference);
  }
  return { initial: [...initial], nomodule: [...nomodule] };
}

function collectDocumentReferences(source) {
  const references = [];
  for (const match of source.matchAll(/\b(?:href|src)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)) {
    const reference = match[1] ?? match[2];
    if (reference) references.push(reference);
  }
  return references;
}

export function measureRouteScripts(outDirectory, routeSources) {
  const resourceCache = new Map();
  const resources = new Map();
  const routes = [];
  const failures = [];

  function addResource(routeFile, pagePath, reference, isNomodule) {
    let target;
    try {
      target = localTarget(outDirectory, pagePath, reference);
    } catch (error) {
      failures.push(`${routeFile}: ${error.message}`);
      return undefined;
    }
    if (!target) return undefined;
    if (!existsSync(target) || !statSync(target).isFile()) {
      failures.push(`Missing script in out/${routeFile}: ${reference}`);
      return undefined;
    }

    let measurement = resourceCache.get(target);
    if (!measurement) {
      const contents = readFileSync(target);
      measurement = {
        file: repositoryPath(outDirectory, target),
        rawBytes: contents.length,
        gzipBytes: gzipSync(contents).length,
        brotliBytes: brotliCompressSync(contents).length,
      };
      resourceCache.set(target, measurement);
    }

    let resource = resources.get(target);
    if (!resource) {
      resource = { ...measurement, routes: new Set(), nomoduleRoutes: new Set() };
      resources.set(target, resource);
    }
    (isNomodule ? resource.nomoduleRoutes : resource.routes).add(routeFile);
    return measurement;
  }

  for (const { file, path: pagePath, source } of routeSources) {
    const scripts = collectRouteScripts(source);
    const initialTargets = new Set();
    const nomoduleTargets = new Set();
    let rawBytes = 0;
    let gzipBytes = 0;
    let brotliBytes = 0;

    for (const reference of scripts.initial) {
      let target;
      try {
        target = localTarget(outDirectory, pagePath, reference);
      } catch {
        target = reference;
      }
      if (target && initialTargets.has(target)) continue;
      if (target) initialTargets.add(target);
      const measurement = addResource(file, pagePath, reference, false);
      if (!measurement) continue;
      rawBytes += measurement.rawBytes;
      gzipBytes += measurement.gzipBytes;
      brotliBytes += measurement.brotliBytes;
    }
    for (const reference of scripts.nomodule) {
      let target;
      try {
        target = localTarget(outDirectory, pagePath, reference);
      } catch {
        target = reference;
      }
      if (target && nomoduleTargets.has(target)) continue;
      if (target) nomoduleTargets.add(target);
      addResource(file, pagePath, reference, true);
    }

    routes.push({
      file,
      rawBytes,
      gzipBytes,
      brotliBytes,
      initialScriptCount: initialTargets.size,
      nomoduleScriptCount: nomoduleTargets.size,
    });
  }

  return {
    routes,
    resources: [...resources.values()].map((resource) => ({
      ...resource,
      routes: [...resource.routes].sort(),
      nomoduleRoutes: [...resource.nomoduleRoutes].sort(),
    })),
    failures,
  };
}

export function routeJavaScriptViolatesBudget(measurement, budget = ROUTE_JAVASCRIPT_BUDGET_BYTES) {
  return measurement.gzipBytes >= budget || measurement.brotliBytes >= budget;
}

export function routeJavaScriptViolatesReleaseCeiling(
  measurement,
  {
    gzipBudgetBytes = APPROVED_RELEASE_GZIP_BUDGET_BYTES,
    brotliBudgetBytes = APPROVED_RELEASE_BROTLI_BUDGET_BYTES,
  } = {},
) {
  return measurement.gzipBytes >= gzipBudgetBytes || measurement.brotliBytes >= brotliBudgetBytes;
}

function parseRedirects(outDirectory, htaccessPath) {
  const failures = [];
  const redirects = new Map();
  let count = 0;

  if (!existsSync(htaccessPath)) {
    return {
      count,
      failures: ["Missing out/.htaccess (copied from public/.htaccess)."],
    };
  }

  for (const rawLine of readFileSync(htaccessPath, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line.startsWith("RedirectMatch")) continue;
    const match = /^RedirectMatch\s+301\s+(\S+)\s+(\S+)$/.exec(line);
    if (!match) {
      failures.push(`Malformed RedirectMatch rule: ${line}`);
      continue;
    }
    const [, pattern = "", destination = ""] = match;
    count += 1;
    if (!/^\^\/(?:[A-Za-z\d_/-]|\\\.)+\$$/.test(pattern)) {
      failures.push(`Redirect source is not an anchored literal path: ${pattern}`);
      continue;
    }
    const source = pattern.slice(1, -1).replaceAll("\\.", ".");
    if (redirects.has(source)) failures.push(`Duplicate redirect source: ${source}`);
    redirects.set(source, destination);

    if (!destination.startsWith("/") || !destination.endsWith("/")) {
      failures.push(
        `Redirect destination must be a local trailing-slash route: ${pattern} -> ${destination}`,
      );
      continue;
    }
    let target;
    try {
      target = localTarget(outDirectory, path.join(outDirectory, "index.html"), destination);
    } catch (error) {
      failures.push(`Invalid redirect destination ${pattern} -> ${destination}: ${error.message}`);
      continue;
    }
    if (!target || !existsSync(target) || !statSync(target).isFile()) {
      failures.push(`Redirect destination missing from export: ${pattern} -> ${destination}`);
    }
  }

  for (const [source, destination] of redirects) {
    if (redirects.has(destination)) {
      failures.push(`Redirect chain is forbidden: ${source} -> ${destination}`);
    }
  }

  for (const source of redirects.keys()) {
    const visited = new Set();
    let current = source;
    while (redirects.has(current)) {
      if (visited.has(current)) {
        failures.push(`Redirect loop is forbidden from ${source}`);
        break;
      }
      visited.add(current);
      current = redirects.get(current);
    }
  }

  return { count, failures };
}

export function validateStaticExport({
  outDirectory,
  requiredFiles = REQUIRED_EXPORT_FILES,
  htmlBudgetBytes = HTML_BUDGET_BYTES,
  routeJavaScriptBudgetBytes = ROUTE_JAVASCRIPT_BUDGET_BYTES,
  releaseGzipBudgetBytes = APPROVED_RELEASE_GZIP_BUDGET_BYTES,
  releaseBrotliBudgetBytes = APPROVED_RELEASE_BROTLI_BUDGET_BYTES,
} = {}) {
  if (!outDirectory) throw new Error("outDirectory is required.");
  if (!existsSync(outDirectory)) {
    return {
      failures: ['Static export directory "out" does not exist. Run "npm run build" first.'],
      performanceViolations: [],
      releaseBudgetViolations: [],
      htmlFiles: [],
      checkedReferences: 0,
      maximumHtml: { bytes: 0, file: "" },
      maximumJavaScript: { rawBytes: 0, gzipBytes: 0, brotliBytes: 0, file: "" },
      routes: [],
      resources: [],
      redirectCount: 0,
    };
  }

  const failures = [];
  for (const requiredFile of requiredFiles) {
    const filePath = path.join(outDirectory, requiredFile);
    if (!existsSync(filePath) || !statSync(filePath).isFile() || statSync(filePath).size === 0) {
      failures.push(`Missing or empty required file: out/${requiredFile}`);
    }
  }

  const htmlPaths = walkFiles(outDirectory).filter((file) => file.endsWith(".html"));
  const routeSources = [];
  let checkedReferences = 0;
  let maximumHtml = { bytes: 0, file: "" };

  for (const htmlPath of htmlPaths) {
    const source = readFileSync(htmlPath, "utf8");
    const relativeFile = repositoryPath(outDirectory, htmlPath);
    const htmlBytes = Buffer.byteLength(source);
    if (htmlBytes > maximumHtml.bytes) maximumHtml = { bytes: htmlBytes, file: relativeFile };
    if (htmlBytes >= htmlBudgetBytes) {
      failures.push(
        `HTML budget exceeded: out/${relativeFile} is ${htmlBytes} bytes (limit < ${htmlBudgetBytes}).`,
      );
    }

    for (const reference of collectDocumentReferences(source)) {
      let target;
      try {
        target = localTarget(outDirectory, htmlPath, reference);
      } catch (error) {
        failures.push(`Invalid reference in out/${relativeFile}: ${reference} (${error.message})`);
        continue;
      }
      if (!target) continue;
      checkedReferences += 1;
      if (!existsSync(target) || !statSync(target).isFile()) {
        failures.push(`Broken local reference in out/${relativeFile}: ${reference}`);
      }
    }
    routeSources.push({ file: relativeFile, path: htmlPath, source });
  }

  const scriptMeasurements = measureRouteScripts(outDirectory, routeSources);
  failures.push(...scriptMeasurements.failures);
  const maximumJavaScript = scriptMeasurements.routes.reduce(
    (maximum, route) => (route.gzipBytes > maximum.gzipBytes ? route : maximum),
    { rawBytes: 0, gzipBytes: 0, brotliBytes: 0, file: "" },
  );
  const performanceViolations = scriptMeasurements.routes.filter((route) =>
    routeJavaScriptViolatesBudget(route, routeJavaScriptBudgetBytes),
  );
  const releaseBudgetViolations = scriptMeasurements.routes.filter((route) =>
    routeJavaScriptViolatesReleaseCeiling(route, {
      gzipBudgetBytes: releaseGzipBudgetBytes,
      brotliBudgetBytes: releaseBrotliBudgetBytes,
    }),
  );
  for (const route of releaseBudgetViolations) {
    failures.push(
      `Approved v1.0.0 route JavaScript ceiling exceeded: out/${route.file} has ${route.gzipBytes} B gzip / ${route.brotliBytes} B Brotli (limits < ${releaseGzipBudgetBytes} B gzip and < ${releaseBrotliBudgetBytes} B Brotli).`,
    );
  }

  const redirectResult = parseRedirects(outDirectory, path.join(outDirectory, ".htaccess"));
  failures.push(...redirectResult.failures);

  return {
    failures: [...new Set(failures)],
    performanceViolations,
    releaseBudgetViolations,
    htmlFiles: htmlPaths.map((file) => repositoryPath(outDirectory, file)),
    checkedReferences,
    maximumHtml,
    maximumJavaScript,
    routes: scriptMeasurements.routes,
    resources: scriptMeasurements.resources,
    redirectCount: redirectResult.count,
  };
}
