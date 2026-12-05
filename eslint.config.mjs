import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Module boundaries from ARCHITECTURE.md, enforced as import restrictions.
// Cross-module imports use the @ alias. Banning parent-relative imports prevents
// ../../ paths from bypassing the alias-based feature and layer restrictions.
const boundary = (files, forbidden) => ({
  files,
  rules: {
    "no-restricted-imports": [
      "error",
      {
        patterns: [
          {
            group: forbidden,
            message: "Import crosses a forbidden module boundary. See ARCHITECTURE.md.",
          },
          {
            group: ["../**"],
            message: "Parent-relative imports are prohibited. Use the @ alias across modules.",
          },
        ],
      },
    ],
  },
});

const FEATURES = ["events", "people", "about", "contact", "home"];
const otherFeatures = (self) =>
  FEATURES.filter((name) => name !== self).map((name) => `@/features/${name}/**`);
const otherContent = (self) =>
  FEATURES.filter((name) => name !== self).map((name) => `@/content/${name}/**`);

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      "react/no-danger": "error",
    },
  },
  boundary(["src/app/**"], ["@/content/**"]),
  ...FEATURES.map((name) =>
    boundary(
      [`src/features/${name}/**`],
      [
        "@/app/**",
        "@/components/shell/**",
        ...otherFeatures(name),
        ...(name === "contact" || name === "home" ? ["@/content/**"] : otherContent(name)),
      ],
    ),
  ),
  boundary(
    ["src/components/ui/**"],
    ["@/app/**", "@/features/**", "@/content/**", "@/components/shell/**", "@/types/**"],
  ),
  boundary(["src/components/shell/**"], ["@/app/**", "@/features/**", "@/content/**"]),
  boundary(["src/lib/**"], ["@/app/**", "@/features/**", "@/components/**", "@/content/**"]),
  {
    files: ["src/types/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [{ regex: ".+", message: "Shared types must have no imports." }],
        },
      ],
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "TSImportType, TSImportEqualsDeclaration[moduleReference.type='TSExternalModuleReference'], ImportExpression, CallExpression[callee.name='require']",
          message: "Shared types must have no imports.",
        },
      ],
    },
  },
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "coverage/**",
    ".local-evidence/**",
    "next-env.d.ts",
  ]),
]);
