// 便利ツール（翻訳・為替・Wikipedia）のAPI呼び出し。サーバー側は functions/api/tools/[name].js
import { detectLang, memoryUrl, translatedText, translateChunks } from "./translation";
export { detectLang };
export const LANGS = [
  ["ja", "日本語"], ["en", "英語"], ["zh-CN", "中国語(簡体)"], ["zh-TW", "中国語(繁体)"], ["ko", "韓国語"],
  ["es", "スペイン語"], ["fr", "フランス語"], ["de", "ドイツ語"], ["it", "イタリア語"], ["pt", "ポルトガル語"],
  ["ru", "ロシア語"], ["th", "タイ語"], ["vi", "ベトナム語"], ["id", "インドネシア語"],
];

export const CURRENCIES = [
  ["JPY", "日本円"], ["USD", "米ドル"], ["EUR", "ユーロ"], ["GBP", "英ポンド"], ["CNY", "中国元"], ["KRW", "韓国ウォン"],
  ["AUD", "豪ドル"], ["CAD", "カナダドル"], ["CHF", "スイスフラン"], ["HKD", "香港ドル"], ["SGD", "シンガポールドル"],
  ["THB", "タイバーツ"], ["INR", "インドルピー"], ["NZD", "NZドル"],
];

const getJson = async (url) => {
  let res;
  try { res = await fetch(url); } catch { throw new Error("サーバーに接続できません"); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "取得に失敗しました");
  return data;
};

export const translateText = async (text, from, to) => {
  const q = text.trim();
  const source = from === "auto" ? detectLang(q) : from;
  if (!q || q.length > 500) throw new Error("1～500文字で入力してください");
  if (source === to) return q;
  const params = new URLSearchParams({ q, from: source, to });
  const response = await fetch("/api/tools/translate?" + params, { cache: "no-store" }).catch(() => null);
  const data = await response?.json().catch(() => null);
  if (response?.ok && data?.text) return data.text;
  if (response && response.status < 500 && !response.ok) throw new Error(data?.error || "翻訳できませんでした");

  // 中継経路の接続障害時だけ MyMemory の CORS API へ。認証情報や参照元は送らない。
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const result = await translateChunks(q, async part => {
      const res = await fetch(memoryUrl(part, source, to), {
        credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store", signal: controller.signal,
      });
      if (res.status === 429) return null;
      if (!res.ok) throw new Error();
      return translatedText(await res.json());
    });
    if (result) return result;
  } catch {
    throw new Error("翻訳サービスに接続できません。通信環境を確認して、もう一度お試しください");
  } finally { clearTimeout(timer); }
  throw new Error("翻訳できませんでした。言語の設定を確認するか、時間をおいてお試しください");
};

export const fetchRates = (from, toList) => getJson(`/api/tools/fx?from=${from}&to=${toList.join(",")}`);

export const wikiSearch = async (q) => (await getJson(`/api/tools/wiki?q=${encodeURIComponent(q)}`)).results || [];
export const wikiSummary = (title) => getJson(`/api/tools/wiki?title=${encodeURIComponent(title)}`);
