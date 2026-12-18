// Keeps this device's private key (as a non-extractable CryptoKey) in IndexedDB.
const open = () => new Promise((res, rej) => {
  const r = indexedDB.open("cht_chat", 1);
  r.onupgradeneeded = () => r.result.createObjectStore("keys");
  r.onsuccess = () => res(r.result);
  r.onerror = () => rej(r.error);
});
const tx = async (mode, fn) => {
  const db = await open();
  return new Promise((res, rej) => {
    const t = db.transaction("keys", mode), out = fn(t.objectStore("keys"));
    t.oncomplete = () => { db.close(); res(out?.result); };
    t.onerror = t.onabort = () => { db.close(); rej(t.error); };
  });
};
export const getLocal = (userId) => tx("readonly", (s) => s.get("u" + userId)).catch(() => null);
export const saveLocal = (userId, v) => tx("readwrite", (s) => s.put(v, "u" + userId));
export const clearLocal = (userId) => tx("readwrite", (s) => s.delete("u" + userId)).catch(() => {});
