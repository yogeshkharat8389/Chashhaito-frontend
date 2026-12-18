import { useState } from "react";
import { Link } from "react-router-dom";
import { hardNavigate } from "../components/NavigationGuard.jsx";
import PageHero from "../components/PageHero.jsx";
import { useLang } from "../i18n/LangContext.jsx";
import { api } from "../data/api.js";
import { refreshData } from "../data/queries.js";
import { errMsg, getLocation, mapsLink, reverseGeocode } from "../data/store.js";

export default function PostRequest({ user }) {
  const { t } = useLang();
  const [type, setType] = useState("cash");
  const [f, setF] = useState({ amount: "", area: "", note: "" });
  const [loc, setLoc] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);
  const [postErr, setPostErr] = useState("");
  if (!user) return <div className="container my-5 text-center"><h4>{t("loginToPost")}</h4><Link to="/login" className="btn btn-primary mt-2">{t("login")}</Link></div>;
  const live = async () => {
    setBusy(true); setErr("");
    try { const l = await getLocation(); setLoc(l); const a = await reverseGeocode(l); if (!f.area) setF((o) => ({ ...o, area: a || "My live location" })); }
    catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  const submit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true); setPostErr("");
    try {
      await api.post("/requests", { type, amount: Number(f.amount), area: f.area, note: f.note, ...(loc || {}) });
      await refreshData();
      hardNavigate("/browse");
    } catch (x) { setPostErr(errMsg(t, x)); setSaving(false); }
  };
  return (<>
    <PageHero icon="plus-circle" tag={t("pTag")} title={t("pTitle")} sub={t("pSub")} />
    <div className="container my-5"><div className="row g-4">
      <div className="col-lg-8"><form className="card p-4" onSubmit={submit}>
        <h4 className="fw-bold mb-3">{t("exDetails")}</h4>
        <div className="row g-2 mb-3">
          <div className="col-6"><button type="button" className={"toggle-btn cash " + (type === "cash" ? "on" : "")} onClick={() => setType("cash")}>{t("tabCash")}</button></div>
          <div className="col-6"><button type="button" className={"toggle-btn phonepe " + (type === "phonepe" ? "on" : "")} onClick={() => setType("phonepe")}>{t("tabPP")}</button></div>
        </div>
        <label className="form-label">{t("amountL")}</label><input type="number" min="1" required className="form-control mb-3" placeholder={t("enterAmount")} value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} />
        <label className="form-label">{t("location")}</label>
        <div className="input-group mb-1">
          <input required className="form-control" placeholder={t("locPh")} value={f.area} onChange={(e) => setF({ ...f, area: e.target.value })} />
          <button type="button" className="btn btn-outline-primary" onClick={live} disabled={busy}>{busy ? <span className="spinner-border spinner-border-sm" /> : <i className="bi bi-crosshair" />} {t("liveLoc")}</button>
        </div>
        {err && <div className="small text-danger mb-2">{err}</div>}
        {loc && <div className="small text-primary mb-2"><i className="bi bi-check-circle" /> {t("locAttached")} · <a href={mapsLink(loc)} target="_blank" rel="noreferrer">{t("viewMap")}</a></div>}
        <label className="form-label mt-2">{t("noteL")}</label><textarea rows="3" className="form-control mb-3" placeholder={t("notePh")} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} />
        {postErr && <div className="alert alert-danger py-2">{postErr}</div>}
        <button className="btn btn-primary align-self-start px-4" disabled={saving}>{saving ? <><span className="spinner-border spinner-border-sm" /> {t("wait")}</> : t("postBtn")}</button>
      </form></div>
      <div className="col-lg-4"><div className="card p-4 bg-body-tertiary"><h5 className="fw-bold">{t("tips")}</h5>
        <ul className="text-muted ps-3 mb-0"><li>{t("tip1")}</li><li>{t("tip2")}</li><li>{t("tip3")}</li><li>{t("tip4")}</li></ul></div></div>
    </div></div>
  </>);
}
