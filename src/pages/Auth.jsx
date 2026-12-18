import { useState } from "react";
import { Link } from "react-router-dom";
import { hardNavigate } from "../components/NavigationGuard.jsx";
import { useLang } from "../i18n/LangContext.jsx";
import PhotoPicker from "../components/PhotoPicker.jsx";
import { api } from "../data/api.js";
import { onAuthChange } from "../data/queries.js";
import { errMsg } from "../data/store.js";
import { unlockIdentity } from "../chat/keys.js";

function AuthForm({ register, setUser }) {
  const { t } = useLang();
  const [f, setF] = useState({ name: "", phone: "", password: "", photo: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const on = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (!/^[6-9]\d{9}$/.test(f.phone)) return setErr(t("errPhone"));
    if (f.password.length < 6) return setErr(t("errPass"));
    if (register && !f.photo) return setErr(t("errPhoto"));
    setBusy(true); setErr("");
    try {
      const res = await api.post(register ? "/auth/register" : "/auth/login",
        register ? { name: f.name.trim(), phone: f.phone, password: f.password, photo: f.photo } : { phone: f.phone, password: f.password });
      if (res.admin) { hardNavigate("/admin"); return; }
      const { user } = res;
      // create / unlock the chat keys while we still have the password (fast, ~0.5s). Never blocks login if it fails.
      await Promise.race([unlockIdentity(user.id, f.password).catch(() => {}), new Promise((r) => setTimeout(r, 4000))]);
      onAuthChange(); setUser(user); // same tick, so the router goes straight to /browse
      hardNavigate(user.photo ? "/browse" : "/profile");
    } catch (x) { setErr(errMsg(t, x)); setBusy(false); }
  };
  return (
    <div className="container my-5"><div className="row g-4 justify-content-center">
      <div className="col-lg-5 d-none d-lg-block"><div className="card h-100 p-5 text-center justify-content-center" style={{ background: "var(--soft)" }}>
        <i className={"bi fs-1 text-primary bi-" + (register ? "person-plus" : "person-check")} />
        <h2 className="fw-bold mt-3">{register ? t("join") : t("welcome")}</h2>
        <p className="text-muted">{register ? t("joinS") : t("welcomeS")}</p></div></div>
      <div className="col-lg-5"><form className="card p-4" onSubmit={submit}>
        <h3 className="fw-bold mb-4">{register ? t("register") : t("login")}</h3>
        {err && <div className="alert alert-danger py-2">{err}</div>}
        {register && <><PhotoPicker name={f.name} photo={f.photo} onChange={(p) => setF({ ...f, photo: p })} />
          <label className="form-label">{t("fullName")}</label><input className="form-control mb-3" required placeholder={t("enterName")} value={f.name} onChange={on("name")} /></>}
        <label className="form-label">{t("mobile")}</label><input className="form-control mb-3" required inputMode="numeric" maxLength={10} placeholder={t("enterMobile")} value={f.phone} onChange={on("phone")} autoComplete="username" />
        <label className="form-label">{t("password")}</label><input type="password" className="form-control mb-3" required placeholder={t("enterPass")} value={f.password} onChange={on("password")} autoComplete={register ? "new-password" : "current-password"} />
        <button className="btn btn-primary btn-lg" disabled={busy}>{busy ? <><span className="spinner-border spinner-border-sm" /> {t("wait")}</> : register ? t("register") : t("login")}</button>
        <p className="small text-center mt-3 mb-0">{register ? <>{t("haveAcc")} <Link to="/login">{t("login")}</Link></> : <>{t("newHere")} <Link to="/register">{t("create")}</Link></>}</p>
      </form></div>
    </div></div>
  );
}
export const Login = (p) => <AuthForm {...p} />;
export const Register = (p) => <AuthForm register {...p} />;
