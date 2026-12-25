// マスコットが Gemini に見てもらうための、画像の切り出しと送信

// 画像・動画の今の1コマを縮小した JPEG(base64) にする。読めないもの（別サイトの画像など）は null
export function snapshot(el, max = 512) {
  try {
    const w = el.videoWidth || el.naturalWidth, h = el.videoHeight || el.naturalHeight;
    if (!w || !h) return null;
    const k = Math.min(1, max / Math.max(w, h));
    const c = Object.assign(document.createElement("canvas"), { width: Math.round(w * k), height: Math.round(h * k) });
    c.getContext("2d").drawImage(el, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.7).split(",")[1];
  } catch { return null; }
}

// 前面カメラを一瞬だけオンにして1枚撮り、必ずオフにする。写真は保存しない
export async function captureFace(onStream) {
  const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: 640 }, audio: false });
  try {
    onStream(stream);
    const video = Object.assign(document.createElement("video"), { muted: true, playsInline: true, srcObject: stream });
    await video.play();
    await new Promise(r => setTimeout(r, 1500)); // 明るさが安定するまで待つ
    return snapshot(video);
  } finally {
    stream.getTracks().forEach(t => t.stop());
    onStream(null);
  }
}

export async function askMascot(user, body) {
  const token = await user.getIdToken();
  const res = await fetch("/api/mascot", { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${token}` }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

// 画像内の座標(0〜1)を画面の座標へ（object-fit の余白や切り抜きも考慮）
export function toScreen(el, rect, [u, v]) {
  const w = el.videoWidth || el.naturalWidth, h = el.videoHeight || el.naturalHeight;
  const fit = el.tagName === "VIDEO" ? "contain" : getComputedStyle(el).objectFit;
  if (!w || !h || (fit !== "contain" && fit !== "cover")) return [rect.left + rect.width * u, rect.top + rect.height * v];
  const k = (fit === "cover" ? Math.max : Math.min)(rect.width / w, rect.height / h);
  return [rect.left + (rect.width - w * k) / 2 + w * k * u, rect.top + (rect.height - h * k) / 2 + h * k * v];
}
