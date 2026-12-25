// カメラじゃんけん: マスコットが手を出し、利用者の手を Gemini が見て判定する
import React, { useEffect, useRef, useState } from "react";
import { snapshot } from "./mascotVision";

const KINDS = ["rock", "scissors", "paper"];
const NAMES = { rock: "グー ✊", scissors: "チョキ ✌️", paper: "パー ✋" };
const sleep = ms => new Promise(r => setTimeout(r, ms));

export default function MascotJanken({ ask, onHand, onResult, onClose }) {
  const [message, setMessage] = useState("カメラに手が映るようにしてね。撮った写真1枚が Google の Gemini に送られます。");
  const [busy, setBusy] = useState(false);
  const video = useRef(null), stream = useRef(null), alive = useRef(true);
  const stop = () => { stream.current?.getTracks().forEach(t => t.stop()); stream.current = null; };
  useEffect(() => { alive.current = true; return () => { alive.current = false; stop(); onHand(null); }; }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const play = async () => {
    setBusy(true);
    try {
      if (!stream.current) {
        const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: 640 }, audio: false });
        if (!alive.current) { s.getTracks().forEach(t => t.stop()); return; }
        stream.current = s;
        video.current.srcObject = s;
        await video.current.play();
        await sleep(800);
      }
      for (const word of ["最初はグー", "じゃんけん…"]) {
        if (!alive.current) return;
        setMessage(word); onHand("rock"); await sleep(900);
      }
      if (!alive.current) return;
      // マスコットの手は、こちらの手を撮る前に決める（後出ししない）
      const mine = KINDS[Math.floor(Math.random() * 3)];
      setMessage("ぽん！"); onHand(mine); await sleep(500);
      if (!alive.current) return;
      const frame = snapshot(video.current, 640);
      stop(); // 撮ったらすぐカメラを切る
      if (!frame) throw new Error("写真が撮れなかった");
      setMessage("きみの手を見てるよ…");
      const { hand } = await ask({ kind: "hand", frames: [frame] });
      if (!alive.current) return;
      if (!KINDS.includes(hand)) { setMessage("手がよく見えなかった… もう一回やろう"); return; }
      const result = (KINDS.indexOf(mine) - KINDS.indexOf(hand) + 3) % 3; // 0:あいこ 1:利用者の勝ち 2:マスコットの勝ち
      setMessage(`きみは${NAMES[hand]}、ぼくは${NAMES[mine]}。${["あいこだね！", "きみの勝ち！くやしい〜", "ぼくの勝ち！えへへ"][result]}`);
      onResult(["surprised", "sad", "laugh"][result]);
    } catch (e) {
      stop();
      if (alive.current) setMessage(e.name === "NotAllowedError" ? "カメラが許可されてないみたい" : `うまくできなかった… ${e.message}`);
    } finally { if (alive.current) setBusy(false); }
  };

  return <div className="mascot-panel" role="dialog" aria-label="じゃんけん">
    <div className="mp-head"><span>じゃんけん</span><button onClick={onClose} aria-label="閉じる">×</button></div>
    <p role="status" style={{ margin: "8px 0", fontWeight: 800 }}>{message}</p>
    <video ref={video} muted playsInline style={{ width: 160, height: 120, objectFit: "cover", transform: "scaleX(-1)", borderRadius: 12, background: "#111", margin: "0 auto" }} />
    <div className="mp-row" style={{ justifyContent: "center" }}><button disabled={busy} onClick={play}>{busy ? "…" : "勝負する"}</button></div>
  </div>;
}
