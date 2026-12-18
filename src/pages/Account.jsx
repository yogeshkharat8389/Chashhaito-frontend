import { Link, useLocation } from "react-router-dom";
import { useState } from "react";
import PhotoPicker from "../components/PhotoPicker.jsx";
import { useLang } from "../i18n/LangContext.jsx";
import { api } from "../data/api.js";
import { useWallet, refreshData } from "../data/queries.js";
import { fmt, fmtDate, errMsg, getLocation, reverseGeocode, mapsLink } from "../data/store.js";

const Side = () => {
  const { t } = useLang();
  const { pathname, search } = useLocation();
  return (
    <div className="card p-3 mb-3"><h5 className="fw-bold px-2">{t("myAccount")}</h5>
      <div className="list-group list-group-flush">
        <Link className={"list-group-item list-group-item-action " + (pathname === "/profile" ? "active" : "")} to="/profile"><i className="bi bi-person" /> {t("myProfile")}</Link>
        <Link className="list-group-item list-group-item-action" to="/browse?mine=1"><i className="bi bi-list-ul" /> {t("myRequests")}</Link>
        <Link className={"list-group-item list-group-item-action " + (pathname === "/wallet" ? "active" : "")} to="/wallet"><i className="bi bi-wallet2" /> {t("wallet")}</Link>
      </div></div>
  );
};
const NeedLogin = () => { const { t } = useLang(); return <div className="container my-5 text-center"><h4>{t("loginFirst")}</h4><Link to="/login" className="btn btn-primary mt-2">{t("login")}</Link></div>; };

export function Profile({ user, setUser }) {
  const { t } = useLang();
  const [f, setF] = useState(user ? { name: user.name, location: user.location || "", photo: user.photo || "", lat: user.lat, lng: user.lng } : {});
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const [saveErr, setSaveErr] = useState("");
  if (!user) return <NeedLogin />;

  const persist = async (data) => {
    const { user: u } = await api.put("/auth/profile", {
      name: (data.name || "").trim(), location: data.location, lat: data.lat, lng: data.lng,
      photo: data.photo?.startsWith("data:") ? data.photo : undefined, // only upload a newly picked photo
    });
    setUser(u);
    setF((o) => ({ ...o, name: u.name, photo: u.photo || "" }));
    await refreshData();
  };
  const save = async (e) => {
    e.preventDefault();
    if (!f.photo) return setMsg("err");
    setSaving(true); setMsg(""); setSaveErr("");
    try { await persist(f); setMsg("ok"); } catch (x) { setSaveErr(errMsg(t, x)); } finally { setSaving(false); }
  };
  const live = async () => {
    setBusy(true); setErr(""); setMsg(""); setSaveErr("");
    try {
      const l = await getLocation();
      const a = await reverseGeocode(l);
      const next = { ...f, ...l, location: a || f.location || `${l.lat}, ${l.lng}` };
      setF(next);
      if (next.photo) { await persist(next); setMsg("loc"); } // saved straight away
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  return (
    <div className="container my-5"><div className="row g-4">
      <div className="col-lg-3"><Side /></div>
      <div className="col-lg-9"><form className="card p-4" onSubmit={save}><h3 className="fw-bold mb-3">{t("myProfile")}</h3>
        {!user.photo && <div className="alert alert-warning">{t("photoNeed")}</div>}
        {msg === "err" && <div className="alert alert-danger py-2">{t("photoReq")}</div>}
        {saveErr && <div className="alert alert-danger py-2">{saveErr}</div>}
        {msg === "ok" && <div className="alert alert-primary py-2">{t("saved")}</div>}
        {msg === "loc" && <div className="alert alert-primary py-2">{t("locSaved")}</div>}
        <PhotoPicker name={f.name} photo={f.photo} onChange={(p) => setF({ ...f, photo: p })} />
        <div className="text-center text-muted mb-4">{t("memberSince")} {user.since}</div>
        <div className="row g-3">
          <div className="col-md-6"><label className="form-label small text-muted">{t("nameL")}</label><input className="form-control" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
          <div className="col-md-6"><label className="form-label small text-muted">{t("mobile")}</label><input className="form-control" disabled value={"+91 " + user.phone} /></div>
          <div className="col-12"><label className="form-label small text-muted">{t("location")}</label>
            <div className="input-group">
              <input className="form-control" value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} />
              <button type="button" className="btn btn-outline-primary" onClick={live} disabled={busy}>{busy ? <span className="spinner-border spinner-border-sm" /> : <i className="bi bi-crosshair" />} {busy ? t("gettingLoc") : t("useLive")}</button>
            </div>
            {err && <div className="small text-danger mt-1">{err}</div>}
            {f.lat && <div className="small mt-1"><i className="bi bi-geo-alt-fill text-primary" /> {f.lat}, {f.lng} · <a href={mapsLink(f)} target="_blank" rel="noreferrer">{t("viewMap")}</a></div>}
          </div>
        </div>
        <button className="btn btn-primary align-self-start mt-4 px-4" disabled={saving}>{saving ? <span className="spinner-border spinner-border-sm" /> : t("saveProfile")}</button>
      </form></div>
    </div></div>
  );
}

export function Wallet({ user }) {
  const { t } = useLang();
  const { data, loading } = useWallet(!!user);
  if (!user) return <NeedLogin />;
  const cards = [["totRec", data?.received ?? 0, "text-primary"], ["totSent", data?.sent ?? 0, "text-phonepe"], ["bal", data?.balance ?? 0, ""]];
  return (
    <div className="container my-5"><div className="row g-4">
      <div className="col-lg-3"><Side /></div>
      <div className="col-lg-9">
        <h3 className="fw-bold">{t("wallet")}</h3><p className="text-muted">{t("walletS")}</p>
        <div className="row g-3 mb-4">{cards.map(([k, v, c]) => <div className="col-md-4" key={k}><div className="card p-3"><div className="small text-muted">{t(k)}</div><div className={"fs-4 fw-bold " + c}>{loading ? "…" : fmt(v)}</div></div></div>)}</div>
        <div className="card p-3 table-responsive"><table className="table mb-0"><thead><tr><th>{t("date")}</th><th>{t("type")}</th><th>{t("amt")}</th><th>{t("status")}</th></tr></thead>
          <tbody>{data?.items?.length
            ? data.items.map((x) => <tr key={x.id}><td>{fmtDate(x.date)}</td><td className={x.kind === "sent" ? "text-phonepe fw-bold" : "text-primary fw-bold"}>{t(x.kind === "sent" ? "sent" : "received")}</td><td className="fw-bold">{fmt(x.amount)}</td><td className="text-primary">● {t("completed")}</td></tr>)
            : <tr><td colSpan="4" className="text-center text-muted py-4">{loading ? t("loading") : t("noTx")}</td></tr>}</tbody></table></div>
      </div>
    </div></div>
  );
}
