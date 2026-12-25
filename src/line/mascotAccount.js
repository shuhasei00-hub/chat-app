// マスコットに渡す「自分のアカウントの情報」。画面で本人が読める範囲だけを端末でまとめる
import { collection, doc, getDoc, getDocs, limit, orderBy, query, where } from "firebase/firestore";

const short = (s, n = 80) => String(s ?? "").slice(0, n);
const time = t => (t?.toDate ? t.toDate() : t ? new Date(t) : null)?.toLocaleString("ja-JP") || "";
const millis = t => t?.toMillis?.() || Number(t) || 0;
let cache = { uid: "", at: 0, text: "" };

export async function accountSummary(user, db, appId) {
  if (cache.uid === user.uid && Date.now() - cache.at < 120_000) return cache.text;
  const base = ["artifacts", appId, "public", "data"];
  const me = (await getDoc(doc(db, ...base, "users", user.uid))).data() || {};
  const hidden = new Set([...(me.hiddenChats || []), ...(me.blockedUsers || []), ...(me.hiddenFriends || [])]);
  const names = new Map([[user.uid, "自分"]]);
  const nameOf = async uid => {
    if (!names.has(uid)) names.set(uid, (await getDoc(doc(db, ...base, "users", uid)).catch(() => null))?.data()?.name || "不明");
    return names.get(uid);
  };
  const lines = [`名前: ${me.name} / ID: ${me.id || "なし"} / 誕生日: ${me.birthday || "未設定"} / コイン残高: ${me.wallet ?? "不明"}`];
  // 取れないものがあっても、ほかの情報は渡す
  const part = async (title, fn) => { try { await fn(); } catch { lines.push(`${title}: 読み込めなかった`); } };

  await part("友だち", async () => {
    const friends = (me.friends || []).filter(f => !hidden.has(f));
    lines.push(`友だち(${friends.length}人): ${(await Promise.all(friends.slice(0, 50).map(nameOf))).join("、")}`);
  });
  await part("リマインダー", async () => {
    const res = await fetch("/api/reminders", { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${await user.getIdToken()}` }, body: JSON.stringify({ action: "list" }) });
    if (!res.ok) throw new Error();
    const { reminders } = await res.json();
    lines.push(`リマインダー: ${reminders.slice(0, 20).map(r => `${time(r.dueAt)} ${short(r.text, 40)}`).join(" / ") || "なし"}`);
  });
  await part("自分の投稿", async () => {
    const posts = (await getDocs(query(collection(db, ...base, "posts"), where("userId", "==", user.uid)))).docs.map(d => d.data())
      .sort((a, b) => millis(b.createdAt) - millis(a.createdAt)).slice(0, 5);
    lines.push(`自分の投稿: ${posts.map(p => `${time(p.createdAt)} ${short(p.content)}`).join(" / ") || "なし"}`);
  });
  await part("トーク", async () => {
    const chats = (await getDocs(query(collection(db, ...base, "chats"), where("participants", "array-contains", user.uid)))).docs
      .filter(d => !hidden.has(d.id)).map(d => ({ id: d.id, ...d.data() }))
      .sort((a, b) => millis(b.updatedAt) - millis(a.updatedAt));
    lines.push(`トーク数: ${chats.length}`);
    for (const chat of chats.slice(0, 8)) {
      const others = (chat.participants || []).filter(p => p !== user.uid);
      if (!chat.isGroup && others.some(p => hidden.has(p))) continue;
      const title = chat.isGroup ? chat.name : await nameOf(others[0] || user.uid);
      const snap = await getDocs(query(collection(db, ...base, "chats", chat.id, "messages"), orderBy("createdAt", "desc"), limit(8)));
      const talk = [];
      for (const m of snap.docs.map(d => d.data()).reverse()) {
        if (hidden.has(m.senderId)) continue;
        talk.push(`${time(m.createdAt)} ${await nameOf(m.senderId)}: ${m.type === "text" ? short(m.content) : `(${m.type})`}`);
      }
      lines.push(`[${title}]\n${talk.join("\n")}`);
    }
  });
  cache = { uid: user.uid, at: Date.now(), text: lines.join("\n").slice(0, 8000) };
  return cache.text;
}
