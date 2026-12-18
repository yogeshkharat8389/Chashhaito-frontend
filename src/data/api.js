export class ApiError extends Error {
  constructor(status, code, message) { super(message); this.status = status; this.code = code; }
}

async function request(method, path, body) {
  let res;
  try {
    res = await fetch("/api" + path, {
      method,
      credentials: "same-origin",
      headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, "NETWORK", "Cannot reach the server.");
  }
  let data = null;
  try { data = await res.json(); } catch {}
  if (!res.ok) {
    // session expired -> let the app log the user out
    if (res.status === 401 && !path.startsWith("/auth/")) window.dispatchEvent(new Event("cht:unauthorized"));
    throw new ApiError(res.status, data?.error || "ERROR", data?.message || "Something went wrong.");
  }
  return data;
}

export const api = {
  get: (p) => request("GET", p),
  post: (p, b = {}) => request("POST", p, b),
  put: (p, b = {}) => request("PUT", p, b),
  del: (p) => request("DELETE", p),
};
