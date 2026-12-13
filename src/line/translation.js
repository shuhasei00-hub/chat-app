// 便利ツール・トーク・Worker で同じ言語判定と MyMemory の制限を使う。
export const detectLang = (t) =>
  /[\u3040-\u30ff]/.test(t) ? "ja" : /[\uac00-\ud7af]/.test(t) ? "ko" : /[\u4e00-\u9fff]/.test(t) ? "zh-CN" : "en";

// MyMemory の q は UTF-8 で500バイトまで。句読点・空白を優先して分割する。
export function splitTranslation(text) {
  const chunks = [];
  const encoder = new TextEncoder();
  while (encoder.encode(text).length > 500) {
    let end = 0, size = 0, boundary = 0;
    for (const c of text) {
      size += encoder.encode(c).length;
      if (size > 500) break;
      end += c.length;
      if (size >= 300 && /[。！？.!?\s]/.test(c)) boundary = end;
    }
    const cut = boundary || end;
    chunks.push(text.slice(0, cut));
    text = text.slice(cut);
  }
  return chunks.concat(text);
}

export const memoryUrl = (text, from, to) =>
  "https://api.mymemory.translated.net/get?q=" + encodeURIComponent(text) + "&langpair=" + encodeURIComponent(from + "|" + to);

export function translatedText(data) {
  const text = data?.responseData?.translatedText;
  if (Number(data?.responseStatus) !== 200 || data?.quotaFinished || typeof text !== "string" ||
      !text.trim() || /MYMEMORY WARNING|QUERY LENGTH LIMIT/i.test(text)) return null;
  return text;
}

export async function translateChunks(text, translate) {
  const result = [];
  for (const part of splitTranslation(text)) {
    if (!part.trim()) { result.push(part); continue; }
    const value = await translate(part.trim());
    if (!value) return null;
    result.push(part.match(/^\s*/)[0] + value + part.match(/\s*$/)[0]);
  }
  return result.join("");
}
