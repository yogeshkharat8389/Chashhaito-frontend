import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

// CashHaiTo navigation recovery:
// 1) After a client-side route change, give React immediately to render.
// 2) Then perform a real browser reload so the new page is rebuilt from the
//    server. This prevents users from being stuck on a blank/broken route.
// 3) A normal browser reload mounts this component again, so it does not loop.
export default function AutoRecovery() {
  const location = useLocation();
  const firstRender = useRef(true);
  const timer = useRef(null);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return undefined;
    }

    timer.current = window.setTimeout(() => {
      window.location.reload();
    }, 0);

    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, [location.pathname, location.search, location.hash]);

  return null;
}
