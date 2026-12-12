export function readLocal(key, fallback = "") {
  try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; }
}
export function writeLocal(key, value) {
  try { if (value) localStorage.setItem(key, value); else localStorage.removeItem(key); return true; } catch { return false; }
}
export const draftKey = (uid, chatId) => `chat.draft.v1:${uid}:${chatId}`;
export const callNoteKey = (uid, chatId) => `chat.call-note.v1:${uid}:${chatId}`;
export const messageDate = m => m.createdAt?.toDate?.() || (typeof m.createdAt === "number" ? new Date(m.createdAt) : null);
export function senderName(m, users, uid) {
  if (m.senderId === uid) return "自分";
  return users.find(u => u.uid === m.senderId)?.name || m.senderName || "ユーザー";
}
export function messageText(m) {
  if (m.type === "text") return typeof m.content === "string" ? m.content : "";
  return `[${({ image: "写真", video: "動画", audio: "音声", file: "ファイル", sticker: "スタンプ", poll: "投票", location: "位置情報", call: "通話" })[m.type] || m.type || "メッセージ"}]${m.fileName ? ` ${m.fileName}` : ""}`;
}
export function messageLinks(messages) {
  return [...new Set(messages.filter(m => m.type === "text").flatMap(m =>
    (m.content?.match(/https?:\/\/[^\s<>"\u3000]+/g) || []).map(s => s.replace(/[)）\]。、,!.?]+$/, ""))
  ))].filter(s => { try { return ["https:", "http:"].includes(new URL(s).protocol); } catch { return false; } });
}
export function exportMessages(messages, users, title) {
  return `${title || "トーク"}\n読み込み済み ${messages.length} 件（添付ファイル本体は含みません）\n\n` + messages.map(m => {
    const date = m.createdAt?.toDate?.();
    return `${date ? date.toLocaleString("ja-JP") : "時刻未確定"}  ${users.find(u => u.uid === m.senderId)?.name || "ユーザー"}\n${messageText(m)}`;
  }).join("\n\n");
}
export function downloadText(text, name) {
  const url = URL.createObjectURL(new Blob(["\uFEFF", text], { type: "text/plain;charset=utf-8" }));
  const a = document.createElement("a"); a.href = url; a.download = name.replace(/[\\/:*?"<>|]/g, "_");
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function formatDuration(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60).toString().padStart(2, "0")}:${(s % 60).toString().padStart(2, "0")}`;
}
