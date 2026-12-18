import { Link } from "react-router-dom";
import { useLang } from "../i18n/LangContext.jsx";
import Logo from "./Logo.jsx";
export default function Footer() {
  const { t } = useLang();
  return (
    <footer className="border-top bg-body-tertiary mt-5 py-4">
      <div className="container d-flex flex-column flex-md-row justify-content-between align-items-center gap-3">
        <Logo className="footer-logo" />
        <div className="d-flex gap-3 small"><Link to="/terms">{t("terms")}</Link><Link to="/privacy">{t("privacy")}</Link><Link to="/contact">{t("contact")}</Link></div>
        <div className="small text-muted">© {new Date().getFullYear()} CashHaiTo. {t("rights")}</div>
      </div>
    </footer>
  );
}
