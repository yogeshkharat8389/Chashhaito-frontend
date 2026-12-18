import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import Logo from "./Logo.jsx";
import Avatar from "./Avatar.jsx";
import { useLang } from "../i18n/LangContext.jsx";
import { api } from "../data/api.js";
import { onAuthChange, prefetchRequests, BROWSE_LIMIT } from "../data/queries.js";
import { hardNavigate } from "./NavigationGuard.jsx";
import { useChatState } from "../chat/socket.js";
import NotificationBell from "./NotificationBell.jsx";

const links = [["/", "home"], ["/browse", "browse"], ["/how-it-works", "how"], ["/safety", "safety"], ["/faq", "faq"], ["/contact", "contact"]];

export default function Navbar({ user, setUser }) {
  const [open, setOpen] = useState(false);
  const { unread } = useChatState();
  const [dark, setDark] = useState(document.documentElement.getAttribute("data-bs-theme") === "dark");
  const { lang, setLang, t } = useLang();
  const LangSel = <select className="form-select form-select-sm w-auto" value={lang} onChange={(e) => setLang(e.target.value)} aria-label="Language"><option value="en">English</option><option value="hi">हिन्दी</option><option value="mr">मराठी</option></select>;
  const close = () => setOpen(false);
  const out = async () => { try { await api.post("/auth/logout"); } catch {} setUser(null); await onAuthChange(); close(); hardNavigate("/"); };
  const warm = (to) => { if (to === "/browse") prefetchRequests({ limit: BROWSE_LIMIT }); };
  const toggle = () => {
    const t = dark ? "light" : "dark";
    document.documentElement.setAttribute("data-bs-theme", t);
    localStorage.setItem("cht_theme", t); setDark(!dark);
  };
  return (
    <nav className="navbar navbar-expand-lg bg-body border-bottom sticky-top">
      <div className="container">
        <Link className="navbar-brand" to="/" onClick={close}><Logo className="brand-logo" /></Link>
        <div className="d-flex align-items-center gap-2 d-lg-none ms-auto me-2">
          {LangSel}
          <button className="btn btn-outline-secondary btn-sm" onClick={toggle} aria-label="Toggle theme"><i className={"bi " + (dark ? "bi-sun" : "bi-moon-stars")} /></button>
        </div>
        <button className="navbar-toggler" onClick={() => setOpen(!open)} aria-label="Menu"><span className="navbar-toggler-icon" /></button>
        <div className={"collapse navbar-collapse" + (open ? " show" : "")}>
          <ul className="navbar-nav mx-auto">
            {links.map(([to, k]) => (
              <li className="nav-item" key={to}><NavLink end className="nav-link" to={to} onClick={close} onMouseEnter={() => warm(to)} onTouchStart={() => warm(to)}>{t(k)}</NavLink></li>
            ))}
          </ul>
          <div className="d-flex gap-2 align-items-center py-2 py-lg-0">
            <div className="d-none d-lg-block">{LangSel}</div>
            <button className="btn btn-outline-secondary btn-sm d-none d-lg-inline-block" onClick={toggle} aria-label="Toggle theme"><i className={"bi " + (dark ? "bi-sun" : "bi-moon-stars")} /> {dark ? t("light") : t("dark")}</button>
            <Link to="/post" className="btn btn-primary btn-sm" onClick={close}>{t("post")}</Link>
            {user ? (
              <>
                <NotificationBell onNavigate={close} />
                <Link to="/chat" className="btn btn-outline-primary btn-sm position-relative" onClick={close} title={t("chatNav")}>
                  <i className="bi bi-chat-dots-fill" /> <span className="d-lg-none">{t("chatNav")}</span>
                  {unread > 0 && <span className="notif-badge">{unread > 99 ? "99+" : unread}</span>}
                </Link>
                <Link to="/profile" className="d-flex align-items-center gap-2 text-decoration-none text-body" onClick={close}>
                  <Avatar name={user.name} photo={user.photo} size="sm" /><span className="fw-semibold small">{user.name.split(" ")[0]}</span>
                </Link>
                <button className="btn btn-light btn-sm border" onClick={out} title="Log out"><i className="bi bi-box-arrow-right" /></button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-outline-primary btn-sm" onClick={close}>{t("login")}</Link>
                <Link to="/register" className="btn btn-dark btn-sm" onClick={close}>{t("register")}</Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
