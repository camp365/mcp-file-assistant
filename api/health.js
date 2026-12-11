import { getRootPath } from "./_lib/files.js";
import { handleOptions, sendJson } from "./_lib/http.js";

export default function handler(req, res) {
  if (handleOptions(req, res)) return;

  const apiKey = process.env.OPENAI_API_KEY?.trim() || "";
  sendJson(res, 200, {
    ok: true,
    mcpRoot: getRootPath(),
    mode: "vercel-fs",
    hasOpenAIKey: Boolean(
      apiKey && !apiKey.startsWith("sk-your-") && apiKey !== "sk-..."
    ),
  });
}
