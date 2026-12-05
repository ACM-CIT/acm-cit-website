import { parseDocument } from "yaml";

export interface FrontmatterDocument {
  data: unknown;
  body: string;
}

export const MAX_MARKDOWN_DOCUMENT_BYTES = 256 * 1024;
export const MAX_FRONTMATTER_BYTES = 32 * 1024;
const MAX_YAML_ALIAS_COUNT = 20;
const FRONTMATTER_PATTERN = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/;

function byteLength(value: string): number {
  return new TextEncoder().encode(value).byteLength;
}

function fail(source: string, message: string): never {
  throw new Error(`Invalid frontmatter in ${source}: ${message}`);
}

/** Splits a bounded Markdown file into strict YAML frontmatter and a Markdown body. */
export function parseFrontmatter(sourceText: string, source = "document"): FrontmatterDocument {
  const documentBytes = byteLength(sourceText);
  if (documentBytes > MAX_MARKDOWN_DOCUMENT_BYTES) {
    fail(source, `document exceeds ${MAX_MARKDOWN_DOCUMENT_BYTES} bytes.`);
  }

  const match = FRONTMATTER_PATTERN.exec(sourceText);
  if (!match) fail(source, "missing YAML block delimited by '---'.");
  const [, yamlSource = "", body = ""] = match;
  if (byteLength(yamlSource) > MAX_FRONTMATTER_BYTES) {
    fail(source, `YAML block exceeds ${MAX_FRONTMATTER_BYTES} bytes.`);
  }

  const document = parseDocument(yamlSource, {
    prettyErrors: false,
    uniqueKeys: true,
  });
  if (document.errors.length > 0) {
    fail(source, document.errors[0]?.message.replace(/\s+/g, " ") ?? "malformed YAML.");
  }

  try {
    return {
      data: document.toJS({ maxAliasCount: MAX_YAML_ALIAS_COUNT }),
      body: body.trim(),
    };
  } catch (error) {
    fail(source, error instanceof Error ? error.message : "YAML alias expansion failed.");
  }
}
