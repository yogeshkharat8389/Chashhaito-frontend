// End-to-end encryption for chat. Everything here runs in the browser (WebCrypto).
//  * every user has an ECDH P-256 key pair; the PRIVATE key never leaves the browser in readable form
//  * two users derive the same AES-256-GCM key from (my private key + their public key)
//  * the server stores and relays ciphertext only
//  * a backup of the private key, encrypted with the user's password, is kept on the server so chats
//    open on a new phone/browser after login
const subtle = globalThis.crypto.subtle;
const enc = new TextEncoder(), dec = new TextDecoder();
export const KDF_ITER = 250000;

export const b64 = (buf) => {
  const u = new Uint8Array(buf); let s = "";
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
  return btoa(s);
};
export const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const rand = (n) => globalThis.crypto.getRandomValues(new Uint8Array(n));

async function passwordKey(password, salt, iter) {
  const base = await subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveKey"]);
  return subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations: iter }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

// new key pair + password-protected backup. Returns what to keep locally and what to upload.
export async function createIdentity(password) {
  const pair = await subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const jwk = await subtle.exportKey("jwk", pair.privateKey);
  const pub = b64(await subtle.exportKey("raw", pair.publicKey));
  const salt = rand(16), iv = rand(12);
  const wk = await passwordKey(password, salt, KDF_ITER);
  const wrapped = await subtle.encrypt({ name: "AES-GCM", iv }, wk, enc.encode(JSON.stringify(jwk)));
  const priv = await subtle.importKey("jwk", jwk, { name: "ECDH", namedCurve: "P-256" }, false, ["deriveBits"]); // non-extractable copy for daily use
  return { priv, pub, upload: { publicKey: pub, wrapped: b64(wrapped), salt: b64(salt), iv: b64(iv), iter: KDF_ITER } };
}

// restore from the server backup. Throws if the password is wrong.
export async function restoreIdentity(password, k) {
  const wk = await passwordKey(password, unb64(k.salt), k.iter);
  let jwk;
  try { jwk = JSON.parse(dec.decode(await subtle.decrypt({ name: "AES-GCM", iv: unb64(k.iv) }, wk, unb64(k.wrapped)))); }
  catch { throw new Error("WRONG_PASSWORD"); }
  const priv = await subtle.importKey("jwk", jwk, { name: "ECDH", namedCurve: "P-256" }, false, ["deriveBits"]);
  return { priv, pub: k.publicKey };
}

// one AES key per conversation, bound to the conversation id
export async function conversationKey(myPriv, peerPubB64, convId) {
  const peer = await subtle.importKey("raw", unb64(peerPubB64), { name: "ECDH", namedCurve: "P-256" }, false, []);
  const bits = await subtle.deriveBits({ name: "ECDH", public: peer }, myPriv, 256);
  const hk = await subtle.importKey("raw", bits, "HKDF", false, ["deriveKey"]);
  return subtle.deriveKey(
    { name: "HKDF", hash: "SHA-256", salt: enc.encode("cashhaito-chat-v1"), info: enc.encode("conv:" + convId) },
    hk, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

const aad = (convId, senderId) => enc.encode(`${convId}:${senderId}`); // a message cannot be replayed into another chat or as another sender

export async function encryptText(key, text, convId, senderId) {
  const iv = rand(12);
  const ct = await subtle.encrypt({ name: "AES-GCM", iv, additionalData: aad(convId, senderId) }, key, enc.encode(text));
  return { ct: b64(ct), iv: b64(iv) };
}
export async function decryptText(key, ct, iv, convId, senderId) {
  try { return dec.decode(await subtle.decrypt({ name: "AES-GCM", iv: unb64(iv), additionalData: aad(convId, senderId) }, key, unb64(ct))); }
  catch { return null; }
}

// short code both people can compare in person to be sure nobody is in the middle
export async function safetyCode(pubA, pubB) {
  const [a, b] = [pubA, pubB].sort();
  const h = new Uint8Array(await subtle.digest("SHA-256", enc.encode(a + "|" + b)));
  return Array.from(h.subarray(0, 6), (x) => String(x % 100).padStart(2, "0")).join(" ");
}
