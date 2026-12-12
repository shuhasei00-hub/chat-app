import React, { useEffect, useRef, useState } from "react";
import { limitToLast, onSnapshot, orderBy, query } from "firebase/firestore";
import { MessageCircle, Send, X } from "lucide-react";
import { dataCol } from "./common";
import { sendChatText } from "./sendChatText";
import { messageDate, messageText, senderName } from "./productivity";

const quickReplies = ["聞こえています", "音が聞こえません", "少し待ってください", "了解です！"];

function Body({ message }) {
  const text = messageText(message);
  if (message.type !== "text") return <span className="text-gray-500">{text}</span>;
  return text.split(/(https?:\/\/[^\s<>"]+)/gi).map((part, i) =>
    i % 2 ? <a key={i} href={part} target="_blank" rel="noopener noreferrer" className="text-green-700 underline">{part}</a> : part
  );
}

export default function CallChat({ room }) {
  const { db, appId, chat, user, profile, allUsers } = room;
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState(false);
  const [retry, setRetry] = useState(0);
  const list = useRef(null);
  const follow = useRef(true);
  const sending = useRef(false);
  const input = useRef(null);
  const latest = chat.lastMessage;
  const incoming = latest && latest.senderId !== user.uid && !profile.blockedUsers?.includes(latest.senderId);
  const fingerprint = incoming ? [latest.senderId, latest.createdAt?.seconds, latest.createdAt?.nanoseconds, latest.content].join("/") : "";
  const [seen, setSeen] = useState(fingerprint);

  useEffect(() => {
    if (!open) return;
    setLoadError(false);
    setMessages(null);
    follow.current = true;
    const ref = dataCol(db, appId, "chats", chat.id, "messages");
    return onSnapshot(query(ref, orderBy("createdAt", "asc"), limitToLast(30)), snap => {
      setMessages(snap.docs.map(d => ({ ...d.data(), id: d.id })));
    }, () => setLoadError(true));
  }, [open, db, appId, chat.id, retry]);
  useEffect(() => {
    if (open && messages && list.current && follow.current) {
      list.current.scrollTop = list.current.scrollHeight;
      setSeen(fingerprint);
    }
  }, [messages, open, fingerprint]);

  const visible = (messages || []).filter(m => !profile.blockedUsers?.includes(m.senderId));
  const otherId = chat.participants.find(id => id !== user.uid);
  const label = chat.isGroup ? chat.name || "グループ" : allUsers.find(u => u.uid === otherId)?.name || "通話相手";
  const send = async () => {
    if (sending.current || !draft.trim() || profile.isBanned || !chat.participants.includes(user.uid)) return;
    sending.current = true;
    setBusy(true);
    setError("");
    const text = draft;
    follow.current = true;
    try {
      await sendChatText({ db, appId, user, chat, text });
      setDraft(current => current === text ? "" : current);
    } catch {
      setError("送信できませんでした。接続を確認して再試行してください。");
    } finally {
      sending.current = false;
      setBusy(false);
    }
  };
  return <>
    <button className="call-chat-launch" aria-label="通話中のトーク" aria-expanded={open} onClick={() => setOpen(!open)}>
      <MessageCircle size={16} />トーク
      {((fingerprint && seen !== fingerprint) || error) && <span aria-label={error ? "送信エラー" : "新着あり"} className="w-2 h-2 rounded-full bg-orange-400" />}
    </button>
    {open && <section aria-label="通話中のトーク" className="call-chat-panel">
      <header className="flex items-center justify-between gap-2 px-4 pt-3">
        <strong className="truncate text-sm">{label} のトーク</strong>
        <button aria-label="通話中のトークを閉じる" className="p-1" onClick={() => setOpen(false)}><X size={20}/></button>
      </header>
      <p className="text-xs text-gray-500 px-4 pb-2">{chat.isGroup ? "通話に参加していないメンバーにも届きます。" : "送信内容は通常のトークにも残ります。"}<span className="whitespace-nowrap">直近30件を表示</span></p>
      <div ref={list} className="flex-1 min-h-0 overflow-y-auto px-4 py-2 space-y-3 bg-gray-50" onScroll={e => {
        const el = e.currentTarget;
        follow.current = el.scrollHeight - el.scrollTop - el.clientHeight < 48;
        if (follow.current) setSeen(fingerprint);
      }}>
        {loadError ? <button className="text-sm text-green-700 underline" onClick={() => setRetry(n => n+1)}>読み込めませんでした。再試行</button> :
          !visible.length && <p className="text-xs text-gray-500">{messages ? "メッセージはありません" : "読み込み中…"}</p>}
        {visible.map(m => <div key={m.id} className={m.senderId === user.uid ? "text-right" : "text-left"}>
          <p className="text-[11px] text-gray-500">{senderName(m, allUsers, user.uid)}　{messageDate(m)?.toLocaleTimeString("ja-JP", { hour:"2-digit", minute:"2-digit" })}</p>
          <div className={`inline-block max-w-[90%] text-left text-sm rounded-2xl py-2 px-3 whitespace-pre-wrap break-words ${m.senderId === user.uid ? "bg-green-100" : "bg-white"}`}><Body message={m} /></div>
        </div>)}
      </div>
      {error && <p className="text-xs text-red-600 px-3 pt-1" role="alert">{error}</p>}
      {profile.isBanned ? <p className="p-3 text-sm">このアカウントは送信できません。</p> : <>
        <div className="flex gap-2 overflow-x-auto px-3 pt-2 shrink-0">{quickReplies.map(text =>
          <button key={text} className="whitespace-nowrap text-xs text-green-700 bg-green-50 rounded-full px-3 py-2" disabled={draft.length + text.length + 1 > 2000}
            onClick={() => { setDraft(prev => prev ? prev + " " + text : text); input.current?.focus(); }}>{text}</button>)}</div>
        <div className="flex items-center p-3 gap-2">
          <textarea ref={input} aria-label="通話中のメッセージ" rows={1} className="min-w-0 flex-1 bg-gray-100 rounded-2xl text-sm p-2 resize-none" maxLength={2000}
            placeholder="メッセージを入力" value={draft} onChange={e => setDraft(e.target.value)} onKeyDown={e => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && e.keyCode !== 229) { e.preventDefault(); send(); }
            }}/>
          <button aria-label="トークに送信" disabled={busy || !draft.trim()} className="p-2 text-green-600 disabled:text-gray-300" onClick={send}><Send size={21}/></button>
        </div>
      </>}
    </section>}
  </>;
}
