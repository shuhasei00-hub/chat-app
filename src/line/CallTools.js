import React, { useEffect, useRef, useState } from "react";
import { Settings, X } from "lucide-react";
import { callNoteKey, downloadText, formatDuration, readLocal, writeLocal } from "./productivity";
import CallChat from "./CallChat";

// Only reads connections; never renegotiates the existing call.
export default function CallTools({ uid, chatId, room, pcRef, pcsRef, localStreamRef, mediaRootRef, isMuted, isScreenSharing }) {
  const [open, setOpen] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [stats, setStats] = useState({ label: "接続待ち", rtt: null, connected: 0 });
  const connectedAt = useRef(null);
  const [volume, setVolume] = useState(100);
  const [notice, setNotice] = useState("");
  const [awake, setAwake] = useState(false);
  const [awakeActive, setAwakeActive] = useState(false);
  const [noise, setNoise] = useState(null);
  const [noiseBusy, setNoiseBusy] = useState(false);
  // 映像の左右反転（この端末の表示だけ。相手に送る映像は変わらない）
  const [flipSelf, setFlipSelf] = useState(() => readLocal("callFlipSelf") === "1");
  const [flipRemote, setFlipRemote] = useState(() => readLocal("callFlipRemote") === "1");
  const noteKey = callNoteKey(uid, chatId);
  const [note, setNote] = useState(() => readLocal(noteKey));
  const noteField = useRef(null);
  const updateNote = value => {
    setNote(value);
    if (!writeLocal(noteKey, value)) setNotice("メモを端末に保存できません。終了前にファイル保存してください。");
  };

  useEffect(() => {
    let stopped = false;
    let timer;
    const poll = async () => {
      const pcs = (pcsRef ? Array.from(pcsRef.current.values()) : [pcRef?.current]).filter(Boolean);
      const connected = pcs.filter(pc => pc.connectionState === "connected");
      if (connected.length && connectedAt.current === null) connectedAt.current = Date.now();
      const delays = [];
      await Promise.allSettled(connected.map(async pc => {
        const reports = await pc.getStats();
        const selected = new Set();
        reports.forEach(r => { if (r.type === "transport" && r.selectedCandidatePairId) selected.add(r.selectedCandidatePairId); });
        reports.forEach(r => { if (r.type === "candidate-pair" && (selected.has(r.id) || (r.nominated && r.state === "succeeded")) && Number.isFinite(r.currentRoundTripTime)) delays.push(r.currentRoundTripTime * 1000); });
      }));
      if (stopped) return;
      const rtt = delays.length ? Math.round(Math.max(...delays)) : null;
      const failed = pcs.some(pc => ["disconnected", "failed"].includes(pc.connectionState));
      setStats({ connected: connected.length, rtt, label: failed ? "接続を確認中" : connected.length ? rtt > 400 ? "遅延が大きめ" : "接続中" : "接続待ち" });
      setNoise(localStreamRef.current?.getAudioTracks()[0]?.getSettings?.().noiseSuppression ?? null);
      timer = setTimeout(poll, 2000);
    };
    poll();
    const clock = setInterval(() => {
      if (connectedAt.current !== null) setSeconds((Date.now() - connectedAt.current) / 1000);
    }, 1000);
    return () => { stopped = true; clearTimeout(timer); clearInterval(clock); };
  }, [pcRef, pcsRef, localStreamRef]);

  useEffect(() => {
    const root = mediaRootRef.current;
    const apply = () => root?.querySelectorAll("[data-call-remote]").forEach(el => {
      try { el.volume = volume / 100; } catch { /* Some browsers only support system volume. */ }
    });
    apply();
    root?.addEventListener("loadedmetadata", apply, true);
    return () => root?.removeEventListener("loadedmetadata", apply, true);
  }, [volume, mediaRootRef]);

  useEffect(() => {
    // 画面共有中の自分の表示は、文字が逆にならないように反転しない
    mediaRootRef.current?.classList.toggle("call-flip-self", flipSelf && !isScreenSharing);
    mediaRootRef.current?.classList.toggle("call-flip-remote", flipRemote);
  }, [flipSelf, flipRemote, isScreenSharing, mediaRootRef]);

  useEffect(() => {
    if (!awake) { setAwakeActive(false); return; }
    let disposed = false, lock = null, acquiring = false;
    const acquire = async () => {
      if (disposed || acquiring || document.visibilityState !== "visible" || (lock && !lock.released)) return;
      acquiring = true;
      try {
        const next = await navigator.wakeLock.request("screen");
        if (disposed) { await next.release(); return; }
        lock = next; setAwakeActive(true);
        next.addEventListener("release", () => { if (!disposed) setAwakeActive(false); });
      } catch { if (!disposed) { setAwakeActive(false); setNotice("画面の点灯を維持できません。省電力設定などを確認してください。"); } }
      finally { acquiring = false; }
    };
    acquire(); document.addEventListener("visibilitychange", acquire);
    return () => { disposed = true; document.removeEventListener("visibilitychange", acquire); lock?.release().catch(() => {}); };
  }, [awake]);

  const toggleNoise = async () => {
    const track = localStreamRef.current?.getAudioTracks()[0];
    if (!track || noiseBusy) return;
    setNoiseBusy(true);
    try {
      await track.applyConstraints({ ...track.getConstraints(), noiseSuppression: !noise });
      const actual = track.getSettings().noiseSuppression;
      setNoise(actual ?? null);
      setNotice(actual === !noise ? "ノイズ抑制を変更しました" : "このマイクでは設定を変更できませんでした");
    } catch { setNotice("ノイズ抑制を変更できませんでした"); }
    finally { setNoiseBusy(false); }
  };
  const fullscreen = async () => {
    try { if (document.fullscreenElement) await document.exitFullscreen(); else await mediaRootRef.current.requestFullscreen(); }
    catch { setNotice("この環境では全画面にできません"); }
  };
  const pictureInPicture = async () => {
    try {
      if (document.pictureInPictureElement) await document.exitPictureInPicture();
      else {
        const video = [...mediaRootRef.current.querySelectorAll("video[data-call-remote]")].find(el => el.readyState >= 2 && el.srcObject?.getVideoTracks().some(t => t.readyState === "live"));
        if (!video) { setNotice("受信中の映像がありません"); return; }
        await video.requestPictureInPicture();
      }
    } catch { setNotice("この環境では小窓表示にできません"); }
  };
  return <>
    <div className="call-tools-launch">
      <span>{formatDuration(seconds)} · {isMuted ? "マイクOFF" : stats.label}{isScreenSharing ? " · 画面共有中" : ""}</span>
      <button aria-label="通話の便利機能" onClick={() => setOpen(true)}><Settings size={16} />便利機能</button>
      {room?.profile && room.chat?.id === chatId && room.chat.participants?.includes(uid) &&
        <CallChat key={chatId} room={room} />}
    </div>
    {open && <div className="call-tools-backdrop" onClick={() => setOpen(false)}><section role="dialog" aria-modal="true" aria-label="通話の便利機能" className="call-tools-panel" onClick={e => e.stopPropagation()}>
      <header><strong>通話の便利機能</strong><button aria-label="通話の便利機能を閉じる" onClick={() => setOpen(false)}><X size={22} /></button></header>
      <p className="call-tools-status">{stats.label} · 接続相手 {stats.connected} 人 · {formatDuration(seconds)}<br />往復遅延: {stats.rtt === null ? "測定待ち / 非対応" : `${stats.rtt} ms`}</p>
      {notice && <p role="status" className="call-tools-status">{notice}</p>}
      <div className="call-tools-actions">
        <button aria-pressed={flipSelf} onClick={() => { writeLocal("callFlipSelf", flipSelf ? "" : "1"); setFlipSelf(!flipSelf); }}>自分の映像を左右反転: {flipSelf ? "ON" : "OFF"}</button>
        <button aria-pressed={flipRemote} onClick={() => { writeLocal("callFlipRemote", flipRemote ? "" : "1"); setFlipRemote(!flipRemote); }}>相手の映像を左右反転: {flipRemote ? "ON" : "OFF"}</button>
      </div>
      <label>相手の音量 {volume}%<input aria-label="相手の音量" type="range" min="0" max="100" value={volume} onChange={e => setVolume(Number(e.target.value))} /></label>
      <p className="call-tools-help">端末が音量変更に対応しない場合は、本体の音量ボタンを使ってください。</p>
      <button disabled={noise === null || noiseBusy} onClick={toggleNoise}>マイクのノイズ抑制: {noise === null ? "非対応 / マイク待ち" : noise ? "ON" : "OFF"}</button>
      <button disabled={!navigator.wakeLock} onClick={() => setAwake(!awake)}>画面を点灯したままにする: {!navigator.wakeLock ? "非対応" : awakeActive ? "ON" : awake ? "待機中" : "OFF"}</button>
      <div className="call-tools-actions"><button disabled={!document.fullscreenEnabled} onClick={fullscreen}>全画面</button><button disabled={!document.pictureInPictureEnabled} onClick={pictureInPicture}>映像を小窓に</button></div>
      <label>自分用の通話メモ<textarea ref={noteField} aria-label="通話メモ" rows={4} maxLength={20000} value={note} onChange={e => updateNote(e.target.value)} placeholder="決まったこと・次にやること…" /></label>
      <p className="call-tools-help">この端末に自動保存します。相手には送信しません。通話後はトークの「＋ → 便利機能 → 保存」から開けます。</p>
      <div className="call-tools-actions">
        <button disabled={note.length > 19960} onClick={() => {
          updateNote(note + (note ? "\n" : "") + "[" + formatDuration(seconds) + "] ");
          requestAnimationFrame(() => { const el = noteField.current; if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); el.scrollTop = el.scrollHeight; } });
        }}>経過時間を挿入</button>
        <button disabled={!note.trim()} onClick={() => downloadText(note, "通話メモ.txt")}>メモをファイル保存</button>
      </div>
    </section></div>}
  </>;
}
