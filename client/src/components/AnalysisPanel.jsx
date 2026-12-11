const STEPS = [
  { key: "summary", label: "1. 요약", mode: "summary", action: "파일 요약하기" },
  { key: "keywords", label: "2. 키워드", mode: "keywords", action: "키워드 추출" },
  { key: "titles", label: "3. 제목 추천", mode: "titles", action: "제목 추천" },
];

export default function AnalysisPanel({
  disabled,
  busyMode,
  results,
  error,
  onAnalyze,
}) {
  const running = Boolean(busyMode);

  return (
    <aside className="panel panel-right">
      <div className="panel-header">
        <div>
          <p className="eyebrow">GPT 분석 체인</p>
          <h2>결과 카드</h2>
        </div>
      </div>

      <div className="action-row">
        <button
          type="button"
          className="primary-btn"
          disabled={disabled || running}
          onClick={() => onAnalyze("all")}
        >
          {busyMode === "all" ? "분석 중…" : "한 번에 분석하기"}
        </button>
        {STEPS.map((step) => (
          <button
            key={step.mode}
            type="button"
            className="secondary-btn"
            disabled={disabled || running}
            onClick={() => onAnalyze(step.mode)}
          >
            {busyMode === step.mode ? "생성 중…" : step.action}
          </button>
        ))}
      </div>

      {error && <p className="error-text analysis-error">{error}</p>}

      <div className="panel-body cards-scroll">
        <article className={`result-card ${results.summary ? "has-data" : ""}`}>
          <header>
            <span className="step-badge">01</span>
            <h3>요약</h3>
          </header>
          {results.summary ? (
            <>
              <p>{results.summary.summary}</p>
              {results.summary.bullets?.length > 0 && (
                <ul>
                  {results.summary.bullets.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              )}
            </>
          ) : (
            <p className="muted">아직 요약이 없습니다.</p>
          )}
        </article>

        <article className={`result-card ${results.keywords ? "has-data" : ""}`}>
          <header>
            <span className="step-badge">02</span>
            <h3>키워드</h3>
          </header>
          {results.keywords?.keywords?.length ? (
            <div className="keyword-wrap">
              {results.keywords.keywords.map((word) => (
                <span key={word} className="keyword-chip">
                  {word}
                </span>
              ))}
            </div>
          ) : (
            <p className="muted">아직 키워드가 없습니다.</p>
          )}
        </article>

        <article className={`result-card ${results.titles ? "has-data" : ""}`}>
          <header>
            <span className="step-badge">03</span>
            <h3>추천 제목</h3>
          </header>
          {results.titles?.titles?.length ? (
            <ol className="title-list">
              {results.titles.titles.map((title) => (
                <li key={title}>{title}</li>
              ))}
            </ol>
          ) : (
            <p className="muted">아직 추천 제목이 없습니다.</p>
          )}
        </article>
      </div>
    </aside>
  );
}
