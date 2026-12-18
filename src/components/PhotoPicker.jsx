import { useState } from "react";
import Avatar from "./Avatar.jsx";
import { useLang } from "../i18n/LangContext.jsx";
import { resizeImage } from "../data/store.js";
export default function PhotoPicker({ name, photo, onChange }) {
  const [err, setErr] = useState("");
  const { t } = useLang();
  const pick = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    if (!f.type.startsWith("image/")) return setErr("Please choose an image file.");
    try { setErr(""); onChange(await resizeImage(f)); } catch (x) { setErr(x.message); }
  };
  return (
    <div className="text-center mb-3">
      <label className="photo-pick">
        <Avatar name={name || "?"} photo={photo} size="lg" />
        <span className="badge-cam"><i className="bi bi-camera-fill" /></span>
        <input type="file" accept="image/*" hidden onChange={pick} />
      </label>
      <div className="small text-muted mt-2">{photo ? t("tapChange") : t("photoReq")}</div>
      {err && <div className="small text-danger">{err}</div>}
    </div>
  );
}
