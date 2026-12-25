// カメラじゃんけん: マスコットが手を出し、利用者の手を Gemini が見て判定する
import React, { useEffect, useRef, useState } from "react";
import { loadHands, readHand } from "./handRecognizer";
import { sign } from "./mascotSign";

const KINDS = ["rock", "scissors", "paper"];
const NAMES = { rock: "グー ✊", scissors: "チョキ ✌️", paper: "パー ✋" };
// どちらが何を出したかを大きく表示する
const Card = ({ who, hand, win }) => <div style={{ flex: 1, textAlign: "center", borderRadius: 14, padding: 6, border: win ? "4px solid #f59e0b" : "4px solid #e5e7eb", background: win ? "#fef3c7" : "#fff" }}>
  <div style={{ fontSize: 13, fontWeight: 800 }}>{who}{win ? " 🏆勝ち" : ""}</div>
  {hand ? <svg width="72" height="100" viewBox="-32 -32 64 90" aria-hidden="true" style={{ margin: "0 auto", display: "block" }} dangerouslySetInnerHTML={{ __html: sign(hand) }} />
    : <div style={{ fontSize: 56, lineHeight: "100px" }}>❔</div>}
  <div style={{ fontSize: 18, fontWeight: 900 }}>{hand ? NAMES[hand].split(" ")[0] : "？"}</div>
</div>;
const sleep = ms => new Promise(r => setTimeout(r, ms));

export default function MascotJanken({ onHand, onResult, onClose }) {
  const [message, setMessage] = useState("カメラに手が映るようにしてね。手の判定はこの端末の中で行い、写真は送りません。カメラは閉じるまでオンです。");
  const [busy, setBusy] = useState(false);
  const [round, setRound] = useState({ mine: null, yours: null, result: null });
  const video = useRef(null), stream = useRef(null), alive = useRef(true);
  const stop = () => { stream.current?.getTracks().forEach(t => t.stop()); stream.current = null; };
  useEffect(() => { alive.current = true; loadHands().catch(() => {}); // 先に読み込んでおく
    return () => { alive.current = false; stop(); onHand(null); }; }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const [pick, setPick] = useState(null); // 判定できなかったときのマスコットの手
  const judge = (mine, hand) => {
    const result = (KINDS.indexOf(mine) - KINDS.indexOf(hand) + 3) % 3; // 0:あいこ 1:利用者の勝ち 2:マスコットの勝ち
    setPick(null);
    setRound({ mine, yours: hand, result });
    setMessage(`きみは${NAMES[hand]}、ぼくは${NAMES[mine]}。${["あいこだね！", "きみの勝ち！くやしい〜", "ぼくの勝ち！えへへ"][result]}`);
    onResult(["surprised", "sad", "laugh"][result]);
  };

  const play = async () => {
    setBusy(true);
    setPick(null);
    setRound({ mine: null, yours: null, result: null });
    onHand(null);
    try {
      if (!stream.current?.getVideoTracks().some(t => t.readyState === "live")) {
        stop();
        const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: 640 }, audio: false });
        if (!alive.current) { s.getTracks().forEach(t => t.stop()); return; }
        stream.current = s;
        video.current.srcObject = s;
        await video.current.play();
        await sleep(800);
      }
      // 判定の準備（初回だけ数秒かかる）
      setMessage("準備中… 少し待ってね");
      const detector = await Promise.race([loadHands(), sleep(20000).then(() => null)]).catch(() => null);
      for (const word of ["最初はグー", "じゃんけん…"]) {
        if (!alive.current) return;
        setMessage(word); onHand("rock"); await sleep(900);
      }
      if (!alive.current) return;
      // マスコットの手は、こちらの手を撮る前に決める（後出ししない）
      const mine = KINDS[Math.floor(Math.random() * 3)];
      setMessage("ぽん！"); onHand(mine); setRound({ mine, yours: null, result: null }); await sleep(500);
      if (!alive.current) return;
      if (!detector) { setPick(mine); setMessage("判定の準備ができなかった… 出した手を下から選んでね"); return; }
      setMessage("ぽん！ そのまま手を見せてね");
      const hand = await readHand(detector, video.current);
      if (!alive.current) return;
      if (!hand) { setPick(mine); setMessage("手がよく見えなかった… 下から選ぶか、もう一回勝負してね"); return; }
      judge(mine, hand);
    } catch (e) {
      stop();
      if (alive.current) setMessage(e.name === "NotAllowedError" ? "カメラが許可されてないみたい" : `うまくできなかった… ${e.message}`);
    } finally { if (alive.current) setBusy(false); }
  };

  return <div className="mascot-panel" role="dialog" aria-label="じゃんけん">
    <div className="mp-head"><span>じゃんけん</span><button onClick={onClose} aria-label="閉じる">×</button></div>
    <p role="status" style={{ margin: "8px 0", fontWeight: 800 }}>{message}</p>
    <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
      <Card who="ぼく（マスコット）" hand={round.mine} win={round.result === 2} />
      <Card who="きみ" hand={round.yours} win={round.result === 1} />
    </div>
    <video ref={video} muted playsInline style={{ width: 128, height: 96, objectFit: "cover", transform: "scaleX(-1)", borderRadius: 12, background: "#111", margin: "0 auto" }} />
    {pick && <div className="mp-row" style={{ justifyContent: "center" }}>{KINDS.map(k => <button key={k} onClick={() => judge(pick, k)}>{NAMES[k]}</button>)}</div>}
    <div className="mp-row" style={{ justifyContent: "center" }}><button disabled={busy} onClick={play}>{busy ? "…" : "勝負する"}</button></div>
  </div>;
}
