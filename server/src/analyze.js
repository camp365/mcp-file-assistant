import OpenAI from "openai";

function getClient() {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey || apiKey.startsWith("sk-your-") || apiKey === "sk-...") {
    throw new Error(
      "OPENAI_API_KEY가 설정되지 않았습니다. 서버 .env 파일을 확인하세요."
    );
  }
  return new OpenAI({ apiKey });
}

function getModel() {
  return process.env.OPENAI_MODEL?.trim() || "gpt-5-nano";
}

function isReasoningStyleModel(model) {
  return /^(gpt-5|gpt-6|o[0-9])/i.test(model);
}

function buildCompletionParams(model, system, user) {
  const params = {
    model,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
  };

  if (isReasoningStyleModel(model)) {
    // gpt-5/gpt-6 계열은 temperature 대신 reasoning_effort를 사용합니다.
    // reasoning 토큰이 completion 한도를 잠식하지 않도록 여유를 둡니다.
    params.reasoning_effort = "low";
    params.max_completion_tokens = 2500;
  } else {
    params.temperature = 0.4;
    params.max_tokens = 1200;
  }

  return params;
}

async function chatJson(system, user) {
  const openai = getClient();
  const model = getModel();
  try {
    const completion = await openai.chat.completions.create(
      buildCompletionParams(model, system, user)
    );
    const text = completion.choices[0]?.message?.content || "{}";
    return JSON.parse(text);
  } catch (error) {
    const status = error?.status || error?.response?.status;
    const message = error?.message || String(error);
    if (status === 401 || /invalidated|incorrect api key|invalid.*api key/i.test(message)) {
      throw new Error(
        "OpenAI API 키가 유효하지 않습니다. platform.openai.com에서 새 키를 발급해 .env의 OPENAI_API_KEY를 교체한 뒤 API 서버를 재시작하세요."
      );
    }
    if (status === 403 || /does not have access to model/i.test(message)) {
      throw new Error(
        `${message} → OpenAI 대시보드에서 해당 프로젝트의 Limits → Model usage에 '${model}' 사용을 허용하거나, .env의 OPENAI_MODEL을 허용된 모델로 바꾸세요.`
      );
    }
    throw error;
  }
}

export async function summarizeFile(content, filePath) {
  const data = await chatJson(
    "당신은 기술 문서와 메모를 간결히 요약하는 한국어 어시스턴트입니다. JSON만 반환하세요.",
    `파일 경로: ${filePath}\n\n다음 본문을 3~5문장으로 요약하고, 핵심 포인트 3개를 bullet으로 정리하세요.\n응답 형식: {"summary":"...","bullets":["...","...","..."]}\n\n본문:\n${content.slice(0, 12000)}`
  );
  return {
    summary: data.summary || "",
    bullets: Array.isArray(data.bullets) ? data.bullets : [],
  };
}

export async function extractKeywords(content, filePath) {
  const data = await chatJson(
    "당신은 키워드 추출기입니다. 한국어/영어 혼용 문서에서 중요한 키워드만 JSON으로 반환하세요.",
    `파일 경로: ${filePath}\n\n본문에서 핵심 키워드 8~12개를 추출하세요.\n응답 형식: {"keywords":["키워드1","키워드2"]}\n\n본문:\n${content.slice(0, 12000)}`
  );
  return {
    keywords: Array.isArray(data.keywords) ? data.keywords : [],
  };
}

export async function recommendTitles(content, filePath) {
  const data = await chatJson(
    "당신은 문서 제목 카피라이터입니다. 명확하고 검색하기 좋은 제목을 JSON으로 제안하세요.",
    `파일 경로: ${filePath}\n\n본문에 어울리는 추천 제목 5개를 제안하세요. 서로 톤이 다르게.\n응답 형식: {"titles":["제목1","제목2","제목3","제목4","제목5"]}\n\n본문:\n${content.slice(0, 12000)}`
  );
  return {
    titles: Array.isArray(data.titles) ? data.titles : [],
  };
}

export async function analyzeAll(content, filePath) {
  const summary = await summarizeFile(content, filePath);
  const keywords = await extractKeywords(content, filePath);
  const titles = await recommendTitles(content, filePath);
  return { summary, keywords, titles };
}
