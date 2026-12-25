// マスコットの「目」: 画面に映っている画像・動画を実際に読み取る（端末の中だけで処理し、どこにも送らない）

// いちばんよく見えている画像・動画を探す。再生中の動画を優先する
export function findWatched() {
  let best = null, score = 0;
  document.querySelectorAll("[data-watch]").forEach(el => {
    const r = el.getBoundingClientRect();
    const w = Math.min(r.right, window.innerWidth) - Math.max(r.left, 0);
    const h = Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0);
    if (w < 110 || h < 90) return;
    const x = Math.max(r.left, 0) + w / 2, y = Math.max(r.top, 0) + h / 2;
    // ほかの画面の下に隠れているものは見えていない
    const top = document.elementsFromPoint(x, y).find(node => !node.closest(".mascot"));
    if (top !== el) return;
    const value = w * h * (el.tagName === "VIDEO" && !el.paused ? 10 : 1);
    if (value > score) { score = value; best = { el, rect: r }; }
  });
  return best;
}

const COLS = 32, ROWS = 18;
let canvas;
// 明るさ・色・動きのあった場所を調べる。読めない画像（別サイトのもの）は null
export function look(el, previous) {
  try {
    canvas ||= Object.assign(document.createElement("canvas"), { width: COLS, height: ROWS });
    const g = canvas.getContext("2d", { willReadFrequently: true });
    g.drawImage(el, 0, 0, COLS, ROWS);
    const data = g.getImageData(0, 0, COLS, ROWS).data;
    const gray = new Float32Array(COLS * ROWS);
    let light = 0, red = 0, green = 0, blue = 0, moved = 0, mx = 0, my = 0;
    for (let i = 0; i < gray.length; i++) {
      const r = data[i * 4], gr = data[i * 4 + 1], b = data[i * 4 + 2];
      gray[i] = r * 0.3 + gr * 0.59 + b * 0.11;
      light += gray[i]; red += r; green += gr; blue += b;
      const diff = previous ? Math.abs(gray[i] - previous[i]) : 0;
      if (diff > 18) { moved += diff; mx += (i % COLS) * diff; my += Math.floor(i / COLS) * diff; }
    }
    const n = gray.length;
    return {
      gray, light: light / n, color: [red / n, green / n, blue / n],
      motion: moved / n / 255,
      at: moved ? [mx / moved / (COLS - 1), my / moved / (ROWS - 1)] : null,
    };
  } catch { return null; }
}

export function describe(seen) {
  if (!seen) return ["neutral", "じーっ…"];
  const [r, g, b] = seen.color;
  if (seen.light < 55) return ["surprised", "暗いね…夜かな？"];
  if (seen.light > 205) return ["happy", "まぶしい！白っぽいね"];
  if (g > r * 1.08 && g > b * 1.08) return ["happy", "緑がいっぱいだ"];
  if (b > r * 1.12 && b >= g) return ["happy", "青くてきれい"];
  if (r > g * 1.25 && r > b * 1.25) return ["surprised", "赤が目立つね！"];
  return ["happy", Math.random() < 0.5 ? "いい感じ〜" : "ぼくも見てるよ"];
}
