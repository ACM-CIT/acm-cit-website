import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Module boundaries from ARCHITECTURE.md, enforced as import restrictions.
// Each entry lists the module import paths that a source area must never use.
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
        ],
      },
    ],
  },
});

const FEATURES = ["events", "people", "about", "contact"];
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
        ...(name === "contact" ? ["@/content/**"] : otherContent(name)),
      ],
    ),
  ),
  boundary(
    ["src/components/ui/**"],
    ["@/app/**", "@/features/**", "@/content/**", "@/components/shell/**"],
  ),
  boundary(["src/components/shell/**"], ["@/app/**", "@/features/**", "@/content/**"]),
  boundary(["src/lib/**"], ["@/app/**", "@/features/**", "@/components/**", "@/content/**"]),
  boundary(["src/types/**"], ["@/*", "@/**"]),
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "coverage/**",
    ".local-evidence/**",
    "next-env.d.ts",
  ]),
]);
