import { useState } from "react";

function TreeNode({ node, depth, selectedPath, onSelect }) {
  const isDir = node.type === "dir";
  const [open, setOpen] = useState(true);
  const isSelected = !isDir && node.path === selectedPath;
  const pad = 12 + depth * 14;
  const hasChildren = isDir && Array.isArray(node.children) && node.children.length > 0;

  return (
    <li>
      <button
        type="button"
        className={`tree-item ${isDir ? "is-dir" : "is-file"} ${isSelected ? "is-selected" : ""}`}
        style={{ paddingLeft: `${pad}px` }}
        onClick={() => {
          if (isDir) {
            setOpen((value) => !value);
            return;
          }
          onSelect(node);
        }}
        title={node.path}
      >
        <span className="tree-icon" aria-hidden>
          {isDir ? (open ? "▾" : "▸") : node.isText ? "☰" : "▢"}
        </span>
        <span className="tree-name">{node.name}</span>
      </button>
      {hasChildren && open && (
        <ul className="tree-children">
          {node.children.map((child) => (
            <TreeNode
              key={child.path}
              node={child}
              depth={depth + 1}
              selectedPath={selectedPath}
              onSelect={onSelect}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

export default function FileTree({
  tree,
  rootPath,
  selectedPath,
  loading,
  error,
  onSelect,
  onRefresh,
}) {
  return (
    <aside className="panel panel-left">
      <div className="panel-header">
        <div>
          <p className="eyebrow">MCP File Server</p>
          <h2>폴더 탐색</h2>
        </div>
        <button type="button" className="ghost-btn" onClick={onRefresh} disabled={loading}>
          새로고침
        </button>
      </div>

      <div className="root-chip" title={rootPath || ""}>
        <span className="root-label">ROOT</span>
        <span className="root-path">{rootPath || "연결 중…"}</span>
      </div>

      <div className="panel-body tree-scroll">
        {loading && <p className="muted">디렉터리 불러오는 중…</p>}
        {error && <p className="error-text">{error}</p>}
        {!loading && !error && (
          <ul className="tree-root">
            {(tree || []).map((node) => (
              <TreeNode
                key={node.path}
                node={node}
                depth={0}
                selectedPath={selectedPath}
                onSelect={onSelect}
              />
            ))}
          </ul>
        )}
        {!loading && !error && (!tree || tree.length === 0) && (
          <p className="muted">표시할 파일이 없습니다. MCP_ROOT_PATH를 확인하세요.</p>
        )}
      </div>
    </aside>
  );
}
