import { api } from "../data/api.js";
import { createIdentity, restoreIdentity } from "./crypto.js";
import { getLocal, saveLocal } from "./keystore.js";

// Returns { priv, pub } when this device can read chats; otherwise { need: "unlock" | "setup" }.
export async function loadIdentity(userId) {
  const [local, server] = await Promise.all([getLocal(userId), api.get("/chat/keys/me")]);
  if (local && server.has && local.pub === server.publicKey) return { priv: local.priv, pub: local.pub };
  return { need: server.has ? "unlock" : "setup", server };
}

// password = the user's login password. Works for first-time setup and for a new device.
export async function unlockIdentity(userId, password) {
  const { need, server, priv, pub } = await loadIdentity(userId);
  if (!need) return { priv, pub };
  if (need === "unlock") {
    const id = await restoreIdentity(password, server); // throws WRONG_PASSWORD
    await saveLocal(userId, id).catch(() => {}); // private browsing: works for this session, asks again next time
    return id;
  }
  const id = await createIdentity(password);
  try { await api.put("/chat/keys", id.upload); }
  catch (e) {
    if (e.code === "KEYS_EXIST") return unlockIdentity(userId, password); // created on another device a moment ago
    throw e;
  }
  await saveLocal(userId, { priv: id.priv, pub: id.pub }).catch(() => {});
  return { priv: id.priv, pub: id.pub };
}
