import path from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "../..");

let client = null;
let rootPath = null;

function resolveRootPath(configured) {
  const raw = configured?.trim() || "./sample-docs";
  return path.isAbsolute(raw) ? path.normalize(raw) : path.resolve(projectRoot, raw);
}

function extractText(result) {
  if (!result) return "";
  if (typeof result.structuredContent?.content === "string") {
    return result.structuredContent.content;
  }
  const parts = Array.isArray(result.content) ? result.content : [];
  return parts
    .filter((part) => part?.type === "text" && typeof part.text === "string")
    .map((part) => part.text)
    .join("\n");
}

export function getRootPath() {
  return rootPath;
}

export async function connectMcp(configuredRoot) {
  if (client) {
    try {
      await client.close();
    } catch {
      // ignore close errors during reconnect
    }
    client = null;
  }

  rootPath = resolveRootPath(configuredRoot);

  const transport = new StdioClientTransport({
    command: process.platform === "win32" ? "npx.cmd" : "npx",
    args: ["-y", "@modelcontextprotocol/server-filesystem", rootPath],
    stderr: "pipe",
  });

  client = new Client({ name: "mcp-file-assistant", version: "1.0.0" });
  await client.connect(transport);
  return { rootPath };
}

function assertConnected() {
  if (!client || !rootPath) {
    throw new Error("MCP File Server에 연결되어 있지 않습니다.");
  }
}

export function toAbsolutePath(relativeOrAbsolute) {
  assertConnected();
  if (!relativeOrAbsolute || relativeOrAbsolute === "." || relativeOrAbsolute === "/") {
    return rootPath;
  }
  const candidate = path.isAbsolute(relativeOrAbsolute)
    ? path.normalize(relativeOrAbsolute)
    : path.normalize(path.join(rootPath, relativeOrAbsolute));

  const rootWithSep = rootPath.endsWith(path.sep) ? rootPath : rootPath + path.sep;
  if (candidate !== rootPath && !candidate.startsWith(rootWithSep)) {
    throw new Error("허용되지 않은 경로입니다. MCP_ROOT_PATH 하위만 접근할 수 있습니다.");
  }
  return candidate;
}

export function toRelativePath(absolutePath) {
  assertConnected();
  const relative = path.relative(rootPath, absolutePath);
  return relative === "" ? "." : relative.split(path.sep).join("/");
}

function parseListDirectory(text) {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const match = line.match(/^\[(DIR|FILE)\]\s+(.+)$/i);
      if (!match) return null;
      return {
        type: match[1].toUpperCase() === "DIR" ? "dir" : "file",
        name: match[2],
      };
    })
    .filter(Boolean);
}

function isTextLike(name) {
  return /\.(md|txt|markdown|mdx|json|csv|log)$/i.test(name);
}

export async function listDirectory(targetPath = ".") {
  assertConnected();
  const absolute = toAbsolutePath(targetPath);
  const result = await client.callTool({
    name: "list_directory",
    arguments: { path: absolute },
  });
  const entries = parseListDirectory(extractText(result));
  return entries.map((entry) => {
    const absoluteChild = path.join(absolute, entry.name);
    return {
      name: entry.name,
      type: entry.type,
      path: toRelativePath(absoluteChild),
      absolutePath: absoluteChild,
      isText: entry.type === "file" ? isTextLike(entry.name) : false,
    };
  });
}

export async function getDirectoryTree(targetPath = ".", depth = 3) {
  assertConnected();
  const absolute = toAbsolutePath(targetPath);

  try {
    const result = await client.callTool({
      name: "directory_tree",
      arguments: { path: absolute },
    });
    const raw = extractText(result);
    try {
      const parsed = JSON.parse(raw);
      return normalizeTree(parsed, absolute);
    } catch {
      // fall through to recursive list
    }
  } catch {
    // older servers may not expose directory_tree
  }

  return buildTreeRecursive(absolute, depth);
}

function normalizeTree(node, absoluteBase) {
  if (!node) return [];
  const children = Array.isArray(node) ? node : node.children || [];
  return children.map((child) => {
    const name = child.name || child.path || "unknown";
    const type =
      child.type === "directory" || child.type === "dir" || child.children
        ? "dir"
        : "file";
    const absoluteChild = path.join(absoluteBase, name);
    return {
      name,
      type,
      path: toRelativePath(absoluteChild),
      absolutePath: absoluteChild,
      isText: type === "file" ? isTextLike(name) : false,
      children:
        type === "dir"
          ? normalizeTree(child, absoluteChild)
          : undefined,
    };
  });
}

async function buildTreeRecursive(absolute, depth) {
  if (depth < 0) return [];
  const entries = await listDirectory(toRelativePath(absolute));
  const nodes = [];
  for (const entry of entries) {
    if (entry.type === "dir") {
      nodes.push({
        ...entry,
        children: await buildTreeRecursive(entry.absolutePath, depth - 1),
      });
    } else {
      nodes.push(entry);
    }
  }
  return nodes;
}

export async function readTextFile(targetPath) {
  assertConnected();
  const absolute = toAbsolutePath(targetPath);
  let result;
  try {
    result = await client.callTool({
      name: "read_text_file",
      arguments: { path: absolute },
    });
  } catch {
    result = await client.callTool({
      name: "read_file",
      arguments: { path: absolute },
    });
  }
  return {
    path: toRelativePath(absolute),
    absolutePath: absolute,
    content: extractText(result),
  };
}
