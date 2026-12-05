import { afterEach, describe, expect, it } from "vitest";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { brotliCompressSync, gzipSync } from "node:zlib";
import {
  APPROVED_RELEASE_BROTLI_BUDGET_BYTES,
  APPROVED_RELEASE_GZIP_BUDGET_BYTES,
  collectRouteScripts,
  localTarget,
  measureRouteScripts,
  routeJavaScriptViolatesBudget,
  routeJavaScriptViolatesReleaseCeiling,
  validateStaticExport,
} from "../scripts/static-export-validation.mjs";

const testRoot = path.join(process.cwd(), ".local-evidence", "static-export-validation-tests");
const fixtures: string[] = [];

function fixture() {
  mkdirSync(testRoot, { recursive: true });
  const directory = mkdtempSync(path.join(testRoot, "fixture-"));
  fixtures.push(directory);
  return directory;
}

function write(directory: string, relativePath: string, contents: string | Buffer) {
  const filePath = path.join(directory, relativePath);
  mkdirSync(path.dirname(filePath), { recursive: true });
  writeFileSync(filePath, contents);
  return filePath;
}

function validate(directory: string, htmlBudgetBytes = 40_000) {
  return validateStaticExport({
    outDirectory: directory,
    requiredFiles: [],
    htmlBudgetBytes,
  });
}

afterEach(() => {
  for (const directory of fixtures.splice(0)) rmSync(directory, { recursive: true, force: true });
  rmSync(testRoot, { recursive: true, force: true });
});

describe("static export URL validation", () => {
  it("fails closed for malformed encoded URLs", () => {
    const directory = fixture();
    const page = write(directory, "index.html", "page");

    expect(() => localTarget(directory, page, "/events/%E0%A4%A/")).toThrow(
      "Malformed encoded URL",
    );
  });

  it("rejects traversal and dangerous schemes while ignoring protocol-relative URLs", () => {
    const directory = fixture();
    const page = write(directory, "index.html", "page");

    expect(() => localTarget(directory, page, "/events/%2e%2e/secret.txt")).toThrow(
      "path traversal",
    );
    expect(() => localTarget(directory, page, "javascript:alert(1)")).toThrow(
      "Unsupported URL scheme",
    );
    expect(localTarget(directory, page, "//cdn.example.test/script.js")).toBeUndefined();
  });

  it("reports missing local targets", () => {
    const directory = fixture();
    write(directory, "index.html", '<a href="/missing/">Missing</a>');
    write(directory, ".htaccess", "");

    expect(validate(directory).failures).toContain(
      "Broken local reference in out/index.html: /missing/",
    );
  });
});

describe("route JavaScript measurement", () => {
  it("deduplicates initial scripts and reports nomodule fallbacks separately", () => {
    const scripts = collectRouteScripts(`
      <script src="/a.js"></script>
      <script src="/a.js"></script>
      <script nomodule src="/fallback.js"></script>
    `);

    expect(scripts).toEqual({ initial: ["/a.js"], nomodule: ["/fallback.js"] });
  });

  it("aggregates raw, gzip and Brotli bytes for unique initial resources", () => {
    const directory = fixture();
    const source = `<script src="/a.js"></script><script src="/a.js"></script><script src="/b.js"></script><script nomodule src="/fallback.js"></script>`;
    const page = write(directory, "index.html", source);
    const a = Buffer.from("const shared = 'a';".repeat(100));
    const b = Buffer.from("const route = 'b';".repeat(80));
    write(directory, "a.js", a);
    write(directory, "b.js", b);
    write(directory, "fallback.js", Buffer.from("fallback".repeat(100)));

    const result = measureRouteScripts(directory, [{ file: "index.html", path: page, source }]);

    expect(result.failures).toEqual([]);
    expect(result.routes[0]).toMatchObject({
      rawBytes: a.length + b.length,
      gzipBytes: gzipSync(a).length + gzipSync(b).length,
      brotliBytes: brotliCompressSync(a).length + brotliCompressSync(b).length,
      initialScriptCount: 2,
      nomoduleScriptCount: 1,
    });
    expect(
      result.resources.find((resource: { file: string }) => resource.file === "fallback.js"),
    ).toMatchObject({ routes: [], nomoduleRoutes: ["index.html"] });
  });

  it("treats either compression result at the threshold as a violation", () => {
    expect(routeJavaScriptViolatesBudget({ gzipBytes: 100_000, brotliBytes: 90_000 })).toBe(true);
    expect(routeJavaScriptViolatesBudget({ gzipBytes: 90_000, brotliBytes: 100_000 })).toBe(true);
    expect(routeJavaScriptViolatesBudget({ gzipBytes: 99_999, brotliBytes: 99_999 })).toBe(false);
  });

  it("enforces the approved v1.0.0 release ceilings (<150,000 B gzip and <130,000 B Brotli)", () => {
    expect(APPROVED_RELEASE_GZIP_BUDGET_BYTES).toBe(150_000);
    expect(APPROVED_RELEASE_BROTLI_BUDGET_BYTES).toBe(130_000);
    expect(
      routeJavaScriptViolatesReleaseCeiling({ gzipBytes: 150_000, brotliBytes: 120_000 }),
    ).toBe(true);
    expect(
      routeJavaScriptViolatesReleaseCeiling({ gzipBytes: 140_000, brotliBytes: 130_000 }),
    ).toBe(true);
    expect(
      routeJavaScriptViolatesReleaseCeiling({ gzipBytes: 149_999, brotliBytes: 129_999 }),
    ).toBe(false);
  });
});

describe("static export budgets and redirects", () => {
  it("enforces the strict HTML budget boundary", () => {
    const passingDirectory = fixture();
    write(passingDirectory, "index.html", "x".repeat(39_999));
    write(passingDirectory, ".htaccess", "");
    expect(validate(passingDirectory).failures).toEqual([]);

    const failingDirectory = fixture();
    write(failingDirectory, "index.html", "x".repeat(40_000));
    write(failingDirectory, ".htaccess", "");
    expect(validate(failingDirectory).failures).toContain(
      "HTML budget exceeded: out/index.html is 40000 bytes (limit < 40000).",
    );
  });

  it("accepts a literal redirect to an exported destination", () => {
    const directory = fixture();
    write(directory, "index.html", "home");
    write(directory, "new/index.html", "new");
    write(directory, ".htaccess", "RedirectMatch 301 ^/old\\.html$ /new/\n");

    const result = validate(directory);
    expect(result.redirectCount).toBe(1);
    expect(result.failures).toEqual([]);
  });

  it("rejects redirect chains", () => {
    const directory = fixture();
    write(directory, "index.html", "home");
    write(directory, "middle/index.html", "middle");
    write(directory, "final/index.html", "final");
    write(
      directory,
      ".htaccess",
      "RedirectMatch 301 ^/old/$ /middle/\nRedirectMatch 301 ^/middle/$ /final/\n",
    );

    expect(validate(directory).failures).toContain(
      "Redirect chain is forbidden: /old/ -> /middle/",
    );
  });

  it("rejects redirect loops", () => {
    const directory = fixture();
    write(directory, "index.html", "home");
    write(directory, "a/index.html", "a");
    write(directory, "b/index.html", "b");
    write(directory, ".htaccess", "RedirectMatch 301 ^/a/$ /b/\nRedirectMatch 301 ^/b/$ /a/\n");

    const failures = validate(directory).failures;
    expect(failures).toContain("Redirect loop is forbidden from /a/");
    expect(failures).toContain("Redirect loop is forbidden from /b/");
  });

  it("rejects a redirect whose destination is missing", () => {
    const directory = fixture();
    write(directory, "index.html", "home");
    write(directory, ".htaccess", "RedirectMatch 301 ^/old\\.html$ /missing/\n");

    expect(validate(directory).failures).toContain(
      "Redirect destination missing from export: ^/old\\.html$ -> /missing/",
    );
  });

  it("enforces approved release JS ceilings as failures while keeping the 100KB objective diagnostic", () => {
    function incompressibleBytes(length: number) {
      const bytes = Buffer.allocUnsafe(length);
      let state = 0x12345678;
      for (let i = 0; i < length; i += 1) {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        bytes[i] = state >>> 24;
      }
      return bytes;
    }

    const objectiveOnlyDir = fixture();
    const objectiveChunk = incompressibleBytes(112_000);
    write(objectiveOnlyDir, "_next/static/chunks/app.js", objectiveChunk);
    write(
      objectiveOnlyDir,
      "index.html",
      '<!doctype html><script src="/_next/static/chunks/app.js"></script>',
    );
    write(objectiveOnlyDir, ".htaccess", "");
    const objectiveResult = validate(objectiveOnlyDir);
    expect(objectiveResult.performanceViolations.map((r: { file: string }) => r.file)).toEqual([
      "index.html",
    ]);
    expect(objectiveResult.releaseBudgetViolations).toEqual([]);
    expect(objectiveResult.failures).toEqual([]);

    const ceilingExceededDir = fixture();
    const oversizedChunk = incompressibleBytes(136_000);
    write(ceilingExceededDir, "_next/static/chunks/app.js", oversizedChunk);
    write(
      ceilingExceededDir,
      "index.html",
      '<!doctype html><script src="/_next/static/chunks/app.js"></script>',
    );
    write(ceilingExceededDir, ".htaccess", "");
    const exceededResult = validate(ceilingExceededDir);
    expect(exceededResult.releaseBudgetViolations.map((r: { file: string }) => r.file)).toEqual([
      "index.html",
    ]);
    expect(exceededResult.failures.some((msg: string) => msg.includes("ceiling exceeded"))).toBe(
      true,
    );
  });
});
