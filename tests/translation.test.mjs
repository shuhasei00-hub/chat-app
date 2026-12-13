import test from "node:test";
import assert from "node:assert/strict";
import { detectLang, splitTranslation, translatedText, translateChunks } from "../src/line/translation.js";

test("日本語と絵文字は500バイト以内で分割し、空白や改行も維持する", async () => {
  const input = "あ".repeat(166) + "😀 何ですか？\n" + "あ".repeat(300);
  const parts = splitTranslation(input);
  assert.equal(detectLang("what"), "en");
  assert.equal(detectLang(input), "ja");
  assert.ok(parts.every(s => Buffer.byteLength(s) <= 500 && s.isWellFormed()));
  assert.equal(await translateChunks(input, async part => part), input);
  assert.equal(await translateChunks(input, async part => part.includes("😀") ? null : part), null);
});

test("利用上限やエラー文を訳文として表示しない", () => {
  const data = { responseStatus: 200, responseData: { translatedText: "何" } };
  assert.equal(translatedText(data), "何");
  assert.equal(translatedText({ ...data, quotaFinished: true }), null);
  assert.equal(translatedText({ ...data, responseStatus: 403 }), null);
  assert.equal(translatedText({ ...data, responseData: { translatedText: "MYMEMORY WARNING" } }), null);
});
