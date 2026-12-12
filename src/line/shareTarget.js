// Capture before authentication/redirects. Session storage stays in this tab only.
const KEY = "chat.pending-share.v1";
export const MAX_SHARE_LENGTH = 10000;
export function shareText({ title, text, url } = {}) {
  const parts = [title, text, url].map(v => typeof v === "string" ? v.trim() : "");
  const embedded = parts[1].split(/\s+/);
  return parts.filter((v, i) => v && parts.indexOf(v) === i && !(i === 2 && embedded.includes(v))).join("\n");
}
export function parseShare(search) {
  const p = new URLSearchParams(search);
  const share = { title: p.get("share_title") || "", text: p.get("share_text") || "", url: p.get("share_url") || "" };
  return shareText(share) ? share : null;
}
export function readPendingShare(storage) {
  try {
    storage = storage || window.sessionStorage;
    const data = JSON.parse(storage.getItem(KEY));
    return data && Date.now() - data.savedAt < 86400000 && shareText(data.share) ? data.share : null;
  } catch { return null; }
}
export function savePendingShare(share, storage) {
  try { (storage || window.sessionStorage).setItem(KEY, JSON.stringify({ share, savedAt: Date.now() })); return true; } catch { return false; }
}
export function clearPendingShare() { try { window.sessionStorage.removeItem(KEY); } catch {} }
export function captureIncomingShare() {
  const share = parseShare(window.location.search);
  if (!share) return;
  // Only remove the URL copy after a successful save (storage may be disabled).
  if (savePendingShare(share)) {
    const url = new URL(window.location.href);
    ["share_title", "share_text", "share_url"].forEach(k => url.searchParams.delete(k));
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
  }
}
