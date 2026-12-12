import React, { useMemo, useState } from "react";
import { X, Search, Download, Link, MessageSquare, Clipboard, Star } from "lucide-react";
import { downloadText, exportMessages, messageLinks, messageText, readLocal, writeLocal, messageDate, senderName } from "./productivity";
import { SavedCallNote } from "./ChatActions";
import { ymd } from "./common";

export default function ChatTools({ uid, chatId, favorites, messages, users, title, text, onInsert, onClose, onLoadMore, canLoadMore, onJump }) {
  const [tab, setTab] = useState("search");
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("all");
  const [sender, setSender] = useState("");
  const [date, setDate] = useState("");
  const [onlyStars, setOnlyStars] = useState(false);
  const senders = useMemo(() => [...new Map(messages.map(m => [m.senderId, senderName(m, users, uid)]))], [messages, users, uid]);
  const [notice, setNotice] = useState("");
  const key = `chat.templates.v1:${uid}`;
  const [templates, setTemplates] = useState(() => {
    try { const saved = JSON.parse(readLocal(key, "null")); if (Array.isArray(saved)) return saved.filter(s => typeof s === "string").slice(0, 20); } catch {}
    return ["ありがとうございます！", "了解しました。", "少し遅れます。", "今から通話できますか？"];
  });
  const [custom, setCustom] = useState("");
  const results = useMemo(() => messages.filter(m =>
    (kind === "all" || m.type === kind) &&
    (!sender || m.senderId === sender) &&
    (!date || (messageDate(m) && ymd(messageDate(m)) === date)) &&
    (!onlyStars || favorites.ids.includes(m.id)) &&
    messageText(m).normalize("NFKC").toLocaleLowerCase().includes(query.trim().normalize("NFKC").toLocaleLowerCase())
  ), [messages, query, kind, sender, date, onlyStars, favorites.ids]);
  const links = useMemo(() => messageLinks(messages), [messages]);
  const saveTemplates = next => { setTemplates(next); if (!writeLocal(key, JSON.stringify(next))) setNotice("端末に保存できませんでした。この画面を閉じるまで利用できます。"); };
  const insert = value => { onInsert(text ? `${text}\n${value}` : value); onClose(); };
  const copy = async value => { try { await navigator.clipboard.writeText(value); setNotice("コピーしました"); } catch { setNotice("コピーできませんでした。文章を選択してコピーしてください。"); } };
  return <div className="fixed inset-0 z-[650] bg-black/40 flex items-end justify-center" onClick={onClose}>
    <section role="dialog" aria-modal="true" aria-label="トークの便利機能" className="bg-white w-full max-w-[430px] rounded-t-3xl flex flex-col max-h-[85dvh]" onClick={e => e.stopPropagation()}>
      <header className="p-4 flex items-center gap-3 border-b"><h2 className="font-bold flex-1">トークの便利機能</h2><button aria-label="便利機能を閉じる" onClick={onClose}><X size={22} /></button></header>
      <nav className="grid grid-cols-4 gap-1 p-2">{[["search", Search, "検索"], ["links", Link, "リンク"], ["templates", MessageSquare, "定型文"], ["export", Download, "保存"]].map(([id, Icon, label]) => <button key={id} onClick={() => setTab(id)} aria-pressed={tab === id} className={`rounded-xl p-2 text-xs flex flex-col items-center gap-1 ${tab === id ? "bg-green-50 text-green-700" : "text-gray-500"}`}><Icon size={18} />{label}</button>)}</nav>
      <div className="p-4 overflow-y-auto space-y-3 min-h-0">
        {notice && <p role="status" className="text-xs text-green-700">{notice}</p>}
        {["search", "links", "export"].includes(tab) && <div className="text-xs text-gray-500">読み込み済み {messages.length} 件が対象です。{canLoadMore && <button className="text-green-700 underline ml-2" onClick={onLoadMore}>さらに50件読み込む</button>}</div>}
        {tab === "search" && <>
          <input autoFocus aria-label="メッセージを検索" className="w-full p-3 bg-gray-100 rounded-xl" placeholder="キーワードを入力" value={query} onChange={e => setQuery(e.target.value)} />
          <div className="grid grid-cols-2 gap-2 text-sm">
            <select aria-label="メッセージの種類" className="p-2 border rounded-xl min-w-0" value={kind} onChange={e => setKind(e.target.value)}>{[["all", "全種類"], ["text", "文章"], ["image", "写真"], ["video", "動画"], ["audio", "音声"], ["file", "ファイル"]].map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select>
            <select aria-label="送信者で絞り込む" className="p-2 border rounded-xl min-w-0" value={sender} onChange={e => setSender(e.target.value)}>
              <option value="">全員</option>
              {senders.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select>
            <input aria-label="日付で絞り込む" type="date" className="border p-1.5 rounded-xl w-full min-w-0 text-xs" value={date} onChange={e => setDate(e.target.value)} />
            <button aria-pressed={onlyStars} onClick={() => setOnlyStars(!onlyStars)} className={`flex items-center justify-center gap-1 text-xs rounded-xl border ${onlyStars ? "bg-yellow-50 text-yellow-800 border-yellow-400" : ""}`}><Star size={14} fill={onlyStars ? "#fbbf24" : "none"}/>お気に入り</button>
          </div>
          {(sender || date || query || onlyStars || kind !== "all") && <button className="text-green-700 text-xs" onClick={() => {setQuery(""); setSender(""); setKind("all"); setDate(""); setOnlyStars(false);}}>条件をクリア</button>}
          {onlyStars && <p className="text-xs text-gray-500">星印はこの端末に保存します。{canLoadMore && "古い発言は「さらに50件読み込む」で探せます。"}</p>}
          <p className="text-xs text-gray-500">{results.length} 件 · タップすると元のメッセージへ移動</p>
          {results.slice().reverse().map(m => {
            const starred = favorites.ids.includes(m.id);
            return <div key={m.id} className="flex items-center border rounded-xl">
              <button className="flex-1 min-w-0 text-left p-3" onClick={() => { onClose(); onJump(m.id); }}>
                <span className="block text-xs text-green-700 truncate">{senderName(m, users, uid)}　{messageDate(m)?.toLocaleDateString("ja-JP")}</span>
                <span className="block text-sm whitespace-pre-wrap break-words">{messageText(m).slice(0, 350)}</span>
              </button>
              <button aria-label={starred ? "お気に入りを解除" : "お気に入りに追加"} aria-pressed={starred} className="p-3" onClick={() => favorites.toggle(m.id)}>
                <Star size={18} color={starred ? "#a16207" : "#9ca3af"} fill={starred ? "#fbbf24" : "none"}/>
              </button>
            </div>;
          })}
          {!results.length && <p className="text-sm text-gray-500">一致するメッセージはありません。</p>}
        </>}
        {tab === "links" && <>{links.map(url => <div key={url} className="p-3 border rounded-xl flex gap-2 items-center"><a href={url} target="_blank" rel="noopener noreferrer" className="text-green-700 text-sm break-all flex-1">{url}</a><button aria-label="リンクをコピー" onClick={() => copy(url)}><Clipboard size={18} /></button></div>)}{!links.length && <p className="text-sm text-gray-500">リンクはありません。</p>}</>}
        {tab === "templates" && <>
          <p className="text-xs text-gray-500">選ぶと入力欄に追加します。送信は送信ボタンで行います。自作の定型文はこの端末に保存します。</p>
          {templates.map((value, i) => <div key={i} className="flex gap-2"><button onClick={() => insert(value)} className="flex-1 text-left p-3 bg-gray-50 rounded-xl text-sm whitespace-pre-wrap">{value}</button><button aria-label={`${value}を削除`} onClick={() => saveTemplates(templates.filter((_, index) => index !== i))}><X size={16} /></button></div>)}
          <textarea aria-label="定型文を作成" className="w-full p-3 border rounded-xl" placeholder="自分の定型文を追加" maxLength={500} value={custom} onChange={e => setCustom(e.target.value)} />
          <button disabled={!custom.trim() || templates.length >= 20} className="text-green-700 disabled:opacity-40" onClick={() => { saveTemplates([...templates, custom.trim()]); setCustom(""); }}>追加（最大20件）</button>
        </>}
        {tab === "export" && <><p className="text-sm text-gray-500">読み込み済みのトークをテキストファイルに保存します。添付ファイルの本体は含まれません。</p><button className="w-full p-3 bg-green-500 text-white rounded-xl" onClick={() => downloadText(exportMessages(messages, users, title), `${title || "トーク"}.txt`)}>トーク履歴を保存</button><button className="w-full p-3 bg-gray-100 rounded-xl" onClick={() => copy(exportMessages(messages, users, title))}>トーク履歴をコピー</button><p className="text-xs text-gray-500">入力中の文章はトークごと・アカウントごとに、この端末へ自動保存されます。</p></>}
        {tab === "export" && <SavedCallNote uid={uid} chatId={chatId} onCopy={copy} />}
      </div>
    </section>
  </div>;
}
