import { useEffect, useState } from "react";

// One live connection per browser tab. Reconnects by itself.
const listeners = new Set();
const state = { unread: 0, notif: 0, online: false };
const watchers = new Set();
let ws = null, userId = null, retry = 0, timer = null, ping = null;

const setState = (patch) => { Object.assign(state, patch); watchers.forEach((fn) => fn({ ...state })); };

function connect() {
  if (!userId) return;
  const proto = location.protocol === "https:" ? "wss" : "ws";
  const sock = (ws = new WebSocket(`${proto}://${location.host}/ws`));
  sock.onopen = () => { retry = 0; setState({ online: true }); };
  sock.onmessage = (e) => {
    let m; try { m = JSON.parse(e.data); } catch { return; }
    if (m.t === "hello" || m.t === "unread") setState({ unread: m.unread ?? m.n ?? 0 });
    if (m.t === "hello") setState({ notif: m.notif ?? 0 });
    if (m.t === "notif") setState({ notif: m.n ?? 0 }); // bell counter (live)
    if (m.t === "msg" && m.msg.from !== userId) setState({ unread: state.unread + 1 }); // corrected by the server's "unread" after reading
    listeners.forEach((fn) => fn(m));
  };
  sock.onclose = () => {
    if (ws !== sock) return;
    setState({ online: false });
    if (userId) timer = setTimeout(connect, Math.min(15000, 500 * 2 ** retry++));
  };
  sock.onerror = () => { try { sock.close(); } catch {} };
}

export const chat = {
  start(id) {
    if (userId === id) return;
    chat.stop();
    userId = id;
    connect();
    ping = setInterval(() => { if (ws?.readyState !== 1 && userId && !timer) connect(); }, 20000);
    // coming back to the tab / network: reconnect at once
    window.addEventListener("online", chat._wake);
    document.addEventListener("visibilitychange", chat._wake);
  },
  _wake() { if (userId && (!ws || ws.readyState > 1)) { clearTimeout(timer); retry = 0; connect(); } },
  stop() {
    userId = null; clearTimeout(timer); clearInterval(ping); timer = null;
    window.removeEventListener("online", chat._wake);
    document.removeEventListener("visibilitychange", chat._wake);
    if (ws) { const s = ws; ws = null; s.onclose = null; try { s.close(); } catch {} }
    setState({ unread: 0, notif: 0, online: false });
  },
  setNotif(n) { setState({ notif: n }); },
  send(obj) { if (ws?.readyState === 1) { ws.send(JSON.stringify(obj)); return true; } return false; },
  get connected() { return ws?.readyState === 1; },
  on(fn) { listeners.add(fn); return () => listeners.delete(fn); },
};

export function useChatState() {
  const [s, setS] = useState({ ...state });
  useEffect(() => { watchers.add(setS); setS({ ...state }); return () => watchers.delete(setS); }, []);
  return s;
}
