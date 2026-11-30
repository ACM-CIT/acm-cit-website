import { parse } from "yaml";

export interface FrontmatterDocument {
  data: unknown;
  body: string;
}

const FRONTMATTER_PATTERN = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/;

/** Splits a Markdown file into its YAML frontmatter and Markdown body. */
export function parseFrontmatter(source: string): FrontmatterDocument {
  const match = FRONTMATTER_PATTERN.exec(source);
  if (!match) {
    throw new Error("Missing YAML frontmatter block delimited by '---'.");
  }
  const [, yamlSource = "", body = ""] = match;
  return { data: parse(yamlSource), body: body.trim() };
}
