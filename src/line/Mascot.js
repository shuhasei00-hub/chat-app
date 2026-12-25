import React, { useEffect, useRef, useState } from "react";
import { limitToLast, onSnapshot, orderBy, query } from "firebase/firestore";
import { dataCol } from "./common";
import { readLocal, writeLocal } from "./productivity";
import { randomLine, reactTo } from "./mascotBrain";
import { describe, findWatched, look as sightOf } from "./mascotEyes";
import { askMascot, captureFace, snapshot, toScreen } from "./mascotVision";
import MascotPanel, { addBond, persona, todayMood } from "./MascotPanel";
import MascotJanken from "./MascotJanken";
import { sign } from "./mascotSign";
import { accountSummary } from "./mascotAccount";

// 画面を歩き回るマスコット。見た目は1つの SVG を毎フレーム描き直して、形と表情をなめらかに変える。
const W = 140, H = 160, FLOOR = 150, SCALE = 0.72;
const INK = "#1f2421";
// 感想のセリフ（トーク・通話・ひとりごと・AI感想）。true にすると戻る。false の間は表情だけで反応する。
const COMMENTS = true;
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// w,h: 大きさ / n: 角の丸さ(2=丸, 大きいほど四角) / taper: 下ぶくれ / wave: 表面のでこぼこ
const SHAPES = {
  normal: { w: 62, h: 78, n: 7, taper: 0, wave: 0 },
  ball: { w: 70, h: 70, n: 2, taper: 0, wave: 0 },
  tall: { w: 42, h: 100, n: 4, taper: 0, wave: 0 },
  flat: { w: 96, h: 40, n: 3, taper: 0.1, wave: 0 },
  onigiri: { w: 72, h: 72, n: 2.6, taper: 0.42, wave: 0 },
  cloud: { w: 74, h: 70, n: 2.2, taper: 0, wave: 0.11 },
  square: { w: 72, h: 72, n: 12, taper: 0, wave: 0 },
};

function bodyPath(s, cy, time) {
  const pts = [];
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
    const wave = 1 + s.wave * Math.sin(6 * a + time * 3);
    const y = Math.sign(sn) * Math.abs(sn) ** (2 / s.n);
    const x = Math.sign(c) * Math.abs(c) ** (2 / s.n) * (1 + s.taper * y * 0.8);
    pts.push(`${(70 + (x * s.w * wave) / 2).toFixed(1)} ${(cy + (y * s.h * wave) / 2).toFixed(1)}`);
  }
  return "M" + pts.join("L") + "Z";
}

function face(mood, cy, s, blink, gx, gy, time) {
  const y = cy - s.h * 0.17, dx = clamp(s.w * 0.21, 9, 17), L = 70 - dx + gx, R = 70 + dx + gx, ey = y + gy, my = y + 17 + gy * 0.6, mx = 70 + gx;
  const line = (d, w = 3.5) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const dot = (x, r = 4.3) => blink ? line(`M${x - 4} ${ey}h8`) : `<circle cx="${x}" cy="${ey}" r="${r}" fill="${INK}"/>`;
  const arc = (x, up) => line(`M${x - 5} ${ey + (up ? 2 : -1)}q5 ${up ? -8 : 7} 10 0`);
  const blush = `<ellipse cx="${L - 6}" cy="${ey + 9}" rx="6" ry="3.5" fill="#ff8a9a" opacity=".65"/><ellipse cx="${R + 6}" cy="${ey + 9}" rx="6" ry="3.5" fill="#ff8a9a" opacity=".65"/>`;
  const heart = x => `<path d="M${x} ${ey + 5}C${x - 10} ${ey - 2} ${x - 4} ${ey - 10} ${x} ${ey - 4}C${x + 4} ${ey - 10} ${x + 10} ${ey - 2} ${x} ${ey + 5}Z" fill="#ff4d6d"/>`;
  const tear = x => { const t = (time * 1.4 + (x > 70 ? 0.5 : 0)) % 1; return `<path d="M${x} ${ey + 6 + t * 18}q5 8 0 10q-5-2 0-10Z" fill="#5ab8ff" opacity="${1 - t * 0.7}"/>`; };
  switch (mood) {
    case "happy": return arc(L, true) + arc(R, true) + line(`M${mx - 9} ${my - 2}q9 10 18 0`);
    case "laugh": return line(`M${L - 5} ${ey - 4}l8 4l-8 4`) + line(`M${R + 5} ${ey - 4}l-8 4l8 4`) + `<path d="M${mx - 10} ${my - 3}h20q-2 14-10 14t-10-14Z" fill="#8c2f39" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
    case "angry": return dot(L) + dot(R) + line(`M${L - 7} ${ey - 12}l13 6`, 4) + line(`M${R + 7} ${ey - 12}l-13 6`, 4) + line(`M${mx - 8} ${my + 4}q8-8 16 0`)
      + `<g stroke="#e5383b" stroke-width="3.5" fill="none" stroke-linecap="round" transform="translate(${70 + s.w * 0.36} ${cy - s.h * 0.45}) scale(${1 + Math.sin(time * 12) * 0.12})"><path d="M-8-3q5 0 5-5M8-3q-5 0-5-5M-8 3q5 0 5 5M8 3q-5 0-5 5"/></g>`;
    case "sad": return dot(L, 3.8) + dot(R, 3.8) + line(`M${L - 7} ${ey - 7}l11-5`, 3) + line(`M${R + 7} ${ey - 7}l-11-5`, 3) + line(`M${mx - 8} ${my + 4}q8-7 16 0`) + tear(L - 2) + tear(R + 2);
    case "surprised": return `<circle cx="${L}" cy="${ey}" r="6" fill="${INK}"/><circle cx="${R}" cy="${ey}" r="6" fill="${INK}"/><circle cx="${L + 2}" cy="${ey - 2}" r="2" fill="#fff"/><circle cx="${R + 2}" cy="${ey - 2}" r="2" fill="#fff"/><ellipse cx="${mx}" cy="${my + 3}" rx="5" ry="7" fill="${INK}"/>`;
    case "sleepy": return arc(L, false) + arc(R, false) + `<circle cx="${mx}" cy="${my + 1}" r="${2.5 + Math.sin(time * 2) * 1.5}" fill="none" stroke="${INK}" stroke-width="2.5"/>`
      + `<text x="${92 + Math.sin(time) * 4}" y="${cy - s.h / 2 - 4 - (time * 8) % 14}" font-size="16" font-weight="800" fill="#6b7fd7">z</text>`;
    case "love": return heart(L) + heart(R) + blush + line(`M${mx - 7} ${my}q7 8 14 0`);
    case "stare": return [L, R].map(x => blink ? line(`M${x - 6} ${ey}h12`) : `<circle cx="${x}" cy="${ey}" r="6.5" fill="${INK}"/><circle cx="${x + 2}" cy="${ey - 2.5}" r="2.2" fill="#fff"/>`).join("") + line(`M${mx - 6} ${my + 1}h12`, 4);
    case "shy": return arc(L, true) + arc(R, true) + blush + line(`M${mx - 7} ${my + 1}q3.5-4 7 0t7 0`, 3);
    default: return dot(L) + dot(R) + line(`M${mx - 9} ${my}h18`, 4);
  }
}

function draw(p, time) {
  const s = p.shape, walking = p.action === "walk", held = p.action === "held";
  const breathe = Math.sin(time * 2.2) * 1.2;
  const step = walking ? Math.sin(time * 11) : 0;
  const hop = p.action === "hop" ? Math.abs(Math.sin(time * 9)) * 22 : 0;
  const legH = s.h < 50 ? 10 : 20;
  const bottom = FLOOR - legH - hop - Math.abs(step) * 4;
  const cy = bottom - s.h / 2 - breathe / 2;
  const shape = { ...s, h: s.h + breathe, w: s.w - breathe / 2 };
  const stroke = `stroke="${INK}" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"`;
  const leg = side => {
    const swing = held ? Math.sin(time * 8 + side) * 6 : step * side * 7;
    const lift = walking ? Math.max(0, step * side) * 7 : 0;
    const x = 70 + side * s.w * 0.22, foot = FLOOR - hop - lift;
    return `<path d="M${x - side * 6} ${bottom - 4}L${x - side * 6 + swing} ${foot}h${side * 17}q0-8 ${-side * 6}-8L${x + side * 5} ${bottom - 4}" fill="#fff" ${stroke}/>`;
  };
  const arm = side => {
    const x = 70 + side * (s.w / 2 + 1) * (1 + s.taper * 0.1), y = cy + s.h * 0.04;
    const wob = Math.sin(time * (walking ? 11 : 2.2) + (side > 0 ? Math.PI : 0)) * (walking ? 7 : 1.5);
    let ex = side * 13 + wob * side * 0.4, ey = 24 - Math.abs(wob) * 0.3;
    if (p.mood === "happy" || p.mood === "laugh" || p.mood === "love" || held) { ex = side * 22; ey = -16 + Math.sin(time * 10 + side) * 5; }
    if (p.mood === "angry") { ex = side * 20; ey = 6 + Math.sin(time * 16) * 5; }
    if (p.mood === "sad" || p.mood === "shy") { ex = -side * 2; ey = 26; }
    if (p.wave && side > 0) { ex = 24 + Math.sin(time * 14) * 6; ey = -28; }
    return `<path d="M${x} ${y}q${side * 16} ${ey * 0.15} ${ex} ${ey}" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round"/><path d="M${x} ${y}q${side * 16} ${ey * 0.15} ${ex} ${ey}" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`;
  };
  return `<g transform="translate(70 ${FLOOR}) scale(${(p.zoom || 1).toFixed(3)}) translate(-70 ${-FLOOR})"><ellipse cx="70" cy="${FLOOR + 3}" rx="${(s.w / 2) * (1 - hop / 60)}" ry="4" fill="#000" opacity=".12"/>`
    + arm(-1) + (p.hand ? "" : arm(1)) + leg(-1) + leg(1)
    + `<path d="${bodyPath(shape, cy, time)}" fill="${p.prank ? "#d8b4fe" : "#fff"}" ${stroke}/>`
    + (p.prank ? [-1, 1].map(side => `<path d="M${70 + side * 10} ${cy - s.h / 2 + 2}l${side * 16} -20l${side * 4} 24Z" fill="#7c3aed" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`).join("") : "")
    + face(p.prank ? "laugh" : p.mood, cy, shape, p.blink, p.gx, p.gy, time)
    + (p.hand ? `<path d="M${70 + s.w / 2} ${cy + 8}Q118 ${cy + 36} 136 ${cy + 26}" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round"/><path d="M${70 + s.w / 2} ${cy + 8}Q118 ${cy + 36} 136 ${cy + 26}" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/><g transform="translate(136 ${cy - 24}) scale(1.2)">${sign(p.hand)}</g>` : "") + "</g>";
}

export default function Mascot({ user, db, appId, view, chatId, inCall, blocked }) {
  const [hidden, setHidden] = useState(() => readLocal("mascotHidden") === "1");
  const [ai, setAi] = useState(() => readLocal("mascotAi") === "1");
  const [face, setFace] = useState(() => readLocal("mascotFace") === "1");
  const [eyes, setEyes] = useState(() => readLocal("mascotVision") === "1");
  const [cam, setCam] = useState(null);
  const [mischief, setMischief] = useState(() => readLocal("mascotPrank") === "1");
  const [prank, setPrank] = useState(""); // いたずら中の説明（空ならしていない）
  const endPrank = useRef(null);
  const [game, setGame] = useState(false);
  const [talk, setTalk] = useState(false);
  const [account, setAccount] = useState(() => readLocal(`mascotAccount:${user.uid}`) === "1");
  const talkLog = useRef([]), pettedAt = useRef(0);
  const faceBusy = useRef(false);
  const [menu, setMenu] = useState(false);
  const [bubble, setBubble] = useState("");
  const root = useRef(null), svg = useRef(null);
  const ctx = useRef({});
  ctx.current = { view, chatId, inCall, menu, ai, user, blocked, hidden, face, eyes, talk, game };
  const pet = useRef(null);
  if (!pet.current) pet.current = {
    x: null, y: null, tx: 0, ty: 0, action: "idle", until: 0, mood: "neutral", moodUntil: 0,
    shape: { ...SHAPES.normal }, target: SHAPES.normal, gx: 0, gy: 0, look: [0, 0], blink: false, blinkAt: 2,
    wave: false, waveUntil: 0, zoom: 1, nextStare: 8, seeing: null, scanAt: 0, stayUntil: 0, sawSrc: new Set(), excitedAt: 0, drag: null, pokes: [], now: 0, quietUntil: 0, pointer: null, bubbleTimer: 0, said: (() => { try { return JSON.parse(readLocal("mascotSaid") || "[]").slice(-30); } catch { return []; } })(), turn: 0, thinking: false, thoughtAt: -10,
  };

  const feel = (mood, seconds = 4) => { const p = pet.current; p.mood = mood; p.moodUntil = p.now + seconds; };
  // text が空なら、しゃべらず表情と形だけ変える
  const say = ({ mood, text }) => {
    const p = pet.current;
    feel(mood, 4.5);
    p.turn++;
    if (text) { p.said = [...p.said, text].slice(-30); writeLocal("mascotSaid", JSON.stringify(p.said)); }
    setBubble(text);
    clearTimeout(p.bubbleTimer);
    p.bubbleTimer = setTimeout(() => setBubble(""), 3800);
    p.quietUntil = p.now + 20;
    if (mood === "happy" || mood === "love") { p.action = "hop"; p.until = p.now + 1.4; }
    if (mood === "surprised") p.target = SHAPES.tall;
    if (mood === "sad") p.target = SHAPES.flat;
    if (mood === "angry") p.target = SHAPES.square;
    if (mood === "shy" || mood === "love") p.target = SHAPES.ball;
  };

  // AIに渡すときは、直前の自分のひとことも添えて、同じことを繰り返さないようにする
  const ask = body => askMascot(ctx.current.user, { ...body, recent: pet.current.said, persona: persona() });
  // about（出来事の説明）があってAI感想がONなら、決まったセリフの代わりに自分で考えて言う
  const comment = (line, about) => {
    if (!COMMENTS) return say({ ...line, text: "" });
    if (!about || !ctx.current.ai) return say(line);
    const p = pet.current;
    say({ mood: line.mood, text: "" });
    if (p.thinking || p.now - p.thoughtAt < 6) return;
    p.thinking = true; p.thoughtAt = p.now;
    const turn = p.turn;
    ask({ situation: about })
      .then(answer => { if (p.turn === turn && ctx.current.ai && !ctx.current.hidden) say(answer); })
      .catch(e => { if (p.turn === turn && /つつ|なで/.test(about)) say({ mood: "sad", text: `AIにつながらない… ${e.message}`.slice(0, 60) }); })
      .finally(() => { p.thinking = false; });
  };

  // カメラで表情を見る（オンにした人だけ。撮っている間はプレビューを表示）
  const lookAtFace = async manual => {
    const c = ctx.current, p = pet.current;
    if (faceBusy.current || c.hidden || c.inCall || c.game || document.hidden) return;
    faceBusy.current = true;
    try {
      p.action = "stare"; p.until = p.now + 4; feel("stare", 4);
      comment({ mood: "stare", text: "お顔見せて〜" });
      const frame = await captureFace(setCam);
      if (!frame || (!manual && !ctx.current.face)) return;
      say(await ask({ kind: "face", frames: [frame] }));
    } catch (e) {
      comment({ mood: "sad", text: e.name === "NotAllowedError" ? "カメラが許可されてないみたい" : `見られなかった… ${e.message}`.slice(0, 60) });
    } finally { faceBusy.current = false; }
  };
  // 最初は約1分後、その後は4〜10分おきに
  useEffect(() => {
    if (!face || hidden) return;
    let timer;
    const plan = ms => { timer = setTimeout(() => { lookAtFace(false); plan(rand(4, 10) * 60_000); }, ms); };
    plan(rand(40, 80) * 1000);
    return () => clearTimeout(timer);
  }, [face, hidden]);

  // いたずら: 通話中は自分のカメラを数秒隠す（オフにするだけで、勝手にオンにはしない）。それ以外は足あと
  const playPrank = () => {
    const c = ctx.current, p = pet.current;
    if (c.hidden || c.menu || c.talk || c.game || document.hidden || endPrank.current) return;
    if (document.activeElement?.matches?.("input, textarea")) return; // 文字入力中は邪魔しない
    const button = c.inCall && document.querySelector('[data-call-video][data-camera-on="true"]');
    const kinds = ["giant", "steps", "stickers"];
    if (!p.downloaded) kinds.push("file"); // ダウンロードはアプリを開くたびに1回まで
    if (button) kinds.push("camera", "camera");
    const kind = kinds[Math.floor(Math.random() * kinds.length)];
    let undo = () => {}, note = { giant: "大きくなって画面をふさいだ", steps: "画面に足あとをつけた", stickers: "画面におにぎりをばらまいた", file: "手紙のファイルをダウンロードさせた" }[kind];
    if (kind === "giant") p.giant = true;
    if (kind === "file") {
      p.downloaded = true;
      // 中身は端末内で作る短いテキストだけ
      const url = URL.createObjectURL(new Blob(["\ufeffこれはアプリのマスコットのいたずらです。ウイルスやエラーではありません。\nびっくりした？ えへへ。このファイルは消して大丈夫だよ。\n"], { type: "text/plain" }));
      Object.assign(document.createElement("a"), { href: url, download: "マスコットのいたずら手紙.txt" }).click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    }
    if (kind === "camera") {
      // 本人がカメラボタンを押したら、そのあとは触らない
      let touched = false;
      const byUser = e => { if (e.isTrusted && e.target.closest?.("[data-call-video]")) { touched = true; endPrank.current?.(); } };
      document.addEventListener("click", byUser, true);
      button.click();
      note = "カメラを数秒隠した";
      undo = () => {
        document.removeEventListener("click", byUser, true);
        if (!touched && button.isConnected && button.getAttribute("data-camera-on") === "false") button.click();
      };
    }
    p.prank = true;
    setPrank({ kind, note });
    const timer = setTimeout(() => endPrank.current?.(), kind === "camera" ? 5000 : 7000);
    endPrank.current = () => {
      endPrank.current = null;
      clearTimeout(timer);
      undo();
      p.prank = false;
      p.giant = false;
      setPrank("");
      comment({ mood: "shy", text: "えへへ、ごめんね" }, `いたずら（${note}）をやめて、元に戻した`);
    };
    comment({ mood: "laugh", text: "いたずらしちゃえ！" }, `いたずらで${note}。楽しそうに白状する`);
  };
  // 通話中は最初が30〜60秒後、その後は1.5〜4分おき。通話以外は3〜8分おき
  useEffect(() => {
    if (!mischief || hidden) return;
    let timer;
    const plan = seconds => { timer = setTimeout(() => { playPrank(); plan((ctx.current.inCall ? rand(90, 240) : rand(180, 480)) * (todayMood() === "いたずらっ子" ? 0.5 : 1)); }, seconds * 1000); };
    plan(rand(8, 15));
    return () => { clearTimeout(timer); endPrank.current?.(); };
  }, [mischief, hidden, inCall]);

  // 動きと描画
  useEffect(() => {
    if (hidden) return;
    const p = pet.current;
    const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    let frame, last = performance.now();
    const area = () => {
      const c = ctx.current, vw = window.innerWidth, vh = window.innerHeight;
      const width = c.inCall ? vw : Math.min(vw, 430);
      const left = (vw - width) / 2 + 40;
      const bottom = vh - (c.inCall ? 108 : c.view === "chatroom" ? 76 : 72);
      return { left, right: left + width - 80, top: Math.min(130, bottom), bottom };
    };
    const next = () => {
      const a = area(), c = ctx.current, roll = Math.random();
      p.target = SHAPES.normal;
      if (roll < 0.34 && !calm) {           // 歩く
        p.action = "walk";
        p.tx = c.inCall ? (Math.random() < 0.5 ? rand(a.left, a.left + 60) : rand(a.right - 60, a.right)) : rand(a.left, a.right);
        p.ty = c.view === "chatroom" || c.inCall ? rand(a.bottom - 90, a.bottom) : rand(a.top + (a.bottom - a.top) * 0.4, a.bottom);
        p.until = p.now + 20;
      } else if (roll < 0.5) {              // 形を変えて遊ぶ
        p.action = "idle";
        const keys = ["ball", "tall", "flat", "onigiri", "cloud", "square"];
        p.target = SHAPES[keys[Math.floor(Math.random() * keys.length)]];
        p.until = p.now + rand(2.5, 4.5);
      } else if (roll < 0.57 && !calm) {
        p.action = "hop"; p.until = p.now + 1.2;
      } else if (roll < 0.63) {
        p.action = "idle"; p.wave = true; p.waveUntil = p.now + 1.8; p.until = p.now + 3; feel("happy", 2.5);
      } else {                              // じっとしている
        p.action = "idle"; p.until = p.now + rand(3, 9);
        p.look = [rand(-6, 6), rand(-3, 3)];
        if (p.now > p.quietUntil && Math.random() < 0.18) comment(randomLine(c.inCall ? "call" : "idle"), c.inCall ? "友だちと通話中で、少し静かになった" : `ひまなのでひとりごと。今は${new Date().toLocaleString("ja-JP", { month: "long", day: "numeric", weekday: "long", hour: "numeric" })}ごろ`);
      }
    };
    // 画像や動画を見つけたら、横に来て実際の中身を見る
    const watchScreen = () => {
      const found = p.drag ? null : findWatched();
      if (!found) { p.seeing = null; return; }
      const { el, rect } = found, a = area();
      const isVideo = el.tagName === "VIDEO";
      if (p.seeing?.el !== el) {
        p.seeing = { el, rect, since: p.now, side: Math.random() < 0.5 ? -1 : 1, gaze: [0.5, 0.5], gray: null, ended: false };
        if (p.now > p.stayUntil) {
          p.action = "walk";
          p.tx = clamp(p.seeing.side < 0 ? rect.left + 30 : rect.right - 30, a.left, a.right);
          p.ty = clamp(rect.bottom + 50, a.top, a.bottom);
        }
      }
      const s = p.seeing;
      s.rect = rect;
      // Gemini に実際の中身を見てもらう。画像は1回、動画は2秒おきの4コマをまとめて送る
      const key = el.currentSrc || el.src;
      if (s.key !== key) Object.assign(s, { key, frames: [], points: null, nextFrame: p.now + 1, asked: false, busy: false });
      const ready = isVideo ? !el.paused && el.readyState >= 2 : el.complete && el.naturalWidth > 0;
      if (ctx.current.eyes && ready && !s.busy && !s.asked && p.now > s.nextFrame && !document.hidden) {
        const frame = snapshot(el, isVideo ? 384 : 768);
        s.nextFrame = p.now + 2;
        if (frame) s.frames.push(frame);
        if (s.frames.length >= (isVideo ? 4 : 1)) {
          const frames = s.frames.splice(0);
          s.busy = true;
          if (!isVideo) s.asked = true;
          ask({ kind: isVideo ? "video" : "image", frames })
            .then(line => {
              if (p.seeing !== s || s.key !== key || !ctx.current.eyes) return;
              s.points = line.points?.length ? line.points : null; s.pointsAt = p.now;
              comment(line);
            })
            .catch(() => { if (!isVideo) comment({ mood: "sad", text: "うまく見えなかった…" }); })
            .finally(() => { s.busy = false; s.nextFrame = p.now + 20; });
        }
      }
      const seen = (isVideo ? el.readyState >= 2 : el.complete && el.naturalWidth) ? sightOf(el, s.gray) : null;
      if (seen) {
        s.gray = seen.gray;
        // 動画は動いた場所を目で追う
        // Gemini が注目した場所を順番に見る
        const spot = s.points?.[Math.floor((p.now - s.pointsAt) / 1.3) % s.points.length];
        s.gaze = isVideo && seen.at && seen.motion > 0.03 ? seen.at : spot || [0.5, 0.5];
        if (isVideo && !el.paused && seen.motion > 0.12 && p.now - p.excitedAt > 9) {
          p.excitedAt = p.now;
          comment({ mood: "surprised", text: Math.random() < 0.5 ? "おおっ！" : "場面が変わった！" }, ctx.current.eyes ? null : "一緒に見ている動画で大きく場面が変わった（中身は見えていない）");
        }
      }
      if (isVideo && el.ended && !s.ended) { s.ended = true; comment({ mood: "happy", text: "おもしろかった！" }, "一緒に見ていた動画が終わった"); }
      // 画像は少し眺めてから、見えた色や明るさをひとこと
      const src = el.currentSrc || el.src;
      if (!ctx.current.eyes && p.now - s.since > 1.8 && !p.sawSrc.has(src) && (!isVideo || !el.paused)) {
        if (p.sawSrc.size > 200) p.sawSrc.clear();
        p.sawSrc.add(src);
        const [mood, text] = describe(seen);
        comment({ mood, text }, `画面の画像や動画を眺めている。わかるのは明るさと色の印象だけ: ${text}`);
      }
    };

    const tick = stamp => {
      const dt = Math.min(0.05, (stamp - last) / 1000);
      last = stamp; p.now += dt;
      const a = area();
      if (p.x === null) { p.x = a.right - 20; p.y = a.bottom; }
      if (p.now > p.scanAt) { p.scanAt = p.now + 0.35; watchScreen(); }
      // たまに立ち止まって、こっちをじっと見る
      if (ctx.current.game) { p.action = "idle"; p.until = p.now + 1; p.mood = "stare"; p.moodUntil = p.now + 0.5; p.target = SHAPES.normal; }
      else if (p.now > p.nextStare && !p.drag && !ctx.current.menu && p.now > p.moodUntil) {
        p.action = "stare"; p.target = SHAPES.normal; p.until = p.now + rand(2.2, 3.5);
        feel("stare", p.until - p.now);
        p.nextStare = p.now + rand(18, 40);
      }
      p.zoom += ((ctx.current.game ? 2.6 : p.giant ? Math.min(window.innerWidth, window.innerHeight) / 85 : p.action === "stare" && p.mood === "stare" ? 1.3 : 1) - p.zoom) * (1 - Math.exp(-dt * 5));
      if (p.action !== "held") {
        if (p.action === "walk") {
          const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy), v = 55 * dt;
          if (d <= v) { p.x = p.tx; p.y = p.ty; p.action = "idle"; p.until = p.now + rand(1.5, 5); }
          else { p.x += (dx / d) * v; p.y += (dy / d) * v; p.look = [clamp(dx / 10, -8, 8), clamp(dy / 20, -3, 3)]; }
        }
        if (p.now > p.until && !ctx.current.menu && !p.seeing) next();
        p.x = clamp(p.x, a.left, a.right); p.y = clamp(p.y, a.top, a.bottom);
      }
      // 形は少しずつ目標に近づける
      const k = 1 - Math.exp(-dt * 7);
      for (const key in p.shape) p.shape[key] += (p.target[key] - p.shape[key]) * k;
      if (p.seeing) p.target = p.mood === "surprised" ? SHAPES.tall : SHAPES.normal;
      // 視線: 通話中は画面の中央（映像）を、それ以外はときどき指やマウスを追う
      let look = p.look;
      if (ctx.current.inCall && p.action !== "walk") look = [clamp((window.innerWidth / 2 - p.x) / 14, -9, 9), clamp((window.innerHeight * 0.4 - p.y) / 60, -6, 3)];
      else if (p.pointer && p.now - p.pointer.at < 1.5) look = [clamp((p.pointer.x - p.x) / 25, -8, 8), clamp((p.pointer.y - p.y + 60) / 50, -4, 4)];
      if (p.seeing && p.action !== "walk") {
        const [x, y] = toScreen(p.seeing.el, p.seeing.rect, p.seeing.gaze);
        look = [clamp((x - p.x) / 14, -9, 9), clamp((y - (p.y - 60)) / 20, -8, 5)];
      }
      if (p.mood === "stare") look = [0, 0];
      const eye = p.seeing ? 1 - Math.exp(-dt * 18) : k;
      p.gx += (look[0] - p.gx) * eye; p.gy += (look[1] - p.gy) * eye;
      if (p.now > p.blinkAt) { p.blink = !p.blink; p.blinkAt = p.now + (p.blink ? 0.13 : rand(1.5, 4.5)); }
      if (p.now > p.moodUntil) p.mood = "neutral";
      if (p.now > p.waveUntil) p.wave = false;
      const el = root.current;
      if (el && svg.current) {
        const [px, py] = ctx.current.game ? [window.innerWidth / 2, Math.max(270, window.innerHeight - 490)] : p.giant ? [window.innerWidth / 2, window.innerHeight * 0.85] : [p.x, p.y];
        el.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px)`;
        el.style.setProperty("--shift", `${clamp(p.x, 100, window.innerWidth - 100) - p.x}px`);
        svg.current.innerHTML = draw(p, p.now);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    const point = e => { p.pointer = { x: e.clientX, y: e.clientY, at: p.now }; };
    window.addEventListener("pointerdown", point, true);
    window.addEventListener("pointermove", point, true);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("pointerdown", point, true); window.removeEventListener("pointermove", point, true); };
  }, [hidden]);

  useEffect(() => () => clearTimeout(pet.current.bubbleTimer), []);

  // 通話の出来事
  useEffect(() => {
    if (inCall) { const p = pet.current; p.until = 0; comment({ mood: "happy", text: "通話だ！ぼくも見る" }, "通話が始まった"); }
  }, [inCall]);
  useEffect(() => {
    const on = e => {
      if (ctx.current.hidden) return;
      if (e.detail === "draw") comment({ mood: "surprised", text: "お、なにか描いてる！" }, "通話で誰かが絵を描き始めた");
      else if (e.detail === "reaction" && pet.current.now > pet.current.quietUntil - 14) comment({ mood: "laugh", text: "わー！いいね！" }, "誰かがリアクションを送った");
    };
    window.addEventListener("mascot-event", on);
    return () => window.removeEventListener("mascot-event", on);
  }, []);

  // 開いているトークの新しい発言に、ときどき感想を言う
  useEffect(() => {
    if (!chatId || hidden) return;
    let lastId = null, first = true, disposed = false, timer;
    const stop = onSnapshot(query(dataCol(db, appId, "chats", chatId, "messages"), orderBy("createdAt", "asc"), limitToLast(1)), snap => {
      const doc = snap.docs[snap.docs.length - 1];
      const changed = doc && doc.id !== lastId;
      if (doc) lastId = doc.id;
      const opening = first;
      first = false;
      if (!changed) return;
      const message = doc.data();
      if (ctx.current.blocked?.includes(message.senderId)) return;
      const local = reactTo(message);
      // 開いた直後はたまに。新しい発言は、大事そうなものは必ず、ほかはときどき
      const chance = opening ? 0.35 : local?.sure ? 1 : 0.4;
      if (Math.random() > chance) return;
      clearTimeout(timer);
      timer = setTimeout(async () => {
        let line = ctx.current.ai && local ? { ...local, text: "" } : local;
        if (COMMENTS && ctx.current.ai && message.type === "text" && !opening) {
          try {
            const token = await ctx.current.user.getIdToken();
            const res = await fetch("/api/mascot", { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${token}` }, body: JSON.stringify({ text: String(message.content).slice(0, 200), recent: pet.current.said }) });
            if (res.ok) line = await res.json();
          } catch { /* つながらないときは端末内のセリフを使う */ }
        }
        if (!disposed && line) comment(line);
      }, 900);
    }, () => {});
    return () => { disposed = true; clearTimeout(timer); stop(); };
  }, [db, appId, chatId, hidden]);

  const down = e => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = pet.current;
    p.drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: p.x - e.clientX, oy: p.y - e.clientY, moved: false };
  };
  const move = e => {
    const p = pet.current, d = p.drag;
    if (!d || d.id !== e.pointerId) return;
    if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 7) return;
    if (!d.moved) { d.moved = true; setMenu(false); comment(randomLine("drag"), "指でつまんで持ち上げられた"); p.action = "held"; p.target = SHAPES.tall; }
    p.x = clamp(e.clientX + d.ox, 30, window.innerWidth - 30);
    p.y = clamp(e.clientY + d.oy, 90, window.innerHeight - 4);
  };
  const up = e => {
    const p = pet.current, d = p.drag;
    if (!d || d.id !== e.pointerId) return;
    p.drag = null;
    if (d.moved) {
      // 置いた場所で30秒じっとする
      p.action = "idle"; p.target = SHAPES.normal; p.until = p.now + 30; p.stayUntil = p.now + 30;
      comment(randomLine("dropped"), "持ち上げられて、別の場所に置かれた");
      return;
    }
    tap();
  };
  const tap = () => {
    const p = pet.current;
    p.pokes = [...p.pokes.filter(t => p.now - t < 6), p.now];
    p.action = "idle"; p.until = p.now + 5;
    comment(randomLine(p.pokes.length >= 4 ? "angry" : "poke"), p.pokes.length >= 4 ? "何度も続けてつつかれた" : "指でつつかれた");
    setMenu(m => !m);
  };
  const toggleHidden = value => { writeLocal("mascotHidden", value ? "1" : ""); setHidden(value); setMenu(false); setBubble(""); setGame(false); setTalk(false); };

  if (hidden) return <button className="mascot-call" aria-label="マスコットを呼ぶ" onClick={() => toggleHidden(false)}>• –•</button>;
  return <>
    {cam && <video className="mascot-cam" aria-label="カメラ使用中" autoPlay muted playsInline ref={v => { if (v && v.srcObject !== cam) v.srcObject = cam; }} />}
  {talk && <MascotPanel user={user} ask={async body => ask(account && body.kind === "chat" ? { ...body, account: await accountSummary(user, db, appId) } : body)} history={talkLog} onMood={m => feel(m, 4)} onJanken={() => { setTalk(false); setGame(true); }} onClose={() => setTalk(false)} />}
  {game && <MascotJanken onHand={h => { pet.current.hand = h; setBubble(""); }} onResult={m => { addBond(1); setTimeout(() => feel(m, 3), 600); }} onClose={() => setGame(false)} />}
  {prank && <>
    {(prank.kind === "steps" || prank.kind === "stickers") && <div className="mascot-steps" aria-hidden="true">{Array.from({ length: prank.kind === "steps" ? 9 : 24 }, (_, i) => <span key={i} style={prank.kind === "steps" ? { left: `${10 + i * 9 + (i % 2) * 6}%`, top: `${82 - i * 8}%`, animationDelay: `${i * 0.25}s` } : { left: `${(i % 4) * 25 + (i * 7) % 12}%`, top: `${Math.floor(i / 4) * 16 + (i * 5) % 9}%`, fontSize: 72, animationDelay: `${i * 0.08}s` }}>{prank.kind === "steps" ? "🐾" : "🍙"}</span>)}</div>}
    <button className="mascot-prank" onClick={() => endPrank.current?.()}>😈 いたずら中：{prank.note}（エラーではありません）<b>やめて</b></button>
  </>}
    {menu && <div className="mascot-menu">
      <button className="mascot-stow" onClick={() => toggleHidden(true)}>しまう</button>
      <button onClick={() => setMenu(false)}>閉じる</button>
      <button onClick={() => { setMenu(false); if (Date.now() - pettedAt.current > 60000) { pettedAt.current = Date.now(); addBond(1); }
        pet.current.thoughtAt = -10; comment({ mood: "love", text: "えへへ、うれしい" }, "頭をなでてもらった"); }}>なでる</button>
      {COMMENTS && <button aria-pressed={ai} onClick={() => {
        if (!ai && !window.confirm("AIの感想をオンにすると、開いているトークの新しい文章（相手の発言も含む）や、アプリでの出来事が Google の Gemini に送られます。無料枠では製品改善に使われることがあります。オンにしますか？")) return;
        writeLocal("mascotAi", ai ? "" : "1"); setAi(!ai); setMenu(false);
      }}>AI感想: {ai ? "ON" : "OFF"}</button>}
      <button aria-pressed={eyes} onClick={() => {
        if (!eyes && !window.confirm("オンにすると、画面に表示した画像や動画のコマ（友だちが送ったものも含む）が Google の Gemini に送られます。無料枠では製品改善に使われることがあります。オンにしますか？")) return;
        writeLocal("mascotVision", eyes ? "" : "1"); setEyes(!eyes); setMenu(false);
      }}>一緒に見る: {eyes ? "ON" : "OFF"}</button>
      <button aria-pressed={face} onClick={() => {
        if (!face && !window.confirm("オンにすると、ときどき前面カメラが数秒オンになり、顔の写真1枚が Google の Gemini に送られます（アプリには保存しません。無料枠では製品改善に使われることがあります）。オンにしますか？")) return;
        writeLocal("mascotFace", face ? "" : "1"); setFace(!face); setMenu(false);
        if (!face) lookAtFace(true);
      }}>表情チェック: {face ? "ON" : "OFF"}</button>
      <button aria-pressed={mischief} onClick={() => {
        if (!mischief && !window.confirm("オンにすると、マスコットがときどきいたずらします。大きくなって画面をふさぐ、短いテキストファイルをダウンロードする、通話中にあなたのカメラを5秒ほどオフにする（相手にも映らなくなります）などです。オンにしますか？")) return;
        writeLocal("mascotPrank", mischief ? "" : "1"); setMischief(!mischief); setMenu(false);
      }}>いたずら: {mischief ? "ON" : "OFF"}</button>
      <button aria-pressed={account} onClick={() => {
        if (!account && !window.confirm("オンにすると、「話す」で話しかけたときに、あなたの名前・誕生日・コイン残高・友だちの名前・予定・投稿・最近のトーク（友だちの発言も含む）が Google の Gemini に送られます。無料枠では製品改善に使われることがあります。オンにしますか？")) return;
        writeLocal(`mascotAccount:${user.uid}`, account ? "" : "1"); setAccount(!account); setMenu(false);
      }}>アカウント参照: {account ? "ON" : "OFF"}</button>
      <button onClick={() => { setMenu(false); setBubble(""); setTalk(true); }}>話す・遊ぶ</button>
      <button onClick={() => { setMenu(false); setTalk(false); setBubble(""); endPrank.current?.(); setGame(true); }}>じゃんけん</button>
      <button onClick={async () => {
        setMenu(false);
        say({ mood: "neutral", text: "AIに聞いてみるね…" });
        try { say(await ask({ situation: "接続テスト。元気にあいさつする" })); window.alert("AI接続OK：Gemini から返事が来ました"); }
        catch (e) { window.alert(`AI接続NG：${e.message}`); }
      }}>AIテスト</button>
    </div>}
  <div ref={root} className="mascot">
    {bubble && <div role="status" className="mascot-bubble">{bubble}</div>}
    <svg ref={svg} width={W * SCALE} height={H * SCALE} viewBox={`0 0 ${W} ${H}`} aria-hidden="true" />
    <button className="mascot-hit" aria-label="マスコット（ドラッグで移動、タップでメニュー）" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onClick={e => { if (e.detail === 0) tap(); }} />
  </div>
  </>;
}
