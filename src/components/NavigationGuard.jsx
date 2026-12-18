import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

// Internal links now use normal in-app (client-side) navigation: no page reload, no
// re-download of the app, and the cached data stays warm. `hardNavigate` keeps its old name
// so existing calls still work; it goes through the router when it can and falls back to a
// real page load for outside links or before the router is ready.
let go = null;

export function hardNavigate(to) {
  const target = new URL(to, window.location.href);
  if (target.origin !== window.location.origin || !go) {
    window.location.assign(target.href);
    return;
  }
  go(target.pathname + target.search + target.hash);
}

export default function NavigationGuard() {
  const navigate = useNavigate();
  useEffect(() => { go = navigate; return () => { if (go === navigate) go = null; }; }, [navigate]);
  return null;
}
