import { useState } from "react";
import { Link } from "react-router-dom";
import { hardNavigate } from "../components/NavigationGuard.jsx";
import Logo from "../components/Logo.jsx";
import { useLang } from "../i18n/LangContext.jsx";
import RequestCard from "../components/RequestCard.jsx";
import ListSkeleton from "../components/Skeleton.jsx";
import { useRequests } from "../data/queries.js";

function QuickExchange() {
  const { t } = useLang();
  const [type, setType] = useState("cash");
  const [amount, setAmount] = useState("");
  const [area, setArea] = useState("");
  const go = (e) => { e.preventDefault(); hardNavigate(`/browse?type=${type}&amount=${amount}&q=${encodeURIComponent(area)}`); };
  return (
    <form onSubmit={go} className="card shadow p-3 p-md-4">
      <h5 className="fw-bold mb-3">{t("quickTitle")}</h5>
      <div className="row g-2 mb-3">
        <div className="col-6"><button type="button" className={"toggle-btn cash " + (type === "cash" ? "on" : "")} onClick={() => setType("cash")}><i className="bi bi-cash-stack" /> {t("haveCash")}<br /><small>{t("needPP")}</small></button></div>
        <div className="col-6"><button type="button" className={"toggle-btn phonepe " + (type === "phonepe" ? "on" : "")} onClick={() => setType("phonepe")}><i className="bi bi-phone" /> {t("havePP")}<br /><small>{t("needCash")}</small></button></div>
      </div>
      <div className="row g-2">
        <div className="col-12 col-md-4"><input className="form-control form-control-lg" type="number" min="1" required placeholder={t("amountPh")} value={amount} onChange={(e) => setAmount(e.target.value)} /></div>
        <div className="col-12 col-md-5"><input className="form-control form-control-lg" placeholder={t("areaPh")} value={area} onChange={(e) => setArea(e.target.value)} /></div>
        <div className="col-12 col-md-3"><button className="btn btn-primary btn-lg w-100">{t("findMatch")}</button></div>
      </div>
    </form>
  );
}

export default function Home() {
  const { t } = useLang();
  const { data, loading } = useRequests({ limit: 5 });
  const list = data?.items ?? [];
  return (
    <>
      <section className="hero py-5">
        <div className="container">
          <div className="row align-items-center g-4">
            <div className="col-lg-7">
              <span className="badge bg-primary-subtle text-primary-emphasis mb-3">{t("badge")}</span>
              <h1 className="fw-bold display-5">{t("h1a")} <span className="text-phonepe">{t("pp")}</span><br />{t("h1b")} <span className="text-primary">{t("cashq")}</span></h1>
              <p className="lead text-muted">{t("lead")}</p>
              <div className="d-flex gap-2 flex-wrap"><Link to="/browse" className="btn btn-primary btn-lg">{t("browseReq")}</Link><Link to="/post" className="btn btn-outline-primary btn-lg">{t("postReq")}</Link></div>
            </div>
            <div className="col-lg-5 d-none d-lg-block">
              <div className="text-center"><Logo variant="full" className="hero-logo" /></div>
            </div>
          </div>
          <div className="mt-4"><QuickExchange /></div>
        </div>
      </section>
      <section className="container mt-5">
        <div className="d-flex justify-content-between align-items-center mb-3"><h3 className="fw-bold mb-0">{t("live")}</h3><span className="badge rounded-pill text-bg-primary">{data?.total ?? 0} {t("active")}</span></div>
        {loading ? <ListSkeleton /> : list.length ? list.map((r) => <RequestCard key={r.id} r={r} />) : <div className="text-center text-muted py-4">{t("none")}</div>}
        <div className="text-center"><Link to="/browse" className="btn btn-outline-primary">{t("viewAll")}</Link></div>
      </section>
      <section className="container mt-5"><div className="row g-3 text-center">
        {[["shield-check", t("safeT"), t("safeS")], ["lightning-charge", t("instT"), t("instS")], ["people", t("nearT"), t("nearS")]].map(([i, t, s]) => (
          <div className="col-md-4" key={t}><div className="card h-100 p-3"><i className={"bi bi-" + i + " fs-2 text-primary"} /><div className="fw-bold">{t}</div><div className="small text-muted">{s}</div></div></div>
        ))}
      </div></section>
    </>
  );
}
