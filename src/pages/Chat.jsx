import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Avatar from "../components/Avatar.jsx";
import { useLang } from "../i18n/LangContext.jsx";
import { api } from "../data/api.js";
import { getLocation, mapsLink } from "../data/store.js";
import { chat, useChatState } from "../chat/socket.js";
import { conversationKey, encryptText, decryptText, safetyCode } from "../chat/crypto.js";
import { loadIdentity, unlockIdentity } from "../chat/keys.js";
import { timeAgo, useNow } from "../data/timeago.js";

const LOCKED = "\u{1F512}";
const fmtTime = (t) => new Date(t).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
const dayLabel = (t) => {
  const d = new Date(t), n = new Date();
  const same = (a, b) => a.toDateString() === b.toDateString();
  const y = new Date(n); y.setDate(n.getDate() - 1);
  return same(d, n) ? "Today" : same(d, y) ? "Yesterday" : d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};
const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

// make links in a message clickable (https only)
function Linkify({ text }) {
  return text.split(/(https?:\/\/[^\s]+)/g).map((p, i) =>
    /^https?:\/\//.test(p) ? <a key={i} href={p} target="_blank" rel="noopener noreferrer nofollow">{p}</a> : p);
}
// clock = sending, grey double tick = sent successfully, blue double tick = seen
const Ticks = ({ m }) => m.failed ? <i className="bi bi-exclamation-circle text-danger" title="Not sent. Tap to retry" />
  : m.pending ? <i className="bi bi-clock" title="Sending…" />
  : m.read ? <span className="ticks seen" title="Seen"><i className="bi bi-check2-all" /></span>
  : <span className="ticks" title="Sent"><i className="bi bi-check2-all" /></span>;

// ---------- first time on this device: ask for the password once ----------
function Unlock({ user, need, onDone }) {
  const [pw, setPw] = useState(""), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const go = async (e) => {
    e.preventDefault(); setBusy(true); setErr("");
    try { onDone(await unlockIdentity(user.id, pw)); }
    catch (x) { setErr(x.message === "WRONG_PASSWORD" ? "Wrong password." : x.message || "Could not set up secure chat."); setBusy(false); }
  };
  return (
    <div className="container my-5" style={{ maxWidth: 460 }}>
      <form className="card p-4 text-center" onSubmit={go}>
        <i className="bi bi-shield-lock-fill fs-1 text-primary" />
        <h4 className="fw-bold mt-2">{need === "setup" ? "Turn on secure chat" : "Unlock your chats"}</h4>
        <p className="text-muted small">{need === "setup"
          ? "Your messages are locked with keys that only your devices hold. Enter your login password once to create them."
          : "Enter your login password once to unlock your chats on this device."}</p>
        {err && <div className="alert alert-danger py-2">{err}</div>}
        <input type="password" className="form-control mb-3" placeholder="Your password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" required autoFocus />
        <button className="btn btn-primary" disabled={busy || !pw}>{busy ? <span className="spinner-border spinner-border-sm" /> : need === "setup" ? "Turn on" : "Unlock"}</button>
      </form>
    </div>
  );
}

export default function Chat({ user }) {
  const { t } = useLang();
  const [id, setId] = useState(null);              // { priv, pub } | { need }
  const [convs, setConvs] = useState(null);
  const [cur, setCur] = useState(() => Number(new URLSearchParams(location.search).get("c")) || null);
  const net = useChatState();
  const keyCache = useRef(new Map());
  const curRef = useRef(cur);
  curRef.current = cur;

  // identity
  useEffect(() => { if (user) loadIdentity(user.id).then(setId).catch(() => setId({ need: "setup" })); }, [user]);
  const ready = id && !id.need;

  const keyFor = useCallback(async (c) => {
    const k = c.id + ":" + c.peer.publicKey;
    if (!keyCache.current.has(k)) keyCache.current.set(k, conversationKey(id.priv, c.peer.publicKey, c.id));
    return keyCache.current.get(k);
  }, [id]);

  // conversation list (+ decrypted previews)
  const reload = useCallback(async () => {
    const { items } = await api.get("/chat/conversations");
    await Promise.all(items.map(async (c) => {
      c.peer.seenAt = c.peer.ago == null ? null : Date.now() - c.peer.ago * 1000; // when they were last online (this device's clock)
      c.preview = c.last ? await decryptText(await keyFor(c), c.last.ct, c.last.iv, c.id, c.last.from) : "";
    }));
    setConvs(items);
    return items;
  }, [keyFor]);
  useEffect(() => { if (ready) reload().catch(() => setConvs([])); }, [ready, reload]);

  // live events that affect the list
  useEffect(() => {
    if (!ready) return undefined;
    return chat.on(async (m) => {
      if (m.t === "msg") {
        const c = (convs || []).find((x) => x.id === m.msg.cid);
        if (!c) { reload().catch(() => {}); return; }
        const text = await decryptText(await keyFor(c), m.msg.ct, m.msg.iv, c.id, m.msg.from);
        setConvs((list) => {
          const next = (list || []).map((x) => x.id === c.id ? { ...x, last: m.msg, preview: text, unread: m.msg.from !== user.id && curRef.current !== c.id ? x.unread + 1 : x.unread } : x);
          return next.sort((a, b) => (b.last?.at || 0) - (a.last?.at || 0));
        });
      } else if (m.t === "presence") {
        setConvs((list) => (list || []).map((x) => x.peer.id === m.uid ? { ...x, peer: { ...x.peer, online: m.online, seenAt: m.online ? x.peer.seenAt : Date.now() } } : x));
      } else if (m.t === "hello") {
        setConvs((list) => (list || []).map((x) => ({ ...x, peer: { ...x.peer, online: m.online.includes(x.peer.id) } })));
      }
    });
  }, [ready, convs, keyFor, reload, user]);

  const select = (c) => {
    setCur(c.id);
    setConvs((l) => l.map((x) => x.id === c.id ? { ...x, unread: 0 } : x));
    try { history.replaceState(null, "", "/chat?c=" + c.id); } catch {}
  };
  const back = () => { setCur(null); try { history.replaceState(null, "", "/chat"); } catch {} };

  if (!user) return <div className="container my-5 text-center"><h4>{t("loginFirst")}</h4><Link to="/login" className="btn btn-primary mt-2">{t("login")}</Link></div>;
  if (!id) return <div className="container my-5 text-center text-muted"><span className="spinner-border spinner-border-sm" /> {t("loading")}</div>;
  if (id.need) return <Unlock user={user} need={id.need} onDone={setId} />;

  const active = convs?.find((c) => c.id === cur) || null;
  return (
    <div className="container chat-wrap my-3">
      <div className={"chat-shell card" + (active ? " has-active" : "")}>
        <aside className="chat-side">
          <div className="chat-side-head"><h5 className="fw-bold mb-0"><i className="bi bi-chat-dots-fill text-primary" /> Chats</h5>
            <span className={"conn-dot " + (net.online ? "on" : "off")} title={net.online ? "Connected" : "Reconnecting…"} /></div>
          <div className="chat-list">
            {convs === null ? <div className="p-4 text-center text-muted"><span className="spinner-border spinner-border-sm" /></div>
              : !convs.length ? <div className="p-4 text-center text-muted small"><i className="bi bi-people fs-2 d-block mb-2" />No chats yet.<br />Open a request and tap <b>Chat</b> to message that person.<div><Link to="/browse" className="btn btn-outline-primary btn-sm mt-3">{t("browse")}</Link></div></div>
              : convs.map((c) => (
                <button key={c.id} className={"chat-item" + (c.id === cur ? " on" : "")} onClick={() => select(c)}>
                  <span className="pos-rel"><Avatar name={c.peer.name} photo={c.peer.photo} />{c.peer.online && <span className="presence" title="Online" />}</span>
                  <span className="chat-item-main">
                    <span className="d-flex justify-content-between gap-2"><b className="text-truncate">{c.peer.name}</b><small className="text-muted flex-none">{c.last ? fmtTime(c.last.at) : ""}</small></span>
                    <span className="d-flex justify-content-between gap-2"><span className="text-muted small text-truncate">{c.last ? (c.last.from === user.id ? "You: " : "") + (c.preview ?? LOCKED) : "Say hello \u{1F44B}"}</span>
                      {c.unread > 0 && <span className="badge rounded-pill text-bg-primary">{c.unread}</span>}</span>
                  </span>
                </button>))}
          </div>
        </aside>
        <section className="chat-main">
          {active ? <Thread key={active.id} conv={active} user={user} id={id} keyFor={keyFor} onBack={back} net={net} />
            : <div className="chat-empty"><i className="bi bi-shield-lock fs-1 text-primary" /><h5 className="fw-bold mt-2">Private chat</h5><p className="text-muted">Pick a chat on the left.<br />Messages are end-to-end encrypted.</p></div>}
        </section>
      </div>
    </div>
  );
}

function Thread({ conv, user, id, keyFor, onBack, net }) {
  const [msgs, setMsgs] = useState(null);
  const [more, setMore] = useState(false);
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);
  const [online, setOnline] = useState(conv.peer.online);
  const [seenAt, setSeenAt] = useState(conv.peer.seenAt ?? null);
  const now = useNow(30000);
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [busyLoc, setBusyLoc] = useState(false);
  const box = useRef(null), stick = useRef(true), typingTimer = useRef(null), lastTyping = useRef(0);

  const decryptAll = useCallback(async (items) => {
    const k = await keyFor(conv);
    return Promise.all(items.map(async (m) => ({ ...m, text: await decryptText(k, m.ct, m.iv, conv.id, m.from) })));
  }, [conv, keyFor]);

  const markRead = useCallback(() => { if (document.visibilityState === "visible") { if (!chat.send({ t: "read", cid: conv.id })) api.post(`/chat/conversations/${conv.id}/read`).catch(() => {}); } }, [conv.id]);

  // first page of history
  useEffect(() => {
    let off = false;
    api.get(`/chat/conversations/${conv.id}/messages`).then(async (d) => { const items = await decryptAll(d.items); if (!off) { setMsgs(items); setMore(d.more); markRead(); } }).catch(() => !off && setMsgs([]));
    safetyCode(id.pub, conv.peer.publicKey).then((c) => !off && setCode(c));
    return () => { off = true; clearTimeout(typingTimer.current); };
  }, [conv.id]); // eslint-disable-line

  // live events for this chat
  useEffect(() => chat.on(async (m) => {
    if (m.t === "msg" && m.msg.cid === conv.id) {
      const [dm] = await decryptAll([m.msg]);
      setMsgs((list) => {
        if (!list) return list;
        if (m.tmp && list.some((x) => x.tmp === m.tmp)) return list.map((x) => x.tmp === m.tmp ? { ...dm, tmp: m.tmp } : x); // my own message confirmed
        if (list.some((x) => x.id === dm.id)) return list;
        return [...list, dm];
      });
      if (m.msg.from !== user.id) { setTyping(false); markRead(); }
    } else if (m.t === "typing" && m.cid === conv.id) {
      setTyping(true); clearTimeout(typingTimer.current); typingTimer.current = setTimeout(() => setTyping(false), 3000);
    } else if (m.t === "read" && m.cid === conv.id) setMsgs((l) => l && l.map((x) => x.from === user.id ? { ...x, delivered: true, read: true } : x));
    else if (m.t === "delivered" && m.cid === conv.id) setMsgs((l) => l && l.map((x) => x.from === user.id ? { ...x, delivered: true } : x));
    else if (m.t === "presence" && m.uid === conv.peer.id) { setOnline(m.online); if (!m.online) setSeenAt(Date.now()); }
    else if (m.t === "hello") setOnline(m.online.includes(conv.peer.id));
    else if (m.t === "error" && m.tmp) { setMsgs((l) => l && l.map((x) => x.tmp === m.tmp ? { ...x, pending: false, failed: true } : x)); setErr(m.message || ""); }
  }), [conv.id, decryptAll, markRead, user.id, conv.peer.id]);

  // when the tab comes back to the front, mark as read
  useEffect(() => { document.addEventListener("visibilitychange", markRead); return () => document.removeEventListener("visibilitychange", markRead); }, [markRead]);

  // stay at the bottom for new messages
  useEffect(() => { const el = box.current; if (el && stick.current) el.scrollTop = el.scrollHeight; }, [msgs, typing]);
  const onScroll = () => { const el = box.current; stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80; };

  const loadOlder = async () => {
    const first = msgs.find((m) => m.id);
    const el = box.current, prev = el.scrollHeight;
    const d = await api.get(`/chat/conversations/${conv.id}/messages?before=${first.id}`);
    stick.current = false;
    setMsgs([...(await decryptAll(d.items)), ...msgs]); setMore(d.more);
    requestAnimationFrame(() => { el.scrollTop = el.scrollHeight - prev; });
  };

  const transmit = async (m) => {
    const body = { ct: m.ct, iv: m.iv, tmp: m.tmp };
    if (chat.send({ t: "send", cid: conv.id, ...body })) return;
    try { await api.post(`/chat/conversations/${conv.id}/messages`, body); }  // fallback if the live connection is down
    catch (e) { setMsgs((l) => l.map((x) => x.tmp === m.tmp ? { ...x, pending: false, failed: true } : x)); setErr(e.message); }
  };
  const sendText = async (raw) => {
    const body = raw.trim();
    if (!body) return;
    setErr(""); stick.current = true;
    const k = await keyFor(conv);
    const { ct, iv } = await encryptText(k, body, conv.id, user.id);
    const m = { tmp: uid(), from: user.id, text: body, ct, iv, at: Date.now(), pending: true };
    setMsgs((l) => [...(l || []), m]);
    transmit(m);
  };
  const retry = (m) => { if (!m.failed) return; setMsgs((l) => l.map((x) => x.tmp === m.tmp ? { ...x, failed: false, pending: true } : x)); transmit(m); };

  const submit = (e) => { e.preventDefault(); const v = text; setText(""); sendText(v); };
  const onKey = (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(e); } };
  const onType = (e) => {
    setText(e.target.value);
    if (Date.now() - lastTyping.current > 2500) { lastTyping.current = Date.now(); chat.send({ t: "typing", cid: conv.id }); }
  };
  const sendLoc = async () => {
    setBusyLoc(true); setErr("");
    try { const l = await getLocation(); await sendText(`\u{1F4CD} My live location: ${mapsLink(l)}`); } catch (e) { setErr(e.message); } finally { setBusyLoc(false); }
  };

  const rows = useMemo(() => {
    const out = []; let last = "";
    (msgs || []).forEach((m) => { const d = dayLabel(m.at); if (d !== last) { out.push({ sep: d, key: "s" + d }); last = d; } out.push(m); });
    return out;
  }, [msgs]);

  return (<>
    <header className="thread-head">
      <button className="btn btn-sm btn-light border d-md-none" onClick={onBack} aria-label="Back"><i className="bi bi-arrow-left" /></button>
      <span className="pos-rel"><Avatar name={conv.peer.name} photo={conv.peer.photo} size="sm" />{online && <span className="presence" title="Online" />}</span>
      <div className="flex-grow-1 lh-sm"><b>{conv.peer.name}</b>
        <div className="small">{typing ? <span className="text-primary">typing…</span>
          : online ? <span className="text-primary fw-semibold">● online</span>
          : <span className="text-muted">{seenAt ? "last seen " + timeAgo(seenAt, now) : "offline"}</span>}</div></div>
      {!net.online && <span className="badge text-bg-warning">reconnecting…</span>}
    </header>
    <div className="thread-body" ref={box} onScroll={onScroll}>
      <div className="e2e-note"><i className="bi bi-lock-fill" /> Messages are end-to-end encrypted. Only you and {conv.peer.name.split(" ")[0]} can read them.
        {code && <div className="mt-1">Safety code: <code>{code}</code> <span className="d-block">Compare it with {conv.peer.name.split(" ")[0]} in person to be sure.</span></div>}</div>
      {msgs === null && <div className="text-center text-muted py-4"><span className="spinner-border spinner-border-sm" /></div>}
      {more && <div className="text-center mb-2"><button className="btn btn-sm btn-outline-secondary" onClick={loadOlder}>Load older messages</button></div>}
      {rows.map((m) => m.sep ? <div key={m.key} className="day-sep"><span>{m.sep}</span></div> : (
        <div key={m.id || m.tmp} className={"bubble-row " + (m.from === user.id ? "me" : "them")}>
          <div className={"bubble" + (m.failed ? " failed" : "")} onClick={() => retry(m)}>
            <div className="bubble-text">{m.text == null ? <i className="text-muted">{LOCKED} Cannot decrypt this message on this device</i> : <Linkify text={m.text} />}</div>
            <div className="bubble-meta">{fmtTime(m.at)} {m.from === user.id && <Ticks m={m} />}</div>
          </div>
        </div>))}
      {typing && <div className="bubble-row them"><div className="bubble typing-dots"><i /><i /><i /></div></div>}
    </div>
    {err && <div className="alert alert-danger py-1 px-3 m-2 small mb-0">{err}</div>}
    <form className="composer" onSubmit={submit}>
      <button type="button" className="btn btn-light border" onClick={sendLoc} disabled={busyLoc} title="Send my live location">{busyLoc ? <span className="spinner-border spinner-border-sm" /> : <i className="bi bi-geo-alt-fill text-primary" />}</button>
      <textarea className="form-control" rows="1" maxLength={2000} placeholder="Type a message" value={text} onChange={onType} onKeyDown={onKey} />
      <button className="btn btn-primary" disabled={!text.trim()} aria-label="Send"><i className="bi bi-send-fill" /></button>
    </form>
  </>);
}
