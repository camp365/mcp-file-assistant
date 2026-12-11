import { readTextFile } from "./_lib/files.js";
import { handleOptions, sendJson } from "./_lib/http.js";

export default async function handler(req, res) {
  if (handleOptions(req, res)) return;
  if (req.method !== "GET") {
    return sendJson(res, 405, { error: "GET만 지원합니다." });
  }

  try {
    const url = new URL(req.url, "http://localhost");
    const target = url.searchParams.get("path") || "";
    if (!target) {
      return sendJson(res, 400, { error: "path 쿼리가 필요합니다." });
    }
    const file = await readTextFile(target);
    sendJson(res, 200, file);
  } catch (error) {
    sendJson(res, 500, { error: error.message || "파일 읽기 실패" });
  }
}
