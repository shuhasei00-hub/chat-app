import React, { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { readMedia } from "./messageMedia";

export function useChatMedia(m, db, appId, chatId, lastVideo) {
  const { id, type, content, hasChunks, chunkCount, mimeType, fileSize, isUploading, uploadFailed } = m;
  const video = type === "video";
  const legacy = typeof content === "string" && content.startsWith("blob:");
  const chunked = !!hasChunks || chunkCount > 0 || (video && legacy);
  const [loaded, setLoaded] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [nearby, setNearby] = useState(false);
  const container = useRef(null);
  const pending = !!isUploading && !hasChunks && !attempt;

  useEffect(() => {
    if (!video || nearby) return;
    if (!window.IntersectionObserver) { setNearby(true); return; }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) setNearby(true);
    }, { rootMargin: "240px" });
    observer.observe(container.current);
    return () => observer.disconnect();
  }, [video, nearby]);

  useEffect(() => {
    if (!chunked || pending || uploadFailed || (video && !nearby)) return;
    const controller = new AbortController();
    const { signal } = controller;
    let url;
    (async () => {
      // A stored blob: URL belongs to the previous document, even for the sender.
      // Only the File held by this chat session is safe to reuse.
      const local = video && !attempt && lastVideo?.current?.id === id && lastVideo.current.file;
      const blob = local || await readMedia({ db, appId, chatId, id, chunkCount, fileSize, mimeType, type }, signal);
      if (signal.aborted) return;
      url = URL.createObjectURL(blob);
      setLoaded({ url });
    })().catch(() => { if (!signal.aborted) setLoaded({ error: true }); });
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [db, appId, chatId, id, chunked, chunkCount, fileSize, mimeType, type, video, nearby, pending, uploadFailed, attempt, lastVideo]);

  const src = chunked ? loaded?.url : legacy ? null : content;
  const error = uploadFailed || loaded?.error || (video && !pending && !chunked && !src);
  const retry = () => {
    setLoaded(null);
    setAttempt(n => n + 1);
  };
  return { src, error, retry, container, checkLegacy: legacy && pending, loading: !error && (pending || (chunked && !src)) };
}

export function ChatVideo({ message, media, isMe, dim }) {
  const [unplayable, setUnplayable] = useState(false);
  const { src, container, error, retry } = media;
  const { preview, fileName, uploadFailed, isUploading } = message;
  const loading = isUploading ? (isMe ? "動画を送信中…" : "動画を受信中…") : "動画を読み込み中…";
  return <div ref={container} className="relative">
    {src && !unplayable ?
      <video data-watch src={src} poster={preview || undefined} controls playsInline preload="metadata"
        className={`max-w-full rounded-xl border border-white/50 shadow-md bg-black ${dim ? "brightness-50" : ""}`}
        onClick={e => e.stopPropagation()} onError={() => setUnplayable(true)} /> :
      <div className="relative rounded-xl overflow-hidden bg-black text-white min-h-[110px] min-w-[160px] flex items-center justify-center">
        {preview && <img src={preview} alt="" className="max-w-full max-h-56 opacity-50" />}
        <div className="absolute inset-0 flex flex-col justify-center items-center text-center text-xs gap-2 p-2 bg-black/40">
          {error || unplayable ? <>
            <span role="alert">{uploadFailed ? "動画を送信できませんでした" : unplayable ? "この端末で再生できません" : "動画を読み込めませんでした"}</span>
            <div className="flex gap-2" onClick={e => e.stopPropagation()}>
              {!uploadFailed && <button className="underline" onClick={() => { setUnplayable(false); retry(); }}>再読み込み</button>}
              {src && <a className="underline" href={src} download={fileName || "video"}>動画を保存</a>}
            </div>
          </> : <>
            <Loader2 className="animate-spin w-5 h-5" />
            <span role="status">{loading}</span>
            {media.checkLegacy && <button className="underline" onClick={e => { e.stopPropagation(); retry(); }}>保存済みの動画を確認</button>}
          </>}
        </div>
      </div>}
  </div>;
}
