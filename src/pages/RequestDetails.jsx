import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import Avatar from "../components/Avatar.jsx";
import { useLang } from "../i18n/LangContext.jsx";
import { api } from "../data/api.js";
import { useRequest } from "../data/queries.js";
import { fmt, errMsg, mapsLink } from "../data/store.js";
import { hardNavigate } from "../components/NavigationGuard.jsx";

export default function RequestDetails({ user }) {
  const { t } = useLang();
  const { id } = useParams();
  const { data: r, error, loading } = useRequest(id);
  const [show, setShow] = useState(false);
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [chatBusy, setChatBusy] = useState(false);

  if (loading) return <div className="container my-5 text-center text-muted"><span className="spinner-border spinner-border-sm" /> {t("loading")}</div>;
  if (!r) return <div className="container my-5 text-center">{error && error.status !== 404 ? t("errGeneric") : t("notFound")} <Link to="/browse">{t("back")}</Link></div>;
  const cash = r.type === "cash";

  // the phone number is fetched from the server only after the user clicks Contact
  const openContact = async () => {
    setShow(true); setErr("");
    if (phone) return;
    try { setPhone((await api.get(`/requests/${id}/contact`)).phone); } catch (e) { setErr(errMsg(t, e)); }
  };
  // in-app, end-to-end encrypted chat with the person who posted this request
  const openChat = async () => {
    setChatBusy(true); setErr(""); setShow(true);
    try { const { conversation } = await api.post("/chat/open", { requestId: Number(id) }); hardNavigate("/chat?c=" + conversation.id); }
    catch (e) { setErr(e.code === "PEER_NOT_READY" ? t("chatPeerNotReady") : errMsg(t, e)); setChatBusy(false); }
  };

  return (
    <div className="container my-5" key={id}>
      <div className="card p-4 mb-4">
        <div className="d-flex flex-wrap align-items-center gap-3">
          <Avatar name={r.name} photo={r.photo} size="lg" />
          <div className="flex-grow-1"><h3 className="fw-bold mb-1">{r.name} <i className="bi bi-patch-check-fill text-primary" /></h3><div className="text-muted">{t("memberSince")} {r.since}</div><div className="text-muted"><i className="bi bi-geo-alt" /> {r.area}</div></div>
          {r.mine ? <span className="badge text-bg-secondary">{t("yourReq")}</span>
            : user ? <span className="d-flex flex-wrap gap-2">
                <button className="btn btn-primary" onClick={openChat} disabled={chatBusy}>{chatBusy ? <span className="spinner-border spinner-border-sm" /> : <i className="bi bi-chat-dots-fill" />} {t("chatBtn")}</button>
                <button className="btn btn-outline-primary" onClick={openContact}><i className="bi bi-telephone" /> {t("call")}</button></span>
            : <Link to="/login" className="btn btn-primary">{t("loginToContact")}</Link>}
        </div>
        <div className={"mt-4 p-3 rounded text-center fw-bold " + (cash ? "bg-cash-soft" : "bg-phonepe-soft")}>{cash ? t("tabCash") : t("tabPP")} · {fmt(r.amount)} → {fmt(r.amount)}</div>
        {r.lat && <a className="btn btn-outline-primary mt-3 align-self-start" href={mapsLink(r)} target="_blank" rel="noreferrer"><i className="bi bi-geo-alt-fill" /> {t("viewLoc")}</a>}
        {show && <div className={"alert mt-3 mb-0 " + (err ? "alert-danger" : "alert-primary")}>
          {err ? <div className="small">{err}</div> : <div className="d-flex flex-wrap gap-2 align-items-center justify-content-between">
            <span><b>{t("mobile")}:</b> {phone ? "+91 " + phone : "…"}</span>
            {phone && <a className="btn btn-primary btn-sm" href={"tel:+91" + phone}><i className="bi bi-telephone" /> {t("call")}</a>}
          </div>}
        </div>}
      </div>
      <div className="card p-4"><h4 className="fw-bold">{t("about")}</h4><p className="text-muted">{r.note || t("defNote")}</p>
        <h5 className="fw-bold mt-3">{t("safety")}</h5><ul className="text-muted mb-0"><li>{t("v1")}</li><li>{t("v2")}</li></ul></div>
    </div>
  );
}
