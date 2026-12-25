// じゃんけんの手を端末の中で判定する（MediaPipe Hand Landmarker）。写真はどこにも送らない
const LIB = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";
const MODEL = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";
let loading = null;

export function loadHands() {
  loading = loading || (async () => {
    const { FilesetResolver, HandLandmarker } = await import(/* webpackIgnore: true */ `${LIB}/vision_bundle.mjs`);
    const files = await FilesetResolver.forVisionTasks(`${LIB}/wasm`);
    return HandLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: MODEL }, runningMode: "VIDEO", numHands: 1 });
  })().catch(e => { loading = null; throw e; });
  return loading;
}

// 21個の関節の位置から判定。指先が第2関節より手首から遠ければ「伸びている」
export function classify(points) {
  if (!points || points.length < 21) return null;
  const far = i => Math.hypot(points[i].x - points[0].x, points[i].y - points[0].y, (points[i].z || 0) - (points[0].z || 0));
  const [index, middle, ring, pinky] = [8, 12, 16, 20].map(tip => far(tip) > far(tip - 2) * 1.15);
  const count = [index, middle, ring, pinky].filter(Boolean).length;
  if (count === 0) return "rock";
  if (index && middle && !ring && !pinky) return "scissors";
  return count >= 3 ? "paper" : null;
}

// 同じ手が3回続いたら確定。timeout までに決まらなければ null
export async function readHand(detector, video, timeout = 3000) {
  const start = performance.now();
  let last = null, streak = 0;
  while (performance.now() - start < timeout) {
    const found = detector.detectForVideo(video, performance.now());
    const hand = classify(found.worldLandmarks?.[0]);
    streak = hand && hand === last ? streak + 1 : hand ? 1 : 0;
    last = hand;
    if (streak >= 3) return hand;
    await new Promise(r => setTimeout(r, 80));
  }
  return null;
}
