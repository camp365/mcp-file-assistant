import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import OpenAI from "openai";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const model = process.argv[2] || "gpt-5-nano";
const apiKey = process.env.OPENAI_API_KEY?.trim();
if (!apiKey || apiKey.startsWith("sk-your-")) {
  console.error("MISSING_KEY");
  process.exit(1);
}

const openai = new OpenAI({ apiKey });

try {
  const completion = await openai.chat.completions.create({
    model,
    reasoning_effort: "low",
    max_completion_tokens: 400,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: "Return JSON only." },
      {
        role: "user",
        content: 'Return {"ok":true,"summary":"probe success","bullets":["a","b"]}',
      },
    ],
  });

  console.log(
    JSON.stringify(
      {
        ok: true,
        model,
        content: completion.choices[0]?.message?.content ?? null,
        finish: completion.choices[0]?.finish_reason ?? null,
        usage: completion.usage ?? null,
      },
      null,
      2
    )
  );
} catch (error) {
  console.log(
    JSON.stringify(
      {
        ok: false,
        model,
        status: error?.status || null,
        message: error?.message || String(error),
      },
      null,
      2
    )
  );
  process.exit(1);
}
