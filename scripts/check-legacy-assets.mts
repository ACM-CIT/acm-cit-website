import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const ASSET_EXTENSION = /\.(?:avif|gif|jpe?g|png|svg|webp|pdf)$/i;
const LEGACY_ORIGIN = "https://cit.acm.org";

type LegacyAssetPath =
  | { legacyStatus: "present" | "missing"; caseMatches?: never }
  | { legacyStatus: "case-mismatch"; caseMatches: string[] };

export function collectLegacyAssetReferences(
  pages: { sourcePath: string; markup: string }[],
): Map<string, Set<string>> {
  const assets = new Map<string, Set<string>>();
  for (const { sourcePath, markup } of pages) {
    const pageUrl = new URL(sourcePath, LEGACY_ORIGIN);
    const references = markup.matchAll(
      /(?:^|[\s<])(?:href|src)\s*=\s*(?:"([^"]*)"|'([^']*)')|\burl\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*))\s*\)/gi,
    );
    for (const match of references) {
      const reference = (match[1] ?? match[2] ?? match[3] ?? match[4] ?? match[5] ?? "").trim();
      const url = URL.parse(reference, pageUrl);
      if (url?.origin !== LEGACY_ORIGIN) continue;
      const assetPath = decodeURIComponent(url.pathname);
      if (!ASSET_EXTENSION.test(assetPath)) continue;
      const sources = assets.get(assetPath) ?? new Set<string>();
      sources.add(sourcePath);
      assets.set(assetPath, sources);
    }
  }
  return assets;
}

export function classifyLegacyAssetPath(
  assetPath: string,
  filePaths: ReadonlySet<string>,
): LegacyAssetPath {
  if (filePaths.has(assetPath)) return { legacyStatus: "present" };
  const foldedPath = assetPath.toLowerCase();
  const caseMatches = [...filePaths].filter((file) => file.toLowerCase() === foldedPath).sort();
  return caseMatches.length
    ? { legacyStatus: "case-mismatch", caseMatches }
    : { legacyStatus: "missing" };
}

function checkLegacyAssets(legacyRoot: string): void {
  const manifest = JSON.parse(
    readFileSync(new URL("../docs/migration-manifest.json", import.meta.url), "utf8"),
  ) as {
    entries: { sourcePaths: string[] }[];
    assets: ({ url: string; sourcePaths: string[] } & LegacyAssetPath)[];
  };
  const files = readdirSync(legacyRoot, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) =>
      path.relative(legacyRoot, path.join(entry.parentPath, entry.name)).split(path.sep).join("/"),
    );
  const filePaths = new Set(files.map((file) => `/${file}`));
  const sourcePaths = manifest.entries
    .flatMap((entry) => entry.sourcePaths)
    .filter((sourcePath) => /\.(?:html|php)$/.test(sourcePath));
  const observed = collectLegacyAssetReferences(
    sourcePaths.map((sourcePath) => {
      if (!filePaths.has(`/${sourcePath}`))
        throw new Error(`Missing exact source path: ${sourcePath}`);
      return { sourcePath, markup: readFileSync(path.join(legacyRoot, sourcePath), "utf8") };
    }),
  );

  const issues: string[] = [];
  for (const { url, sourcePaths: recordedSources, legacyStatus, caseMatches } of manifest.assets) {
    const sources = observed.get(url);
    if (!sources) {
      issues.push(`Unexpected or duplicate manifest URL: ${url}`);
      continue;
    }
    const actualSources = [...sources].sort();
    if (actualSources.join("\n") !== [...recordedSources].sort().join("\n")) {
      issues.push(`Source pages differ for ${url}. Observed: ${actualSources.join(", ")}`);
    }
    const actual = classifyLegacyAssetPath(url, filePaths);
    if (
      actual.legacyStatus !== legacyStatus ||
      actual.caseMatches?.join("\n") !== caseMatches?.join("\n")
    ) {
      issues.push(`Path status differs for ${url}. Observed: ${JSON.stringify(actual)}`);
    }
    observed.delete(url);
  }
  for (const [url, sources] of observed) {
    issues.push(`Missing manifest URL: ${url} (${[...sources].sort().join(", ")})`);
  }
  if (issues.length) {
    for (const issue of issues) console.error(issue);
    process.exitCode = 1;
  } else {
    console.log(
      `Verified ${manifest.assets.length} exact asset URLs from ${sourcePaths.length} legacy entry files.`,
    );
  }
}

if (import.meta.main) {
  const legacyRoot = process.argv[2];
  if (!legacyRoot) throw new Error("Usage: node scripts/check-legacy-assets.mts <legacy-root>");
  checkLegacyAssets(path.resolve(legacyRoot));
}
