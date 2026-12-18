import { useState } from "react";
import { Link } from "react-router-dom";
import { useLang } from "../i18n/LangContext.jsx";
import Avatar from "./Avatar.jsx";
import { api } from "../data/api.js";
import { refreshData } from "../data/queries.js";
import { fmt, errMsg } from "../data/store.js";

export default function RequestCard({ r }) {
  const { t } = useLang();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const cash = r.type === "cash";
  const out = r.amount;
  const open = r.status === "open";

  const act = async (kind) => {
    if (!window.confirm(t(kind === "del" ? "confirmDel" : "confirmDone"))) return;
    setBusy(true); setErr("");
    try {
      await (kind === "del" ? api.del("/requests/" + r.id) : api.post(`/requests/${r.id}/complete`));
      await refreshData();
    } catch (e) { setErr(errMsg(t, e)); } finally { setBusy(false); }
  };

  return (
    <div className="card mb-3 shadow-sm"><div className="card-body">
      <div className="row align-items-center g-3">
        <div className="col-12 col-md-auto">
          <div className={"type-badge " + (cash ? "bg-cash-soft" : "bg-phonepe-soft")}>
            <i className={"bi fs-5 d-block " + (cash ? "bi-cash-stack" : "bi-phone")} />
            {cash ? t("hasCash") : t("hasPP")}
          </div>
        </div>
        <div className="col-12 col-md d-flex align-items-center gap-3">
          <Avatar name={r.name} photo={r.photo} />
          <div><div className="fw-bold">{r.name} <i className="bi bi-patch-check-fill text-primary" /></div><div className="small text-muted"><i className="bi bi-geo-alt" /> {r.area}</div></div>
        </div>
        <div className="col-6 col-md-2"><div className={"fw-bold fs-5 " + (cash ? "text-primary" : "text-phonepe")}>{fmt(r.amount)}</div><div className="small text-muted">{cash ? t("cash") : t("upi")}</div></div>
        <div className="col-6 col-md-2"><div className={"fw-bold fs-5 " + (cash ? "text-phonepe" : "text-primary")}>→ {fmt(out)}</div><div className="small text-muted">{cash ? t("upi") : t("cash")}</div></div>
        <div className="col-12 col-md-auto">
          {r.mine ? (
            <div className="d-flex gap-2 flex-md-column">
              {open
                ? <button className="btn btn-primary btn-sm flex-fill" disabled={busy} onClick={() => act("done")}><i className="bi bi-check2-circle" /> {t("markDone")}</button>
                : <span className="badge text-bg-primary align-self-center">● {t("completed")}</span>}
              <button className="btn btn-outline-danger btn-sm flex-fill" disabled={busy} onClick={() => act("del")}><i className="bi bi-trash" /> {t("delReq")}</button>
            </div>
          ) : (
            <Link to={"/request/" + r.id} className="btn btn-primary w-100">{t("contactBtn")}</Link>
          )}
        </div>
      </div>
      {err && <div className="small text-danger mt-2">{err}</div>}
    </div></div>
  );
}
