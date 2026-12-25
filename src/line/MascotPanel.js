// マスコットと話す・遊ぶ・リマインダーを頼むパネル
import React, { useEffect, useRef, useState } from "react";
import { readLocal, writeLocal } from "./productivity";
import { ensurePushReady } from "./pushClient";

// なつき度と、日替わりの性格
const LEVELS = [[0, "知り合い"], [20, "友だち"], [60, "なかよし"], [150, "親友"]];
const MOODS = ["甘えん坊", "元気いっぱい", "いたずらっ子", "ねむたがり", "知りたがり", "てれ屋"];
export const bond = () => Number(readLocal("mascotBond")) || 0;
export const addBond = n => writeLocal("mascotBond", String(bond() + n));
export const todayMood = () => MOODS[Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000) % MOODS.length];
const level = () => [...LEVELS].reverse().find(([min]) => bond() >= min)[1];
export const persona = () => `今日の性格は${todayMood()}。相手との関係は${level()}`;

const HANDS = ["✊", "✌️", "✋"];

export default function MascotPanel({ user, ask, history, onMood, onClose }) {
  const [log, setLog] = useState(history.current);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [remind, setRemind] = useState(null);
  const end = useRef(null), mic = useRef(null);
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [log, remind]);
  useEffect(() => () => mic.current?.abort(), []);
  const push = (me, t) => { history.current = [...history.current, { me, text: t }].slice(-12); setLog(history.current); };

  const send = async value => {
    const message = value.trim();
    if (!message || busy) return;
    const past = history.current;
    push(true, message); setText(""); setBusy(true); setRemind(null);
    try {
      const d = new Date(), pad = n => String(n).padStart(2, "0");
      const now = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
      const reply = await ask({ kind: "chat", text: message, history: past, now });
      push(false, reply.text); onMood(reply.mood); addBond(2);
      if (reply.remind) setRemind(reply.remind);
    } catch (e) { push(false, `うまく話せなかった… ${e.message}`); }
    setBusy(false);
  };

  const janken = mine => {
    const theirs = Math.floor(Math.random() * 3), result = (theirs - mine + 3) % 3;
    push(true, `じゃんけん ${HANDS[mine]}`);
    push(false, `${HANDS[theirs]}！ ${["あいこだね", "きみの勝ち！くやしい〜", "ぼくの勝ち！えへへ"][result]}`);
    addBond(1); onMood(["surprised", "sad", "laugh"][result]);
  };

  const register = async () => {
    const dueAt = new Date(remind.at).getTime();
    setBusy(true);
    try {
      if (!(dueAt > Date.now())) throw new Error("未来の時刻を教えてね");
      const ready = await ensurePushReady(user);
      const res = await fetch("/api/reminders", { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${await user.getIdToken()}` }, body: JSON.stringify({ action: "create", text: remind.text, dueAt }) });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "登録できなかった");
      push(false, ready.ok ? "リマインダーに登録したよ！" : "登録したけど、この端末の通知がオフだから届かないよ");
      setRemind(null);
    } catch (e) { push(false, e.message); }
    setBusy(false);
  };

  const listen = () => {
    mic.current?.abort();
    const r = new Speech();
    r.lang = "ja-JP";
    r.onresult = e => setText(e.results[0][0].transcript);
    r.onerror = () => push(false, "声が聞き取れなかった…");
    mic.current = r;
    r.start();
  };

  return <div className="mascot-panel" role="dialog" aria-label="マスコットと話す">
    <div className="mp-head"><span>{level()}（なつき度 {bond()}）・今日は{todayMood()}</span><button onClick={onClose} aria-label="閉じる">×</button></div>
    <div className="mp-log">
      {!log.length && <p>話しかけてね。「明日8時に起こして」もOK。内容は Google の Gemini に送られます。</p>}
      {log.map((m, i) => <p key={i} className={m.me ? "me" : ""}>{m.text}</p>)}
      {remind && <p>{new Date(remind.at).toLocaleString("ja-JP")}「{remind.text}」 <button disabled={busy} onClick={register}>登録する</button></p>}
      <div ref={end} />
    </div>
    <div className="mp-row">
      <button disabled={busy} onClick={() => send("しりとりしよう。きみから始めて")}>しりとり</button>
      <button disabled={busy} onClick={() => send("クイズを1問出して。答えは私が答えるまで言わないで")}>クイズ</button>
      {HANDS.map((h, i) => <button key={h} disabled={busy} aria-label={`じゃんけん ${h}`} onClick={() => janken(i)}>{h}</button>)}
    </div>
    <div className="mp-row">
      {Speech && <button onClick={listen} aria-label="声で入力">🎤</button>}
      <input value={text} maxLength={200} placeholder="話しかける" onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && !e.nativeEvent.isComposing) send(text); }} />
      <button disabled={busy} onClick={() => send(text)}>{busy ? "…" : "送る"}</button>
    </div>
  </div>;
}
