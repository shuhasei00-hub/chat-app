import React, { useEffect, useRef, useState } from "react";
import { addDoc, deleteDoc, onSnapshot, query, where } from "firebase/firestore";
import { Eraser, Pencil, SmilePlus, Trash2, Tv, X } from "lucide-react";
import { dataCol } from "./common";
import CallWatch from "./CallWatch";

// 通話中のリアクションと「一緒にお絵かき」。通話の接続はそのままで、Firestore 経由で共有する。
const EMOJIS = ["👏", "❤️", "😂", "😮", "👍", "🎉"];
const COLORS = ["#111827", "#ef4444", "#2563eb", "#16a34a", "#f59e0b"];
const WIDTH = 900, HEIGHT = 1200;

function paint(ctx, { points, color, width }) {
  if (!points || points.length < 2) return;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(points[0], points[1]);
  if (points.length === 2) ctx.lineTo(points[0] + 0.1, points[1]);
  for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
  ctx.stroke();
}

export default function CallFun({ db, appId, chatId, sessionId, uid, blocked }) {
  const [watch, setWatch] = useState(null);
  const [watching, setWatching] = useState(false);
  const [picker, setPicker] = useState(false);
  const [board, setBoard] = useState(false);
  const [floating, setFloating] = useState([]);
  const [strokes, setStrokes] = useState([]);
  const [unseen, setUnseen] = useState(false);
  const [color, setColor] = useState(COLORS[0]);
  const [erasing, setErasing] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [error, setError] = useState("");
  const canvas = useRef(null);
  const drawing = useRef(null);
  const refs = useRef(new Map());
  const boardOpen = useRef(false);
  const lastSent = useRef(0);
  const timers = useRef(new Set());
  boardOpen.current = board;

  const later = (fn, ms) => {
    const id = setTimeout(() => { timers.current.delete(id); fn(); }, ms);
    timers.current.add(id);
  };
  const float = (id, emoji) => {
    window.dispatchEvent(new CustomEvent("mascot-event", { detail: "reaction" }));
    setFloating(list => [...list.slice(-19), { id, emoji, left: 10 + Math.random() * 75 }]);
    later(() => setFloating(list => list.filter(x => x.id !== id)), 2600);
  };

  useEffect(() => {
    if (!sessionId) return;
    const seen = new Set();
    let first = true;
    const stop = onSnapshot(query(dataCol(db, appId, "chats", chatId, "call_fx"), where("sessionId", "==", sessionId)), snap => {
      const next = [];
      let newStroke = false;
      refs.current = new Map();
      snap.docs.forEach(d => {
        const data = d.data();
        const fresh = !seen.has(d.id);
        seen.add(d.id);
        if (data.kind === "watch") {
          setWatch(data);
        } else if (data.kind === "stroke") {
          refs.current.set(d.id, d.ref);
          next.push(data);
          if (fresh && data.uid !== uid) newStroke = true;
        } else if (data.kind === "reaction" && fresh && !first && data.uid !== uid) {
          float(d.id, data.emoji);
        }
      });
      first = false;
      setStrokes(next.sort((a, b) => a.at - b.at));
      if (newStroke && !boardOpen.current) {
        setUnseen(true);
        window.dispatchEvent(new CustomEvent("mascot-event", { detail: "draw" }));
      }
    }, () => setError("リアクションとお絵かきを受信できません。"));
    const pending = timers.current;
    return () => { stop(); pending.forEach(clearTimeout); pending.clear(); };
  }, [db, appId, chatId, sessionId, uid]);

  // 相手が何かを選んだら、自動で「一緒に見る」を開く
  useEffect(() => {
    if (watch?.itemId && watch.by !== uid) { setWatching(true); setBoard(false); }
  }, [watch?.itemId, watch?.by, uid]);

  useEffect(() => {
    const ctx = board && canvas.current?.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    strokes.forEach(s => paint(ctx, s));
    if (drawing.current) paint(ctx, drawing.current);
  }, [board, strokes]);

  const send = data => addDoc(dataCol(db, appId, "chats", chatId, "call_fx"), { ...data, sessionId, uid, at: Date.now() });

  const react = async emoji => {
    if (Date.now() - lastSent.current < 400) return;
    lastSent.current = Date.now();
    float("me-" + Date.now(), emoji);
    try {
      const ref = await send({ kind: "reaction", emoji });
      // 通話が終わった後も消せるように、このタイマーは止めない
      setTimeout(() => deleteDoc(ref).catch(() => {}), 5000);
    } catch { setError("リアクションを送れませんでした。"); }
  };

  const point = e => {
    const r = canvas.current.getBoundingClientRect();
    return [Math.round((e.clientX - r.left) * WIDTH / r.width), Math.round((e.clientY - r.top) * HEIGHT / r.height)];
  };
  // 線は少しずつ送る（相手には描いている途中から見える）
  const flush = () => {
    const d = drawing.current;
    if (!d || d.sent === d.points.length) return;
    const stroke = { kind: "stroke", color: d.color, width: d.width, points: d.points };
    d.points = d.points.slice(-2);
    d.sent = d.points.length;
    d.since = Date.now();
    setStrokes(list => [...list, { ...stroke, at: d.since }]);
    send(stroke).catch(() => setError("線を送れませんでした。"));
  };
  const down = e => {
    if (drawing.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = { id: e.pointerId, color: erasing ? "#ffffff" : color, width: erasing ? 48 : 7, points: point(e), sent: 0, since: Date.now() };
    paint(canvas.current.getContext("2d"), drawing.current);
  };
  const move = e => {
    const d = drawing.current;
    if (!d || d.id !== e.pointerId) return;
    d.points.push(...point(e));
    paint(canvas.current.getContext("2d"), { ...d, points: d.points.slice(-4) });
    if (Date.now() - d.since > 350) flush();
  };
  const up = e => {
    if (drawing.current?.id !== e.pointerId) return;
    flush();
    drawing.current = null;
  };
  const clearAll = async () => {
    setConfirmClear(false);
    try { await Promise.all([...refs.current.values()].map(ref => deleteDoc(ref))); }
    catch { setError("消去できませんでした。"); }
  };

  return <>
    <div className="call-fun-launch">
      <button aria-label="リアクション" aria-expanded={picker} onClick={() => setPicker(!picker)}><SmilePlus size={18} /></button>
      <button aria-label="一緒に見る" onClick={() => { setWatching(true); setBoard(false); setPicker(false); }}><Tv size={18} /></button>
      <button aria-label="お絵かき" onClick={() => { setWatching(false); setBoard(true); setPicker(false); setUnseen(false); }}>
        <Pencil size={18} />{unseen && <span aria-label="新しい絵があります" className="call-fun-dot" />}
      </button>
      {picker && <div className="call-fun-picker">{EMOJIS.map(e => <button key={e} aria-label={`${e} を送る`} onClick={() => react(e)}>{e}</button>)}</div>}
      {error && <button role="alert" className="call-fun-error" onClick={() => setError("")}>{error}（閉じる）</button>}
    </div>
    <div className="call-fun-float" aria-live="polite">{floating.map(f => <span key={f.id} style={{ left: f.left + "%" }}>{f.emoji}</span>)}</div>
    {watching && <CallWatch db={db} appId={appId} chatId={chatId} sessionId={sessionId} uid={uid} blocked={blocked} watch={watch} onClose={() => setWatching(false)} />}
    {board && <section aria-label="お絵かきボード" className="call-board">
      <div className="call-board-tools">
        {COLORS.map(c => <button key={c} aria-label={`色 ${c}`} aria-pressed={!erasing && color === c} style={{ background: c }} className="call-board-color" onClick={() => { setColor(c); setErasing(false); }} />)}
        <button aria-label="消しゴム" aria-pressed={erasing} onClick={() => setErasing(!erasing)}><Eraser size={18} /></button>
        <button aria-label="全部消す" onClick={() => setConfirmClear(true)}><Trash2 size={18} /></button>
        <button aria-label="お絵かきを閉じる" onClick={() => { flush(); drawing.current = null; setBoard(false); setConfirmClear(false); }}><X size={20} /></button>
      </div>
      {confirmClear && <div className="call-board-confirm">全員の絵を消しますか？<button onClick={clearAll}>消す</button><button onClick={() => setConfirmClear(false)}>やめる</button></div>}
      <div className="call-board-area">
        <canvas ref={canvas} width={WIDTH} height={HEIGHT} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
      </div>
    </section>}
  </>;
}
