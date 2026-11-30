import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { parseFrontmatter } from "@/lib/frontmatter";

export interface AboutSection {
  id: string;
  title: string;
  order: number;
  body: string;
}

const ABOUT_DIRECTORY = path.join(process.cwd(), "src", "content", "about");

function parseSection(fileName: string): AboutSection {
  const { data, body } = parseFrontmatter(
    readFileSync(path.join(ABOUT_DIRECTORY, fileName), "utf8"),
  );
  const record = (data ?? {}) as Record<string, unknown>;
  if (typeof record.title !== "string" || typeof record.order !== "number") {
    throw new Error(`About section ${fileName} needs a string "title" and numeric "order".`);
  }
  return { id: fileName.replace(/\.md$/, ""), title: record.title, order: record.order, body };
}

/** About page sections, in their declared order. */
export function getAboutSections(): AboutSection[] {
  return readdirSync(ABOUT_DIRECTORY)
    .filter((file) => file.endsWith(".md"))
    .map(parseSection)
    .sort((a, b) => a.order - b.order);
}
