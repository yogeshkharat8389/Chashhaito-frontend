import { useState } from "react";
import PageHero from "../components/PageHero.jsx";
import { useLang } from "../i18n/LangContext.jsx";
import { api } from "../data/api.js";
import { errMsg } from "../data/store.js";
export default function Contact() {
  const { t } = useLang();
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const submit = async (e) => {
    e.preventDefault();
    const form = e.target, d = new FormData(form);
    setBusy(true); setErr(""); setSent(false);
    try { await api.post("/contact", { name: d.get("name"), email: d.get("email"), message: d.get("message") }); setSent(true); form.reset(); }
    catch (x) { setErr(errMsg(t, x)); } finally { setBusy(false); }
  };
  return (<>
    <PageHero icon="envelope" tag={t("cTag")} title={t("cTitle")} sub={t("cSub")} />
    <div className="container my-5"><div className="row g-4">
      <div className="col-lg-5"><div className="card p-4 h-100"><h4 className="fw-bold mb-4">{t("cInfo")}</h4>
        <p><i className="bi bi-envelope text-primary" /> <b>{t("email")}</b><br /><a href="mailto:yogeshkharat82970@gmail.com">yogeshkharat82970@gmail.com</a></p>
        <p><i className="bi bi-telephone text-primary" /> <b>{t("phone")}</b><br /><a href="tel:+918999978343">+91 8999978343</a></p>
        <p className="mb-0"><i className="bi bi-geo-alt text-primary" /> <b>{t("location")}</b><br />Pune, Maharashtra, India</p></div></div>
      <div className="col-lg-7"><form className="card p-4" onSubmit={submit}>
        <h4 className="fw-bold mb-3">{t("sendUs")}</h4>
        {sent && <div className="alert alert-primary">{t("sentOk")}</div>}
        {err && <div className="alert alert-danger">{err}</div>}
        <label className="form-label">{t("nameL")}</label><input name="name" className="form-control mb-3" required placeholder={t("yourName")} />
        <label className="form-label">{t("email")}</label><input name="email" type="email" className="form-control mb-3" required placeholder="you@email.com" />
        <label className="form-label">{t("msgL")}</label><textarea name="message" className="form-control mb-3" rows="4" required maxLength={2000} placeholder={t("msgPh")} />
        <button className="btn btn-primary align-self-start" disabled={busy}>{busy ? <span className="spinner-border spinner-border-sm" /> : t("send")}</button>
      </form></div>
    </div></div>
  </>);
}
