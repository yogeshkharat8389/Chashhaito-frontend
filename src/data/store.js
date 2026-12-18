export const fmt = (n) => "₹ " + Number(n).toLocaleString("en-IN");
export const fmtDate = (d) => new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });

// crop to square + shrink so the upload stays small (~15 KB)
export const resizeImage = (file, size = 256) => new Promise((res, rej) => {
  const img = new Image(), url = URL.createObjectURL(file);
  img.onload = () => {
    const c = document.createElement("canvas"); c.width = c.height = size;
    const s = Math.min(img.width, img.height);
    c.getContext("2d").drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size);
    URL.revokeObjectURL(url); res(c.toDataURL("image/jpeg", 0.8));
  };
  img.onerror = () => rej(new Error("Could not read this image."));
  img.src = url;
});

export const getLocation = () => new Promise((res, rej) => {
  if (!navigator.geolocation) return rej(new Error("Location is not supported on this device."));
  navigator.geolocation.getCurrentPosition(
    (p) => res({ lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6) }),
    (e) => rej(new Error(e.code === 1 ? "Location permission denied. Allow location in your browser settings." : "Could not get your location. Try again.")),
    { enableHighAccuracy: true, timeout: 15000 });
});
export const mapsLink = (l) => `https://www.google.com/maps?q=${l.lat},${l.lng}`;
export const reverseGeocode = async (l) => {
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${l.lat}&lon=${l.lng}`);
    const a = (await r.json()).address || {};
    return [a.suburb || a.neighbourhood || a.road, a.city || a.town || a.village, a.state].filter(Boolean).join(", ");
  } catch { return ""; }
};

// server error -> message in the user's language
export const errMsg = (t, e) => ({
  DUPLICATE_PHONE: t("errDup"),
  INVALID_CREDENTIALS: t("errWrong"),
  INVALID_PHONE: t("errPhone"),
  INVALID_PASSWORD: t("errPass"),
  PHOTO_REQUIRED: t("errPhoto"),
  NETWORK: t("errNetwork"),
  RATE_LIMITED: t("errRate"),
  LIMIT_REACHED: t("errLimit"),
}[e?.code] || (e?.status >= 500 ? t("errGeneric") : e?.message) || t("errGeneric"));
