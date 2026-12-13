(() => {
  const target = "yt-share-target-renderer";
  const panelSelector = "ytd-unified-share-panel-renderer, yt-unified-share-panel-renderer, tp-yt-paper-dialog, [role=dialog]";
  const allowed = new Set(["youtu.be", "youtube.com", "www.youtube.com", "music.youtube.com", "m.youtube.com"]);

  function sharedUrl(panel) {
    try {
      // ホームや関連動画でも、現在のページではなくコピー欄の最新のリンクを使う。
      const input = panel.querySelector("input#share-url, yt-copy-link-renderer input");
      const url = new URL(input.value);
      if (url.protocol === "https:" && allowed.has(url.hostname) && !url.port && !url.username && !url.password) return url.href;
    } catch { /* 読み込み中 */ }
    return null;
  }

  function install() {
    for (const first of document.querySelectorAll("yt-third-party-share-target-section-renderer, #share-targets")) {
      const item = first.querySelector(target);
      const row = item?.parentElement;
      const panel = first.closest(panelSelector);
      if (!row || !panel || row.querySelector("#chat-app-share")) continue;
      const button = document.createElement("button");
      button.type = "button";
      button.id = "chat-app-share";
      button.title = "チャットで共有";
      button.textContent = "チャット";
      button.addEventListener("click", event => {
        event.stopPropagation();
        if (!event.isTrusted) return;
        const link = sharedUrl(panel);
        if (!link) {
          button.textContent = "再試行";
          button.title = "共有リンクを読み込めません。共有画面を開き直してください";
          return;
        }
        const app = new URL("https://chat-app.shuhasei00.workers.dev/");
        app.searchParams.set("share_url", link);
        window.open(app.href, "_blank", "noopener,noreferrer");
      });
      row.insertBefore(button, item);
    }
  }

  // YouTube は画面遷移のたびに共有パネルを作り直す。動画再生中の文字更新は除外する。
  let pending = false;
  new MutationObserver(changes => {
    if (pending || !changes.some(c => Array.from(c.addedNodes).some(n => n.nodeType === 1))) return;
    pending = true;
    requestAnimationFrame(() => { pending = false; install(); });
  }).observe(document.body, { childList: true, subtree: true });
  install();
})();
