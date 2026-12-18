import { Component } from "react";

const KEY = "cht_auto_recovery";
const WINDOW_MS = 30000;
const MAX_TRIES = 3;

function scheduleReload() {
  try {
    const now = Date.now();
    const old = JSON.parse(sessionStorage.getItem(KEY) || "null");
    const tries = old && now - old.time < WINDOW_MS ? old.tries : 0;
    if (tries >= MAX_TRIES) return false;
    sessionStorage.setItem(KEY, JSON.stringify({ tries: tries + 1, time: now }));
  } catch {}
  window.setTimeout(() => window.location.reload(), 0);
  return true;
}

export default class ErrorBoundary extends Component {
  state = { error: null, recoveryScheduled: false };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error) {
    console.error("CashHaiTo page render error:", error);
    if (!this.state.recoveryScheduled) {
      this.setState({ recoveryScheduled: scheduleReload() });
    }
  }

  componentDidUpdate(prevProps) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.error) {
      this.setState({ error: null, recoveryScheduled: false });
    }
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="cht-recovery-screen">
        <div className="text-center">
          <span className="spinner-border text-primary mb-3" role="status" aria-hidden="true" />
          <h4 className="mb-2">Refreshing CashHaiTo…</h4>
          <p className="text-muted mb-0">The page is refreshing automatically.</p>
        </div>
      </div>
    );
  }
}
