// Browser smoke test. Firebase writes are captured in memory and network access is blocked.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { build } from "esbuild";
import { chromium } from "@playwright/test";
import postcss from "postcss";
import tailwind from "tailwindcss";

const fixture = `
import React from 'react';
import { createRoot } from 'react-dom/client';
import { ChatRoomView, VideoCallView, GroupCallView } from './src/App';
import { LaunchNotifier } from './src/line/notify';
import { captureIncomingShare } from './src/line/shareTarget';
import { getPushStatus } from './src/line/pushClient';
window.checkStatus = getPushStatus;
import ToolsView from './src/line/ToolsView';
import ShareSettings from './src/line/ShareSettings';
captureIncomingShare();
localStorage.setItem('notifyBannerDismissed', '1');
window.writes = [];
const user = { uid: 'me' };
const allUsers = [{uid:'me',name:'自分'}, { uid:'friend', name:'田中' }];
const chats = [{id:'chat',participants:['friend','me']}, {id:'group',isGroup:true,name:'テストグループ',participants:['me','friend']}, {id:'hidden',isGroup:true,name:'非表示',participants:['me']}];
const props = { user, allUsers, chats, profile:{uid:'me',name:'自分'}, activeChatId:'chat', hiddenChats:['hidden'], mutedChats:[], db:{}, appId:'test', showNotification:()=>{} };
const mode = new URLSearchParams(location.search).get('mode');
const Call = mode === 'group' ? GroupCallView : VideoCallView;
const root = createRoot(document.getElementById('root'));
function render() {
  root.render(mode === 'call' || mode === 'group' ?
    <Call user={user} chatId={mode === 'group' ? 'group' : 'chat'} room={{...props,chat:chats[mode==='group'?1:0]}} callData={{sessionId:'demo',callerId:'me'}} onEndCall={()=>{}} /> :
    <div className="relative flex flex-col h-screen max-w-[430px] mx-auto">
      {mode === 'translate' ? <ToolsView /> : mode === 'chat' ? <ChatRoomView {...props} /> : <ShareSettings />}
      <LaunchNotifier {...props}/>
    </div>);
}
render();
window.refreshFixture = render;
`;
const mock = `
const clipTest = new URLSearchParams(location.search).has('clip');
const clip = () => JSON.parse(sessionStorage.getItem('clip') || 'null');
const snapshot = path => ({
  docs: path.endsWith('/messages') ? [
    { id:'first',data:()=>({type:'text',senderId:'me',content:'集合は午後です',createdAt:new Date(2026,11,12,10).getTime(),readBy:['me']}) },
    { id:'second',data:()=>({type:'text',senderId:'friend',content:'https://youtu.be/abc',createdAt:new Date(2026,11,11,10).getTime(),readBy:['me']}) },
    ...(clipTest && clip() ? [{id:'clip',data:clip}] : []),
    ...(window.moreMessages || [])
  ] : [], data:()=>({}), exists:()=>false, docChanges:()=>[], forEach:()=>{}
});
const path = (...args) => args.join('/');
const pass = x=>x;
module.exports = new Proxy({
  initializeApp:()=>({}), getAuth:()=>({}), getFirestore:()=>({}),
  collection:path, doc:(...args)=>clipTest && args.length===1 ? {id:'clip'} : path(...args), query:pass, increment:pass, serverTimestamp:Date.now,
  where:pass, orderBy:pass, limitToLast:pass, arrayUnion:pass, onSnapshot:(ref,cb)=>{
    if(clipTest && ref.endsWith('/messages')) window.refreshClip=()=>cb(snapshot(ref));
    if(ref.endsWith('/messages')) window.appendMessages=n=>{
      const start=window.moreMessages?.length || 0;
      window.moreMessages=[...(window.moreMessages || []),...Array.from({length:n},(_,i)=>({
        id:'extra'+(i+start),data:()=>({type:'text',senderId:'friend',content:'テスト'+(i+start),readBy:['me']})
      }))];
      cb(snapshot(ref));
    };
    cb(snapshot(ref));return ()=>{};
  },
  getDocs:async ref=>{
    if (clipTest && ref.endsWith('/clip/chunks')) {
      const docs = Object.keys(sessionStorage).filter(k=>k.startsWith(ref+'/')).sort()
        .map(k=>({data:()=>JSON.parse(sessionStorage.getItem(k))}));
      return {docs};
    }
    return snapshot(ref);
  },
  getDoc:async ref=>{
    if (!clipTest || !ref.includes('/clip/chunks/')) return snapshot(ref);
    const record = JSON.parse(sessionStorage.getItem(ref));
    if(window.denyRead) throw Object.assign(new Error("denied"),{code:"permission-denied"});
    return {exists:()=>!!record, data:()=>record};
  },
  updateDoc:async(ref,patch)=>{
    if (clipTest && ref.id==='clip') {
      sessionStorage.setItem('clip',JSON.stringify({...clip(),...patch}));
      window.refreshClip();
    }
  },
  setDoc:async (ref,msg)=>{
    if (clipTest && ref.id==='clip') {
      sessionStorage.setItem('clip',JSON.stringify(msg));
      window.refreshClip();
    } else if(clipTest && String(ref).includes('/clip/chunks/')) sessionStorage.setItem(ref,JSON.stringify(msg));
    else window.writes.push(msg);
  }, addDoc:async(ref,msg)=>window.writes.push(msg),
  writeBatch:()=>{let msg,update;return {set:(ref,data)=>{msg=data},update:(ref,data)=>{update=data},commit:async()=>{
    if(window.failNext){window.failNext=false;throw Error('offline')}
    window.writes.push({msg,update});
  }}}
}, {get:(o,k)=>o[k] || pass});
`;
const bundle = await build({
  stdin:{ contents:fixture, resolveDir:process.cwd(), loader:"jsx" },
  define:{ "process.env.NODE_ENV":'"production"', "process.env.PUBLIC_URL":'""' },
  loader:{".js":"jsx"}, bundle:true, write:false,
  plugins:[{name:"local-fixtures",setup(api){
    api.onResolve({filter:/^firebase\//},args=>({path:args.path,namespace:"mock"}));
    api.onLoad({filter:/.*/,namespace:"mock"},()=>({contents:mock}));
    api.onLoad({filter:/[\\/]src[\\/]App\.js$/},args=>({loader:"jsx",contents:readFileSync(args.path,"utf8")+"\nexport {ChatRoomView, VideoCallView, GroupCallView};"}));
  }}]
});
const styles = await postcss([tailwind({content:["./src/**/*.js"]})]).process(readFileSync("src/styles.css","utf8"), {from:undefined});
const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL || "chrome", args:["--use-fake-device-for-media-stream","--use-fake-ui-for-media-stream"]});
try {
  const page = await browser.newPage({viewport:{width:360,height:740}, serviceWorkers:"block"});
  // Keep ICE local and answer the real offer with a second peer on this machine.
  await page.addInitScript(() => {
    const Peer = window.RTCPeerConnection;
    const gathered = async pc => {
      if(pc.iceGatheringState === "complete") return;
      await new Promise(resolve => pc.addEventListener("icegatheringstatechange", () => {
        if(pc.iceGatheringState === "complete") resolve();
      }));
    };
    window.RTCPeerConnection = class LocalPeer extends Peer {
      constructor() { super({iceServers:[]}); window.localPeer = this; }
      async setLocalDescription(desc) {
        await super.setLocalDescription(desc);
        if(desc.type !== "offer") return;
        const other = new Peer({iceServers:[]});
        window.answeringPeer = other;
        await gathered(this);
        await other.setRemoteDescription(this.localDescription);
        const stream = new MediaStream(this.getSenders().map(sender=>sender.track).filter(Boolean));
        stream.getTracks().forEach(t=>other.addTrack(t, stream));
        await other.setLocalDescription(await other.createAnswer());
        await gathered(other);
        await this.setRemoteDescription(other.localDescription);
      }
    };
  });
  page.setDefaultTimeout(5000);
  page.setDefaultNavigationTimeout(20000);
  const errors=[];
  page.on("pageerror", e=>{errors.push(e.message); console.error(e.message)});
  await page.route("**/*", route=>{
    const url=new URL(route.request().url());
    if(url.hostname !== "localhost") return route.abort();
    if(url.pathname === "/app.js") return route.fulfill({contentType:"application/javascript",body:bundle.outputFiles[0].text});
    return route.fulfill({contentType:"text/html; charset=utf-8",body:'<!doctype html><meta name="viewport" content="width=device-width"><style>'+styles.css+'</style><div id="root"></div><script src="/app.js"></script>'});
  });
  const visit = q=>page.goto("http://localhost/?"+q);
  const button = name=>page.getByRole("button",{name,exact:true});
  const fits = async()=>assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),true);
  const shot = async name=>{ if(process.env.SCREENSHOT_DIR) await page.screenshot({path:process.env.SCREENSHOT_DIR+"/"+name+".png"}); };
  // Recreate YouTube's dynamic panel, including a timestamp changed after opening.
  const yt = await browser.newPage();
  await yt.route("**/*", route => route.abort());
  await yt.setContent('<div role="dialog"><div id="share-targets"></div><input id="share-url" value="https://youtu.be/first"></div>');
  await yt.addStyleTag({path:"youtube-chat/share.css"});
  await yt.addScriptTag({path:"youtube-chat/share.js"});
  await yt.evaluate(() => {
    const area = document.querySelector("#share-targets");
    const list = document.createElement("yt-third-party-share-target-section-renderer");
    list.append(document.createElement("yt-share-target-renderer"));
    area.append(list);
  });
  const shareButton = yt.getByRole("button",{name:"チャット",exact:true});
  await shareButton.waitFor({timeout:4000});
  assert.equal(await shareButton.count(),1);
  await yt.evaluate(() => {
    window.links = [];
    window.open = (...args) => window.links.push(args);
    document.querySelector("#share-url").value = "https://youtu.be.example.com/untrusted";
  });
  await shareButton.click();
  assert.deepEqual(await yt.evaluate(()=>window.links),[]);
  await yt.locator("#share-url").fill("https://youtu.be/second?si=test&t=32");
  await yt.locator("#chat-app-share").click();
  const links = await yt.evaluate(()=>window.links);
  assert.equal(links.length,1);
  assert.equal(new URL(links[0][0]).origin,"https://chat-app.shuhasei00.workers.dev");
  assert.equal(new URL(links[0][0]).searchParams.get("share_url"),"https://youtu.be/second?si=test&t=32");
  await yt.close();
  console.log("PASS YouTube panel URL validation and timestamp");
  await visit("mode=translate");
  const subscriptionFlags = await page.evaluate(async () => {
    const serviceWorker = { getRegistration: async () => ({ pushManager:{getSubscription:async () =>
      ({options:{applicationServerKey:new Uint8Array([1,2,3]).buffer}})} }) };
    Object.defineProperty(navigator, "serviceWorker", {value:serviceWorker, configurable:true});
    Object.defineProperty(window, "Notification", {value:{permission:"granted"}, configurable:true});
    const originalFetch = window.fetch;
    const flags = [];
    for (const key of [null,"AQID","BAUG"]) {
      window.fetch = async () => Response.json({enabled:!!key,publicKey:key});
      flags.push((await window.checkStatus()).subscribed);
    }
    window.fetch = originalFetch;
    return flags;
  });
  assert.deepEqual(subscriptionFlags,[false,true,false]);
  console.log("PASS notification subscription matches current VAPID key");
  await page.route("**/api/tools/translate?**", route => route.fulfill({status:502,json:{error:"外部サービスに接続できませんでした"}}));
  await page.route("https://api.mymemory.translated.net/**", route => {
    const url = new URL(route.request().url());
    assert.equal(url.searchParams.get("q"),"what");
    assert.equal(url.searchParams.get("langpair"),"en|ja");
    return route.fulfill({headers:{"access-control-allow-origin":"*"},json:{responseStatus:200,responseData:{translatedText:"何"}}});
  });
  await visit("mode=translate");
  await page.locator("select").nth(1).selectOption("ja");
  await page.getByPlaceholder("翻訳したい文章（500文字まで）").fill("what");
  await button("翻訳する").click();
  await page.getByText("何",{exact:true}).waitFor({timeout:5000});
  await fits();
  console.log("PASS translation after relay failure");
  await visit("share_title=動画&share_text=https%3A%2F%2Fyoutu.be%2Fabc&share_url=https%3A%2F%2Fyoutu.be%2Fabc");
  const content=page.getByLabel("共有内容を編集");
  assert.equal(await content.inputValue(),"動画\nhttps://youtu.be/abc");
  assert(!page.url().includes("share_text"));
  await content.fill("見てね！ https://youtu.be/abc");
  await page.reload();
  assert.equal(await content.inputValue(),"見てね！ https://youtu.be/abc");
  assert.equal(await button("非表示").count(),0);
  await page.getByLabel("共有先を検索").fill("田中");
  await button("田中").click();
  assert.equal(await page.evaluate(()=>writes.length),0);
  await fits(); await shot("share");
  await page.evaluate(()=>window.failNext=true);
  await button("田中 に送信").click();
  await page.getByRole("alert").waitFor();
  await button("田中 に送信").click();
  await content.waitFor({state:"detached"});
  const writes=await page.evaluate(()=>window.writes);
  assert.equal(writes.length,1);
  assert.equal(writes[0].msg.content,"見てね！ https://youtu.be/abc");
  assert.equal(writes[0].update["unreadCounts.friend"],1);
  await page.reload();
  await page.getByLabel("共有するリンクや文章").fill("https://example.org/");
  await button("共有先を選ぶ").click();
  await button("Keepに保存").click();
  await content.waitFor({state:"detached"});
  assert.equal(await page.evaluate(()=>writes[0].type),"link");
  console.log("PASS share launch, reload, search, confirmation, retry, manual fallback, Keep");
  await visit("mode=chat");
  const input=page.getByPlaceholder("メッセージを入力");
  await input.fill("下書き");
  await page.reload();
  assert.equal(await input.inputValue(),"下書き");
  await input.dispatchEvent("compositionstart");
  await input.press("Enter");
  await input.dispatchEvent("compositionend");
  assert.equal(await page.evaluate(()=>writes.length),0);
  await page.locator("#chat-message-first").getByText("集合は午後です").click();
  await button("お気に入りに追加").click();
  await page.reload();
  await page.locator("#chat-message-first").getByLabel("お気に入り登録済み").waitFor();
  await page.locator("#chat-message-first").getByText("集合は午後です").click();
  await button("転送・Keepに保存").click();
  assert.equal(await content.inputValue(),"集合は午後です");
  await button("テストグループ").click();
  assert.equal(await page.evaluate(()=>writes.length),0);
  await button("共有をキャンセル").click();
  await button("トークメニュー").click();
  await button("トークの便利機能").click();
  await button("お気に入り").click();
  await page.getByLabel("日付で絞り込む").fill("2026-12-12");
  await page.getByLabel("送信者で絞り込む").selectOption("friend");
  await page.getByText("一致するメッセージはありません。").waitFor();
  await page.getByLabel("送信者で絞り込む").selectOption("me");
  await page.getByLabel("メッセージを検索").fill("集合");
  await fits(); await shot("chat");
  await page.getByRole("button",{name:/集合は午後/}).click();
  await page.locator("#chat-message-first.chat-jump-highlight").waitFor();
  await button("トークメニュー").click();
  await button("トークの便利機能").click();
  await button("リンク").click();
  assert.equal(await page.getByRole("dialog").getByRole("link").getAttribute("href"),"https://youtu.be/abc");
  await button("定型文").click();
  await button("了解しました。").click();
  assert.match(await input.inputValue(),/了解しました/);
  await input.press("Shift+Enter");
  assert.equal(await page.evaluate(()=>writes.length),0);
  await input.press("Enter");
  await page.waitForFunction(()=>writes.length===1);
  assert.equal(await input.inputValue(),"");
  // Let the send handler's 100 ms scroll-to-bottom finish before simulating a user scrolling up.
  await page.waitForTimeout(150);
  await page.evaluate(()=>window.appendMessages(38));
  const scroller=page.locator("#chat-message-first").locator("..");
  await scroller.evaluate(el=>el.scrollTop=80);
  await button("最新のメッセージへ").waitFor();
  await page.evaluate(()=>window.appendMessages(2));
  await page.getByText("新着 2件").waitFor();
  assert.equal(await scroller.evaluate(el=>el.scrollTop),80);
  await button("最新のメッセージへ").click();
  await button("最新のメッセージへ").waitFor({state:"hidden"});
  console.log("PASS favorites, date and sender filters, forwarding confirmation, reading position");
  console.log("PASS chat menu, drafts, IME, search and jump, links, templates and send");
  // A valid MP4 "free" box forces three real document writes without a large fixture.
  const small = readFileSync("tests/clip.mp4");
  const padding = Buffer.alloc(1500000);
  padding.writeUInt32BE(padding.length);
  padding.write("free",4);
  const large = Buffer.concat([small,padding]);
  const upload = async buffer => {
    await button("トークメニュー").click();
    await page.locator('input[accept="video/*"]').setInputFiles({name:"clip.mp4",mimeType:"video/mp4",buffer});
    await page.waitForFunction(size=>{
      const m=JSON.parse(sessionStorage.getItem("clip"));
      return m?.fileSize===size && !m.isUploading;
    },buffer.length,{timeout:10000});
  };
  const playClip = async () => {
    const video = page.locator("#chat-message-clip video");
    await video.waitFor({timeout:6000});
    await video.evaluate(async v=>{ v.muted=true; await v.play(); });
    await page.waitForFunction(()=>{
      const v=document.querySelector("#chat-message-clip video");
      return v?.videoWidth===128 && v.duration>1 && v.currentTime>0.1;
    },null,{timeout:5000});
    await video.evaluate(v=>v.pause());
    await fits();
  };
  await visit("mode=chat&clip=1");
  await upload(large);
  await playClip();
  const sent=await page.evaluate(()=>JSON.parse(sessionStorage.getItem("clip")));
  assert.equal(sent.chunkCount,3);
  assert.equal(sent.content,"");
  assert.ok(sent.preview.startsWith("data:image/"));
  await page.reload();
  await playClip();
  await shot("sent-video");
  await page.evaluate(()=>{
    const m=JSON.parse(sessionStorage.getItem("clip"));
    sessionStorage.setItem("clip",JSON.stringify({...m,content:"blob:http://localhost/expired"}));
  });
  await page.reload();
  await playClip();
  await page.evaluate(()=>{
    const m=JSON.parse(sessionStorage.getItem("clip"));
    sessionStorage.setItem("clip",JSON.stringify({...m,senderId:"friend"}));
  });
  await page.reload();
  await playClip();
  await page.addInitScript(()=>{if (sessionStorage.failOnce) {window.denyRead=true; delete sessionStorage.failOnce;}});
  await page.evaluate(()=>{sessionStorage.failOnce="1";});
  await page.reload();
  await page.getByText("動画を読み込めませんでした").waitFor({timeout:5000});
  await page.evaluate(()=>{window.denyRead=false;});
  await button("再読み込み").click();
  await playClip();
  await page.evaluate(()=>{
    const m=JSON.parse(sessionStorage.getItem("clip"));
    sessionStorage.setItem("clip",JSON.stringify({...m,senderId:"me",isUploading:true,hasChunks:false,chunkCount:0}));
  });
  await page.reload();
  await button("保存済みの動画を確認").click();
  await playClip();
  await upload(small);
  await page.reload();
  await playClip();
  console.log("PASS sent MP4 playback, reopen, legacy blob URL, received video, retry, inline video");
  for(const mode of ["call","group"]){
    await visit("mode="+mode);
    if(mode === "call") {
      await page.waitForFunction(()=>window.localPeer?.connectionState==="connected",null,{timeout:15000});
      await page.evaluate(()=>window.refreshFixture());
      await page.waitForFunction(()=>document.querySelector("video[data-call-remote]")?.videoWidth>0,null,{timeout:15000});
      for (const width of [320,360,430,1024]) {
        await page.setViewportSize({width,height:740});
        await button("画面共有").click({trial:true});
        await button("カメラ切替").click({trial:true});
        await button("通話の便利機能").click({trial:true});
        await fits();
      }
      await page.setViewportSize({width:360,height:740});
      await shot("connected");
    }
    await button("通話中のトーク").click();
    await page.getByText("集合は午後です").waitFor();
    if(mode === "group") await page.getByText(/通話に参加していないメンバー/).waitFor();
    const callInput=page.getByLabel("通話中のメッセージ");
    await button("聞こえています").click();
    assert.equal(await callInput.inputValue(),"聞こえています");
    await shot("during-"+mode);
    await fits();
    await page.evaluate(()=>window.failNext=true);
    await button("トークに送信").click();
    await page.getByRole("alert").waitFor();
    assert.equal(await callInput.inputValue(),"聞こえています");
    await button("トークに送信").click();
    await page.waitForFunction(()=>window.writes.some(w=>w.msg?.content==="聞こえています"));
    assert.equal(await callInput.inputValue(),"");
    await button("通話中のトークを閉じる").click();
    if (mode === "call") assert.equal(await page.evaluate(()=>window.localPeer.connectionState),"connected");
    await button("通話の便利機能").click();
    if(mode === "call") {
      await page.getByText(/接続相手 1 人/).waitFor();
      await page.getByText(/往復遅延: [0-9]+ ms/).waitFor();
      const noise=page.getByRole("button",{name:/マイクのノイズ抑制/});
      if(await noise.isEnabled()){
        await noise.click();
        await page.getByRole("status").waitFor();
      }
      console.log("PASS local two-peer WebRTC, video playback, stats and parent rerender");
    }
    await page.getByLabel("通話メモ").fill("通話のメモ");
    await button("経過時間を挿入").click();
    assert.match(await page.getByLabel("通話メモ").inputValue(),/\[\d+:\d+\]/);
    await page.getByLabel("相手の音量").fill("35");
    await page.waitForFunction(()=>document.querySelector("audio[data-call-remote]")?.volume===0.35);
    await fits(); await shot(mode);
    await page.reload({waitUntil:"domcontentloaded"});
    await button("通話の便利機能").click();
    assert.match(await page.getByLabel("通話メモ").inputValue(),/^通話のメモ/);
    await button("通話の便利機能を閉じる").click();
    await button("終了").waitFor();
    console.log("PASS "+mode+" controls, volume and local notes");
  }
  await visit("mode=chat");
  await button("トークメニュー").click();
  await button("トークの便利機能").click();
  await button("保存").click();
  assert.match(await page.getByLabel("自分用の通話メモ").inputValue(),/^通話のメモ/);
  await button("消去").click();
  await button("消去する").click();
  assert.equal(await page.getByLabel("自分用の通話メモ").inputValue(),"");
  console.log("PASS reviewing and clearing a private note after a call");
  assert.deepEqual(errors,[]);
} finally {await browser.close();}
