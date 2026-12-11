import fs from "node:fs/promises";
import path from "node:path";

const ROOT = path.join(process.cwd(), "sample-docs");

function isTextLike(name) {
  return /\.(md|txt|markdown|mdx|json|csv|log)$/i.test(name);
}

function toRelative(absolutePath) {
  const relative = path.relative(ROOT, absolutePath);
  return relative === "" ? "." : relative.split(path.sep).join("/");
}

function resolveSafe(target = ".") {
  if (!target || target === "." || target === "/") return ROOT;
  const absolute = path.resolve(ROOT, target);
  const rootWithSep = ROOT.endsWith(path.sep) ? ROOT : ROOT + path.sep;
  if (absolute !== ROOT && !absolute.startsWith(rootWithSep)) {
    throw new Error("허용되지 않은 경로입니다.");
  }
  return absolute;
}

async function buildTree(absolute, depth = 4) {
  if (depth < 0) return [];
  const entries = await fs.readdir(absolute, { withFileTypes: true });
  const nodes = [];

  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    if (entry.name.startsWith(".")) continue;
    const absoluteChild = path.join(absolute, entry.name);
    if (entry.isDirectory()) {
      nodes.push({
        name: entry.name,
        type: "dir",
        path: toRelative(absoluteChild),
        isText: false,
        children: await buildTree(absoluteChild, depth - 1),
      });
    } else if (entry.isFile()) {
      nodes.push({
        name: entry.name,
        type: "file",
        path: toRelative(absoluteChild),
        isText: isTextLike(entry.name),
      });
    }
  }

  return nodes;
}

export function getRootPath() {
  return ROOT;
}

export async function getDirectoryTree(target = ".") {
  const absolute = resolveSafe(target);
  return buildTree(absolute);
}

export async function readTextFile(target) {
  const absolute = resolveSafe(target);
  const content = await fs.readFile(absolute, "utf8");
  return {
    path: toRelative(absolute),
    absolutePath: absolute,
    content,
  };
}
