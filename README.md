# 나의 파일 비서 MCP 웹앱

MCP File Server로 로컬 폴더의 TXT/MD 파일을 탐색·읽고, 서버에서 GPT API로 **요약 / 키워드 / 추천 제목**을 생성하는 교육용 웹앱입니다.

## 체험 플로우

1. **폴더 탐색** — 좌측에서 MCP가 열어 준 루트 아래 파일 트리를 확인  
2. **파일 선택** — 파일을 클릭하면 MCP `read_text_file`로 본문을 중앙에 표시  
3. **AI 분석** — 개별 버튼 또는 **한 번에 분석하기**로 결과 카드 확인  

API 키와 MCP 경로는 **서버 `.env`만** 사용하며, 프론트엔드는 분석 요청만 보냅니다.

## 구조

```
├── client/          # React + Vite 프론트엔드
├── server/          # Express MCP 클라이언트 + OpenAI 호출
├── sample-docs/     # 데모용 TXT/MD 샘플
├── .env.example
└── package.json     # npm workspaces
```

## 사전 준비

- Node.js 20+
- OpenAI API 키

## 로컬 실행

```bash
# 1) 의존성 설치
npm install

# 2) 환경변수 설정
cp .env.example .env
# Windows PowerShell: Copy-Item .env.example .env
```

`.env`에서 최소한 다음을 채웁니다.

```env
OPENAI_API_KEY=sk-...
MCP_ROOT_PATH=./sample-docs
PORT=3001
CLIENT_ORIGIN=http://localhost:5173
```

```bash
# 3) 프론트 + API 동시 실행
npm run dev
```

- 프론트: http://localhost:5173  
- API: http://localhost:3001  

다른 로컬 폴더를 보려면 `MCP_ROOT_PATH`를 절대 경로로 바꾼 뒤 서버를 재시작하세요.

## API 요약

| Method | Path | 설명 |
|--------|------|------|
| GET | `/api/health` | MCP/키 상태 |
| GET | `/api/tree?path=.` | 디렉터리 트리 (MCP) |
| GET | `/api/file?path=...` | 파일 본문 (MCP) |
| POST | `/api/analyze` | `{ path, mode: "summary"\|"keywords"\|"titles"\|"all" }` |

## 배포

### 프론트엔드 (Vercel)

MCP File Server는 로컬 디스크에 접근해야 하므로 **API는 로컬(또는 파일 접근 가능한 호스트)** 에서 실행하고, 프론트만 Vercel에 올리는 구성을 권장합니다.

```bash
npx vercel
```

Vercel 프로젝트 Environment Variables에 필요 시:

```env
VITE_API_BASE_URL=https://your-api-host.example.com
```

로컬 API와 함께 쓰려면 서버 `.env`의 `CLIENT_ORIGIN`에 Vercel URL을 추가하세요.

### 로컬 일괄 실행 (UI + API)

```bash
npm run build
npm run start
# → http://localhost:3001 에서 UI + API 일괄 제공
```

## 보안 메모

- `OPENAI_API_KEY`는 절대 프론트번들에 넣지 마세요.
- MCP File Server는 `MCP_ROOT_PATH` 하위만 접근합니다.
- 개인 문서 폴더를 열 때는 경로 범위를 최소화하세요.
