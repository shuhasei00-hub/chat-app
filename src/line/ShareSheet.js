// 共有ターゲット: 他のアプリ/サイトの「共有」メニューからこのアプリを選んだときに開く
// （マニフェストの share_target。Androidでアプリをインストールしている場合に利用可）
import React, { useRef, useState } from "react";
import { X, Bookmark, Loader2, Users } from "lucide-react";
import { addDoc, increment, serverTimestamp, writeBatch, doc } from "firebase/firestore";
import { dataCol, dataDoc } from "./common";
import { pushNotify } from "./pushClient";

import { shareText, MAX_SHARE_LENGTH, savePendingShare } from "./shareTarget";
export { shareText } from "./shareTarget";

const ShareSheet = ({ share, user, chats, allUsers, db, appId, onClose, showNotification }) => {
  const [busy, setBusy] = useState("");
  const [content, setContent] = useState(() => shareText(share));
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [error, setError] = useState("");
  const sending = useRef(false);
  const valid = !!content.trim() && content.length <= MAX_SHARE_LENGTH;
  const close = () => { if (!sending.current) onClose(); };

  const label = (c) => {
    if (c.isGroup) return { name: c.name || "グループ", avatar: c.icon };
    const other = allUsers?.find((u) => u.uid === (c.participants || []).find((p) => p !== user.uid));
    return { name: other?.name || "トーク", avatar: other?.avatar };
  };

  const choices = (chats || []).filter(c => c.participants?.includes(user.uid) &&
    label(c).name.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()));
  const selected = choices.find(c => c.id === selectedId);
  const sendTo = async (chat) => {
    if (sending.current || !valid || !chat.participants?.includes(user.uid)) return;
    sending.current = true;
    setBusy(chat.id);
    setError("");
    try {
      const msgRef = doc(dataCol(db, appId, "chats", chat.id, "messages"));
      const batch = writeBatch(db);
      batch.set(msgRef, { senderId: user.uid, content: content.trim(), type: "text", createdAt: serverTimestamp(), readBy: [user.uid] });
      const upd = { lastMessage: { content: content.trim(), senderId: user.uid, type: "text", createdAt: serverTimestamp(), readBy: [user.uid] }, updatedAt: serverTimestamp() };
      (chat.participants || []).forEach((uid) => { if (uid !== user.uid) upd[`unreadCounts.${uid}`] = increment(1); });
      batch.update(dataDoc(db, appId, "chats", chat.id), upd);
      await batch.commit();
      pushNotify(user, { kind: "message", chatId: chat.id });
      showNotification?.("送信しました");
      onClose();
    } catch {
      setError("送信できませんでした。接続を確認して再試行してください。");
    } finally { sending.current = false; setBusy(""); }
  };

  const saveKeep = async () => {
    if (sending.current || !valid) return;
    sending.current = true;
    setBusy("keep");
    setError("");
    try {
      await addDoc(dataCol(db, appId, "keep"), {
        ownerUid: user.uid, type: /https?:\/\//.test(content) ? "link" : "text", content, pinned: false, createdAt: serverTimestamp(),
      });
      showNotification?.("Keepに保存しました");
      onClose();
    } catch {
      setError("Keepに保存できませんでした。接続を確認して再試行してください。");
    } finally { sending.current = false; setBusy(""); }
  };

  return (
    <div className="fixed inset-0 z-[1600] bg-black/50 flex items-end justify-center" onClick={close}>
      <div role="dialog" aria-modal="true" aria-label="共有先を選択" className="bg-white w-full max-w-[430px] rounded-t-3xl max-h-[90dvh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center px-4 pt-4 pb-2">
          <div className="font-bold flex-1">共有先を選択</div>
          <button disabled={!!busy} onClick={close} aria-label="共有をキャンセル" className="p-1"><X className="w-5 h-5 text-gray-400" /></button>
        </div>
        <div className="px-4 pb-2 space-y-2">
          <textarea aria-label="共有内容を編集" rows={4} disabled={!!busy} value={content} onChange={e => { setContent(e.target.value); savePendingShare({ text: e.target.value }); }} className="w-full p-3 bg-gray-100 rounded-xl text-sm" />
          <p className="text-xs text-gray-500">{content.length.toLocaleString()} / {MAX_SHARE_LENGTH.toLocaleString()}文字 · 送信先を選んで確認後に送信</p>
          {content.length > MAX_SHARE_LENGTH && <p role="alert" className="text-xs text-red-600">内容が長すぎます。文字数を減らしてください。</p>}
          {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
          <input aria-label="共有先を検索" placeholder="トーク名で検索" disabled={!!busy} value={search} onChange={e => { setSelectedId(null); setSearch(e.target.value); }} className="w-full p-2 border rounded-xl" />
        </div>
        <div className="flex-1 overflow-y-auto px-2 pb-6">
          <button disabled={!!busy || !valid} onClick={saveKeep} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-gray-50 text-left disabled:opacity-40">
            <span className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center"><Bookmark className="w-5 h-5" /></span>
            <span className="flex-1 text-sm font-bold">Keepに保存</span>
            {busy === "keep" && <Loader2 className="w-4 h-4 animate-spin" />}
          </button>
          {choices.map((c) => {
            const { name, avatar } = label(c);
            return (
              <button key={c.id} disabled={!!busy || !valid} aria-pressed={selected?.id === c.id} onClick={() => setSelectedId(c.id)} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left disabled:opacity-60 ${selected?.id === c.id ? "bg-green-50 ring-1 ring-inset ring-green-500" : "hover:bg-gray-50"}`}>
                {avatar ? <img src={avatar} alt="" className="w-10 h-10 rounded-xl object-cover border" /> : <span className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center"><Users className="w-5 h-5 text-gray-400" /></span>}
                <span className="flex-1 text-sm font-bold truncate">{name}</span>
                {busy === c.id && <Loader2 className="w-4 h-4 animate-spin" />}
              </button>
            );
          })}
          {!choices.length && <p className="p-3 text-xs text-gray-500">{search ? "一致するトークがありません。" : "トークがない場合は、Keepに保存できます。"}</p>}
        </div>
        {selected && <div className="sticky bottom-0 bg-white p-4 border-t"><button disabled={!!busy || !valid} className="w-full rounded-xl bg-green-500 text-white py-3 font-bold disabled:opacity-40 break-all" onClick={() => sendTo(selected)}>{busy ? "送信中…" : `${label(selected).name} に送信`}</button></div>}
      </div>
    </div>
  );
};

export default ShareSheet;
