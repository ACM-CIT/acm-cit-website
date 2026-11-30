import { builtinModules } from "node:module";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import ts from "typescript";

const REPOSITORY_ROOT = path.resolve(import.meta.dirname, "..");
const SOURCE_ROOT = path.join(REPOSITORY_ROOT, "src");
const CODE_EXTENSIONS = new Set([".ts", ".tsx", ".mts", ".js", ".jsx", ".mjs"]);
const RESOLUTION_EXTENSIONS = [...CODE_EXTENSIONS, ".json", ".md"];
const NODE_BUILTINS = new Set([...builtinModules, ...builtinModules.map((name) => `node:${name}`)]);
const APPROVED_FEATURES = new Set(["events", "people", "about", "contact"]);
const FEATURE_CONTENT_ACCESS = new Map([
  ["events", "events"],
  ["people", "people"],
  ["about", "about"],
  ["contact", undefined],
]);

function toRepositoryPath(filePath) {
  return path.relative(REPOSITORY_ROOT, filePath).split(path.sep).join("/");
}

function listFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const filePath = path.join(directory, entry.name);
    return entry.isDirectory() ? listFiles(filePath) : [filePath];
  });
}

function scriptKind(filePath) {
  return filePath.endsWith(".tsx") || filePath.endsWith(".jsx")
    ? ts.ScriptKind.TSX
    : ts.ScriptKind.TS;
}

function readModuleReferences(filePath, sourceText) {
  const sourceFile = ts.createSourceFile(
    filePath,
    sourceText,
    ts.ScriptTarget.Latest,
    true,
    scriptKind(filePath),
  );
  const references = [];

  function add(specifier, kind, typeOnly = false) {
    references.push({ specifier, kind, typeOnly });
  }

  function visit(node) {
    if (ts.isImportDeclaration(node) && ts.isStringLiteralLike(node.moduleSpecifier)) {
      add(node.moduleSpecifier.text, "import", Boolean(node.importClause?.isTypeOnly));
    } else if (ts.isExportDeclaration(node) && node.moduleSpecifier) {
      if (ts.isStringLiteralLike(node.moduleSpecifier)) {
        add(node.moduleSpecifier.text, "re-export", node.isTypeOnly);
      }
    } else if (
      ts.isImportEqualsDeclaration(node) &&
      ts.isExternalModuleReference(node.moduleReference) &&
      node.moduleReference.expression &&
      ts.isStringLiteralLike(node.moduleReference.expression)
    ) {
      add(node.moduleReference.expression.text, "import-equals", node.isTypeOnly);
    } else if (ts.isCallExpression(node)) {
      const isDynamicImport = node.expression.kind === ts.SyntaxKind.ImportKeyword;
      const isRequire = ts.isIdentifier(node.expression) && node.expression.text === "require";
      if (isDynamicImport || isRequire) {
        const argument = node.arguments[0];
        if (!argument || !ts.isStringLiteralLike(argument)) {
          add("<non-literal>", isDynamicImport ? "dynamic import" : "require");
        } else {
          add(argument.text, isDynamicImport ? "dynamic import" : "require");
        }
      }
    }
    ts.forEachChild(node, visit);
  }

  visit(sourceFile);
  return references;
}

function resolveInternalModule(fromFile, specifier, availableFiles) {
  let basePath;
  if (specifier.startsWith("@/")) {
    basePath = path.join(SOURCE_ROOT, specifier.slice(2));
  } else if (specifier.startsWith(".")) {
    basePath = path.resolve(path.dirname(fromFile), specifier);
  } else {
    return undefined;
  }

  const candidates = [
    basePath,
    ...RESOLUTION_EXTENSIONS.map((extension) => `${basePath}${extension}`),
    ...RESOLUTION_EXTENSIONS.map((extension) => path.join(basePath, `index${extension}`)),
  ];
  return candidates.find((candidate) => availableFiles.has(path.normalize(candidate)));
}

function layerOf(filePath) {
  const relative = path.relative(SOURCE_ROOT, filePath).split(path.sep).join("/");
  const parts = relative.split("/");
  if (parts[0] === "features") return { layer: "feature", name: parts[1] };
  if (parts[0] === "content") return { layer: "content", name: parts[1] };
  if (parts[0] === "components") return { layer: parts[1] };
  return { layer: parts[0] };
}

function isAllowedEdge(source, target) {
  const from = layerOf(source);
  const to = layerOf(target);
  if (from.layer === "feature" && !APPROVED_FEATURES.has(from.name)) return false;
  if (to.layer === "feature" && !APPROVED_FEATURES.has(to.name)) return false;
  if (from.layer === to.layer && from.name === to.name) return true;

  if (from.layer === "app") {
    return ["feature", "shell", "ui", "lib", "types"].includes(to.layer);
  }
  if (from.layer === "feature") {
    return (
      (to.layer === "content" && FEATURE_CONTENT_ACCESS.get(from.name) === to.name) ||
      ["ui", "lib", "types"].includes(to.layer)
    );
  }
  if (from.layer === "ui") return ["lib"].includes(to.layer);
  if (from.layer === "shell") return ["ui", "lib", "types"].includes(to.layer);
  if (from.layer === "lib") return to.layer === "types";
  return false;
}

function findCycles(graph) {
  const cycles = [];
  const state = new Map();
  const stack = [];

  function visit(node) {
    state.set(node, "visiting");
    stack.push(node);
    for (const target of graph.get(node) ?? []) {
      if (state.get(target) === "visiting") {
        const start = stack.indexOf(target);
        cycles.push([...stack.slice(start), target]);
      } else if (!state.has(target)) {
        visit(target);
      }
    }
    stack.pop();
    state.set(node, "visited");
  }

  for (const node of graph.keys()) if (!state.has(node)) visit(node);
  return cycles;
}

function analyzeSources(sourceMap) {
  const availableFiles = new Set(sourceMap.keys());
  const violations = [];
  const edges = [];
  const graph = new Map([...availableFiles].map((file) => [file, new Set()]));

  for (const [filePath, sourceText] of sourceMap) {
    const repositoryPath = toRepositoryPath(filePath);
    const relativeToSource = path.relative(SOURCE_ROOT, filePath);
    const extension = path.extname(filePath);

    if (relativeToSource.split(path.sep).includes("content") && CODE_EXTENSIONS.has(extension)) {
      violations.push(`${repositoryPath}: executable code is forbidden under src/content`);
    }
    const sourceLayer = layerOf(filePath);
    if (sourceLayer.layer === "feature" && !APPROVED_FEATURES.has(sourceLayer.name)) {
      violations.push(`${repositoryPath}: unapproved feature domain "${sourceLayer.name}"`);
    }
    if (/^index\.(?:ts|tsx|mts|js|jsx|mjs)$/.test(path.basename(filePath))) {
      violations.push(`${repositoryPath}: barrel index files are forbidden`);
    }

    for (const reference of readModuleReferences(filePath, sourceText)) {
      const label = `${repositoryPath}: ${reference.kind} "${reference.specifier}"`;
      if (reference.specifier === "<non-literal>") {
        violations.push(`${label} cannot be checked statically`);
        continue;
      }
      if (reference.specifier.split("/").includes("..")) {
        violations.push(`${label} uses a forbidden parent-relative path`);
      }

      const fromLayer = layerOf(filePath).layer;
      if (
        ["app", "ui", "shell"].includes(fromLayer) &&
        !reference.typeOnly &&
        NODE_BUILTINS.has(reference.specifier)
      ) {
        violations.push(`${label} introduces a runtime Node.js built-in`);
      }

      const target = resolveInternalModule(filePath, reference.specifier, availableFiles);
      if (!target) continue;
      edges.push({ source: filePath, target, ...reference });
      if (CODE_EXTENSIONS.has(path.extname(target))) graph.get(filePath)?.add(target);
      if (!isAllowedEdge(filePath, target)) {
        violations.push(`${label} crosses a forbidden boundary to ${toRepositoryPath(target)}`);
      }
    }
  }

  for (const cycle of findCycles(graph)) {
    violations.push(`dependency cycle: ${cycle.map(toRepositoryPath).join(" -> ")}`);
  }

  return { violations, edges, graph };
}

function runSelfTests() {
  const virtual = (relativeSources) =>
    new Map(
      Object.entries(relativeSources).map(([name, source]) => [
        path.join(SOURCE_ROOT, name),
        source,
      ]),
    );
  const probes = [
    {
      name: "alias boundary",
      sources: {
        "app/probe.ts": 'import data from "@/content/people/people.json";',
        "content/people/people.json": "{}",
      },
      expected: "forbidden boundary",
    },
    {
      name: "parent-relative bypass",
      sources: {
        "features/events/probe.ts": 'import value from "../people/probe";',
        "features/people/probe.ts": "export default 1;",
      },
      expected: "parent-relative",
    },
    {
      name: "re-export boundary",
      sources: {
        "features/events/probe.ts": 'export { value } from "@/features/people/probe";',
        "features/people/probe.ts": "export const value = 1;",
      },
      expected: "re-export",
    },
    {
      name: "dynamic import boundary",
      sources: {
        "components/ui/probe.ts": 'export const value = import("@/features/events/probe");',
        "features/events/probe.ts": "export const value = 1;",
      },
      expected: "dynamic import",
    },
    {
      name: "contact content dynamic import",
      sources: {
        "features/contact/probe.ts": 'export const value = import("@/content/contact/probe.json");',
        "content/contact/probe.json": "{}",
      },
      expected: "dynamic import",
    },
    {
      name: "unapproved feature domain",
      sources: {
        "features/media/probe.ts": "export const value = 1;",
      },
      expected: "unapproved feature domain",
    },
    {
      name: "cycle",
      sources: {
        "app/a.ts": 'import "@/app/b";',
        "app/b.ts": 'import "@/app/a";',
      },
      expected: "dependency cycle",
    },
  ];

  for (const probe of probes) {
    const result = analyzeSources(virtual(probe.sources));
    if (!result.violations.some((message) => message.includes(probe.expected))) {
      throw new Error(`Architecture self-test failed: ${probe.name}.`);
    }
  }
  return probes.length;
}

const selfTestCount = runSelfTests();
const sourceFiles = listFiles(SOURCE_ROOT).filter((file) =>
  CODE_EXTENSIONS.has(path.extname(file)),
);
const allFiles = listFiles(SOURCE_ROOT);
const sourceMap = new Map(sourceFiles.map((file) => [file, readFileSync(file, "utf8")]));
for (const file of allFiles) if (!sourceMap.has(file)) sourceMap.set(file, "");
const result = analyzeSources(sourceMap);

console.log("Application dependency graph:");
for (const edge of result.edges.sort((a, b) =>
  `${toRepositoryPath(a.source)}:${toRepositoryPath(a.target)}`.localeCompare(
    `${toRepositoryPath(b.source)}:${toRepositoryPath(b.target)}`,
  ),
)) {
  console.log(
    `  ${toRepositoryPath(edge.source)} -> ${toRepositoryPath(edge.target)} (${edge.kind})`,
  );
}
console.log(
  `Architecture summary: ${sourceFiles.length} code modules, ${result.edges.length} internal edges, ${selfTestCount} forbidden probes passed.`,
);

if (result.violations.length > 0) {
  console.error("Architecture violations:");
  for (const violation of result.violations) console.error(`  - ${violation}`);
  process.exitCode = 1;
} else {
  console.log("Architecture check passed: no forbidden edge or cycle found.");
}
