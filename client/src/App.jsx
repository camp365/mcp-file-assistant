import { useCallback, useEffect, useState } from "react";
import { analyzeFile, fetchFile, fetchHealth, fetchTree } from "./api.js";
import AnalysisPanel from "./components/AnalysisPanel.jsx";
import FileTree from "./components/FileTree.jsx";
import FileViewer from "./components/FileViewer.jsx";

const emptyResults = {
  summary: null,
  keywords: null,
  titles: null,
};

export default function App() {
  const [health, setHealth] = useState(null);
  const [rootPath, setRootPath] = useState("");
  const [tree, setTree] = useState([]);
  const [treeLoading, setTreeLoading] = useState(true);
  const [treeError, setTreeError] = useState("");

  const [selectedPath, setSelectedPath] = useState("");
  const [file, setFile] = useState(null);
  const [fileLoading, setFileLoading] = useState(false);
  const [fileError, setFileError] = useState("");

  const [results, setResults] = useState(emptyResults);
  const [busyMode, setBusyMode] = useState("");
  const [analyzeError, setAnalyzeError] = useState("");

  const loadTree = useCallback(async () => {
    setTreeLoading(true);
    setTreeError("");
    try {
      const data = await fetchTree(".");
      setTree(data.tree || []);
      setRootPath(data.rootPath || "");
    } catch (error) {
      setTreeError(error.message);
      setTree([]);
    } finally {
      setTreeLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHealth()
      .then(setHealth)
      .catch(() =>
        setHealth({
          ok: false,
          hasOpenAIKey: false,
          mcpRoot: "",
        })
      );
    loadTree();
  }, [loadTree]);

  async function handleSelect(node) {
    setSelectedPath(node.path);
    setFileLoading(true);
    setFileError("");
    setResults(emptyResults);
    setAnalyzeError("");
    try {
      const data = await fetchFile(node.path);
      setFile(data);
    } catch (error) {
      setFile(null);
      setFileError(error.message);
    } finally {
      setFileLoading(false);
    }
  }

  async function handleAnalyze(mode) {
    if (!file?.path) return;
    setBusyMode(mode);
    setAnalyzeError("");
    try {
      const data = await analyzeFile({
        path: file.path,
        mode,
        content: file.content,
      });
      setResults((prev) => ({
        summary: mode === "all" || mode === "summary" ? data.summary : prev.summary,
        keywords:
          mode === "all" || mode === "keywords" ? data.keywords : prev.keywords,
        titles: mode === "all" || mode === "titles" ? data.titles : prev.titles,
      }));
    } catch (error) {
      setAnalyzeError(error.message);
    } finally {
      setBusyMode("");
    }
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand-block">
          <p className="brand">나의 파일 비서</p>
          <p className="tagline">MCP File Server · 로컬 파일 요약 도우미</p>
        </div>
        <div className="status-row">
          <span className={`status-pill ${health?.ok ? "ok" : "bad"}`}>
            API {health?.ok ? "연결됨" : "오프라인"}
          </span>
          <span className={`status-pill ${health?.hasOpenAIKey ? "ok" : "warn"}`}>
            GPT 키 {health?.hasOpenAIKey ? "준비됨" : "미설정"}
          </span>
        </div>
      </header>

      <main className="workspace">
        <FileTree
          tree={tree}
          rootPath={rootPath || health?.mcpRoot}
          selectedPath={selectedPath}
          loading={treeLoading}
          error={treeError}
          onSelect={handleSelect}
          onRefresh={loadTree}
        />
        <FileViewer file={file} loading={fileLoading} error={fileError} />
        <AnalysisPanel
          disabled={!file?.content}
          busyMode={busyMode}
          results={results}
          error={analyzeError}
          onAnalyze={handleAnalyze}
        />
      </main>
    </div>
  );
}
