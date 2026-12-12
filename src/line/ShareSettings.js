import React, { useEffect, useState } from "react";
import { canInstall, installApp } from "./installPrompt";

export default function ShareSettings() {
  const [ready, setReady] = useState(canInstall);
  const [text, setText] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => {
    const update = () => setReady(canInstall());
    window.addEventListener("chat-install-ready", update);
    return () => window.removeEventListener("chat-install-ready", update);
  }, []);
  return <div className="p-4 space-y-3 text-sm">
    <p className="font-bold">YouTubeなどからこのアプリへ共有</p>
    <p className="text-xs text-gray-500 leading-relaxed">AndroidのChromeなどでアプリをインストールすると、対応する共有メニューに「チャット」が表示されます。YouTubeでは「共有」→「その他」から探してください。更新後に表示されない場合は、ブラウザーの更新を待つか再インストールしてください。</p>
    {ready ? <button className="px-4 py-2 bg-green-500 text-white rounded-xl" onClick={async () => { try { setNotice(await installApp() ? "インストールしました" : "インストールをキャンセルしました"); } catch { setNotice("ブラウザーのメニューからインストールしてください"); } }}>アプリをインストール</button> : <p className="text-xs text-gray-500">Chromeのメニュー →「アプリをインストール」（インストール済みの場合は不要）。</p>}
    <p className="text-xs text-gray-500">iPhone / iPadのSafariなどでは、このWebアプリをOSの共有先に追加できません。リンクをコピーして、ここに貼り付けてください。画像・動画ファイルの共有受信は対象外です。</p>
    <textarea aria-label="共有するリンクや文章" placeholder="リンクや文章を貼り付け" value={text} maxLength={10000} onChange={e => setText(e.target.value)} className="w-full p-3 bg-gray-100 rounded-xl" rows={3} />
    <button disabled={!text.trim()} className="px-4 py-2 bg-green-50 text-green-700 rounded-xl disabled:opacity-40" onClick={() => { window.dispatchEvent(new CustomEvent("chat-share", { detail: { text } })); setText(""); }}>共有先を選ぶ</button>
    {notice && <p role="status" className="text-xs">{notice}</p>}
  </div>;
}
