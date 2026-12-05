import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import manifest from "../docs/migration-manifest.json";

const htaccess = readFileSync(path.join(process.cwd(), "public", ".htaccess"), "utf8");
const redirectEntries = manifest.entries.filter((entry) => entry.urlAction === "redirect");

interface RedirectRule {
  source: string;
  destination: string;
  flags: string | undefined;
}

function literalSource(sourcePath: string) {
  return `^/${sourcePath.replaceAll(".", "\\.")}$`;
}

function sourcePathFromRule(source: string) {
  if (!/^\^\/[A-Za-z0-9_./\\-]+\$$/.test(source)) return undefined;
  return source.slice(2, -1).replaceAll("\\.", ".");
}

function parseRedirects(source: string): RedirectRule[] {
  return [...source.matchAll(/^RedirectMatch\s+301\s+(\S+)\s+(\S+)(?:\s+(\[[^\]]+\]))?\s*$/gm)].map(
    (match) => ({ source: match[1]!, destination: match[2]!, flags: match[3] }),
  );
}

function validateRedirects(source: string) {
  const errors: string[] = [];
  const rules = parseRedirects(source);
  const expectedBySource = new Map(
    redirectEntries.map((entry) => [
      literalSource(entry.sourcePaths[0]!),
      entry.canonicalDestination,
    ]),
  );
  const seen = new Set<string>();

  for (const rule of rules) {
    if (seen.has(rule.source)) errors.push(`duplicate source: ${rule.source}`);
    seen.add(rule.source);
    const sourcePath = sourcePathFromRule(rule.source);
    if (!sourcePath) errors.push(`nonliteral or catch-all source: ${rule.source}`);
    if (rule.flags?.toUpperCase().includes("NC"))
      errors.push(`case-insensitive source: ${rule.source}`);
    if (!rule.destination.startsWith("/") || !rule.destination.endsWith("/")) {
      errors.push(`noncanonical destination: ${rule.destination}`);
    }
    if (expectedBySource.get(rule.source) !== rule.destination) {
      errors.push(`manifest mismatch: ${rule.source} -> ${rule.destination}`);
    }
  }

  for (const [sourcePattern] of expectedBySource) {
    if (!seen.has(sourcePattern)) errors.push(`missing source: ${sourcePattern}`);
  }

  const destinations = new Set(rules.map((rule) => rule.destination));
  for (const rule of rules) {
    const sourcePath = sourcePathFromRule(rule.source);
    if (!sourcePath) continue;
    const sourceUrl = `/${sourcePath}`;
    if (destinations.has(sourceUrl)) errors.push(`chain destination: ${sourceUrl}`);
    if (rule.destination === sourceUrl) errors.push(`redirect loop: ${sourceUrl}`);
  }
  return errors;
}

describe("deployment candidate redirects", () => {
  it("exactly matches literal, case-sensitive manifest mappings", () => {
    expect(parseRedirects(htaccess)).toHaveLength(redirectEntries.length);
    expect(validateRedirects(htaccess)).toEqual([]);
  });

  it("rejects duplicate, catch-all, case-insensitive, missing, and noncanonical probes", () => {
    const firstRule = parseRedirects(htaccess)[0]!;
    const probes = [
      `${htaccess}\nRedirectMatch 301 ${firstRule.source} ${firstRule.destination}\n`,
      htaccess.replace(firstRule.source, "^/(.*)$"),
      htaccess.replace(
        `RedirectMatch 301 ${firstRule.source} ${firstRule.destination}`,
        `RedirectMatch 301 ${firstRule.source} ${firstRule.destination} [NC]`,
      ),
      htaccess.replace(`RedirectMatch 301 ${firstRule.source} ${firstRule.destination}\n`, ""),
      htaccess.replace(firstRule.destination, firstRule.destination.slice(0, -1)),
    ];

    for (const probe of probes) expect(validateRedirects(probe).length).toBeGreaterThan(0);
  });

  it("rejects redirect chains and loops", () => {
    const firstRule = parseRedirects(htaccess)[0]!;
    const firstSourcePath = sourcePathFromRule(firstRule.source)!;
    const chain = `${htaccess}\nRedirectMatch 301 ^${firstRule.destination}$ /events/\n`;
    const loop = htaccess.replace(firstRule.destination, `/${firstSourcePath}`);

    expect(validateRedirects(chain)).toContain(`chain destination: ${firstRule.destination}`);
    expect(validateRedirects(loop)).toContain(`redirect loop: /${firstSourcePath}`);
  });
});

describe("deployment hardening candidate", () => {
  it("keeps index, custom 404, HTTPS, security-header, and cache intent explicit", () => {
    expect(htaccess).toMatch(/^Options -Indexes$/m);
    expect(htaccess).toMatch(/^DirectoryIndex index\.html$/m);
    expect(htaccess).toMatch(/^ErrorDocument 404 \/404\.html$/m);
    expect(htaccess).toMatch(/^RewriteEngine On$/m);
    expect(htaccess).toMatch(/^RewriteCond %\{HTTPS\} !=on$/m);
    expect(htaccess).toMatch(/^RewriteCond %\{REQUEST_URI\} !\^\/\\\.well-known\/acme-challenge\/$/m);
    expect(htaccess).toMatch(
      /^RewriteCond %\{REQUEST_URI\} !\^\/\\\.well-known\/acme-challenge\/$/m,
    );
    expect(htaccess).toMatch(
      /^RewriteRule \^ https:\/\/%\{HTTP_HOST\}%\{REQUEST_URI\} \[R=301,L,NE\]$/m,
    );
    expect(htaccess).toContain('Header always set Content-Security-Policy "');
    expect(htaccess).toContain('Header always set X-Content-Type-Options "nosniff"');
    expect(htaccess).toContain(
      'Header always set Referrer-Policy "strict-origin-when-cross-origin"',
    );
    expect(htaccess).toContain('Header always set Permissions-Policy "');
    expect(htaccess).toContain('Header set Cache-Control "no-cache"');
    expect(htaccess).not.toMatch(/^\s*Header\b.*(?:immutable|max-age=31536000)/m);
    expect(htaccess).not.toMatch(/^\s*Expires(?:ByType|Default)\b/m);
  });

  it("labels host-dependent behavior and inline-script policy for staging verification", () => {
    expect(htaccess.match(/\[VERIFICATION REQUIRED\]/g)?.length).toBeGreaterThanOrEqual(3);
    expect(htaccess).toMatch(/Next\.js inline scripts and inline styles require 'unsafe-inline'/);
    expect(htaccess).toMatch(/mod_rewrite/);
    expect(htaccess).toMatch(/mod_headers/);
    expect(htaccess).toMatch(/verified fingerprinted paths/);
    expect(htaccess).not.toMatch(/^RedirectMatch\s+301\s+.*\(\.\*\)/m);
  });
});
