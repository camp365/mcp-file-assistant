import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import {
  connectMcp,
  getDirectoryTree,
  getRootPath,
  listDirectory,
  readTextFile,
} from "./mcpClient.js";
import {
  analyzeAll,
  extractKeywords,
  recommendTitles,
  summarizeFile,
} from "./analyze.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.resolve(__dirname, "../../.env");
const envResult = dotenv.config({ path: envPath });
if (envResult.error) {
  console.warn(`[env] .env 로드 실패: ${envPath} (${envResult.error.message})`);
} else {
  console.log(`[env] loaded: ${envPath}`);
}

const app = express();
const PORT = Number(process.env.PORT) || 3001;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:5173";

app.use(
  cors({
    origin: CLIENT_ORIGIN,
  })
);
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_req, res) => {
  const apiKey = process.env.OPENAI_API_KEY?.trim() || "";
  res.json({
    ok: true,
    mcpRoot: getRootPath(),
    hasOpenAIKey: Boolean(
      apiKey && !apiKey.startsWith("sk-your-") && apiKey !== "sk-..."
    ),
  });
});

app.get("/api/root", (_req, res) => {
  res.json({ rootPath: getRootPath() });
});

app.get("/api/tree", async (req, res) => {
  try {
    const target = typeof req.query.path === "string" ? req.query.path : ".";
    const tree = await getDirectoryTree(target);
    res.json({ rootPath: getRootPath(), path: target, tree });
  } catch (error) {
    res.status(500).json({ error: error.message || "디렉터리 조회 실패" });
  }
});

app.get("/api/list", async (req, res) => {
  try {
    const target = typeof req.query.path === "string" ? req.query.path : ".";
    const entries = await listDirectory(target);
    res.json({ rootPath: getRootPath(), path: target, entries });
  } catch (error) {
    res.status(500).json({ error: error.message || "목록 조회 실패" });
  }
});

app.get("/api/file", async (req, res) => {
  try {
    const target = typeof req.query.path === "string" ? req.query.path : "";
    if (!target) {
      return res.status(400).json({ error: "path 쿼리가 필요합니다." });
    }
    const file = await readTextFile(target);
    res.json(file);
  } catch (error) {
    res.status(500).json({ error: error.message || "파일 읽기 실패" });
  }
});

app.post("/api/analyze", async (req, res) => {
  try {
    const { path: filePath, mode = "all", content: rawContent } = req.body || {};
    if (!filePath && !rawContent) {
      return res.status(400).json({ error: "path 또는 content가 필요합니다." });
    }

    let content = rawContent;
    let resolvedPath = filePath || "inline";
    if (!content) {
      const file = await readTextFile(filePath);
      content = file.content;
      resolvedPath = file.path;
    }

    if (!content?.trim()) {
      return res.status(400).json({ error: "분석할 본문이 비어 있습니다." });
    }

    if (mode === "summary") {
      const summary = await summarizeFile(content, resolvedPath);
      return res.json({ mode, path: resolvedPath, summary });
    }
    if (mode === "keywords") {
      const keywords = await extractKeywords(content, resolvedPath);
      return res.json({ mode, path: resolvedPath, keywords });
    }
    if (mode === "titles") {
      const titles = await recommendTitles(content, resolvedPath);
      return res.json({ mode, path: resolvedPath, titles });
    }

    const result = await analyzeAll(content, resolvedPath);
    return res.json({ mode: "all", path: resolvedPath, ...result });
  } catch (error) {
    res.status(500).json({ error: error.message || "분석 실패" });
  }
});

const clientDist = path.resolve(__dirname, "../../client/dist");
app.use(express.static(clientDist));
app.get(/^(?!\/api).*/, (req, res, next) => {
  if (req.method !== "GET") return next();
  res.sendFile(path.join(clientDist, "index.html"), (err) => {
    if (err) next();
  });
});

async function boot() {
  try {
    const { rootPath } = await connectMcp(process.env.MCP_ROOT_PATH);
    console.log(`[mcp] File Server connected: ${rootPath}`);
  } catch (error) {
    console.error("[mcp] 연결 실패:", error.message);
    process.exit(1);
  }

  app.listen(PORT, () => {
    console.log(`[server] http://localhost:${PORT}`);
  });
}

boot();
