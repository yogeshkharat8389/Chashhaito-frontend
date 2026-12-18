import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../data/api.js";
import { hardNavigate } from "../components/NavigationGuard.jsx";
import Avatar from "../components/Avatar.jsx";
import Logo from "../components/Logo.jsx";

const n = (v) => Number(v || 0).toLocaleString("en-IN");
const rs = (v) => "₹ " + n(v);
const when = (d) => new Date(d).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "numeric", minute: "2-digit" });
const ago = (d) => { const s = Math.max(0, (Date.now() - new Date(d)) / 1000); return s < 60 ? "just now" : s < 3600 ? Math.floor(s / 60) + " min ago" : s < 86400 ? Math.floor(s / 3600) + " h ago" : Math.floor(s / 86400) + " d ago"; };
const short = (d) => new Date(d + "T00:00:00").toLocaleDateString("en-GB", { day: "2-digit", month: "short" });

function usePoll(path, every) {
  const [data, setData] = useState(null), [err, setErr] = useState("");
  const load = useCallback(() => (path ? api.get(path) : Promise.resolve(null)).then((d) => { setData(d); setErr(""); }).catch((e) => setErr(e.message)), [path]);
  useEffect(() => { setData(null); load(); if (!every) return undefined; const t = setInterval(() => document.visibilityState === "visible" && load(), every); return () => clearInterval(t); }, [load, every]);
  return { data, err, reload: load };
}
const Loading = ({ err }) => <div className="text-center text-muted py-5">{err ? <span className="text-danger">{err}</span> : <span className="spinner-border spinner-border-sm" />}</div>;

// ---------- charts (plain SVG, one series, brand blue) ----------
function BarChart({ data, unit = "", height = 170 }) {
  const [hover, setHover] = useState(null);
  const W = 640, H = height, L = 34, B = 22, T = 8;
  const max = Math.max(1, ...data.map((d) => d.n));
  const top = max <= 4 ? 4 : Math.ceil(max / 4) * 4;
  const bw = (W - L) / data.length, bar = Math.max(3, Math.min(34, bw - 6));
  const y = (v) => T + (H - T - B) * (1 - v / top);
  const every = Math.ceil(data.length / 7);
  return (
    <div className="chart" onMouseLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Chart">
        {[0, 0.5, 1].map((f) => <g key={f}><line className="grid" x1={L} x2={W} y1={y(top * f)} y2={y(top * f)} /><text className="axis" x={L - 6} y={y(top * f) + 4} textAnchor="end">{n(Math.round(top * f))}</text></g>)}
        {data.map((d, i) => {
          const x = L + i * bw + (bw - bar) / 2, h = Math.max(d.n ? 3 : 0, H - B - y(d.n)), r = Math.min(4, h, bar / 2);
          return <g key={d.d} onMouseEnter={() => setHover(i)} onTouchStart={() => setHover(i)}>
            <rect x={L + i * bw} y={T} width={bw} height={H - T - B} fill="transparent" />
            {d.n > 0 && <path className={"bar" + (hover === i ? " hot" : "")} d={`M${x},${H - B} v${-(h - r)} q0,${-r} ${r},${-r} h${bar - 2 * r} q${r},0 ${r},${r} v${h - r} z`} />}
            {i % every === 0 && <text className="axis" x={x + bar / 2} y={H - 6} textAnchor="middle">{short(d.d)}</text>}
          </g>;
        })}
      </svg>
      {hover !== null && <div className="tip" style={{ left: `${((L + hover * bw + bw / 2) / W) * 100}%` }}><b>{n(data[hover].n)}</b> {unit}<div>{short(data[hover].d)}</div></div>}
    </div>
  );
}
function Ranked({ rows, label, value, total }) {
  const max = Math.max(1, ...rows.map(value));
  if (!rows.length) return <div className="text-muted small py-3">No data yet.</div>;
  return <div className="ranked">{rows.map((r, i) => (
    <div key={i} className="rk"><div className="rk-top"><span className="text-truncate">{label(r)}</span><b>{n(value(r))}{total ? <small className="text-muted"> · {Math.round((value(r) / total) * 100)}%</small> : null}</b></div>
      <div className="rk-bar"><i style={{ width: (value(r) / max) * 100 + "%" }} /></div></div>))}</div>;
}
const Stat = ({ icon, label, value, sub, tone }) => (
  <div className="stat"><div className={"stat-ico " + (tone || "")}><i className={"bi bi-" + icon} /></div>
    <div><div className="stat-label">{label}</div><div className="stat-val">{value}</div>{sub && <div className="stat-sub">{sub}</div>}</div></div>
);
const Panel = ({ title, right, children, className = "" }) => (
  <div className={"panel " + className}><div className="panel-head"><h6>{title}</h6>{right}</div>{children}</div>
);

// ---------- tabs ----------
function Overview() {
  const { data: o, err } = usePoll("/admin/overview", 15000);
  const { data: live } = usePoll("/admin/live", 8000);
  if (!o) return <Loading err={err} />;
  const sum = (a) => a.reduce((s, x) => s + x.n, 0);
  return (<>
    <div className="stats">
      <Stat icon="people-fill" label="Total users" value={n(o.users.total)} sub={`+${n(o.users.d1)} today · +${n(o.users.d7)} this week`} />
      <Stat icon="broadcast" tone="live" label="Visitors right now" value={n(live ? live.visitors.length : o.traffic.live)} sub={`${n(live?.chatOnline ?? o.chat.online)} users online in chat`} />
      <Stat icon="eye-fill" label="Page views (24 h)" value={n(o.traffic.views1d)} sub={`${n(o.traffic.visitors1d)} unique visitors`} />
      <Stat icon="arrow-left-right" label="Open requests" value={n(o.requests.open)} sub={`${n(o.requests.cashOpen)} cash · ${n(o.requests.ppOpen)} PhonePe`} />
      <Stat icon="check2-circle" label="Completed exchanges" value={n(o.requests.done)} sub={rs(o.requests.doneAmt) + " exchanged"} />
      <Stat icon="chat-dots-fill" label="Chat messages" value={n(o.chat.messages)} sub={`${n(o.chat.d1)} in 24 h · ${n(o.chat.conversations)} chats`} />
    </div>
    <div className="grid2">
      <Panel title="Page views · last 14 days" right={<small className="text-muted">{n(sum(o.series.views))} total</small>}><BarChart data={o.series.views} unit="views" /></Panel>
      <Panel title="New users · last 14 days" right={<small className="text-muted">{n(sum(o.series.users))} total</small>}><BarChart data={o.series.users} unit="users" /></Panel>
      <Panel title="New requests · last 14 days" right={<small className="text-muted">{n(sum(o.series.requests))} total</small>}><BarChart data={o.series.requests} unit="requests" /></Panel>
      <Panel title="Chat messages · last 14 days" right={<small className="text-muted">{n(sum(o.series.messages))} total</small>}><BarChart data={o.series.messages} unit="messages" /></Panel>
    </div>
    <Panel title="Who is on the site now" right={<span className="live-dot">live</span>}>
      {!live ? <Loading /> : !live.visitors.length ? <div className="text-muted small py-2">Nobody in the last 5 minutes.</div> :
        <div className="table-responsive"><table className="table table-sm align-middle mb-0"><tbody>{live.visitors.map((v) => (
          <tr key={v.id}><td><i className={"bi bi-" + (v.device === "desktop" ? "display" : v.device === "tablet" ? "tablet" : "phone")} /> {v.name || <span className="text-muted">Guest {v.id}</span>}</td><td><code>{v.path}</code></td><td className="text-end text-muted small">{ago(v.at)}</td></tr>))}</tbody></table></div>}
    </Panel>
  </>);
}

function Traffic() {
  const [days, setDays] = useState(7);
  const { data: t, err } = usePoll("/admin/traffic?days=" + days, 30000);
  return (<>
    <div className="seg mb-3">{[7, 30, 90].map((d) => <button key={d} className={days === d ? "on" : ""} onClick={() => setDays(d)}>{d} days</button>)}</div>
    {!t ? <Loading err={err} /> : <>
      <div className="stats three">
        <Stat icon="eye-fill" label="Page views" value={n(t.totals.views)} />
        <Stat icon="person-badge-fill" label="Unique visitors" value={n(t.totals.visitors)} />
        <Stat icon="person-check-fill" label="Views by logged-in members" value={n(t.totals.members)} sub={t.totals.views ? Math.round((t.totals.members / t.totals.views) * 100) + "% of all views" : ""} />
      </div>
      <div className="grid2">
        <Panel title="Page views per day"><BarChart data={t.views} unit="views" /></Panel>
        <Panel title="Unique visitors per day"><BarChart data={t.visitors} unit="visitors" /></Panel>
        <Panel title="Top pages"><Ranked rows={t.pages} label={(r) => <code>{r.path}</code>} value={(r) => r.n} /></Panel>
        <Panel title="Where visitors come from"><Ranked rows={t.refs} label={(r) => r.k} value={(r) => r.n} /></Panel>
        <Panel title="Devices (unique visitors)"><Ranked rows={t.devices} label={(r) => r.k} value={(r) => r.n} total={t.devices.reduce((s, x) => s + x.n, 0)} /></Panel>
        <Panel title="Latest page views"><div className="feed">{t.recent.map((v) => <div key={v.id}><span className="text-truncate"><b>{v.name || "Guest"}</b> <code>{v.path}</code></span><small className="text-muted">{ago(v.created_at)}</small></div>)}</div></Panel>
      </div></>}
  </>);
}

// generic searchable, paged table
function Listing({ path, extra = "", columns, empty, placeholder, filters }) {
  const [q, setQ] = useState(""), [dq, setDq] = useState(""), [page, setPage] = useState(0), [flt, setFlt] = useState(filters ? filters[0].value : "");
  const size = 25, first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return undefined; } const t = setTimeout(() => { setDq(q.trim()); setPage(0); }, 300); return () => clearTimeout(t); }, [q]);
  const url = `${path}?limit=${size}&offset=${page * size}${dq ? "&q=" + encodeURIComponent(dq) : ""}${flt ? "&" + flt : ""}${extra}`;
  const { data, err, reload } = usePoll(url, 0);
  const del = async (item, what) => {
    if (!window.confirm(`Delete ${what}? This cannot be undone.`)) return;
    try { await api.del(`${path}/${item.id}`); reload(); } catch (e) { alert(e.message); }
  };
  const pages = data ? Math.max(1, Math.ceil(data.total / size)) : 1;
  return (
    <Panel title={data ? `${n(data.total)} total` : "Loading…"} right={<div className="d-flex gap-2 flex-wrap">
      {filters && <div className="seg">{filters.map((f) => <button key={f.label} className={flt === f.value ? "on" : ""} onClick={() => { setFlt(f.value); setPage(0); }}>{f.label}</button>)}</div>}
      {placeholder && <input className="form-control form-control-sm" style={{ width: 220 }} placeholder={placeholder} value={q} onChange={(e) => setQ(e.target.value)} />}</div>}>
      {!data ? <Loading err={err} /> : !data.items.length ? <div className="text-center text-muted py-4">{empty}</div> : <>
        <div className="table-responsive"><table className="table table-hover align-middle mb-0">
          <thead><tr>{columns.map((c) => <th key={c.h} className={c.cls}>{c.h}</th>)}<th /></tr></thead>
          <tbody>{data.items.map((it) => <tr key={it.id}>{columns.map((c) => <td key={c.h} className={c.cls}>{c.cell(it)}</td>)}
            <td className="text-end"><button className="btn btn-sm btn-outline-danger" onClick={() => del(it, columns.what)} title="Delete"><i className="bi bi-trash" /></button></td></tr>)}</tbody></table></div>
        <div className="d-flex justify-content-between align-items-center mt-3"><small className="text-muted">Page {page + 1} of {pages}</small>
          <div className="btn-group btn-group-sm"><button className="btn btn-outline-secondary" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</button><button className="btn btn-outline-secondary" disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}>Next</button></div></div></>}
    </Panel>
  );
}
const userCols = Object.assign([
  { h: "User", cell: (u) => <span className="d-flex align-items-center gap-2"><Avatar name={u.name} photo={u.photo} size="sm" /><b>{u.name}</b></span> },
  { h: "Mobile", cell: (u) => <code>{u.phone}</code> },
  { h: "Location", cell: (u) => u.location || <span className="text-muted">-</span>, cls: "d-none d-md-table-cell" },
  { h: "Requests", cell: (u) => `${u.reqs} (${u.done} done)` },
  { h: "Joined", cell: (u) => when(u.at), cls: "d-none d-md-table-cell" },
], { what: "this user and all their requests and chats" });
const reqCols = Object.assign([
  { h: "Type", cell: (r) => <span className={"badge " + (r.type === "cash" ? "text-bg-primary" : "text-bg-primary")}>{r.type === "cash" ? "Has cash" : "Has PhonePe"}</span> },
  { h: "Amount", cell: (r) => <b>{rs(r.amount)}</b> },
  { h: "Posted by", cell: (r) => <>{r.name}<div className="small text-muted">{r.phone}</div></> },
  { h: "Area", cell: (r) => r.area, cls: "d-none d-md-table-cell" },
  { h: "Status", cell: (r) => <span className={"badge " + (r.status === "open" ? "text-bg-warning" : "text-bg-secondary")}>{r.status}</span> },
  { h: "Posted", cell: (r) => when(r.created_at), cls: "d-none d-lg-table-cell" },
], { what: "this request" });
function Chats() {
  const { data, err } = usePoll("/admin/chats", 20000);
  if (!data) return <Loading err={err} />;
  const s = data.stats;
  return (<>
    <div className="alert alert-primary d-flex gap-2 align-items-start"><i className="bi bi-shield-lock-fill fs-5" /><div><b>End-to-end encrypted.</b> Messages are locked in the users' browsers. This panel can show who is chatting and how often, but nobody (including the admin and the database owner) can read what was written.</div></div>
    <div className="stats three">
      <Stat icon="chat-square-text-fill" label="Conversations" value={n(s.conversations)} />
      <Stat icon="chat-dots-fill" label="Messages" value={n(s.messages)} sub={`${n(s.active7)} people sent a message this week`} />
      <Stat icon="key-fill" label="Users with secure chat on" value={n(s.keys)} sub={`${n(s.online)} online now`} tone="live" />
    </div>
    <Panel title="Conversations (details only, no message text)">
      {!data.items.length ? <div className="text-center text-muted py-4">No chats yet.</div> :
        <div className="table-responsive"><table className="table table-hover align-middle mb-0"><thead><tr><th>Between</th><th>Messages</th><th>Last activity</th><th className="d-none d-md-table-cell">Started</th></tr></thead>
          <tbody>{data.items.map((c) => <tr key={c.id}><td><b>{c.a.name}</b> <i className="bi bi-arrow-left-right text-muted" /> <b>{c.b.name}</b></td><td>{n(c.messages)}</td><td>{c.last ? ago(c.last) : <span className="text-muted">no messages</span>}</td><td className="d-none d-md-table-cell">{when(c.since)}</td></tr>)}</tbody></table></div>}
    </Panel>
  </>);
}

// ---------- contact messages: read + reply by e-mail ----------
function Inbox({ onChange }) {
  const [status, setStatus] = useState(""), [page, setPage] = useState(0);
  const size = 25;
  const { data, err, reload } = usePoll(`/admin/messages?limit=${size}&offset=${page * size}${status ? "&status=" + status : ""}`, 20000);
  const [openId, setOpenId] = useState(null), [text, setText] = useState(""), [busy, setBusy] = useState(false), [msg, setMsg] = useState(null);

  const done = () => { reload(); onChange?.(); };
  const open = (m) => {
    setMsg(null);
    if (openId === m.id) return setOpenId(null);
    setOpenId(m.id);
    setText(`Hi ${m.name.split(" ")[0]},\n\n\n\nRegards,\nCashHaiTo Support`);
    if (!m.read_at) api.post(`/admin/messages/${m.id}/read`).then(done).catch(() => {});
  };
  const send = async (m) => {
    setBusy(true); setMsg(null);
    try { await api.post(`/admin/messages/${m.id}/reply`, { reply: text.trim() }); setOpenId(null); setMsg({ ok: `Reply sent to ${m.email}` }); done(); }
    catch (e) { setMsg({ err: e.message, code: e.code }); } finally { setBusy(false); }
  };
  const del = async (m) => {
    if (!window.confirm("Delete this message? This cannot be undone.")) return;
    try { await api.del(`/admin/messages/${m.id}`); done(); } catch (e) { alert(e.message); }
  };
  const mailto = (m) => `mailto:${m.email}?subject=${encodeURIComponent("Re: your message to CashHaiTo")}&body=${encodeURIComponent(text)}`;
  const pages = data ? Math.max(1, Math.ceil(data.total / size)) : 1;

  return (
    <Panel title={data ? `${n(data.total)} message${data.total === 1 ? "" : "s"}${data.unread ? " · " + data.unread + " new" : ""}` : "Loading…"}
      right={<div className="seg">{[["", "All"], ["new", "Not replied"], ["replied", "Replied"]].map(([v, l]) => <button key={l} className={status === v ? "on" : ""} onClick={() => { setStatus(v); setPage(0); }}>{l}</button>)}</div>}>
      {data && !data.mailEnabled && <div className="alert alert-warning small"><i className="bi bi-exclamation-triangle-fill" /> E-mail sending is not set up yet, so <b>Send reply</b> is unavailable. Add the <code>SMTP_*</code> settings to <code>.env</code> (see README) and restart. Until then use <b>Open in my mail app</b>.</div>}
      {msg?.ok && <div className="alert alert-primary py-2 small"><i className="bi bi-check-circle-fill" /> {msg.ok}</div>}
      {!data ? <Loading err={err} /> : !data.items.length ? <div className="text-center text-muted py-4">No messages here.</div> : data.items.map((m) => {
        const isNew = !m.read_at && !m.replied_at;
        return (
          <div key={m.id} className={"inbox-card" + (isNew ? " new" : "")}>
            <div className="d-flex justify-content-between gap-2 flex-wrap">
              <div><b>{m.name}</b> {isNew && <span className="badge text-bg-danger">New</span>} {m.replied_at && <span className="badge text-bg-primary"><i className="bi bi-reply-fill" /> Replied</span>}
                <div className="small text-muted">{m.email}</div></div>
              <small className="text-muted">{when(m.created_at)}</small>
            </div>
            <div className="mt-2" style={{ whiteSpace: "pre-wrap" }}>{m.message}</div>
            {m.reply && <div className="mt-3"><div className="small text-muted mb-1"><i className="bi bi-reply-fill" /> Your reply · {when(m.replied_at)}</div><div className="inbox-reply">{m.reply}</div></div>}
            {openId === m.id && (
              <form className="mt-3" onSubmit={(e) => { e.preventDefault(); send(m); }}>
                <label className="form-label small text-muted mb-1">Reply to {m.email} · subject: “Re: your message to CashHaiTo”</label>
                <textarea className="form-control" rows="7" maxLength={5000} value={text} onChange={(e) => setText(e.target.value)} autoFocus required />
                {msg?.err && <div className="alert alert-danger py-2 small mt-2 mb-0">{msg.err}</div>}
                <div className="d-flex gap-2 flex-wrap mt-2">
                  <button className="btn btn-primary btn-sm" disabled={busy || !text.trim()}>{busy ? <span className="spinner-border spinner-border-sm" /> : <i className="bi bi-send-fill" />} Send reply by e-mail</button>
                  <a className="btn btn-outline-secondary btn-sm" href={mailto(m)}><i className="bi bi-envelope-open" /> Open in my mail app</a>
                  <button type="button" className="btn btn-link btn-sm" onClick={() => setOpenId(null)}>Cancel</button>
                </div>
              </form>)}
            <div className="d-flex gap-2 mt-3">
              <button className="btn btn-sm btn-outline-primary" onClick={() => open(m)}><i className="bi bi-reply-fill" /> {m.replied_at ? "Reply again" : "Reply"}</button>
              <button className="btn btn-sm btn-outline-danger" onClick={() => del(m)} title="Delete"><i className="bi bi-trash" /></button>
            </div>
          </div>);
      })}
      {data && data.total > size && <div className="d-flex justify-content-between align-items-center mt-3"><small className="text-muted">Page {page + 1} of {pages}</small>
        <div className="btn-group btn-group-sm"><button className="btn btn-outline-secondary" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</button><button className="btn btn-outline-secondary" disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}>Next</button></div></div>}
    </Panel>
  );
}

// ---------- notification bell (new contact messages, new users, new requests) ----------
function AdminBell({ nt, reload, go }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", away);
    return () => document.removeEventListener("mousedown", away);
  }, [open]);
  const icon = { contact: "envelope-fill", user: "person-plus-fill", request: "arrow-left-right" };
  const click = async (x) => { setOpen(false); if (!x.read) { try { await api.post("/admin/notifications/read", { id: x.id }); } catch {} reload(); } go(x.tab); };
  const all = async () => { try { await api.post("/admin/notifications/read", {}); } catch {} reload(); };
  const count = nt?.unread || 0;
  return (
    <div className="adm-bell" ref={box}>
      <button className="btn btn-outline-secondary btn-sm position-relative" onClick={() => setOpen(!open)} aria-label={`Notifications${count ? `, ${count} new` : ""}`}>
        <i className={"bi " + (count ? "bi-bell-fill" : "bi-bell")} />{count > 0 && <span className="notif-badge">{count > 99 ? "99+" : count}</span>}
      </button>
      {open && <div className="notif-panel card shadow">
        <div className="d-flex justify-content-between align-items-center px-3 py-2 border-bottom"><b>Notifications</b><button className="btn btn-link btn-sm p-0" onClick={all} disabled={!count}>Mark all as read</button></div>
        <div className="notif-list">{!nt ? <div className="p-4 text-center"><span className="spinner-border spinner-border-sm" /></div> : !nt.items.length ? <div className="p-4 text-center text-muted small">Nothing new yet.</div>
          : nt.items.map((x) => <button key={x.id} className={"notif-item" + (x.read ? "" : " unread")} onClick={() => click(x)}>
            <span className="notif-ico"><i className={"bi bi-" + (icon[x.type] || "bell-fill")} /></span>
            <span className="flex-grow-1 text-start"><span className="d-block">{x.title}</span>{x.body && <span className="d-block small text-muted text-truncate" style={{ maxWidth: 230 }}>{x.body}</span>}<span className="small text-muted">{ago(x.at)}</span></span>
            {!x.read && <span className="notif-dot" />}</button>)}</div>
      </div>}
    </div>
  );
}

const TABS = [
  ["overview", "Overview", "speedometer2"], ["traffic", "Website traffic", "graph-up-arrow"], ["users", "Users", "people-fill"],
  ["requests", "Requests", "arrow-left-right"], ["chats", "Chats", "chat-dots-fill"], ["messages", "Contact messages", "envelope-fill"],
];

export default function Admin() {
  const [ok, setOk] = useState(null);
  const [tab, setTab] = useState(() => { const h = location.hash.slice(1); return TABS.some((t) => t[0] === h) ? h : "overview"; });
  const [menu, setMenu] = useState(false);
  const [dark, setDark] = useState(document.documentElement.getAttribute("data-bs-theme") === "dark");
  const { data: nt, reload: reloadNt } = usePoll(ok ? "/admin/notifications" : null, 8000);
  useEffect(() => { api.get("/admin/me").then((d) => setOk(d.admin)).catch(() => setOk(false)); }, []);
  const go = (k) => { setTab(k); setMenu(false); try { history.replaceState(null, "", "#" + k); } catch {} window.scrollTo(0, 0); };
  const out = async () => { try { await api.post("/admin/logout"); } catch {} hardNavigate("/"); };
  const theme = () => { const x = dark ? "light" : "dark"; document.documentElement.setAttribute("data-bs-theme", x); try { localStorage.setItem("cht_theme", x); } catch {} setDark(!dark); };

  if (ok === null) return <Loading />;
  if (!ok) return (
    <div className="container my-5" style={{ maxWidth: 440 }}><div className="card p-4 text-center">
      <i className="bi bi-shield-lock-fill fs-1 text-primary" /><h4 className="fw-bold mt-2">Admin only</h4>
      <p className="text-muted">Log in with the admin mobile number and password on the normal login page.</p>
      <Link to="/login" className="btn btn-primary">Go to login</Link></div></div>
  );
  const cur = TABS.find((t) => t[0] === tab);
  return (
    <div className="adm">
      <aside className={"adm-side" + (menu ? " open" : "")}>
        <div className="adm-brand"><Logo on="dark" /><span>Admin</span></div>
        <nav>{TABS.map(([k, label, icon]) => <button key={k} className={tab === k ? "on" : ""} onClick={() => go(k)}><i className={"bi bi-" + icon} /> {label}{k === "messages" && nt?.unreadMessages > 0 && <span className="notif-badge">{nt.unreadMessages}</span>}</button>)}</nav>
        <div className="adm-foot"><Link to="/" className="btn btn-sm btn-outline-light w-100 mb-2"><i className="bi bi-box-arrow-up-right" /> View website</Link>
          <button className="btn btn-sm btn-light w-100" onClick={out}><i className="bi bi-box-arrow-right" /> Log out</button></div>
      </aside>
      {menu && <div className="adm-scrim" onClick={() => setMenu(false)} />}
      <div className="adm-main">
        <header className="adm-top">
          <button className="btn btn-light border d-lg-none" onClick={() => setMenu(true)} aria-label="Menu"><i className="bi bi-list" /></button>
          <h4 className="fw-bold mb-0 flex-grow-1"><i className={"bi bi-" + cur[2] + " text-primary"} /> {cur[1]}</h4>
          <AdminBell nt={nt} reload={reloadNt} go={go} />
          <button className="btn btn-outline-secondary btn-sm" onClick={theme} aria-label="Toggle theme"><i className={"bi " + (dark ? "bi-sun" : "bi-moon-stars")} /></button>
        </header>
        <div className="adm-body">
          {tab === "overview" && <Overview />}
          {tab === "traffic" && <Traffic />}
          {tab === "users" && <Listing path="/admin/users" columns={userCols} placeholder="Search name, mobile, place" empty="No users found." />}
          {tab === "requests" && <Listing path="/admin/requests" columns={reqCols} placeholder="Search name, mobile, area" empty="No requests found."
            filters={[{ label: "All", value: "" }, { label: "Open", value: "status=open" }, { label: "Completed", value: "status=completed" }]} />}
          {tab === "chats" && <Chats />}
          {tab === "messages" && <Inbox onChange={reloadNt} />}
        </div>
      </div>
    </div>
  );
}
