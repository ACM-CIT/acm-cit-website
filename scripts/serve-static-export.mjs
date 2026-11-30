import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPOSITORY_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIRECTORY = path.join(REPOSITORY_ROOT, "out");
const NOT_FOUND_FILE = path.join(OUT_DIRECTORY, "404.html");
const HOST = "127.0.0.1";
const PORT = Number.parseInt(process.env.PORT ?? "4173", 10);

const CONTENT_TYPES = new Map([
  [".css", "text/css; charset=utf-8"],
  [".gif", "image/gif"],
  [".html", "text/html; charset=utf-8"],
  [".ico", "image/x-icon"],
  [".jpeg", "image/jpeg"],
  [".jpg", "image/jpeg"],
  [".js", "text/javascript; charset=utf-8"],
  [".json", "application/json; charset=utf-8"],
  [".png", "image/png"],
  [".svg", "image/svg+xml"],
  [".txt", "text/plain; charset=utf-8"],
  [".webp", "image/webp"],
  [".woff", "font/woff"],
  [".woff2", "font/woff2"],
]);

if (!existsSync(NOT_FOUND_FILE)) {
  throw new Error('Static export does not exist. Run "npm run build" before browser tests.');
}
if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65_535) {
  throw new Error(`Invalid PORT: ${process.env.PORT}`);
}

function resolveRequestFile(requestUrl) {
  const rawPath = (requestUrl ?? "/").split(/[?#]/, 1)[0] ?? "/";
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(rawPath);
  } catch {
    return undefined;
  }

  if (
    !decodedPath.startsWith("/") ||
    decodedPath.includes("\0") ||
    decodedPath.includes("\\") ||
    decodedPath.split("/").includes("..")
  ) {
    return undefined;
  }

  const relativeUrlPath = decodedPath.endsWith("/") ? `${decodedPath}index.html` : decodedPath;
  const candidate = path.resolve(OUT_DIRECTORY, `.${relativeUrlPath}`);
  const relativeFile = path.relative(OUT_DIRECTORY, candidate);
  if (relativeFile.startsWith("..") || path.isAbsolute(relativeFile)) return undefined;
  return candidate;
}

function isFile(file) {
  return existsSync(file) && statSync(file).isFile();
}

// Next's static export stores segment-prefetch payloads in nested directories while the
// browser requests their dot-delimited form. Mirror that build-time URL mapping locally.
function resolveSegmentPrefetchFile(requestFile) {
  const parts = path.basename(requestFile).split(".");
  if (parts.length < 4 || parts[0] !== "__next" || parts.at(-1) !== "txt") return undefined;
  return path.join(
    path.dirname(requestFile),
    `${parts[0]}.${parts[1]}`,
    ...parts.slice(2, -2),
    `${parts.at(-2)}.txt`,
  );
}

function sendFile(response, file, status, method) {
  const stats = statSync(file);
  response.writeHead(status, {
    "Content-Length": stats.size,
    "Content-Type":
      CONTENT_TYPES.get(path.extname(file).toLowerCase()) ?? "application/octet-stream",
    "X-Content-Type-Options": "nosniff",
  });
  if (method === "HEAD") response.end();
  else createReadStream(file).pipe(response);
}

const server = createServer((request, response) => {
  const method = request.method ?? "GET";
  if (method !== "GET" && method !== "HEAD") {
    response.writeHead(405, { Allow: "GET, HEAD" });
    response.end();
    return;
  }

  const directRequestFile = resolveRequestFile(request.url);
  const requestFile =
    directRequestFile && !isFile(directRequestFile)
      ? resolveSegmentPrefetchFile(directRequestFile)
      : directRequestFile;
  if (requestFile && isFile(requestFile)) {
    sendFile(response, requestFile, 200, method);
    return;
  }
  sendFile(response, NOT_FOUND_FILE, 404, method);
});

server.listen(PORT, HOST, () => {
  console.log(`Static export available at http://${HOST}:${PORT}`);
});

function closeServer() {
  server.close(() => process.exit(0));
}

process.on("SIGINT", closeServer);
process.on("SIGTERM", closeServer);
