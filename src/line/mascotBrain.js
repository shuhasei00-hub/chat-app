// マスコットのひとこと（端末の中だけで判断する。外部には何も送らない）
const pick = list => list[Math.floor(Math.random() * list.length)];

// [パターン, 表情, セリフ, 必ず反応するか]
const RULES = [
  [/泊ま(り|る|っ|ら|れ)|お泊(ま)?り/, "happy", ["お泊まりするんだー", "泊まりに来るんだー！楽しみだね"], true],
  [/誕生日|たんじょうび|ハッピーバースデー/i, "love", ["誕生日！？おめでとー！", "ケーキある？"], true],
  [/おめでと/, "happy", ["おめでとー！", "わーい！"], true],
  [/ふざけ|なめん|うざ|きもい|しね|消えろ|ばか|バカ|あほ|アホ|むかつく|ムカつく|キレ|最悪/, "surprised", ["え、けんか…？", "ちょ、落ち着いて…！", "こわ…仲良くしよ？"], true],
  [/悲し|つらい|辛い|泣|さみし|寂し|ショック|むり…|無理…/, "sad", ["大丈夫…？", "なんか悲しそう…", "よしよし"], true],
  [/ごめん|すみません|すまん/, "sad", ["仲直りできるといいね", "ちゃんと謝れてえらい"], true],
  [/ありがと|サンキュ|感謝/i, "happy", ["いいね、ほっこりした", "どういたしまして（ぼくじゃないけど）"]],
  [/おはよ/, "happy", ["おはよー！", "朝だー"], true],
  [/おやすみ|寝る|ねむ|眠/, "sleepy", ["ふぁ…ぼくも眠い", "おやすみー"], true],
  [/疲れ|つかれ|しんど|だるい/, "sad", ["おつかれさま…", "ゆっくりしてね"]],
  [/ごはん|ご飯|ラーメン|焼肉|寿司|カレー|お腹|おなか|食べ|飲み/, "happy", ["おいしそう…", "ぼくも食べたい！"]],
  [/テスト|勉強|宿題|課題|受験|バイト|仕事|残業/, "neutral", ["がんばれー！", "えらいなぁ"]],
  [/旅行|遊ぼ|遊び|行こ|行く|映画|カラオケ|ゲーム/, "happy", ["いいなー、ぼくも行く！", "楽しそう！"]],
  [/好き|すき|かわいい|可愛い|大好き/, "shy", ["きゃー", "て、照れる…"]],
  [/ww|ｗ|笑|草|（笑）|www/i, "laugh", ["あはは！", "それは笑う"]],
  [/なんで|どうして|まじ|マジ|えっ|ほんと|本当/, "surprised", ["え、なになに？", "気になる…"]],
  [/[?？]$/, "neutral", ["どうなんだろうね", "返事まってるよー"]],
];
const BY_TYPE = {
  image: ["happy", ["写真だ！見せて見せて", "いい写真〜"]],
  video: ["surprised", ["動画きた！", "一緒に見る"]],
  sticker: ["laugh", ["そのスタンプいいね", "ぼくも使いたい"]],
  audio: ["surprised", ["声が届いた！"]],
  location: ["surprised", ["どこどこ？"]],
  poll: ["neutral", ["ぼくも投票したい"]],
  file: ["neutral", ["なんか届いたね"]],
  call_invite: ["happy", ["通話だって！", "出て出て！"]],
};

export function reactTo(message) {
  if (message.type !== "text") {
    const t = BY_TYPE[message.type];
    return t ? { mood: t[0], text: pick(t[1]), sure: false } : null;
  }
  const rule = RULES.find(r => r[0].test(message.content || ""));
  return rule ? { mood: rule[1], text: pick(rule[2]), sure: !!rule[3] } : null;
}

export const LINES = {
  idle: [["neutral", "ひまだなー"], ["happy", "ふんふん♪"], ["sleepy", "ちょっと眠い…"], ["neutral", "…じー"], ["sad", "かまってほしいな…"]],
  call: [["neutral", "じー…"], ["happy", "楽しそうだね"], ["surprised", "おお…！"], ["neutral", "ちゃんと見てるよ"]],
  poke: [["happy", "なあに？"], ["shy", "くすぐったい"], ["laugh", "えへへ"]],
  angry: [["angry", "もー！つつきすぎ！"], ["angry", "やめてってば！"]],
  drag: [["surprised", "わわっ"], ["surprised", "どこ行くの？"]],
  dropped: [["neutral", "ここにいるね"], ["sad", "じゃまだった…？"], ["happy", "ここ気に入った"]],
};
export const randomLine = key => { const [mood, text] = pick(LINES[key]); return { mood, text }; };
