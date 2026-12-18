// Anonymous page-view counter (feeds the admin dashboard). No IP address, no cookies: a random id kept in this browser.
let last = "";
const visitorId = () => {
  try {
    let v = localStorage.getItem("cht_vid");
    if (!v) { v = Array.from(crypto.getRandomValues(new Uint8Array(9)), (b) => b.toString(36).padStart(2, "0")).join("").slice(0, 16); localStorage.setItem("cht_vid", v); }
    return v;
  } catch { return null; }
};
export function trackView(path) {
  if (path === last || path.startsWith("/admin")) return;
  last = path;
  const vid = visitorId();
  if (!vid) return;
  fetch("/api/track", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ vid, path, ref: document.referrer }), keepalive: true, credentials: "same-origin" }).catch(() => {});
}
