import { lstatSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { parseFrontmatter } from "@/lib/frontmatter";

export interface AboutSection {
  id: string;
  title: string;
  order: number;
  body: string;
}

const ABOUT_DIRECTORY = path.join(process.cwd(), "src", "content", "about");
const ABOUT_FILE_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*\.md$/;
const ABOUT_KEYS = new Set(["title", "order"]);

function fail(source: string, message: string): never {
  throw new Error(`Invalid about content ${source}: ${message}`);
}

function assertDirectory(filePath: string, source: string): void {
  const stats = lstatSync(filePath);
  if (stats.isSymbolicLink() || !stats.isDirectory()) {
    fail(source, "must be a regular directory and not a symbolic link.");
  }
}

function readAboutFile(filePath: string, source: string): string {
  const stats = lstatSync(filePath);
  if (stats.isSymbolicLink() || !stats.isFile()) {
    fail(source, "must be a regular file and not a symbolic link.");
  }
  return readFileSync(filePath, "utf8");
}

export function parseAboutSection(fileContents: string, fileName: string): AboutSection {
  if (!ABOUT_FILE_NAME.test(fileName)) {
    fail(fileName, 'file name must be lowercase kebab-case with a ".md" extension.');
  }
  const { data, body } = parseFrontmatter(fileContents, `about section ${fileName}`);
  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    fail(fileName, "frontmatter must be a mapping.");
  }
  const record = data as Record<string, unknown>;
  const unexpected = Object.keys(record).filter((key) => !ABOUT_KEYS.has(key));
  if (unexpected.length > 0) {
    fail(fileName, `frontmatter has unexpected field "${unexpected.join('", "')}".`);
  }
  if (typeof record.title !== "string" || record.title.trim() === "") {
    fail(fileName, '"title" must be a non-empty string.');
  }
  if (!Number.isSafeInteger(record.order) || (record.order as number) < 0) {
    fail(fileName, '"order" must be a non-negative integer.');
  }
  return {
    id: fileName.slice(0, -3),
    title: record.title.trim(),
    order: record.order as number,
    body,
  };
}

/** About page sections, in their declared order. */
export function getAboutSections(): AboutSection[] {
  assertDirectory(ABOUT_DIRECTORY, "src/content/about");
  return readdirSync(ABOUT_DIRECTORY, { withFileTypes: true })
    .filter((entry) => entry.name !== "announcements.json")
    .map((entry) => {
      const source = `src/content/about/${entry.name}`;
      if (!ABOUT_FILE_NAME.test(entry.name)) {
        fail(source, 'content files must be lowercase kebab-case ".md" files.');
      }
      const filePath = path.join(ABOUT_DIRECTORY, entry.name);
      return parseAboutSection(readAboutFile(filePath, source), entry.name);
    })
    .sort((a, b) => a.order - b.order);
}
