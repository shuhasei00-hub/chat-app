import React, { useEffect, useRef, useState } from "react";
import { getDoc, getDocs, limit, orderBy, query, setDoc } from "firebase/firestore";
import { X } from "lucide-react";
import { dataCol, dataDoc } from "./common";
import { readMedia } from "./messageMedia";

// 通話中の「一緒に見る」。VOOM やこのトークの画像・動画を全員の画面に出し、再生位置も合わせる。
// 共有するのは「どれを見ているか」と再生状態だけで、ファイルは各端末が読み込む。

async function loadPost(db, appId, id, signal) {
  const snap = await getDoc(dataDoc(db, appId, "posts", id));
  if (!snap.exists()) throw new Error("not found");
  const post = snap.data();
  if (!post.hasChunks) return post.media;
  const base = dataCol(db, appId, "posts", id, "chunks");
  let parts;
  if (post.chunkCount) {
    parts = [];
    for (let i = 0; i < post.chunkCount; i += 6) {
      signal.throwIfAborted();
      const batch = Array.from({ length: Math.min(6, post.chunkCount - i) }, (_, n) => getDoc(dataDoc(db, appId, "posts", id, "chunks", String(i + n))));
      (await Promise.all(batch)).forEach(d => {
        if (!d.exists()) throw new Error("missing chunk");
        parts.push(d.data().data);
      });
    }
  } else {
    parts = (await getDocs(query(base, orderBy("index", "asc")))).docs.map(d => d.data().data || "");
  }
  const merged = parts.join("");
  const type = post.mimeType || (post.mediaType === "video" ? "video/webm" : "image/jpeg");
  const url = merged.startsWith("data:") ? merged : `data:${type};base64,${merged}`;
  return URL.createObjectURL(await (await fetch(url)).blob());
}

async function loadMessage(db, appId, chatId, id, signal) {
  const snap = await getDoc(dataDoc(db, appId, "chats", chatId, "messages", id));
  if (!snap.exists()) throw new Error("not found");
  const m = { ...snap.data(), id };
  const legacy = typeof m.content === "string" && m.content.startsWith("blob:");
  if (!m.hasChunks && !m.chunkCount && !legacy) return m.content;
  return URL.createObjectURL(await readMedia({ db, appId, chatId, ...m }, signal));
}

export default function CallWatch({ db, appId, chatId, sessionId, uid, blocked, watch, onClose }) {
  const [picking, setPicking] = useState(!watch?.itemId);
  const [tab, setTab] = useState("voom");
  const [items, setItems] = useState(null);
  const [src, setSrc] = useState(null);
  const [error, setError] = useState("");
  const [needsTap, setNeedsTap] = useState(false);
  const video = useRef(null);
  const ignoreUntil = useRef(0);
  const key = watch?.itemId ? `${watch.source}:${watch.itemId}` : "";

  const publish = data => setDoc(dataDoc(db, appId, "chats", chatId, "call_fx", `watch_${sessionId}`),
    { kind: "watch", sessionId, by: uid, at: Date.now(), ...data }).catch(() => setError("共有できませんでした。"));

  // 相手が別のものを選んだら、その画面に切り替える
  useEffect(() => { if (key) setPicking(false); }, [key]);

  useEffect(() => {
    if (!picking) return;
    let disposed = false;
    setItems(null);
    (async () => {
      const ref = tab === "voom" ? dataCol(db, appId, "posts") : dataCol(db, appId, "chats", chatId, "messages");
      const snap = await getDocs(query(ref, orderBy("createdAt", "desc"), limit(40)));
      const list = snap.docs.map(d => ({ ...d.data(), id: d.id }))
        .filter(x => !blocked?.includes(x.userId || x.senderId))
        .filter(x => tab === "voom" ? x.media || x.hasChunks : x.type === "image" || x.type === "video")
        .map(x => {
          const type = (tab === "voom" ? x.mediaType : x.type) === "video" ? "video" : "image";
          const direct = tab === "voom" ? x.media : x.content;
          const thumb = x.preview || (type === "image" && typeof direct === "string" && !direct.startsWith("blob:") ? direct : "");
          return { id: x.id, type, thumb, label: (tab === "voom" && x.content) || (type === "video" ? "動画" : "画像") };
        });
      if (!disposed) setItems(list);
    })().catch(() => { if (!disposed) { setItems([]); setError("一覧を読み込めませんでした。"); } });
    return () => { disposed = true; };
  }, [picking, tab, db, appId, chatId, blocked]);

  useEffect(() => {
    setSrc(null); setError(""); setNeedsTap(false);
    if (!key) return;
    const controller = new AbortController();
    let url;
    (watch.source === "voom" ? loadPost(db, appId, watch.itemId, controller.signal) : loadMessage(db, appId, chatId, watch.itemId, controller.signal))
      .then(result => {
        url = result;
        if (controller.signal.aborted) { if (url?.startsWith("blob:")) URL.revokeObjectURL(url); } else setSrc(result);
      })
      .catch(() => { if (!controller.signal.aborted) setError("読み込めませんでした。"); });
    return () => { controller.abort(); if (url?.startsWith("blob:")) URL.revokeObjectURL(url); };
  }, [key, db, appId, chatId]);

  // 相手の再生・一時停止・シークに合わせる
  const follow = () => {
    const el = video.current;
    if (!el || !watch || el.readyState < 1) return;
    const elapsed = (Date.now() - watch.at) / 1000;
    const time = watch.time + (watch.playing && elapsed > 0 && elapsed < 5 ? elapsed : 0);
    ignoreUntil.current = Date.now() + 700;
    if (Math.abs(el.currentTime - time) > 1) el.currentTime = time;
    if (watch.playing && el.paused) el.play().catch(() => setNeedsTap(true));
    if (!watch.playing && !el.paused) el.pause();
  };
  useEffect(() => { if (watch?.by !== uid) follow(); }, [watch?.at, src]);

  const report = () => {
    const el = video.current;
    if (!el || Date.now() < ignoreUntil.current || el.ended) return;
    publish({ source: watch.source, itemId: watch.itemId, mediaType: watch.mediaType, playing: !el.paused, time: el.currentTime });
  };

  return <section aria-label="一緒に見る" className="call-watch">
    <header>
      <strong>一緒に見る</strong>
      {!picking && <button onClick={() => setPicking(true)}>別のを選ぶ</button>}
      {!picking && key && <button onClick={() => { publish({ itemId: null }); setPicking(true); }}>共有をやめる</button>}
      <button aria-label="一緒に見るを閉じる" onClick={onClose}><X size={20} /></button>
    </header>
    {error && <p role="alert">{error}</p>}
    {picking ? <>
      <nav>
        <button aria-pressed={tab === "voom"} onClick={() => setTab("voom")}>VOOM</button>
        <button aria-pressed={tab === "talk"} onClick={() => setTab("talk")}>このトーク</button>
      </nav>
      <div className="call-watch-list">
        {items === null && <p>読み込み中…</p>}
        {items?.length === 0 && <p>画像や動画がまだありません。</p>}
        {items?.map(item => <button key={item.id} onClick={() => {
          setPicking(false);
          publish({ source: tab, itemId: item.id, mediaType: item.type, playing: false, time: 0 });
        }}>
          {item.thumb ? <img src={item.thumb} alt="" /> : <span>{item.type === "video" ? "🎬" : "🖼️"}</span>}
          <small>{item.label}</small>
        </button>)}
      </div>
    </> : <div className="call-watch-stage">
      {!key ? <p>共有は終了しました。</p> : !src ? (!error && <p>読み込み中…</p>) : watch.mediaType === "video"
        ? <video data-watch ref={video} src={src} controls playsInline onLoadedMetadata={follow} onPlay={report} onPause={report} onSeeked={report} />
        : <img data-watch src={src} alt="一緒に見ている画像" />}
      {needsTap && <button className="call-watch-tap" onClick={() => { setNeedsTap(false); follow(); }}>タップして一緒に再生</button>}
    </div>}
  </section>;
}
