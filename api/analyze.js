import {
  analyzeAll,
  extractKeywords,
  recommendTitles,
  summarizeFile,
} from "./_lib/analyze.js";
import { readTextFile } from "./_lib/files.js";
import { handleOptions, readJsonBody, sendJson } from "./_lib/http.js";

export const config = {
  maxDuration: 60,
};

export default async function handler(req, res) {
  if (handleOptions(req, res)) return;
  if (req.method !== "POST") {
    return sendJson(res, 405, { error: "POST만 지원합니다." });
  }

  try {
    const body = await readJsonBody(req);
    const { path: filePath, mode = "all", content: rawContent } = body || {};
    if (!filePath && !rawContent) {
      return sendJson(res, 400, { error: "path 또는 content가 필요합니다." });
    }

    let content = rawContent;
    let resolvedPath = filePath || "inline";
    if (!content) {
      const file = await readTextFile(filePath);
      content = file.content;
      resolvedPath = file.path;
    }

    if (!content?.trim()) {
      return sendJson(res, 400, { error: "분석할 본문이 비어 있습니다." });
    }

    if (mode === "summary") {
      const summary = await summarizeFile(content, resolvedPath);
      return sendJson(res, 200, { mode, path: resolvedPath, summary });
    }
    if (mode === "keywords") {
      const keywords = await extractKeywords(content, resolvedPath);
      return sendJson(res, 200, { mode, path: resolvedPath, keywords });
    }
    if (mode === "titles") {
      const titles = await recommendTitles(content, resolvedPath);
      return sendJson(res, 200, { mode, path: resolvedPath, titles });
    }

    const result = await analyzeAll(content, resolvedPath);
    return sendJson(res, 200, { mode: "all", path: resolvedPath, ...result });
  } catch (error) {
    sendJson(res, 500, { error: error.message || "분석 실패" });
  }
}
