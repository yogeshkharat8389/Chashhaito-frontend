import { useEffect, useState } from "react";

// "just now", "5 min ago", "3 h ago", "2 days ago", then the date
export function timeAgo(ts, now = Date.now()) {
  const s = Math.max(0, (now - ts) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return Math.floor(s / 60) + " min ago";
  if (s < 86400) return Math.floor(s / 3600) + " h ago";
  if (s < 7 * 86400) { const d = Math.floor(s / 86400); return d + (d === 1 ? " day" : " days") + " ago"; }
  return "on " + new Date(ts).toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
}

// re-render every `ms` so "5 min ago" keeps counting without a reload
export function useNow(ms = 30000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t); }, [ms]);
  return now;
}
