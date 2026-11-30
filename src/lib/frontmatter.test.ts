import { describe, expect, it } from "vitest";
import {
  MAX_FRONTMATTER_BYTES,
  MAX_MARKDOWN_DOCUMENT_BYTES,
  parseFrontmatter,
} from "@/lib/frontmatter";

function document(frontmatter: string, body = "Body"): string {
  return `---\n${frontmatter}\n---\n${body}`;
}

describe("parseFrontmatter", () => {
  it("rejects duplicate YAML keys with a source-labelled error", () => {
    expect(() => parseFrontmatter(document("title: One\ntitle: Two"), "duplicate.md")).toThrow(
      /duplicate\.md: Map keys must be unique/,
    );
  });

  it("rejects malformed YAML", () => {
    expect(() => parseFrontmatter(document("items: [one"), "malformed.md")).toThrow(
      /malformed\.md/,
    );
  });

  it("caps YAML alias expansion", () => {
    const aliases = Array.from({ length: 21 }, (_, index) => `copy${index}: *value`).join("\n");
    expect(() =>
      parseFrontmatter(document(`base: &value [one, two]\n${aliases}`), "aliases.md"),
    ).toThrow(/aliases\.md: Excessive alias count/);
  });

  it("rejects oversized frontmatter", () => {
    const source = document(`value: "${"x".repeat(MAX_FRONTMATTER_BYTES)}"`);
    expect(() => parseFrontmatter(source, "frontmatter-size.md")).toThrow(/YAML block exceeds/);
  });

  it("rejects oversized Markdown documents", () => {
    const source = document("title: Example", "x".repeat(MAX_MARKDOWN_DOCUMENT_BYTES));
    expect(() => parseFrontmatter(source, "document-size.md")).toThrow(/document exceeds/);
  });
});
