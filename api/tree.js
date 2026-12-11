import { getDirectoryTree, getRootPath } from "./_lib/files.js";
import { handleOptions, sendJson } from "./_lib/http.js";

export default async function handler(req, res) {
  if (handleOptions(req, res)) return;
  if (req.method !== "GET") {
    return sendJson(res, 405, { error: "GET만 지원합니다." });
  }

  try {
    const url = new URL(req.url, "http://localhost");
    const target = url.searchParams.get("path") || ".";
    const tree = await getDirectoryTree(target);
    sendJson(res, 200, { rootPath: getRootPath(), path: target, tree });
  } catch (error) {
    sendJson(res, 500, { error: error.message || "디렉터리 조회 실패" });
  }
}
