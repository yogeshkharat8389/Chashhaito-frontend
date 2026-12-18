import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../data/api.js";
import { chat, useChatState } from "../chat/socket.js";
import { timeAgo, useNow } from "../data/timeago.js";

const ICON = { message: "chat-dots-fill", system: "stars" };

// Bell with a red counter (like Instagram). Message notifications never contain the message text.
export default function NotificationBell({ onNavigate }) {
  const { notif, online } = useChatState();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState(null);
  const box = useRef(null);
  const nav = useNavigate();
  const now = useNow(30000);

  const load = useCallback(() => api.get("/notifications").then((d) => { setItems(d.items); chat.setNotif(d.unread); }).catch(() => {}), []);
  useEffect(() => { load(); }, [load]);                                              // first count
  useEffect(() => { if (online) return undefined; const t = setInterval(load, 30000); return () => clearInterval(t); }, [online, load]); // no live socket -> poll
  useEffect(() => { if (open) load(); }, [open, notif, load]);                       // refresh the list while it is open
  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    const esc = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", away); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", esc); };
  }, [open]);

  const go = async (n) => {
    setOpen(false); onNavigate?.();
    if (!n.read) { setItems((l) => l && l.map((x) => x.id === n.id ? { ...x, read: true } : x)); api.post("/notifications/read", { id: n.id }).catch(() => {}); }
    if (n.link) nav(n.link);
  };
  const readAll = async () => { setItems((l) => l && l.map((x) => ({ ...x, read: true }))); chat.setNotif(0); try { await api.post("/notifications/read", {}); } catch {} };

  return (
    <div className="position-relative" ref={box}>
      <button className="btn btn-outline-secondary btn-sm position-relative" onClick={() => setOpen(!open)} aria-label={`Notifications${notif ? `, ${notif} new` : ""}`} aria-expanded={open}>
        <i className={"bi " + (notif ? "bi-bell-fill" : "bi-bell")} />
        {notif > 0 && <span className="notif-badge">{notif > 99 ? "99+" : notif}</span>}
      </button>
      {open && (
        <div className="notif-panel card shadow">
          <div className="d-flex justify-content-between align-items-center px-3 py-2 border-bottom">
            <b>Notifications</b>
            <button className="btn btn-link btn-sm p-0" onClick={readAll} disabled={!notif}>Mark all as read</button>
          </div>
          <div className="notif-list">
            {items === null ? <div className="p-4 text-center text-muted"><span className="spinner-border spinner-border-sm" /></div>
              : !items.length ? <div className="p-4 text-center text-muted small"><i className="bi bi-bell-slash fs-3 d-block mb-1" />You are all caught up.</div>
              : items.map((n) => (
                <button key={n.id} className={"notif-item" + (n.read ? "" : " unread")} onClick={() => go(n)}>
                  <span className="notif-ico"><i className={"bi bi-" + (ICON[n.type] || "bell-fill")} /></span>
                  <span className="flex-grow-1 text-start">
                    <span className="d-block">{n.title}</span>
                    {n.type === "message" && n.count > 1 && <span className="d-block small text-muted">{n.count} new messages</span>}
                    <span className="small text-muted">{timeAgo(new Date(n.at).getTime(), now)}</span>
                  </span>
                  {!n.read && <span className="notif-dot" />}
                </button>))}
          </div>
        </div>)}
    </div>
  );
}
