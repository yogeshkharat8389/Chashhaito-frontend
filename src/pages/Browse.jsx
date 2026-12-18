import { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import PageHero from "../components/PageHero.jsx";
import RequestCard from "../components/RequestCard.jsx";
import ListSkeleton from "../components/Skeleton.jsx";
import { useLang } from "../i18n/LangContext.jsx";
import { useRequests, BROWSE_LIMIT } from "../data/queries.js";

export default function Browse({ user }) {
  const { t } = useLang();
  const [sp] = useSearchParams();
  const mine = sp.get("mine") === "1";
  const [type, setType] = useState(sp.get("type") || "all");
  const [q, setQ] = useState(sp.get("q") || "");
  const [dq, setDq] = useState(q); // debounced search text
  useEffect(() => { setType(sp.get("type") || "all"); setQ(sp.get("q") || ""); }, [sp]);
  useEffect(() => { const id = setTimeout(() => setDq(q), 250); return () => clearTimeout(id); }, [q]);

  const { data, loading, error, refetch } = useRequests(
    { type: type === "all" ? "" : type, q: dq.trim(), mine: mine ? 1 : "", limit: BROWSE_LIMIT },
    { enabled: !mine || !!user }
  );
  const list = data?.items ?? [];
  const tabs = [["all", t("allReq")], ["cash", t("tabCash")], ["phonepe", t("tabPP")]];

  if (mine && !user) return <div className="container my-5 text-center"><h4>{t("loginFirst")}</h4><Link to="/login" className="btn btn-primary mt-2">{t("login")}</Link></div>;

  return (<>
    <PageHero icon="search" tag={t("bTag")} title={mine ? t("myRequests") : t("bTitle")} sub={t("bSub")} />
    <div className="container my-4" key={sp.toString()}>
      <div className="card p-3 mb-4">
        <div className="d-flex flex-wrap gap-2 mb-3">{tabs.map(([k, l]) => <button key={k} className={"btn " + (type === k ? "btn-primary" : "btn-outline-primary")} onClick={() => setType(k)}>{l}</button>)}</div>
        <input className="form-control" placeholder={t("searchPh")} value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {loading ? <ListSkeleton />
        : error && !data ? <div className="text-center py-5"><div className="text-danger mb-2">{t("errGeneric")}</div><button className="btn btn-outline-primary" onClick={refetch}>{t("tryAgain")}</button></div>
        : list.length ? list.map((r) => <RequestCard key={r.id} r={r} />)
        : <div className="text-center text-muted py-5">{t("none")}</div>}
    </div>
  </>);
}
