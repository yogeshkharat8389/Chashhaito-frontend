import { Link } from "react-router-dom";
import { useLang } from "../i18n/LangContext.jsx";
export default function CtaBanner() {
  const { t } = useLang();
  return (
    <div className="container my-5">
      <div className="cta p-4 p-md-5 d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
        <div><h3 className="fw-bold">{t("readyT")}</h3><p className="mb-0 opacity-75">{t("readyS")}</p></div>
        <div className="d-flex gap-2"><Link to="/login" className="btn btn-outline-light">{t("login")}</Link><Link to="/register" className="btn btn-light fw-semibold">{t("registerNow")}</Link></div>
      </div>
    </div>
  );
}
