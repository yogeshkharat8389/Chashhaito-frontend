import { Link } from "react-router-dom";
import { useLang } from "../i18n/LangContext.jsx";
export default function NotFound() {
  const { t } = useLang();
  return (
    <div className="container text-center py-5 my-5">
      <h1 className="display-1 fw-bold text-primary">404</h1>
      <h2 className="fw-bold">{t("nfTitle")}</h2>
      <p className="text-muted">{t("nfText")}</p>
      <Link to="/" className="btn btn-primary btn-lg">{t("goHome")}</Link>
    </div>
  );
}
