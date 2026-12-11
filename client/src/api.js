const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

function apiUrl(path) {
  return `${API_BASE}${path}`;
}

async function request(path, options = {}) {
  const response = await fetch(apiUrl(path), {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `요청 실패 (${response.status})`);
  }
  return data;
}

export function fetchHealth() {
  return request("/api/health");
}

export function fetchTree(path = ".") {
  const query = new URLSearchParams({ path });
  return request(`/api/tree?${query}`);
}

export function fetchFile(path) {
  const query = new URLSearchParams({ path });
  return request(`/api/file?${query}`);
}

export function analyzeFile({ path, mode, content }) {
  return request("/api/analyze", {
    method: "POST",
    body: JSON.stringify({ path, mode, content }),
  });
}

