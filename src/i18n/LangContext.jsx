import { createContext, useContext, useState, useEffect } from "react";
import T from "./translations.js";
const Ctx = createContext();
export function LangProvider({ children }) {
  const [lang, setLang] = useState(localStorage.getItem("cht_lang") || "en");
  useEffect(() => { localStorage.setItem("cht_lang", lang); document.documentElement.lang = lang; }, [lang]);
  const i = { en: 0, hi: 1, mr: 2 }[lang] ?? 0;
  const t = (k) => (T[k] ? T[k][i] || T[k][0] : k);
  return <Ctx.Provider value={{ lang, setLang, t }}>{children}</Ctx.Provider>;
}
export const useLang = () => useContext(Ctx);
