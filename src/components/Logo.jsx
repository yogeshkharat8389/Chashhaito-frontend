import { useEffect, useState } from "react";
import horizontal from "../assets/logo-horizontal.png";
import horizontalDark from "../assets/logo-horizontal-dark.png";
import full from "../assets/logo-full.png";
import fullDark from "../assets/logo-full-dark.png";

// CashHaiTo logo. The dark-navy lettering would vanish on a dark page, so a light-lettered
// twin is shown automatically in dark mode (or forced with `on="dark"`, e.g. the admin sidebar).
const SRC = { horizontal: [horizontal, horizontalDark, 439, 96], full: [full, fullDark, 640, 556] };

function useTheme() {
  const read = () => document.documentElement.getAttribute("data-bs-theme") || "light";
  const [theme, setTheme] = useState(read);
  useEffect(() => {
    const o = new MutationObserver(() => setTheme(read()));
    o.observe(document.documentElement, { attributes: true, attributeFilter: ["data-bs-theme"] });
    return () => o.disconnect();
  }, []);
  return theme;
}

export default function Logo({ variant = "horizontal", on, className = "", height, ...rest }) {
  const theme = useTheme();
  const [light, dark, w, h] = SRC[variant];
  const src = (on || theme) === "dark" ? dark : light;
  const style = height ? { height, width: "auto" } : undefined;
  return <img src={src} width={w} height={h} alt="CashHaiTo" className={className} style={style} decoding="async" {...rest} />;
}
