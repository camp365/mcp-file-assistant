export default function FileViewer({ file, loading, error }) {
  return (
    <section className="panel panel-center">
      <div className="panel-header">
        <div>
          <p className="eyebrow">원본 본문</p>
          <h2>{file?.path || "파일을 선택하세요"}</h2>
        </div>
      </div>

      <div className="panel-body content-scroll">
        {loading && <p className="muted">파일을 읽는 중…</p>}
        {error && <p className="error-text">{error}</p>}
        {!loading && !error && !file && (
          <div className="empty-state">
            <h3>폴더 선택 → 파일 선택 → AI 분석</h3>
            <p>
              좌측 트리에서 TXT/MD 파일을 클릭하면 MCP File Server가 본문을
              읽어 이 영역에 표시합니다.
            </p>
          </div>
        )}
        {!loading && !error && file && (
          <pre className="file-content">{file.content || "(빈 파일)"}</pre>
        )}
      </div>
    </section>
  );
}
