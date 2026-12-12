import React, { useEffect, useRef, useState } from "react";
import { ArrowDown, Copy, Forward, Star } from "lucide-react";
import { callNoteKey, downloadText, readLocal, writeLocal } from "./productivity";

export function useFavorites(uid, chatId, notify) {
  const key = `chat.stars.v1:${uid}:${chatId}`;
  const [ids, setIds] = useState(() => {
    try {
      const saved = JSON.parse(readLocal(key, "[]"));
      if (Array.isArray(saved)) return saved.filter(id => typeof id === "string");
    } catch {}
    return [];
  });
  const toggle = id => {
    const removing = ids.includes(id);
    const next = removing ? ids.filter(v => v !== id) : [id, ...ids];
    if (!writeLocal(key, next.length ? JSON.stringify(next) : "")) {
      notify("お気に入りを保存できませんでした");
      return;
    }
    setIds(next);
    notify(removing ? "お気に入りから外しました" : "お気に入りに追加しました");
  };
  return { ids, toggle };
}

export function MessageActions({ message, starred, toggle, close, notify }) {
  const text = message.type === "text" && typeof message.content === "string" ? message.content : "";
  return <>
    <button className="chat-text-action" onClick={e => { e.stopPropagation(); toggle(message.id); close(); }}>
      <Star size={16} fill={starred ? "#fbbf24" : "none"} />{starred ? "お気に入りを解除" : "お気に入りに追加"}
    </button>
    {text && <>
      <button className="chat-text-action" onClick={async e => {
        e.stopPropagation(); close();
        try { await navigator.clipboard.writeText(text); notify("コピーしました"); }
        catch { notify("コピーできませんでした。ブラウザーの権限を確認してください"); }
      }}><Copy size={16} />コピー</button>
      <button className="chat-text-action" onClick={e => {
        e.stopPropagation(); close();
        window.dispatchEvent(new CustomEvent("chat-share", { detail: { text } }));
      }}><Forward size={16} />転送・Keepに保存</button>
    </>}
  </>;
}

export function SavedCallNote({ uid, chatId, onCopy }) {
  const key = callNoteKey(uid, chatId);
  const [note, setNote] = useState(() => readLocal(key));
  const [error, setError] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const update = text => {
    setNote(text);
    setError(!writeLocal(key, text));
  };
  return <section className="border-t pt-4 space-y-2">
    <h3 className="text-sm font-bold">自分用の通話メモ</h3>
    <p className="text-xs text-gray-500">この端末に自動保存し、次の通話でも開けます。相手には送信しません。</p>
    <textarea aria-label="自分用の通話メモ" rows={4} maxLength={20000} value={note} onChange={e => update(e.target.value)} className="border p-3 rounded-xl w-full text-sm" placeholder="次の通話で話したいこと…" />
    {error && <p role="alert" className="text-red-600 text-xs">端末へ保存できません。メモをコピーしてください。</p>}
    {confirm ? <div className="flex justify-between text-sm"><span>メモを消去しますか？</span>
      <button onClick={() => setConfirm(false)}>戻る</button>
      <button className="text-red-600" onClick={() => { update(""); setConfirm(false); }}>消去する</button>
    </div> : <div className="flex justify-between gap-2 text-sm text-green-700">
      <button disabled={!note.trim()} onClick={() => onCopy(note)}>メモをコピー</button>
      <button disabled={!note.trim()} onClick={() => downloadText(note, "通話メモ.txt")}>ファイル保存</button>
      <button className="text-gray-500" disabled={!note} onClick={() => setConfirm(true)}>消去</button>
    </div>}
  </section>;
}

// Keep the reader's position when new messages arrive above the fold.
export function useReadingPosition(messages, uid, blockedUsers) {
  const tail = useRef(null);
  const previous = useRef(null);
  const follow = useRef(true);
  const [away, setAway] = useState(false);
  const [count, setCount] = useState(0);
  const bottom = () => {
    follow.current = true;
    setAway(false);
    setCount(0);
    tail.current?.scrollIntoView({ block: "end" });
  };
  const onScroll = e => {
    const el = e.currentTarget;
    const nearEnd = el.scrollHeight - el.scrollTop - el.clientHeight < 64;
    follow.current = nearEnd;
    setAway(!nearEnd);
    if (nearEnd) setCount(0);
  };
  useEffect(() => {
    const visible = messages.filter(m => !blockedUsers?.includes(m.senderId));
    const last = visible[visible.length - 1];
    if (!last) { previous.current = null; return; }
    const prior = previous.current;
    previous.current = last;
    if (prior?.id === last.id) return;
    const oldIndex = prior ? visible.findIndex(m => m.id === prior.id) : -1;
    if (prior && oldIndex < 0 && prior.createdAt?.toMillis?.() > last.createdAt?.toMillis?.()) return;
    if (!prior || follow.current || last.senderId === uid) bottom();
    else setCount(n => n + (oldIndex < 0 ? 1 : visible.length - oldIndex - 1));
  }, [messages, uid, blockedUsers]);
  const jump = away && <button aria-label="最新のメッセージへ" onClick={bottom}
    className="absolute bottom-20 right-4 z-[9] shadow-lg bg-white flex gap-1 items-center text-green-700 text-xs font-bold rounded-full px-3 py-2">
    <ArrowDown size={16} />{count ? `新着 ${count}件` : "最新へ"}
  </button>;
  return { tail, onScroll, jump };
}
