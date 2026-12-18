import { useState } from "react";
import PageHero from "../components/PageHero.jsx";
import CtaBanner from "../components/CtaBanner.jsx";
import { useLang } from "../i18n/LangContext.jsx";

const Cards = ({ items }) => {
  const { t } = useLang();
  return (
    <div className="container my-5"><div className="row g-4">
      {items.map(([i, k]) => (
        <div className="col-12 col-sm-6 col-lg-3" key={k}><div className="card h-100 p-4"><i className={"bi bi-" + i + " fs-1 text-primary"} /><h5 className="fw-bold mt-3">{t(k + "t")}</h5><p className="text-muted mb-0">{t(k + "d")}</p></div></div>
      ))}
    </div></div>
  );
};

export const HowItWorks = () => { const { t } = useLang(); return (<>
  <PageHero icon="diagram-3" tag={t("howTag")} title={t("howTitle")} sub={t("howSub")} />
  <Cards items={[["pencil-square", "h1"], ["search", "h2"], ["chat-dots", "h3"], ["arrow-left-right", "h4"]]} />
  <CtaBanner />
</>); };

export const Safety = () => { const { t } = useLang(); return (<>
  <PageHero icon="shield-check" tag={t("sTag")} title={t("sTitle")} sub={t("sSub")} />
  <Cards items={[["patch-check", "s1"], ["currency-rupee", "s2"], ["lock", "s3"], ["flag", "s4"]]} />
  <CtaBanner />
</>); };

export function FAQ() {
  const { t } = useLang();
  const [open, setOpen] = useState(0);
  return (<>
    <PageHero icon="question-circle" tag={t("fTag")} title={t("fTitle")} sub={t("fSub")} />
    <div className="container my-5" style={{ maxWidth: 800 }}>
      {[1, 2, 3, 4, 5, 6].map((n, i) => (
        <div className="card mb-3" key={n}>
          <button className="btn text-start fw-bold p-3 d-flex justify-content-between" onClick={() => setOpen(open === i ? -1 : i)}>{t("q" + n)}<i className={"bi bi-chevron-" + (open === i ? "up" : "down")} /></button>
          {open === i && <div className="px-3 pb-3 text-muted">{t("a" + n)}</div>}
        </div>
      ))}
    </div>
    <CtaBanner />
  </>);
}

const Legal = ({ titleKey }) => { const { t } = useLang(); return (<>
  <PageHero icon="file-text" tag={t("legal")} title={t(titleKey)} sub={t("legalSub")} />
  <div className="container my-5" style={{ maxWidth: 900 }}>
    {[["1. Acceptance of Terms", "By using CashHaiTo, you agree to these terms and our platform rules."], ["2. User Responsibilities", "Provide accurate information, communicate respectfully, and use the platform only for genuine transactions."], ["3. Data & Security", "We use reasonable security practices to protect account and transaction information."], ["4. Your Choices", "You can review and update your profile information through your account settings."]].map(([h, d]) => (
      <div className="card p-4 mb-3" key={h}><h5 className="fw-bold">{h}</h5><p className="text-muted mb-0">{d}</p></div>
    ))}
  </div>
</>); };
export const Terms = () => <Legal titleKey="terms" />;
export const Privacy = () => <Legal titleKey="privacy" />;
