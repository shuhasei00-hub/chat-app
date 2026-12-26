import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import NewsView from "./line/NewsView";
import KeepView from "./line/KeepView";
import CalendarView from "./line/CalendarView";
import WeatherView from "./line/WeatherView";
import FortuneView from "./line/FortuneView";
import OpenChatView from "./line/OpenChatView";
import WalletView from "./line/WalletView";
import SettingsView from "./line/SettingsView";
import ServicesView from "./line/ServicesView";
import ChargeView, { PaymentWatcher } from "./line/ChargeView";
import DevToolsView from "./line/DevToolsView";
import { LaunchNotifier, notifyNewMessage, takePendingView, messageAlertsEnabled, chatUnread, countUnread } from "./line/notify";
import BottomNav, { NAV_VIEWS } from "./line/BottomNav";
import { BlockButton } from "./line/common";
import RemindersView from "./line/RemindersView";
import IntegrationsView from "./line/IntegrationsView";
import ToolsView from "./line/ToolsView";
import RingtoneView from "./line/RingtoneView";
import { requestScreen, startScreenAudio, stopScreenAudio } from "./line/screenAudio";
import AlarmWatcher from "./line/AlarmWatcher";
import RingSync from "./line/RingSync";
import ChatTools from "./line/ChatTools";
import { MessageActions, useFavorites, useReadingPosition } from "./line/ChatActions";
import CallTools from "./line/CallTools";
import CallFun from "./line/CallFun";
import Mascot from "./line/Mascot";
import useChatDraft from "./line/useChatDraft";
import ToolboxView from "./line/ToolboxView";
import { ChatVideo, useChatMedia } from "./line/ChatMedia";
import { LinkPreview, TranslateBox } from "./line/MessageExtras";
import { pushNotify, syncPushPrefs, unsubscribePush, closeCallNotification, closeChatNotifications } from "./line/pushClient";
import { useRing, stopRing } from "./line/ring";
import { LocationCard, LocationSendModal, PollCard, PollCreateModal, ChatPlusItems } from "./line/ChatExtras";
import { initializeApp } from "firebase/app";
import {
  getAuth,
  signInAnonymously,
  onAuthStateChanged,
  setPersistence,
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect
} from "firebase/auth";
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  getDoc,
  updateDoc,
  onSnapshot,
  query,
  startAfter,
  addDoc,
  deleteDoc,
  where,
  arrayUnion,
  arrayRemove,
  serverTimestamp,
  orderBy,
  limit,
  limitToLast,
  writeBatch,
  getDocs,
  deleteField,
  increment,
  runTransaction
} from "firebase/firestore";
import {
  Search,
  UserPlus,
  Image as ImageIcon,
  Send,
  X,
  ChevronLeft,
  Settings,
  Home,
  LayoutGrid,
  Trash2,
  Plus,
  Video,
  Heart,
  MessageCircle,
  Camera as CameraIcon,
  Maximize,
  Upload,
  Copy,
  Contact,
  Play,
  Gift,
  Cake,
  Users,
  Check,
  Loader2,
  Bell,
  BellOff,
  Mic,
  Edit2,
  Palette,
  PhoneOff,
  LogOut,
  RefreshCcw,
  ArrowUpCircle,
  Reply,
  Smile,
  StopCircle,
  PhoneCall,
  Phone,
  FileText,
  Paperclip,
  Download,
  UserMinus,
  AtSign,
  Store,
  PenTool,
  Eraser,
  Coins,
  Scissors,
  Star,
  Disc,
  ShieldAlert,
  Music,
  Volume2,
  ShoppingCart,
  User,
  KeyRound,
  MicOff,
  VideoOff,
  Sparkles,
  MoreVertical,
  EyeOff,
  Eye,
  ScreenShare,
  ScreenShareOff,
  AlertCircle
} from "lucide-react";
const firebaseConfig = {
  apiKey: "AIzaSyAGd-_Gg6yMwcKv6lvjC3r8_4LL0-tJn10",
  authDomain: "chat-app-c17bf.firebaseapp.com",
  databaseURL: "https://chat-app-c17bf-default-rtdb.firebaseio.com",
  projectId: "chat-app-c17bf",
  storageBucket: "chat-app-c17bf.firebasestorage.app",
  messagingSenderId: "1063497801308",
  appId: "1:1063497801308:web:8040959804832a690a1099"
};
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = "messenger-app-v9-integrated";
const CHUNK_SIZE = 716799;
const REACTION_EMOJIS = ["\u{1F44D}", "\u2764\uFE0F", "\u{1F602}", "\u{1F62E}", "\u{1F622}", "\u{1F525}"];
const rtcConfig = {
  iceServers: [
    { urls: ["stun:stun1.l.google.com:19302", "stun:stun2.l.google.com:19302"] }
  ],
  iceCandidatePoolSize: 10,
  bundlePolicy: "max-bundle"
};
const formatTime = (timestamp) => {
  if (!timestamp) return "";
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};
const formatDate = (timestamp) => {
  if (!timestamp) return "";
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  return date.toLocaleDateString();
};
const formatDateTime = (timestamp) => {
  if (!timestamp) return "";
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  const hh = String(date.getHours()).padStart(2, "0");
  const min = String(date.getMinutes()).padStart(2, "0");
  return `${yyyy}/${mm}/${dd} ${hh}:${min}`;
};
const getEffectOwnerUidFromRefPath = (refPath) => {
  if (!refPath || typeof refPath !== "string") return "";
  const parts = refPath.split("/");
  const usersIndex = parts.indexOf("users");
  if (usersIndex < 0) return "";
  return parts[usersIndex + 1] || "";
};
const isTodayBirthday = (birthdayString) => {
  if (!birthdayString) return false;
  const today = /* @__PURE__ */ new Date();
  const [y, m, d] = birthdayString.split("-").map(Number);
  return today.getMonth() + 1 === m && today.getDate() === d;
};
let audioCtx = null;
const initAudioContext = () => {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) audioCtx = new AudioContextClass();
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume().catch((e) => console.error("Audio resume failed:", e));
  }
};
const playNotificationSound = () => {
  try {
    initAudioContext();
    if (!audioCtx) return;
    if (audioCtx.state !== "running") return;
    // 「ピコン」: 2つの音を重ねないよう少しずらして鳴らす
    [[988, 0], [1319, 0.14]].forEach(([freq, delay]) => {
      const t = audioCtx.currentTime + delay;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(1e-4, t);
      gain.gain.exponentialRampToValueAtTime(0.28, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(1e-5, t + 0.45);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(t);
      osc.stop(t + 0.5);
    });
    if (navigator.vibrate) { try { navigator.vibrate([120, 60, 120]); } catch { /* 無視 */ } }
  } catch (e) {
    console.error("Audio play failed", e);
  }
};
const processFileBeforeUpload = (file) => {
  return new Promise((resolve) => {
    if (!file || !file.type.startsWith("image") || file.type === "image/gif") {
      resolve(file);
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const MAX_WIDTH = 1600;
        const MAX_HEIGHT = 1600;
        let width = img.width;
        let height = img.height;
        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          canvas.toBlob((blob) => {
            if (blob) {
              resolve(blob.size > file.size ? file : new File([blob], file.name, { type: "image/jpeg", lastModified: Date.now() }));
            } else {
              resolve(file);
            }
          }, "image/jpeg", 0.8);
        } else {
          resolve(file);
        }
      };
      img.onerror = () => resolve(file);
      img.src = event.target.result;
    };
    reader.onerror = () => resolve(file);
    reader.readAsDataURL(file);
  });
};
const handleFileUpload = async (e, callback) => {
  // 選んだファイルを先に配列にしてから、入力欄を空に戻す
  const files = Array.from(e.target.files || []);
  e.target.value = "";
  // 1件ずつ順番に送る（順番が入れ替わらず、通信も詰まりにくい）
  for (let i = 0; i < files.length; i++) {
    let file = files[i];
    try {
      if (file.type.startsWith("image") && file.type !== "image/gif") file = await processFileBeforeUpload(file);
    } catch (err) {
      console.error(err); // 変換できない画像は元のまま送る
    }
    let type = "file";
    if (file.type.startsWith("image")) type = "image";
    else if (file.type.startsWith("video")) type = "video";
    else if (file.type.startsWith("audio")) type = "audio";
    await callback("", type, file, i);
  }
};
const handleCompressedUpload = (e, callback) => {
  const files = e.target.files;
  if (!files || files.length === 0) return;
  const file = files[0];
  if (!file.type.startsWith("image")) return;
  const reader = new FileReader();
  reader.onload = (event) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      const MAX_WIDTH = 800;
      const MAX_HEIGHT = 800;
      let width = img.width;
      let height = img.height;
      if (width > height) {
        if (width > MAX_WIDTH) {
          height *= MAX_WIDTH / width;
          width = MAX_WIDTH;
        }
      } else {
        if (height > MAX_HEIGHT) {
          width *= MAX_HEIGHT / height;
          height = MAX_HEIGHT;
        }
      }
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(img, 0, 0, width, height);
        callback(canvas.toDataURL("image/jpeg", 0.7));
      }
    };
    img.src = event.target.result;
  };
  reader.readAsDataURL(file);
};
const generateThumbnail = (file) => {
  return new Promise((resolve) => {
    if (!file) {
      resolve(null);
      return;
    }
    const MAX_SIZE = 320;
    if (file.type.startsWith("image")) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          let width = img.width;
          let height = img.height;
          if (width > height) {
            if (width > MAX_SIZE) {
              height *= MAX_SIZE / width;
              width = MAX_SIZE;
            }
          } else {
            if (height > MAX_SIZE) {
              width *= MAX_SIZE / height;
              height = MAX_SIZE;
            }
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            resolve(canvas.toDataURL("image/jpeg", 0.5));
          } else resolve(null);
        };
        img.onerror = () => resolve(null);
        img.src = e.target.result;
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    } else if (file.type.startsWith("video")) {
      const video = document.createElement("video");
      const url = URL.createObjectURL(file);
      const finish = (result) => {
        clearTimeout(timeout);
        video.onerror = video.onseeked = video.onloadeddata = null;
        video.removeAttribute("src");
        video.load();
        URL.revokeObjectURL(url);
        resolve(result);
      };
      const timeout = setTimeout(() => finish(null), 2000);
      video.muted = true;
      video.playsInline = true;
      video.crossOrigin = "anonymous";
      video.preload = "auto";
      video.onloadeddata = () => {
        try {
          const canvas = document.createElement("canvas");
          const scale = Math.min(1, MAX_SIZE / Math.max(video.videoWidth, video.videoHeight));
          canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
          canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
          canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);
          finish(canvas.toDataURL("image/jpeg", 0.5));
        } catch { finish(null); }
      };
      video.onerror = () => finish(null);
      video.src = url;
    } else {
      resolve(null);
    }
  });
};
const AuthView = ({ onLogin, showNotification }) => {
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [loading, setLoading] = useState(false);
  const getGoogleLoginErrorMessage = (error) => {
    const code = error?.code || "";
    if (code === "auth/popup-blocked" || code === "auth/cancelled-popup-request") {
      return "ポップアップがブロックされたため、リダイレクトでログインします。";
    }
    if (code === "auth/popup-closed-by-user") {
      return "Googleログインがキャンセルされました。";
    }
    if (code === "auth/unauthorized-domain") {
      return "このドメインはFirebase Authenticationで許可されていません。Firebaseコンソールで承認済みドメインを追加してください。";
    }
    if (code === "auth/operation-not-allowed") {
      return "FirebaseでGoogleログインが有効化されていません。Authentication > Sign-in method で有効にしてください。";
    }
    return `Googleログインに失敗しました: ${error?.message || "不明なエラー"}`;
  };
  const handleGoogleLogin = async () => {
  try {
    const googleProvider = new GoogleAuthProvider();
    googleProvider.setCustomParameters({ prompt: "select_account" });
    const result = await signInWithPopup(auth, googleProvider);
    const user = result.user;

    // Do NOT overwrite existing profile fields (keeps user's edits across logout/login)
    const userRef = doc(db, "artifacts", appId, "public", "data", "users", user.uid);
    const snap = await getDoc(userRef).catch(() => null);
    const existing = snap?.exists?.() ? snap.data() : null;

    if (!existing) {
      await setDoc(userRef, {
        uid: user.uid,
        name: user.displayName || "No Name",
        avatar: user.photoURL || "https://api.dicebear.com/7.x/avataaars/svg?seed=" + user.uid,
        id: user.uid,
        friends: [],
        hiddenFriends: [],
        hiddenChats: [],
        wallet: 1e3,
        isBanned: false,
        status: "よろしくお願いします！",
        cover: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800&q=80"
      }, { merge: true });
    } else {
      const patch = {};
      if (!existing.uid) patch.uid = user.uid;
      if (!existing.name) patch.name = user.displayName || "No Name";
      if (!existing.avatar) patch.avatar = user.photoURL || "https://api.dicebear.com/7.x/avataaars/svg?seed=" + user.uid;
      if (!existing.id) patch.id = user.uid;
      if (!Array.isArray(existing.friends)) patch.friends = [];
      if (!Array.isArray(existing.hiddenFriends)) patch.hiddenFriends = [];
      if (!Array.isArray(existing.hiddenChats)) patch.hiddenChats = [];
      if (typeof existing.wallet !== "number") patch.wallet = 1e3;
      if (typeof existing.isBanned !== "boolean") patch.isBanned = false;
      if (!existing.status) patch.status = "よろしくお願いします！";
      if (!existing.cover) patch.cover = "https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800&q=80";
      if (Object.keys(patch).length) {
        await setDoc(userRef, patch, { merge: true });
      }
    }
  } catch (error) {
    console.error("Login Error:", error);
    const code = error?.code || "";
    if (code === "auth/popup-blocked" || code === "auth/cancelled-popup-request") {
      try {
        const googleProvider = new GoogleAuthProvider();
        googleProvider.setCustomParameters({ prompt: "select_account" });
        showNotification("ポップアップが使えないため、リダイレクトでログインします。");
        await signInWithRedirect(auth, googleProvider);
        return;
      } catch (redirectError) {
        console.error("Redirect Login Error:", redirectError);
        showNotification(getGoogleLoginErrorMessage(redirectError));
        return;
      }
    }
    showNotification(getGoogleLoginErrorMessage(error));
  }
};
const handleGuestLogin = async () => {
    setLoading(true);
    try {
      await signInAnonymously(auth);
      showNotification("\u30B2\u30B9\u30C8\u30ED\u30B0\u30A4\u30F3\u3057\u307E\u3057\u305F");
    } catch (e) {
      showNotification("\u30B2\u30B9\u30C8\u30ED\u30B0\u30A4\u30F3\u5931\u6557");
    } finally {
      setLoading(false);
    }
  };
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!userId || !password) return showNotification("ID\u3068\u30D1\u30B9\u30EF\u30FC\u30C9\u3092\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044");
    const email = `${userId}@voom-persistent.app`;
    setLoading(true);
    try {
      if (isLoginMode) {
        await signInWithEmailAndPassword(auth, email, password);
        showNotification("\u30ED\u30B0\u30A4\u30F3\u3057\u307E\u3057\u305F");
      } else {
        if (!displayName) {
          showNotification("\u30CB\u30C3\u30AF\u30CD\u30FC\u30E0\u3092\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044");
          setLoading(false);
          return;
        }
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        await setDoc(doc(db, "artifacts", appId, "public", "data", "users", cred.user.uid), {
          uid: cred.user.uid,
          name: displayName || userId,
          id: userId,
          status: "\u3088\u308D\u3057\u304F\u304A\u9858\u3044\u3057\u307E\u3059\uFF01",
          birthday: "",
          avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${cred.user.uid}`,
          cover: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800&q=80",
          friends: [],
          hiddenFriends: [],
          hiddenChats: [],
          wallet: 1e3,
          isBanned: false
        });
        showNotification("\u30A2\u30AB\u30A6\u30F3\u30C8\u4F5C\u6210\u5B8C\u4E86");
      }
    } catch (e2) {
      showNotification("\u30A8\u30E9\u30FC: " + e2.message);
    } finally {
      setLoading(false);
    }
  };
  return /* @__PURE__ */ jsx("div", { className: "flex flex-col items-center justify-center h-full w-full bg-gradient-to-br from-indigo-50 to-purple-50 p-4 overflow-y-auto", children: /* @__PURE__ */ jsx("div", { className: "min-h-full flex flex-col items-center justify-center w-full", children: /* @__PURE__ */ jsxs("div", { className: "bg-white w-full max-w-sm rounded-[40px] shadow-2xl p-8 border border-white/50 backdrop-blur-sm my-auto", children: [
    /* @__PURE__ */ jsxs("div", { className: "text-center mb-8", children: [
      /* @__PURE__ */ jsx("div", { className: "w-20 h-20 bg-indigo-500 rounded-3xl mx-auto flex items-center justify-center mb-4 shadow-lg", children: /* @__PURE__ */ jsx(MessageCircle, { className: "w-10 h-10 text-white" }) }),
      /* @__PURE__ */ jsx("h1", { className: "text-2xl font-black text-gray-800", children: "\u30C1\u30E3\u30C3\u30C8\u30A2\u30D7\u30EA" }),
      /* @__PURE__ */ jsx("p", { className: "text-sm text-gray-500 mt-2", children: isLoginMode ? "\u30ED\u30B0\u30A4\u30F3\u3057\u3066\u59CB\u3081\u307E\u3057\u3087\u3046" : "\u30A2\u30AB\u30A6\u30F3\u30C8\u3092\u4F5C\u6210\u3057\u3066\u30C7\u30FC\u30BF\u3092\u4FDD\u5B58" })
    ] }),
    /* @__PURE__ */ jsxs("form", { onSubmit: handleSubmit, className: "space-y-4", children: [
      !isLoginMode && /* @__PURE__ */ jsxs("div", { className: "space-y-1", children: [
        /* @__PURE__ */ jsx("label", { className: "text-[10px] font-bold text-gray-400 ml-2", children: "\u8868\u793A\u540D" }),
        /* @__PURE__ */ jsxs("div", { className: "bg-gray-50 rounded-2xl px-4 py-3 flex items-center gap-2 border", children: [
          /* @__PURE__ */ jsx(User, { className: "w-4 h-4 text-gray-400" }),
          /* @__PURE__ */ jsx("input", { className: "bg-transparent w-full outline-none text-sm font-bold", placeholder: "\u5C71\u7530 \u592A\u90CE", value: displayName, onChange: (e) => setDisplayName(e.target.value) })
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "space-y-1", children: [
        /* @__PURE__ */ jsx("label", { className: "text-[10px] font-bold text-gray-400 ml-2", children: "\u30E6\u30FC\u30B6\u30FCID" }),
        /* @__PURE__ */ jsxs("div", { className: "bg-gray-50 rounded-2xl px-4 py-3 flex items-center gap-2 border", children: [
          /* @__PURE__ */ jsx(AtSign, { className: "w-4 h-4 text-gray-400" }),
          /* @__PURE__ */ jsx("input", { className: "bg-transparent w-full outline-none text-sm font-bold", placeholder: "user_id", value: userId, onChange: (e) => setUserId(e.target.value) })
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "space-y-1", children: [
        /* @__PURE__ */ jsx("label", { className: "text-[10px] font-bold text-gray-400 ml-2", children: "\u30D1\u30B9\u30EF\u30FC\u30C9" }),
        /* @__PURE__ */ jsxs("div", { className: "bg-gray-50 rounded-2xl px-4 py-3 flex items-center gap-2 border", children: [
          /* @__PURE__ */ jsx(KeyRound, { className: "w-4 h-4 text-gray-400" }),
          /* @__PURE__ */ jsx("input", { className: "bg-transparent w-full outline-none text-sm font-bold", type: "password", placeholder: "\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022", value: password, onChange: (e) => setPassword(e.target.value) })
        ] })
      ] }),
      /* @__PURE__ */ jsx("button", { type: "submit", disabled: loading, className: "w-full bg-indigo-500 hover:bg-indigo-600 text-white font-bold py-4 rounded-2xl shadow-xl flex items-center justify-center", children: loading ? /* @__PURE__ */ jsx(Loader2, { className: "animate-spin" }) : isLoginMode ? "\u30ED\u30B0\u30A4\u30F3" : "\u767B\u9332" })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "mt-6 flex flex-col gap-3", children: [
      /* @__PURE__ */ jsxs("button", { onClick: handleGoogleLogin, className: "w-full bg-white border text-gray-700 font-bold py-3 rounded-2xl shadow-sm flex items-center justify-center gap-2", children: [
        /* @__PURE__ */ jsx("img", { src: "https://www.gstatic.com/firebasejs/ui/2.0.0/images/action/google.svg", className: "w-4 h-4" }),
        "Google\u3067\u30ED\u30B0\u30A4\u30F3"
      ] }),
      /* @__PURE__ */ jsx("button", { onClick: () => setIsLoginMode(!isLoginMode), className: "text-xs font-bold text-gray-400 hover:text-indigo-500", children: isLoginMode ? "\u30A2\u30AB\u30A6\u30F3\u30C8\u3092\u304A\u6301\u3061\u3067\u306A\u3044\u65B9\u306F\u3053\u3061\u3089" : "\u3059\u3067\u306B\u30A2\u30AB\u30A6\u30F3\u30C8\u3092\u304A\u6301\u3061\u306E\u65B9\u306F\u3053\u3061\u3089" }),
      /* @__PURE__ */ jsx("button", { onClick: handleGuestLogin, className: "text-xs font-bold text-gray-400 underline hover:text-gray-600", children: "\u304A\u8A66\u3057\u30B2\u30B9\u30C8\u30ED\u30B0\u30A4\u30F3" })
    ] })
  ] }) }) });
};
// 映像の送受信口。音声通話でも最初から用意しておくと、再接続なしでビデオに切り替えられる。
const videoTransceiver = (pc) => pc?.getTransceivers().find((t) => t.receiver.track.kind === "video");
const CAMERA_CONSTRAINTS = { facingMode: "user", width: { ideal: 640, max: 1280 }, height: { ideal: 360, max: 720 }, frameRate: { ideal: 24, max: 30 } };

const VideoCallView = ({ user, chatId, room, callData, onEndCall, isCaller: isCallerProp, isVideoEnabled = true, activeEffect, backgroundUrl, effects = [] }) => {
  const [remoteStream, setRemoteStream] = useState(null);
  const [hasRemoteVideoTrack, setHasRemoteVideoTrack] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(!isVideoEnabled);
  const [callError, setCallError] = useState(null);
  const [needsRemotePlay, setNeedsRemotePlay] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [videoMode, setVideoMode] = useState(isVideoEnabled);
  const [remoteVideoFlag, setRemoteVideoFlag] = useState(null);
  const [cameraBusy, setCameraBusy] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const screenStreamRef = useRef(null);
  const cameraStreamRef = useRef(null);
  const videoDevicesRef = useRef([]);
  const activeVideoDeviceIdRef = useRef(null);
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const remoteAudioRef = useRef(null);
  const pcRef = useRef(null);
  const localStreamRef = useRef(null);
  const mediaRootRef = useRef(null);
  const remoteStreamRef = useRef(new MediaStream());
  const unsubscribersRef = useRef([]);
  const pendingCandidatesRef = useRef([]);
  const disconnectTimerRef = useRef(null);
  const isMountedRef = useRef(true);
  const startedRef = useRef(false);
  const hasRemoteVideoTrackRef = useRef(false);
  const sessionId = callData?.sessionId || "";
  const isCaller = typeof isCallerProp === "boolean" ? isCallerProp : callData?.callerId === user.uid;
  const getFilterStyle = (effectName) => {
    if (!effectName || effectName === "Normal") return "none";
    const sanitizeFilter = (filterValue) => {
      if (typeof filterValue !== "string") return "none";
      const v = filterValue.trim();
      // Avoid expensive/unsupported filters that can freeze video rendering on some devices.
      if (!v || v.length > 120 || /blur\s*\(|drop-shadow\s*\(|url\s*\(/i.test(v)) return "none";
      return v;
    };
    const match = (effects || []).find(
      (e) => e?.name === effectName && typeof e?.filter === "string" && e.filter.trim() !== ""
    );
    if (match?.filter) return sanitizeFilter(match.filter);
    switch (effectName) {
      case "Sepia":
        return "sepia(100%)";
      case "Grayscale":
        return "grayscale(100%)";
      case "Invert":
        return "invert(100%)";
      case "Hue":
        return "hue-rotate(90deg)";
      case "Contrast":
        return "contrast(200%)";
      case "Blur":
        return "none";
      case "Bright":
        return "brightness(150%)";
      case "Fire":
        return "sepia(100%) hue-rotate(-35deg) saturate(180%)";
      case "Ice":
        return "sepia(40%) hue-rotate(170deg) saturate(160%)";
      case "Rainbow":
        return "hue-rotate(80deg) saturate(150%)";
      default:
        return "none";
    }
  };
  const endCallRef = useRef(onEndCall);
  endCallRef.current = onEndCall;
  const safeEndCall = useCallback(
    (delay = 0) => {
      if (delay <= 0) {
        endCallRef.current?.();
        return;
      }
      setTimeout(() => {
        if (isMountedRef.current) endCallRef.current?.();
      }, delay);
    },
    []
  );
  const cleanup = useCallback(() => {
    unsubscribersRef.current.forEach((u) => {
      try {
        u();
      } catch {
      }
    });
    unsubscribersRef.current = [];
    try {
      if (pcRef.current) {
        pcRef.current.onicecandidate = null;
        pcRef.current.ontrack = null;
        pcRef.current.onconnectionstatechange = null;
        pcRef.current.close();
      }
    } catch {
    }
    pcRef.current = null;
    if (disconnectTimerRef.current) {
      clearTimeout(disconnectTimerRef.current);
      disconnectTimerRef.current = null;
    }
    try {
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => track.stop());
      }
    } catch {
    }
    try {
      if (screenStreamRef.current) {
        stopScreenAudio(screenStreamRef.current);
        screenStreamRef.current.getTracks().forEach((t) => t.stop());
      }
    } catch {
    }
    screenStreamRef.current = null;
    setIsScreenSharing(false);
    localStreamRef.current = null;
    try {
      if (remoteStreamRef.current) {
        remoteStreamRef.current.getTracks().forEach((track) => track.stop());
      }
    } catch {
    }
    remoteStreamRef.current = new MediaStream();
    setRemoteStream(null);
    hasRemoteVideoTrackRef.current = false;
    setHasRemoteVideoTrack(false);
    setNeedsRemotePlay(false);
    pendingCandidatesRef.current = [];
  }, []);
  const getMediaErrorMessage = (err) => {
    const name = err?.name || "";
    if (name === "NotAllowedError" || name === "SecurityError") return "\u30AB\u30E1\u30E9/\u30DE\u30A4\u30AF\u306E\u5229\u7528\u304C\u8A31\u53EF\u3055\u308C\u3066\u3044\u307E\u305B\u3093\u3002\u30D6\u30E9\u30A6\u30B6\u8A2D\u5B9A\u3067\u8A31\u53EF\u3057\u3066\u304F\u3060\u3055\u3044\u3002";
    if (name === "NotFoundError") return "\u30AB\u30E1\u30E9\u307E\u305F\u306F\u30DE\u30A4\u30AF\u304C\u898B\u3064\u304B\u308A\u307E\u305B\u3093\u3002";
    if (name === "NotReadableError") return "\u30AB\u30E1\u30E9/\u30DE\u30A4\u30AF\u3092\u4F7F\u7528\u3067\u304D\u307E\u305B\u3093\u3002\u4ED6\u306E\u30A2\u30D7\u30EA\u304C\u4F7F\u7528\u4E2D\u306E\u53EF\u80FD\u6027\u304C\u3042\u308A\u307E\u3059\u3002";
    return "\u30AB\u30E1\u30E9/\u30DE\u30A4\u30AF\u306E\u53D6\u5F97\u306B\u5931\u6557\u3057\u307E\u3057\u305F\u3002";
  };
  const flushPendingCandidates = async (pc) => {
    const list = pendingCandidatesRef.current;
    pendingCandidatesRef.current = [];
    for (const candidate of list) {
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (e) {
        console.warn("Failed to add queued candidate:", e);
      }
    }
  };
  const tryPlayRemoteMedia = useCallback(async () => {
    let audioFailed = false;
    let videoFailed = false;
    const audioEl = remoteAudioRef.current;
    const videoEl = remoteVideoRef.current;
    if (audioEl?.srcObject) {
      audioEl.muted = false;
      try {
        await audioEl.play();
      } catch {
        audioFailed = true;
      }
    }
    if (videoEl) {
      videoEl.muted = true;
      try {
        await videoEl.play();
      } catch {
        videoFailed = true;
      }
    }
    setNeedsRemotePlay(audioFailed || videoFailed);
    return !(audioFailed || videoFailed);
  }, []);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);
  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      if (!chatId || !user?.uid) return;
      if (startedRef.current) return;
      startedRef.current = true;
      if (!sessionId) {
        setCallError("\u901A\u8A71\u30BB\u30C3\u30B7\u30E7\u30F3\u304C\u7121\u52B9\u3067\u3059\u3002");
        safeEndCall(1500);
        return;
      }
      if (!navigator.mediaDevices?.getUserMedia) {
        setCallError("\u3053\u306E\u30D6\u30E9\u30A6\u30B6\u306F\u901A\u8A71\u306B\u5BFE\u5FDC\u3057\u3066\u3044\u307E\u305B\u3093\u3002");
        safeEndCall(1500);
        return;
      }
      const signalingRef = doc(db, "artifacts", appId, "public", "data", "chats", chatId, "call_signaling", "session");
      const candidatesCol = collection(db, "artifacts", appId, "public", "data", "chats", chatId, "call_signaling", "candidates", "list");
      const pc = new RTCPeerConnection(rtcConfig);
      pcRef.current = pc;
      pc.onconnectionstatechange = () => {
        const state = pc.connectionState;
        if (state === "connected") {
          if (disconnectTimerRef.current) {
            clearTimeout(disconnectTimerRef.current);
            disconnectTimerRef.current = null;
          }
          return;
        }
        if (state === "disconnected") {
          if (disconnectTimerRef.current) return;
          disconnectTimerRef.current = setTimeout(() => {
            disconnectTimerRef.current = null;
            if (!pcRef.current || pcRef.current.connectionState === "connected") return;
            setCallError("\u63A5\u7D9A\u304C\u5207\u65AD\u3055\u308C\u307E\u3057\u305F\u3002");
            safeEndCall(1200);
          }, 5e3);
          return;
        }
        if (state === "failed" || state === "closed") {
          setCallError("\u63A5\u7D9A\u304C\u5207\u65AD\u3055\u308C\u307E\u3057\u305F\u3002");
          safeEndCall(1200);
        }
      };
      pc.ontrack = async (event) => {
        const stream = remoteStreamRef.current;
        const track = event.track;
        if (!stream.getTracks().some((t) => t.id === track.id)) stream.addTrack(track);
        if (track.kind === "video") {
          hasRemoteVideoTrackRef.current = true;
          setHasRemoteVideoTrack(true);
          if (remoteVideoRef.current) remoteVideoRef.current.srcObject = stream;
        } else if (remoteAudioRef.current) {
          remoteAudioRef.current.srcObject = new MediaStream(stream.getAudioTracks());
        }
        setRemoteStream(stream);
        await tryPlayRemoteMedia();
      };
      pc.onicecandidate = async (event) => {
        if (!event.candidate) return;
        try {
          await addDoc(candidatesCol, {
            sessionId,
            senderId: user.uid,
            candidate: event.candidate.toJSON(),
            createdAt: serverTimestamp()
          });
        } catch (e) {
          console.warn("Failed to publish ICE candidate:", e);
        }
      };
      try {
        const devices = await navigator.mediaDevices.enumerateDevices().catch(() => []);
        const hasVideoInput = devices.some((d) => d.kind === "videoinput");
        const wantVideo = !!isVideoEnabled && hasVideoInput;
        let stream = null;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
            video: wantVideo ? {
              facingMode: "user",
              width: { ideal: 640, max: 1280 },
              height: { ideal: 360, max: 720 },
              frameRate: { ideal: 24, max: 30 }
            } : false
          });
        } catch (err) {
          try {
            stream = await navigator.mediaDevices.getUserMedia({
              audio: true,
              video: wantVideo ? { facingMode: "user" } : false
            });
            if (wantVideo && stream.getVideoTracks().length === 0) {
              setIsVideoOff(true);
            }
          } catch (fallbackErr) {
            if (wantVideo) {
              stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
              setIsVideoOff(true);
            } else {
              throw fallbackErr;
            }
          }
        }
        if (!stream) throw new Error("No local stream");
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        localStreamRef.current = stream;
        cameraStreamRef.current = stream;
        try {
          videoDevicesRef.current = devices.filter((d) => d.kind === "videoinput");
          const vt = stream.getVideoTracks?.()[0];
          const settings = vt?.getSettings?.();
          if (settings?.deviceId) activeVideoDeviceIdRef.current = settings.deviceId;
        } catch {
        }
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
          localVideoRef.current.muted = true;
          try {
            await localVideoRef.current.play();
          } catch {
          }
        }
        stream.getTracks().forEach((track) => pc.addTrack(track, stream));
        if (isCaller && stream.getVideoTracks().length === 0) {
          pc.addTransceiver("video", { direction: "sendrecv", streams: [stream] });
        }
        setTimeout(() => {
          setSenderVideoParams();
        }, 0);
      } catch (err) {
        console.error("Failed to start local media:", err);
        setCallError(getMediaErrorMessage(err));
        safeEndCall(2500);
        return;
      }
      const unsubSignal = onSnapshot(signalingRef, async (snap) => {
        if (!pcRef.current) return;
        const data = snap.data();
        if (!data || data.sessionId !== sessionId) return;
        const peerKey = Object.keys(data).find((k) => k.startsWith("video_") && k !== `video_${user.uid}`);
        if (peerKey) setRemoteVideoFlag(data[peerKey] === sessionId);
        try {
          if (isCaller) {
            if (!pc.currentRemoteDescription && data.answerSdp) {
              await pc.setRemoteDescription(new RTCSessionDescription({ type: "answer", sdp: data.answerSdp }));
              await flushPendingCandidates(pc);
            }
          } else {
            if (!pc.currentRemoteDescription && data.offerSdp) {
              await pc.setRemoteDescription(new RTCSessionDescription({ type: "offer", sdp: data.offerSdp }));
              await flushPendingCandidates(pc);
              const video = videoTransceiver(pc);
              if (video) {
                video.direction = "sendrecv";
                const track = localStreamRef.current?.getVideoTracks()[0];
                if (track && !video.sender.track) await video.sender.replaceTrack(track);
              }
              const answer = await pc.createAnswer();
              await pc.setLocalDescription(answer);
              await setDoc(
                signalingRef,
                {
                  sessionId,
                  answerSdp: answer.sdp,
                  answererId: user.uid,
                  [`video_${user.uid}`]: localStreamRef.current?.getVideoTracks().length ? sessionId : "",
                  updatedAt: serverTimestamp()
                },
                { merge: true }
              );
            }
          }
        } catch (e) {
          console.warn("Signaling sync failed:", e);
        }
      });
      unsubscribersRef.current.push(unsubSignal);
      const candidateQuery = query(candidatesCol, where("sessionId", "==", sessionId));
      const unsubCandidates = onSnapshot(candidateQuery, (snapshot) => {
        snapshot.docChanges().forEach(async (change) => {
          if (change.type !== "added") return;
          const data = change.doc.data();
          if (!data || data.senderId === user.uid || !data.candidate) return;
          try {
            if (pc.remoteDescription) {
              await pc.addIceCandidate(new RTCIceCandidate(data.candidate));
            } else {
              pendingCandidatesRef.current.push(data.candidate);
            }
          } catch (e) {
            console.warn("Failed to add ICE candidate:", e);
          }
        });
      });
      unsubscribersRef.current.push(unsubCandidates);
      if (isCaller) {
        try {
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          await setDoc(
            signalingRef,
            {
              sessionId,
              callerId: callData?.callerId || user.uid,
              offerSdp: offer.sdp,
              offererId: user.uid,
              [`video_${user.uid}`]: localStreamRef.current?.getVideoTracks().length ? sessionId : "",
              updatedAt: serverTimestamp()
            },
            { merge: true }
          );
        } catch (e) {
          console.error("Failed to create offer:", e);
          setCallError("\u901A\u8A71\u306E\u958B\u59CB\u306B\u5931\u6557\u3057\u307E\u3057\u305F\u3002");
          safeEndCall(1500);
        }
      }
    };
    run();
    return () => {
      cancelled = true;
      cleanup();
      startedRef.current = false;
    };
  }, [chatId, user?.uid, isCaller, callData?.callerId, isVideoEnabled, sessionId, cleanup, safeEndCall, tryPlayRemoteMedia]);
  const hasRemoteVideo = hasRemoteVideoTrack && (remoteVideoFlag ?? isVideoEnabled);
  // video 要素は表示するときに作られるので、その後で映像をつなぐ
  useEffect(() => {
    if (hasRemoteVideo && remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = remoteStreamRef.current;
      tryPlayRemoteMedia();
    }
  }, [hasRemoteVideo, tryPlayRemoteMedia]);
  useEffect(() => {
    if (videoMode && localVideoRef.current && localStreamRef.current) {
      localVideoRef.current.srcObject = localStreamRef.current;
      localVideoRef.current.muted = true;
      localVideoRef.current.play?.().catch(() => {});
    }
  }, [videoMode]);
  const resumeRemotePlayback = async () => {
    await tryPlayRemoteMedia();
  };
  const toggleMute = () => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const shouldMute = !isMuted;
    stream.getAudioTracks().forEach((track) => {
      track.enabled = !shouldMute;
    });
    setIsMuted(shouldMute);
  };
  const startCamera = async () => {
    const stream = localStreamRef.current;
    if (!stream || cameraBusy) return;
    setCameraBusy(true);
    setCameraError("");
    try {
      const camStream = await navigator.mediaDevices.getUserMedia({ video: CAMERA_CONSTRAINTS, audio: false });
      const track = camStream.getVideoTracks()[0];
      if (localStreamRef.current !== stream) { track.stop(); return; }
      stream.addTrack(track);
      const video = videoTransceiver(pcRef.current);
      if (video) await video.sender.replaceTrack(track);
      await setSenderVideoParams();
      const devices = await navigator.mediaDevices.enumerateDevices().catch(() => []);
      videoDevicesRef.current = devices.filter((d) => d.kind === "videoinput");
      activeVideoDeviceIdRef.current = track.getSettings?.().deviceId || null;
      setIsVideoOff(false);
      setVideoMode(true);
      await setDoc(
        doc(db, "artifacts", appId, "public", "data", "chats", chatId, "call_signaling", "session"),
        { sessionId, [`video_${user.uid}`]: sessionId },
        { merge: true }
      );
    } catch (e) {
      console.warn("startCamera failed:", e);
      setCameraError(getMediaErrorMessage(e));
    } finally {
      setCameraBusy(false);
    }
  };
  const toggleVideo = () => {
    if (!videoMode) { startCamera(); return; }
    const stream = localStreamRef.current;
    if (!stream) return;
    const shouldDisableVideo = !isVideoOff;
    stream.getVideoTracks().forEach((track) => {
      track.enabled = !shouldDisableVideo;
    });
    setIsVideoOff(shouldDisableVideo);
  };

const setSenderVideoParams = async () => {
  try {
    const pc = pcRef.current;
    if (!pc) return;
    const sender = videoTransceiver(pc)?.sender;
    if (!sender?.track) return;
    const params = sender.getParameters();
    if (!params.encodings || params.encodings.length === 0) params.encodings = [{}];
    // A slightly higher ceiling improves perceived sending speed/quality when bandwidth allows.
    params.encodings[0].maxBitrate = 2500000;
    params.degradationPreference = "maintain-framerate";
    await sender.setParameters(params);
  } catch {
  }
};

const replaceVideoTrack = async (newTrack) => {
  const pc = pcRef.current;
  const stream = localStreamRef.current;
  if (!pc || !stream || !newTrack) return;
  const sender = videoTransceiver(pc)?.sender;
  if (!sender) return;

  const oldTracks = stream.getVideoTracks();
  try {
    await sender.replaceTrack(newTrack);
    await setSenderVideoParams();
  } catch (e) {
    console.warn("replaceTrack failed:", e);
  }

  try {
    oldTracks.forEach((t) => {
      if (t !== newTrack) {
        stream.removeTrack(t);
        try { t.stop(); } catch { }
      }
    });
    if (!stream.getVideoTracks().includes(newTrack)) stream.addTrack(newTrack);
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = stream;
      localVideoRef.current.muted = true;
    }
  } catch {
  }
};

const switchCamera = async () => {
  if (!videoMode || isVideoOff || isScreenSharing) return;
  try {
    let devices = videoDevicesRef.current;
    if (!devices || devices.length === 0) {
      const all = await navigator.mediaDevices.enumerateDevices().catch(() => []);
      devices = all.filter((d) => d.kind === "videoinput");
      videoDevicesRef.current = devices;
    }
    if (!devices || devices.length <= 1) return;

    const currentId = activeVideoDeviceIdRef.current;
    const idx = devices.findIndex((d) => d.deviceId === currentId);
    const next = devices[(idx + 1) % devices.length];
    const newStream = await navigator.mediaDevices.getUserMedia({
      video: {
        deviceId: next?.deviceId ? { exact: next.deviceId } : void 0,
        width: { ideal: 640, max: 1280 },
        height: { ideal: 360, max: 720 },
        frameRate: { ideal: 24, max: 30 }
      },
      audio: false
    });
    const newTrack = newStream.getVideoTracks()[0];
    if (!newTrack) return;
    activeVideoDeviceIdRef.current = next?.deviceId || activeVideoDeviceIdRef.current;
    await replaceVideoTrack(newTrack);
  } catch (e) {
    console.warn("switchCamera failed:", e);
  }
};

const stopScreenShare = async () => {
  if (!screenStreamRef.current) return;
  const restoreVideo = screenStreamRef.current.getVideoTracks()[0]?.enabled !== false;
  try {
    const s = screenStreamRef.current;
    screenStreamRef.current = null;
    setIsScreenSharing(false);
    if (s) {
      await stopScreenAudio(s);
      try { s.getTracks().forEach((t) => t.stop()); } catch { }
    }
    if (!videoMode || !localStreamRef.current) return;
    const deviceId = activeVideoDeviceIdRef.current;
    const camStream = await navigator.mediaDevices.getUserMedia({
      video: deviceId ? { deviceId: { exact: deviceId }, width: { ideal: 640, max: 1280 }, height: { ideal: 360, max: 720 }, frameRate: { ideal: 24, max: 30 } } : { facingMode: "user", width: { ideal: 640, max: 1280 }, height: { ideal: 360, max: 720 }, frameRate: { ideal: 24, max: 30 } },
      audio: false
    });
    const camTrack = camStream.getVideoTracks()[0];
    if (!localStreamRef.current) { camTrack?.stop(); return; }
    if (camTrack) { camTrack.enabled = restoreVideo; await replaceVideoTrack(camTrack); }
  } catch (e) {
    console.warn("stopScreenShare failed:", e);
  }
};

const toggleScreenShare = async () => {
  if (!videoMode || (isVideoOff && !isScreenSharing)) return;
  if (isScreenSharing) {
    await stopScreenShare();
    return;
  }
  try {
    const displayStream = await requestScreen();
    if (!localStreamRef.current) { displayStream.getTracks().forEach(t => t.stop()); return; }
    const track = displayStream.getVideoTracks()[0];
    if (!track) return;
    screenStreamRef.current = displayStream;
    setIsScreenSharing(true);
    track.onended = () => {
      stopScreenShare();
    };
    await replaceVideoTrack(track);
    await startScreenAudio(displayStream, localStreamRef.current, () => [pcRef.current].filter(Boolean));
  } catch (e) {
    console.warn("toggleScreenShare failed:", e);
  }
};

  if (callError) {
    return /* @__PURE__ */ jsxs("div", { className: "fixed inset-0 z-[1000] bg-black/90 flex items-center justify-center text-white flex-col gap-4", children: [
      /* @__PURE__ */ jsx(AlertCircle, { className: "w-16 h-16 text-red-500" }),
      /* @__PURE__ */ jsx("p", { className: "font-bold text-lg text-center px-8", children: callError }),
      /* @__PURE__ */ jsx("p", { className: "text-sm text-gray-400", children: "\u901A\u8A71\u3092\u7D42\u4E86\u3057\u307E\u3059..." })
    ] });
  }
  return /* @__PURE__ */ jsxs("div", { ref: mediaRootRef, className: "fixed inset-0 z-[1000] bg-black flex flex-col animate-in fade-in", style: { backgroundImage: backgroundUrl ? `url(${backgroundUrl})` : "none", backgroundSize: "cover" }, children: [
      jsx(CallFun, { db, appId, chatId, sessionId, uid: user.uid, blocked: room?.profile?.blockedUsers }),
      jsx(CallTools, { uid: user.uid, chatId, room, pcRef, localStreamRef, mediaRootRef, isMuted, isScreenSharing }),
    /* @__PURE__ */ jsxs("div", { className: `call-media min-h-0 relative flex-1 flex items-center justify-center backdrop-blur-md bg-black/30 ${videoMode ? "call-split" : ""}`, children: [
      /* @__PURE__ */ jsx("audio", { "data-call-remote": true, ref: remoteAudioRef, autoPlay: true, playsInline: true, className: "hidden" }),
      remoteStream && hasRemoteVideo ? /* @__PURE__ */ jsx("video", { "data-call-remote": true, ref: remoteVideoRef, autoPlay: true, playsInline: true, className: "call-half w-full h-full object-cover" }) : /* @__PURE__ */ jsxs("div", { className: "call-half text-white flex flex-col items-center justify-center gap-4", children: [
        /* @__PURE__ */ jsx("div", { className: "w-20 h-20 rounded-full bg-gray-700 flex items-center justify-center animate-pulse", children: /* @__PURE__ */ jsx(User, { className: "w-10 h-10" }) }),
        /* @__PURE__ */ jsx("p", { className: "font-bold text-lg drop-shadow-md", children: remoteStream ? videoMode ? "\u30D3\u30C7\u30AA\u3092\u53D7\u4FE1\u4E2D..." : "\u97F3\u58F0\u901A\u8A71\u4E2D..." : "\u63A5\u7D9A\u4E2D..." })
      ] }),
      cameraError && /* @__PURE__ */ jsx("p", { role: "alert", className: "absolute bottom-4 left-4 right-4 z-10 bg-white/95 text-red-600 text-xs font-bold text-center px-4 py-2 rounded-xl", children: cameraError }),
      needsRemotePlay && /* @__PURE__ */ jsxs("button", { onClick: resumeRemotePlayback, className: "absolute top-4 left-1/2 -translate-x-1/2 bg-white/90 text-gray-800 text-xs font-bold px-4 py-2 rounded-full shadow-lg", children: [
        /* @__PURE__ */ jsx(Volume2, { className: "w-4 h-4 inline mr-1" }),
        "\u97F3\u58F0\u3092\u518D\u751F"
            ] }),
      videoMode && /* @__PURE__ */ jsxs("div", { className: "call-half relative bg-black overflow-hidden", children: [
        /* @__PURE__ */ jsx("video", { ref: localVideoRef, autoPlay: true, playsInline: true, muted: true, className: "w-full h-full object-cover", style: { filter: getFilterStyle(activeEffect) } }),
        activeEffect && activeEffect !== "Normal" && /* @__PURE__ */ jsx("div", { className: "absolute bottom-1 left-1 bg-black/50 text-white text-[8px] px-1 rounded", children: activeEffect })
      ] })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "relative z-[1003] h-24 bg-black/80 flex items-center justify-center gap-2 sm:gap-6 pb-6 backdrop-blur-lg", children: [
      /* @__PURE__ */ jsx("button", { onClick: toggleMute, "aria-label": "マイクのオン・オフ", className: `w-12 h-12 sm:w-16 sm:h-16 shrink-0 rounded-full flex items-center justify-center transition-all ${isMuted ? "bg-white text-black" : "bg-gray-700 text-white hover:bg-gray-600"}`, children: isMuted ? /* @__PURE__ */ jsx(MicOff, { className: "w-6 h-6" }) : /* @__PURE__ */ jsx(Mic, { className: "w-6 h-6" }) }),
      /* @__PURE__ */ videoMode && jsx("button", { "aria-label": "\u30ab\u30e1\u30e9\u5207\u66ff", "data-call-camera": true, onClick: switchCamera, disabled: !videoMode || isVideoOff || isScreenSharing, className: `w-12 h-12 sm:w-16 sm:h-16 shrink-0 rounded-full ${!videoMode || isVideoOff || isScreenSharing ? "bg-gray-700/50 text-white/50" : "bg-gray-700 text-white hover:bg-gray-600"} shadow-lg transform hover:scale-110 transition-all flex items-center justify-center`, children: /* @__PURE__ */ jsx(RefreshCcw, { className: "w-6 h-6" }) }),
      /* @__PURE__ */ videoMode && jsx("button", { "aria-label": "\u753b\u9762\u5171\u6709", "data-call-screen": true, onClick: toggleScreenShare, disabled: !videoMode || (isVideoOff && !isScreenSharing), className: `w-12 h-12 sm:w-16 sm:h-16 shrink-0 rounded-full ${!videoMode || isVideoOff ? "bg-gray-700/50 text-white/50" : isScreenSharing ? "bg-green-500 text-white hover:bg-green-600" : "bg-gray-700 text-white hover:bg-gray-600"} shadow-lg transform hover:scale-110 transition-all flex items-center justify-center`, children: isScreenSharing ? /* @__PURE__ */ jsx(ScreenShareOff, { className: "w-6 h-6" }) : /* @__PURE__ */ jsx(ScreenShare, { className: "w-6 h-6" }) }),
      /* @__PURE__ */ jsxs("button", { onClick: onEndCall, className: "w-16 h-16 sm:w-20 sm:h-20 shrink-0 rounded-full bg-red-600 text-white shadow-lg hover:bg-red-700 transform hover:scale-110 transition-all flex flex-col items-center justify-center gap-1", children: [
        /* @__PURE__ */ jsx(PhoneOff, { className: "w-8 h-8" }),
        /* @__PURE__ */ jsx("span", { className: "text-[10px] font-bold", children: "\u7D42\u4E86" })
      ] }),
      /* @__PURE__ */ jsx("button", { onClick: toggleVideo, disabled: cameraBusy, "data-call-video": true, "data-camera-on": videoMode && !isVideoOff && !isScreenSharing && !cameraBusy, "aria-label": videoMode ? "カメラのオン・オフ" : "ビデオに切り替え", title: videoMode ? "カメラのオン・オフ" : "ビデオに切り替え", className: `w-12 h-12 sm:w-16 sm:h-16 shrink-0 rounded-full flex items-center justify-center transition-all ${isVideoOff ? "bg-white text-black" : "bg-gray-700 text-white hover:bg-gray-600"}`, children: isVideoOff ? /* @__PURE__ */ jsx(VideoOff, { className: "w-6 h-6" }) : /* @__PURE__ */ jsx(Video, { className: "w-6 h-6" }) })
    ] })
  ] });
};

const GroupCallView = ({ user, chatId, room, callData, onEndCall, isVideoEnabled = true, activeEffect, backgroundUrl, effects = [] }) => {
  const [participants, setParticipants] = useState([]);
  const [remoteStreams, setRemoteStreams] = useState({});
  const [lostPeers, setLostPeers] = useState([]); // 通信が切れたままの相手
  const peerUnsubsRef = useRef(new Map());
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(!isVideoEnabled);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [callError, setCallError] = useState(null);
  const [videoMode, setVideoMode] = useState(isVideoEnabled);
  const [cameraBusy, setCameraBusy] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const localVideoRef = useRef(null);
  const pcsRef = useRef(new Map());
  const localStreamRef = useRef(null);
  const mediaRootRef = useRef(null);
  const screenStreamRef = useRef(null);
  const videoDevicesRef = useRef([]);
  const activeVideoDeviceIdRef = useRef(null);
  const seenCandidateIdsRef = useRef(new Map());
  const unsubscribersRef = useRef([]);
  const sessionId = callData?.sessionId || "";

  const getFilterStyle = (effectName) => {
    if (!effectName || effectName === "Normal") return "none";
    const sanitizeFilter = (filterValue) => {
      if (typeof filterValue !== "string") return "none";
      const v = filterValue.trim();
      if (!v) return "none";
      const lower = v.toLowerCase();
      if (lower.includes("drop-shadow") || lower.includes("url(")) return "none";
      if (v.length > 200) return "none";
      return v;
    };
    const effect = (effects || []).find((e) => e.name === effectName);
    if (effect && effect.filter) return sanitizeFilter(effect.filter);
    if (effectName === "Kawaii") return "brightness(1.1) saturate(1.2)";
    if (effectName === "Cool") return "contrast(1.2) saturate(0.9)";
    if (effectName === "Retro") return "sepia(0.6) contrast(1.1)";
    return "none";
  };

  const cleanup = useCallback(() => {
    unsubscribersRef.current.forEach((u) => {
      try { u(); } catch { }
    });
    unsubscribersRef.current = [];
    try {
      pcsRef.current.forEach((pc) => {
        try {
          pc.onicecandidate = null;
          pc.ontrack = null;
          pc.onconnectionstatechange = null;
          pc.close();
        } catch { }
      });
    } catch { }
    pcsRef.current = new Map();
    try {
      if (localStreamRef.current) localStreamRef.current.getTracks().forEach((t) => t.stop());
    } catch { }
    localStreamRef.current = null;
    try {
      if (screenStreamRef.current) { stopScreenAudio(screenStreamRef.current); screenStreamRef.current.getTracks().forEach((t) => t.stop()); }
    } catch { }
    screenStreamRef.current = null;
    setIsScreenSharing(false);
    setRemoteStreams({});
  }, []);

  useEffect(() => {
    return () => cleanup();
  }, [cleanup]);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      if (!sessionId || !chatId || !user?.uid) return;
      try {
        const devices = await navigator.mediaDevices.enumerateDevices().catch(() => []);
        videoDevicesRef.current = devices.filter((d) => d.kind === "videoinput");
        const hasVideoInput = videoDevicesRef.current.length > 0;
        const wantVideo = !!isVideoEnabled && hasVideoInput;
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
          video: wantVideo ? { facingMode: "user", width: { ideal: 640, max: 1280 }, height: { ideal: 360, max: 720 }, frameRate: { ideal: 24, max: 30 } } : false
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        localStreamRef.current = stream;
        const vt = stream.getVideoTracks?.()[0];
        const settings = vt?.getSettings?.();
        if (settings?.deviceId) activeVideoDeviceIdRef.current = settings.deviceId;
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
          localVideoRef.current.muted = true;
          try { await localVideoRef.current.play(); } catch { }
        }

        const sessionRef = doc(db, "artifacts", appId, "public", "data", "chats", chatId, "group_calls", sessionId);
        await setDoc(sessionRef, { sessionId, callType: isVideoEnabled ? "video" : "audio", updatedAt: serverTimestamp() }, { merge: true });
        await setDoc(doc(sessionRef, "participants", user.uid), {
          uid: user.uid,
          name: user.displayName || "",
          joinedAt: serverTimestamp(),
          videoEnabled: !!isVideoEnabled,
          screenSharing: false
        }, { merge: true });

        const unsubParts = onSnapshot(collection(sessionRef, "participants"), (snap) => {
          const list = snap.docs.map((d) => d.data()).filter((p) => p && p.uid);
          setParticipants(list);
        });
        unsubscribersRef.current.push(unsubParts);
      } catch (e) {
        console.error(e);
        setCallError("通話を開始できませんでした（マイク/カメラの許可を確認してください）");
      }
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [chatId, sessionId, user?.uid, isVideoEnabled]);

  const getPairId = (a, b) => [a, b].sort().join("__");

  const ensurePeer = useCallback((remoteUid) => {
    if (!remoteUid || remoteUid === user.uid) return;
    if (pcsRef.current.has(remoteUid)) return;
    const pc = new RTCPeerConnection(rtcConfig);
    pcsRef.current.set(remoteUid, pc);

    const remoteStream = new MediaStream();
    setRemoteStreams((prev) => ({ ...prev, [remoteUid]: remoteStream }));

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => {
        try { pc.addTrack(t, localStreamRef.current); } catch { }
      });
      try {
        const sender = pc.getSenders().find((s) => s.track && s.track.kind === "video");
        if (sender) {
          const params = sender.getParameters();
          if (!params.encodings || params.encodings.length === 0) params.encodings = [{}];
          params.encodings[0].maxBitrate = 2500000;
          params.degradationPreference = "maintain-framerate";
          sender.setParameters(params).catch(() => {});
        }
      } catch { }
    }

    pc.ontrack = (event) => {
      if (!remoteStream.getTracks().some((t) => t.id === event.track.id)) remoteStream.addTrack(event.track);
      setRemoteStreams((prev) => ({ ...prev, [remoteUid]: remoteStream }));
    };

    const sessionRef = doc(db, "artifacts", appId, "public", "data", "chats", chatId, "group_calls", sessionId);
    const pairId = getPairId(user.uid, remoteUid);
    const pairRef = doc(sessionRef, "pairs", pairId);
    const candidatesCol = collection(pairRef, "candidates");

    pc.onicecandidate = (event) => {
      if (!event.candidate) return;
      addDoc(candidatesCol, { from: user.uid, candidate: event.candidate.toJSON ? event.candidate.toJSON() : event.candidate, createdAt: Date.now() }).catch(() => {});
    };

    const iAmOfferer = user.uid < remoteUid;
    if (iAmOfferer && localStreamRef.current && !videoTransceiver(pc)) {
      pc.addTransceiver("video", { direction: "sendrecv", streams: [localStreamRef.current] });
    }

    const unsubPair = onSnapshot(pairRef, async (snap) => {
      const data = snap.data() || {};
      try {
        if (!data.offerSdp && iAmOfferer && pc.signalingState === "stable") {
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          await setDoc(pairRef, { offerSdp: offer.sdp, offerType: offer.type, offererId: user.uid, sessionId }, { merge: true });
        }
        if (data.offerSdp && !iAmOfferer && !pc.currentRemoteDescription) {
          await pc.setRemoteDescription(new RTCSessionDescription({ type: data.offerType || "offer", sdp: data.offerSdp }));
          const video = videoTransceiver(pc);
          if (video) {
            video.direction = "sendrecv";
            const track = localStreamRef.current?.getVideoTracks()[0];
            if (track && !video.sender.track) await video.sender.replaceTrack(track);
          }
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          await setDoc(pairRef, { answerSdp: answer.sdp, answerType: answer.type, answererId: user.uid }, { merge: true });
        }
        if (data.answerSdp && iAmOfferer && !pc.currentRemoteDescription) {
          await pc.setRemoteDescription(new RTCSessionDescription({ type: data.answerType || "answer", sdp: data.answerSdp }));
        }
      } catch (e) {
        console.warn("pair signaling failed:", e);
      }
    });
    unsubscribersRef.current.push(unsubPair);
    peerUnsubsRef.current.set(remoteUid, [unsubPair]);
    // アプリを閉じるなどで急にいなくなった相手は、8秒たっても戻らなければ枠を消す
    let wasConnected = false, lostTimer = null;
    pc.onconnectionstatechange = () => {
      clearTimeout(lostTimer);
      if (pc.connectionState === "connected") {
        wasConnected = true;
        setLostPeers((prev) => prev.filter((id) => id !== remoteUid));
      } else if (wasConnected && ["disconnected", "failed"].includes(pc.connectionState)) {
        lostTimer = setTimeout(() => setLostPeers((prev) => [...new Set([...prev, remoteUid])]), 8000);
      }
    };

    const unsubCandidates = onSnapshot(candidatesCol, (snap) => {
      let seen = seenCandidateIdsRef.current.get(remoteUid);
      if (!seen) {
        seen = new Set();
        seenCandidateIdsRef.current.set(remoteUid, seen);
      }
      snap.docChanges().forEach((ch) => {
        if (ch.type !== "added") return;
        if (seen.has(ch.doc.id)) return;
        seen.add(ch.doc.id);
        const d = ch.doc.data();
        if (!d || d.from === user.uid) return;
        try {
          pc.addIceCandidate(new RTCIceCandidate(d.candidate));
        } catch {
        }
      });
    });
    unsubscribersRef.current.push(unsubCandidates);
    peerUnsubsRef.current.get(remoteUid)?.push(unsubCandidates);
  }, [chatId, sessionId, user.uid]);

  useEffect(() => {
    if (!sessionId) return;
    participants.forEach((p) => {
      if (p?.uid && p.uid !== user.uid) ensurePeer(p.uid);
    });
    // 抜けた人の接続と枠を消す。入り直せるように、接続用のデータも消す
    const present = new Set(participants.map((p) => p.uid));
    pcsRef.current.forEach((pc, uid) => {
      if (present.has(uid)) return;
      peerUnsubsRef.current.get(uid)?.forEach((off) => off());
      peerUnsubsRef.current.delete(uid);
      pc.onicecandidate = null;
      pc.ontrack = null;
      pc.onconnectionstatechange = null;
      pc.close();
      pcsRef.current.delete(uid);
      seenCandidateIdsRef.current.delete(uid);
      const pairRef = doc(db, "artifacts", appId, "public", "data", "chats", chatId, "group_calls", sessionId, "pairs", getPairId(user.uid, uid));
      getDocs(collection(pairRef, "candidates"))
        .then((snap) => Promise.all(snap.docs.map((d) => deleteDoc(d.ref))))
        .then(() => deleteDoc(pairRef))
        .catch((e) => console.warn("pair cleanup failed:", e));
      setRemoteStreams((prev) => { const next = { ...prev }; delete next[uid]; return next; });
    });
  }, [participants, ensurePeer, sessionId, user.uid]);

  const toggleMute = () => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const shouldMute = !isMuted;
    stream.getAudioTracks().forEach((t) => t.enabled = !shouldMute);
    setIsMuted(shouldMute);
  };

  const startCamera = async () => {
    const stream = localStreamRef.current;
    if (!stream || cameraBusy) return;
    setCameraBusy(true);
    setCameraError("");
    try {
      const camStream = await navigator.mediaDevices.getUserMedia({ video: CAMERA_CONSTRAINTS, audio: false });
      const track = camStream.getVideoTracks()[0];
      if (localStreamRef.current !== stream) { track.stop(); return; }
      await replaceOutgoingVideoTrackAll(track);
      const devices = await navigator.mediaDevices.enumerateDevices().catch(() => []);
      videoDevicesRef.current = devices.filter((d) => d.kind === "videoinput");
      activeVideoDeviceIdRef.current = track.getSettings?.().deviceId || null;
      setIsVideoOff(false);
      setVideoMode(true);
      await setDoc(
        doc(db, "artifacts", appId, "public", "data", "chats", chatId, "group_calls", sessionId, "participants", user.uid),
        { videoEnabled: true },
        { merge: true }
      );
    } catch (e) {
      console.warn("startCamera failed:", e);
      setCameraError("カメラを開始できませんでした。カメラの許可を確認してください。");
    } finally {
      setCameraBusy(false);
    }
  };

  const toggleVideo = () => {
    if (!videoMode) { startCamera(); return; }
    const stream = localStreamRef.current;
    if (!stream) return;
    const shouldDisable = !isVideoOff;
    stream.getVideoTracks().forEach((t) => t.enabled = !shouldDisable);
    setIsVideoOff(shouldDisable);
  };

  const replaceOutgoingVideoTrackAll = async (newTrack) => {
    const stream = localStreamRef.current;
    if (!stream || !newTrack) return;
    const oldTracks = stream.getVideoTracks();
    oldTracks.forEach((t) => {
      if (t !== newTrack) {
        stream.removeTrack(t);
        try { t.stop(); } catch { }
      }
    });
    if (!stream.getVideoTracks().includes(newTrack)) stream.addTrack(newTrack);
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = stream;
      localVideoRef.current.muted = true;
      try { await localVideoRef.current.play(); } catch { }
    }
    pcsRef.current.forEach((pc) => {
      const sender = videoTransceiver(pc)?.sender;
      if (sender) sender.replaceTrack(newTrack).catch(() => {});
    });
  };

  const switchCamera = async () => {
    if (!videoMode || isVideoOff || isScreenSharing) return;
    try {
      let devices = videoDevicesRef.current;
      if (!devices || devices.length === 0) {
        const all = await navigator.mediaDevices.enumerateDevices().catch(() => []);
        devices = all.filter((d) => d.kind === "videoinput");
        videoDevicesRef.current = devices;
      }
      if (!devices || devices.length <= 1) return;
      const currentId = activeVideoDeviceIdRef.current;
      const idx = devices.findIndex((d) => d.deviceId === currentId);
      const next = devices[(idx + 1) % devices.length];
      const newStream = await navigator.mediaDevices.getUserMedia({
        video: {
          deviceId: next?.deviceId ? { exact: next.deviceId } : void 0,
          width: { ideal: 640, max: 1280 },
          height: { ideal: 360, max: 720 },
          frameRate: { ideal: 24, max: 30 }
        },
        audio: false
      });
      const newTrack = newStream.getVideoTracks()[0];
      if (!newTrack) return;
      activeVideoDeviceIdRef.current = next?.deviceId || activeVideoDeviceIdRef.current;
      await replaceOutgoingVideoTrackAll(newTrack);
    } catch (e) {
      console.warn("switchCamera failed:", e);
    }
  };

  const stopScreenShare = async () => {
    if (!screenStreamRef.current) return;
    const restoreVideo = screenStreamRef.current.getVideoTracks()[0]?.enabled !== false;
    try {
      const s = screenStreamRef.current;
      screenStreamRef.current = null;
      setIsScreenSharing(false);
      if (s) {
        await stopScreenAudio(s);
        try { s.getTracks().forEach((t) => t.stop()); } catch { }
      }
      if (!videoMode || !localStreamRef.current) return;
      const deviceId = activeVideoDeviceIdRef.current;
      const camStream = await navigator.mediaDevices.getUserMedia({
        video: deviceId ? { deviceId: { exact: deviceId }, width: { ideal: 640, max: 1280 }, height: { ideal: 360, max: 720 }, frameRate: { ideal: 24, max: 30 } } : { facingMode: "user", width: { ideal: 640, max: 1280 }, height: { ideal: 360, max: 720 }, frameRate: { ideal: 24, max: 30 } },
        audio: false
      });
      const camTrack = camStream.getVideoTracks()[0];
      if (!localStreamRef.current) { camTrack?.stop(); return; }
      if (camTrack) { camTrack.enabled = restoreVideo; await replaceOutgoingVideoTrackAll(camTrack); }
    } catch (e) {
      console.warn("stopScreenShare failed:", e);
    }
  };

  const toggleScreenShare = async () => {
    if (!videoMode || (isVideoOff && !isScreenSharing)) return;
    if (isScreenSharing) {
      await stopScreenShare();
      return;
    }
    try {
      const displayStream = await requestScreen();
      if (!localStreamRef.current) { displayStream.getTracks().forEach(t => t.stop()); return; }
      const track = displayStream.getVideoTracks()[0];
      if (!track) return;
      screenStreamRef.current = displayStream;
      setIsScreenSharing(true);
      track.onended = () => {
        stopScreenShare();
      };
      await replaceOutgoingVideoTrackAll(track);
      await startScreenAudio(displayStream, localStreamRef.current, () => Array.from(pcsRef.current.values()));
    } catch (e) {
      console.warn("toggleScreenShare failed:", e);
    }
  };

  const tiles = useMemo(() => {
    const remotes = Object.entries(remoteStreams).filter(([uid]) => !lostPeers.includes(uid)).map(([uid, stream]) => ({ uid, stream, isLocal: false }));
    const local = { uid: user.uid, stream: localStreamRef.current, isLocal: true };
    return [local, ...remotes];
  }, [remoteStreams, lostPeers, user.uid]);

  const cols = useMemo(() => {
    const n = tiles.length;
    if (n <= 1) return 1;
    if (n === 2) return 2;
    if (n <= 4) return 2;
    if (n <= 6) return 3;
    return 3;
  }, [tiles.length]);

  if (callError) {
    return /* @__PURE__ */ jsxs("div", { className: "fixed inset-0 z-[1000] bg-black flex items-center justify-center text-white flex-col gap-4", children: [
      /* @__PURE__ */ jsx(AlertCircle, { className: "w-16 h-16 text-red-500" }),
      /* @__PURE__ */ jsx("p", { className: "font-bold text-lg text-center px-8", children: callError }),
      /* @__PURE__ */ jsx("button", { onClick: onEndCall, className: "bg-red-600 px-6 py-3 rounded-full font-bold", children: "戻る" })
    ] });
  }

  return /* @__PURE__ */ jsxs("div", { ref: mediaRootRef, className: "fixed inset-0 z-[1000] bg-black flex flex-col", children: [
      jsx(CallFun, { db, appId, chatId, sessionId, uid: user.uid, blocked: room?.profile?.blockedUsers }),
      jsx(CallTools, { uid: user.uid, chatId, room, pcsRef, localStreamRef, mediaRootRef, isMuted, isScreenSharing }),
      tiles.length === 1 && jsx("audio", { "data-call-remote": true }, "audio-idle"),
      tiles.filter((t) => !t.isLocal).map((t) => jsx("audio", { "data-call-remote": true, autoPlay: true, playsInline: true, ref: (el) => {
        if (!el) return;
        const tracks = t.stream.getAudioTracks();
        if (tracks.length && el.srcObject?.getAudioTracks()[0] !== tracks[0]) el.srcObject = new MediaStream(tracks);
        if (el.srcObject && el.paused) el.play().catch(() => {});
      } }, `audio-${t.uid}`)),
    /* @__PURE__ */ jsx("div", { className: "flex-1 relative overflow-hidden", style: { backgroundImage: backgroundUrl ? `url(${backgroundUrl})` : void 0, backgroundSize: "cover", backgroundPosition: "center" }, children: /* @__PURE__ */ jsx("div", { className: "w-full h-full p-2", style: { display: "grid", gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gap: "8px" }, children: tiles.map((t) => {
      const isLocal = t.isLocal;
      const filter = isLocal ? getFilterStyle(activeEffect) : "none";
      return /* @__PURE__ */ jsxs("div", { className: "relative bg-black rounded-xl overflow-hidden border border-white/10", children: [
        /* @__PURE__ */ jsx("video", { "data-call-remote": isLocal ? undefined : true, ref: (el) => {
          if (!el) return;
          if (t.stream && el.srcObject !== t.stream) el.srcObject = t.stream;
          el.muted = true;
          el.playsInline = true;
          el.autoplay = true;
          el.play()?.catch(() => {});
        }, className: "w-full h-full object-cover", style: { filter }, autoPlay: true, playsInline: true }),
        (isLocal ? !videoMode : participants.find((p) => p.uid === t.uid)?.videoEnabled === false) && jsx("div", { className: "absolute inset-0 flex items-center justify-center bg-gray-800 text-white", children: jsx(User, { className: "w-10 h-10" }) }),
        /* @__PURE__ */ jsx("div", { className: "absolute bottom-1 left-1 bg-black/40 text-white text-[10px] px-2 py-0.5 rounded-full", children: isLocal ? "You" : (participants.find((p) => p.uid === t.uid)?.name || t.uid.slice(0, 6)) })
      ] }, t.uid);
    }) }) }),
    cameraError && jsx("p", { role: "alert", className: "bg-white text-red-600 text-xs font-bold text-center px-4 py-2", children: cameraError }),
    /* @__PURE__ */ jsxs("div", { className: "relative z-[1003] h-24 bg-black/80 flex items-center justify-center gap-2 sm:gap-6 pb-6 backdrop-blur-lg", children: [
      /* @__PURE__ */ jsx("button", { onClick: toggleMute, className: `w-12 h-12 sm:w-16 sm:h-16 shrink-0 rounded-full ${isMuted ? "bg-red-600 text-white" : "bg-gray-700 text-white hover:bg-gray-600"} shadow-lg transform hover:scale-110 transition-all flex items-center justify-center`, children: isMuted ? /* @__PURE__ */ jsx(MicOff, { className: "w-6 h-6" }) : /* @__PURE__ */ jsx(Mic, { className: "w-6 h-6" }) }),
      /* @__PURE__ */ jsx("button", { onClick: switchCamera, disabled: !videoMode || isVideoOff || isScreenSharing, className: `w-12 h-12 sm:w-16 sm:h-16 shrink-0 rounded-full ${!videoMode || isVideoOff || isScreenSharing ? "bg-gray-700/50 text-white/50" : "bg-gray-700 text-white hover:bg-gray-600"} shadow-lg transform hover:scale-110 transition-all flex items-center justify-center`, children: /* @__PURE__ */ jsx(RefreshCcw, { className: "w-6 h-6" }) }),
      /* @__PURE__ */ jsx("button", { onClick: toggleScreenShare, disabled: !videoMode || (isVideoOff && !isScreenSharing), className: `w-12 h-12 sm:w-16 sm:h-16 shrink-0 rounded-full ${!videoMode || isVideoOff ? "bg-gray-700/50 text-white/50" : isScreenSharing ? "bg-green-500 text-white hover:bg-green-600" : "bg-gray-700 text-white hover:bg-gray-600"} shadow-lg transform hover:scale-110 transition-all flex items-center justify-center`, children: isScreenSharing ? /* @__PURE__ */ jsx(ScreenShareOff, { className: "w-6 h-6" }) : /* @__PURE__ */ jsx(ScreenShare, { className: "w-6 h-6" }) }),
      /* @__PURE__ */ jsxs("button", { onClick: onEndCall, className: "w-16 h-16 sm:w-20 sm:h-20 shrink-0 bg-red-600 rounded-full text-white shadow-lg hover:bg-red-700 transform hover:scale-110 transition-all flex flex-col items-center justify-center gap-1", children: [
        /* @__PURE__ */ jsx(PhoneOff, { className: "w-8 h-8" }),
        /* @__PURE__ */ jsx("span", { className: "text-[10px] font-bold", children: "\u7D42\u4E86" })
      ] }),
      /* @__PURE__ */ jsx("button", { onClick: toggleVideo, disabled: cameraBusy, "data-call-video": true, "data-camera-on": videoMode && !isVideoOff && !isScreenSharing && !cameraBusy, "aria-label": videoMode ? "カメラのオン・オフ" : "ビデオに切り替え", title: videoMode ? "カメラのオン・オフ" : "ビデオに切り替え", className: `w-12 h-12 sm:w-16 sm:h-16 shrink-0 rounded-full ${isVideoOff ? "bg-white text-black" : "bg-gray-700 text-white hover:bg-gray-600"} shadow-lg transform hover:scale-110 transition-all flex items-center justify-center`, children: isVideoOff ? /* @__PURE__ */ jsx(VideoOff, { className: "w-6 h-6" }) : /* @__PURE__ */ jsx(Video, { className: "w-6 h-6" }) })
    ] })
  ] });
};

const AIEffectGenerator = ({ user, onClose, showNotification, onSelectEffect }) => {
  const [sourceImage, setSourceImage] = useState(null);
  const [generatedEffects, setGeneratedEffects] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const canvasRef = useRef(null);
  const handleImageUpload = (e) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const file = files[0];
    const reader = new FileReader();
    reader.onload = (event) => {
      setSourceImage(event.target.result);
      generateEffects(event.target.result);
    };
    reader.readAsDataURL(file);
  };
  const generateEffects = async (imgSrc) => {
    setIsProcessing(true);
    setGeneratedEffects([]);
    await new Promise((r) => setTimeout(r, 1500));
    const img = new Image();
    img.onload = () => {
      const effects = [
        { name: "Normal", filter: "none" },
        { name: "Sepia", filter: "sepia(100%)" },
        { name: "Grayscale", filter: "grayscale(100%)" },
        { name: "Invert", filter: "invert(100%)" },
        { name: "Hue", filter: "hue-rotate(90deg)" },
        { name: "Contrast", filter: "contrast(200%)" },
        { name: "Blur", filter: "blur(4px)" },
        { name: "Bright", filter: "brightness(150%)" }
      ];
      const results = [];
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const MAX_SIZE = 200;
      let w = img.width;
      let h = img.height;
      if (w > h) {
        if (w > MAX_SIZE) {
          h *= MAX_SIZE / w;
          w = MAX_SIZE;
        }
      } else {
        if (h > MAX_SIZE) {
          w *= MAX_SIZE / h;
          h = MAX_SIZE;
        }
      }
      canvas.width = w;
      canvas.height = h;
      effects.forEach((effect) => {
        ctx.filter = effect.filter;
        ctx.drawImage(img, 0, 0, w, h);
        results.push({ name: effect.name, filter: effect.filter, image: canvas.toDataURL("image/jpeg", 0.8) });
      });
      setGeneratedEffects(results);
      setIsProcessing(false);
      showNotification("AI\u304C8\u30D1\u30BF\u30FC\u30F3\u306E\u30A8\u30D5\u30A7\u30AF\u30C8\u3092\u751F\u6210\u3057\u307E\u3057\u305F\uFF01\u2728");
    };
    img.src = imgSrc;
  };
  const saveEffect = async (effect) => {
    try {
      await addDoc(collection(db, "artifacts", appId, "public", "data", "users", user.uid, "effects"), {
        name: effect.name,
        image: effect.image,
        filter: effect.filter || null,
        type: "created",
        ownerId: user.uid,
        creatorId: user.uid,
        forSale: false,
        price: 0,
        soldCount: 0,
        createdAt: serverTimestamp()
      });
      showNotification(`${effect.name} \u30A8\u30D5\u30A7\u30AF\u30C8\u3092\u4FDD\u5B58\u3057\u307E\u3057\u305F`);
      if (onSelectEffect) onSelectEffect(effect.name);
      onClose();
    } catch (e) {
      console.error(e);
      showNotification("\u4FDD\u5B58\u306B\u5931\u6557\u3057\u307E\u3057\u305F");
    }
  };
  return /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-[2000] bg-black/90 flex flex-col items-center justify-center p-6 backdrop-blur-md animate-in fade-in", children: /* @__PURE__ */ jsxs("div", { className: "bg-white w-full max-w-md rounded-3xl p-6 shadow-2xl relative overflow-hidden flex flex-col max-h-[90vh]", children: [
    /* @__PURE__ */ jsx("button", { onClick: onClose, className: "absolute top-4 right-4 bg-gray-100 p-2 rounded-full hover:bg-gray-200 z-10", children: /* @__PURE__ */ jsx(X, { className: "w-5 h-5" }) }),
    /* @__PURE__ */ jsxs("h2", { className: "text-xl font-bold mb-4 flex items-center gap-2 flex-shrink-0", children: [
      /* @__PURE__ */ jsx(Sparkles, { className: "w-6 h-6 text-purple-500" }),
      " AI\u30A8\u30D5\u30A7\u30AF\u30C8\u751F\u6210"
    ] }),
    !sourceImage ? /* @__PURE__ */ jsx("div", { className: "flex flex-col items-center justify-center flex-1 border-2 border-dashed border-gray-300 rounded-2xl bg-gray-50 hover:bg-gray-100 transition-colors", children: /* @__PURE__ */ jsxs("label", { className: "cursor-pointer flex flex-col items-center p-10 w-full h-full justify-center", children: [
      /* @__PURE__ */ jsx(Upload, { className: "w-12 h-12 text-gray-400 mb-2" }),
      /* @__PURE__ */ jsx("span", { className: "text-sm font-bold text-gray-500", children: "\u753B\u50CF\u3092\u30A2\u30C3\u30D7\u30ED\u30FC\u30C9\u3057\u3066\u751F\u6210" }),
      /* @__PURE__ */ jsx("input", { type: "file", className: "hidden", accept: "image/*", onChange: handleImageUpload })
    ] }) }) : /* @__PURE__ */ jsxs("div", { className: "flex flex-col flex-1 overflow-hidden", children: [
      /* @__PURE__ */ jsx("div", { className: "flex-1 overflow-y-auto p-2", children: isProcessing ? /* @__PURE__ */ jsxs("div", { className: "flex flex-col items-center justify-center h-64", children: [
        /* @__PURE__ */ jsx(Loader2, { className: "w-12 h-12 animate-spin text-purple-500 mb-4" }),
        /* @__PURE__ */ jsx("p", { className: "text-sm font-bold text-gray-500 animate-pulse", children: "AI\u304C\u601D\u8003\u4E2D..." })
      ] }) : /* @__PURE__ */ jsx("div", { className: "grid grid-cols-2 gap-4", children: generatedEffects.map((ef, i) => /* @__PURE__ */ jsxs("div", { onClick: () => saveEffect(ef), className: "bg-white p-2 rounded-xl shadow-sm border border-gray-100 flex flex-col items-center cursor-pointer hover:ring-2 ring-purple-500 transition-all group", children: [
        /* @__PURE__ */ jsx("div", { className: "w-full aspect-square bg-gray-100 rounded-lg overflow-hidden mb-2 relative", children: /* @__PURE__ */ jsx("img", { src: ef.image, className: "w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" }) }),
        /* @__PURE__ */ jsx("span", { className: "text-xs font-bold text-gray-700", children: ef.name })
      ] }, i)) }) }),
      /* @__PURE__ */ jsx("button", { onClick: () => {
        setSourceImage(null);
        setGeneratedEffects([]);
      }, className: "mt-4 w-full py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl flex-shrink-0", children: "\u3084\u308A\u76F4\u3059" })
    ] }),
    /* @__PURE__ */ jsx("canvas", { ref: canvasRef, className: "hidden" })
  ] }) });
};
const CoinTransferModal = ({ onClose, myWallet, myUid, targetUid, targetName, showNotification }) => {
  const [amount, setAmount] = useState("");
  const [sending, setSending] = useState(false);
  const handleSend = async () => {
    const val = parseInt(amount, 10);
    if (isNaN(val) || val <= 0) return showNotification("\u6B63\u306E\u6574\u6570\u3092\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044");
    if (val > myWallet) return showNotification("\u6B8B\u9AD8\u304C\u8DB3\u308A\u307E\u305B\u3093");
    setSending(true);
    try {
      await runTransaction(db, async (t) => {
        const senderRef = doc(db, "artifacts", appId, "public", "data", "users", myUid);
        const receiverRef = doc(db, "artifacts", appId, "public", "data", "users", targetUid);
        const senderDoc = await t.get(senderRef);
        if (!senderDoc.exists() || senderDoc.data().wallet < val) throw "\u6B8B\u9AD8\u4E0D\u8DB3\u307E\u305F\u306F\u30A8\u30E9\u30FC";
        t.update(senderRef, { wallet: increment(-val) });
        t.update(receiverRef, { wallet: increment(val) });
        t.set(doc(collection(db, "artifacts", appId, "public", "data", "wallet_tx")), { type: "transfer", fromUid: myUid, toUid: targetUid, participants: [myUid, targetUid], amount: val, note: "", createdAt: serverTimestamp() });
      });
      showNotification(`${targetName}\u3055\u3093\u306B ${val}\u30B3\u30A4\u30F3\u9001\u308A\u307E\u3057\u305F`);
      onClose();
    } catch (e) {
      showNotification("\u9001\u91D1\u30A8\u30E9\u30FC: " + e);
    } finally {
      setSending(false);
    }
  };
  return /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-[600] bg-black/60 flex items-center justify-center p-6 backdrop-blur-sm animate-in fade-in zoom-in", children: /* @__PURE__ */ jsxs("div", { className: "bg-white w-full max-w-sm rounded-[32px] p-6 text-center shadow-2xl", children: [
    /* @__PURE__ */ jsx("h3", { className: "font-bold text-lg mb-4 text-gray-800", children: "\u30B3\u30A4\u30F3\u3092\u9001\u308B" }),
    /* @__PURE__ */ jsxs("div", { className: "bg-yellow-50 p-4 rounded-2xl mb-4 border border-yellow-100", children: [
      /* @__PURE__ */ jsx("div", { className: "text-xs text-yellow-700 font-bold uppercase tracking-widest", children: "\u3042\u306A\u305F\u306E\u6B8B\u9AD8" }),
      /* @__PURE__ */ jsx("div", { className: "text-3xl font-black text-yellow-500 mt-1", children: myWallet?.toLocaleString() })
    ] }),
    /* @__PURE__ */ jsxs("p", { className: "text-sm font-bold text-gray-500 mb-2", children: [
      "To: ",
      targetName
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "relative mb-6", children: [
      /* @__PURE__ */ jsx("input", { type: "number", className: "w-full bg-gray-100 rounded-2xl p-4 text-center font-bold text-xl outline-none focus:ring-2 focus:ring-yellow-400", placeholder: "0", value: amount, onChange: (e) => setAmount(e.target.value) }),
      /* @__PURE__ */ jsx("span", { className: "absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-xs", children: "COIN" })
    ] }),
    /* @__PURE__ */ jsx("button", { onClick: handleSend, disabled: sending, className: "w-full bg-yellow-500 hover:bg-yellow-600 text-white font-bold py-4 rounded-2xl shadow-lg transition-transform active:scale-95 mb-3", children: sending ? /* @__PURE__ */ jsx(Loader2, { className: "animate-spin mx-auto" }) : "\u9001\u91D1\u3059\u308B" }),
    /* @__PURE__ */ jsx("button", { onClick: onClose, className: "text-gray-400 text-xs font-bold hover:text-gray-600", children: "\u30AD\u30E3\u30F3\u30BB\u30EB" })
  ] }) });
};
const ContactSelectModal = ({ onClose, onSend, friends }) => /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-[300] bg-black/60 flex items-center justify-center p-6 backdrop-blur-sm", children: /* @__PURE__ */ jsxs("div", { className: "bg-white w-full max-w-sm rounded-3xl p-6 shadow-2xl flex flex-col max-h-[70vh]", children: [
  /* @__PURE__ */ jsxs("div", { className: "flex justify-between items-center mb-4", children: [
    /* @__PURE__ */ jsx("h3", { className: "font-bold text-lg", children: "\u9023\u7D61\u5148\u3092\u9078\u629E" }),
    /* @__PURE__ */ jsx("button", { onClick: onClose, children: /* @__PURE__ */ jsx(X, { className: "w-6 h-6" }) })
  ] }),
  /* @__PURE__ */ jsx("div", { className: "flex-1 overflow-y-auto space-y-2 pr-2", children: friends.length === 0 ? /* @__PURE__ */ jsx("div", { className: "text-center py-10 text-gray-400 text-sm", children: "\u53CB\u3060\u3061\u304C\u3044\u307E\u305B\u3093" }) : friends.map((f) => /* @__PURE__ */ jsxs("div", { onClick: () => onSend(f), className: "flex items-center gap-3 p-3 hover:bg-gray-50 rounded-2xl cursor-pointer border border-transparent hover:border-gray-100 transition-all", children: [
    /* @__PURE__ */ jsx("img", { src: f.avatar, className: "w-10 h-10 rounded-xl object-cover border" }),
    /* @__PURE__ */ jsx("span", { className: "font-bold text-sm flex-1", children: f.name }),
    /* @__PURE__ */ jsx(Plus, { className: "w-4 h-4 text-green-500" })
  ] }, f.uid)) })
] }) });
const BirthdayCardModal = ({ onClose, onSend, toName }) => {
  const [color, setColor] = useState("pink"), [message, setMessage] = useState("");
  const colors = [{ id: "pink", class: "bg-pink-100 border-pink-300" }, { id: "blue", class: "bg-blue-100 border-blue-300" }, { id: "yellow", class: "bg-yellow-100 border-yellow-300" }, { id: "green", class: "bg-green-100 border-green-300" }];
  return /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-[300] bg-black/60 flex items-center justify-center p-6 backdrop-blur-sm", children: /* @__PURE__ */ jsxs("div", { className: "bg-white w-full max-w-sm rounded-3xl p-6 shadow-2xl", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex justify-between items-center mb-4", children: [
      /* @__PURE__ */ jsx("h3", { className: "font-bold text-lg", children: "\u30AB\u30FC\u30C9\u3092\u9001\u308B" }),
      /* @__PURE__ */ jsx("button", { onClick: onClose, children: /* @__PURE__ */ jsx(X, { className: "w-6 h-6" }) })
    ] }),
    /* @__PURE__ */ jsx("div", { className: "mb-4 flex gap-3", children: colors.map((c) => /* @__PURE__ */ jsx("button", { onClick: () => setColor(c.id), className: `w-10 h-10 rounded-full border-2 ${c.class} ${color === c.id ? "scale-125 ring-2 ring-gray-300" : ""}` }, c.id)) }),
    /* @__PURE__ */ jsxs("div", { className: `p-4 rounded-2xl border-2 mb-4 ${colors.find((c) => c.id === color)?.class}`, children: [
      /* @__PURE__ */ jsxs("div", { className: "font-bold text-gray-700 mb-2", children: [
        "To: ",
        toName
      ] }),
      /* @__PURE__ */ jsx("textarea", { className: "w-full bg-white/50 rounded-xl p-3 text-sm focus:outline-none min-h-[100px]", placeholder: "\u30E1\u30C3\u30BB\u30FC\u30B8...", value: message, onChange: (e) => setMessage(e.target.value) })
    ] }),
    /* @__PURE__ */ jsx("button", { onClick: () => onSend({ color, message }), disabled: !message.trim(), className: "w-full bg-pink-500 text-white font-bold py-3 rounded-2xl shadow-lg", children: "\u9001\u4FE1\u3059\u308B" })
  ] }) });
};
const StickerBuyModal = ({ onClose, onGoToStore, packId }) => {
  return /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-[400] bg-black/60 flex items-center justify-center p-6 backdrop-blur-sm", children: /* @__PURE__ */ jsxs("div", { className: "bg-white w-full max-w-sm rounded-3xl p-6 shadow-2xl text-center", children: [
    /* @__PURE__ */ jsx("div", { className: "w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4", children: /* @__PURE__ */ jsx(ShoppingCart, { className: "w-8 h-8 text-blue-600" }) }),
    /* @__PURE__ */ jsx("h3", { className: "font-bold text-lg mb-2", children: "\u3053\u306E\u30B9\u30BF\u30F3\u30D7\u3092\u8CFC\u5165\u3057\u307E\u3059\u304B\uFF1F" }),
    /* @__PURE__ */ jsx("p", { className: "text-gray-500 text-sm mb-6", children: "\u30B7\u30E7\u30C3\u30D7\u3067\u8A73\u7D30\u3092\u78BA\u8A8D\u3067\u304D\u307E\u3059\u3002" }),
    /* @__PURE__ */ jsxs("div", { className: "flex gap-3", children: [
      /* @__PURE__ */ jsx("button", { onClick: onClose, className: "flex-1 py-3 bg-gray-100 hover:bg-gray-200 font-bold rounded-2xl text-gray-600 transition-colors", children: "\u30AD\u30E3\u30F3\u30BB\u30EB" }),
      /* @__PURE__ */ jsx("button", { onClick: () => {
        onGoToStore(packId);
        onClose();
      }, className: "flex-1 py-3 bg-blue-500 hover:bg-blue-600 font-bold rounded-2xl text-white transition-colors shadow-lg shadow-blue-200", children: "\u30B7\u30E7\u30C3\u30D7\u3078" })
    ] })
  ] }) });
};
const GroupAddMemberModal = ({ onClose, currentMembers, chatId, allUsers, profile, user, chats, showNotification }) => {
  const [selected, setSelected] = useState([]);
  const inviteableFriends = useMemo(() => {
    const candidateUids = new Set(profile?.friends || []);
    (chats || []).forEach((chat) => {
      if (chat?.isGroup || !Array.isArray(chat?.participants) || !chat.participants.includes(user.uid)) return;
      const otherUid = chat.participants.find((p) => p && p !== user.uid);
      if (otherUid) candidateUids.add(otherUid);
    });
    return allUsers.filter((u) => u?.uid && candidateUids.has(u.uid) && !currentMembers.includes(u.uid));
  }, [allUsers, chats, currentMembers, profile?.friends, user.uid]);
  const toggle = (uid) => setSelected((prev) => prev.includes(uid) ? prev.filter((i) => i !== uid) : [...prev, uid]);
  const handleInvite = async () => {
    if (selected.length === 0) return;
    try {
      const addedNames = [];
      await updateDoc(doc(db, "artifacts", appId, "public", "data", "chats", chatId), { participants: arrayUnion(...selected) });
      selected.forEach((uid) => {
        const u = allUsers.find((user2) => user2.uid === uid);
        if (u) addedNames.push(u.name);
      });
      await addDoc(collection(db, "artifacts", appId, "public", "data", "chats", chatId, "messages"), {
        senderId: user.uid,
        content: `${profile.name}\u304C${addedNames.join("\u3001")}\u3092\u62DB\u5F85\u3057\u307E\u3057\u305F\u3002`,
        type: "text",
        createdAt: serverTimestamp(),
        readBy: [user.uid]
      });
      showNotification("\u30E1\u30F3\u30D0\u30FC\u3092\u8FFD\u52A0\u3057\u307E\u3057\u305F");
      onClose();
    } catch (e) {
      showNotification("\u30A8\u30E9\u30FC\u304C\u767A\u751F\u3057\u307E\u3057\u305F");
    }
  };
  return /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-[300] bg-black/60 flex items-center justify-center p-6 backdrop-blur-sm", children: /* @__PURE__ */ jsxs("div", { className: "bg-white w-full max-w-sm rounded-3xl flex flex-col max-h-[70vh]", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex justify-between items-center p-4 border-b", children: [
      /* @__PURE__ */ jsx("h3", { className: "font-bold text-lg", children: "\u30E1\u30F3\u30D0\u30FC\u3092\u8FFD\u52A0" }),
      /* @__PURE__ */ jsx("button", { onClick: onClose, children: /* @__PURE__ */ jsx(X, { className: "w-6 h-6" }) })
    ] }),
    /* @__PURE__ */ jsx("div", { className: "flex-1 overflow-y-auto p-4 space-y-2", children: inviteableFriends.length === 0 ? /* @__PURE__ */ jsx("div", { className: "text-center py-10 text-gray-400 text-sm", children: "\u62DB\u5F85\u3067\u304D\u308B\u53CB\u3060\u3061\u304C\u3044\u307E\u305B\u3093" }) : inviteableFriends.map((f) => /* @__PURE__ */ jsxs("div", { onClick: () => toggle(f.uid), className: "flex items-center gap-3 p-3 hover:bg-gray-50 rounded-2xl cursor-pointer border border-transparent transition-all", children: [
      /* @__PURE__ */ jsx("img", { src: f.avatar, className: "w-10 h-10 rounded-xl object-cover border" }),
      /* @__PURE__ */ jsx("span", { className: "font-bold text-sm flex-1", children: f.name }),
      /* @__PURE__ */ jsx("div", { className: `w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${selected.includes(f.uid) ? "bg-green-500 border-green-500" : "border-gray-200"}`, children: selected.includes(f.uid) && /* @__PURE__ */ jsx(Check, { className: "w-4 h-4 text-white" }) })
    ] }, f.uid)) }),
    /* @__PURE__ */ jsx("div", { className: "p-4 border-t", children: /* @__PURE__ */ jsxs("button", { onClick: handleInvite, disabled: selected.length === 0, className: `w-full py-3 rounded-2xl font-bold shadow-lg text-white transition-all ${selected.length > 0 ? "bg-green-500" : "bg-gray-300"}`, children: [
      "\u62DB\u5F85\u3059\u308B (",
      selected.length,
      ")"
    ] }) })
  ] }) });
};
const GroupEditModal = ({ onClose, chatId, currentName, currentIcon, currentMembers, allUsers, showNotification, user, profile, onShowProfile }) => {
  const [name, setName] = useState(currentName);
  const [icon, setIcon] = useState(currentIcon);
  const [kickTarget, setKickTarget] = useState(null);
  const handleUpdate = async () => {
    if (!name.trim()) return showNotification("\u30B0\u30EB\u30FC\u30D7\u540D\u3092\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044");
    try {
      await updateDoc(doc(db, "artifacts", appId, "public", "data", "chats", chatId), { name, icon, updatedAt: serverTimestamp() });
      if (name !== currentName || icon !== currentIcon) {
        await addDoc(collection(db, "artifacts", appId, "public", "data", "chats", chatId, "messages"), {
          senderId: user.uid,
          content: `${profile.name}\u304C\u30B0\u30EB\u30FC\u30D7\u60C5\u5831\u3092\u5909\u66F4\u3057\u307E\u3057\u305F\u3002`,
          type: "text",
          createdAt: serverTimestamp(),
          readBy: [user.uid]
        });
      }
      showNotification("\u30B0\u30EB\u30FC\u30D7\u60C5\u5831\u3092\u66F4\u65B0\u3057\u307E\u3057\u305F");
      onClose();
    } catch (e) {
      showNotification("\u66F4\u65B0\u306B\u5931\u6557\u3057\u307E\u3057\u305F");
    }
  };
  const executeKick = async () => {
    if (!kickTarget) return;
    const { uid, name: memberName } = kickTarget;
    try {
      await updateDoc(doc(db, "artifacts", appId, "public", "data", "chats", chatId), { participants: arrayRemove(uid) });
      await addDoc(collection(db, "artifacts", appId, "public", "data", "chats", chatId, "messages"), {
        senderId: user.uid,
        content: `${profile.name}\u304C${memberName}\u3092\u9000\u4F1A\u3055\u305B\u307E\u3057\u305F\u3002`,
        type: "text",
        createdAt: serverTimestamp(),
        readBy: [user.uid]
      });
      showNotification(`${memberName}\u3092\u524A\u9664\u3057\u307E\u3057\u305F`);
    } catch (e) {
      showNotification("\u524A\u9664\u306B\u5931\u6557\u3057\u307E\u3057\u305F");
    } finally {
      setKickTarget(null);
    }
  };
  return /* @__PURE__ */ jsxs("div", { className: "fixed inset-0 z-[300] bg-black/60 flex items-center justify-center p-6 backdrop-blur-sm", children: [
    /* @__PURE__ */ jsxs("div", { className: "bg-white w-full max-w-sm rounded-3xl p-6 shadow-2xl flex flex-col max-h-[85vh]", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex justify-between items-center mb-6 border-b pb-4 shrink-0", children: [
        /* @__PURE__ */ jsx("h3", { className: "font-bold text-lg", children: "\u30B0\u30EB\u30FC\u30D7\u8A2D\u5B9A" }),
        /* @__PURE__ */ jsx("button", { onClick: onClose, children: /* @__PURE__ */ jsx(X, { className: "w-6 h-6 text-gray-500" }) })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex-1 overflow-y-auto scrollbar-hide", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex flex-col items-center gap-6 mb-8", children: [
          /* @__PURE__ */ jsxs("div", { className: "relative group", children: [
            /* @__PURE__ */ jsx("img", { src: icon, className: "w-24 h-24 rounded-3xl object-cover bg-gray-100 border shadow-sm" }),
            /* @__PURE__ */ jsxs("label", { className: "absolute bottom-0 right-0 bg-green-500 p-2 rounded-full text-white cursor-pointer shadow-lg border-2 border-white hover:bg-green-600 transition-colors", children: [
              /* @__PURE__ */ jsx(CameraIcon, { className: "w-4 h-4" }),
              /* @__PURE__ */ jsx("input", { type: "file", className: "hidden", accept: "image/*", onChange: (e) => handleCompressedUpload(e, (d) => setIcon(d)) })
            ] })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "w-full", children: [
            /* @__PURE__ */ jsx("label", { className: "text-xs font-bold text-gray-400 mb-1 block", children: "\u30B0\u30EB\u30FC\u30D7\u540D" }),
            /* @__PURE__ */ jsx("input", { className: "w-full text-center text-lg font-bold border-b py-2 focus:outline-none focus:border-green-500 bg-transparent", placeholder: "\u30B0\u30EB\u30FC\u30D7\u540D\u3092\u5165\u529B", value: name, onChange: (e) => setName(e.target.value) })
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "mb-6", children: [
          /* @__PURE__ */ jsxs("h4", { className: "text-xs font-bold text-gray-400 mb-2 uppercase flex justify-between", children: [
            /* @__PURE__ */ jsxs("span", { children: [
              "\u30E1\u30F3\u30D0\u30FC (",
              currentMembers.length,
              ")"
            ] }),
            /* @__PURE__ */ jsx("span", { className: "text-[10px] text-gray-400 font-normal", children: "\u7BA1\u7406\u8005\u6A29\u9650: \u524A\u9664\u53EF\u80FD" })
          ] }),
          /* @__PURE__ */ jsx("div", { className: "space-y-2", children: currentMembers.map((uid) => {
            const m = allUsers.find((u) => u.uid === uid);
            if (!m) return null;
            const isMe = uid === user.uid;
            return /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-3 p-2 rounded-xl hover:bg-gray-50 border border-transparent hover:border-gray-100", children: [
              /* @__PURE__ */ jsx("img", { src: m.avatar, className: "w-10 h-10 rounded-full object-cover border cursor-pointer", onClick: () => onShowProfile && onShowProfile(m) }),
              /* @__PURE__ */ jsx("div", { className: "flex-1 min-w-0", children: /* @__PURE__ */ jsxs("div", { className: "font-bold text-sm truncate", children: [
                m.name,
                " ",
                isMe && /* @__PURE__ */ jsx("span", { className: "text-gray-400 text-xs", children: "(\u81EA\u5206)" })
              ] }) }),
              !isMe && /* @__PURE__ */ jsxs("button", { onClick: () => setKickTarget({ uid, name: m.name }), className: "p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-full transition-colors flex items-center gap-1 group", title: "\u5F37\u5236\u9000\u4F1A", children: [
                /* @__PURE__ */ jsx("span", { className: "text-[10px] font-bold opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap", children: "\u5F37\u5236\u9000\u4F1A" }),
                /* @__PURE__ */ jsx(UserMinus, { className: "w-5 h-5" })
              ] })
            ] }, uid);
          }) })
        ] })
      ] }),
      /* @__PURE__ */ jsx("button", { onClick: handleUpdate, className: "w-full bg-green-500 hover:bg-green-600 text-white font-bold py-3 rounded-2xl shadow-lg transition-all shrink-0 mt-4", children: "\u4FDD\u5B58\u3059\u308B" })
    ] }),
    kickTarget && /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-[400] bg-black/60 flex items-center justify-center p-6 backdrop-blur-sm", children: /* @__PURE__ */ jsxs("div", { className: "bg-white w-full max-w-sm rounded-3xl p-6 shadow-2xl", children: [
      /* @__PURE__ */ jsx("h3", { className: "font-bold text-lg mb-2 text-center text-gray-800", children: "\u5F37\u5236\u9000\u4F1A\u306E\u78BA\u8A8D" }),
      /* @__PURE__ */ jsxs("p", { className: "text-center text-gray-600 mb-6 text-sm", children: [
        kickTarget.name,
        " \u3092\u30B0\u30EB\u30FC\u30D7\u304B\u3089\u9000\u4F1A\u3055\u305B\u307E\u3059\u304B\uFF1F",
        /* @__PURE__ */ jsx("br", {}),
        /* @__PURE__ */ jsx("span", { className: "text-xs text-red-500", children: "\u3053\u306E\u64CD\u4F5C\u306F\u5143\u306B\u623B\u305B\u307E\u305B\u3093\u3002" })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex gap-3", children: [
        /* @__PURE__ */ jsx("button", { onClick: () => setKickTarget(null), className: "flex-1 py-3 bg-gray-100 hover:bg-gray-200 font-bold rounded-2xl text-gray-600 transition-colors", children: "\u30AD\u30E3\u30F3\u30BB\u30EB" }),
        /* @__PURE__ */ jsx("button", { onClick: executeKick, className: "flex-1 py-3 bg-red-500 hover:bg-red-600 font-bold rounded-2xl text-white transition-colors shadow-lg shadow-red-200", children: "\u9000\u4F1A\u3055\u305B\u308B" })
      ] })
    ] }) })
  ] });
};
const LeaveGroupConfirmModal = ({ onClose, onLeave }) => /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-[300] bg-black/60 flex items-center justify-center p-6 backdrop-blur-sm", children: /* @__PURE__ */ jsxs("div", { className: "bg-white w-full max-w-sm rounded-3xl p-6 shadow-2xl border border-red-100", children: [
  /* @__PURE__ */ jsxs("div", { className: "text-center mb-6", children: [
    /* @__PURE__ */ jsx("div", { className: "mx-auto w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mb-3", children: /* @__PURE__ */ jsx(LogOut, { className: "w-6 h-6 text-red-600" }) }),
    /* @__PURE__ */ jsx("h3", { className: "font-black text-lg text-red-700", children: "\u30B0\u30EB\u30FC\u30D7\u3092\u9000\u4F1A\u3057\u307E\u3059\u304B\uFF1F" }),
    /* @__PURE__ */ jsxs("p", { className: "text-sm text-gray-600 mt-2", children: [
      "\u3053\u306E\u64CD\u4F5C\u306F\u53D6\u308A\u6D88\u305B\u307E\u305B\u3093\u3002",
      /* @__PURE__ */ jsx("br", {}),
      "\u672C\u5F53\u306B\u9000\u4F1A\u3057\u3066\u3082\u3088\u308D\u3057\u3044\u3067\u3059\u304B\uFF1F"
    ] })
  ] }),
  /* @__PURE__ */ jsxs("div", { className: "flex gap-3", children: [
    /* @__PURE__ */ jsx("button", { onClick: onClose, className: "flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-2xl transition-colors", children: "\u30AD\u30E3\u30F3\u30BB\u30EB" }),
    /* @__PURE__ */ jsx("button", { onClick: onLeave, className: "flex-1 py-3 bg-red-500 hover:bg-red-600 text-white font-bold rounded-2xl transition-colors shadow-lg shadow-red-200", children: "\u9000\u4F1A\u3059\u308B" })
  ] })
] }) });
const IncomingCallOverlay = ({ callData, onAccept, onDecline, allUsers }) => {
  useRing("incoming", callData?.callerId);
  const caller = allUsers.find((u) => u.uid === callData.callerId);
  const isVideo = callData?.callType !== "audio";
  return /* @__PURE__ */ jsxs("div", { className: "fixed inset-0 z-[500] bg-gray-900 flex flex-col items-center justify-between py-16 px-6 animate-in fade-in duration-300", children: [
    /* @__PURE__ */ jsxs("div", { className: "absolute inset-0 z-0 overflow-hidden", children: [
      /* @__PURE__ */ jsx(
        "img",
        {
          src: caller?.avatar || "https://api.dicebear.com/7.x/avataaars/svg?seed=caller",
          className: "w-full h-full object-cover blur-3xl opacity-50 scale-125",
          alt: "background"
        }
      ),
      /* @__PURE__ */ jsx("div", { className: "absolute inset-0 bg-black/40" })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "relative z-10 flex flex-col items-center gap-6 mt-12", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex flex-col items-center gap-2", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 text-white/80 mb-2", children: [
          /* @__PURE__ */ jsx(PhoneCall, { className: "w-5 h-5 animate-pulse" }),
          /* @__PURE__ */ jsx("span", { className: "text-sm font-bold tracking-widest", children: "\u7740\u4FE1\u4E2D..." })
        ] }),
        /* @__PURE__ */ jsx("h2", { className: "text-4xl font-bold text-white drop-shadow-xl text-center leading-tight", children: caller?.name || "Unknown" }),
        /* @__PURE__ */ jsx("div", { className: "text-white/70 text-sm font-bold mt-1", children: isVideo ? "\u30D3\u30C7\u30AA\u901A\u8A71" : "\u97F3\u58F0\u901A\u8A71" })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "relative mt-8", children: [
        /* @__PURE__ */ jsx("div", { className: "absolute inset-0 rounded-full bg-white/20 animate-[ping_2s_ease-in-out_infinite]" }),
        /* @__PURE__ */ jsx("div", { className: "absolute inset-0 rounded-full bg-white/10 animate-[ping_3s_ease-in-out_infinite_delay-500ms]" }),
        /* @__PURE__ */ jsx(
          "img",
          {
            src: caller?.avatar || "https://api.dicebear.com/7.x/avataaars/svg?seed=caller",
            className: "w-40 h-40 rounded-full border-[6px] border-white/20 shadow-2xl object-cover relative z-10 bg-gray-800"
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "relative z-10 w-full flex justify-between items-end px-4 mb-8 max-w-sm", children: [
      /* @__PURE__ */ jsxs("button", { onClick: onDecline, className: "flex flex-col items-center gap-4 group", children: [
        /* @__PURE__ */ jsx("div", { className: "w-20 h-20 bg-red-500 rounded-full flex items-center justify-center shadow-lg group-active:scale-95 transition-all hover:bg-red-600 border border-red-400", children: /* @__PURE__ */ jsx(PhoneOff, { className: "w-10 h-10 text-white fill-current" }) }),
        /* @__PURE__ */ jsx("span", { className: "text-white text-sm font-bold shadow-black drop-shadow-md", children: "\u62D2\u5426" })
      ] }),
      /* @__PURE__ */ jsxs("button", { onClick: onAccept, className: "flex flex-col items-center gap-4 group", children: [
        /* @__PURE__ */ jsxs("div", { className: "relative", children: [
          /* @__PURE__ */ jsx("div", { className: "absolute inset-0 bg-green-500 rounded-full animate-ping opacity-50" }),
          /* @__PURE__ */ jsx("div", { className: "w-20 h-20 bg-green-500 rounded-full flex items-center justify-center shadow-lg group-active:scale-95 transition-all hover:bg-green-600 border border-green-400 relative z-10", children: isVideo ? /* @__PURE__ */ jsx(Video, { className: "w-10 h-10 text-white fill-current" }) : /* @__PURE__ */ jsx(Phone, { className: "w-10 h-10 text-white fill-current" }) })
        ] }),
        /* @__PURE__ */ jsx("span", { className: "text-white text-sm font-bold shadow-black drop-shadow-md", children: "\u5FDC\u7B54" })
      ] })
    ] })
  ] });
};
const OutgoingCallOverlay = (props) => {
  useRing("outgoing");
  return /* @__PURE__ */ jsx(OutgoingCallOverlayBody, props);
};
const OutgoingCallOverlayBody = ({ callData, onCancel, allUsers }) => /* @__PURE__ */ jsxs("div", { className: "fixed inset-0 z-[500] bg-gray-900 flex flex-col items-center justify-between py-24 px-6 animate-in fade-in duration-300", children: [
  /* @__PURE__ */ jsxs("div", { className: "flex flex-col items-center gap-6 mt-10", children: [
    /* @__PURE__ */ jsxs("div", { className: "relative", children: [
      /* @__PURE__ */ jsx("div", { className: "absolute inset-0 rounded-full bg-white/10 animate-pulse" }),
      /* @__PURE__ */ jsx("div", { className: "w-32 h-32 rounded-full bg-gray-700 flex items-center justify-center border-4 border-white/50 shadow-2xl relative z-10", children: /* @__PURE__ */ jsx(Video, { className: "w-14 h-14 text-white opacity-80" }) })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "text-center text-white", children: [
      /* @__PURE__ */ jsx("h2", { className: "text-2xl font-bold mb-2", children: "\u767A\u4FE1\u4E2D..." }),
      /* @__PURE__ */ jsx("p", { className: "text-sm opacity-60", children: "\u76F8\u624B\u306E\u5FDC\u7B54\u3092\u5F85\u3063\u3066\u3044\u307E\u3059" })
    ] })
  ] }),
  /* @__PURE__ */ jsx("div", { className: "w-full flex justify-center items-center mb-10", children: /* @__PURE__ */ jsxs("button", { onClick: onCancel, className: "flex flex-col items-center gap-3 group", children: [
    /* @__PURE__ */ jsx("div", { className: "w-20 h-20 bg-red-500 rounded-full flex items-center justify-center shadow-lg group-active:scale-95 transition-all hover:bg-red-600", children: /* @__PURE__ */ jsx(X, { className: "w-10 h-10 text-white" }) }),
    /* @__PURE__ */ jsx("span", { className: "text-white text-xs font-bold", children: "\u30AD\u30E3\u30F3\u30BB\u30EB" })
  ] }) })
] });
const CallAcceptedOverlay = ({ callData, onJoin }) => /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-[500] bg-gray-900/90 flex flex-col items-center justify-center px-6 animate-in fade-in duration-300 backdrop-blur-sm", children: /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-3xl p-8 max-w-sm w-full text-center shadow-2xl border border-white/20", children: [
  /* @__PURE__ */ jsx("div", { className: "w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6 animate-bounce", children: /* @__PURE__ */ jsx(Video, { className: "w-10 h-10 text-green-600" }) }),
  /* @__PURE__ */ jsx("h2", { className: "text-2xl font-bold text-gray-800 mb-2", children: "\u76F8\u624B\u304C\u5FDC\u7B54\u3057\u307E\u3057\u305F" }),
  /* @__PURE__ */ jsx("p", { className: "text-gray-500 mb-8 text-sm", children: "\u4E0B\u306E\u30DC\u30BF\u30F3\u3092\u62BC\u3057\u3066\u901A\u8A71\u3092\u958B\u59CB\u3057\u3066\u304F\u3060\u3055\u3044" }),
  /* @__PURE__ */ jsxs("button", { onClick: onJoin, className: "w-full py-4 bg-green-500 hover:bg-green-600 text-white font-bold rounded-2xl transition-all shadow-lg shadow-green-200 transform hover:scale-[1.02] flex items-center justify-center gap-2", children: [
    /* @__PURE__ */ jsx(Video, { className: "w-5 h-5" }),
    "\u901A\u8A71\u306B\u53C2\u52A0\u3059\u308B"
  ] })
] }) });
const FriendProfileModal = ({ friend, onClose, onStartChat, onAddFriend, onTransfer, myUid, myProfile, allUsers, showNotification }) => {
  const myFriends = myProfile?.friends || [];
  const myFriendsSet = useMemo(() => new Set(myFriends), [myFriends]);
  const friendFriends = friend?.friends || [];
  const isFriend = myFriendsSet.has(friend?.uid);
  const isHidden = (myProfile?.hiddenFriends || []).includes(friend?.uid);
  const mutualCount = useMemo(() => {
    let n = 0;
    for (const uid of friendFriends) {
      if (!uid || uid === myUid) continue;
      if (myFriendsSet.has(uid)) n++;
    }
    return n;
  }, [friendFriends, myFriendsSet, myUid]);
  const fofCandidateCount = useMemo(() => {
    let n = 0;
    for (const uid of friendFriends) {
      if (!uid || uid === myUid) continue;
      if (!myFriendsSet.has(uid)) n++;
    }
    return n;
  }, [friendFriends, myFriendsSet, myUid]);
  const toggleHideFriend = async () => {
    if (!myUid || !friend?.uid) return;
    if (!isFriend) return;
    try {
      const userRef = doc(db, "artifacts", appId, "public", "data", "users", myUid);
      if (isHidden) {
        await updateDoc(userRef, { hiddenFriends: arrayRemove(friend.uid) });
        showNotification?.("\u975E\u8868\u793A\u3092\u89E3\u9664\u3057\u307E\u3057\u305F");
      } else {
        const ok = window.confirm("\u3053\u306E\u53CB\u3060\u3061\u3092\u975E\u8868\u793A\u306B\u3057\u307E\u3059\u304B\uFF1F\n\uFF08\u53CB\u3060\u3061\u95A2\u4FC2\u306F\u89E3\u9664\u3055\u308C\u307E\u305B\u3093\uFF09");
        if (!ok) return;
        await updateDoc(userRef, { hiddenFriends: arrayUnion(friend.uid) });
        showNotification?.("\u975E\u8868\u793A\u306B\u3057\u307E\u3057\u305F");
      }
      onClose?.();
    } catch (e) {
      console.error(e);
      showNotification?.("\u30A8\u30E9\u30FC\u304C\u767A\u751F\u3057\u307E\u3057\u305F");
    }
  };

  const handleAddFriend = async () => {
    if (!friend?.uid || friend.uid === myUid) return;
    try {
      await onAddFriend?.(friend.uid);
    } catch (e) {
      console.error(e);
    }
  };
  return /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-[300] bg-black/80 flex items-center justify-center p-6 backdrop-blur-sm animate-in fade-in zoom-in", children: /* @__PURE__ */ jsxs("div", { className: "bg-white w-full max-w-sm rounded-[40px] overflow-hidden shadow-2xl relative flex flex-col items-center pb-8", children: [
    /* @__PURE__ */ jsx("button", { onClick: onClose, className: "absolute top-4 right-4 z-10 bg-black/20 text-white p-2 rounded-full backdrop-blur-md hover:bg-black/30", children: /* @__PURE__ */ jsx(X, { className: "w-6 h-6" }) }),
    /* @__PURE__ */ jsx("div", { className: "w-full h-48 bg-gray-200", children: /* @__PURE__ */ jsx("img", { src: friend.cover || "https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800&q=80", className: "w-full h-full object-cover" }) }),
    /* @__PURE__ */ jsx("div", { className: "-mt-16 mb-4 relative", children: /* @__PURE__ */ jsx("img", { src: friend.avatar, className: "w-32 h-32 rounded-[40px] border-[6px] border-white object-cover shadow-lg" }) }),
    /* @__PURE__ */ jsx("h2", { className: "text-2xl font-bold mb-1", children: friend.name }),
    /* @__PURE__ */ jsxs("p", { className: "text-xs text-gray-400 font-mono mb-4", children: [
      "ID: ",
      friend.id
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "w-full px-8 mb-4 grid grid-cols-3 gap-2", children: [
      /* @__PURE__ */ jsxs("div", { className: "bg-gray-50 rounded-2xl p-3 text-center border", children: [
        /* @__PURE__ */ jsx("div", { className: "text-[10px] font-bold text-gray-400", children: "\u53CB\u3060\u3061" }),
        /* @__PURE__ */ jsx("div", { className: "text-lg font-black text-gray-800", children: friendFriends.length })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "bg-gray-50 rounded-2xl p-3 text-center border", children: [
        /* @__PURE__ */ jsx("div", { className: "text-[10px] font-bold text-gray-400", children: "\u5171\u901A" }),
        /* @__PURE__ */ jsx("div", { className: "text-lg font-black text-gray-800", children: mutualCount })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "bg-gray-50 rounded-2xl p-3 text-center border", children: [
        /* @__PURE__ */ jsx("div", { className: "text-[10px] font-bold text-gray-400", children: "\u53CB\u3060\u3061\u306E\u53CB\u3060\u3061" }),
        /* @__PURE__ */ jsx("div", { className: "text-lg font-black text-gray-800", children: fofCandidateCount })
      ] })
    ] }),
    /* @__PURE__ */ jsx("div", { className: "w-full px-8 mb-6", children: /* @__PURE__ */ jsx("p", { className: "text-center text-sm text-gray-600 bg-gray-50 py-3 px-4 rounded-2xl border", children: friend.status || "\u30B9\u30C6\u30FC\u30BF\u30B9\u306A\u3057" }) }),
    /* @__PURE__ */ jsxs("div", { className: "w-full px-8", children: [
      friend?.uid !== myUid && !isFriend && /* @__PURE__ */ jsxs("button", { onClick: handleAddFriend, className: "w-full py-3 mb-3 bg-blue-50 text-blue-700 rounded-2xl font-black border border-blue-200 shadow-sm flex items-center justify-center gap-2", children: [
        /* @__PURE__ */ jsx(UserPlus, { className: "w-5 h-5" }),
        " 友だち追加"
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-3", children: [
        /* @__PURE__ */ jsxs("button", { onClick: () => { onStartChat?.(friend.uid); onClose?.(); }, className: "col-span-1 py-4 bg-green-500 text-white rounded-3xl font-black shadow-lg shadow-green-200 flex items-center justify-center gap-2 text-base", children: [
          /* @__PURE__ */ jsx(MessageCircle, { className: "w-6 h-6" }),
          " トーク"
        ] }),
        /* @__PURE__ */ jsxs("button", { onClick: onTransfer, className: "col-span-1 py-4 bg-yellow-500 text-white rounded-3xl font-black shadow-lg shadow-yellow-200 flex items-center justify-center gap-2 text-base", children: [
          /* @__PURE__ */ jsx(Coins, { className: "w-6 h-6" }),
          " 送金"
        ] })
      ] })
    ] }),
    isFriend && /* @__PURE__ */ jsx("div", { className: "w-full px-8 mt-3", children: /* @__PURE__ */ jsxs(
      "button",
      {
        onClick: toggleHideFriend,
        className: `w-full py-3 rounded-2xl font-bold border transition-colors flex items-center justify-center gap-2 ${isHidden ? "bg-white text-gray-700 hover:bg-gray-50" : "bg-gray-900 text-white hover:bg-black"}`,
        children: [
          isHidden ? /* @__PURE__ */ jsx(Eye, { className: "w-5 h-5" }) : /* @__PURE__ */ jsx(EyeOff, { className: "w-5 h-5" }),
          isHidden ? "\u975E\u8868\u793A\u3092\u89E3\u9664" : "\u975E\u8868\u793A\u306B\u3059\u308B"
        ]
      }
    ) }),
    friend?.uid !== myUid && /* @__PURE__ */ jsx(BlockButton, { db, appId, myUid, friend, myProfile, showNotification, onClose })
  ] }) });
};
const MessageItem = React.memo(({ m, lastVideo, user, sender, starred, onStar, notify, isGroup, db: db2, appId: appId2, chatId, addFriendById, onEdit, onDelete, onPreview, onReply, onReaction, allUsers, onStickerClick, onShowProfile, onJoinCall }) => {
  const isMe = m.senderId === user.uid;
  const media = useChatMedia(m, db2, appId2, chatId, lastVideo);
  const { src: mediaSrc, loading } = media;
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef(null);
  useEffect(() => {
    if (!showMenu) return;
    const menu = menuRef.current;
    menu?.scrollIntoView({ block: "nearest" });
    const dismiss = e => { if (!menu?.parentElement?.contains(e.target)) setShowMenu(false); };
    const escape = e => { if (e.key === "Escape") setShowMenu(false); };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [showMenu]);
  const [avatarError, setAvatarError] = useState(false);
  const [showTranslate, setShowTranslate] = useState(false);
  const handleDownload = () => {
    if (!mediaSrc) {
      if (media.error) media.retry();
      notify?.(media.error ? "ファイルを再読み込みしています" : "ファイルを読み込んでいます");
      return;
    }
    const a = document.createElement("a");
    a.href = mediaSrc;
    a.download = m.fileName || "download_file";
    a.click();
  };
  const handleStickerClick = (e) => {
    e.stopPropagation();
    if (m.audio) {
      new Audio(m.audio).play().catch((e2) => console.error("Audio playback error:", e2));
    }
    if (onStickerClick && m.packId) {
      onStickerClick(m.packId);
    }
  };
  const readCount = (m.readBy?.length || 1) - 1;
  const finalSrc = mediaSrc || (m.type === "image" ? m.preview : null);
  const isShowingPreview = loading || !mediaSrc;
  const handleBubbleClick = (e) => {
    e.stopPropagation();
    setShowMenu(!showMenu);
  };
  const renderContent = (text) => {
    if (!text) return "";
    const regex = /(https?:\/\/[^\s]+)|(@[^\s]+)/g;
    const parts = text.split(regex);
    return parts.map((part, i) => {
      if (!part) return null;
      if (part.match(/^https?:\/\//)) return /* @__PURE__ */ jsx("a", { href: part, target: "_blank", rel: "noopener noreferrer", className: "text-blue-600 underline break-all", onClick: (e) => e.stopPropagation(), children: part }, i);
      if (part.startsWith("@")) {
        const name = part.substring(1);
        const mentionedUser = allUsers.find((u) => u.name === name);
        if (mentionedUser) return /* @__PURE__ */ jsx("span", { className: "text-blue-500 font-bold cursor-pointer hover:underline bg-blue-50 px-1 rounded", onClick: (e) => {
          e.stopPropagation();
          onShowProfile && onShowProfile(mentionedUser);
        }, children: part }, i);
      }
      return part;
    });
  };
  const getUserNames = (uids) => {
    if (!uids || !allUsers) return "";
    return uids.map((uid) => {
      const u = allUsers.find((user2) => user2.uid === uid);
      return u ? u.name : "\u4E0D\u660E\u306A\u30E6\u30FC\u30B6\u30FC";
    }).join(", ");
  };
  return /* @__PURE__ */ jsxs("div", { className: `flex ${isMe ? "justify-end" : "justify-start"} gap-2 relative group mb-3`, children: [
    !isMe && /* @__PURE__ */ jsxs("div", { className: "relative mt-1 cursor-pointer", onClick: (e) => {
      e.stopPropagation();
      onShowProfile && onShowProfile(sender);
    }, children: [
      !avatarError && sender?.avatar ? /* @__PURE__ */ jsx("img", { src: sender?.avatar, className: "w-9 h-9 rounded-2xl object-cover border border-gray-200", loading: "lazy", onError: () => setAvatarError(true) }, sender?.avatar) : /* @__PURE__ */ jsx("div", { className: "w-9 h-9 rounded-2xl bg-[#7a54c5] text-white text-lg leading-none font-medium flex items-center justify-center", children: (sender?.name || sender?.id || "h").trim().charAt(0).toLowerCase() || "h" }),
      isTodayBirthday(sender?.birthday) && /* @__PURE__ */ jsx("span", { className: "absolute -top-1 -right-1 text-[8px]", children: "\u{1F382}" })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: `flex flex-col ${isMe ? "items-end" : "items-start"} max-w-[75%]`, children: [
      !isMe && (isGroup || sender?.isBot) && /* @__PURE__ */ jsx("div", { className: "text-[9px] text-gray-600 font-bold mb-1 ml-1 cursor-pointer hover:underline", onClick: () => onShowProfile && onShowProfile(sender), children: sender?.name }),
      /* @__PURE__ */ jsx("div", { className: "relative", children: /* @__PURE__ */ jsxs("div", { onClick: handleBubbleClick, className: `p-1.5 px-2.5 rounded-[18px] text-[11px] shadow-sm relative cursor-pointer ${m.type === "sticker" ? "bg-transparent shadow-none p-0" : isMe ? "bg-[#76ff03] text-black" : "bg-white text-black"} ${["image", "video", "call_invite"].includes(m.type) ? "p-0 bg-transparent shadow-none" : ""}`, children: [
        starred && jsx(Star, { size: 13, fill: "#fbbf24", color: "#854d0e", "aria-label": "お気に入り登録済み", className: "absolute -top-1 -right-1 z-10" }),
        m.replyTo && m.type !== "sticker" && /* @__PURE__ */ jsxs("div", { className: `mb-2 p-2 rounded-lg border-l-4 text-xs opacity-70 ${isMe ? "bg-black/5 border-white/50" : "bg-gray-100 border-gray-300"}`, children: [
          /* @__PURE__ */ jsx("div", { className: "font-bold text-[10px] mb-0.5", children: m.replyTo.senderName }),
          /* @__PURE__ */ jsxs("div", { className: "truncate flex items-center gap-1", children: [
            m.replyTo.type === "image" && /* @__PURE__ */ jsx(ImageIcon, { className: "w-3 h-3" }),
            m.replyTo.type === "video" && /* @__PURE__ */ jsx(Video, { className: "w-3 h-3" }),
            ["image", "video"].includes(m.replyTo.type) ? m.replyTo.type === "image" ? "[\u753B\u50CF]" : "[\u52D5\u753B]" : m.replyTo.content || "[\u30E1\u30C3\u30BB\u30FC\u30B8]"
          ] })
        ] }),
        m.type === "text" && /* @__PURE__ */ jsxs("div", { className: "whitespace-pre-wrap", children: [
          renderContent(m.content),
          /* @__PURE__ */ jsx(LinkPreview, { text: m.content }),
          showTranslate && /* @__PURE__ */ jsx(TranslateBox, { text: m.content, onClose: () => setShowTranslate(false) }),
          m.isEdited && /* @__PURE__ */ jsx("div", { className: "text-[9px] text-black/40 text-right mt-1 font-bold", children: "(\u7DE8\u96C6\u6E08)" })
        ] }),
        m.type === "call_invite" && /* @__PURE__ */ jsxs("div", { className: "bg-white border rounded-2xl p-4 w-64 shadow-sm flex flex-col items-center gap-2", children: [
          /* @__PURE__ */ jsx("div", { className: "w-12 h-12 bg-green-100 rounded-full flex items-center justify-center animate-pulse", children: m.callType === "video" ? /* @__PURE__ */ jsx(Video, { className: "w-6 h-6 text-green-600" }) : /* @__PURE__ */ jsx(Phone, { className: "w-6 h-6 text-green-600" }) }),
          /* @__PURE__ */ jsxs("div", { className: "font-bold text-center", children: [
            m.callType === "video" ? "\u30D3\u30C7\u30AA\u901A\u8A71" : "\u97F3\u58F0\u901A\u8A71",
            "\u3092\u958B\u59CB\u3057\u307E\u3057\u305F"
          ] }),
          /* @__PURE__ */ jsx("button", { onClick: (e) => {
            e.stopPropagation();
            onJoinCall(m.callType === "video", m.senderId, m.callSessionId || m.sessionId);
          }, className: "w-full bg-green-500 text-white font-bold py-2 rounded-xl shadow mt-2 hover:bg-green-600 transition-colors", children: "\u53C2\u52A0\u3059\u308B" })
        ] }),
        m.type === "sticker" && /* @__PURE__ */ jsxs("div", { className: "relative group/sticker", onClick: handleStickerClick, children: [
          /* @__PURE__ */ jsx("img", { src: m.content || "", className: "w-32 h-32 object-contain drop-shadow-sm hover:scale-105 transition-transform" }),
          m.audio && /* @__PURE__ */ jsx("div", { className: "absolute bottom-0 right-0 bg-black/20 text-white rounded-full p-1", children: /* @__PURE__ */ jsx(Volume2, { className: "w-3 h-3" }) })
        ] }),
        m.type === "video" && jsx(ChatVideo, { message: m, media, isMe, dim: showMenu }),
        m.type === "image" && jsxs("div", { className: "relative", children: [
          finalSrc ? jsx("img", { "data-watch": true, src: finalSrc, className: `max-w-full rounded-xl border border-white/50 shadow-md ${showMenu ? "brightness-50 transition-all" : ""} ${isShowingPreview ? "opacity-80 blur-[1px]" : ""}`, loading: "lazy" }) : jsx("div", { className: "min-w-[150px] min-h-[100px] bg-gray-100 rounded-xl" }),
          isShowingPreview && jsx("div", { className: "absolute bottom-2 right-2 bg-black/60 text-white text-[9px] px-2 py-0.5 rounded-full", children: media.error ? jsx("button", { onClick: media.retry, children: "再読み込み" }) : isMe && m.isUploading ? "送信中..." : "受信中..." })
        ] }),
        m.type === "audio" && /* @__PURE__ */ jsx("div", { className: "flex items-center gap-2 py-1 px-1", children: loading ? /* @__PURE__ */ jsx(Loader2, { className: "animate-spin w-4 h-4 text-gray-400" }) : /* @__PURE__ */ jsx("audio", { src: mediaSrc || "", controls: true, className: "h-8 max-w-[200px]" }) }),
        m.type === "file" && /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-3 p-2 min-w-[200px]", children: [
          /* @__PURE__ */ jsx("div", { className: "w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center shrink-0 border", children: /* @__PURE__ */ jsx(FileText, { className: "w-6 h-6 text-gray-500" }) }),
          /* @__PURE__ */ jsxs("div", { className: "flex-1 min-w-0", children: [
            /* @__PURE__ */ jsx("div", { className: "text-sm font-bold truncate", children: m.fileName || "\u4E0D\u660E\u306A\u30D5\u30A1\u30A4\u30EB" }),
            /* @__PURE__ */ jsx("div", { className: "text-[10px] text-gray-400", children: m.fileSize ? `${(m.fileSize / 1024).toFixed(1)} KB` : "\u30B5\u30A4\u30BA\u4E0D\u660E" })
          ] }),
          /* @__PURE__ */ jsx("button", { onClick: (e) => {
            e.stopPropagation();
            handleDownload();
          }, className: "w-8 h-8 flex items-center justify-center bg-gray-100 hover:bg-gray-200 rounded-full transition-colors", disabled: loading, children: loading ? /* @__PURE__ */ jsx(Loader2, { className: "w-4 h-4 animate-spin text-gray-500" }) : /* @__PURE__ */ jsx(Download, { className: "w-4 h-4 text-gray-600" }) })
        ] }),
        m.type === "location" && /* @__PURE__ */ jsx(LocationCard, { m }),
        m.type === "poll" && /* @__PURE__ */ jsx(PollCard, { m, user, db: db2, appId: appId2, chatId }),
        m.type === "contact" && /* @__PURE__ */ jsxs("div", { className: "flex flex-col gap-2 min-w-[150px] p-1", children: [
          /* @__PURE__ */ jsx("div", { className: "text-[10px] font-bold text-gray-400 mb-1 border-b border-gray-100 pb-1", children: "\u9023\u7D61\u5148" }),
          /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-3", children: [
            /* @__PURE__ */ jsx("img", { src: m.contactAvatar, className: "w-10 h-10 rounded-full border shadow-sm", loading: "lazy" }),
            /* @__PURE__ */ jsx("span", { className: "font-bold text-sm truncate", children: m.contactName })
          ] }),
          !isMe && /* @__PURE__ */ jsxs("button", { onClick: (e) => {
            e.stopPropagation();
            addFriendById(m.contactId);
          }, className: "bg-black/5 hover:bg-black/10 text-xs font-bold py-2 rounded-xl mt-1 w-full flex items-center justify-center gap-2", children: [
            /* @__PURE__ */ jsx(UserPlus, { className: "w-3 h-3" }),
            " \u53CB\u3060\u3061\u8FFD\u52A0"
          ] })
        ] }),
        /* @__PURE__ */ jsx("div", { className: `text-[6px] mt-1 ${m.type === "image" || m.type === "video" ? "mx-auto w-fit px-3 py-0.5 rounded-full bg-white/30 text-[#8ea0ad] font-bold" : "opacity-50 text-right"} ${m.type === "sticker" ? "text-gray-500 font-bold bg-white/50 px-1 rounded" : ""}`, children: formatDateTime(m.createdAt) }),
        showMenu && /* @__PURE__ */ jsxs("div", { ref: menuRef, className: `chat-action-menu absolute top-full ${isMe ? "right-0" : "left-0"} mt-1 z-[100] flex flex-col bg-white rounded-xl shadow-2xl border overflow-hidden min-w-[180px] animate-in slide-in-from-top-2 duration-200`, children: [
          /* @__PURE__ */ jsx("div", { className: "flex justify-between items-center p-2 bg-gray-50 border-b gap-1 overflow-x-auto scrollbar-hide", children: REACTION_EMOJIS.map((emoji) => /* @__PURE__ */ jsx("button", { onClick: (e) => {
            e.stopPropagation();
            onReaction(m.id, emoji);
            setShowMenu(false);
          }, className: "hover:scale-125 transition-transform text-lg p-1", children: emoji }, emoji)) }),
          /* @__PURE__ */ jsxs("button", { onClick: (e) => {
            e.stopPropagation();
            onReply(m);
            setShowMenu(false);
          }, className: "flex items-center gap-3 px-4 py-3 hover:bg-gray-100 text-xs font-bold text-gray-700 text-left", children: [
            /* @__PURE__ */ jsx(Reply, { className: "w-4 h-4" }),
            "\u30EA\u30D7\u30E9\u30A4"
          ] }),
          jsx(MessageActions, { message: m, starred, toggle: onStar, close: () => setShowMenu(false), notify }),
          finalSrc && (m.type === "image" || m.type === "video") && /* @__PURE__ */ jsxs("button", { onClick: (e) => {
            e.stopPropagation();
            onPreview(finalSrc, m.type);
            setShowMenu(false);
          }, className: "flex items-center gap-3 px-4 py-3 hover:bg-gray-100 text-xs font-bold text-gray-700 text-left border-t border-gray-100", children: [
            /* @__PURE__ */ jsx(Maximize, { className: "w-4 h-4" }),
            "\u62E1\u5927\u8868\u793A"
          ] }),
          (m.type === "file" || (m.type === "video" && mediaSrc)) && /* @__PURE__ */ jsxs("button", { onClick: (e) => {
            e.stopPropagation();
            handleDownload();
            setShowMenu(false);
          }, className: "flex items-center gap-3 px-4 py-3 hover:bg-gray-100 text-xs font-bold text-gray-700 text-left border-t border-gray-100", children: [
            /* @__PURE__ */ jsx(Download, { className: "w-4 h-4" }),
            "\u4FDD\u5B58"
          ] }),
          m.type === "text" && /* @__PURE__ */ jsx("button", { onClick: (e) => {
            e.stopPropagation();
            setShowTranslate(true);
            setShowMenu(false);
          }, className: "flex items-center gap-3 px-4 py-3 hover:bg-gray-100 text-xs font-bold text-gray-700 text-left border-t border-gray-100", children: "\u{1F310} \u7FFB\u8A33" }),
          m.type === "text" && isMe && /* @__PURE__ */ jsxs("button", { onClick: (e) => {
            e.stopPropagation();
            onEdit(m.id, m.content);
            setShowMenu(false);
          }, className: "flex items-center gap-3 px-4 py-3 hover:bg-gray-100 text-xs font-bold text-gray-700 text-left border-t border-gray-100", children: [
            /* @__PURE__ */ jsx(Edit2, { className: "w-4 h-4" }),
            "\u7DE8\u96C6"
          ] }),
          isMe && /* @__PURE__ */ jsxs("button", { onClick: (e) => {
            e.stopPropagation();
            onDelete(m.id);
            setShowMenu(false);
          }, className: "flex items-center gap-3 px-4 py-3 hover:bg-red-50 text-xs font-bold text-red-500 text-left border-t border-gray-100", children: [
            /* @__PURE__ */ jsx(Trash2, { className: "w-4 h-4" }),
            "\u9001\u4FE1\u53D6\u6D88"
          ] })
        ] })
      ] }) }),
      m.reactions && Object.keys(m.reactions).some((k) => m.reactions[k]?.length > 0) && /* @__PURE__ */ jsx("div", { className: `flex flex-wrap gap-1 mt-1 ${isMe ? "justify-end" : "justify-start"}`, children: Object.entries(m.reactions).map(([emoji, uids]) => uids?.length > 0 && /* @__PURE__ */ jsxs("button", { onClick: () => onReaction(m.id, emoji), title: getUserNames(uids), className: `flex items-center gap-1 px-2 py-1 rounded-full text-xs shadow-sm border transition-all hover:scale-105 active:scale-95 ${uids.includes(user.uid) ? "bg-white border-green-500 text-green-600 ring-1 ring-green-100" : "bg-white border-gray-100 text-gray-600"}`, children: [
        /* @__PURE__ */ jsx("span", { className: "text-sm", children: emoji }),
        /* @__PURE__ */ jsx("span", { className: "font-bold text-[10px]", children: uids.length })
      ] }, emoji)) }),
      isMe && readCount > 0 && /* @__PURE__ */ jsxs("div", { className: "text-[10px] font-bold text-green-600 mt-0.5", children: [
        "\u65E2\u8AAD ",
        isGroup ? readCount : ""
      ] })
    ] })
  ] });
});
const PostItem = ({ post, user, allUsers, db: db2, appId: appId2, profile, showNotification }) => {
  const [commentText, setCommentText] = useState("");
  const [mediaSrc, setMediaSrc] = useState(post.media);
  const [isLoadingMedia, setIsLoadingMedia] = useState(false);
  const [mediaError, setMediaError] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [postPreview, setPostPreview] = useState(null);
  const u = allUsers.find((x) => x.uid === post.userId), isLiked = post.likes?.includes(user?.uid);
  const isMe = post.userId === user.uid;
  useEffect(() => {
    if (post.hasChunks && (!mediaSrc || mediaError)) {
      setIsLoadingMedia(true);
      setMediaError(false);
      (async () => {
        let mergedData = "";
        const loadPostChunksReliable = async () => {
          const total = post.chunkCount || null;
          const pathBase = collection(db2, "artifacts", appId2, "public", "data", "posts", post.id, "chunks");
          if (!total) {
            const snap = await getDocs(query(pathBase, orderBy("index", "asc")));
            const parts = [];
            snap.forEach((d) => parts.push(d.data().data || ""));
            return parts.join("");
          }
          const parts = new Array(total).fill(null);
          const missing = new Set(Array.from({ length: total }, (_, i) => i));
          const CONCURRENCY = 8;
          for (let attempt = 0; attempt < 5 && missing.size > 0; attempt++) {
            const idxs = Array.from(missing);
            let cursor = 0;
            const workers = Array.from({ length: Math.min(CONCURRENCY, idxs.length) }, async () => {
              while (cursor < idxs.length) {
                const i = idxs[cursor++];
                try {
                  const d = await getDoc(doc(pathBase, `${i}`));
                  if (d.exists()) {
                    const v = d.data().data || "";
                    if (v) {
                      parts[i] = v;
                      missing.delete(i);
                    }
                  }
                } catch {
                }
              }
            });
            await Promise.all(workers);
            if (missing.size > 0) await new Promise((r) => setTimeout(r, 250 * Math.pow(2, attempt)));
          }
          if (missing.size > 0) throw new Error("Missing post chunks");
          return parts.join("");
        };
        mergedData = await loadPostChunksReliable();
        if (mergedData) {
          try {
            if (mergedData.startsWith("data:")) {
              setMediaSrc(mergedData);
            } else {
              const mimeType = post.mimeType || (post.mediaType === "video" ? "video/webm" : "image/jpeg");
              const res = await fetch(`data:${mimeType};base64,${mergedData}`);
              const blob = await res.blob();
              setMediaSrc(URL.createObjectURL(blob));
            }
          } catch (e) {
            console.error("Post media load error", e);
          }
        }
        setIsLoadingMedia(false);
      })();
    }
  }, [post.id, post.chunkCount, post.hasChunks, post.mediaType, post.mimeType, mediaSrc, mediaError, reloadNonce]);
  useEffect(() => {
    // Convert large dataURL media to blob URL for better reliability (especially videos)
    if (!post.hasChunks && post.media && typeof post.media === "string" && post.media.startsWith("data:")) {
      const isVideo = post.mediaType === "video" || post.mimeType?.startsWith("video");
      const isLarge = post.media.length > 2_000_000;
      if ((isVideo || isLarge) && !mediaSrc?.startsWith("blob:")) {
        (async () => {
          try {
            const res = await fetch(post.media);
            const blob = await res.blob();
            const url = URL.createObjectURL(blob);
            setMediaSrc(url);
          } catch (e) {
            console.warn("Failed to convert dataURL to blob:", e);
          }
        })();
      }
    }
  }, [post.id]);

useEffect(() => {
    return () => {
      if (mediaSrc && mediaSrc.startsWith("blob:") && !isMe) URL.revokeObjectURL(mediaSrc);
    };
  }, [mediaSrc, isMe]);
  const reloadMedia = () => {
    setMediaError(false);
    try { if (mediaSrc && mediaSrc.startsWith("blob:") && !isMe) URL.revokeObjectURL(mediaSrc); } catch {}
    setMediaSrc(null);
    setReloadNonce((n) => n + 1);
  };
  const toggleLike = async () => await updateDoc(doc(db2, "artifacts", appId2, "public", "data", "posts", post.id), { likes: isLiked ? arrayRemove(user.uid) : arrayUnion(user.uid) });
  const submitComment = async () => {
    if (!commentText.trim()) return;
    await updateDoc(doc(db2, "artifacts", appId2, "public", "data", "posts", post.id), { comments: arrayUnion({ userId: user.uid, userName: profile.name, text: commentText, createdAt: (/* @__PURE__ */ new Date()).toISOString() }) });
    setCommentText("");
  };
  const deletePost = async () => {
    if (!isMe) return;
    const ok = window.confirm("この投稿を削除しますか？");
    if (!ok) return;
    try {
      // Delete chunks first (if any)
      if (post.hasChunks) {
        const chunksCol = collection(db2, "artifacts", appId2, "public", "data", "posts", post.id, "chunks");
        const snap = await getDocs(chunksCol);
        const batcher = writeBatch(db2);
        snap.forEach((d) => batcher.delete(d.ref));
        await batcher.commit();
      }
      await deleteDoc(doc(db2, "artifacts", appId2, "public", "data", "posts", post.id));
    } catch (e) {
      console.error("deletePost failed:", e);
      showNotification?.("削除に失敗しました");
    }
  };

  return /* @__PURE__ */ jsxs("div", { className: "bg-white p-4 mb-2 border-b", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between mb-3", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-3", children: [
        /* @__PURE__ */ jsxs("div", { className: "relative", children: [
        /* @__PURE__ */ jsx("img", { src: u?.avatar, className: "w-10 h-10 rounded-xl border", loading: "lazy" }, u?.avatar),
        isTodayBirthday(u?.birthday) && /* @__PURE__ */ jsx("span", { className: "absolute -top-1 -right-1 text-xs", children: "\u{1F382}" })
      ] }),
      /* @__PURE__ */ jsx("div", { className: "font-bold text-sm", children: u?.name })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ jsx("div", { className: "text-[10px] text-gray-400 font-bold", children: formatDateTime(post.createdAt) }),
        isMe && /* @__PURE__ */ jsx("button", { onClick: deletePost, className: "p-2 rounded-full hover:bg-red-50 text-red-500", title: "削除", children: /* @__PURE__ */ jsx(Trash2, { className: "w-4 h-4" }) })
      ] }),
    ] }),
    /* @__PURE__ */ jsx("div", { className: "text-sm mb-3 whitespace-pre-wrap", children: post.content }),
    (mediaSrc || isLoadingMedia) && /* @__PURE__ */ jsxs("div", { className: "mb-3 bg-gray-50 rounded-2xl flex items-center justify-center min-h-[100px] relative overflow-hidden", children: [
      isLoadingMedia ? /* @__PURE__ */ jsx(Loader2, { className: "animate-spin w-5 h-5" }) : post.mediaType === "video" ? /* @__PURE__ */ jsx("video", { "data-watch": true, src: mediaSrc || "", className: "w-full rounded-2xl max-h-96 bg-black cursor-zoom-in", controls: true, playsInline: true, preload: "metadata", onError: () => setMediaError(true), onClick: () => mediaSrc && setPostPreview({ src: mediaSrc, type: "video" }) }) : /* @__PURE__ */ jsx("img", { "data-watch": true, src: mediaSrc || "", className: "w-full rounded-2xl max-h-96 object-cover cursor-zoom-in", loading: "lazy", onError: () => setMediaError(true), onClick: () => mediaSrc && setPostPreview({ src: mediaSrc, type: "image" }) }),
      mediaError && /* @__PURE__ */ jsxs("div", { className: "absolute inset-0 bg-black/40 flex flex-col items-center justify-center gap-3", children: [
        /* @__PURE__ */ jsx("div", { className: "text-white text-xs font-black", children: "読み込みに失敗しました" }),
        /* @__PURE__ */ jsxs("button", { onClick: (e) => { e.stopPropagation(); reloadMedia(); }, className: "px-4 py-2 rounded-full bg-white text-gray-900 text-xs font-black shadow", children: [/* @__PURE__ */ jsx(RefreshCcw, { className: "w-4 h-4 inline mr-1" }), "再読み込み"] })
      ] }),
      !isLoadingMedia && mediaSrc && /* @__PURE__ */ jsxs("button", { onClick: () => setPostPreview({ src: mediaSrc, type: post.mediaType === "video" ? "video" : "image" }), className: "absolute top-2 right-2 bg-black/60 text-white text-[10px] font-bold px-2 py-1 rounded-full", children: [
        /* @__PURE__ */ jsx(Maximize, { className: "w-3 h-3 inline mr-1" }),
        "\u62E1\u5927"
      ] })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-6 py-2 border-y mb-3", children: [
      /* @__PURE__ */ jsxs("button", { onClick: toggleLike, className: "flex items-center gap-1.5", children: [
        /* @__PURE__ */ jsx(Heart, { className: `w-5 h-5 ${isLiked ? "fill-red-500 text-red-500" : "text-gray-400"}` }),
        /* @__PURE__ */ jsx("span", { className: "text-xs", children: post.likes?.length || 0 })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1.5 text-gray-400", children: [
        /* @__PURE__ */ jsx(MessageCircle, { className: "w-5 h-5" }),
        /* @__PURE__ */ jsx("span", { className: "text-xs", children: post.comments?.length || 0 })
      ] })
    ] }),
    /* @__PURE__ */ jsx("div", { className: "space-y-3 mb-4", children: post.comments?.map((c, i) => /* @__PURE__ */ jsxs("div", { className: "bg-gray-50 rounded-2xl px-3 py-2", children: [
      /* @__PURE__ */ jsx("div", { className: "text-[10px] font-bold text-gray-500", children: c.userName }),
      /* @__PURE__ */ jsx("div", { className: "text-xs", children: c.text })
    ] }, i)) }),
    /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 bg-gray-100 rounded-full px-4 py-1", children: [
      /* @__PURE__ */ jsx("input", { className: "flex-1 bg-transparent text-xs py-2 outline-none", placeholder: "\u30B3\u30E1\u30F3\u30C8...", value: commentText, onChange: (e) => setCommentText(e.target.value), onKeyPress: (e) => e.key === "Enter" && submitComment() }),
      /* @__PURE__ */ jsx("button", { onClick: submitComment, className: "text-green-500", children: /* @__PURE__ */ jsx(Send, { className: "w-4 h-4" }) })
    ] }),
    postPreview && /* @__PURE__ */ jsxs("div", { className: "fixed inset-0 z-[1200] bg-black/95 flex items-center justify-center p-4", onClick: () => setPostPreview(null), children: [
      /* @__PURE__ */ jsx("button", { className: "absolute top-5 right-5 text-white p-2 rounded-full bg-white/20", onClick: () => setPostPreview(null), children: /* @__PURE__ */ jsx(X, { className: "w-6 h-6" }) }),
      postPreview.type === "video" ? /* @__PURE__ */ jsx("video", { "data-watch": true, src: postPreview.src, controls: true, autoPlay: true, className: "max-w-full max-h-[88vh] rounded-xl bg-black", onClick: (e) => e.stopPropagation() }) : /* @__PURE__ */ jsx("img", { "data-watch": true, src: postPreview.src, className: "max-w-full max-h-[88vh] object-contain rounded-xl", onClick: (e) => e.stopPropagation() })
    ] })
  ] });
};
const GroupCreateView = ({ user, profile, allUsers, chats, setView, showNotification }) => {
  const [groupName, setGroupName] = useState("");
  const [groupIcon, setGroupIcon] = useState("https://api.dicebear.com/7.x/shapes/svg?seed=group");
  const [selectedMembers, setSelectedMembers] = useState([]);
  const friendsList = useMemo(() => {
    const rawFriends = profile?.friends || [];
    const hiddenSet = new Set(profile?.hiddenFriends || []);
    const friendKeySet = new Set(rawFriends);
    (chats || []).forEach((chat) => {
      if (chat?.isGroup || !Array.isArray(chat?.participants) || !chat.participants.includes(user.uid)) return;
      const otherUid = chat.participants.find((p) => p && p !== user.uid);
      if (otherUid) friendKeySet.add(otherUid);
    });
    const byUid = allUsers.filter((u) => friendKeySet.has(u.uid));
    const byId = allUsers.filter((u) => friendKeySet.has(u.id));
    const merged = [...byUid, ...byId].filter((u) => u.uid && u.uid !== user.uid && !hiddenSet.has(u.uid));
    return Array.from(new Map(merged.map((u) => [u.uid, u])).values());
  }, [allUsers, chats, profile?.friends, profile?.hiddenFriends, user.uid]);
  const toggleMember = (uid) => {
    setSelectedMembers((prev) => prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]);
  };
  const handleCreate = async () => {
    if (profile?.isBanned) return showNotification("\u30A2\u30AB\u30A6\u30F3\u30C8\u304C\u5229\u7528\u505C\u6B62\u3055\u308C\u3066\u3044\u307E\u3059 \u{1F6AB}");
    if (!groupName.trim()) return showNotification("\u30B0\u30EB\u30FC\u30D7\u540D\u3092\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044");
    if (selectedMembers.length === 0) return showNotification("\u30E1\u30F3\u30D0\u30FC\u3092\u9078\u629E\u3057\u3066\u304F\u3060\u3055\u3044");
    const participants = Array.from(new Set([user.uid, ...selectedMembers]));
    const newGroupChat = { name: groupName, icon: groupIcon, participants, isGroup: true, createdBy: user.uid, updatedAt: serverTimestamp(), lastMessage: { content: "\u30B0\u30EB\u30FC\u30D7\u3092\u4F5C\u6210\u3057\u307E\u3057\u305F", senderId: user.uid } };
    try {
      const chatRef = await addDoc(collection(db, "artifacts", appId, "public", "data", "chats"), newGroupChat);
      await addDoc(collection(db, "artifacts", appId, "public", "data", "chats", chatRef.id, "messages"), { senderId: user.uid, content: `${profile.name}\u304C\u30B0\u30EB\u30FC\u30D7\u3092\u4F5C\u6210\u3057\u307E\u3057\u305F\u3002`, type: "text", createdAt: serverTimestamp(), readBy: [user.uid] });
      showNotification("\u30B0\u30EB\u30FC\u30D7\u3092\u4F5C\u6210\u3057\u307E\u3057\u305F");
      setView("home");
    } catch (err) {
      showNotification("\u4F5C\u6210\u306B\u5931\u6557\u3057\u307E\u3057\u305F");
    }
  };
  return /* @__PURE__ */ jsxs("div", { className: "flex flex-col h-full bg-white", children: [
    /* @__PURE__ */ jsxs("div", { className: "p-4 flex items-center gap-4 bg-white border-b sticky top-0 z-10", children: [
      /* @__PURE__ */ jsx(ChevronLeft, { className: "w-6 h-6 cursor-pointer", onClick: () => setView("home") }),
      /* @__PURE__ */ jsx("span", { className: "font-bold flex-1", children: "\u30B0\u30EB\u30FC\u30D7\u4F5C\u6210" }),
      /* @__PURE__ */ jsx("button", { onClick: handleCreate, className: "text-green-500 font-bold text-sm", children: "\u4F5C\u6210" })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "flex-1 overflow-y-auto p-6 space-y-6 scrollbar-hide", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex flex-col items-center gap-4", children: [
        /* @__PURE__ */ jsxs("div", { className: "relative", children: [
          /* @__PURE__ */ jsx("img", { src: groupIcon, className: "w-24 h-24 rounded-3xl object-cover bg-gray-100 border shadow-sm" }),
          /* @__PURE__ */ jsxs("label", { className: "absolute bottom-0 right-0 bg-green-500 p-2 rounded-full text-white cursor-pointer shadow-lg border-2 border-white", children: [
            /* @__PURE__ */ jsx(CameraIcon, { className: "w-4 h-4" }),
            /* @__PURE__ */ jsx("input", { type: "file", className: "hidden", accept: "image/*", onChange: (e) => handleCompressedUpload(e, (d) => setGroupIcon(d)) })
          ] })
        ] }),
        /* @__PURE__ */ jsx("input", { className: "w-full text-center text-lg font-bold border-b py-2 focus:outline-none focus:border-green-500", placeholder: "\u30B0\u30EB\u30FC\u30D7\u540D\u3092\u5165\u529B", value: groupName, onChange: (e) => setGroupName(e.target.value) })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "space-y-3", children: [
        /* @__PURE__ */ jsx("h3", { className: "text-xs font-bold text-gray-400 uppercase tracking-widest px-1", children: "\u53CB\u3060\u3061\u3092\u9078\u629E" }),
        /* @__PURE__ */ jsx("div", { className: "divide-y border-y", children: friendsList.map((f) => /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-4 py-3 cursor-pointer", onClick: () => toggleMember(f.uid), children: [
          /* @__PURE__ */ jsx("div", { className: "relative", children: /* @__PURE__ */ jsx("img", { src: f.avatar, className: "w-10 h-10 rounded-xl object-cover border" }) }),
          /* @__PURE__ */ jsx("span", { className: "flex-1 font-bold text-sm", children: f.name }),
          /* @__PURE__ */ jsx("div", { className: `w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${selectedMembers.includes(f.uid) ? "bg-green-500 border-green-500" : "border-gray-200"}`, children: selectedMembers.includes(f.uid) && /* @__PURE__ */ jsx(Check, { className: "w-4 h-4 text-white" }) })
        ] }, f.uid)) })
      ] })
    ] })
  ] });
};
const BirthdayCardBox = ({ user, setView }) => {
  const [myCards, setMyCards] = useState([]);
  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, "artifacts", appId, "public", "data", "birthday_cards"), where("toUserId", "==", user.uid));
    const unsub = onSnapshot(q, (snap) => {
      const cards = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      cards.sort((a, b) => (b.createdAt?.toDate ? b.createdAt.toDate().getTime() : 0) - (a.createdAt?.toDate ? a.createdAt.toDate().getTime() : 0));
      setMyCards(cards);
    });
    return () => unsub();
  }, [user]);
  const getColorClass = (color) => {
    switch (color) {
      case "pink":
        return "bg-pink-100 border-pink-200 text-pink-800";
      case "blue":
        return "bg-blue-100 border-blue-200 text-blue-800";
      case "yellow":
        return "bg-yellow-100 border-yellow-200 text-yellow-800";
      case "green":
        return "bg-green-100 border-green-200 text-green-800";
      default:
        return "bg-white border-gray-200";
    }
  };
  return /* @__PURE__ */ jsxs("div", { className: "flex flex-col h-full bg-white", children: [
    /* @__PURE__ */ jsxs("div", { className: "p-4 border-b flex items-center gap-4 sticky top-0 bg-white z-10 shrink-0", children: [
      /* @__PURE__ */ jsx(ChevronLeft, { className: "w-6 h-6 cursor-pointer", onClick: () => setView("home") }),
      /* @__PURE__ */ jsxs("h1", { className: "text-xl font-bold flex items-center gap-2", children: [
        /* @__PURE__ */ jsx(Gift, { className: "w-6 h-6 text-pink-500" }),
        " \u30AB\u30FC\u30C9BOX"
      ] })
    ] }),
    /* @__PURE__ */ jsx("div", { className: "flex-1 overflow-y-auto p-4 space-y-4 scrollbar-hide bg-gray-50", children: myCards.length === 0 ? /* @__PURE__ */ jsx("div", { className: "text-center py-20 text-gray-400 font-bold", children: "\u30AB\u30FC\u30C9\u306F\u307E\u3060\u3042\u308A\u307E\u305B\u3093" }) : myCards.map((card) => /* @__PURE__ */ jsxs("div", { className: `p-6 rounded-3xl border-2 shadow-sm relative ${getColorClass(card.color)}`, children: [
      /* @__PURE__ */ jsx("div", { className: "absolute top-4 right-4 text-4xl opacity-50", children: "\u{1F382}" }),
      /* @__PURE__ */ jsx("div", { className: "font-bold text-lg mb-2", children: "Happy Birthday!" }),
      /* @__PURE__ */ jsx("div", { className: "whitespace-pre-wrap text-sm font-medium mb-4", children: card.message }),
      /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between mt-4 pt-4 border-t border-black/10", children: [
        /* @__PURE__ */ jsxs("div", { className: "text-xs font-bold opacity-70", children: [
          "From: ",
          card.fromName
        ] }),
        /* @__PURE__ */ jsx("div", { className: "text-[10px] opacity-60", children: formatDate(card.createdAt) })
      ] })
    ] }, card.id)) })
  ] });
};
const StickerEditor = ({ user, profile, onClose, showNotification }) => {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const cuttingSnapshotRef = useRef(null);
  const [color, setColor] = useState("#000000");
  const [lineWidth, setLineWidth] = useState(5);
  const [fontSize, setFontSize] = useState(24);
  const [createdStickers, setCreatedStickers] = useState([]);
  const [packName, setPackName] = useState("");
  const [packDescription, setPackDescription] = useState("");
  const [isDrawing, setIsDrawing] = useState(false);
  const [mode, setMode] = useState("pen");
  const [textInput, setTextInput] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [cutPoints, setCutPoints] = useState([]);
  const [audioData, setAudioData] = useState(null);
  const [isRecordingSticker, setIsRecordingSticker] = useState(false);
  const stickerMediaRecorderRef = useRef(null);
  const [textObjects, setTextObjects] = useState([]);
  const [draggingTextId, setDraggingTextId] = useState(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.width = 250;
      canvas.height = 250;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, 250, 250);
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
      }
    }
  }, []);
  const startDraw = (e) => {
    if (draggingTextId) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX || e.touches[0].clientX) - rect.left;
    const y = (e.clientY || e.touches[0].clientY) - rect.top;
    if (mode === "scissors") {
      setIsDrawing(true);
      setCutPoints([{ x, y }]);
      cuttingSnapshotRef.current = ctx.getImageData(0, 0, canvas.width, canvas.height);
      ctx.beginPath();
      ctx.moveTo(x, y);
      return;
    }
    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
  };
  const draw = (e) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX || e.touches[0].clientX) - rect.left;
    const y = (e.clientY || e.touches[0].clientY) - rect.top;
    if (mode === "scissors") {
      setCutPoints((prev) => [...prev, { x, y }]);
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#ff0000";
      ctx.setLineDash([5, 5]);
      ctx.lineTo(x, y);
      ctx.stroke();
      return;
    }
    ctx.strokeStyle = mode === "eraser" ? "#ffffff" : color;
    ctx.lineWidth = mode === "eraser" ? 20 : lineWidth;
    ctx.setLineDash([]);
    ctx.lineTo(x, y);
    ctx.stroke();
  };
  const endDraw = () => {
    if (mode === "scissors" && isDrawing) {
      setIsDrawing(false);
      applyFreehandCut();
      setCutPoints([]);
      cuttingSnapshotRef.current = null;
      return;
    }
    setIsDrawing(false);
  };
  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (ctx && canvas) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      setTextObjects([]);
      setAudioData(null);
    }
  };
  const addText = () => {
    if (!textInput) return;
    const newText = { id: Date.now(), text: textInput, x: 125, y: 125, color, fontSize };
    setTextObjects([...textObjects, newText]);
    setTextInput("");
    showNotification("\u30C6\u30AD\u30B9\u30C8\u3092\u8FFD\u52A0\u3057\u307E\u3057\u305F\u3002\u30C9\u30E9\u30C3\u30B0\u3057\u3066\u79FB\u52D5\u3067\u304D\u307E\u3059");
  };
  const handleTextMouseDown = (e, id) => {
    e.stopPropagation();
    setDraggingTextId(id);
  };
  const handleContainerMouseMove = (e) => {
    if (draggingTextId && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const x = (e.clientX || e.touches[0].clientX) - rect.left;
      const y = (e.clientY || e.touches[0].clientY) - rect.top;
      setTextObjects((prev) => prev.map((t) => t.id === draggingTextId ? { ...t, x, y } : t));
    }
  };
  const handleContainerMouseUp = () => {
    setDraggingTextId(null);
  };
  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    handleCompressedUpload(e, (dataUrl) => {
      const img = new Image();
      img.onload = () => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext("2d");
        if (ctx && canvas) {
          let width = img.width;
          let height = img.height;
          const maxSize = 250;
          if (width > height) {
            if (width > maxSize) {
              height *= maxSize / width;
              width = maxSize;
            }
          } else {
            if (height > maxSize) {
              width *= maxSize / height;
              height = maxSize;
            }
          }
          const x = (maxSize - width) / 2;
          const y = (maxSize - height) / 2;
          ctx.drawImage(img, x, y, width, height);
        }
      };
      img.src = dataUrl;
    });
    e.target.value = "";
  };
  const handleAudioUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setAudioData(ev.target.result);
      showNotification("\u97F3\u58F0\u3092\u8FFD\u52A0\u3057\u307E\u3057\u305F \u{1F3B5}");
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };
  const startStickerRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      stickerMediaRecorderRef.current = mediaRecorder;
      const chunks = [];
      mediaRecorder.ondataavailable = (e) => chunks.push(e.data);
      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: "audio/webm" });
        const reader = new FileReader();
        reader.onloadend = () => {
          setAudioData(reader.result);
          showNotification("\u9332\u97F3\u3057\u307E\u3057\u305F \u{1F3A4}");
        };
        reader.readAsDataURL(blob);
        stream.getTracks().forEach((t) => t.stop());
      };
      mediaRecorder.start();
      setIsRecordingSticker(true);
    } catch (e) {
      showNotification("\u30DE\u30A4\u30AF\u3092\u4F7F\u7528\u3067\u304D\u307E\u305B\u3093");
    }
  };
  const stopStickerRecording = () => {
    if (stickerMediaRecorderRef.current && isRecordingSticker) {
      stickerMediaRecorderRef.current.stop();
      setIsRecordingSticker(false);
    }
  };
  const cutShape = (shape) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const width = canvas.width;
    const height = canvas.height;
    const tempCanvas = document.createElement("canvas");
    tempCanvas.width = width;
    tempCanvas.height = height;
    const tempCtx = tempCanvas.getContext("2d");
    if (!tempCtx) return;
    tempCtx.drawImage(canvas, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.beginPath();
    if (shape === "circle") {
      ctx.arc(width / 2, height / 2, width / 2, 0, Math.PI * 2);
    } else if (shape === "heart") {
      const topCurveHeight = height * 0.3;
      ctx.moveTo(width / 2, height * 0.2);
      ctx.bezierCurveTo(width / 2, 0, 0, 0, 0, topCurveHeight);
      ctx.bezierCurveTo(0, (height + topCurveHeight) / 2, width / 2, height * 0.9, width / 2, height);
      ctx.bezierCurveTo(width / 2, height * 0.9, width, (height + topCurveHeight) / 2, width, topCurveHeight);
      ctx.bezierCurveTo(width, 0, width / 2, 0, width / 2, height * 0.2);
    } else if (shape === "star") {
      const cx = width / 2;
      const cy = height / 2;
      const outerRadius = width / 2;
      const innerRadius = width / 4;
      const spikes = 5;
      let rot = Math.PI / 2 * 3;
      let x = cx;
      let y = cy;
      const step = Math.PI / spikes;
      ctx.moveTo(cx, cy - outerRadius);
      for (let i = 0; i < spikes; i++) {
        x = cx + Math.cos(rot) * outerRadius;
        y = cy + Math.sin(rot) * outerRadius;
        ctx.lineTo(x, y);
        rot += step;
        x = cx + Math.cos(rot) * innerRadius;
        y = cy + Math.sin(rot) * innerRadius;
        ctx.lineTo(x, y);
        rot += step;
      }
      ctx.lineTo(cx, cy - outerRadius);
      ctx.closePath();
    }
    ctx.clip();
    ctx.drawImage(tempCanvas, 0, 0);
    ctx.restore();
    showNotification(`${shape === "circle" ? "\u4E38" : shape === "heart" ? "\u30CF\u30FC\u30C8" : "\u661F"}\u578B\u306B\u5207\u308A\u629C\u304D\u307E\u3057\u305F`);
  };
  const applyFreehandCut = () => {
    if (cutPoints.length < 3 || !cuttingSnapshotRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cutPoints[0].x, cutPoints[0].y);
    for (let i = 1; i < cutPoints.length; i++) ctx.lineTo(cutPoints[i].x, cutPoints[i].y);
    ctx.closePath();
    ctx.clip();
    const tempCanvas = document.createElement("canvas");
    tempCanvas.width = width;
    tempCanvas.height = height;
    const tempCtx = tempCanvas.getContext("2d");
    if (!tempCtx) return;
    tempCtx.putImageData(cuttingSnapshotRef.current, 0, 0);
    ctx.drawImage(tempCanvas, 0, 0);
    ctx.restore();
    showNotification("\u81EA\u7531\u306B\u5207\u308A\u629C\u304D\u307E\u3057\u305F");
  };
  const saveStickerToPack = () => {
    if (createdStickers.length >= 8) {
      showNotification("1\u30D1\u30C3\u30AF\u6700\u59278\u500B\u307E\u3067\u3067\u3059");
      return;
    }
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    textObjects.forEach((t) => {
      ctx.font = `bold ${t.fontSize}px sans-serif`;
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    });
    ctx.restore();
    const dataUrl = canvas.toDataURL("image/png", 0.8);
    setCreatedStickers([...createdStickers, { image: dataUrl, audio: audioData }]);
    clearCanvas();
    showNotification("\u30D1\u30C3\u30AF\u306B\u8FFD\u52A0\u3057\u307E\u3057\u305F");
  };
  const submitPack = async () => {
    if (profile?.isBanned) return showNotification("\u30A2\u30AB\u30A6\u30F3\u30C8\u304C\u5229\u7528\u505C\u6B62\u3055\u308C\u3066\u3044\u307E\u3059 \u{1F6AB}");
    if (!packName.trim()) return showNotification("\u30D1\u30C3\u30AF\u540D\u3092\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044");
    if (createdStickers.length === 0) return showNotification("\u30B9\u30BF\u30F3\u30D7\u304C\u3042\u308A\u307E\u305B\u3093");
    setIsSubmitting(true);
    try {
      await addDoc(collection(db, "artifacts", appId, "public", "data", "sticker_packs"), { authorId: user.uid, authorName: profile?.name || user.displayName || "Creator", name: packName, description: packDescription, stickers: createdStickers, price: 100, status: "pending", purchasedBy: [], createdAt: serverTimestamp() });
      showNotification("\u7533\u8ACB\u3057\u307E\u3057\u305F\uFF01\u627F\u8A8D\u3055\u308C\u308B\u3068\u5831\u916C\u304C\u3082\u3089\u3048\u307E\u3059");
      onClose();
    } catch (e) {
      console.error(e);
      showNotification("\u30A8\u30E9\u30FC\u304C\u767A\u751F\u3057\u307E\u3057\u305F");
    } finally {
      setIsSubmitting(false);
    }
  };
  return /* @__PURE__ */ jsxs("div", { className: "flex flex-col h-full bg-white", children: [
    /* @__PURE__ */ jsxs("div", { className: "p-4 border-b flex items-center justify-between", children: [
      /* @__PURE__ */ jsx("button", { onClick: onClose, children: /* @__PURE__ */ jsx(ChevronLeft, { className: "w-6 h-6" }) }),
      /* @__PURE__ */ jsx("h2", { className: "font-bold", children: "\u30B9\u30BF\u30F3\u30D7\u4F5C\u6210\u30B9\u30BF\u30B8\u30AA" }),
      /* @__PURE__ */ jsx("div", { className: "w-6" })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "flex-1 overflow-y-auto p-4 flex flex-col items-center gap-4", children: [
      /* @__PURE__ */ jsxs("div", { className: "w-full max-w-xs space-y-2", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "text-xs font-bold text-gray-500 mb-1", children: "\u30D1\u30C3\u30AF\u540D" }),
          /* @__PURE__ */ jsx("input", { className: "w-full border p-2 rounded-xl", placeholder: "\u4F8B: \u9762\u767D\u3046\u3055\u304E\u30BB\u30C3\u30C8", value: packName, onChange: (e) => setPackName(e.target.value) })
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "text-xs font-bold text-gray-500 mb-1", children: "\u8AAC\u660E\u6587" }),
          /* @__PURE__ */ jsx("input", { className: "w-full border p-2 rounded-xl", placeholder: "\u3069\u3093\u306A\u30B9\u30BF\u30F3\u30D7\u3067\u3059\u304B\uFF1F", value: packDescription, onChange: (e) => setPackDescription(e.target.value) })
        ] })
      ] }),
      /* @__PURE__ */ jsxs(
        "div",
        {
          ref: containerRef,
          className: "relative",
          style: { width: "250px", height: "250px" },
          onMouseMove: handleContainerMouseMove,
          onMouseUp: handleContainerMouseUp,
          onTouchMove: handleContainerMouseMove,
          onTouchEnd: handleContainerMouseUp,
          children: [
            /* @__PURE__ */ jsx("canvas", { ref: canvasRef, className: `border-2 border-dashed ${mode === "scissors" ? "border-red-400 bg-red-50" : "border-gray-300 bg-white"} rounded-xl shadow-inner touch-none`, onMouseDown: startDraw, onMouseMove: draw, onMouseUp: endDraw, onMouseLeave: endDraw, onTouchStart: startDraw, onTouchMove: draw, onTouchEnd: endDraw, style: { width: "100%", height: "100%" } }),
            textObjects.map((t) => /* @__PURE__ */ jsx(
              "div",
              {
                style: {
                  position: "absolute",
                  left: t.x,
                  top: t.y,
                  transform: "translate(-50%, -50%)",
                  color: t.color,
                  fontSize: `${t.fontSize}px`,
                  fontWeight: "bold",
                  cursor: "move",
                  userSelect: "none",
                  pointerEvents: "auto"
                },
                onMouseDown: (e) => handleTextMouseDown(e, t.id),
                onTouchStart: (e) => handleTextMouseDown(e, t.id),
                children: t.text
              },
              t.id
            )),
            /* @__PURE__ */ jsxs("label", { className: "absolute top-2 right-2 bg-gray-100 p-2 rounded-full cursor-pointer hover:bg-gray-200", title: "\u753B\u50CF\u3092\u8AAD\u307F\u8FBC\u3080", children: [
              /* @__PURE__ */ jsx(Upload, { className: "w-4 h-4 text-gray-600" }),
              /* @__PURE__ */ jsx("input", { type: "file", className: "hidden", accept: "image/*", onChange: handleImageUpload })
            ] }),
            mode === "scissors" && /* @__PURE__ */ jsx("div", { className: "absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-red-500 font-bold opacity-30 pointer-events-none text-xl", children: "\u5207\u308A\u629C\u304D\u30E2\u30FC\u30C9" }),
            audioData && /* @__PURE__ */ jsx("div", { className: "absolute bottom-2 left-2 bg-green-100 text-green-600 p-1 rounded-full", children: /* @__PURE__ */ jsx(Music, { className: "w-4 h-4" }) })
          ]
        }
      ),
      /* @__PURE__ */ jsxs("div", { className: "flex gap-2 items-center w-full max-w-xs justify-center flex-wrap", children: [
        /* @__PURE__ */ jsx("button", { onClick: () => setMode("pen"), className: `p-3 rounded-full ${mode === "pen" ? "bg-black text-white" : "bg-gray-100"}`, children: /* @__PURE__ */ jsx(PenTool, { className: "w-5 h-5" }) }),
        /* @__PURE__ */ jsx("button", { onClick: () => setMode("eraser"), className: `p-3 rounded-full ${mode === "eraser" ? "bg-black text-white" : "bg-gray-100"}`, children: /* @__PURE__ */ jsx(Eraser, { className: "w-5 h-5" }) }),
        /* @__PURE__ */ jsx("button", { onClick: () => setMode("scissors"), className: `p-3 rounded-full ${mode === "scissors" ? "bg-red-500 text-white animate-pulse" : "bg-gray-100"}`, title: "\u30D5\u30EA\u30FC\u30CF\u30F3\u30C9\u5207\u308A\u629C\u304D", children: /* @__PURE__ */ jsx(Scissors, { className: "w-5 h-5" }) }),
        /* @__PURE__ */ jsx("div", { className: "w-px h-8 bg-gray-300 mx-2" }),
        /* @__PURE__ */ jsx("button", { onClick: () => cutShape("circle"), className: "p-3 rounded-full bg-blue-100 text-blue-600", title: "\u4E38\u304F\u5207\u308A\u629C\u304F", children: /* @__PURE__ */ jsx(Disc, { className: "w-5 h-5" }) }),
        /* @__PURE__ */ jsx("button", { onClick: () => cutShape("heart"), className: "p-3 rounded-full bg-pink-100 text-pink-600", title: "\u30CF\u30FC\u30C8\u578B\u306B\u5207\u308A\u629C\u304F", children: /* @__PURE__ */ jsx(Heart, { className: "w-5 h-5" }) }),
        /* @__PURE__ */ jsx("button", { onClick: () => cutShape("star"), className: "p-3 rounded-full bg-yellow-100 text-yellow-600", title: "\u661F\u578B\u306B\u5207\u308A\u629C\u304F", children: /* @__PURE__ */ jsx(Star, { className: "w-5 h-5" }) })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex flex-col gap-2 w-full max-w-xs", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex gap-4 items-center justify-center", children: [
          /* @__PURE__ */ jsxs("div", { className: "flex flex-col items-center", children: [
            /* @__PURE__ */ jsx("span", { className: "text-[10px] text-gray-400", children: "\u592A\u3055" }),
            /* @__PURE__ */ jsx("input", { type: "range", min: "1", max: "20", value: lineWidth, onChange: (e) => setLineWidth(Number(e.target.value)), className: "w-20" })
          ] }),
          /* @__PURE__ */ jsx("input", { type: "color", value: color, onChange: (e) => setColor(e.target.value), className: "w-10 h-10 rounded-full overflow-hidden border-2" }),
          /* @__PURE__ */ jsxs("div", { className: "flex flex-col items-center", children: [
            /* @__PURE__ */ jsx("span", { className: "text-[10px] text-gray-400", children: "\u6587\u5B57\u30B5\u30A4\u30BA" }),
            /* @__PURE__ */ jsx("input", { type: "range", min: "12", max: "60", value: fontSize, onChange: (e) => setFontSize(Number(e.target.value)), className: "w-20" })
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "flex gap-2 items-center justify-center bg-gray-50 p-2 rounded-xl", children: [
          /* @__PURE__ */ jsxs("label", { className: "p-2 bg-white rounded-lg shadow-sm cursor-pointer flex items-center gap-1 text-xs font-bold", children: [
            /* @__PURE__ */ jsx(Upload, { className: "w-3 h-3" }),
            " \u97F3\u58F0\u8AAD\u8FBC",
            /* @__PURE__ */ jsx("input", { type: "file", className: "hidden", accept: "audio/*", onChange: handleAudioUpload })
          ] }),
          !isRecordingSticker ? /* @__PURE__ */ jsxs("button", { onClick: startStickerRecording, className: "p-2 bg-red-100 text-red-500 rounded-lg shadow-sm flex items-center gap-1 text-xs font-bold", children: [
            /* @__PURE__ */ jsx(Mic, { className: "w-3 h-3" }),
            " \u9332\u97F3"
          ] }) : /* @__PURE__ */ jsxs("button", { onClick: stopStickerRecording, className: "p-2 bg-red-500 text-white rounded-lg shadow-sm flex items-center gap-1 text-xs font-bold animate-pulse", children: [
            /* @__PURE__ */ jsx(StopCircle, { className: "w-3 h-3" }),
            " \u505C\u6B62"
          ] }),
          audioData && /* @__PURE__ */ jsx("button", { onClick: () => setAudioData(null), className: "p-2 bg-gray-200 rounded-lg text-xs font-bold", children: "\u97F3\u58F0\u524A\u9664" })
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex gap-2 w-full max-w-xs", children: [
        /* @__PURE__ */ jsx("input", { className: "flex-1 border p-2 rounded-lg text-sm", placeholder: "\u6587\u5B57\u5165\u308C...", value: textInput, onChange: (e) => setTextInput(e.target.value) }),
        /* @__PURE__ */ jsx("button", { onClick: addText, className: "bg-gray-200 p-2 rounded-lg text-xs font-bold", children: "\u8FFD\u52A0" }),
        /* @__PURE__ */ jsx("button", { onClick: clearCanvas, className: "bg-red-100 text-red-500 p-2 rounded-lg text-xs font-bold", children: "\u5168\u30AF\u30EA\u30A2" })
      ] }),
      /* @__PURE__ */ jsxs("button", { onClick: saveStickerToPack, className: "w-full max-w-xs py-3 bg-blue-500 text-white font-bold rounded-2xl shadow-lg", children: [
        "\u3053\u306E\u30B9\u30BF\u30F3\u30D7\u3092\u30D1\u30C3\u30AF\u306B\u8FFD\u52A0 (",
        createdStickers.length,
        "/8)"
      ] }),
      createdStickers.length > 0 && /* @__PURE__ */ jsxs("div", { className: "w-full max-w-xs", children: [
        /* @__PURE__ */ jsx("div", { className: "text-xs font-bold text-gray-400 mb-2", children: "\u4F5C\u6210\u6E08\u307F\u30EA\u30B9\u30C8" }),
        /* @__PURE__ */ jsx("div", { className: "flex gap-2 overflow-x-auto pb-2", children: createdStickers.map((s, i) => /* @__PURE__ */ jsxs("div", { className: "relative", children: [
          /* @__PURE__ */ jsx("img", { src: typeof s === "string" ? s : s.image, className: "w-16 h-16 border rounded bg-gray-50 object-contain" }),
          typeof s !== "string" && s.audio && /* @__PURE__ */ jsx("div", { className: "absolute bottom-0 right-0 bg-green-500 w-3 h-3 rounded-full border border-white" })
        ] }, i)) })
      ] }),
      /* @__PURE__ */ jsx("div", { className: "w-full h-10" })
    ] }),
    /* @__PURE__ */ jsx("div", { className: "p-4 border-t bg-white", children: /* @__PURE__ */ jsx("button", { onClick: submitPack, disabled: createdStickers.length === 0 || isSubmitting, className: "w-full py-4 bg-green-500 text-white font-bold rounded-2xl shadow-xl disabled:bg-gray-300", children: isSubmitting ? /* @__PURE__ */ jsx(Loader2, { className: "w-6 h-6 animate-spin mx-auto" }) : "\u8CA9\u58F2\u7533\u8ACB\u3059\u308B (\u5831\u916C\u306F\u627F\u8A8D\u5F8C)" }) })
  ] });
};
const StickerStoreView = ({ user, setView, showNotification, profile, allUsers }) => {
  const [packs, setPacks] = useState([]);
  const [activeTab, setActiveTab] = useState("shop");
  const [activeShopTab, setActiveShopTab] = useState("stickers");
  const [adminSubTab, setAdminSubTab] = useState("stickers");
  const [adminMode, setAdminMode] = useState(false);
  const [adminPass, setAdminPass] = useState("");
  const [purchasing, setPurchasing] = useState(null);
  const [banTarget, setBanTarget] = useState(null);
  const [grantAmount, setGrantAmount] = useState("");
  const [effectsMode, setEffectsMode] = useState("market");
  const [marketEffects, setMarketEffects] = useState([]);
  const [publicMarketEffects, setPublicMarketEffects] = useState([]);
  const [fallbackMarketEffects, setFallbackMarketEffects] = useState([]);
  const [myEffects, setMyEffects] = useState([]);
  const [priceDrafts, setPriceDrafts] = useState({});
  const [updatingEffectId, setUpdatingEffectId] = useState(null);
  const effectsForSale = [
    { id: "effect_fire", name: "Fire", price: 500, description: "\u71C3\u3048\u308B\u3088\u3046\u306A\u60C5\u71B1\u30A8\u30D5\u30A7\u30AF\u30C8", image: "https://images.unsplash.com/photo-1486162928267-e6274cb3106f?w=200&q=80", filter: "sepia(100%) hue-rotate(-50deg) saturate(300%)", creatorId: "system" },
    { id: "effect_ice", name: "Ice", price: 500, description: "\u30AF\u30FC\u30EB\u306A\u6C37\u30A8\u30D5\u30A7\u30AF\u30C8", image: "https://images.unsplash.com/photo-1549488497-69502a5c3289?w=200&q=80", filter: "sepia(100%) hue-rotate(180deg) saturate(200%)", creatorId: "system" },
    { id: "effect_rainbow", name: "Rainbow", price: 800, description: "\u8679\u8272\u306B\u8F1D\u304F\u30A8\u30D5\u30A7\u30AF\u30C8", image: "https://images.unsplash.com/photo-1517457373958-b7bdd4587205?w=200&q=80", filter: "hue-rotate(90deg) saturate(200%)", creatorId: "system" }
  ];
  useEffect(() => {
    if (activeTab === "shop" && activeShopTab === "stickers") {
      const q = query(collection(db, "artifacts", appId, "public", "data", "sticker_packs"), where("status", "==", "approved"));
      const unsub = onSnapshot(q, (snap) => {
        const fetchedPacks = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        fetchedPacks.sort((a, b) => {
          const tA = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : a.createdAt?.seconds * 1e3 || 0;
          const tB = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : b.createdAt?.seconds * 1e3 || 0;
          return tB - tA;
        });
        setPacks(fetchedPacks);
      });
      return () => unsub();
    } else if (activeTab === "admin" && adminSubTab === "stickers") {
      const q = query(collection(db, "artifacts", appId, "public", "data", "sticker_packs"), where("status", "==", "pending"));
      const unsub = onSnapshot(q, (snap) => {
        const fetchedPacks = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setPacks(fetchedPacks);
      });
      return () => unsub();
    }
  }, [activeTab, adminSubTab, activeShopTab]);
  useEffect(() => {
    if (!(activeTab === "shop" && activeShopTab === "effects")) return;
    setMarketEffects([]);
    const qPublicMarket = collection(db, "artifacts", appId, "public", "data", "effect_market");
    const unsubPublicMarket = onSnapshot(
      qPublicMarket,
      (snap) => {
        const items = snap.docs.map((d) => ({
          _key: d.ref.path,
          id: d.id,
          ref: d.ref,
          marketRefPath: d.ref.path,
          ...d.data()
        }));
        items.sort((a, b) => {
          const tA = a.listedAt?.toDate ? a.listedAt.toDate().getTime() : a.listedAt?.seconds * 1e3 || a.updatedAt?.seconds * 1e3 || 0;
          const tB = b.listedAt?.toDate ? b.listedAt.toDate().getTime() : b.listedAt?.seconds * 1e3 || b.updatedAt?.seconds * 1e3 || 0;
          return tB - tA;
        });
        setPublicMarketEffects(items);
      },
      (err) => {
        console.warn("public market subscribe failed:", err);
        setPublicMarketEffects([]);
      }
    );
    const qMine = collection(db, "artifacts", appId, "public", "data", "users", user.uid, "effects");
    const unsubMine = onSnapshot(qMine, (snap) => {
      const mine = snap.docs.map((d) => ({ id: d.id, ref: d.ref, ...d.data() }));
      mine.sort((a, b) => {
        const tA = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : a.createdAt?.seconds * 1e3 || 0;
        const tB = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : b.createdAt?.seconds * 1e3 || 0;
        return tB - tA;
      });
      setMyEffects(mine);
      setPriceDrafts((prev) => {
        const next = { ...prev };
        mine.forEach((ef) => {
          if (next[ef.id] === void 0) next[ef.id] = ef.price !== void 0 ? String(ef.price) : "";
        });
        return next;
      });
    });
    return () => {
      unsubPublicMarket();
      unsubMine();
    };
  }, [activeTab, activeShopTab, user.uid]);
  useEffect(() => {
    if (!(activeTab === "shop" && activeShopTab === "effects")) return;
    let cancelled = false;
    const loadFallbackMarket = async () => {
      try {
        const targets = (allUsers || []).map((u) => u?.uid).filter((uid) => !!uid);
        const results = await Promise.all(
          targets.map(async (uid) => {
            const q = query(collection(db, "artifacts", appId, "public", "data", "users", uid, "effects"), where("forSale", "==", true));
            const snap = await getDocs(q);
            return snap.docs.map((d) => ({
              _key: d.ref.path,
              id: d.id,
              ref: d.ref,
              sourceRefPath: d.ref.path,
              creatorId: uid,
              ownerId: uid,
              ...d.data()
            }));
          })
        );
        if (cancelled) return;
        const items = results.flat();
        items.sort((a, b) => {
          const tA = a.listedAt?.toDate ? a.listedAt.toDate().getTime() : a.listedAt?.seconds * 1e3 || a.updatedAt?.seconds * 1e3 || 0;
          const tB = b.listedAt?.toDate ? b.listedAt.toDate().getTime() : b.listedAt?.seconds * 1e3 || b.updatedAt?.seconds * 1e3 || 0;
          return tB - tA;
        });
        setFallbackMarketEffects(items);
      } catch (e) {
        console.warn("fallback market load failed:", e);
        if (!cancelled) setFallbackMarketEffects([]);
      }
    };
    loadFallbackMarket();
    const timer = setInterval(loadFallbackMarket, 15e3);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [activeTab, activeShopTab, allUsers]);
  const visibleMarketEffects = useMemo(() => {
    const getTime = (v) => {
      if (!v) return 0;
      if (v.toDate) return v.toDate().getTime();
      if (typeof v.seconds === "number") return v.seconds * 1e3;
      return 0;
    };
    const map = /* @__PURE__ */ new Map();
    const push = (effect) => {
      const shouldShow = effect?.forSale !== false && Number(effect?.price || 0) > 0;
      if (!shouldShow) return;
      const refPath = effect?.ref?.path;
      const key = effect?._key || refPath || effect?.id;
      if (!key) return;
      const inferredSellerId = effect?.creatorId || effect?.ownerId || getEffectOwnerUidFromRefPath(refPath);
      if (!inferredSellerId) return;
      const normalized = { ...effect, _key: key, creatorId: inferredSellerId, ownerId: effect?.ownerId || inferredSellerId };
      if (!map.has(key)) map.set(key, normalized);
    };
    publicMarketEffects.forEach(push);
    marketEffects.forEach(push);
    fallbackMarketEffects.forEach(push);
    myEffects.forEach((ef) => push({ ...ef, _key: ef?.ref?.path || ef.id }));
    const list = Array.from(map.values());
    list.sort((a, b) => {
      const tA = getTime(a.listedAt) || getTime(a.createdAt);
      const tB = getTime(b.listedAt) || getTime(b.createdAt);
      return tB - tA;
    });
    return list;
  }, [marketEffects, myEffects, publicMarketEffects, fallbackMarketEffects]);
  const handleBuyEffect = async (effect) => {
    if (profile?.isBanned) return showNotification("\u30A2\u30AB\u30A6\u30F3\u30C8\u304C\u5229\u7528\u505C\u6B62\u3055\u308C\u3066\u3044\u307E\u3059 \u{1F6AB}");
    if ((profile.wallet || 0) < effect.price) {
      showNotification("\u30B3\u30A4\u30F3\u304C\u8DB3\u308A\u307E\u305B\u3093");
      return;
    }
    const userEffectsRef = collection(db, "artifacts", appId, "public", "data", "users", user.uid, "effects");
    const owned = await getDocs(query(userEffectsRef, where("name", "==", effect.name)));
    if (!owned.empty) {
      showNotification("\u65E2\u306B\u6301\u3063\u3066\u3044\u307E\u3059");
      return;
    }
    setPurchasing(effect.id);
    try {
      await runTransaction(db, async (t) => {
        const userRef = doc(db, "artifacts", appId, "public", "data", "users", user.uid);
        t.update(userRef, { wallet: increment(-effect.price) });
        const newEffectRef = doc(collection(db, "artifacts", appId, "public", "data", "users", user.uid, "effects"));
        t.set(newEffectRef, { name: effect.name, image: effect.image, filter: effect.filter || null, type: "premium", source: "system", ownerId: user.uid, creatorId: effect.creatorId || "system", forSale: false, price: 0, createdAt: serverTimestamp() });
      });
      showNotification(`${effect.name}\u3092\u8CFC\u5165\u3057\u307E\u3057\u305F\uFF01`);
    } catch (e) {
      console.error(e);
      showNotification("\u8CFC\u5165\u306B\u5931\u6557\u3057\u307E\u3057\u305F");
    } finally {
      setPurchasing(null);
    }
  };
  const handleBuyMarketEffect = async (effect) => {
    if (profile?.isBanned) return showNotification("\u30A2\u30AB\u30A6\u30F3\u30C8\u304C\u5229\u7528\u505C\u6B62\u3055\u308C\u3066\u3044\u307E\u3059 \u{1F6AB}");
    const price = Number(effect?.price || 0);
    const sellerId = effect?.creatorId || effect?.ownerId || getEffectOwnerUidFromRefPath(effect?.ref?.path);
    if (!sellerId) {
      showNotification("\u8CA9\u58F2\u8005\u60C5\u5831\u304C\u898B\u3064\u304B\u308A\u307E\u305B\u3093");
      return;
    }
    if (sellerId === user.uid) {
      showNotification("\u81EA\u5206\u306E\u51FA\u54C1\u306F\u8CFC\u5165\u3067\u304D\u307E\u305B\u3093");
      return;
    }
    if (price <= 0 || !Number.isFinite(price)) {
      showNotification("\u4FA1\u683C\u304C\u4E0D\u6B63\u3067\u3059");
      return;
    }
    if ((profile.wallet || 0) < price) {
      showNotification("\u30B3\u30A4\u30F3\u304C\u8DB3\u308A\u307E\u305B\u3093");
      return;
    }
    const userEffectsRef = collection(db, "artifacts", appId, "public", "data", "users", user.uid, "effects");
    let ownedQuery = query(userEffectsRef, where("name", "==", effect.name));
    if (sellerId) ownedQuery = query(userEffectsRef, where("name", "==", effect.name), where("creatorId", "==", sellerId));
    const owned = await getDocs(ownedQuery);
    if (!owned.empty) {
      showNotification("\u65E2\u306B\u6301\u3063\u3066\u3044\u307E\u3059");
      return;
    }
    setPurchasing(effect._key || effect.id);
    try {
      await runTransaction(db, async (t) => {
        const buyerRef = doc(db, "artifacts", appId, "public", "data", "users", user.uid);
        const sellerRef = doc(db, "artifacts", appId, "public", "data", "users", sellerId);
        const buyerSnap = await t.get(buyerRef);
        const wallet = buyerSnap.data()?.wallet || 0;
        if (wallet < price) throw new Error("NOT_ENOUGH");
        t.update(buyerRef, { wallet: increment(-price) });
        if (sellerId !== "system") t.update(sellerRef, { wallet: increment(price) });
        const newEffectRef = doc(collection(db, "artifacts", appId, "public", "data", "users", user.uid, "effects"));
        t.set(newEffectRef, {
          name: effect.name,
          image: effect.image,
          filter: effect.filter || null,
          type: "purchased",
          source: "market",
          ownerId: user.uid,
          creatorId: sellerId,
          forSale: false,
          price: 0,
          purchasedPrice: price,
          purchasedAt: serverTimestamp(),
          createdAt: serverTimestamp()
        });
        if (effect?.sourceRefPath) {
          t.update(doc(db, effect.sourceRefPath), { soldCount: increment(1) });
        }
        if (effect?.marketRefPath) {
          t.update(doc(db, effect.marketRefPath), { soldCount: increment(1) });
        } else if (effect?.ref) {
          t.update(effect.ref, { soldCount: increment(1) });
        }
      });
      showNotification(`${effect.name}\u3092\u8CFC\u5165\u3057\u307E\u3057\u305F\uFF01`);
    } catch (e) {
      console.error(e);
      showNotification(e?.message === "NOT_ENOUGH" ? "\u30B3\u30A4\u30F3\u304C\u8DB3\u308A\u307E\u305B\u3093" : "\u8CFC\u5165\u306B\u5931\u6557\u3057\u307E\u3057\u305F");
    } finally {
      setPurchasing(null);
    }
  };
  const canSellMyEffect = (ef) => {
    const creatorId = ef?.creatorId;
    if (creatorId) return creatorId === user.uid;
    if (ef?.type === "premium" || ef?.source === "system" || ef?.source === "market") return false;
    return true;
  };
  const saveMyEffectPrice = async (ef) => {
    if (!ef?.ref) return;
    if (!canSellMyEffect(ef)) {
      showNotification("\u8CFC\u5165\u3057\u305F\u30A8\u30D5\u30A7\u30AF\u30C8\u306F\u8CA9\u58F2\u3067\u304D\u307E\u305B\u3093");
      return;
    }
    const raw = (priceDrafts[ef.id] || "").trim();
    const price = parseInt(raw, 10);
    if (isNaN(price) || price <= 0) {
      showNotification("\u4FA1\u683C\u306F 1 \u4EE5\u4E0A\u306E\u6570\u5B57\u3067\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044");
      return;
    }
    setUpdatingEffectId(ef.id);
    try {
      await updateDoc(ef.ref, { price, creatorId: ef.creatorId || user.uid, ownerId: ef.ownerId || user.uid });
      if (ef.forSale) {
        const marketRef = doc(db, "artifacts", appId, "public", "data", "effect_market", `${user.uid}_${ef.id}`);
        await setDoc(marketRef, { price, updatedAt: serverTimestamp() }, { merge: true });
      }
      showNotification("\u4FA1\u683C\u3092\u4FDD\u5B58\u3057\u307E\u3057\u305F");
    } catch (e) {
      console.error(e);
      showNotification("\u4FDD\u5B58\u306B\u5931\u6557\u3057\u307E\u3057\u305F");
    } finally {
      setUpdatingEffectId(null);
    }
  };
  const toggleMyEffectSale = async (ef, toForSale) => {
    if (!ef?.ref) return;
    if (!canSellMyEffect(ef)) {
      showNotification("\u8CFC\u5165\u3057\u305F\u30A8\u30D5\u30A7\u30AF\u30C8\u306F\u8CA9\u58F2\u3067\u304D\u307E\u305B\u3093");
      return;
    }
    if (toForSale) {
      const raw = (priceDrafts[ef.id] || "").trim();
      const price = parseInt(raw, 10);
      if (isNaN(price) || price <= 0) {
        showNotification("\u51FA\u54C1\u3059\u308B\u306B\u306F\u3001\u4FA1\u683C\u3092 1 \u4EE5\u4E0A\u3067\u8A2D\u5B9A\u3057\u3066\u304F\u3060\u3055\u3044");
        return;
      }
      setUpdatingEffectId(ef.id);
      try {
        await updateDoc(ef.ref, {
          forSale: true,
          price,
          creatorId: ef.creatorId || user.uid,
          ownerId: ef.ownerId || user.uid,
          listedAt: serverTimestamp()
        });
        const marketRef = doc(db, "artifacts", appId, "public", "data", "effect_market", `${user.uid}_${ef.id}`);
        await setDoc(
          marketRef,
          {
            effectId: ef.id,
            name: ef.name,
            image: ef.image,
            filter: ef.filter || null,
            forSale: true,
            price,
            creatorId: ef.creatorId || user.uid,
            ownerId: ef.ownerId || user.uid,
            soldCount: ef.soldCount || 0,
            listedAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
            marketRefPath: marketRef.path,
            sourceRefPath: ef?.ref?.path || ""
          },
          { merge: true }
        );
        showNotification("\u30B7\u30E7\u30C3\u30D7\u306B\u51FA\u54C1\u3057\u307E\u3057\u305F");
      } catch (e) {
        console.error(e);
        showNotification("\u51FA\u54C1\u306B\u5931\u6557\u3057\u307E\u3057\u305F");
      } finally {
        setUpdatingEffectId(null);
      }
    } else {
      setUpdatingEffectId(ef.id);
      try {
        await updateDoc(ef.ref, { forSale: false });
        await deleteDoc(doc(db, "artifacts", appId, "public", "data", "effect_market", `${user.uid}_${ef.id}`)).catch(() => null);
        showNotification("\u51FA\u54C1\u3092\u505C\u6B62\u3057\u307E\u3057\u305F");
      } catch (e) {
        console.error(e);
        showNotification("\u66F4\u65B0\u306B\u5931\u6557\u3057\u307E\u3057\u305F");
      } finally {
        setUpdatingEffectId(null);
      }
    }
  };
  const handleBuy = async (pack) => {
    if (profile?.isBanned) return showNotification("\u30A2\u30AB\u30A6\u30F3\u30C8\u304C\u5229\u7528\u505C\u6B62\u3055\u308C\u3066\u3044\u307E\u3059 \u{1F6AB}");
    if ((profile.wallet || 0) < pack.price) {
      showNotification("\u30B3\u30A4\u30F3\u304C\u8DB3\u308A\u307E\u305B\u3093");
      return;
    }
    if (pack.purchasedBy?.includes(user.uid) || pack.authorId === user.uid) {
      showNotification("\u65E2\u306B\u5165\u624B\u6E08\u307F\u3067\u3059");
      return;
    }
    setPurchasing(pack.id);
    try {
      await updateDoc(doc(db, "artifacts", appId, "public", "data", "users", user.uid), { wallet: increment(-pack.price) });
      await updateDoc(doc(db, "artifacts", appId, "public", "data", "users", pack.authorId), { wallet: increment(pack.price) });
      await updateDoc(doc(db, "artifacts", appId, "public", "data", "sticker_packs", pack.id), { purchasedBy: arrayUnion(user.uid) });
      showNotification("\u8CFC\u5165\u3057\u307E\u3057\u305F\uFF01");
    } catch (e) {
      console.error(e);
      showNotification("\u8CFC\u5165\u306B\u5931\u6557\u3057\u307E\u3057\u305F");
    } finally {
      setPurchasing(null);
    }
  };
  const handleApprove = async (packId, authorId, approve) => {
    try {
      await runTransaction(db, async (transaction) => {
        const packRef = doc(db, "artifacts", appId, "public", "data", "sticker_packs", packId);
        const packDoc = await transaction.get(packRef);
        if (!packDoc.exists()) throw "Pack does not exist";
        if (packDoc.data().status !== "pending") throw "Already processed";
        transaction.update(packRef, { status: approve ? "approved" : "rejected" });
        if (approve) {
          const userRef = doc(db, "artifacts", appId, "public", "data", "users", authorId);
          transaction.update(userRef, { wallet: increment(100) });
        }
      });
      showNotification(approve ? "\u627F\u8A8D\u3057\u3001\u5831\u916C\u3092\u4ED8\u4E0E\u3057\u307E\u3057\u305F" : "\u5374\u4E0B\u3057\u307E\u3057\u305F");
    } catch (e) {
      console.error(e);
      showNotification(e === "Already processed" ? "\u65E2\u306B\u51E6\u7406\u6E08\u307F\u306E\u7533\u8ACB\u3067\u3059" : "\u30A8\u30E9\u30FC\u304C\u767A\u751F\u3057\u307E\u3057\u305F");
    }
  };
  const executeBanToggle = async () => {
    if (!banTarget) return;
    try {
      await updateDoc(doc(db, "artifacts", appId, "public", "data", "users", banTarget.uid), { isBanned: !banTarget.isBanned });
      showNotification(banTarget.isBanned ? "\u5236\u9650\u3092\u89E3\u9664\u3057\u307E\u3057\u305F" : "\u30E6\u30FC\u30B6\u30FC\u3092\u5229\u7528\u505C\u6B62\u306B\u3057\u307E\u3057\u305F");
      setBanTarget(null);
    } catch (e) {
      showNotification("\u30A8\u30E9\u30FC\u304C\u767A\u751F\u3057\u307E\u3057\u305F");
    }
  };
  const handleGrantCoins = async () => {
    if (!banTarget || !grantAmount) return;
    const amount = parseInt(grantAmount, 10);
    if (isNaN(amount) || amount === 0) {
      showNotification("\u6709\u52B9\u306A\u91D1\u984D\u3092\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044");
      return;
    }
    try {
      await updateDoc(doc(db, "artifacts", appId, "public", "data", "users", banTarget.uid), { wallet: increment(amount) });
      showNotification(`${banTarget.name}\u306B ${amount} \u30B3\u30A4\u30F3\u3092\u4ED8\u4E0E\u3057\u307E\u3057\u305F`);
      setGrantAmount("");
      setBanTarget(null);
    } catch (e) {
      console.error(e);
      showNotification("\u30A8\u30E9\u30FC\u304C\u767A\u751F\u3057\u307E\u3057\u305F");
    }
  };
  const attemptAdminLogin = () => {
    if (adminPass === "admin123") {
      setAdminMode(true);
      showNotification("\u7BA1\u7406\u8005\u30E2\u30FC\u30C9");
    } else {
      showNotification("\u30D1\u30B9\u30EF\u30FC\u30C9\u304C\u9055\u3044\u307E\u3059");
    }
  };
  return /* @__PURE__ */ jsxs("div", { className: "flex flex-col h-full bg-white", children: [
    /* @__PURE__ */ jsxs("div", { className: "p-4 border-b flex items-center justify-between sticky top-0 bg-white z-10", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ jsx(ChevronLeft, { className: "w-6 h-6 cursor-pointer", onClick: () => setView("home") }),
        /* @__PURE__ */ jsx("h1", { className: "font-bold text-lg", children: "\u30B9\u30BF\u30F3\u30D7\u30B7\u30E7\u30C3\u30D7" })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 bg-yellow-100 px-3 py-1 rounded-full", children: [
        /* @__PURE__ */ jsx(Coins, { className: "w-4 h-4 text-yellow-600" }),
        /* @__PURE__ */ jsx("span", { className: "font-bold text-yellow-700", children: profile?.wallet || 0 })
      ] })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "flex border-b", children: [
      /* @__PURE__ */ jsx("button", { onClick: () => setActiveTab("shop"), className: `flex-1 py-3 text-sm font-bold ${activeTab === "shop" ? "border-b-2 border-black" : "text-gray-400"}`, children: "\u30B7\u30E7\u30C3\u30D7" }),
      /* @__PURE__ */ jsx("button", { onClick: () => setView("sticker-create"), className: "flex-1 py-3 text-sm font-bold text-blue-500 bg-blue-50", children: "\u3064\u304F\u308B (+100)" }),
      /* @__PURE__ */ jsx("button", { onClick: () => setActiveTab("admin"), className: `flex-1 py-3 text-sm font-bold ${activeTab === "admin" ? "border-b-2 border-black" : "text-gray-400"}`, children: "\u7BA1\u7406\u8005" })
    ] }),
    activeTab === "shop" && /* @__PURE__ */ jsxs("div", { className: "flex gap-2 p-2 bg-gray-50", children: [
      /* @__PURE__ */ jsx("button", { onClick: () => setActiveShopTab("stickers"), className: `flex-1 py-1 text-xs font-bold rounded-lg ${activeShopTab === "stickers" ? "bg-white shadow text-black" : "text-gray-500"}`, children: "\u30B9\u30BF\u30F3\u30D7" }),
      /* @__PURE__ */ jsx("button", { onClick: () => setActiveShopTab("effects"), className: `flex-1 py-1 text-xs font-bold rounded-lg ${activeShopTab === "effects" ? "bg-white shadow text-black" : "text-gray-500"}`, children: "\u30A8\u30D5\u30A7\u30AF\u30C8" })
    ] }),
    !adminMode && activeTab === "admin" && /* @__PURE__ */ jsxs("div", { className: "p-8 flex flex-col gap-4 items-center justify-center flex-1", children: [
      /* @__PURE__ */ jsx(ShieldAlert, { className: "w-16 h-16 text-gray-300" }),
      /* @__PURE__ */ jsx("h3", { className: "font-bold text-center mb-2", children: "\u7BA1\u7406\u8005\u30ED\u30B0\u30A4\u30F3" }),
      /* @__PURE__ */ jsx("input", { type: "password", value: adminPass, onChange: (e) => setAdminPass(e.target.value), className: "border p-3 rounded-xl w-full max-w-xs text-center", placeholder: "\u30D1\u30B9\u30EF\u30FC\u30C9\u3092\u5165\u529B" }),
      /* @__PURE__ */ jsx("button", { onClick: attemptAdminLogin, className: "bg-black text-white py-3 rounded-xl font-bold w-full max-w-xs shadow-lg", children: "\u30ED\u30B0\u30A4\u30F3" })
    ] }),
    adminMode && activeTab === "admin" && /* @__PURE__ */ jsxs("div", { className: "flex bg-gray-50 p-2 gap-2", children: [
      /* @__PURE__ */ jsx("button", { onClick: () => setAdminSubTab("stickers"), className: `flex-1 py-2 rounded-lg text-xs font-bold ${adminSubTab === "stickers" ? "bg-white shadow text-black" : "text-gray-500"}`, children: "\u30B9\u30BF\u30F3\u30D7\u627F\u8A8D" }),
      /* @__PURE__ */ jsx("button", { onClick: () => setAdminSubTab("users"), className: `flex-1 py-2 rounded-lg text-xs font-bold ${adminSubTab === "users" ? "bg-white shadow text-black" : "text-gray-500"}`, children: "\u30E6\u30FC\u30B6\u30FC\u7BA1\u7406" })
    ] }),
    activeTab === "shop" && activeShopTab === "effects" && /* @__PURE__ */ jsxs("div", { className: "flex-1 overflow-y-auto", children: [
      /* @__PURE__ */ jsx("div", { className: "p-4 pb-2", children: /* @__PURE__ */ jsxs("div", { className: "flex gap-2 p-2 bg-gray-50 rounded-2xl border", children: [
        /* @__PURE__ */ jsx("button", { onClick: () => setEffectsMode("market"), className: `flex-1 py-2 rounded-xl text-xs font-bold ${effectsMode === "market" ? "bg-white shadow text-black" : "text-gray-500"}`, children: "\u8CFC\u5165" }),
        /* @__PURE__ */ jsx("button", { onClick: () => setEffectsMode("manage"), className: `flex-1 py-2 rounded-xl text-xs font-bold ${effectsMode === "manage" ? "bg-white shadow text-black" : "text-gray-500"}`, children: "\u51FA\u54C1\u7BA1\u7406" })
      ] }) }),
      effectsMode === "market" && /* @__PURE__ */ jsxs("div", { className: "p-4 pt-2 space-y-6", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between mb-2", children: [
            /* @__PURE__ */ jsx("h3", { className: "text-sm font-black text-gray-800", children: "\u516C\u5F0F\u30A8\u30D5\u30A7\u30AF\u30C8" }),
            /* @__PURE__ */ jsx("span", { className: "text-[10px] font-bold text-gray-400", children: "\u8CFC\u5165\u3059\u308B\u3068\u901A\u8A71\u3067\u4F7F\u3048\u307E\u3059" })
          ] }),
          /* @__PURE__ */ jsx("div", { className: "space-y-4", children: effectsForSale.map((effect) => /* @__PURE__ */ jsxs("div", { className: "border rounded-2xl p-4 shadow-sm bg-white flex items-center gap-4", children: [
            /* @__PURE__ */ jsx("div", { className: "w-16 h-16 rounded-xl overflow-hidden bg-gray-100", children: /* @__PURE__ */ jsx("img", { src: effect.image, className: "w-full h-full object-cover" }) }),
            /* @__PURE__ */ jsxs("div", { className: "flex-1", children: [
              /* @__PURE__ */ jsx("h4", { className: "font-bold", children: effect.name }),
              /* @__PURE__ */ jsx("p", { className: "text-xs text-gray-500", children: effect.description })
            ] }),
            /* @__PURE__ */ jsx("button", { onClick: () => handleBuyEffect(effect), disabled: purchasing === effect.id, className: "bg-purple-500 text-white px-4 py-2 rounded-full font-bold text-xs shadow-md hover:bg-purple-600 disabled:bg-gray-300 min-w-[60px]", children: purchasing === effect.id ? /* @__PURE__ */ jsx(Loader2, { className: "w-4 h-4 animate-spin" }) : `\xA5${effect.price}` })
          ] }, effect.id)) })
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between mb-2", children: [
            /* @__PURE__ */ jsx("h3", { className: "text-sm font-black text-gray-800", children: "\u30E6\u30FC\u30B6\u30FC\u51FA\u54C1" }),
            /* @__PURE__ */ jsx("span", { className: "text-[10px] font-bold text-gray-400", children: "\u3042\u306A\u305F\u304C\u4F5C\u3063\u305F\u30A8\u30D5\u30A7\u30AF\u30C8\u3082\u51FA\u54C1\u3067\u304D\u307E\u3059" })
          ] }),
          visibleMarketEffects.length === 0 ? /* @__PURE__ */ jsx("div", { className: "text-center py-10 text-gray-400 text-sm border rounded-2xl bg-white", children: "\u51FA\u54C1\u4E2D\u306E\u30A8\u30D5\u30A7\u30AF\u30C8\u304C\u3042\u308A\u307E\u305B\u3093" }) : /* @__PURE__ */ jsx("div", { className: "space-y-4", children: visibleMarketEffects.map((effect) => {
            const seller = allUsers.find((u) => u.uid === effect.creatorId);
            const isMine = effect.creatorId === user.uid;
            return /* @__PURE__ */ jsxs("div", { className: "border rounded-2xl p-4 shadow-sm bg-white flex items-center gap-4", children: [
              /* @__PURE__ */ jsx("div", { className: "w-16 h-16 rounded-xl overflow-hidden bg-gray-100", children: /* @__PURE__ */ jsx("img", { src: effect.image, className: "w-full h-full object-cover" }) }),
              /* @__PURE__ */ jsxs("div", { className: "flex-1 min-w-0", children: [
                /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
                  /* @__PURE__ */ jsx("h4", { className: "font-bold truncate", children: effect.name }),
                  isMine && /* @__PURE__ */ jsx("span", { className: "text-[10px] font-bold bg-green-100 text-green-700 px-2 py-0.5 rounded-full", children: "\u81EA\u5206\u306E\u51FA\u54C1" })
                ] }),
                /* @__PURE__ */ jsxs("p", { className: "text-xs text-gray-500 truncate", children: [
                  "\u51FA\u54C1\u8005: ",
                  seller?.name || effect.creatorId
                ] }),
                /* @__PURE__ */ jsxs("p", { className: "text-[10px] text-gray-400", children: [
                  "\u8CA9\u58F2\u6570: ",
                  effect.soldCount || 0
                ] })
              ] }),
              /* @__PURE__ */ jsx(
                "button",
                {
                  onClick: () => handleBuyMarketEffect(effect),
                  disabled: isMine || purchasing === (effect._key || effect.id),
                  className: "bg-green-500 text-white px-4 py-2 rounded-full font-bold text-xs shadow-md hover:bg-green-600 disabled:bg-gray-300 min-w-[60px]",
                  children: purchasing === (effect._key || effect.id) ? /* @__PURE__ */ jsx(Loader2, { className: "w-4 h-4 animate-spin" }) : `\xA5${effect.price || 0}`
                }
              )
            ] }, effect._key || effect.id);
          }) })
        ] })
      ] }),
      effectsMode === "manage" && /* @__PURE__ */ jsxs("div", { className: "p-4 space-y-4", children: [
        /* @__PURE__ */ jsxs("div", { className: "bg-gray-50 border rounded-2xl p-4", children: [
          /* @__PURE__ */ jsx("div", { className: "font-black text-gray-800 text-sm mb-1", children: "\u81EA\u5206\u306E\u30A8\u30D5\u30A7\u30AF\u30C8\u3092\u51FA\u54C1" }),
          /* @__PURE__ */ jsx("p", { className: "text-xs text-gray-600", children: "\u81EA\u5206\u3067\u4F5C\u3063\u305F\u30A8\u30D5\u30A7\u30AF\u30C8\u306F\u3001\u4FA1\u683C\u3092\u8A2D\u5B9A\u3057\u3066\u30B7\u30E7\u30C3\u30D7\u3067\u8CA9\u58F2\u3067\u304D\u307E\u3059\u3002" }),
          /* @__PURE__ */ jsx("p", { className: "text-[10px] text-gray-400 mt-2", children: "\u203B\u8CFC\u5165\u3057\u305F\u30A8\u30D5\u30A7\u30AF\u30C8\u306F\u518D\u8CA9\u58F2\u3067\u304D\u307E\u305B\u3093" })
        ] }),
        myEffects.length === 0 ? /* @__PURE__ */ jsx("div", { className: "text-center py-10 text-gray-400 text-sm border rounded-2xl bg-white", children: "\u30A8\u30D5\u30A7\u30AF\u30C8\u304C\u3042\u308A\u307E\u305B\u3093" }) : /* @__PURE__ */ jsx("div", { className: "space-y-3", children: myEffects.map((ef) => {
          const isSelling = !!ef.forSale;
          const canSell = canSellMyEffect(ef);
          return /* @__PURE__ */ jsxs("div", { className: "border rounded-2xl p-4 bg-white shadow-sm", children: [
            /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-4", children: [
              /* @__PURE__ */ jsx("div", { className: "w-16 h-16 rounded-xl overflow-hidden bg-gray-100", children: /* @__PURE__ */ jsx("img", { src: ef.image, className: "w-full h-full object-cover" }) }),
              /* @__PURE__ */ jsxs("div", { className: "flex-1 min-w-0", children: [
                /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
                  /* @__PURE__ */ jsx("div", { className: "font-bold truncate", children: ef.name }),
                  isSelling && /* @__PURE__ */ jsx("span", { className: "text-[10px] font-bold bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full", children: "\u51FA\u54C1\u4E2D" }),
                  !canSell && /* @__PURE__ */ jsx("span", { className: "text-[10px] font-bold bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full", children: "\u8CFC\u5165\u54C1" })
                ] }),
                /* @__PURE__ */ jsxs("div", { className: "text-[10px] text-gray-400", children: [
                  "\u8CA9\u58F2\u6570: ",
                  ef.soldCount || 0
                ] })
              ] })
            ] }),
            /* @__PURE__ */ jsxs("div", { className: "mt-4 flex items-center gap-2", children: [
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: "number",
                  min: 1,
                  step: 1,
                  value: priceDrafts[ef.id] || "",
                  disabled: !canSell || updatingEffectId === ef.id,
                  onChange: (e) => setPriceDrafts((prev) => ({ ...prev, [ef.id]: e.target.value })),
                  className: "flex-1 border p-3 rounded-xl text-center font-bold outline-none focus:border-purple-500 disabled:bg-gray-50",
                  placeholder: "\u4FA1\u683C"
                }
              ),
              /* @__PURE__ */ jsx(
                "button",
                {
                  onClick: () => saveMyEffectPrice(ef),
                  disabled: !canSell || updatingEffectId === ef.id,
                  className: "px-4 py-3 rounded-xl font-bold text-xs bg-gray-900 text-white disabled:bg-gray-300",
                  children: updatingEffectId === ef.id ? /* @__PURE__ */ jsx(Loader2, { className: "w-4 h-4 animate-spin" }) : "\u4FDD\u5B58"
                }
              )
            ] }),
            /* @__PURE__ */ jsx("div", { className: "mt-2", children: /* @__PURE__ */ jsx(
              "button",
              {
                onClick: () => toggleMyEffectSale(ef, !isSelling),
                disabled: !canSell || updatingEffectId === ef.id,
                className: `w-full py-3 rounded-xl font-bold text-xs shadow-sm disabled:bg-gray-300 ${isSelling ? "bg-red-500 text-white hover:bg-red-600" : "bg-green-500 text-white hover:bg-green-600"}`,
                children: isSelling ? "\u51FA\u54C1\u3092\u505C\u6B62\u3059\u308B" : "\u30B7\u30E7\u30C3\u30D7\u3067\u8CA9\u58F2\u3059\u308B"
              }
            ) })
          ] }, ef.id);
        }) })
      ] })
    ] }),
    activeTab === "shop" && activeShopTab === "stickers" && /* @__PURE__ */ jsxs("div", { className: "flex-1 overflow-y-auto p-4 space-y-4", children: [
      packs.length === 0 && /* @__PURE__ */ jsx("div", { className: "text-center py-10 text-gray-400", children: "\u30B9\u30BF\u30F3\u30D7\u304C\u3042\u308A\u307E\u305B\u3093" }),
      packs.map((pack) => {
        const isOwned = pack.purchasedBy?.includes(user.uid) || pack.authorId === user.uid;
        return /* @__PURE__ */ jsxs("div", { className: "border rounded-2xl p-4 shadow-sm bg-white", children: [
          /* @__PURE__ */ jsxs("div", { className: "flex justify-between items-start mb-2", children: [
            /* @__PURE__ */ jsxs("div", { className: "flex-1", children: [
              /* @__PURE__ */ jsx("h3", { className: "font-bold text-lg", children: pack.name }),
              /* @__PURE__ */ jsxs("p", { className: "text-xs text-gray-500 font-bold mb-1", children: [
                "\u4F5C: ",
                pack.authorName || "\u4E0D\u660E"
              ] }),
              pack.description && /* @__PURE__ */ jsx("p", { className: "text-xs text-gray-400 bg-gray-50 p-2 rounded-lg mb-2", children: pack.description })
            ] }),
            !isOwned && activeTab === "shop" && /* @__PURE__ */ jsx("button", { onClick: () => handleBuy(pack), disabled: purchasing === pack.id, className: "bg-green-500 text-white px-4 py-2 rounded-full font-bold text-xs shadow-md hover:bg-green-600 disabled:bg-gray-300 shrink-0 ml-2", children: purchasing === pack.id ? /* @__PURE__ */ jsx(Loader2, { className: "w-4 h-4 animate-spin" }) : `\xA5${pack.price}` }),
            isOwned && activeTab === "shop" && /* @__PURE__ */ jsx("span", { className: "bg-gray-100 text-gray-500 px-3 py-1 rounded-full text-xs font-bold shrink-0 ml-2", children: "\u5165\u624B\u6E08\u307F" })
          ] }),
          /* @__PURE__ */ jsx("div", { className: "flex gap-2 overflow-x-auto pb-2 scrollbar-hide", children: pack.stickers.map((s, i) => /* @__PURE__ */ jsxs("div", { className: "relative flex-shrink-0", children: [
            /* @__PURE__ */ jsx(
              "img",
              {
                src: typeof s === "string" ? s : s.image,
                className: "w-20 h-20 object-contain bg-gray-50 rounded-lg border"
              }
            ),
            typeof s !== "string" && s.audio && /* @__PURE__ */ jsx("div", { className: "absolute top-1 right-1 bg-green-500 w-2 h-2 rounded-full border border-white" })
          ] }, i)) })
        ] }, pack.id);
      })
    ] }),
    adminMode && activeTab === "admin" && adminSubTab === "stickers" && /* @__PURE__ */ jsxs("div", { className: "flex-1 overflow-y-auto p-4 space-y-4", children: [
      packs.length === 0 && /* @__PURE__ */ jsx("div", { className: "text-center py-10 text-gray-400", children: "\u7533\u8ACB\u4E2D\u306E\u30B9\u30BF\u30F3\u30D7\u306F\u3042\u308A\u307E\u305B\u3093" }),
      packs.map((pack) => /* @__PURE__ */ jsxs("div", { className: "border rounded-2xl p-4 shadow-sm bg-white", children: [
        /* @__PURE__ */ jsx("div", { className: "flex justify-between items-start mb-2", children: /* @__PURE__ */ jsxs("div", { className: "flex-1", children: [
          /* @__PURE__ */ jsx("h3", { className: "font-bold text-lg", children: pack.name }),
          /* @__PURE__ */ jsxs("p", { className: "text-xs text-gray-500 font-bold mb-1", children: [
            "\u4F5C: ",
            pack.authorName || "\u4E0D\u660E"
          ] })
        ] }) }),
        /* @__PURE__ */ jsx("div", { className: "grid grid-cols-4 gap-2 mt-2", children: pack.stickers.map((s, i) => /* @__PURE__ */ jsx("img", { src: typeof s === "string" ? s : s.image, className: "w-full aspect-square object-contain bg-gray-50 rounded-lg border" }, i)) }),
        /* @__PURE__ */ jsxs("div", { className: "flex gap-2 mt-4 pt-2 border-t", children: [
          /* @__PURE__ */ jsx("button", { onClick: () => handleApprove(pack.id, pack.authorId, true), className: "flex-1 py-2 bg-blue-500 text-white rounded-lg font-bold text-xs", children: "\u627F\u8A8D (+100\u30B3\u30A4\u30F3)" }),
          /* @__PURE__ */ jsx("button", { onClick: () => handleApprove(pack.id, pack.authorId, false), className: "flex-1 py-2 bg-red-500 text-white rounded-lg font-bold text-xs", children: "\u62D2\u5426" })
        ] })
      ] }, pack.id))
    ] }),
    adminMode && activeTab === "admin" && adminSubTab === "users" && /* @__PURE__ */ jsx("div", { className: "flex-1 overflow-y-auto p-4 space-y-2", children: allUsers.map((u) => /* @__PURE__ */ jsxs("div", { className: `flex items-center gap-3 p-3 rounded-xl border ${u.isBanned ? "bg-red-50 border-red-200" : "bg-white"}`, children: [
      /* @__PURE__ */ jsx("img", { src: u.avatar, className: "w-10 h-10 rounded-full border" }),
      /* @__PURE__ */ jsxs("div", { className: "flex-1 min-w-0", children: [
        /* @__PURE__ */ jsx("div", { className: "font-bold text-sm truncate", children: u.name }),
        /* @__PURE__ */ jsx("div", { className: "text-xs text-gray-400 font-mono", children: u.id })
      ] }),
      /* @__PURE__ */ jsx("button", { onClick: async () => {
        try {
          await addDoc(collection(db, "artifacts", appId, "public", "data", "minigame_invites"), {
            toUid: u.uid,
            fromUid: user.uid,
            gameType: "shooting",
            durationSec: 60,
            status: "pending",
            createdAt: serverTimestamp()
          });
          showNotification(`${u.name} にミニゲーム通知を送りました`);
        } catch (e) {
          console.error(e);
          showNotification("通知の送信に失敗しました");
        }
      }, className: "px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-green-500 hover:bg-green-600", children: "ミニゲーム" }),
      /* @__PURE__ */ jsx("button", { onClick: () => setBanTarget(u), className: `px-3 py-1.5 rounded-lg text-xs font-bold text-white ${u.isBanned ? "bg-gray-500" : "bg-red-500"}`, children: "\u7BA1\u7406" })
    ] }, u.uid)) }),
    banTarget && /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-[600] bg-black/60 flex items-center justify-center p-6 backdrop-blur-sm", children: /* @__PURE__ */ jsxs("div", { className: "bg-white w-full max-w-sm rounded-3xl p-6 shadow-2xl overflow-y-auto max-h-[80vh]", children: [
      /* @__PURE__ */ jsxs("h3", { className: "font-bold text-lg mb-1 text-center text-gray-900", children: [
        "\u30E6\u30FC\u30B6\u30FC\u7BA1\u7406: ",
        banTarget.name
      ] }),
      /* @__PURE__ */ jsx("p", { className: "text-center text-gray-400 text-xs mb-6 font-mono", children: banTarget.id }),
      /* @__PURE__ */ jsxs("div", { className: "mb-6 pb-6 border-b", children: [
        /* @__PURE__ */ jsx("h4", { className: "font-bold text-sm text-gray-700 mb-2", children: "\u5229\u7528\u5236\u9650" }),
        /* @__PURE__ */ jsx("p", { className: "text-sm text-gray-600 mb-3", children: banTarget.isBanned ? "\u73FE\u5728\u306F\u505C\u6B62\u4E2D\u3067\u3059\u3002\u89E3\u9664\u3057\u307E\u3059\u304B\uFF1F" : "\u73FE\u5728\u5229\u7528\u53EF\u80FD\u3067\u3059\u3002\u505C\u6B62\u3057\u307E\u3059\u304B\uFF1F" }),
        /* @__PURE__ */ jsx("button", { onClick: executeBanToggle, className: `w-full py-3 font-bold rounded-2xl text-white transition-colors ${banTarget.isBanned ? "bg-blue-500 hover:bg-blue-600" : "bg-red-500 hover:bg-red-600"}`, children: banTarget.isBanned ? "\u5236\u9650\u3092\u89E3\u9664\u3059\u308B" : "\u30A2\u30AB\u30A6\u30F3\u30C8\u3092\u505C\u6B62\u3059\u308B" })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "mb-6", children: [
        /* @__PURE__ */ jsx("h4", { className: "font-bold text-sm text-gray-700 mb-2", children: "\u30B3\u30A4\u30F3\u64CD\u4F5C" }),
        /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between bg-yellow-50 p-3 rounded-xl mb-3", children: [
          /* @__PURE__ */ jsx("span", { className: "text-xs font-bold text-yellow-800", children: "\u73FE\u5728\u306E\u6240\u6301\u30B3\u30A4\u30F3" }),
          /* @__PURE__ */ jsx("span", { className: "text-lg font-bold text-yellow-600", children: banTarget.wallet || 0 })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "flex gap-2", children: [
          /* @__PURE__ */ jsx("input", { type: "number", placeholder: "\u91D1\u984D (-\u3067\u6CA1\u53CE)", className: "flex-1 border p-3 rounded-xl text-center font-bold outline-none focus:border-yellow-500", value: grantAmount, onChange: (e) => setGrantAmount(e.target.value) }),
          /* @__PURE__ */ jsx("button", { onClick: handleGrantCoins, className: "bg-yellow-500 text-white font-bold px-6 rounded-xl hover:bg-yellow-600 shadow-md", children: "\u4ED8\u4E0E" })
        ] }),
        /* @__PURE__ */ jsx("p", { className: "text-[10px] text-gray-400 mt-2 text-center", children: "\u203B\u30DE\u30A4\u30CA\u30B9\u306E\u5024\u3092\u5165\u529B\u3059\u308B\u3068\u6E1B\u7B97\u3055\u308C\u307E\u3059" })
      ] }),
      /* @__PURE__ */ jsx("button", { onClick: () => {
        setBanTarget(null);
        setGrantAmount("");
      }, className: "w-full py-3 bg-gray-100 hover:bg-gray-200 font-bold rounded-2xl text-gray-600 transition-colors", children: "\u9589\u3058\u308B" })
    ] }) })
  ] });
};

/* =========================
   LIVE配信（P2P WebRTC）追加
   - サーバー不要の簡易シグナリング（オファー/アンサーのコピペ方式）
   - 1対1のライブ配信/通話を想定（複数視聴や大規模配信にはSFU等が必要）
   ========================= */
/* =========================
   LIVE配信（WebRTC + Firestore シグナリング / public data path 修正版）
   - 1人(Host)が開催したルームに複数人(Viewer)が参加して視聴できる
   - 構成：Hostが各Viewerと個別にP2P接続（メッシュ）
     ※少人数向け。大量視聴はSFU(例: mediasoup/LiveKit)が必要
   - 既存UI/機能には触れず、LIVEモーダルのみ拡張
   ========================= */
function LiveStreamModal({ open, onClose, user }) {
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const modalRef = useRef(null);

  const localStreamRef = useRef(null);
  const screenStreamRef = useRef(null);

  // Host: viewerUid -> { pc, dc, unsubs: [...] }
  const hostPeersRef = useRef(new Map());
  const roomUnsubsRef = useRef([]);

  // Viewer:
  const viewerPcRef = useRef(null);
  const viewerDcRef = useRef(null);
  const viewerUnsubsRef = useRef([]);

  const [role, setRole] = useState("host"); // host | viewer
  const [status, setStatus] = useState("idle"); // idle | ready | connecting | connected | ended | error
  const [error, setError] = useState(null);

  const [roomId, setRoomId] = useState("");
  const [joinRoomId, setJoinRoomId] = useState("");

  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [paused, setPaused] = useState(false);
  const [screenOn, setScreenOn] = useState(false);

  const [chatText, setChatText] = useState("");
  const [chatLog, setChatLog] = useState([]);
  const [flowComments, setFlowComments] = useState([]);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const uid = user?.uid || auth.currentUser?.uid || null;

  const rtcConfig = useMemo(() => ({
    iceServers: [
      { urls: "stun:stun.l.google.com:19302" },
      { urls: "stun:stun1.l.google.com:19302" }
    ]
  }), []);

  const pushChat = useCallback((who, text) => {
    const msg = { id: `${Date.now()}_${Math.random()}`, who, text, ts: Date.now() };
    setChatLog((prev) => [...prev, msg]);
    setFlowComments((prev) => [...prev, { ...msg, x: Math.random() * 60 + 10 }]);
    // 自動で消す
    setTimeout(() => {
      setFlowComments((prev) => prev.filter((x) => x.id !== msg.id));
    }, 8000);
  }, []);

  const attachLocalPreview = useCallback(() => {
    if (localVideoRef.current && localStreamRef.current) {
      localVideoRef.current.srcObject = localStreamRef.current;
    }
  }, []);

  const attachRemote = useCallback((stream) => {
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = stream;
    }
  }, []);

  const stopTracks = (stream) => {
    try {
      stream?.getTracks?.().forEach((t) => t.stop());
    } catch (e) {
    }
  };

  const cleanupHostPeers = useCallback(async () => {
    for (const [viewerUid, peer] of hostPeersRef.current.entries()) {
      try { peer.unsubs?.forEach((u) => u && u()); } catch (e) {}
      try { peer.dc?.close?.(); } catch (e) {}
      try { peer.pc?.close?.(); } catch (e) {}
    }
    hostPeersRef.current.clear();
  }, []);

  const cleanupViewer = useCallback(async () => {
    try { viewerUnsubsRef.current.forEach((u) => u && u()); } catch (e) {}
    viewerUnsubsRef.current = [];
    try { viewerDcRef.current?.close?.(); } catch (e) {}
    viewerDcRef.current = null;
    try { viewerPcRef.current?.close?.(); } catch (e) {}
    viewerPcRef.current = null;
  }, []);

  const cleanupRoomUnsubs = useCallback(() => {
    try { roomUnsubsRef.current.forEach((u) => u && u()); } catch (e) {}
    roomUnsubsRef.current = [];
  }, []);

  const fullCleanup = useCallback(async () => {
    cleanupRoomUnsubs();
    await cleanupHostPeers();
    await cleanupViewer();
    try { stopScreenAudio(screenStreamRef.current); } catch (e) {}
    stopTracks(screenStreamRef.current);
    screenStreamRef.current = null;
    stopTracks(localStreamRef.current);
    localStreamRef.current = null;
    setScreenOn(false);
    setStatus("ended");
  }, [cleanupHostPeers, cleanupRoomUnsubs, cleanupViewer]);

  const makeFallbackStream = useCallback(() => {
    try {
      if (typeof document !== "undefined" && document.createElement) {
        const canvas = document.createElement("canvas");
        canvas.width = 640;
        canvas.height = 360;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.fillStyle = "#240000";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.fillStyle = "#ffffff";
          ctx.font = "bold 28px sans-serif";
          ctx.fillText("LIVE", 28, 56);
          ctx.font = "18px sans-serif";
          ctx.fillText("カメラを使用できません", 28, 92);
        }
        if (canvas.captureStream) return canvas.captureStream(10);
      }
    } catch (e) {}
    try { return new MediaStream(); } catch (e) { return null; }
  }, []);

  const ensureLocalStream = useCallback(async () => {
    if (localStreamRef.current) return localStreamRef.current;
    setError(null);

    let s = null;
    try {
      if (!navigator?.mediaDevices?.getUserMedia) {
        throw new Error("このブラウザではカメラ/マイクを取得できません。HTTPSで開いてください。");
      }
      s = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
    } catch (e1) {
      try {
        if (navigator?.mediaDevices?.getUserMedia) {
          s = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
          setError("マイクなしで配信を開始しました。" + (e1?.message ? `（${e1.message}）` : ""));
        }
      } catch (e2) {
        s = makeFallbackStream();
        setError("カメラを取得できなかったため、仮の画面で配信を開始します。ブラウザのカメラ許可を確認してください。" + (e2?.message ? `（${e2.message}）` : ""));
      }
    }

    if (!s) {
      setError("配信用の映像を作成できませんでした。ブラウザを更新して再度お試しください。");
      setStatus("error");
      throw new Error("No local stream available");
    }

    localStreamRef.current = s;
    try { s.getAudioTracks?.().forEach((t) => t.enabled = !!micOn); } catch (e) {}
    try { s.getVideoTracks?.().forEach((t) => t.enabled = !!camOn && !paused); } catch (e) {}
    attachLocalPreview();
    return s;
  }, [attachLocalPreview, makeFallbackStream, micOn, camOn, paused]);

  // ---- Host: room create / manage
  const createRoom = useCallback(async () => {
    if (!uid) {
      setError("ログイン状態が確認できません（uidがありません）");
      setStatus("error");
      return;
    }
    if (typeof RTCPeerConnection === "undefined") {
      setError("このブラウザでは配信機能（WebRTC）が使えません。Chrome / Edge / Safari の最新版で開いてください。");
      setStatus("error");
      return;
    }
    setStatus("connecting");
    await ensureLocalStream();

    try {
      // ルーム作成
      const roomDocRef = doc(collection(db, "artifacts", appId, "public", "data", "liveRooms"));
      const rid = roomDocRef.id;
      setRoomId(rid);

      await setDoc(roomDocRef, {
        hostUid: uid,
        createdAt: serverTimestamp(),
        status: "open"
      });

      // Viewer一覧監視（参加したら個別に接続作成）
      const viewersColRef = collection(db, "artifacts", appId, "public", "data", "liveRooms", rid, "viewers");
      const unsubViewers = onSnapshot(viewersColRef, async (snap) => {
        for (const ch of snap.docChanges()) {
          if (ch.type === "added") {
            const vUid = ch.doc.id;
            if (vUid === uid) continue;
            if (hostPeersRef.current.has(vUid)) continue;
            try {
              await hostConnectViewer({ rid, viewerUid: vUid });
            } catch (e) {
              setError("Viewer接続エラー: " + (e?.message || String(e)));
              setStatus("error");
            }
          }
          if (ch.type === "removed") {
            const vUid = ch.doc.id;
            const peer = hostPeersRef.current.get(vUid);
            if (peer) {
              try { peer.unsubs?.forEach((u) => u && u()); } catch (e) {}
              try { peer.dc?.close?.(); } catch (e) {}
              try { peer.pc?.close?.(); } catch (e) {}
              hostPeersRef.current.delete(vUid);
            }
          }
        }
      }, (e) => {
        setError("配信ルーム監視エラー: " + (e?.message || String(e)));
        setStatus("error");
      });

      roomUnsubsRef.current.push(unsubViewers);
      setStatus("connected");
    } catch (e) {
      setError(e?.message || String(e));
      setStatus("error");
    }
  }, [db, ensureLocalStream, uid]);

  const hostConnectViewer = useCallback(async ({ rid, viewerUid }) => {
    const pc = new RTCPeerConnection(rtcConfig);
    const peer = { pc, dc: null, unsubs: [] };
    hostPeersRef.current.set(viewerUid, peer);

    // local tracks
    const s = localStreamRef.current;
    if (s) {
      s.getTracks().forEach((t) => pc.addTrack(t, s));
    }

    // DataChannel（チャット用）
    const dc = pc.createDataChannel("chat");
    peer.dc = dc;

    dc.onopen = () => {
      pushChat("system", `Viewer(${viewerUid.slice(0, 6)}) が接続しました`);
    };
    dc.onmessage = (ev) => {
      const txt = String(ev.data || "");
      pushChat(`viewer:${viewerUid.slice(0, 6)}`, txt);
      // 受け取ったコメントは他Viewerにも中継（便利機能：全員に見える）
      for (const [k, p] of hostPeersRef.current.entries()) {
        if (k !== viewerUid && p?.dc?.readyState === "open") {
          try { p.dc.send(txt); } catch (e) {}
        }
      }
    };
    dc.onclose = () => {
      pushChat("system", `Viewer(${viewerUid.slice(0, 6)}) が切断しました`);
    };

    // Firestore signaling doc:
    const connDocRef = doc(db, "artifacts", appId, "public", "data", "liveRooms", rid, "connections", viewerUid);
    const hostCandCol = collection(db, "artifacts", appId, "public", "data", "liveRooms", rid, "connections", viewerUid, "hostCandidates");
    const viewerCandCol = collection(db, "artifacts", appId, "public", "data", "liveRooms", rid, "connections", viewerUid, "viewerCandidates");

    // ICE candidates (host -> hostCandidates)
    pc.onicecandidate = async (event) => {
      if (event.candidate) {
        try {
          await addDoc(hostCandCol, event.candidate.toJSON());
        } catch (e) {
        }
      }
    };

    // Offer
    const offer = await pc.createOffer({ offerToReceiveVideo: true, offerToReceiveAudio: true });
    await pc.setLocalDescription(offer);
    await setDoc(connDocRef, {
      createdAt: serverTimestamp(),
      viewerUid,
      offer: {
        type: offer.type,
        sdp: offer.sdp
      }
    }, { merge: true });

    // Watch for answer
    const unsubAnswer = onSnapshot(connDocRef, async (snap) => {
      const data = snap.data();
      if (!data) return;
      if (data.answer && !pc.currentRemoteDescription) {
        try {
          await pc.setRemoteDescription(new RTCSessionDescription(data.answer));
        } catch (e) {
        }
      }
    }, (e) => {
      setError("アンサー監視エラー: " + (e?.message || String(e)));
    });
    peer.unsubs.push(unsubAnswer);

    // Watch viewer ICE candidates
    const unsubViewerCands = onSnapshot(viewerCandCol, (snap) => {
      snap.docChanges().forEach(async (ch) => {
        if (ch.type === "added") {
          try {
            await pc.addIceCandidate(new RTCIceCandidate(ch.doc.data()));
          } catch (e) {
          }
        }
      });
    }, (e) => {
      setError("Viewer ICE監視エラー: " + (e?.message || String(e)));
    });
    peer.unsubs.push(unsubViewerCands);

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "failed" || pc.connectionState === "disconnected" || pc.connectionState === "closed") {
        // cleanup peer
        const p = hostPeersRef.current.get(viewerUid);
        if (p) {
          try { p.unsubs?.forEach((u) => u && u()); } catch (e) {}
          try { p.dc?.close?.(); } catch (e) {}
          try { p.pc?.close?.(); } catch (e) {}
          hostPeersRef.current.delete(viewerUid);
        }
      }
    };
  }, [db, pushChat, rtcConfig]);

  // ---- Viewer: join room
  const joinRoom = useCallback(async () => {
    if (!uid) {
      setError("ログイン状態が確認できません（uidがありません）");
      setStatus("error");
      return;
    }
    const rid = (joinRoomId || "").trim();
    if (!rid) {
      setError("ルームIDを入力してください");
      setStatus("error");
      return;
    }
    if (typeof RTCPeerConnection === "undefined") {
      setError("このブラウザでは視聴機能（WebRTC）が使えません。Chrome / Edge / Safari の最新版で開いてください。");
      setStatus("error");
      return;
    }
    setStatus("connecting");
    setError(null);

    try {
      const roomDocRef = doc(db, "artifacts", appId, "public", "data", "liveRooms", rid);
      const roomSnap = await getDoc(roomDocRef);
      if (!roomSnap.exists()) {
        setError("ルームが見つかりません");
        setStatus("error");
        return;
      }

      // Viewer登録
      await setDoc(doc(db, "artifacts", appId, "public", "data", "liveRooms", rid, "viewers", uid), {
        joinedAt: serverTimestamp()
      }, { merge: true });

      // Connection doc path (viewer uid)
      const connDocRef = doc(db, "artifacts", appId, "public", "data", "liveRooms", rid, "connections", uid);
      const hostCandCol = collection(db, "artifacts", appId, "public", "data", "liveRooms", rid, "connections", uid, "hostCandidates");
      const viewerCandCol = collection(db, "artifacts", appId, "public", "data", "liveRooms", rid, "connections", uid, "viewerCandidates");

      // Create PC
      const pc = new RTCPeerConnection(rtcConfig);
      viewerPcRef.current = pc;

      const remoteStream = typeof MediaStream !== "undefined" ? new MediaStream() : null;
      if (remoteStream) attachRemote(remoteStream);

      pc.ontrack = (event) => {
        if (!remoteStream) return;
        event.streams[0]?.getTracks?.().forEach((t) => {
          try { remoteStream.addTrack(t); } catch (e) {}
        });
      };

      pc.ondatachannel = (event) => {
        viewerDcRef.current = event.channel;
        event.channel.onmessage = (ev) => {
          pushChat("host", String(ev.data || ""));
        };
      };

      pc.onicecandidate = async (event) => {
        if (event.candidate) {
          try {
            await addDoc(viewerCandCol, event.candidate.toJSON());
          } catch (e) {
          }
        }
      };

      // Listen offer -> answer
      const unsubConn = onSnapshot(connDocRef, async (snap) => {
        const data = snap.data();
        if (!data) return;
        if (data.offer && !pc.currentRemoteDescription) {
          try {
            await pc.setRemoteDescription(new RTCSessionDescription(data.offer));
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            await setDoc(connDocRef, {
              answer: { type: answer.type, sdp: answer.sdp }
            }, { merge: true });
          } catch (e) {
          }
        }
      }, (e) => {
        setError("接続情報の取得エラー: " + (e?.message || String(e)));
        setStatus("error");
      });
      viewerUnsubsRef.current.push(unsubConn);

      // Listen host ICE
      const unsubHostCands = onSnapshot(hostCandCol, (snap) => {
        snap.docChanges().forEach(async (ch) => {
          if (ch.type === "added") {
            try {
              await pc.addIceCandidate(new RTCIceCandidate(ch.doc.data()));
            } catch (e) {
            }
          }
        });
      }, (e) => {
        setError("Host ICE取得エラー: " + (e?.message || String(e)));
        setStatus("error");
      });
      viewerUnsubsRef.current.push(unsubHostCands);

      setRoomId(rid);
      setStatus("connected");
    } catch (e) {
      setError(e?.message || String(e));
      setStatus("error");
    }
  }, [attachRemote, db, joinRoomId, pushChat, rtcConfig, uid]);

  // ---- Controls
  const toggleMic = useCallback(() => {
    setMicOn((v) => {
      const nv = !v;
      try {
        localStreamRef.current?.getAudioTracks?.().forEach((t) => t.enabled = nv);
      } catch (e) {}
      return nv;
    });
  }, []);

  const toggleCam = useCallback(() => {
    setCamOn((v) => {
      const nv = !v;
      try {
        localStreamRef.current?.getVideoTracks?.().forEach((t) => t.enabled = nv && !paused);
      } catch (e) {}
      return nv;
    });
  }, [paused]);

  const togglePause = useCallback(() => {
    setPaused((v) => {
      const nv = !v;
      try {
        localStreamRef.current?.getVideoTracks?.().forEach((t) => t.enabled = camOn && !nv);
      } catch (e) {}
      return nv;
    });
  }, [camOn]);

  const toggleScreen = useCallback(async () => {
    // Host only
    if (role !== "host") return;
    if (!screenOn) {
      try {
        if (!navigator?.mediaDevices?.getDisplayMedia) throw new Error("このブラウザでは画面共有が使えません。");
        const ss = await requestScreen();
        screenStreamRef.current = ss;
        setScreenOn(true);

        // replace video track for all host peers
        const screenTrack = ss.getVideoTracks()[0];
        const oldTrack = localStreamRef.current?.getVideoTracks?.()[0] || null;

        for (const [, peer] of hostPeersRef.current.entries()) {
          try {
            const sender = peer.pc.getSenders().find((s) => s.track && s.track.kind === "video");
            if (sender) await sender.replaceTrack(screenTrack);
          } catch (e) {}
        }

        // 動画の音も配信する（マイクとまぜて音声トラックを差し替える）
        await startScreenAudio(ss, localStreamRef.current, () => Array.from(hostPeersRef.current.values()).map((p) => p.pc));

        // local preview also switches to screen to avoid confusion
        if (localVideoRef.current) {
          const previewStream = new MediaStream();
          previewStream.addTrack(screenTrack);
          const audioTrack = localStreamRef.current?.getAudioTracks?.()[0];
          if (audioTrack) previewStream.addTrack(audioTrack);
          localVideoRef.current.srcObject = previewStream;
        }

        screenTrack.onended = async () => {
          // back to camera
          try { await stopScreenAudio(screenStreamRef.current); } catch (e) {}
          try { stopTracks(screenStreamRef.current); } catch (e) {}
          screenStreamRef.current = null;
          setScreenOn(false);
          attachLocalPreview();
          if (oldTrack) {
            for (const [, peer] of hostPeersRef.current.entries()) {
              try {
                const sender = peer.pc.getSenders().find((s) => s.track && s.track.kind === "video");
                if (sender) await sender.replaceTrack(oldTrack);
              } catch (e) {}
            }
          }
        };
      } catch (e) {
        setError(e?.message || String(e));
      }
    } else {
      // stop screen share
      try { await stopScreenAudio(screenStreamRef.current); } catch (e) {}
      try { stopTracks(screenStreamRef.current); } catch (e) {}
      screenStreamRef.current = null;
      setScreenOn(false);
      attachLocalPreview();

      // replace back to camera track
      const camTrack = localStreamRef.current?.getVideoTracks?.()[0] || null;
      if (camTrack) {
        for (const [, peer] of hostPeersRef.current.entries()) {
          try {
            const sender = peer.pc.getSenders().find((s) => s.track && s.track.kind === "video");
            if (sender) await sender.replaceTrack(camTrack);
          } catch (e) {}
        }
      }
    }
  }, [attachLocalPreview, role, screenOn]);

  const sendChat = useCallback(() => {
    const txt = (chatText || "").trim();
    if (!txt) return;
    setChatText("");

    if (role === "host") {
      pushChat("me", txt);
      for (const [, peer] of hostPeersRef.current.entries()) {
        if (peer?.dc?.readyState === "open") {
          try { peer.dc.send(txt); } catch (e) {}
        }
      }
    } else {
      pushChat("me", txt);
      if (viewerDcRef.current?.readyState === "open") {
        try { viewerDcRef.current.send(txt); } catch (e) {}
      }
    }
  }, [chatText, pushChat, role]);

  const copyRoomId = useCallback(async () => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(roomId);
        pushChat("system", "ルームIDをコピーしました");
      } else {
        pushChat("system", "ルームIDを選択してコピーしてください");
      }
    } catch (e) {
      pushChat("system", "ルームIDを選択してコピーしてください");
    }
  }, [roomId, pushChat]);

  const toggleFullscreen = useCallback(async () => {
    const next = !isFullscreen;
    setIsFullscreen(next);
    try {
      if (next && modalRef.current?.requestFullscreen && !document.fullscreenElement) {
        await modalRef.current.requestFullscreen();
      } else if (!next && document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch (e) {
      // ブラウザや環境によってFullscreen APIが使えない場合は、CSS全画面だけで表示します。
    }
  }, [isFullscreen]);

  useEffect(() => {
    const onFs = () => {
      if (!document.fullscreenElement) setIsFullscreen(false);
    };
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  // Close behavior
  useEffect(() => {
    if (!open) return;
    setStatus("idle");
    setError(null);
    setChatLog([]);
    setFlowComments([]);
    setRoomId("");
    setJoinRoomId("");
    setRole("host");
    return () => {
      fullCleanup();
      cleanupRoomUnsubs();
    };
  }, [open]);

  if (!open) return null;

  return /* @__PURE__ */ jsx("div", { className: `fixed inset-0 z-50 bg-black/60 flex items-center justify-center ${isFullscreen ? "p-0" : "p-4"}`, children: /* @__PURE__ */ jsxs("div", { ref: modalRef, className: `${isFullscreen ? "w-screen h-screen max-w-none rounded-none flex flex-col" : "w-full max-w-3xl rounded-3xl"} bg-white shadow-2xl overflow-hidden relative`, children: [
    /* Header */
    /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between px-4 py-3 border-b", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ jsx(Video, { className: "w-5 h-5 text-red-500" }),
        /* @__PURE__ */ jsx("div", { className: "font-bold", children: "LIVE配信" }),
        status === "connected" && /* @__PURE__ */ jsx("span", { className: "text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full", children: "接続中" }),
        status === "connecting" && /* @__PURE__ */ jsx("span", { className: "text-xs bg-yellow-100 text-yellow-700 px-2 py-1 rounded-full", children: "接続準備中" }),
        status === "error" && /* @__PURE__ */ jsx("span", { className: "text-xs bg-red-100 text-red-700 px-2 py-1 rounded-full", children: "エラー" })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ jsx("button", { onClick: toggleFullscreen, className: "p-2 rounded-xl hover:bg-gray-100", title: isFullscreen ? "全画面を解除" : "全画面表示", "aria-label": isFullscreen ? "全画面を解除" : "全画面表示", children: /* @__PURE__ */ jsx(Maximize, { className: "w-5 h-5" }) }),
        /* @__PURE__ */ jsx("button", { onClick: async () => {
          await fullCleanup();
          onClose();
        }, className: "p-2 rounded-xl hover:bg-gray-100", children: /* @__PURE__ */ jsx(X, { className: "w-5 h-5" }) })
      ] })
    ] }),

    /* Body */
    /* @__PURE__ */ jsxs("div", { className: `${isFullscreen ? "p-4 pr-48 sm:pr-60 grid grid-cols-1 lg:grid-cols-2 gap-4 flex-1 overflow-y-auto" : "p-4 grid grid-cols-1 md:grid-cols-2 gap-4"}`, children: [
      /* Left: video */
      /* @__PURE__ */ jsxs("div", { className: "space-y-3", children: [
        /* @__PURE__ */ jsx("div", { className: "text-sm font-bold text-gray-700", children: role === "host" ? "配信プレビュー（Host）" : "視聴（Viewer）" }),
        /* @__PURE__ */ jsx("div", { className: `${isFullscreen ? "relative bg-black rounded-3xl overflow-hidden min-h-[45vh] lg:min-h-[60vh]" : "relative bg-black rounded-3xl overflow-hidden aspect-video"}`, children: role === "host" ? /* @__PURE__ */ jsx("video", { ref: localVideoRef, autoPlay: true, playsInline: true, muted: true, className: "w-full h-full object-cover" }) : /* @__PURE__ */ jsx("video", { ref: remoteVideoRef, autoPlay: true, playsInline: true, className: "w-full h-full object-cover" }) }),
        /* Controls */
        /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap gap-2", children: [
          /* @__PURE__ */ jsx("button", { onClick: toggleMic, className: `px-3 py-2 rounded-2xl font-bold flex items-center gap-2 ${micOn ? "bg-gray-100 hover:bg-gray-200" : "bg-red-100 hover:bg-red-200 text-red-700"}`, children: micOn ? /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx(Mic, { className: "w-4 h-4" }), "MIC"] }) : /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx(MicOff, { className: "w-4 h-4" }), "MIC"] }) }),
          /* @__PURE__ */ jsx("button", { onClick: toggleCam, className: `px-3 py-2 rounded-2xl font-bold flex items-center gap-2 ${camOn ? "bg-gray-100 hover:bg-gray-200" : "bg-red-100 hover:bg-red-200 text-red-700"}`, children: camOn ? /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx(CameraIcon, { className: "w-4 h-4" }), "CAM"] }) : /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx(VideoOff, { className: "w-4 h-4" }), "CAM"] }) }),
          role === "host" && /* @__PURE__ */ jsx("button", { onClick: togglePause, className: `px-3 py-2 rounded-2xl font-bold flex items-center gap-2 ${paused ? "bg-yellow-100 hover:bg-yellow-200 text-yellow-800" : "bg-gray-100 hover:bg-gray-200"}`, children: paused ? /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx(StopCircle, { className: "w-4 h-4" }), "一時停止"] }) : /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx(Play, { className: "w-4 h-4" }), "一時停止"] }) }),
          role === "host" && /* @__PURE__ */ jsx("button", { onClick: toggleScreen, className: `px-3 py-2 rounded-2xl font-bold flex items-center gap-2 ${screenOn ? "bg-blue-100 hover:bg-blue-200 text-blue-800" : "bg-gray-100 hover:bg-gray-200"}`, children: screenOn ? /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx(ScreenShareOff, { className: "w-4 h-4" }), "共有"] }) : /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx(ScreenShare, { className: "w-4 h-4" }), "共有"] }) })
        ] })
      ] }),

      /* Right: room + chat */
      /* @__PURE__ */ jsxs("div", { className: "space-y-3", children: [
        /* Role switch */
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
          /* @__PURE__ */ jsx("button", { onClick: () => setRole("host"), className: `flex-1 py-2 rounded-2xl font-bold ${role === "host" ? "bg-black text-white" : "bg-gray-100 hover:bg-gray-200"}`, children: "Host（開催）" }),
          /* @__PURE__ */ jsx("button", { onClick: () => setRole("viewer"), className: `flex-1 py-2 rounded-2xl font-bold ${role === "viewer" ? "bg-black text-white" : "bg-gray-100 hover:bg-gray-200"}`, children: "Viewer（視聴）" })
        ] }),

        role === "host" ? /* Host panel */ /* @__PURE__ */ jsxs("div", { className: "bg-gray-50 rounded-3xl p-3 space-y-2", children: [
          /* @__PURE__ */ jsx("div", { className: "text-sm font-bold text-gray-700", children: "ルーム作成（複数視聴OK）" }),
          /* @__PURE__ */ jsx("button", { onClick: createRoom, className: "w-full py-3 rounded-2xl bg-red-500 hover:bg-red-600 text-white font-bold", children: roomId ? "配信中（再作成しない）" : "配信を開始（ルーム作成）" }),
          roomId && /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
            /* @__PURE__ */ jsx("div", { className: "flex-1 bg-white rounded-2xl px-3 py-2 text-sm font-mono select-all", children: roomId }),
            /* @__PURE__ */ jsx("button", { onClick: copyRoomId, className: "p-2 rounded-2xl bg-white hover:bg-gray-100", children: /* @__PURE__ */ jsx(Copy, { className: "w-4 h-4" }) })
          ] }),
          /* @__PURE__ */ jsx("div", { className: "text-xs text-gray-500", children: "ViewerはこのルームIDを入力して参加できます。少人数向け（Hostが各Viewerへ個別送信）" }),
          error && /* @__PURE__ */ jsxs("div", { className: "text-sm text-red-600 flex items-center gap-2", children: [/* @__PURE__ */ jsx(AlertCircle, { className: "w-4 h-4" }), error] })
        ] }) : /* Viewer panel */ /* @__PURE__ */ jsxs("div", { className: "bg-gray-50 rounded-3xl p-3 space-y-2", children: [
          /* @__PURE__ */ jsx("div", { className: "text-sm font-bold text-gray-700", children: "ルーム参加" }),
          /* @__PURE__ */ jsx("input", { value: joinRoomId, onChange: (e) => setJoinRoomId(e.target.value), placeholder: "ルームIDを入力", className: "w-full px-3 py-3 rounded-2xl border bg-white outline-none" }),
          /* @__PURE__ */ jsx("button", { onClick: joinRoom, className: "w-full py-3 rounded-2xl bg-black hover:bg-gray-900 text-white font-bold", children: "参加して視聴する" }),
          error && /* @__PURE__ */ jsxs("div", { className: "text-sm text-red-600 flex items-center gap-2", children: [/* @__PURE__ */ jsx(AlertCircle, { className: "w-4 h-4" }), error] })
        ] }),

        /* Chat */
        /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-3xl border p-3 space-y-2", children: [
          /* @__PURE__ */ jsx("div", { className: "text-sm font-bold text-gray-700", children: "コメントチャット" }),
          /* @__PURE__ */ jsx("div", { className: "h-40 overflow-auto bg-gray-50 rounded-2xl p-2 space-y-1", children: chatLog.map((m) => /* @__PURE__ */ jsxs("div", { className: "text-sm", children: [
            /* @__PURE__ */ jsx("span", { className: "font-bold text-gray-700", children: m.who }),
            /* @__PURE__ */ jsx("span", { className: "text-gray-500", children: " : " }),
            /* @__PURE__ */ jsx("span", { className: "text-gray-800", children: m.text })
          ] }, m.id)) }),
          /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
            /* @__PURE__ */ jsx("input", { value: chatText, onChange: (e) => setChatText(e.target.value), onKeyDown: (e) => {
              if (e.key === "Enter") sendChat();
            }, placeholder: "コメント…", className: "flex-1 px-3 py-2 rounded-2xl border bg-white outline-none" }),
            /* @__PURE__ */ jsx("button", { onClick: sendChat, className: "px-4 py-2 rounded-2xl bg-blue-500 hover:bg-blue-600 text-white font-bold flex items-center gap-2", children: /* @__PURE__ */ jsx(Send, { className: "w-4 h-4" }) })
          ] })
        ] })
      ] })
    ] }),

    /* Fullscreen side comment panel */
    isFullscreen && /* @__PURE__ */ jsxs("div", { className: "absolute right-2 top-16 bottom-20 z-[70] w-44 sm:w-56 pointer-events-auto rounded-3xl bg-white/88 backdrop-blur-md border border-white/70 shadow-2xl overflow-hidden flex flex-col", children: [
      /* @__PURE__ */ jsxs("div", { className: "px-3 py-2 bg-black/75 text-white flex items-center justify-between shrink-0", children: [
        /* @__PURE__ */ jsx("span", { className: "text-xs font-black", children: "コメント" }),
        /* @__PURE__ */ jsx("span", { className: "text-[10px] font-bold text-white/70", children: `${chatLog.length}` })
      ] }),
      /* @__PURE__ */ jsx("div", { className: "flex-1 overflow-y-auto p-2 space-y-1", children: chatLog.slice(-12).map((m) => /* @__PURE__ */ jsxs("div", { className: "rounded-2xl bg-white/90 px-2 py-1 shadow-sm border border-gray-100", children: [
        /* @__PURE__ */ jsx("div", { className: "text-[10px] font-black text-gray-500 truncate", children: m.who }),
        /* @__PURE__ */ jsx("div", { className: "text-xs font-bold text-gray-900 break-words leading-snug", children: m.text })
      ] }, m.id)) }),
      /* @__PURE__ */ jsxs("div", { className: "p-2 border-t bg-white/95 flex items-center gap-1 shrink-0", children: [
        /* @__PURE__ */ jsx("input", { value: chatText, onChange: (e) => setChatText(e.target.value), onKeyDown: (e) => {
          if (e.key === "Enter") sendChat();
        }, placeholder: "コメント", className: "min-w-0 flex-1 px-2 py-2 rounded-2xl bg-gray-100 outline-none text-xs font-bold" }),
        /* @__PURE__ */ jsx("button", { onClick: sendChat, className: "w-8 h-8 rounded-full bg-blue-500 hover:bg-blue-600 text-white flex items-center justify-center shrink-0", title: "送信", "aria-label": "送信", children: /* @__PURE__ */ jsx(Send, { className: "w-4 h-4" }) })
      ] })
    ] }),

    /* Flow comments overlay (visual helper) */
    flowComments.length > 0 && /* @__PURE__ */ jsx("div", { className: "pointer-events-none fixed inset-0 z-[60]", children: flowComments.map((m, i) => /* @__PURE__ */ jsx("div", { className: "absolute left-0 right-0", style: { top: `${20 + (i % 10) * 6}%` }, children: /* @__PURE__ */ jsx("div", { className: "inline-block px-3 py-2 bg-black/70 text-white rounded-full whitespace-nowrap opacity-90", style: { marginLeft: `${m.x}%` }, children: m.text }) }, m.id)) })
  ] }) });
}
const ChatRoomView = ({ user, profile, allUsers, chats, activeChatId, setActiveChatId, setView, db: db2, appId: appId2, mutedChats, toggleMuteChat, showNotification, addFriendById, startChatWithUser, startVideoCall }) => {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useChatDraft(user.uid, activeChatId);
  const [chatToolsOpen, setChatToolsOpen] = useState(false);
  const composingRef = useRef(false);
  const sendingRef = useRef(false);
  const draftTextRef = useRef(text);
  draftTextRef.current = text;
  const [plusMenuOpen, setPlusMenuOpen] = useState(false);
  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [pollModalOpen, setPollModalOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [contactModalOpen, setContactModalOpen] = useState(false);
  const [cardModalOpen, setCardModalOpen] = useState(false);
  const [addMemberModalOpen, setAddMemberModalOpen] = useState(false);
  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const [groupEditModalOpen, setGroupEditModalOpen] = useState(false);
  const [groupSettingsOpen, setGroupSettingsOpen] = useState(false);
  const [backgroundMenuOpen, setBackgroundMenuOpen] = useState(false);
  const [previewMedia, setPreviewMedia] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [replyTo, setReplyTo] = useState(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const audioStreamRef = useRef(null);
  const recordingIntervalRef = useRef(null);
  const [editingMsgId, setEditingMsgId] = useState(null);
  const [editingText, setEditingText] = useState("");
  const favorites = useFavorites(user.uid, activeChatId, showNotification);
  const { tail: scrollRef, onScroll: onChatScroll, jump: jumpToLatest } = useReadingPosition(messages, user.uid, profile?.blockedUsers);
  const [messageLimit, setMessageLimit] = useState(50);
  const [backgroundSrc, setBackgroundSrc] = useState(null);
  const [stickerMenuOpen, setStickerMenuOpen] = useState(false);
  const [myStickerPacks, setMyStickerPacks] = useState([]);
  const [selectedPackId, setSelectedPackId] = useState(null);
  const [buyStickerModalPackId, setBuyStickerModalPackId] = useState(null);
  const [viewProfile, setViewProfile] = useState(null);
  const [coinModalTarget, setCoinModalTarget] = useState(null);
  const [aiEffectModalOpen, setAiEffectModalOpen] = useState(false);
  const [headerAvatarError, setHeaderAvatarError] = useState(false);
  const [liveModalOpen, setLiveModalOpen] = useState(false); // 配信ボタンで開くLIVEモーダル
  const chatData = chats.find((c) => c.id === activeChatId);
  const contactCandidates = useMemo(() => {
    const hiddenSet = new Set(profile?.hiddenFriends || []);
    const friendKeySet = new Set(profile?.friends || []);
    (chats || []).forEach((chat) => {
      if (chat?.isGroup || !Array.isArray(chat?.participants) || !chat.participants.includes(user.uid)) return;
      const otherUid = chat.participants.find((p) => p && p !== user.uid);
      if (otherUid) friendKeySet.add(otherUid);
    });
    const byUid = allUsers.filter((u) => friendKeySet.has(u.uid));
    const byId = allUsers.filter((u) => friendKeySet.has(u.id));
    const merged = [...byUid, ...byId].filter((u) => u.uid && u.uid !== user.uid && !hiddenSet.has(u.uid));
    return Array.from(new Map(merged.map((u) => [u.uid, u])).values());
  }, [allUsers, chats, profile?.friends, profile?.hiddenFriends, user.uid]);
  const isGroup = chatData?.isGroup || false;
  let partnerId = null;
  let partnerData = null;
  if (chatData && !isGroup) {
    partnerId = chatData.participants.find((p) => p !== user.uid);
    if (!partnerId) partnerId = user.uid;
    partnerData = allUsers.find((u) => u.uid === partnerId);
  }
  const title = !isGroup && partnerData ? partnerData.name : chatData?.name || "";
  const icon = !isGroup && partnerData ? partnerData.avatar : chatData?.icon || "";
  const onStickerClick = (packId) => {
    setBuyStickerModalPackId(packId);
  };
  const sendBirthdayCard = async ({ color, message }) => {
    if (!partnerId) {
      showNotification("\u9001\u4FE1\u5148\u304C\u898B\u3064\u304B\u308A\u307E\u305B\u3093");
      return;
    }
    try {
      await addDoc(collection(db2, "artifacts", appId2, "public", "data", "birthday_cards"), {
        fromId: user.uid,
        fromName: profile.name,
        toUserId: partnerId,
        message,
        color,
        createdAt: serverTimestamp()
      });
      showNotification("\u30D0\u30FC\u30B9\u30C7\u30FC\u30AB\u30FC\u30C9\u3092\u9001\u4FE1\u3057\u307E\u3057\u305F\uFF01\u{1F382}");
      setCardModalOpen(false);
    } catch (e) {
      console.error(e);
      showNotification("\u9001\u4FE1\u306B\u5931\u6557\u3057\u307E\u3057\u305F");
    }
  };
  const handleJoinCall = (isVideo, callerId, sessionId) => {
    startVideoCall(activeChatId, isVideo, true, callerId, sessionId);
  };
  useEffect(() => {
    const q = query(collection(db2, "artifacts", appId2, "public", "data", "sticker_packs"), where("purchasedBy", "array-contains", user.uid));
    const unsub = onSnapshot(q, (snap) => {
      const packs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      const q2 = query(collection(db2, "artifacts", appId2, "public", "data", "sticker_packs"), where("authorId", "==", user.uid));
      getDocs(q2).then((snap2) => {
        const ownPacks = snap2.docs.map((d) => ({ id: d.id, ...d.data() }));
        const all = [...packs, ...ownPacks];
        const unique = Array.from(new Map(all.map((item) => [item.id, item])).values());
        setMyStickerPacks(unique);
        if (unique.length > 0 && !selectedPackId) setSelectedPackId(unique[0].id);
      });
    });
    return () => unsub();
  }, [user.uid]);
  useEffect(() => {
    if (activeChatId) closeChatNotifications(activeChatId);
  }, [activeChatId]);
  useEffect(() => {
    if (!activeChatId) return;
    const q = query(collection(db2, "artifacts", appId2, "public", "data", "chats", activeChatId, "messages"), orderBy("createdAt", "asc"), limitToLast(messageLimit));
    const unsub = onSnapshot(q, (snap) => {
      setMessages(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, [activeChatId, messageLimit]);
  useEffect(() => {
    if (!activeChatId) return;
    const resetUnreadCount = async () => {
      try {
        await updateDoc(doc(db2, "artifacts", appId2, "public", "data", "chats", activeChatId), {
          [`unreadCounts.${user.uid}`]: 0,
          // 縺ｾ縺溘√メ繝｣繝・ヨ荳隕ｧ縺ｮ譛蠕後・繝｡繝・そ繝ｼ繧ｸ繧よ里隱ｭ縺ｫ縺吶ｋ
          "lastMessage.readBy": arrayUnion(user.uid)
        });
      } catch (e) {
        console.error("Failed to reset unread count", e);
      }
    };
    resetUnreadCount();
    if (!messages.length) return;
    const unreadMsgs = messages.filter((m) => m.senderId !== user.uid && !m.readBy?.includes(user.uid));
    if (unreadMsgs.length > 0) {
      unreadMsgs.forEach(async (m) => {
        await updateDoc(doc(db2, "artifacts", appId2, "public", "data", "chats", activeChatId, "messages", m.id), { readBy: arrayUnion(user.uid) });
      });
    }
  }, [messages, activeChatId, user.uid]);
  useEffect(() => {
    if (!chatData) return;
    const loadBackground = async () => {
      if (chatData.hasBackgroundChunks) {
        try {
          const chunksSnap = await getDocs(query(collection(db2, "artifacts", appId2, "public", "data", "chats", activeChatId, "background_chunks"), orderBy("index", "asc")));
          let data = "";
          chunksSnap.forEach((d) => data += d.data().data);
          setBackgroundSrc(data);
        } catch (e) {
          console.error("Failed to load background chunks", e);
        }
      } else if (chatData.backgroundImage) {
        setBackgroundSrc(chatData.backgroundImage);
      } else {
        setBackgroundSrc(null);
      }
    };
    loadBackground();
  }, [chatData?.id, chatData?.updatedAt, chatData?.hasBackgroundChunks, chatData?.backgroundImage, activeChatId]);
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioStreamRef.current = stream;
      mediaRecorderRef.current = new MediaRecorder(stream);
      audioChunksRef.current = [];
      mediaRecorderRef.current.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };
      mediaRecorderRef.current.onstop = () => {
        if (audioChunksRef.current.length === 0) return;
        const audioBlob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        const audioFile = new File([audioBlob], "voice.webm", { type: "audio/webm", lastModified: Date.now() });
        sendMessage("", "audio", {}, audioFile);
        if (audioStreamRef.current) {
          audioStreamRef.current.getTracks().forEach((t) => t.stop());
          audioStreamRef.current = null;
        }
      };
      mediaRecorderRef.current.start();
      setIsRecording(true);
      setRecordingTime(0);
      recordingIntervalRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1e3);
    } catch (err) {
      console.error(err);
      showNotification("\u30DE\u30A4\u30AF\u306E\u5229\u7528\u3092\u8A31\u53EF\u3057\u3066\u304F\u3060\u3055\u3044");
    }
  };
  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      clearInterval(recordingIntervalRef.current);
    }
  };
  const cancelRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.onstop = () => {
        if (audioStreamRef.current) {
          audioStreamRef.current.getTracks().forEach((t) => t.stop());
          audioStreamRef.current = null;
        }
      };
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      clearInterval(recordingIntervalRef.current);
      audioChunksRef.current = [];
      showNotification("\u9332\u97F3\u3092\u30AD\u30E3\u30F3\u30BB\u30EB\u3057\u307E\u3057\u305F");
    }
  };
  const lastVideo = useRef(null);
  const sendMessage = async (content, type = "text", additionalData = {}, file = null, noReply = false) => {
    if (profile?.isBanned) return showNotification("\u30A2\u30AB\u30A6\u30F3\u30C8\u304C\u5229\u7528\u505C\u6B62\u3055\u308C\u3066\u3044\u307E\u3059 \u{1F6AB}");
    // ファイルは、ほかの送信が終わるまで待つ（まとめて送る途中で抜け落ちないように）
    while (file && sendingRef.current) await new Promise((r) => setTimeout(r, 200));
    if ((!String(content || "").trim() && !file && type === "text") || isUploading || sendingRef.current) return;
    sendingRef.current = true;
    setIsUploading(true);
    setUploadProgress(0);
    const currentReply = noReply ? null : replyTo; // 返信は1件目にだけ付ける
    if (!noReply) setReplyTo(null);
    setStickerMenuOpen(false);
    let pendingVideo = null;
    try {
      const msgCol = collection(db2, "artifacts", appId2, "public", "data", "chats", activeChatId, "messages");
      const newMsgRef = doc(msgCol);
      const attachment = file && ["image", "video", "audio", "file"].includes(type);
      const storedContent = attachment ? "" : content;
      let previewData = null;
      const replyData = currentReply ? { replyTo: { id: currentReply.id, content: currentReply.content, senderName: allUsers.find((u) => u.uid === currentReply.senderId)?.name || "Unknown", type: currentReply.type } } : {};
      const fileData = file ? { fileName: file.name, fileSize: file.size, mimeType: file.type } : {};
      const currentChat = chats.find((c) => c.id === activeChatId);
      const updateData = {
        lastMessage: { content: type === "text" ? content : { location: "📍 位置情報", poll: "📊 投票", image: "📷 写真", video: "🎥 動画", audio: "🎤 ボイスメッセージ", file: "📎 ファイル", sticker: "スタンプを送信しました" }[type] || `[${type}]`, type, senderId: user.uid, readBy: [user.uid], createdAt: serverTimestamp() },
        updatedAt: serverTimestamp()
      };
      if (currentChat) {
        currentChat.participants.forEach((uid) => {
          if (uid !== user.uid) {
            updateData[`unreadCounts.${uid}`] = increment(1);
          }
        });
      }
      if (attachment) {
        if (type === "video") lastVideo.current = { id: newMsgRef.id, file };
        if (["image", "video"].includes(type)) {
          previewData = await generateThumbnail(file);
        }
        await setDoc(newMsgRef, { senderId: user.uid, content: storedContent, type, preview: previewData, ...additionalData, ...replyData, ...fileData, hasChunks: false, chunkCount: 0, isUploading: true, createdAt: serverTimestamp(), readBy: [user.uid] });
        if (type === "video") pendingVideo = newMsgRef;
        await updateDoc(doc(db2, "artifacts", appId2, "public", "data", "chats", activeChatId), updateData);
        pushNotify(user, { kind: "message", chatId: activeChatId });
        setPlusMenuOpen(false);
        setContactModalOpen(false);
        setTimeout(() => {
          scrollRef.current?.scrollIntoView({ behavior: "auto" });
        }, 100);
      }
      let hasChunks = false, chunkCount = 0;
      // Keep enough space for the preview and metadata in Firestore's 1 MiB document.
      const inlineBytes = file ? 4 * Math.ceil(file.size / 3) + (previewData?.length || 0) : 0;
      if (file && (file.size > CHUNK_SIZE || inlineBytes > 1000000)) {
        hasChunks = true;
        chunkCount = Math.ceil(file.size / CHUNK_SIZE);
        const CONCURRENCY = 5;
        const executing = /* @__PURE__ */ new Set();
        let completed = 0;
        for (let i = 0; i < chunkCount; i++) {
          const start = i * CHUNK_SIZE;
          const end = Math.min(start + CHUNK_SIZE, file.size);
          const blobSlice = file.slice(start, end);
          const p = new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = async (e) => {
              try {
                const base64Data = e.target.result.split(",")[1];
                await setDoc(doc(msgCol, newMsgRef.id, "chunks", `${i}`), { data: base64Data, index: i });
                completed++;
                setUploadProgress(Math.round(completed / chunkCount * 100));
                resolve(null);
              } catch (err) {
                reject(err);
              }
            };
            reader.onerror = reject;
            reader.readAsDataURL(blobSlice);
          });
          const pWrapper = p.then(() => executing.delete(pWrapper));
          executing.add(pWrapper);
          if (executing.size >= CONCURRENCY) {
            await Promise.race(executing);
          }
        }
        await Promise.all(executing);
        await updateDoc(newMsgRef, { hasChunks: true, chunkCount, isUploading: false });
      } else {
        if (attachment) {
          const dataUrl = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = () => reject(reader.error);
            reader.readAsDataURL(file);
          });
          await updateDoc(newMsgRef, { content: dataUrl, isUploading: false });
        } else {
          if (typeof content === "object" && content !== null && type === "sticker") {
            const stickerContent = content.image || content;
            const stickerAudio = content.audio || null;
            await setDoc(newMsgRef, { senderId: user.uid, content: stickerContent, audio: stickerAudio, type, ...additionalData, ...replyData, ...fileData, hasChunks, chunkCount, createdAt: serverTimestamp(), readBy: [user.uid] });
          } else {
            await setDoc(newMsgRef, { senderId: user.uid, content: storedContent, type, ...additionalData, ...replyData, ...fileData, hasChunks, chunkCount, createdAt: serverTimestamp(), readBy: [user.uid] });
          }
          await updateDoc(doc(db2, "artifacts", appId2, "public", "data", "chats", activeChatId), updateData);
          pushNotify(user, { kind: "message", chatId: activeChatId });
          if (type === "text" && draftTextRef.current === content) setText("");
          setPlusMenuOpen(false);
          setContactModalOpen(false);
          setTimeout(() => {
            scrollRef.current?.scrollIntoView({ behavior: "auto" });
          }, 100);
        }
      }
    } catch (e) {
      if (pendingVideo) {
        lastVideo.current = null;
        await updateDoc(pendingVideo, { isUploading: false, uploadFailed: true }).catch(() => {});
      }
      console.error(e);
      showNotification("\u9001\u4FE1\u306B\u5931\u6557\u3057\u307E\u3057\u305F");
    } finally {
      sendingRef.current = false;
      setIsUploading(false);
      setUploadProgress(0);
    }
  };
  const handleDeleteMessage = useCallback(async (msgId) => {
    try {
      await deleteDoc(doc(db2, "artifacts", appId2, "public", "data", "chats", activeChatId, "messages", msgId));
      const c = await getDocs(collection(db2, "artifacts", appId2, "public", "data", "chats", activeChatId, "messages", msgId, "chunks"));
      for (const d of c.docs) await deleteDoc(d.ref);
      showNotification("\u30E1\u30C3\u30BB\u30FC\u30B8\u306E\u9001\u4FE1\u3092\u53D6\u308A\u6D88\u3057\u307E\u3057\u305F");
    } catch (e) {
      showNotification("\u9001\u4FE1\u53D6\u6D88\u306B\u5931\u6557\u3057\u307E\u3057\u305F");
    }
  }, [db2, appId2, activeChatId, showNotification]);
  const handleEditMessage = useCallback((id, content) => {
    setEditingMsgId(id);
    setEditingText(content);
  }, []);
  const handlePreviewMedia = useCallback((src, type) => {
    setPreviewMedia({ src, type });
  }, []);
  const handleReaction = async (messageId, emoji) => {
    try {
      const msgRef = doc(db2, "artifacts", appId2, "public", "data", "chats", activeChatId, "messages", messageId);
      const msg = messages.find((m) => m.id === messageId);
      const currentReactions = msg.reactions?.[emoji] || [];
      if (currentReactions.includes(user.uid)) {
        await updateDoc(msgRef, { [`reactions.${emoji}`]: arrayRemove(user.uid) });
      } else {
        await updateDoc(msgRef, { [`reactions.${emoji}`]: arrayUnion(user.uid) });
      }
    } catch (e) {
      console.error("Reaction error", e);
    }
  };
  const submitEditMessage = async () => {
    if (!editingText.trim() || !editingMsgId) return;
    try {
      await updateDoc(doc(db2, "artifacts", appId2, "public", "data", "chats", activeChatId, "messages", editingMsgId), { content: editingText, isEdited: true, updatedAt: serverTimestamp() });
      setEditingMsgId(null);
    } catch (e) {
      showNotification("\u7DE8\u96C6\u306B\u5931\u6557\u3057\u307E\u3057\u305F");
    }
  };
  const handleLeaveGroup = async () => {
    if (!activeChatId) return;
    try {
      await addDoc(collection(db2, "artifacts", appId2, "public", "data", "chats", activeChatId, "messages"), { senderId: user.uid, content: `${profile.name}\u304C\u9000\u4F1A\u3057\u307E\u3057\u305F\u3002`, type: "text", createdAt: serverTimestamp(), readBy: [user.uid] });
      await updateDoc(doc(db2, "artifacts", appId2, "public", "data", "chats", activeChatId), { participants: arrayRemove(user.uid) });
      showNotification("\u30B0\u30EB\u30FC\u30D7\u304B\u3089\u9000\u4F1A\u3057\u307E\u3057\u305F");
      setLeaveModalOpen(false);
      setView("home");
      setActiveChatId(null);
    } catch (e) {
      showNotification("\u9000\u4F1A\u306B\u5931\u6557\u3057\u307E\u3057\u305F");
    }
  };
  const handleBackgroundUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (event) => {
      const result = event.target.result;
      try {
        const batch = writeBatch(db2);
        const chatRef = doc(db2, "artifacts", appId2, "public", "data", "chats", activeChatId);
        const oldChunksSnap = await getDocs(collection(db2, "artifacts", appId2, "public", "data", "chats", activeChatId, "background_chunks"));
        oldChunksSnap.forEach((d) => batch.delete(d.ref));
        await batch.commit();
        const newBatch = writeBatch(db2);
        let hasChunks = false;
        let chunkCount = 0;
        if (result.length > CHUNK_SIZE) {
          hasChunks = true;
          chunkCount = Math.ceil(result.length / CHUNK_SIZE);
          for (let i = 0; i < chunkCount; i++) {
            const chunkRef = doc(db2, "artifacts", appId2, "public", "data", "chats", activeChatId, "background_chunks", `${i}`);
            newBatch.set(chunkRef, { data: result.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE), index: i });
          }
          newBatch.update(chatRef, { backgroundImage: deleteField(), hasBackgroundChunks: true, backgroundChunkCount: chunkCount, updatedAt: serverTimestamp() });
        } else {
          newBatch.update(chatRef, { backgroundImage: result, hasBackgroundChunks: false, backgroundChunkCount: 0, updatedAt: serverTimestamp() });
        }
        await newBatch.commit();
        showNotification("\u80CC\u666F\u3092\u5909\u66F4\u3057\u307E\u3057\u305F");
        setBackgroundMenuOpen(false);
      } catch (e2) {
        console.error(e2);
        showNotification("\u80CC\u666F\u306E\u5909\u66F4\u306B\u5931\u6557\u3057\u307E\u3057\u305F");
      }
    };
    reader.readAsDataURL(file);
  };
  const resetBackground = async () => {
    try {
      const batch = writeBatch(db2);
      const chatRef = doc(db2, "artifacts", appId2, "public", "data", "chats", activeChatId);
      const chunksSnap = await getDocs(collection(db2, "artifacts", appId2, "public", "data", "chats", activeChatId, "background_chunks"));
      chunksSnap.forEach((d) => batch.delete(d.ref));
      batch.update(chatRef, { backgroundImage: deleteField(), hasBackgroundChunks: deleteField(), backgroundChunkCount: deleteField(), updatedAt: serverTimestamp() });
      await batch.commit();
      showNotification("\u80CC\u666F\u3092\u30EA\u30BB\u30C3\u30C8\u3057\u307E\u3057\u305F");
      setBackgroundMenuOpen(false);
    } catch (e) {
      showNotification("\u30EA\u30BB\u30C3\u30C8\u306B\u5931\u6557\u3057\u307E\u3057\u305F");
    }
  };
  const handleVideoCallButton = (isVideo) => {
    startVideoCall(activeChatId, isVideo);
  };
  if (!chatData) return /* @__PURE__ */ jsx("div", { className: "h-full flex items-center justify-center bg-white", children: /* @__PURE__ */ jsx(Loader2, { className: "w-8 h-8 animate-spin text-gray-400" }) });
  return /* @__PURE__ */ jsxs("div", { className: "flex flex-col h-full relative", style: { backgroundColor: backgroundSrc ? "transparent" : "#8fb2c9", backgroundImage: backgroundSrc ? `url(${backgroundSrc})` : "none", backgroundSize: "cover", backgroundPosition: "center" }, children: [
    /* @__PURE__ */ jsxs("div", { className: "px-2.5 py-2 bg-[#f1f2f4] border-b border-gray-300 flex items-center gap-2 sticky top-0 z-10", children: [
      /* @__PURE__ */ jsx(ChevronLeft, { className: "w-5 h-5 cursor-pointer text-black", onClick: () => setView("home") }),
      /* @__PURE__ */ jsxs("div", { className: "relative", children: [
        !headerAvatarError && icon ? /* @__PURE__ */ jsx("img", { src: icon, className: "w-9 h-9 rounded-xl object-cover border border-gray-200", onError: () => setHeaderAvatarError(true) }, icon) : /* @__PURE__ */ jsx("div", { className: "w-9 h-9 rounded-xl bg-[#7a54c5] text-white text-base leading-none font-medium flex items-center justify-center", children: (title || "h").trim().charAt(0).toLowerCase() || "h" }),
        !isGroup && partnerData && isTodayBirthday(partnerData.birthday) && /* @__PURE__ */ jsx("span", { className: "absolute -top-1 -right-1 text-xs", children: "\u{1F382}" })
      ] }),
      !isGroup ? /* @__PURE__ */ jsx("div", { className: "font-bold text-[12px] flex-1 truncate text-gray-900 leading-none", children: title }) : /* @__PURE__ */ jsx("div", { className: "flex-1" }),
      /* @__PURE__ */ jsxs("div", { className: "flex gap-2 mr-1 items-center flex-nowrap shrink-0 overflow-x-auto", children: [
        /* @__PURE__ */ jsx("button", { onClick: () => setLiveModalOpen(true), className: "hover:bg-red-50 p-1 rounded-full transition-colors text-red-500 relative shrink-0 flex items-center justify-center", title: "配信", "aria-label": "配信", children: /* @__PURE__ */ jsxs("span", { className: "relative flex items-center justify-center", children: [
          /* @__PURE__ */ jsx(Video, { className: "w-5 h-5 text-red-500" }),
          /* @__PURE__ */ jsx("span", { className: "absolute -top-1 -right-1 w-2 h-2 rounded-full bg-red-500 animate-pulse" })
        ] }) }),
        /* @__PURE__ */ jsxs("div", { className: "relative shrink-0", children: [
          /* @__PURE__ */ jsx("button", { onClick: () => setBackgroundMenuOpen(!backgroundMenuOpen), className: "hover:bg-gray-200 p-1 rounded-full transition-colors", title: "\u80CC\u666F\u3092\u5909\u66F4", children: /* @__PURE__ */ jsx(Palette, { className: "w-5 h-5 text-gray-500" }) }),
          backgroundMenuOpen && /* @__PURE__ */ jsxs("div", { className: "absolute top-full right-0 mt-2 bg-white rounded-xl shadow-xl border overflow-hidden w-40 z-20", children: [
            /* @__PURE__ */ jsxs("label", { className: "flex items-center gap-2 px-4 py-3 hover:bg-gray-50 cursor-pointer text-sm font-bold text-gray-700", children: [
              /* @__PURE__ */ jsx(ImageIcon, { className: "w-4 h-4" }),
              /* @__PURE__ */ jsx("span", { children: "\u753B\u50CF\u3092\u9078\u629E" }),
              /* @__PURE__ */ jsx("input", { type: "file", className: "hidden", accept: "image/*", onChange: handleBackgroundUpload })
            ] }),
            /* @__PURE__ */ jsxs("button", { onClick: resetBackground, className: "w-full flex items-center gap-2 px-4 py-3 hover:bg-red-50 text-sm font-bold text-red-500 border-t", children: [
              /* @__PURE__ */ jsx(RefreshCcw, { className: "w-4 h-4" }),
              /* @__PURE__ */ jsx("span", { children: "\u30EA\u30BB\u30C3\u30C8" })
            ] })
          ] })
        ] }),
        isGroup && /* @__PURE__ */ jsx(
          "button",
          {
            onClick: () => setGroupSettingsOpen(true),
            className: "hover:bg-gray-100 p-1 rounded-full transition-colors",
            title: "\u30B0\u30EB\u30FC\u30D7\u8A2D\u5B9A",
            children: /* @__PURE__ */ jsx(Settings, { className: "w-5 h-5 text-gray-600" })
          }
        ),
        /* @__PURE__ */ jsx("button", { onClick: () => handleVideoCallButton(false), className: "hover:bg-gray-200 p-1 rounded-full transition-colors", title: "\u97F3\u58F0\u901A\u8A71", children: /* @__PURE__ */ jsx(Phone, { className: "w-5 h-5 text-gray-500" }) }),
        /* @__PURE__ */ jsx("button", { onClick: () => handleVideoCallButton(true), className: "hover:bg-gray-200 p-1 rounded-full transition-colors", title: "\u30D3\u30C7\u30AA\u901A\u8A71", children: /* @__PURE__ */ jsx(Video, { className: "w-5 h-5 text-gray-500" }) }),
        /* @__PURE__ */ jsx("button", { onClick: () => setAiEffectModalOpen(true), className: "hover:bg-gray-200 p-1 rounded-full transition-colors", title: "AI\u30A8\u30D5\u30A7\u30AF\u30C8", children: /* @__PURE__ */ jsx(Sparkles, { className: "w-5 h-5 text-gray-500" }) }),
        /* @__PURE__ */ jsx("button", { onClick: () => toggleMuteChat(activeChatId), className: "hover:bg-gray-200 p-1 rounded-full transition-colors", children: mutedChats.includes(activeChatId) ? /* @__PURE__ */ jsx(BellOff, { className: "w-5 h-5 text-gray-400" }) : /* @__PURE__ */ jsx(Bell, { className: "w-5 h-5 text-gray-500" }) })
      ] }),
      groupSettingsOpen && isGroup && /* @__PURE__ */ jsx(
        "div",
        {
          className: "fixed inset-0 z-[250] bg-black/40 flex items-end",
          onClick: () => setGroupSettingsOpen(false),
          children: /* @__PURE__ */ jsxs(
            "div",
            {
              className: "w-full bg-white rounded-t-[32px] p-5 shadow-2xl max-h-[80vh] overflow-y-auto",
              onClick: (e) => e.stopPropagation(),
              children: [
                /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-3 mb-4", children: [
                  /* @__PURE__ */ jsx("img", { src: chatData.icon, className: "w-14 h-14 rounded-2xl object-cover border" }),
                  /* @__PURE__ */ jsxs("div", { className: "flex-1 min-w-0", children: [
                    /* @__PURE__ */ jsx("div", { className: "font-bold text-lg truncate", children: chatData.name }),
                    /* @__PURE__ */ jsxs("div", { className: "text-xs text-gray-400 font-bold", children: [
                      chatData.participants.length,
                      " \u4EBA"
                    ] }),
                    /* @__PURE__ */ jsxs("div", { className: "text-[10px] text-gray-300 font-mono mt-0.5 truncate", children: [
                      "ChatID: ",
                      activeChatId
                    ] })
                  ] }),
                  /* @__PURE__ */ jsx(
                    "button",
                    {
                      onClick: () => setGroupSettingsOpen(false),
                      className: "p-2 rounded-full bg-gray-100 hover:bg-gray-200",
                      "aria-label": "\u9589\u3058\u308B",
                      children: /* @__PURE__ */ jsx(X, { className: "w-5 h-5" })
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-3 mb-5", children: [
                  /* @__PURE__ */ jsxs(
                    "button",
                    {
                      onClick: () => {
                        setGroupSettingsOpen(false);
                        setGroupEditModalOpen(true);
                      },
                      className: "flex items-center justify-center gap-2 py-3 rounded-2xl bg-gray-900 text-white font-bold text-sm",
                      children: [
                        /* @__PURE__ */ jsx(Settings, { className: "w-5 h-5" }),
                        " \u30B0\u30EB\u30FC\u30D7\u7DE8\u96C6"
                      ]
                    }
                  ),
                  /* @__PURE__ */ jsxs(
                    "button",
                    {
                      onClick: () => {
                        setGroupSettingsOpen(false);
                        setAddMemberModalOpen(true);
                      },
                      className: "flex items-center justify-center gap-2 py-3 rounded-2xl bg-gray-100 text-gray-700 font-bold text-sm",
                      children: [
                        /* @__PURE__ */ jsx(UserPlus, { className: "w-5 h-5" }),
                        " \u30E1\u30F3\u30D0\u30FC\u8FFD\u52A0"
                      ]
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxs("div", { className: "mb-4", children: [
                  /* @__PURE__ */ jsx("div", { className: "text-xs font-bold text-gray-500 mb-2", children: "\u30E1\u30F3\u30D0\u30FC" }),
                  /* @__PURE__ */ jsx("div", { className: "space-y-2", children: chatData.participants.map((uid) => {
                    const u = allUsers.find((x) => x.uid === uid);
                    if (!u) return null;
                    const me = uid === user.uid;
                    return /* @__PURE__ */ jsxs(
                      "div",
                      {
                        className: "flex items-center gap-3 p-3 rounded-2xl border bg-white hover:bg-gray-50 cursor-pointer",
                        onClick: () => {
                          setGroupSettingsOpen(false);
                          setViewProfile(u);
                        },
                        children: [
                          /* @__PURE__ */ jsx("img", { src: u.avatar, className: "w-10 h-10 rounded-xl object-cover border" }),
                          /* @__PURE__ */ jsxs("div", { className: "flex-1 min-w-0", children: [
                            /* @__PURE__ */ jsxs("div", { className: "font-bold text-sm truncate", children: [
                              u.name,
                              me ? "\uFF08\u3042\u306A\u305F\uFF09" : ""
                            ] }),
                            /* @__PURE__ */ jsx("div", { className: "text-[10px] text-gray-400 font-mono truncate", children: u.id })
                          ] })
                        ]
                      },
                      uid
                    );
                  }) })
                ] }),
                /* @__PURE__ */ jsxs("div", { className: "mb-2 mt-1 rounded-2xl border border-red-200 bg-red-50 p-3", children: [
                  /* @__PURE__ */ jsx("div", { className: "text-[11px] font-bold text-red-700 mb-2", children: "\u5371\u967A\u306A\u64CD\u4F5C: \u9000\u4F1A\u3059\u308B\u3068\u5143\u306B\u623B\u305B\u307E\u305B\u3093" }),
                  /* @__PURE__ */ jsxs(
                    "button",
                    {
                      onClick: () => {
                        setGroupSettingsOpen(false);
                        setLeaveModalOpen(true);
                      },
                      className: "w-full py-3.5 rounded-2xl bg-red-600 text-white font-black text-sm tracking-wide flex items-center justify-center gap-2 hover:bg-red-700 border border-red-700 shadow-lg shadow-red-200",
                      children: [
                        /* @__PURE__ */ jsx(LogOut, { className: "w-5 h-5" }),
                        " \u30B0\u30EB\u30FC\u30D7\u3092\u9000\u4F1A"
                      ]
                    }
                  )
                ] }),
                /* @__PURE__ */ jsx("div", { className: "h-3" })
              ]
            }
          )
        }
      )
    ] }),
    !isGroup && partnerId && isTodayBirthday(allUsers.find((u) => u.uid === partnerId)?.birthday) && /* @__PURE__ */ jsxs("div", { className: "bg-pink-100 p-2 flex items-center justify-between px-4", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ jsx(Cake, { className: "w-5 h-5 text-pink-500 animate-bounce" }),
        /* @__PURE__ */ jsxs("span", { className: "text-xs font-bold text-pink-700", children: [
          "\u4ECA\u65E5\u306F",
          title,
          "\u3055\u3093\u306E\u8A95\u751F\u65E5\u3067\u3059\uFF01"
        ] })
      ] }),
      /* @__PURE__ */ jsx("button", { onClick: () => setCardModalOpen(true), className: "bg-pink-500 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-sm", children: "\u30AB\u30FC\u30C9\u3092\u66F8\u304F" })
    ] }),
    /* @__PURE__ */ jsxs("div", { onScroll: onChatScroll, className: `flex-1 overflow-y-auto px-3 py-2.5 space-y-3 scrollbar-hide ${backgroundSrc ? "bg-white/40 backdrop-blur-sm" : ""}`, children: [
      messages.length >= messageLimit && /* @__PURE__ */ jsx("div", { className: "flex justify-center py-2", children: /* @__PURE__ */ jsxs("button", { onClick: () => setMessageLimit((prev) => prev + 50), className: "bg-white/50 backdrop-blur-md px-4 py-1 rounded-full text-xs font-bold text-gray-700 shadow-sm flex items-center gap-1 hover:bg-white/70", children: [
        /* @__PURE__ */ jsx(ArrowUpCircle, { className: "w-4 h-4" }),
        " \u4EE5\u524D\u306E\u30E1\u30C3\u30BB\u30FC\u30B8\u3092\u8AAD\u307F\u8FBC\u3080"
      ] }) }),
      messages.filter((m) => !(profile?.blockedUsers || []).includes(m.senderId)).map((m) => {
        const sender = allUsers.find((u) => u.uid === m.senderId) || (m.isBot ? { uid: m.senderId, name: m.senderName || "外部連携", avatar: m.senderAvatar || "", isBot: true } : void 0);
        return jsx("div", { id: `chat-message-${m.id}`, children: jsx(MessageItem, { m, lastVideo, user, sender, starred: favorites.ids.includes(m.id), onStar: favorites.toggle, notify: showNotification, isGroup, db: db2, appId: appId2, chatId: activeChatId, addFriendById, onEdit: handleEditMessage, onDelete: handleDeleteMessage, onPreview: handlePreviewMedia, onReply: setReplyTo, onReaction: handleReaction, allUsers, onStickerClick, onShowProfile: (u) => { if (!u?.isBot) setViewProfile(u); }, onJoinCall: handleJoinCall }) }, m.id);
      }),
      /* @__PURE__ */ jsx("div", { ref: scrollRef, className: "h-2 w-full" })
    ] }),
    !groupSettingsOpen && !plusMenuOpen && !stickerMenuOpen && jumpToLatest,
    chatToolsOpen && jsx(ChatTools, { uid: user.uid, chatId: activeChatId, favorites, messages: messages.filter(m => !(profile?.blockedUsers || []).includes(m.senderId)), users: allUsers, title, text, onInsert: setText, onClose: () => setChatToolsOpen(false), canLoadMore: messages.length >= messageLimit, onLoadMore: () => setMessageLimit(n => n + 50), onJump: id => { requestAnimationFrame(() => { const el = document.getElementById(`chat-message-${id}`); el?.scrollIntoView({ block: "center", behavior: "smooth" }); el?.classList.add("chat-jump-highlight"); setTimeout(() => el?.classList.remove("chat-jump-highlight"), 2200); }); } }),
    previewMedia && /* @__PURE__ */ jsxs("div", { className: "fixed inset-0 z-[100] bg-black flex flex-col items-center justify-center p-4", onClick: () => setPreviewMedia(null), children: [
      /* @__PURE__ */ jsx("button", { className: "absolute top-6 right-6 text-white p-2 rounded-full bg-white/20", children: /* @__PURE__ */ jsx(X, { className: "w-6 h-6" }) }),
      previewMedia.type === "video" ? /* @__PURE__ */ jsx("video", { src: previewMedia.src, controls: true, autoPlay: true, className: "max-w-full max-h-[85vh] rounded shadow-2xl", onClick: (e) => e.stopPropagation() }) : /* @__PURE__ */ jsx("img", { src: previewMedia.src, className: "max-w-full max-h-[85vh] object-contain rounded shadow-2xl", onClick: (e) => e.stopPropagation() })
    ] }),
    editingMsgId && /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-[200] bg-black/50 flex items-center justify-center p-4", children: /* @__PURE__ */ jsxs("div", { className: "bg-white w-full max-w-sm rounded-2xl p-4", children: [
      /* @__PURE__ */ jsx("h3", { className: "font-bold mb-2", children: "\u30E1\u30C3\u30BB\u30FC\u30B8\u3092\u7DE8\u96C6" }),
      /* @__PURE__ */ jsx("textarea", { className: "w-full bg-gray-50 p-2 rounded-xl mb-4 border focus:outline-none", value: editingText, onChange: (e) => setEditingText(e.target.value), rows: 3 }),
      /* @__PURE__ */ jsxs("div", { className: "flex gap-2", children: [
        /* @__PURE__ */ jsx("button", { onClick: () => setEditingMsgId(null), className: "flex-1 py-2 bg-gray-100 rounded-xl font-bold text-gray-600", children: "\u30AD\u30E3\u30F3\u30BB\u30EB" }),
        /* @__PURE__ */ jsx("button", { onClick: submitEditMessage, className: "flex-1 py-2 bg-green-500 rounded-xl font-bold text-white", children: "\u66F4\u65B0" })
      ] })
    ] }) }),
    addMemberModalOpen && /* @__PURE__ */ jsx(GroupAddMemberModal, { onClose: () => setAddMemberModalOpen(false), currentMembers: chatData?.participants || [], chatId: activeChatId, allUsers, profile, user, chats, showNotification }),
    groupEditModalOpen && /* @__PURE__ */ jsx(GroupEditModal, { onClose: () => setGroupEditModalOpen(false), chatId: activeChatId, currentName: chatData.name, currentIcon: chatData.icon, currentMembers: chatData.participants, allUsers, showNotification, user, profile, onShowProfile: (u) => {
      setGroupEditModalOpen(false);
      setViewProfile(u);
    } }),
    leaveModalOpen && /* @__PURE__ */ jsx(LeaveGroupConfirmModal, { onClose: () => setLeaveModalOpen(false), onLeave: handleLeaveGroup }),
    cardModalOpen && /* @__PURE__ */ jsx(BirthdayCardModal, { onClose: () => setCardModalOpen(false), onSend: sendBirthdayCard, toName: title }),
    contactModalOpen && /* @__PURE__ */ jsx(ContactSelectModal, { onClose: () => setContactModalOpen(false), onSend: (c) => sendMessage("", "contact", { contactId: c.uid, contactName: c.name, contactAvatar: c.avatar }), friends: contactCandidates }),
    buyStickerModalPackId && /* @__PURE__ */ jsx(StickerBuyModal, { onClose: () => setBuyStickerModalPackId(null), packId: buyStickerModalPackId, onGoToStore: (id) => {
      setView("sticker-store");
      setBuyStickerModalPackId(null);
    } }),
    aiEffectModalOpen && /* @__PURE__ */ jsx(AIEffectGenerator, { user, onClose: () => setAiEffectModalOpen(false), showNotification }),
    liveModalOpen && /* @__PURE__ */ jsx(LiveStreamModal, { open: liveModalOpen, onClose: () => setLiveModalOpen(false), user }),
    locationModalOpen && /* @__PURE__ */ jsx(LocationSendModal, {
      onClose: () => setLocationModalOpen(false),
      showNotification,
      onSend: async (loc) => {
        setLocationModalOpen(false);
        await sendMessage(loc.label || "位置情報", "location", { lat: loc.lat, lng: loc.lng, label: loc.label });
      }
    }),
    pollModalOpen && /* @__PURE__ */ jsx(PollCreateModal, {
      onClose: () => setPollModalOpen(false),
      showNotification,
      onSend: async (p) => {
        setPollModalOpen(false);
        await sendMessage(p.question, "poll", { options: p.options, multiple: p.multiple, votes: {} });
      }
    }),
    !groupSettingsOpen && plusMenuOpen && /* @__PURE__ */ jsxs("div", { className: "absolute bottom-16 left-4 right-4 max-h-[65dvh] overflow-y-auto bg-white rounded-3xl p-4 shadow-2xl grid grid-cols-4 gap-4 animate-in slide-in-from-bottom-4 z-20", children: [
      /* @__PURE__ */ jsxs("label", { className: "flex flex-col items-center gap-2 cursor-pointer", children: [
        /* @__PURE__ */ jsx("div", { className: "p-3 bg-green-50 rounded-2xl", children: /* @__PURE__ */ jsx(ImageIcon, { className: "w-6 h-6 text-green-500" }) }),
        /* @__PURE__ */ jsx("span", { className: "text-[10px] font-bold", children: "\u753B\u50CF" }),
        /* @__PURE__ */ jsx("input", { type: "file", multiple: true, className: "hidden", accept: "image/*", onChange: (e) => handleFileUpload(e, (d, t, f, i) => sendMessage(d, t, {}, f, i > 0)) })
      ] }),
      /* @__PURE__ */ jsxs("label", { className: "flex flex-col items-center gap-2 cursor-pointer", children: [
        /* @__PURE__ */ jsx("div", { className: "p-3 bg-blue-50 rounded-2xl", children: /* @__PURE__ */ jsx(Play, { className: "w-6 h-6 text-blue-500" }) }),
        /* @__PURE__ */ jsx("span", { className: "text-[10px] font-bold", children: "\u52D5\u753B" }),
        /* @__PURE__ */ jsx("input", { type: "file", multiple: true, className: "hidden", accept: "video/*", onChange: (e) => handleFileUpload(e, (d, t, f, i) => sendMessage(d, t, {}, f, i > 0)) })
      ] }),
      /* @__PURE__ */ jsxs("label", { className: "flex flex-col items-center gap-2 cursor-pointer", children: [
        /* @__PURE__ */ jsx("div", { className: "p-3 bg-gray-100 rounded-2xl", children: /* @__PURE__ */ jsx(Paperclip, { className: "w-6 h-6 text-gray-600" }) }),
        /* @__PURE__ */ jsx("span", { className: "text-[10px] font-bold", children: "\u30D5\u30A1\u30A4\u30EB" }),
        /* @__PURE__ */ jsx("input", { type: "file", multiple: true, className: "hidden", onChange: (e) => handleFileUpload(e, (d, t, f, i) => sendMessage(d, t, {}, f, i > 0)) })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex flex-col items-center gap-2 cursor-pointer", onClick: () => setContactModalOpen(true), children: [
        /* @__PURE__ */ jsx("div", { className: "p-3 bg-yellow-50 rounded-2xl", children: /* @__PURE__ */ jsx(Contact, { className: "w-6 h-6 text-yellow-500" }) }),
        /* @__PURE__ */ jsx("span", { className: "text-[10px] font-bold", children: "\u9023\u7D61\u5148" })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex flex-col items-center gap-2 cursor-pointer", onClick: () => setCardModalOpen(true), children: [
        /* @__PURE__ */ jsx("div", { className: "p-3 bg-pink-50 rounded-2xl", children: /* @__PURE__ */ jsx(Gift, { className: "w-6 h-6 text-pink-500" }) }),
        /* @__PURE__ */ jsx("span", { className: "text-[10px] font-bold", children: "\u30AB\u30FC\u30C9" })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex flex-col items-center gap-2 cursor-pointer", onClick: () => {
        if (!isGroup && partnerData) {
          setCoinModalTarget(partnerData);
          setPlusMenuOpen(false);
        } else {
          showNotification("\u30B0\u30EB\u30FC\u30D7\u3067\u306E\u9001\u91D1\u306F\u30D7\u30ED\u30D5\u30A3\u30FC\u30EB\u304B\u3089\u884C\u3063\u3066\u304F\u3060\u3055\u3044");
        }
      }, children: [
        /* @__PURE__ */ jsx("div", { className: "p-3 bg-orange-50 rounded-2xl", children: /* @__PURE__ */ jsx(Coins, { className: "w-6 h-6 text-orange-500" }) }),
        /* @__PURE__ */ jsx("span", { className: "text-[10px] font-bold", children: "\u9001\u91D1" })
      ] }),
      jsx("button", { onClick: () => { setPlusMenuOpen(false); setChatToolsOpen(true); }, className: "flex flex-col items-center gap-2", "aria-label": "トークの便利機能", children: jsxs(Fragment, { children: [jsx("div", { className: "p-3 bg-green-50 rounded-2xl", children: jsx(Search, { className: "w-6 h-6 text-green-600" }) }), jsx("span", { className: "text-[10px] font-bold", children: "便利機能" })] }) }),
      /* @__PURE__ */ jsx(ChatPlusItems, { onLocation: () => { setPlusMenuOpen(false); setLocationModalOpen(true); }, onPoll: () => { setPlusMenuOpen(false); setPollModalOpen(true); } })
    ] }),
    !groupSettingsOpen && /* @__PURE__ */ jsxs("div", { className: "px-3 py-2 bg-[#f1f2f4] border-t border-gray-300 flex flex-col gap-1.5 relative z-10", children: [
      stickerMenuOpen && myStickerPacks.length > 0 && /* @__PURE__ */ jsxs("div", { className: "absolute bottom-full left-0 right-0 bg-gray-50 border-t h-72 flex flex-col shadow-2xl rounded-t-3xl overflow-hidden animate-in slide-in-from-bottom-2 z-20", children: [
        /* @__PURE__ */ jsx("div", { className: "flex-1 overflow-y-auto p-4 grid grid-cols-4 gap-4 content-start", children: myStickerPacks.find((p) => p.id === selectedPackId)?.stickers.map((s, i) => /* @__PURE__ */ jsxs("div", { className: "relative cursor-pointer hover:scale-110 active:scale-95 transition-transform drop-shadow-sm", onClick: () => sendMessage(s, "sticker", { packId: selectedPackId }), children: [
          /* @__PURE__ */ jsx("img", { src: typeof s === "string" ? s : s.image, className: "w-full aspect-square object-contain" }),
          typeof s !== "string" && s.audio && /* @__PURE__ */ jsx("div", { className: "absolute bottom-0 right-0 bg-black/20 text-white rounded-full p-1", children: /* @__PURE__ */ jsx(Volume2, { className: "w-3 h-3" }) })
        ] }, i)) }),
        /* @__PURE__ */ jsx("div", { className: "bg-white border-t flex overflow-x-auto p-2 gap-2 scrollbar-hide shrink-0", children: myStickerPacks.map((pack) => /* @__PURE__ */ jsx("div", { onClick: () => setSelectedPackId(pack.id), className: `flex-shrink-0 cursor-pointer p-2 rounded-xl transition-colors ${selectedPackId === pack.id ? "bg-gray-200" : "hover:bg-gray-100"}`, children: /* @__PURE__ */ jsx("img", { src: typeof pack.stickers[0] === "string" ? pack.stickers[0] : pack.stickers[0].image, className: "w-8 h-8 object-contain" }) }, pack.id)) })
      ] }),
      replyTo && /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between bg-gray-100 p-2 rounded-xl text-xs mb-1 border-l-4 border-green-500", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex flex-col max-w-[90%]", children: [
          /* @__PURE__ */ jsxs("span", { className: "font-bold text-green-600 mb-0.5", children: [
            allUsers.find((u) => u.uid === replyTo.senderId)?.name || "Unknown",
            " \u3078\u306E\u8FD4\u4FE1"
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "truncate text-gray-600 flex items-center gap-1", children: [
            replyTo.type === "image" && /* @__PURE__ */ jsx(ImageIcon, { className: "w-3 h-3" }),
            replyTo.type === "video" && /* @__PURE__ */ jsx(Video, { className: "w-3 h-3" }),
            ["image", "video"].includes(replyTo.type) ? replyTo.type === "image" ? "[\u753B\u50CF]" : "[\u52D5\u753B]" : replyTo.content || "[\u30E1\u30C3\u30BB\u30FC\u30B8]"
          ] })
        ] }),
        /* @__PURE__ */ jsx("button", { onClick: () => setReplyTo(null), className: "p-1 hover:bg-gray-200 rounded-full", children: /* @__PURE__ */ jsx(X, { className: "w-4 h-4 text-gray-500" }) })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-3", children: [
        /* @__PURE__ */ jsx("button", { onClick: () => setPlusMenuOpen(!plusMenuOpen), "aria-label": "トークメニュー", className: "p-1", children: /* @__PURE__ */ jsx(Plus, { className: "w-6 h-6 text-gray-400" }) }),
        !isRecording ? /* @__PURE__ */ jsx("textarea", { rows: 1, className: "chat-composer-input min-w-0 flex-1 bg-[#e6e6ea] rounded-2xl px-4 py-2 text-sm leading-5 resize-none max-h-28 focus:outline-none placeholder:text-[#9ca3af]", placeholder: "\u30E1\u30C3\u30BB\u30FC\u30B8\u3092\u5165\u529B", value: text, onChange: (e) => setText(e.target.value), onCompositionStart: () => { composingRef.current = true; }, onCompositionEnd: () => { composingRef.current = false; }, onKeyDown: (e) => { if (e.key === "Enter" && !e.shiftKey && !composingRef.current && !e.nativeEvent.isComposing && e.keyCode !== 229) { e.preventDefault(); sendMessage(text); } } }) : /* @__PURE__ */ jsx("div", { className: "flex-1 bg-red-50 rounded-full px-4 py-2 flex items-center justify-between animate-pulse", children: /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 text-red-500 font-bold text-[11px]", children: [
          /* @__PURE__ */ jsx("div", { className: "w-2 h-2 rounded-full bg-red-500 animate-ping" }),
          "\u9332\u97F3\u4E2D... ",
          Math.floor(recordingTime / 60),
          ":",
          (recordingTime % 60).toString().padStart(2, "0")
        ] }) }),
        /* @__PURE__ */ jsx("button", { onClick: () => setStickerMenuOpen(!stickerMenuOpen), className: `p-2 rounded-full bg-[#e6e6ea] hover:bg-gray-300 ${stickerMenuOpen ? "text-green-500" : "text-gray-500"}`, children: /* @__PURE__ */ jsx(Smile, { className: "w-4 h-4" }) }),
        !isRecording ? /* @__PURE__ */ jsx("button", { onClick: startRecording, className: "p-2 rounded-full bg-[#e6e6ea] text-gray-500 hover:bg-gray-300", children: /* @__PURE__ */ jsx(Mic, { className: "w-4 h-4" }) }) : /* @__PURE__ */ jsxs("div", { className: "flex gap-2", children: [
          /* @__PURE__ */ jsx("button", { onClick: cancelRecording, className: "p-2 rounded-full bg-gray-200 text-gray-500 hover:bg-gray-300", title: "\u30AD\u30E3\u30F3\u30BB\u30EB", children: /* @__PURE__ */ jsx(Trash2, { className: "w-4 h-4" }) }),
          /* @__PURE__ */ jsx("button", { onClick: stopRecording, className: "p-2 rounded-full bg-red-500 text-white hover:bg-red-600 animate-bounce", title: "\u505C\u6B62\u3057\u3066\u9001\u4FE1", children: /* @__PURE__ */ jsx(StopCircle, { className: "w-4 h-4 fill-current" }) })
        ] }),
        (text || isUploading) && /* @__PURE__ */ jsx("button", { onClick: () => sendMessage(text), disabled: !text && !isUploading, className: `p-2 rounded-full ${text ? "text-green-500" : "text-gray-300"}`, children: isUploading ? /* @__PURE__ */ jsxs("div", { className: "relative", children: [
          /* @__PURE__ */ jsx(Loader2, { className: "w-5 h-5 animate-spin text-green-500" }),
          uploadProgress > 0 && /* @__PURE__ */ jsxs("div", { className: "absolute top-full left-1/2 -translate-x-1/2 text-[8px] font-bold mt-1", children: [
            uploadProgress,
            "%"
          ] })
        ] }) : /* @__PURE__ */ jsx(Send, { className: "w-5 h-5" }) })
      ] })
    ] }),
    viewProfile && /* @__PURE__ */ jsx(FriendProfileModal, { friend: viewProfile, onClose: () => setViewProfile(null), onAddFriend: addFriendById, onStartChat: async (uid) => {
      // トーク開始時は「友だち追加」も同時に行う
      try {
        await addFriendById?.(uid);
      } catch {
      }
      await startChatWithUser?.(uid);
      setViewProfile(null);
    }, onTransfer: () => {
      setCoinModalTarget(viewProfile);
      setViewProfile(null);
    }, myUid: user.uid, myProfile: profile, allUsers, showNotification }),
    coinModalTarget && /* @__PURE__ */ jsx(CoinTransferModal, { onClose: () => setCoinModalTarget(null), myWallet: profile.wallet, myUid: user.uid, targetUid: coinModalTarget.uid, targetName: coinModalTarget.name, showNotification })
  ] });
};
const VoomView = ({ user, allUsers, profile, posts, showNotification, db: db2, appId: appId2, onLoadMore, hasMore, loadingMore }) => {
  const [content, setContent] = useState("");
  const [mediaFile, setMediaFile] = useState(null);
  const [mediaPreview, setMediaPreview] = useState(null);
  const [mediaType, setMediaType] = useState("image");
  const [isUploading, setIsUploading] = useState(false);
  const listRef = useRef(null);
  const sentinelRef = useRef(null);

  useEffect(() => {
    if (!onLoadMore) return;
    const root = listRef.current;
    const target = sentinelRef.current;
    if (!root || !target) return;
    const obs = new IntersectionObserver(
      (entries) => {
        const e = entries[0];
        if (e?.isIntersecting && hasMore && !loadingMore) {
          onLoadMore();
        }
      },
      { root, rootMargin: "250px" }
    );
    obs.observe(target);
    return () => obs.disconnect();
  }, [onLoadMore, hasMore, loadingMore]);

  useEffect(() => {
    return () => {
      if (mediaPreview && mediaPreview.startsWith("blob:")) URL.revokeObjectURL(mediaPreview);
    };
  }, [mediaPreview]);

  const readAsDataURL = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (ev) => resolve(ev.target.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  const uploadChunksBase64 = async (postId, file) => {
    const chunkCount = Math.ceil(file.size / CHUNK_SIZE);
    const CONCURRENCY = 5;
    const executing = new Set();
    for (let i = 0; i < chunkCount; i++) {
      const start = i * CHUNK_SIZE;
      const end = Math.min(start + CHUNK_SIZE, file.size);
      const blobSlice = file.slice(start, end);
      const p = new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = async (e) => {
          try {
            const base64Data = e.target.result.split(",")[1];
            await setDoc(doc(db2, "artifacts", appId2, "public", "data", "posts", postId, "chunks", `${i}`), { data: base64Data, index: i });
            resolve(null);
          } catch (err) {
            reject(err);
          }
        };
        reader.onerror = reject;
        reader.readAsDataURL(blobSlice);
      });
      const pWrapper = p.then(() => executing.delete(pWrapper));
      executing.add(pWrapper);
      if (executing.size >= CONCURRENCY) {
        await Promise.race(executing);
      }
    }
    await Promise.all(executing);
    return chunkCount;
  };

  const postMessage = async () => {
    if (profile?.isBanned) return showNotification("アカウントが利用停止されています 🚫");
    if ((!content && !mediaFile) || isUploading) return;

    setIsUploading(true);
    try {
      const newPostRef = doc(collection(db2, "artifacts", appId2, "public", "data", "posts"));
      let hasChunks = false;
      let chunkCount = 0;
      let storedMedia = null;
      let mimeType = null;

      if (mediaFile) {
        mimeType = mediaFile.type || null;
        if (mediaFile.size > CHUNK_SIZE) {
          hasChunks = true;
          storedMedia = null;
          chunkCount = await uploadChunksBase64(newPostRef.id, mediaFile);
        } else {
          storedMedia = await readAsDataURL(mediaFile);
          hasChunks = false;
          chunkCount = 0;
        }
      }

      await setDoc(newPostRef, {
        userId: user.uid,
        content,
        media: storedMedia,
        mediaType,
        mimeType,
        hasChunks,
        chunkCount,
        likes: [],
        comments: [],
        createdAt: serverTimestamp()
      });

      setContent("");
      setMediaFile(null);
      if (mediaPreview && mediaPreview.startsWith("blob:")) URL.revokeObjectURL(mediaPreview);
      setMediaPreview(null);
      showNotification("投稿しました");
    } catch (e) {
      console.error(e);
      showNotification("投稿に失敗しました");
    } finally {
      setIsUploading(false);
    }
  };

  const handleVoomFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (mediaPreview && mediaPreview.startsWith("blob:")) URL.revokeObjectURL(mediaPreview);
    setMediaFile(file);
    try {
      setMediaPreview(URL.createObjectURL(file));
    } catch {
      setMediaPreview(null);
    }
    setMediaType(file.type.startsWith("video") ? "video" : "image");
  };

  return /* @__PURE__ */ jsxs("div", { className: "flex flex-col h-full bg-gray-50", children: [
    /* @__PURE__ */ jsx("div", { className: "bg-white p-4 border-b shrink-0", children: /* @__PURE__ */ jsx("h1", { className: "text-xl font-bold", children: "VOOM" }) }),
    /* @__PURE__ */ jsxs("div", { ref: listRef, className: "flex-1 overflow-y-auto scrollbar-hide pb-20", children: [
      /* @__PURE__ */ jsxs("div", { className: "bg-white p-4 mb-2", children: [
        /* @__PURE__ */ jsx("textarea", { className: "w-full text-sm outline-none resize-none min-h-[60px]", placeholder: "何をしていますか？", value: content, onChange: (e) => setContent(e.target.value) }),
        mediaPreview && /* @__PURE__ */ jsxs("div", { className: "relative mt-2", children: [
          mediaType === "video" ? /* @__PURE__ */ jsx("video", { src: mediaPreview, className: "w-full rounded-xl bg-black", controls: true }) : /* @__PURE__ */ jsx("img", { src: mediaPreview, className: "max-h-60 rounded-xl" }),
          /* @__PURE__ */ jsx("button", { onClick: () => {
            if (mediaPreview && mediaPreview.startsWith("blob:")) URL.revokeObjectURL(mediaPreview);
            setMediaPreview(null);
            setMediaFile(null);
          }, className: "absolute top-1 right-1 bg-black/50 text-white rounded-full p-1", children: /* @__PURE__ */ jsx(X, { className: "w-3 h-3" }) })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "flex justify-between items-center pt-2 border-t mt-2", children: [
          /* @__PURE__ */ jsxs("label", { className: "cursor-pointer p-2 flex items-center gap-2", children: [
            /* @__PURE__ */ jsx(ImageIcon, { className: "w-5 h-5 text-gray-400" }),
            /* @__PURE__ */ jsx("input", { type: "file", className: "hidden", accept: "image/*,video/*", onChange: handleVoomFileUpload })
          ] }),
          /* @__PURE__ */ jsx("button", { onClick: postMessage, disabled: isUploading, className: `text-xs font-bold px-4 py-2 rounded-full ${content || mediaFile ? "bg-green-500 text-white" : "bg-gray-100 text-gray-400"}`, children: "投稿" })
        ] })
      ] }),
      posts.map((p) => /* @__PURE__ */ jsx(PostItem, { post: p, user, allUsers, db: db2, appId: appId2, profile, showNotification }, p.id)),
      /* @__PURE__ */ jsx("div", { ref: sentinelRef, className: "h-8" })
    ] })
  ] });
};
const ProfileEditView = ({ user, profile, setView, showNotification, copyToClipboard }) => {
  const [edit, setEdit] = useState(profile || {});
  useEffect(() => {
    if (profile) setEdit((prev) => !prev || Object.keys(prev).length === 0 ? { ...profile } : { ...profile, name: prev.name, id: prev.id, status: prev.status, birthday: prev.birthday, avatar: prev.avatar, cover: prev.cover });
  }, [profile]);
  const handleSave = () => {
    updateDoc(doc(db, "artifacts", appId, "public", "data", "users", user.uid), edit);
    try { if (user?.isAnonymous) localStorage.setItem("guestProfile", JSON.stringify(edit)); } catch { }
    showNotification("\u4FDD\u5B58\u3057\u307E\u3057\u305F \u2705");
  };
  return /* @__PURE__ */ jsxs("div", { className: "flex flex-col h-full bg-white", children: [
    /* @__PURE__ */ jsxs("div", { className: "p-4 border-b flex items-center gap-4 sticky top-0 bg-white shrink-0", children: [
      /* @__PURE__ */ jsx(ChevronLeft, { className: "w-6 h-6 cursor-pointer", onClick: () => setView("home") }),
      /* @__PURE__ */ jsx("span", { className: "font-bold", children: "\u8A2D\u5B9A" })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "flex-1 overflow-y-auto pb-8", children: [
      /* @__PURE__ */ jsxs("div", { className: "w-full h-48 relative bg-gray-200", children: [
        /* @__PURE__ */ jsx("img", { src: edit.cover, className: "w-full h-full object-cover" }),
        /* @__PURE__ */ jsxs("label", { className: "absolute inset-0 flex items-center justify-center bg-black/20 text-white font-bold cursor-pointer opacity-0 hover:opacity-100 transition-opacity", children: [
          "\u80CC\u666F\u5909\u66F4",
          /* @__PURE__ */ jsx("input", { type: "file", className: "hidden", accept: "image/*", onChange: (e) => handleCompressedUpload(e, (d) => setEdit({ ...edit, cover: d })) })
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "px-8 -mt-12 flex flex-col items-center gap-6", children: [
        /* @__PURE__ */ jsxs("div", { className: "relative", children: [
          /* @__PURE__ */ jsx("img", { src: edit.avatar, className: "w-24 h-24 rounded-3xl border-4 border-white object-cover" }),
          /* @__PURE__ */ jsxs("label", { className: "absolute bottom-0 right-0 bg-green-500 p-2 rounded-full text-white cursor-pointer", children: [
            /* @__PURE__ */ jsx(CameraIcon, { className: "w-4 h-4" }),
            /* @__PURE__ */ jsx("input", { type: "file", className: "hidden", accept: "image/*", onChange: (e) => handleCompressedUpload(e, (d) => setEdit({ ...edit, avatar: d })) })
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "w-full space-y-4", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "text-xs font-bold text-gray-400", children: "\u540D\u524D" }),
            /* @__PURE__ */ jsx("input", { className: "w-full border-b py-2 outline-none", value: edit.name || "", onChange: (e) => setEdit({ ...edit, name: e.target.value }) })
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "text-xs font-bold text-gray-400", children: "ID" }),
            /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 border-b py-2", children: [
              /* @__PURE__ */ jsx("span", { className: "flex-1 font-mono text-gray-600", children: edit.id }),
              /* @__PURE__ */ jsx("button", { onClick: () => copyToClipboard(edit.id), className: "p-1 hover:bg-gray-100 rounded-full", children: /* @__PURE__ */ jsx(Copy, { className: "w-4 h-4 text-gray-500" }) })
            ] })
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "text-xs font-bold text-gray-400", children: "\u8A95\u751F\u65E5" }),
            /* @__PURE__ */ jsx("input", { type: "date", className: "w-full border-b py-2 outline-none bg-transparent", value: edit.birthday || "", onChange: (e) => setEdit({ ...edit, birthday: e.target.value }) })
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "text-xs font-bold text-gray-400", children: "\u3072\u3068\u3053\u3068" }),
            /* @__PURE__ */ jsx("input", { className: "w-full border-b py-2 outline-none", value: edit.status || "", onChange: (e) => setEdit({ ...edit, status: e.target.value }) })
          ] }),
          /* @__PURE__ */ jsx("button", { onClick: handleSave, className: "w-full bg-green-500 text-white py-4 rounded-2xl font-bold shadow-lg", children: "\u4FDD\u5B58" }),
          /* @__PURE__ */ jsx("button", { onClick: () => { try { if (user?.isAnonymous) localStorage.setItem("guestProfile", JSON.stringify(edit)); } catch { } signOut(auth); }, className: "w-full bg-gray-100 text-red-500 py-4 rounded-2xl font-bold mt-4", children: "\u30ED\u30B0\u30A2\u30A6\u30C8" })
        ] })
      ] })
    ] })
  ] });
};
const QRScannerView = ({ user, setView, addFriendById }) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(0);
  const scanningRef = useRef(false);
  const jsqrRef = useRef(null);
  const barcodeDetectorRef = useRef(null);
  const detectBusyRef = useRef(false);
  const [scanning, setScanning] = useState(false);
  const [qrError, setQrError] = useState("");

  useEffect(() => {
    let mounted = true;

    // Native QR detection (Chrome/Edge/Android etc.)
    try {
      if (typeof window !== "undefined" && "BarcodeDetector" in window) {
        barcodeDetectorRef.current = new window.BarcodeDetector({ formats: ["qr_code"] });
      }
    } catch {
      barcodeDetectorRef.current = null;
    }

    // jsQR fallback (requires dependency/bundler to provide it)
    import("jsqr").then((m) => {
      if (!mounted) return;
      jsqrRef.current = m?.default || m;
    }).catch(() => {});

    return () => { mounted = false; };
  }, []);

  const stopScanner = useCallback(() => {
    scanningRef.current = false;
    setScanning(false);
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = 0;

    const s = streamRef.current || (videoRef.current ? videoRef.current.srcObject : null);
    if (s && typeof s.getTracks === "function") {
      try { s.getTracks().forEach((t) => t.stop()); } catch { }
    }
    streamRef.current = null;
    if (videoRef.current) {
      try { videoRef.current.srcObject = null; } catch { }
    }
  }, []);

  useEffect(() => {
    return () => stopScanner();
  }, [stopScanner]);

  const startScanner = useCallback(async () => {
    setQrError("");
    setScanning(true);
    scanningRef.current = true;

    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }
      });
      streamRef.current = mediaStream;

      const v = videoRef.current;
      if (!v) return;

      v.srcObject = mediaStream;
      v.setAttribute("playsinline", "true");

      await v.play().catch(() => {});

      const scan = () => {
        if (!scanningRef.current) return;

        const video = videoRef.current;
        const c = canvasRef.current;
        if (video && c && video.readyState >= 2) {
          const vw = video.videoWidth || 0;
          const vh = video.videoHeight || 0;
          if (vw > 0 && vh > 0) {
            c.width = vw;
            c.height = vh;
            const ctx = c.getContext("2d", { willReadFrequently: true });
            if (ctx) {
              ctx.drawImage(video, 0, 0, vw, vh);

              // 1) Prefer native BarcodeDetector when available (no extra deps)
              const detector = barcodeDetectorRef.current;
              if (detector && !detectBusyRef.current) {
                detectBusyRef.current = true;
                detector.detect(c).then((codes) => {
                  detectBusyRef.current = false;
                  if (!scanningRef.current) return;
                  const v = codes && codes[0] && (codes[0].rawValue || codes[0].data || codes[0].value);
                  if (v) {
                    stopScanner();
                    addFriendById(v);
                  }
                }).catch(() => {
                  detectBusyRef.current = false;
                });
              }

              // 2) Fallback to jsQR (sync) if bundled
              const jsqr = jsqrRef.current || window.jsQR;
              if (jsqr) {
                const imageData = ctx.getImageData(0, 0, vw, vh);
                const code = jsqr(imageData.data, vw, vh, { inversionAttempts: "attemptBoth" });
                if (code?.data) {
                  stopScanner();
                  addFriendById(code.data);
                  return;
                }
              }

              // 3) If neither works, show a helpful message once
              if (!detector && !jsqr) {
                setQrError("このブラウザはQR読み取りに対応していません（Chrome/Edge推奨）");
              }
            }
          }
        }
        rafRef.current = requestAnimationFrame(scan);
      };

      rafRef.current = requestAnimationFrame(scan);
    } catch (err) {
      console.error(err);
      setQrError("カメラを開始できませんでした（権限/HTTPS/端末設定を確認）");
      stopScanner();
    }
  }, [addFriendById, stopScanner]);

  const onPickImage = useCallback((file) => {
    if (!file) return;
    setQrError("");
    const r = new FileReader();
    r.onload = async (ev) => {
      try {
        const dataUrl = ev?.target?.result;
        if (!dataUrl) return;

        // Use createImageBitmap when available (faster & more reliable).
        let bitmap = null;
        try {
          const blob = await (await fetch(dataUrl)).blob();
          bitmap = await createImageBitmap(blob);
        } catch { /* ignore */ }

        const c = document.createElement("canvas");
        const ctx = c.getContext("2d", { willReadFrequently: true });
        if (!ctx) return;

        if (bitmap) {
          c.width = bitmap.width;
          c.height = bitmap.height;
          ctx.drawImage(bitmap, 0, 0);
        } else {
          const img = new Image();
          img.onload = async () => {
            c.width = img.width;
            c.height = img.height;
            ctx.drawImage(img, 0, 0);

            const detector = barcodeDetectorRef.current;
            if (detector) {
              try {
                const codes = await detector.detect(c);
                const v = codes && codes[0] && (codes[0].rawValue || codes[0].data || codes[0].value);
                if (v) { addFriendById(v); return; }
              } catch { /* ignore */ }
            }

            const jsqr = jsqrRef.current || window.jsQR;
            if (jsqr) {
              const imageData = ctx.getImageData(0, 0, c.width, c.height);
              const code = jsqr(imageData.data, c.width, c.height, { inversionAttempts: "attemptBoth" });
              if (code?.data) addFriendById(code.data);
              else setQrError("QRコードが見つかりませんでした");
              return;
            }

            setQrError("QR読み取りに対応していないブラウザです（Chrome/Edge推奨）");
          };
          img.src = dataUrl;
          return;
        }

        const detector = barcodeDetectorRef.current;
        if (detector) {
          try {
            const codes = await detector.detect(c);
            const v = codes && codes[0] && (codes[0].rawValue || codes[0].data || codes[0].value);
            if (v) { addFriendById(v); return; }
          } catch { /* ignore */ }
        }

        const jsqr = jsqrRef.current || window.jsQR;
        if (jsqr) {
          const imageData = ctx.getImageData(0, 0, c.width, c.height);
          const code = jsqr(imageData.data, c.width, c.height, { inversionAttempts: "attemptBoth" });
          if (code?.data) addFriendById(code.data);
          else setQrError("QRコードが見つかりませんでした");
        } else {
          setQrError("QR読み取りに対応していないブラウザです（Chrome/Edge推奨）");
        }
      } catch (e) {
        console.error(e);
        setQrError("画像の読み込みに失敗しました");
      }
    };
    r.readAsDataURL(file);
  }, [addFriendById]);

  return /* @__PURE__ */ jsxs("div", { className: "flex flex-col h-full bg-white", children: [
    /* @__PURE__ */ jsxs("div", { className: "p-4 border-b flex items-center gap-4", children: [
      /* @__PURE__ */ jsx(ChevronLeft, { className: "w-6 h-6 cursor-pointer", onClick: () => { stopScanner(); setView("home"); } }),
      /* @__PURE__ */ jsx("span", { className: "font-bold", children: "QR" })
    ] }),
    /* @__PURE__ */ jsx("div", { className: "flex-1 overflow-y-auto p-8", children: /* @__PURE__ */ jsxs("div", { className: "flex flex-col items-center justify-center gap-6 min-h-full", children: [
      qrError ? /* @__PURE__ */ jsx("div", { className: "text-sm text-red-500", children: qrError }) : null,
      scanning ? /* @__PURE__ */ jsxs("div", { className: "relative w-64 h-64 border-4 border-green-500 rounded-3xl overflow-hidden", children: [
        /* @__PURE__ */ jsx("video", { ref: videoRef, className: "w-full h-full object-cover", muted: true, playsInline: true }),
        /* @__PURE__ */ jsx("canvas", { ref: canvasRef, className: "hidden" })
      ] }) : /* @__PURE__ */ jsx("div", { className: "bg-white p-6 rounded-[40px] shadow-xl border", children: /* @__PURE__ */ jsx("img", { src: `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${user?.uid}`, className: "w-48 h-48", alt: "my-qr" }) }),
      /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-4 w-full", children: [
        /* @__PURE__ */ jsxs("button", { onClick: startScanner, className: "flex flex-col items-center gap-2 bg-gray-50 p-4 rounded-3xl border", children: [
          /* @__PURE__ */ jsx(Maximize, { className: "w-6 h-6 text-green-500" }),
          /* @__PURE__ */ jsx("span", { children: "スキャン" })
        ] }),
        /* @__PURE__ */ jsxs("label", { className: "flex flex-col items-center gap-2 bg-gray-50 p-4 rounded-3xl border cursor-pointer", children: [
          /* @__PURE__ */ jsx(Upload, { className: "w-6 h-6 text-blue-500" }),
          /* @__PURE__ */ jsx("span", { children: "読込" }),
          /* @__PURE__ */ jsx("input", { type: "file", className: "hidden", accept: "image/*", onChange: (e) => onPickImage(e?.target?.files?.[0]) })
        ] })
      ] })
    ] }) })
  ] });
};
const AvatarWithFallback = ({ src, name, className, fallbackClassName }) => {
  const [hasError, setHasError] = useState(false);
  const initial = (name || "h").trim().charAt(0).toLowerCase() || "h";
  if (!src || hasError) {
    return /* @__PURE__ */ jsx("div", { className: `${className} ${fallbackClassName} flex items-center justify-center text-white text-2xl font-medium`, children: initial });
  }
  return /* @__PURE__ */ jsx("img", { src, className, loading: "lazy", onError: () => setHasError(true), alt: name || "avatar" });
};
const HomeView = ({ user, profile, allUsers, chats, setView, setActiveChatId, setSearchModalOpen, startChatWithUser, showNotification }) => {
  const [liveModalOpen, setLiveModalOpen] = useState(false);
  const [tab, setTab] = useState("chats");
  const [selectedFriend, setSelectedFriend] = useState(null);
  const [coinModalTarget, setCoinModalTarget] = useState(null);
  const [openChatMenuId, setOpenChatMenuId] = useState(null);
  const [openFriendMenuId, setOpenFriendMenuId] = useState(null);
  const hiddenFriendUids = useMemo(() => new Set(profile?.hiddenFriends || []), [profile?.hiddenFriends]);
  const talkFriendUids = useMemo(() => {
    const s = /* @__PURE__ */ new Set();
    (chats || []).forEach((c) => {
      if (!c || c.isGroup) return;
      const parts = c.participants || [];
      if (!parts.includes(user.uid)) return;
      const other = parts.find((p) => p && p !== user.uid);
      if (other) s.add(other);
    });
    return s;
  }, [chats, user.uid]);
  const directFriendUids = useMemo(() => {
    const s = new Set(profile?.friends || []);
    talkFriendUids.forEach((uid) => s.add(uid));
    return s;
  }, [profile?.friends, talkFriendUids]);
  const talkFriendCount = talkFriendUids.size;
  const groupChatCount = useMemo(() => (chats || []).filter((c) => c?.isGroup).length, [chats]);
  const friendsListAll = useMemo(
    () => allUsers.filter((u) => u?.uid && u.uid !== user.uid && directFriendUids.has(u.uid)),
    [allUsers, directFriendUids, user.uid]
  );
  const directFriendsListAll = useMemo(
    () => allUsers.filter((u) => directFriendUids.has(u.uid)),
    [allUsers, directFriendUids]
  );
  const visibleFriendsList = useMemo(
    () => friendsListAll.filter((u) => !hiddenFriendUids.has(u.uid)),
    [friendsListAll, hiddenFriendUids]
  );
  const hiddenFriendsList = useMemo(
    () => friendsListAll.filter((u) => hiddenFriendUids.has(u.uid)),
    [friendsListAll, hiddenFriendUids]
  );
  const friendsOfFriendsCount = useMemo(() => {
    const fof = /* @__PURE__ */ new Set();
    directFriendsListAll.forEach((f) => {
      const ff = f?.friends || [];
      ff.forEach((uid) => {
        if (!uid) return;
        if (uid === user.uid) return;
        if (directFriendUids.has(uid)) return;
        fof.add(uid);
      });
    });
    return fof.size;
  }, [directFriendsListAll, user.uid, directFriendUids]);
  const getMutualCount = useCallback((friend) => {
    const ff = friend?.friends || [];
    let n = 0;
    for (const uid of ff) {
      if (!uid || uid === user.uid) continue;
      if (directFriendUids.has(uid)) n++;
    }
    return n;
  }, [directFriendUids, user.uid]);
  const getFofCandidateCount = useCallback((friend) => {
    const ff = friend?.friends || [];
    let n = 0;
    for (const uid of ff) {
      if (!uid || uid === user.uid) continue;
      if (!directFriendUids.has(uid)) n++;
    }
    return n;
  }, [directFriendUids, user.uid]);
  const handleHideChat = async (e, chatId) => {
    e.stopPropagation();
    setOpenChatMenuId(null);
    if (!window.confirm("\u3053\u306E\u30C8\u30FC\u30AF\u3092\u975E\u8868\u793A\u306B\u3057\u307E\u3059\u304B\uFF1F\n\uFF08\u30C8\u30FC\u30AF\u5C65\u6B74\u306F\u524A\u9664\u3055\u308C\u307E\u305B\u3093\uFF09")) return;
    try {
      const userRef = doc(db, "artifacts", appId, "public", "data", "users", user.uid);
      const updatePayload = {
        hiddenChats: arrayUnion(chatId)
      };
      const targetChat = (chats || []).find((c) => c?.id === chatId);
      if (targetChat && !targetChat.isGroup) {
        const partnerUid = (targetChat.participants || []).find((p) => p && p !== user.uid);
        if (partnerUid) {
          updatePayload.hiddenFriends = arrayUnion(partnerUid);
        }
      }
      await updateDoc(userRef, updatePayload);
      showNotification("\u975E\u8868\u793A\u306B\u3057\u307E\u3057\u305F");
    } catch (e2) {
      showNotification("\u30A8\u30E9\u30FC\u304C\u767A\u751F\u3057\u307E\u3057\u305F");
    }
  };
  const handleDeleteChat = async (e, chatId) => {
    e.stopPropagation();
    setOpenChatMenuId(null);
    if (!window.confirm("\u3053\u306E\u30C8\u30FC\u30AF\u3092\u524A\u9664\uFF08\u9000\u51FA\uFF09\u3057\u307E\u3059\u304B\uFF1F\n\u76F8\u624B\u3068\u306E\u30C8\u30FC\u30AF\u30EA\u30B9\u30C8\u304B\u3089\u3082\u524A\u9664\u3055\u308C\u308B\u53EF\u80FD\u6027\u304C\u3042\u308A\u307E\u3059\u3002")) return;
    try {
      await updateDoc(doc(db, "artifacts", appId, "public", "data", "chats", chatId), {
        participants: arrayRemove(user.uid)
      });
      showNotification("\u524A\u9664\u3057\u307E\u3057\u305F");
    } catch (e2) {
      showNotification("\u30A8\u30E9\u30FC\u304C\u767A\u751F\u3057\u307E\u3057\u305F");
    }
  };
  const handleHideFriend = async (e, friendUid) => {
    e.stopPropagation();
    setOpenFriendMenuId(null);
    if (!window.confirm("\u3053\u306E\u53CB\u3060\u3061\u3092\u975E\u8868\u793A\u306B\u3057\u307E\u3059\u304B\uFF1F\n\uFF08\u53CB\u3060\u3061\u95A2\u4FC2\u306F\u89E3\u9664\u3055\u308C\u307E\u305B\u3093\uFF09")) return;
    try {
      await updateDoc(doc(db, "artifacts", appId, "public", "data", "users", user.uid), {
        hiddenFriends: arrayUnion(friendUid)
      });
      showNotification("\u975E\u8868\u793A\u306B\u3057\u307E\u3057\u305F");
    } catch (e2) {
      showNotification("\u30A8\u30E9\u30FC\u304C\u767A\u751F\u3057\u307E\u3057\u305F");
    }
  };
  const handleUnhideFriend = async (e, friendUid) => {
    e.stopPropagation();
    setOpenFriendMenuId(null);
    try {
      const userRef = doc(db, "artifacts", appId, "public", "data", "users", user.uid);
      const relatedDirectChatIds = (chats || []).filter((c) => !c?.isGroup && (c.participants || []).includes(user.uid) && (c.participants || []).includes(friendUid)).map((c) => c.id);
      const updatePayload = {
        hiddenFriends: arrayRemove(friendUid)
      };
      if (relatedDirectChatIds.length > 0) {
        updatePayload.hiddenChats = arrayRemove(...relatedDirectChatIds);
      }
      await updateDoc(userRef, updatePayload);
      showNotification("\u975E\u8868\u793A\u3092\u89E3\u9664\u3057\u307E\u3057\u305F");
    } catch (e2) {
      showNotification("\u30A8\u30E9\u30FC\u304C\u767A\u751F\u3057\u307E\u3057\u305F");
    }
  };
  return /* @__PURE__ */ jsxs(
    "div",
    {
      className: "flex flex-col h-full bg-white",
      onClick: () => {
        setOpenChatMenuId(null);
        setOpenFriendMenuId(null);
      },
      children: [
        /* @__PURE__ */ jsxs("div", { className: "p-4 border-b flex justify-between items-center bg-white shrink-0", children: [
          /* @__PURE__ */ jsx("h1", { className: "text-xl font-bold", children: "\u30DB\u30FC\u30E0" }),
          /* @__PURE__ */ jsxs("div", { className: "flex gap-4 items-center flex-nowrap shrink-0", children: [
            /* @__PURE__ */ jsx(Store, { className: "w-6 h-6 cursor-pointer text-orange-500", onClick: () => setView("sticker-store") }),
            /* @__PURE__ */ jsx(Gift, { className: "w-6 h-6 cursor-pointer text-pink-500", onClick: () => setView("birthday-cards") }),
            /* @__PURE__ */ jsx(Users, { className: "w-6 h-6 cursor-pointer", onClick: () => setView("group-create") }),
            /* @__PURE__ */ jsx(Search, { className: "w-6 h-6 cursor-pointer", onClick: () => setSearchModalOpen(true) }),
            /* @__PURE__ */ jsx(UserPlus, { className: "w-6 h-6 cursor-pointer", onClick: () => setView("qr") }),
            /* @__PURE__ */ jsx("button", { onClick: () => setLiveModalOpen(true), className: "w-6 h-6 cursor-pointer text-red-500 hover:text-red-600 relative flex items-center justify-center bg-transparent border-0 p-0", title: "配信", "aria-label": "配信", children: /* @__PURE__ */ jsxs("span", { className: "relative flex items-center justify-center", children: [/* @__PURE__ */ jsx(Video, { className: "w-6 h-6" }), /* @__PURE__ */ jsx("span", { className: "absolute -top-1 -right-1 w-2 h-2 rounded-full bg-red-500 animate-pulse" })] }) }),
            /* @__PURE__ */ jsx(Settings, { className: "w-6 h-6 cursor-pointer", onClick: () => setView("profile") })
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "flex border-b", children: [
          /* @__PURE__ */ jsx(
            "button",
            {
              className: `flex-1 py-3 text-sm font-bold ${tab === "friends" ? "border-b-2 border-black" : "text-gray-400"}`,
              onClick: () => setTab("friends"),
              children: "\u53CB\u3060\u3061"
            }
          ),
          /* @__PURE__ */ jsx(
            "button",
            {
              className: `flex-1 py-3 text-sm font-bold ${tab === "hidden" ? "border-b-2 border-black" : "text-gray-400"}`,
              onClick: () => setTab("hidden"),
              children: "\u975E\u8868\u793A"
            }
          ),
          /* @__PURE__ */ jsx(
            "button",
            {
              className: `flex-1 py-3 text-sm font-bold ${tab === "chats" ? "border-b-2 border-black" : "text-gray-400"}`,
              onClick: () => setTab("chats"),
              children: "\u30C8\u30FC\u30AF"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "flex-1 overflow-y-auto scrollbar-hide", children: [
          /* @__PURE__ */ jsxs("div", { className: "p-4 flex items-center gap-4 hover:bg-gray-50 cursor-pointer border-b", onClick: () => setView("profile"), children: [
            /* @__PURE__ */ jsxs("div", { className: "relative", children: [
              /* @__PURE__ */ jsx("img", { src: profile?.avatar, className: "w-16 h-16 rounded-2xl object-cover border" }, profile?.avatar),
              isTodayBirthday(profile?.birthday) && /* @__PURE__ */ jsx("span", { className: "absolute -top-1 -right-1 text-base", children: "\u{1F382}" })
            ] }),
            /* @__PURE__ */ jsxs("div", { className: "flex-1", children: [
              /* @__PURE__ */ jsx("div", { className: "font-bold text-lg", children: profile?.name }),
              /* @__PURE__ */ jsxs("div", { className: "text-xs text-gray-400 font-mono", children: [
                "ID: ",
                profile?.id
              ] })
            ] })
          ] }),
          (tab === "friends" || tab === "hidden") && /* @__PURE__ */ jsx("div", { className: "px-4 pt-4", children: /* @__PURE__ */ jsxs("div", { className: "bg-gray-50 border rounded-3xl p-4 flex items-center justify-between", children: [
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("div", { className: "text-[10px] font-bold text-gray-400 uppercase tracking-widest", children: "\u53CB\u3060\u3061\u306E\u53CB\u3060\u3061" }),
              /* @__PURE__ */ jsx("div", { className: "text-xs text-gray-500 font-bold mt-1", children: "\u3042\u306A\u305F\u306E\u53CB\u3060\u3061\u7D4C\u7531\u3067\u3064\u306A\u304C\u308B\u4EBA\u6570\uFF08\u91CD\u8907\u306A\u3057\uFF09" })
            ] }),
            /* @__PURE__ */ jsx("div", { className: "text-2xl font-black text-gray-800", children: friendsOfFriendsCount })
          ] }) }),
          tab === "friends" && /* @__PURE__ */ jsx("div", { className: "pt-2", children: visibleFriendsList.length === 0 ? /* @__PURE__ */ jsx("div", { className: "text-center py-10 text-gray-400 text-sm", children: "\u53CB\u3060\u3061\u304C\u3044\u307E\u305B\u3093" }) : visibleFriendsList.map((friend) => /* @__PURE__ */ jsxs(
            "div",
            {
              className: "p-4 flex items-center gap-4 hover:bg-gray-50 cursor-pointer relative",
              onClick: () => setSelectedFriend(friend),
              children: [
                /* @__PURE__ */ jsxs("div", { className: "relative", children: [
                  /* @__PURE__ */ jsx("img", { src: friend.avatar, className: "w-12 h-12 rounded-xl object-cover border" }, friend.avatar),
                  isTodayBirthday(friend.birthday) && /* @__PURE__ */ jsx("span", { className: "absolute -top-1 -right-1 text-xs", children: "\u{1F382}" })
                ] }),
                /* @__PURE__ */ jsxs("div", { className: "flex-1 min-w-0", children: [
                  /* @__PURE__ */ jsx("div", { className: "font-bold text-sm truncate", children: friend.name }),
                  /* @__PURE__ */ jsx("div", { className: "text-xs text-gray-400 truncate", children: friend.status }),
                  /* @__PURE__ */ jsxs("div", { className: "text-[10px] text-gray-400 font-bold mt-0.5", children: [
                    "\u5171\u901A ",
                    getMutualCount(friend),
                    " \u30FB \u53CB\u3060\u3061\u306E\u53CB\u3060\u3061 ",
                    getFofCandidateCount(friend)
                  ] })
                ] }),
                /* @__PURE__ */ jsxs("div", { className: "relative ml-2", onClick: (e) => e.stopPropagation(), children: [
                  /* @__PURE__ */ jsx("button", { onClick: () => setOpenFriendMenuId(openFriendMenuId === friend.uid ? null : friend.uid), className: "p-2 hover:bg-gray-100 rounded-full text-gray-400", children: /* @__PURE__ */ jsx(MoreVertical, { className: "w-4 h-4" }) }),
                  openFriendMenuId === friend.uid && /* @__PURE__ */ jsx("div", { className: "absolute right-0 top-8 bg-white shadow-xl border rounded-xl overflow-hidden z-20 min-w-[140px] animate-in fade-in zoom-in-95 duration-100", children: /* @__PURE__ */ jsxs("button", { onClick: (e) => handleHideFriend(e, friend.uid), className: "w-full text-left px-4 py-3 text-xs font-bold text-gray-600 hover:bg-gray-50 flex items-center gap-2", children: [
                    /* @__PURE__ */ jsx(EyeOff, { className: "w-3 h-3" }),
                    " \u975E\u8868\u793A"
                  ] }) })
                ] })
              ]
            },
            friend.uid
          )) }),
          tab === "hidden" && /* @__PURE__ */ jsx("div", { className: "pt-2", children: hiddenFriendsList.length === 0 ? /* @__PURE__ */ jsx("div", { className: "text-center py-10 text-gray-400 text-sm", children: "\u975E\u8868\u793A\u306E\u53CB\u3060\u3061\u306F\u3042\u308A\u307E\u305B\u3093" }) : hiddenFriendsList.map((friend) => /* @__PURE__ */ jsxs(
            "div",
            {
              className: "p-4 flex items-center gap-4 hover:bg-gray-50 cursor-pointer relative",
              onClick: () => setSelectedFriend(friend),
              children: [
                /* @__PURE__ */ jsxs("div", { className: "relative", children: [
                  /* @__PURE__ */ jsx("img", { src: friend.avatar, className: "w-12 h-12 rounded-xl object-cover border" }, friend.avatar),
                  isTodayBirthday(friend.birthday) && /* @__PURE__ */ jsx("span", { className: "absolute -top-1 -right-1 text-xs", children: "\u{1F382}" })
                ] }),
                /* @__PURE__ */ jsxs("div", { className: "flex-1 min-w-0", children: [
                  /* @__PURE__ */ jsx("div", { className: "font-bold text-sm truncate", children: friend.name }),
                  /* @__PURE__ */ jsx("div", { className: "text-xs text-gray-400 truncate", children: friend.status })
                ] }),
                /* @__PURE__ */ jsxs(
                  "button",
                  {
                    onClick: (e) => handleUnhideFriend(e, friend.uid),
                    className: "px-3 py-2 bg-white border rounded-2xl text-xs font-bold text-gray-700 hover:bg-gray-50 flex items-center gap-2 shadow-sm",
                    children: [
                      /* @__PURE__ */ jsx(Eye, { className: "w-4 h-4" }),
                      "\u8868\u793A"
                    ]
                  }
                )
              ]
            },
            friend.uid
          )) }),
          tab === "chats" && /* @__PURE__ */ jsxs(Fragment, { children: [
            /* @__PURE__ */ jsx("div", { className: "px-4 pt-4", children: /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-3", children: [
              /* @__PURE__ */ jsxs("div", { className: "bg-gray-50 border rounded-3xl p-4 flex items-center justify-between", children: [
                /* @__PURE__ */ jsxs("div", { children: [
                  /* @__PURE__ */ jsx("div", { className: "text-[10px] font-bold text-gray-400 uppercase tracking-widest", children: "\u30C8\u30FC\u30AF\u53CB\u3060\u3061" }),
                  /* @__PURE__ */ jsx("div", { className: "text-xs text-gray-500 font-bold mt-1", children: "1\u5BFE1\u30C8\u30FC\u30AF\u306E\u4EBA\u6570" })
                ] }),
                /* @__PURE__ */ jsx("div", { className: "text-2xl font-black text-gray-800", children: talkFriendCount })
              ] }),
              /* @__PURE__ */ jsxs("div", { className: "bg-gray-50 border rounded-3xl p-4 flex items-center justify-between", children: [
                /* @__PURE__ */ jsxs("div", { children: [
                  /* @__PURE__ */ jsx("div", { className: "text-[10px] font-bold text-gray-400 uppercase tracking-widest", children: "\u30B0\u30EB\u30FC\u30D7" }),
                  /* @__PURE__ */ jsx("div", { className: "text-xs text-gray-500 font-bold mt-1", children: "\u53C2\u52A0\u4E2D\u306E\u6570" })
                ] }),
                /* @__PURE__ */ jsx("div", { className: "text-2xl font-black text-gray-800", children: groupChatCount })
              ] })
            ] }) }),
            chats.filter((chat) => !profile?.hiddenChats?.includes(chat.id)).sort((a, b) => (b.updatedAt?.seconds || 0) - (a.updatedAt?.seconds || 0)).map((chat) => {
              let name = chat.name, icon = chat.icon, partnerData = null;
              if (!chat.isGroup) {
                partnerData = allUsers.find((u) => u.uid === chat.participants.find((p) => p !== user.uid));
                if (partnerData) {
                  name = partnerData.name;
                  icon = partnerData.avatar;
                }
              }
              const unreadCount = chatUnread(user, chat);
              return /* @__PURE__ */ jsxs(
                "div",
                {
                  className: "p-4 flex items-center gap-4 hover:bg-gray-50 cursor-pointer relative group",
                  onClick: () => {
                    setActiveChatId(chat.id);
                    setView("chatroom");
                  },
                  children: [
                    /* @__PURE__ */ jsxs("div", { className: "relative", children: [
                      /* @__PURE__ */ jsx("img", { src: icon, className: "w-12 h-12 rounded-xl object-cover border" }, icon),
                      !chat.isGroup && partnerData && isTodayBirthday(partnerData.birthday) && /* @__PURE__ */ jsx("span", { className: "absolute -top-1 -right-1 text-xs", children: "\u{1F382}" })
                    ] }),
                    /* @__PURE__ */ jsxs("div", { className: "flex-1 min-w-0", children: [
                      /* @__PURE__ */ jsxs("div", { className: "font-bold text-sm truncate", children: [
                        name,
                        " ",
                        chat.isGroup ? `(${chat.participants.length})` : ""
                      ] }),
                      /* @__PURE__ */ jsx("div", { className: `text-xs truncate ${unreadCount > 0 ? "font-bold text-black" : "text-gray-400"}`, children: chat.lastMessage?.content })
                    ] }),
                    /* @__PURE__ */ jsxs("div", { className: "flex flex-col items-end gap-1", children: [
                      /* @__PURE__ */ jsx("div", { className: "text-[10px] text-gray-300", children: formatTime(chat.updatedAt) }),
                      unreadCount > 0 && /* @__PURE__ */ jsx("div", { className: "bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center flex items-center justify-center h-5 border-2 border-white shadow-sm mb-1", children: unreadCount > 99 ? "99+" : unreadCount })
                    ] }),
                    /* @__PURE__ */ jsxs("div", { className: "relative ml-2", onClick: (e) => e.stopPropagation(), children: [
                      /* @__PURE__ */ jsx("button", { onClick: () => setOpenChatMenuId(openChatMenuId === chat.id ? null : chat.id), className: "p-2 hover:bg-gray-100 rounded-full text-gray-400", children: /* @__PURE__ */ jsx(MoreVertical, { className: "w-4 h-4" }) }),
                      openChatMenuId === chat.id && /* @__PURE__ */ jsxs("div", { className: "absolute right-0 top-8 bg-white shadow-xl border rounded-xl overflow-hidden z-20 min-w-[120px] animate-in fade-in zoom-in-95 duration-100", children: [
                        /* @__PURE__ */ jsxs("button", { onClick: (e) => handleHideChat(e, chat.id), className: "w-full text-left px-4 py-3 text-xs font-bold text-gray-600 hover:bg-gray-50 flex items-center gap-2", children: [
                          /* @__PURE__ */ jsx(EyeOff, { className: "w-3 h-3" }),
                          " \u975E\u8868\u793A"
                        ] }),
                        /* @__PURE__ */ jsxs("button", { onClick: (e) => handleDeleteChat(e, chat.id), className: "w-full text-left px-4 py-3 text-xs font-bold text-red-500 hover:bg-red-50 border-t flex items-center gap-2", children: [
                          /* @__PURE__ */ jsx(Trash2, { className: "w-3 h-3" }),
                          " \u524A\u9664"
                        ] })
                      ] })
                    ] })
                  ]
                },
                chat.id
              );
            })
          ] })
        ] }),
        selectedFriend && /* @__PURE__ */ jsx(
          FriendProfileModal,
          {
            friend: selectedFriend,
            onClose: () => setSelectedFriend(null),
            onStartChat: startChatWithUser,
            onTransfer: () => {
              setCoinModalTarget(selectedFriend);
              setSelectedFriend(null);
            },
            myUid: user.uid,
            myProfile: profile,
            allUsers,
            showNotification
          }
        ),
        coinModalTarget && /* @__PURE__ */ jsx(
          CoinTransferModal,
          {
            onClose: () => setCoinModalTarget(null),
            myWallet: profile.wallet,
            myUid: user.uid,
            targetUid: coinModalTarget.uid,
            targetName: coinModalTarget.name,
            showNotification
          }
        ),
        liveModalOpen && /* @__PURE__ */ jsx(LiveStreamModal, { open: liveModalOpen, onClose: () => setLiveModalOpen(false), user })
      ]
    }
  );
};

// ===================== MiniGame (Shooting) + Pachinko (Coins) =====================
const MiniGameInviteModal = ({ invite, fromUser, onAccept, onDecline }) => {
  if (!invite) return null;
  const fromName = fromUser?.name || "管理者";
  return /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-[900] bg-black/60 flex items-center justify-center p-6 backdrop-blur-sm animate-in fade-in", children: /* @__PURE__ */ jsxs("div", { className: "bg-white w-full max-w-sm rounded-[32px] p-6 shadow-2xl", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-3 mb-4", children: [
      /* @__PURE__ */ jsx("div", { className: "w-12 h-12 rounded-2xl bg-green-50 flex items-center justify-center", children: /* @__PURE__ */ jsx(Play, { className: "w-6 h-6 text-green-600" }) }),
      /* @__PURE__ */ jsxs("div", { className: "flex-1", children: [
        /* @__PURE__ */ jsx("div", { className: "font-black text-lg text-gray-900", children: "ミニゲーム通知" }),
        /* @__PURE__ */ jsxs("div", { className: "text-xs font-bold text-gray-500", children: [
          fromName,
          " からシューティング(1分)の招待"
        ] })
      ] })
    ] }),
    /* @__PURE__ */ jsx("div", { className: "bg-gray-50 border rounded-2xl p-4 text-sm text-gray-700 font-bold mb-4", children: "獲得したスコアをコインに変換できます（1点 = 1コイン）" }),
    /* @__PURE__ */ jsxs("div", { className: "flex gap-3", children: [
      /* @__PURE__ */ jsx("button", { onClick: onDecline, className: "flex-1 py-3 rounded-2xl font-bold text-gray-600 bg-gray-100 hover:bg-gray-200", children: "後で" }),
      /* @__PURE__ */ jsx("button", { onClick: onAccept, className: "flex-1 py-3 rounded-2xl font-bold text-white bg-green-500 hover:bg-green-600 shadow-lg shadow-green-200 flex items-center justify-center gap-2", children: /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsx(Play, { className: "w-5 h-5" }),
        " 今すぐ遊ぶ"
      ] }) })
    ] })
  ] }) });
};

const ShootingMiniGameView = ({ user, invite, onBack, showNotification }) => {
  const canvasRef = useRef(null);
  const rafRef = useRef(null);
  const lastTsRef = useRef(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [score, setScore] = useState(0);
  const [phase, setPhase] = useState("ready"); // ready | playing | done
  const playerRef = useRef({ x: 160, y: 360, w: 34, h: 34 });
  const bulletsRef = useRef([]);
  const targetsRef = useRef([]);
  const spawnAccRef = useRef(0);
  const fireAccRef = useRef(0);

  const resizeCanvas = () => {
    const c = canvasRef.current;
    if (!c) return;
    const parent = c.parentElement;
    const w = Math.min(380, parent?.clientWidth || 380);
    const h = 520;
    c.width = w * (window.devicePixelRatio || 1);
    c.height = h * (window.devicePixelRatio || 1);
    c.style.width = w + "px";
    c.style.height = h + "px";
  };

  useEffect(() => {
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);
    return () => window.removeEventListener("resize", resizeCanvas);
  }, []);

  const resetGame = () => {
    setScore(0);
    setTimeLeft(60);
    bulletsRef.current = [];
    targetsRef.current = [];
    spawnAccRef.current = 0;
    fireAccRef.current = 0;
    lastTsRef.current = 0;
    setPhase("ready");
  };

  useEffect(() => {
    resetGame();
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [invite?.id]);

  const toCanvasPt = (e) => {
    const c = canvasRef.current;
    if (!c) return null;
    const rect = c.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return { x: clientX - rect.left, y: clientY - rect.top, w: rect.width, h: rect.height };
  };

  const handleMove = (e) => {
    if (phase !== "playing" && phase !== "ready") return;
    const pt = toCanvasPt(e);
    if (!pt) return;
    const p = playerRef.current;
    p.x = Math.max(0, Math.min(pt.w - p.w, pt.x - p.w / 2));
    p.y = Math.max(0, Math.min(pt.h - p.h, pt.y - p.h / 2));
  };

  const start = () => {
    if (phase === "playing") return;
    setPhase("playing");
    lastTsRef.current = performance.now();
  };

  useEffect(() => {
    if (phase !== "playing") return;
    const t = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(t);
          setPhase("done");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [phase]);

  const gameLoop = (ts) => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const w = c.width / dpr;
    const h = c.height / dpr;
    const dt = Math.min(0.05, (ts - (lastTsRef.current || ts)) / 1000);
    lastTsRef.current = ts;

    if (phase === "playing") {
      spawnAccRef.current += dt;
      if (spawnAccRef.current >= 0.65) {
        spawnAccRef.current = 0;
        const size = 22 + Math.random() * 18;
        targetsRef.current.push({ x: Math.random() * (w - size), y: -size, r: size / 2, vy: 70 + Math.random() * 90 });
      }
      fireAccRef.current += dt;
      if (fireAccRef.current >= 0.12) {
        fireAccRef.current = 0;
        const p = playerRef.current;
        bulletsRef.current.push({ x: p.x + p.w / 2, y: p.y, vy: -420, r: 4 });
      }
      bulletsRef.current.forEach((b) => b.y += b.vy * dt);
      bulletsRef.current = bulletsRef.current.filter((b) => b.y > -20);
      targetsRef.current.forEach((t) => t.y += t.vy * dt);
      targetsRef.current = targetsRef.current.filter((t) => t.y < h + 40);

      let gained = 0;
      const bullets = bulletsRef.current;
      const targets = targetsRef.current;
      const aliveTargets = [];
      const aliveBullets = [];
      for (let bi = 0; bi < bullets.length; bi++) {
        let hit = false;
        const b = bullets[bi];
        for (let ti = 0; ti < targets.length; ti++) {
          const t = targets[ti];
          if (!t) continue;
          const dx = b.x - (t.x + t.r);
          const dy = b.y - (t.y + t.r);
          const dist2 = dx * dx + dy * dy;
          const rr = (b.r + t.r) * (b.r + t.r);
          if (dist2 <= rr) {
            targets[ti] = null;
            hit = true;
            gained += 1;
            break;
          }
        }
        if (!hit) aliveBullets.push(b);
      }
      for (let ti = 0; ti < targets.length; ti++) {
        if (targets[ti]) aliveTargets.push(targets[ti]);
      }
      bulletsRef.current = aliveBullets;
      targetsRef.current = aliveTargets;
      if (gained) setScore((s) => s + gained);
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = "#0b1220";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    for (let i = 0; i < 40; i++) {
      const x = (i * 97 + ts / 20) % w;
      const y = (i * 53 + ts / 35) % h;
      ctx.fillRect(x, y, 2, 2);
    }

    ctx.fillStyle = "rgba(255,255,255,0.10)";
    ctx.fillRect(12, 12, w - 24, 44);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 14px system-ui, -apple-system, Segoe UI, Roboto";
    ctx.fillText(`残り ${timeLeft}s`, 24, 40);
    ctx.textAlign = "right";
    ctx.fillText(`スコア ${score}`, w - 24, 40);
    ctx.textAlign = "left";

    const p = playerRef.current;
    ctx.fillStyle = "#22c55e";
    ctx.fillRect(p.x, p.y, p.w, p.h);
    ctx.fillStyle = "#14532d";
    ctx.fillRect(p.x + 8, p.y + 8, p.w - 16, p.h - 16);

    ctx.fillStyle = "#e5e7eb";
    bulletsRef.current.forEach((b) => {
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
    });

    targetsRef.current.forEach((t) => {
      ctx.fillStyle = "#ef4444";
      ctx.beginPath();
      ctx.arc(t.x + t.r, t.y + t.r, t.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(0,0,0,0.25)";
      ctx.beginPath();
      ctx.arc(t.x + t.r + 4, t.y + t.r + 4, t.r * 0.9, 0, Math.PI * 2);
      ctx.fill();
    });

    if (phase === "ready") {
      ctx.fillStyle = "rgba(0,0,0,0.45)";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#fff";
      ctx.textAlign = "center";
      ctx.font = "900 20px system-ui";
      ctx.fillText("タップで開始", w / 2, h / 2 - 8);
      ctx.font = "700 12px system-ui";
      ctx.fillText("1分間のシューティング（自動発射）", w / 2, h / 2 + 16);
      ctx.textAlign = "left";
    }
    if (phase === "done") {
      ctx.fillStyle = "rgba(0,0,0,0.55)";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#fff";
      ctx.textAlign = "center";
      ctx.font = "900 22px system-ui";
      ctx.fillText("終了！", w / 2, h / 2 - 28);
      ctx.font = "800 14px system-ui";
      ctx.fillText(`スコア: ${score}  →  ${score}コイン`, w / 2, h / 2);
      ctx.font = "700 12px system-ui";
      ctx.fillText("下のボタンでコインに変換", w / 2, h / 2 + 22);
      ctx.textAlign = "left";
    }

    rafRef.current = requestAnimationFrame(gameLoop);
  };

  useEffect(() => {
    rafRef.current = requestAnimationFrame(gameLoop);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [phase, timeLeft, score]);

  const convertScoreToCoins = async () => {
    if (!user?.uid) return;
    if (score <= 0) {
      showNotification("スコアが0のため変換できません");
      onBack?.();
      return;
    }
    try {
      await runTransaction(db, async (t) => {
        const userRef = doc(db, "artifacts", appId, "public", "data", "users", user.uid);
        const uDoc = await t.get(userRef);
        if (!uDoc.exists()) throw new Error("ユーザーが見つかりません");
        t.update(userRef, { wallet: increment(score) });
        if (invite?.id) {
          const invRef = doc(db, "artifacts", appId, "public", "data", "minigame_invites", invite.id);
          t.update(invRef, { status: "completed", earnedCoins: score, completedAt: serverTimestamp() });
        }
      });
      showNotification(`${score}コインを獲得しました！`);
      onBack?.();
    } catch (e) {
      console.error(e);
      showNotification("コイン変換に失敗しました");
    }
  };

  return /* @__PURE__ */ jsxs("div", { className: "w-full h-full flex flex-col", children: [
    /* @__PURE__ */ jsxs("div", { className: "p-4 bg-white border-b flex items-center gap-3", children: [
      /* @__PURE__ */ jsx("button", { onClick: onBack, className: "p-2 rounded-full hover:bg-gray-100", children: /* @__PURE__ */ jsx(ChevronLeft, { className: "w-6 h-6" }) }),
      /* @__PURE__ */ jsx("div", { className: "font-black text-lg", children: "シューティング（1分）" }),
      /* @__PURE__ */ jsx("div", { className: "ml-auto flex items-center gap-2 bg-yellow-50 border border-yellow-100 px-3 py-1.5 rounded-full", children: /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsx(Coins, { className: "w-4 h-4 text-yellow-600" }),
        /* @__PURE__ */ jsx("span", { className: "text-xs font-black text-yellow-700", children: score })
      ] }) })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "flex-1 overflow-hidden flex flex-col items-center justify-center p-4", children: [
      /* @__PURE__ */ jsx("div", { className: "w-full flex justify-center", children: /* @__PURE__ */ jsx("canvas", { ref: canvasRef, className: "rounded-3xl border shadow-lg touch-none", onMouseMove: handleMove, onTouchMove: handleMove, onClick: () => { if (phase === "ready") start(); } }) }),
      /* @__PURE__ */ jsx("div", { className: "w-full max-w-sm mt-4", children: phase === "done" ? /* @__PURE__ */ jsx("button", { onClick: convertScoreToCoins, className: "w-full py-4 bg-yellow-500 hover:bg-yellow-600 text-white font-black rounded-2xl shadow-lg shadow-yellow-200 flex items-center justify-center gap-2", children: /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsx(Coins, { className: "w-5 h-5" }),
        `スコアをコインに変換（+${score}）`
      ] }) }) : /* @__PURE__ */ jsx("div", { className: "text-center text-xs text-gray-500 font-bold", children: "画面をなぞって移動 / 自動発射" }) })
    ] })
  ] });
};

const PachinkoView = ({ user, profile, onBack, showNotification }) => {
  const [page, setPage] = useState("menu");
  const [bet, setBet] = useState("10");
  const [busy, setBusy] = useState(false);
  const [lastResult, setLastResult] = useState(null);
  const [highLowCard, setHighLowCard] = useState(null);
  const [blackjack, setBlackjack] = useState({ phase: "idle", player: [], dealer: [], bet: 0, message: "ベットして開始してください" });
  const [chinchiroDice, setChinchiroDice] = useState([1, 1, 1]);
  const [onlineGame, setOnlineGame] = useState("chinchiro");
  const [roomIdInput, setRoomIdInput] = useState("");
  const [myRoomId, setMyRoomId] = useState("");
  const [roomData, setRoomData] = useState(null);
  const [onlineDice, setOnlineDice] = useState([1, 1, 1]);
  const [onlineCard, setOnlineCard] = useState(null);

  const cardSuits = ["♠", "♥", "♦", "♣"];
  const cardRanks = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
  const drawCard = () => {
    const rankIndex = Math.floor(Math.random() * cardRanks.length);
    return { suit: cardSuits[Math.floor(Math.random() * cardSuits.length)], rank: cardRanks[rankIndex], value: Math.min(rankIndex + 1, 10), rankIndex };
  };
  const cardText = (c) => c ? `${c.suit}${c.rank}` : "？";
  const cardColor = (c) => c && (c.suit === "♥" || c.suit === "♦") ? "text-red-500" : "text-gray-900";
  const bjTotal = (cards) => {
    let total = 0;
    let aces = 0;
    cards.forEach((c) => {
      if (c.rank === "A") {
        aces += 1;
        total += 11;
      } else {
        total += c.value;
      }
    });
    while (total > 21 && aces > 0) {
      total -= 10;
      aces -= 1;
    }
    return total;
  };
  const parseBet = () => {
    const b = parseInt(bet, 10);
    if (!Number.isFinite(b) || b <= 0) {
      showNotification("ベットは正の整数にしてください");
      return null;
    }
    if ((profile?.wallet || 0) < b) {
      showNotification("コイン残高が足りません");
      return null;
    }
    return b;
  };
  const gamePath = (...parts) => ["artifacts", appId, "public", "data", ...parts];
  const updateWallet = async (delta, gameName, extra = {}) => {
    await runTransaction(db, async (t) => {
      const userRef = doc(db, "artifacts", appId, "public", "data", "users", user.uid);
      const uDoc = await t.get(userRef);
      if (!uDoc.exists()) throw new Error("ユーザーが見つかりません");
      const current = uDoc.data().wallet || 0;
      if (current + delta < 0) throw new Error("残高不足");
      t.update(userRef, { wallet: increment(delta) });
      const histRef = doc(collection(db, ...gamePath("pachinko_history")));
      t.set(histRef, { uid: user.uid, gameName, delta, bet: extra.bet || 0, payout: extra.payout || 0, result: extra.result || "", detail: extra, createdAt: serverTimestamp() });
    });
  };
  const settleInstantGame = async (gameName, b, mult, resultText, extra = {}) => {
    const payout = Math.floor(b * mult);
    const delta = payout - b;
    await updateWallet(delta, gameName, { bet: b, mult, payout, result: resultText, ...extra });
    setLastResult({ gameName, bet: b, mult, payout, delta, resultText, ...extra });
    showNotification(delta > 0 ? `${resultText} +${delta}コイン` : delta === 0 ? `${resultText} ±0` : `${resultText} ${delta}コイン`);
  };
  const chinchiroScore = (dice) => {
    const sorted = [...dice].sort((a, b2) => a - b2);
    if (sorted[0] === sorted[1] && sorted[1] === sorted[2]) return { score: sorted[0] === 1 ? 50 : 30 + sorted[0], mult: sorted[0] === 1 ? 5 : 3, text: sorted[0] === 1 ? "ピンゾロ" : `${sorted[0]}ゾロ` };
    if (sorted.join("") === "456") return { score: 40, mult: 2, text: "シゴロ" };
    if (sorted.join("") === "123") return { score: -10, mult: 0, text: "ヒフミ" };
    const counts = {};
    dice.forEach((d) => counts[d] = (counts[d] || 0) + 1);
    const eye = Number(Object.keys(counts).find((k) => counts[k] === 1));
    if (eye) return { score: eye, mult: eye >= 4 ? 2 : 1, text: `${eye}の目` };
    return { score: 0, mult: 0, text: "目なし" };
  };

  useEffect(() => {
    if (!myRoomId) return;
    const unsub = onSnapshot(doc(db, ...gamePath("coin_battle_rooms", myRoomId)), (snap) => {
      setRoomData(snap.exists() ? { id: snap.id, ...snap.data() } : null);
    }, (e) => {
      console.error(e);
      showNotification("対戦ルームの読み込みに失敗しました");
    });
    return () => unsub();
  }, [myRoomId]);

  const playPachinko = async () => {
    const b = parseBet();
    if (!b || busy) return;
    setBusy(true);
    try {
      const r = Math.random();
      let mult = 0;
      if (r < 0.55) mult = 0;
      else if (r < 0.80) mult = 1;
      else if (r < 0.93) mult = 2;
      else if (r < 0.985) mult = 5;
      else mult = 10;
      await settleInstantGame("pachinko", b, mult, mult === 0 ? "ハズレ" : `当たり x${mult}`);
    } catch (e) {
      console.error(e);
      showNotification(e?.message || "プレイに失敗しました");
    } finally {
      setTimeout(() => setBusy(false), 650);
    }
  };
  const startHighLow = () => {
    setHighLowCard(drawCard());
    setLastResult({ gameName: "highlow", resultText: "親カードを出しました。HIGHかLOWを選んでください。" });
  };
  const playHighLow = async (choice) => {
    const b = parseBet();
    if (!b || busy) return;
    const base = highLowCard || drawCard();
    const next = drawCard();
    setBusy(true);
    try {
      const win = choice === "high" ? next.rankIndex > base.rankIndex : next.rankIndex < base.rankIndex;
      const draw = next.rankIndex === base.rankIndex;
      const mult = draw ? 1 : win ? 2 : 0;
      await settleInstantGame("highlow", b, mult, draw ? `ドロー ${cardText(base)} → ${cardText(next)}` : win ? `勝ち ${cardText(base)} → ${cardText(next)}` : `負け ${cardText(base)} → ${cardText(next)}`, { base: cardText(base), next: cardText(next), choice });
      setHighLowCard(next);
    } catch (e) {
      console.error(e);
      showNotification(e?.message || "ハイ＆ローに失敗しました");
    } finally {
      setTimeout(() => setBusy(false), 450);
    }
  };
  const startBlackjack = async () => {
    const b = parseBet();
    if (!b || busy) return;
    setBusy(true);
    try {
      await updateWallet(-b, "blackjack_start", { bet: b, payout: 0, result: "start" });
      const player = [drawCard(), drawCard()];
      const dealer = [drawCard(), drawCard()];
      const total = bjTotal(player);
      setBlackjack({ phase: total === 21 ? "stand" : "playing", player, dealer, bet: b, message: total === 21 ? "ブラックジャック！精算してください" : "ヒットかスタンドを選んでください" });
      setLastResult({ gameName: "blackjack", resultText: `ブラックジャック開始（-${b}）`, bet: b, delta: -b });
    } catch (e) {
      console.error(e);
      showNotification(e?.message || "ブラックジャックを開始できませんでした");
    } finally {
      setTimeout(() => setBusy(false), 350);
    }
  };
  const hitBlackjack = () => {
    if (blackjack.phase !== "playing") return;
    const player = [...blackjack.player, drawCard()];
    const total = bjTotal(player);
    setBlackjack({ ...blackjack, player, phase: total > 21 ? "bust" : "playing", message: total > 21 ? "バーストしました。精算してください" : "もう1枚引くか、精算してください" });
  };
  const settleBlackjack = async () => {
    if (!["playing", "stand", "bust"].includes(blackjack.phase) || !blackjack.bet) return;
    setBusy(true);
    try {
      let dealer = [...blackjack.dealer];
      const playerTotal = bjTotal(blackjack.player);
      while (blackjack.phase !== "bust" && bjTotal(dealer) < 17) dealer.push(drawCard());
      const dealerTotal = bjTotal(dealer);
      let payout = 0;
      let resultText = "負け";
      if (playerTotal > 21) {
        resultText = "バースト負け";
      } else if (dealerTotal > 21 || playerTotal > dealerTotal) {
        payout = playerTotal === 21 && blackjack.player.length === 2 ? Math.floor(blackjack.bet * 2.5) : blackjack.bet * 2;
        resultText = "勝ち";
      } else if (playerTotal === dealerTotal) {
        payout = blackjack.bet;
        resultText = "プッシュ";
      }
      await updateWallet(payout, "blackjack_settle", { bet: blackjack.bet, payout, result: resultText, playerTotal, dealerTotal });
      setBlackjack({ phase: "done", player: blackjack.player, dealer, bet: 0, message: `${resultText} / あなた ${playerTotal} vs 親 ${dealerTotal} / 払い出し ${payout}` });
      setLastResult({ gameName: "blackjack", bet: blackjack.bet, payout, delta: payout - blackjack.bet, resultText, playerTotal, dealerTotal });
      showNotification(`${resultText} / 払い出し ${payout}`);
    } catch (e) {
      console.error(e);
      showNotification(e?.message || "ブラックジャック精算に失敗しました");
    } finally {
      setTimeout(() => setBusy(false), 450);
    }
  };
  const playChinchiro = async () => {
    const b = parseBet();
    if (!b || busy) return;
    setBusy(true);
    try {
      const dice = [1, 2, 3].map(() => 1 + Math.floor(Math.random() * 6));
      setChinchiroDice(dice);
      const score = chinchiroScore(dice);
      await settleInstantGame("chinchiro", b, score.mult, score.text, { dice: dice.join("-") });
    } catch (e) {
      console.error(e);
      showNotification(e?.message || "チンチロに失敗しました");
    } finally {
      setTimeout(() => setBusy(false), 500);
    }
  };

  const createBattleRoom = async () => {
    const b = parseBet();
    if (!b || busy) return;
    setBusy(true);
    try {
      const roomRef = doc(collection(db, ...gamePath("coin_battle_rooms")));
      await setDoc(roomRef, {
        hostUid: user.uid,
        hostName: profile?.name || "Host",
        guestUid: "",
        guestName: "",
        game: onlineGame,
        bet: b,
        status: "waiting",
        hostMove: null,
        guestMove: null,
        winnerUid: "",
        resultText: "",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      setMyRoomId(roomRef.id);
      setRoomIdInput(roomRef.id);
      setPage("online");
      showNotification("対戦ルームを作成しました");
    } catch (e) {
      console.error(e);
      showNotification(e?.message || "ルーム作成に失敗しました");
    } finally {
      setBusy(false);
    }
  };
  const joinBattleRoom = async () => {
    const id = roomIdInput.trim();
    if (!id || busy) return showNotification("ルームIDを入力してください");
    setBusy(true);
    try {
      const roomRef = doc(db, ...gamePath("coin_battle_rooms", id));
      await runTransaction(db, async (t) => {
        const snap = await t.get(roomRef);
        if (!snap.exists()) throw new Error("ルームが見つかりません");
        const data = snap.data();
        if (data.status !== "waiting") throw new Error("参加できないルームです");
        if (data.hostUid === user.uid) throw new Error("自分のルームです");
        if ((profile?.wallet || 0) < (data.bet || 0)) throw new Error("コイン残高が足りません");
        t.update(roomRef, { guestUid: user.uid, guestName: profile?.name || "Guest", status: "playing", updatedAt: serverTimestamp() });
      });
      setMyRoomId(id);
      setPage("online");
      showNotification("対戦に参加しました");
    } catch (e) {
      console.error(e);
      showNotification(e?.message || "参加に失敗しました");
    } finally {
      setBusy(false);
    }
  };
  const resetBattleRoom = async () => {
    if (!roomData || roomData.hostUid !== user.uid) return;
    await updateDoc(doc(db, ...gamePath("coin_battle_rooms", roomData.id)), { hostMove: null, guestMove: null, winnerUid: "", resultText: "", status: roomData.guestUid ? "playing" : "waiting", updatedAt: serverTimestamp() });
  };
  const submitBattleMove = async (moveType) => {
    if (!roomData || busy) return;
    if (!["playing", "waiting"].includes(roomData.status)) return showNotification("この対戦は終了しています");
    if (!roomData.guestUid) return showNotification("相手の参加待ちです");
    const isHost = roomData.hostUid === user.uid;
    const isGuest = roomData.guestUid === user.uid;
    if (!isHost && !isGuest) return showNotification("このルームの参加者ではありません");
    if ((isHost && roomData.hostMove) || (isGuest && roomData.guestMove)) return showNotification("すでに提出済みです");
    setBusy(true);
    try {
      const roomRef = doc(db, ...gamePath("coin_battle_rooms", roomData.id));
      await runTransaction(db, async (t) => {
        const snap = await t.get(roomRef);
        if (!snap.exists()) throw new Error("ルームが見つかりません");
        const data = snap.data();
        const field = isHost ? "hostMove" : "guestMove";
        let move;
        if (data.game === "chinchiro") {
          const dice = [1, 2, 3].map(() => 1 + Math.floor(Math.random() * 6));
          const score = chinchiroScore(dice);
          move = { uid: user.uid, dice, score: score.score, label: score.text };
          setOnlineDice(dice);
        } else {
          const base = data.baseCard || drawCard();
          const next = drawCard();
          const choice = moveType;
          const win = choice === "high" ? next.rankIndex > base.rankIndex : next.rankIndex < base.rankIndex;
          const draw = next.rankIndex === base.rankIndex;
          move = { uid: user.uid, choice, base, next, score: draw ? 1 : win ? 2 : 0, label: draw ? "ドロー" : win ? "的中" : "失敗" };
          setOnlineCard(next);
        }
        const otherMove = isHost ? data.guestMove : data.hostMove;
        const patch = { [field]: move, updatedAt: serverTimestamp() };
        if (otherMove) {
          let hostScore = isHost ? move.score : otherMove.score;
          let guestScore = isHost ? otherMove.score : move.score;
          let winnerUid = "";
          let resultText = "引き分け";
          if (hostScore > guestScore) {
            winnerUid = data.hostUid;
            resultText = `${data.hostName || "Host"} の勝ち`;
          } else if (guestScore > hostScore) {
            winnerUid = data.guestUid;
            resultText = `${data.guestName || "Guest"} の勝ち`;
          }
          patch.winnerUid = winnerUid;
          patch.resultText = resultText;
          patch.status = "done";
        }
        t.update(roomRef, patch);
      });
      showNotification("手を提出しました");
    } catch (e) {
      console.error(e);
      showNotification(e?.message || "提出に失敗しました");
    } finally {
      setBusy(false);
    }
  };
  const claimBattleReward = async () => {
    if (!roomData || roomData.status !== "done") return;
    const isHost = roomData.hostUid === user.uid;
    const isGuest = roomData.guestUid === user.uid;
    if (!isHost && !isGuest) return;
    if (roomData[isHost ? "hostClaimed" : "guestClaimed"]) return showNotification("精算済みです");
    setBusy(true);
    try {
      await runTransaction(db, async (t) => {
        const roomRef = doc(db, ...gamePath("coin_battle_rooms", roomData.id));
        const userRef = doc(db, "artifacts", appId, "public", "data", "users", user.uid);
        const roomSnap = await t.get(roomRef);
        const userSnap = await t.get(userRef);
        if (!roomSnap.exists() || !userSnap.exists()) throw new Error("データが見つかりません");
        const data = roomSnap.data();
        const betAmount = data.bet || 0;
        let delta = -betAmount;
        if (!data.winnerUid) delta = 0;
        else if (data.winnerUid === user.uid) delta = betAmount;
        const current = userSnap.data().wallet || 0;
        if (current + delta < 0) throw new Error("残高不足");
        t.update(userRef, { wallet: increment(delta) });
        t.update(roomRef, { [isHost ? "hostClaimed" : "guestClaimed"]: true, updatedAt: serverTimestamp() });
        const histRef = doc(collection(db, ...gamePath("pachinko_history")));
        t.set(histRef, { uid: user.uid, gameName: "online_battle", delta, bet: betAmount, result: data.resultText || "", roomId: data.id, createdAt: serverTimestamp() });
      });
      showNotification("対戦結果を精算しました");
    } catch (e) {
      console.error(e);
      showNotification(e?.message || "精算に失敗しました");
    } finally {
      setBusy(false);
    }
  };

  const Header = ({ title, sub }) => /* @__PURE__ */ jsxs("div", { className: "p-4 bg-white border-b flex items-center gap-3", children: [
    /* @__PURE__ */ jsx("button", { onClick: page === "menu" ? onBack : () => setPage("menu"), className: "p-2 rounded-full hover:bg-gray-100", children: /* @__PURE__ */ jsx(ChevronLeft, { className: "w-6 h-6" }) }),
    /* @__PURE__ */ jsxs("div", { className: "min-w-0", children: [
      /* @__PURE__ */ jsx("div", { className: "font-black text-lg truncate", children: title }),
      sub && /* @__PURE__ */ jsx("div", { className: "text-[10px] font-bold text-gray-400 truncate", children: sub })
    ] }),
    /* @__PURE__ */ jsx("div", { className: "ml-auto flex items-center gap-2 bg-yellow-50 border border-yellow-100 px-3 py-1.5 rounded-full shrink-0", children: /* @__PURE__ */ jsxs(Fragment, { children: [
      /* @__PURE__ */ jsx(Coins, { className: "w-4 h-4 text-yellow-600" }),
      /* @__PURE__ */ jsx("span", { className: "text-xs font-black text-yellow-700", children: (profile?.wallet || 0).toLocaleString() })
    ] }) })
  ] });
  const BetBox = () => /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-3xl p-4 shadow border mb-4", children: [
    /* @__PURE__ */ jsx("div", { className: "text-xs font-black text-gray-500 mb-2", children: "ベット額" }),
    /* @__PURE__ */ jsx("input", { value: bet, onChange: (e) => setBet(e.target.value), inputMode: "numeric", className: "w-full bg-gray-50 border rounded-2xl px-4 py-3 font-black outline-none focus:ring-2 focus:ring-yellow-200", placeholder: "10" })
  ] });
  const CardChip = ({ card, hidden = false }) => /* @__PURE__ */ jsx("div", { className: `min-w-14 h-20 rounded-2xl border shadow-lg flex items-center justify-center text-xl font-black bg-white ${hidden ? "text-gray-300 bg-gray-900" : cardColor(card)}`, children: hidden ? "?" : cardText(card) });
  const DiceChip = ({ d, active = false }) => /* @__PURE__ */ jsx("div", { className: `w-20 h-20 rounded-3xl bg-white shadow-xl border flex items-center justify-center text-4xl font-black ${active ? "animate-bounce" : ""}`, children: d });
  const ResultBox = () => lastResult && /* @__PURE__ */ jsxs("div", { className: "mt-4 bg-white border rounded-3xl p-4 shadow-sm", children: [
    /* @__PURE__ */ jsx("div", { className: "text-xs font-bold text-gray-500", children: "結果" }),
    /* @__PURE__ */ jsx("div", { className: "mt-1 text-sm font-black text-gray-900 break-words", children: lastResult.resultText || "結果なし" }),
    lastResult.bet !== void 0 && /* @__PURE__ */ jsxs("div", { className: "mt-1 text-xs font-bold text-gray-500", children: [
      "ベット ",
      lastResult.bet || 0,
      " / 払い出し ",
      lastResult.payout || 0,
      " / ",
      (lastResult.delta || 0) >= 0 ? "+" : "",
      lastResult.delta || 0
    ] })
  ] });
  const GameCard = ({ id, emoji, title, sub, tone }) => /* @__PURE__ */ jsxs("button", { onClick: () => setPage(id), className: `text-left rounded-[32px] p-5 shadow border bg-gradient-to-br ${tone} hover:scale-[1.01] transition-transform`, children: [
    /* @__PURE__ */ jsx("div", { className: "text-4xl mb-3", children: emoji }),
    /* @__PURE__ */ jsx("div", { className: "text-lg font-black text-gray-900", children: title }),
    /* @__PURE__ */ jsx("div", { className: "text-xs font-bold text-gray-600 mt-1 leading-relaxed", children: sub })
  ] });

  if (page === "menu") return /* @__PURE__ */ jsxs("div", { className: "w-full h-full flex flex-col bg-gray-50", children: [
    /* @__PURE__ */ jsx(Header, { title: "コインゲーム広場", sub: "ゲームごとにページ分け / オンライン対戦対応 / アプリ内コイン専用" }),
    /* @__PURE__ */ jsxs("div", { className: "flex-1 overflow-y-auto p-4 grid grid-cols-1 sm:grid-cols-2 gap-4", children: [
      /* @__PURE__ */ jsx(GameCard, { id: "pachinko", emoji: "🎰", title: "リアルパチンコ", sub: "球の演出・倍率抽選。従来のパチンコを見た目強化。", tone: "from-yellow-50 to-orange-100" }),
      /* @__PURE__ */ jsx(GameCard, { id: "highlow", emoji: "🃏", title: "ハイ＆ロー", sub: "親カードより大きいか小さいかを予想。", tone: "from-green-50 to-emerald-100" }),
      /* @__PURE__ */ jsx(GameCard, { id: "blackjack", emoji: "♠️", title: "ブラックジャック", sub: "21に近づける定番カードゲーム。", tone: "from-slate-50 to-gray-200" }),
      /* @__PURE__ */ jsx(GameCard, { id: "chinchiro", emoji: "🎲", title: "チンチロ", sub: "ピンゾロ・シゴロ・ヒフミなどを判定。", tone: "from-purple-50 to-indigo-100" }),
      /* @__PURE__ */ jsx(GameCard, { id: "online", emoji: "🌐", title: "オンライン対戦", sub: "ルームIDで友だちと1対1対戦。チンチロ/ハイ＆ロー対応。", tone: "from-blue-50 to-cyan-100" })
    ] })
  ] });

  if (page === "pachinko") return /* @__PURE__ */ jsxs("div", { className: "w-full h-full flex flex-col bg-orange-50", children: [
    /* @__PURE__ */ jsx(Header, { title: "リアルパチンコ", sub: "演出強化版 / 倍率抽選" }),
    /* @__PURE__ */ jsxs("div", { className: "flex-1 overflow-y-auto p-4", children: [
      /* @__PURE__ */ jsx(BetBox, {}),
      /* @__PURE__ */ jsxs("div", { className: "rounded-[36px] bg-gradient-to-b from-red-900 via-red-700 to-yellow-600 p-5 shadow-2xl border-4 border-yellow-300 text-center text-white", children: [
        /* @__PURE__ */ jsx("div", { className: "font-black tracking-[0.35em] text-yellow-200 mb-4", children: "LUCKY MACHINE" }),
        /* @__PURE__ */ jsx("div", { className: "mx-auto max-w-sm rounded-[32px] bg-black/30 p-5 border border-yellow-200 shadow-inner", children: /* @__PURE__ */ jsx("div", { className: `mx-auto w-40 h-40 rounded-full border-[14px] border-yellow-200 bg-gradient-to-br from-white to-yellow-100 shadow-inner flex items-center justify-center text-6xl ${busy ? "animate-spin" : ""}`, children: "🟡" }) }),
        /* @__PURE__ */ jsx("div", { className: "mt-4 grid grid-cols-5 gap-2 text-xs font-black", children: ["0", "x1", "x2", "x5", "x10"].map((v) => /* @__PURE__ */ jsx("div", { className: "rounded-xl bg-white/20 py-2", children: v }, v)) }),
        /* @__PURE__ */ jsx("button", { disabled: busy, onClick: playPachinko, className: "mt-5 w-full py-4 rounded-2xl font-black text-red-900 bg-yellow-300 hover:bg-yellow-200 shadow-lg disabled:bg-gray-300 flex items-center justify-center gap-2", children: busy ? /* @__PURE__ */ jsx(Loader2, { className: "w-5 h-5 animate-spin" }) : /* @__PURE__ */ jsxs(Fragment, { children: [
          /* @__PURE__ */ jsx(Disc, { className: "w-5 h-5" }),
          "球を打つ"
        ] }) })
      ] }),
      /* @__PURE__ */ jsx(ResultBox, {})
    ] })
  ] });

  if (page === "highlow") return /* @__PURE__ */ jsxs("div", { className: "w-full h-full flex flex-col bg-green-50", children: [
    /* @__PURE__ */ jsx(Header, { title: "ハイ＆ロー", sub: "トランプ賭けゲーム / ドローは返金" }),
    /* @__PURE__ */ jsxs("div", { className: "flex-1 overflow-y-auto p-4", children: [
      /* @__PURE__ */ jsx(BetBox, {}),
      /* @__PURE__ */ jsxs("div", { className: "rounded-[36px] bg-gradient-to-br from-green-800 to-emerald-600 p-6 shadow-2xl text-white", children: [
        /* @__PURE__ */ jsx("div", { className: "text-center text-sm font-black text-green-100 mb-4", children: "親カード" }),
        /* @__PURE__ */ jsx("div", { className: "flex justify-center mb-5", children: /* @__PURE__ */ jsx(CardChip, { card: highLowCard }) }),
        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-3 gap-2", children: [
          /* @__PURE__ */ jsx("button", { onClick: startHighLow, className: "py-4 rounded-2xl bg-white text-gray-800 font-black", children: "カードを出す" }),
          /* @__PURE__ */ jsx("button", { disabled: busy, onClick: () => playHighLow("low"), className: "py-4 rounded-2xl bg-blue-500 text-white font-black disabled:bg-gray-300", children: "LOW" }),
          /* @__PURE__ */ jsx("button", { disabled: busy, onClick: () => playHighLow("high"), className: "py-4 rounded-2xl bg-red-500 text-white font-black disabled:bg-gray-300", children: "HIGH" })
        ] })
      ] }),
      /* @__PURE__ */ jsx(ResultBox, {})
    ] })
  ] });

  if (page === "blackjack") return /* @__PURE__ */ jsxs("div", { className: "w-full h-full flex flex-col bg-slate-100", children: [
    /* @__PURE__ */ jsx(Header, { title: "ブラックジャック", sub: "21に近づけるカードゲーム" }),
    /* @__PURE__ */ jsxs("div", { className: "flex-1 overflow-y-auto p-4", children: [
      /* @__PURE__ */ jsx(BetBox, {}),
      /* @__PURE__ */ jsxs("div", { className: "rounded-[36px] bg-gradient-to-br from-gray-950 to-slate-700 p-6 shadow-2xl text-white", children: [
        /* @__PURE__ */ jsxs("div", { className: "mb-5", children: [
          /* @__PURE__ */ jsx("div", { className: "text-xs font-black text-gray-300 mb-2", children: `DEALER ${blackjack.phase === "playing" ? "?" : bjTotal(blackjack.dealer) || 0}` }),
          /* @__PURE__ */ jsx("div", { className: "flex gap-2 flex-wrap", children: blackjack.dealer.length ? blackjack.dealer.map((c, i) => /* @__PURE__ */ jsx(CardChip, { card: c, hidden: blackjack.phase === "playing" && i === 1 }, `${c.suit}${c.rank}${i}`)) : /* @__PURE__ */ jsx(CardChip, { card: null }) })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "mb-5", children: [
          /* @__PURE__ */ jsx("div", { className: "text-xs font-black text-gray-300 mb-2", children: `YOU ${bjTotal(blackjack.player) || 0}` }),
          /* @__PURE__ */ jsx("div", { className: "flex gap-2 flex-wrap", children: blackjack.player.length ? blackjack.player.map((c, i) => /* @__PURE__ */ jsx(CardChip, { card: c }, `${c.suit}${c.rank}${i}`)) : /* @__PURE__ */ jsx(CardChip, { card: null }) })
        ] }),
        /* @__PURE__ */ jsx("div", { className: "text-xs font-bold text-gray-800 bg-white rounded-2xl p-3 mb-3", children: blackjack.message }),
        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-3 gap-2", children: [
          /* @__PURE__ */ jsx("button", { disabled: busy, onClick: startBlackjack, className: "py-4 rounded-2xl bg-white text-gray-900 font-black disabled:bg-gray-300", children: "開始" }),
          /* @__PURE__ */ jsx("button", { disabled: blackjack.phase !== "playing", onClick: hitBlackjack, className: "py-4 rounded-2xl bg-blue-500 text-white font-black disabled:bg-gray-300", children: "ヒット" }),
          /* @__PURE__ */ jsx("button", { disabled: !["playing", "stand", "bust"].includes(blackjack.phase), onClick: settleBlackjack, className: "py-4 rounded-2xl bg-yellow-500 text-white font-black disabled:bg-gray-300", children: "精算" })
        ] })
      ] }),
      /* @__PURE__ */ jsx(ResultBox, {})
    ] })
  ] });

  if (page === "chinchiro") return /* @__PURE__ */ jsxs("div", { className: "w-full h-full flex flex-col bg-purple-50", children: [
    /* @__PURE__ */ jsx(Header, { title: "チンチロ", sub: "サイコロ3個 / 役判定つき" }),
    /* @__PURE__ */ jsxs("div", { className: "flex-1 overflow-y-auto p-4", children: [
      /* @__PURE__ */ jsx(BetBox, {}),
      /* @__PURE__ */ jsxs("div", { className: "rounded-[36px] bg-gradient-to-br from-purple-900 to-indigo-700 p-6 shadow-2xl text-white text-center", children: [
        /* @__PURE__ */ jsx("div", { className: "font-black text-purple-100 mb-4", children: "ピンゾロx5 / ゾロ目x3 / シゴロx2 / ヒフミは負け" }),
        /* @__PURE__ */ jsx("div", { className: "flex justify-center gap-3 mb-5", children: chinchiroDice.map((d, i) => /* @__PURE__ */ jsx(DiceChip, { d, active: busy }, i)) }),
        /* @__PURE__ */ jsx("button", { disabled: busy, onClick: playChinchiro, className: "w-full py-4 rounded-2xl font-black text-purple-900 bg-white hover:bg-purple-50 shadow-lg disabled:bg-gray-300", children: busy ? "判定中..." : "壺を振る" })
      ] }),
      /* @__PURE__ */ jsx(ResultBox, {})
    ] })
  ] });

  return /* @__PURE__ */ jsxs("div", { className: "w-full h-full flex flex-col bg-blue-50", children: [
    /* @__PURE__ */ jsx(Header, { title: "オンライン対戦", sub: "1対1 / ルームID方式 / アプリ内コイン専用" }),
    /* @__PURE__ */ jsxs("div", { className: "flex-1 overflow-y-auto p-4 space-y-4", children: [
      /* @__PURE__ */ jsx(BetBox, {}),
      /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-3xl p-4 shadow border", children: [
        /* @__PURE__ */ jsx("div", { className: "text-xs font-black text-gray-500 mb-2", children: "対戦ゲーム" }),
        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-2", children: [
          /* @__PURE__ */ jsx("button", { onClick: () => setOnlineGame("chinchiro"), className: `py-3 rounded-2xl font-black ${onlineGame === "chinchiro" ? "bg-purple-500 text-white" : "bg-gray-100 text-gray-600"}`, children: "チンチロ" }),
          /* @__PURE__ */ jsx("button", { onClick: () => setOnlineGame("highlow"), className: `py-3 rounded-2xl font-black ${onlineGame === "highlow" ? "bg-green-500 text-white" : "bg-gray-100 text-gray-600"}`, children: "ハイ＆ロー" })
        ] }),
        /* @__PURE__ */ jsx("button", { disabled: busy, onClick: createBattleRoom, className: "mt-3 w-full py-4 rounded-2xl bg-blue-500 hover:bg-blue-600 text-white font-black disabled:bg-gray-300", children: "ルームを作成" }),
        /* @__PURE__ */ jsxs("div", { className: "mt-3 flex gap-2", children: [
          /* @__PURE__ */ jsx("input", { value: roomIdInput, onChange: (e) => setRoomIdInput(e.target.value), className: "min-w-0 flex-1 bg-gray-50 border rounded-2xl px-4 py-3 font-bold outline-none", placeholder: "ルームIDを入力" }),
          /* @__PURE__ */ jsx("button", { disabled: busy, onClick: joinBattleRoom, className: "px-4 rounded-2xl bg-gray-900 text-white font-black disabled:bg-gray-300", children: "参加" })
        ] })
      ] }),
      roomData && /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-[32px] p-5 shadow border", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 mb-3", children: [
          /* @__PURE__ */ jsx("div", { className: "text-lg font-black", children: "対戦ルーム" }),
          /* @__PURE__ */ jsx("button", { onClick: () => navigator.clipboard?.writeText(roomData.id), className: "ml-auto px-3 py-1 rounded-full bg-blue-50 text-blue-600 text-xs font-black", children: "IDコピー" })
        ] }),
        /* @__PURE__ */ jsx("div", { className: "text-xs font-bold text-gray-500 break-all mb-3", children: roomData.id }),
        /* @__PURE__ */ jsx("div", { className: "grid grid-cols-2 gap-2 mb-3", children: [
          { label: "Host", name: roomData.hostName, move: roomData.hostMove },
          { label: "Guest", name: roomData.guestName || "参加待ち", move: roomData.guestMove }
        ].map((p) => /* @__PURE__ */ jsxs("div", { className: "rounded-2xl bg-gray-50 border p-3", children: [
          /* @__PURE__ */ jsx("div", { className: "text-[10px] font-black text-gray-400", children: p.label }),
          /* @__PURE__ */ jsx("div", { className: "font-black text-gray-900 truncate", children: p.name }),
          /* @__PURE__ */ jsx("div", { className: "text-xs font-bold text-gray-500 mt-1", children: p.move ? `${p.move.label} / ${p.move.score}` : "未提出" })
        ] }, p.label)) }),
        roomData.game === "chinchiro" ? /* @__PURE__ */ jsx("div", { className: "flex justify-center gap-2 my-4", children: onlineDice.map((d, i) => /* @__PURE__ */ jsx(DiceChip, { d, active: busy }, i)) }) : /* @__PURE__ */ jsx("div", { className: "flex justify-center my-4", children: /* @__PURE__ */ jsx(CardChip, { card: onlineCard || roomData.baseCard }) }),
        roomData.status !== "done" ? roomData.game === "chinchiro" ? /* @__PURE__ */ jsx("button", { disabled: busy || !roomData.guestUid, onClick: () => submitBattleMove("roll"), className: "w-full py-4 rounded-2xl bg-purple-500 text-white font-black disabled:bg-gray-300", children: roomData.guestUid ? "サイコロを提出" : "相手待ち" }) : /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-2", children: [
          /* @__PURE__ */ jsx("button", { disabled: busy || !roomData.guestUid, onClick: () => submitBattleMove("low"), className: "py-4 rounded-2xl bg-blue-500 text-white font-black disabled:bg-gray-300", children: "LOW提出" }),
          /* @__PURE__ */ jsx("button", { disabled: busy || !roomData.guestUid, onClick: () => submitBattleMove("high"), className: "py-4 rounded-2xl bg-red-500 text-white font-black disabled:bg-gray-300", children: "HIGH提出" })
        ] }) : /* @__PURE__ */ jsxs("div", { className: "space-y-3", children: [
          /* @__PURE__ */ jsx("div", { className: "rounded-2xl bg-yellow-50 border border-yellow-100 p-4 text-center font-black text-yellow-800", children: roomData.resultText || "結果なし" }),
          /* @__PURE__ */ jsx("button", { disabled: busy, onClick: claimBattleReward, className: "w-full py-4 rounded-2xl bg-yellow-500 text-white font-black disabled:bg-gray-300", children: "結果を精算" }),
          roomData.hostUid === user.uid && /* @__PURE__ */ jsx("button", { onClick: resetBattleRoom, className: "w-full py-3 rounded-2xl bg-gray-100 text-gray-700 font-black", children: "同じ相手でもう一戦" })
        ] })
      ] })
    ] })
  ] });
};

// ===================== /MiniGame + Pachinko =====================
// ===================== Coin Arcade (from app.js) =====================
function __initCoinArcade() {
  const __root = document.getElementById("coinArcadeRoot");
  if (__root) {
    if (__root.dataset.caInited === "1") return;
    __root.dataset.caInited = "1";
  }
  // ---------- storage ----------
  const STORAGE_KEY = "coin_arcade_wallet_v1";
  const DEFAULT_COIN = 1000;

  function loadCoin() {
    const v = Number(localStorage.getItem(STORAGE_KEY));
    return Number.isFinite(v) ? v : DEFAULT_COIN;
  }
  function saveCoin(v) {
    localStorage.setItem(STORAGE_KEY, String(v));
  }

  // ---------- UI ----------
  const coinEl = document.getElementById("coin");
  const reelEls = [0,1,2].map(i => document.getElementById(`reel${i}`));
  const spinBtn = document.getElementById("spinBtn");
  const slotAutoBtn = document.getElementById("slotAutoBtn");
  const slotHint = document.getElementById("slotHint");
  const slotResult = document.getElementById("slotResult");
  const resetBtn = document.getElementById("resetBtn");

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const overlay = document.getElementById("overlay");
  const startMiniBtn = document.getElementById("startMiniBtn");
  const pauseBtn = document.getElementById("pauseBtn");
  const abortBtn = document.getElementById("abortBtn");
  const stateLabel = document.getElementById("stateLabel");
  const ballLabel = document.getElementById("ballLabel");
  const lastWinEl = document.getElementById("lastWin");
  const holesList = document.getElementById("holesList");

  let coin = loadCoin();
  function renderCoin(){ coinEl.textContent = coin.toLocaleString(); }
  function canSpend(amount){ return coin >= amount; }
  function spend(amount){
    if (!canSpend(amount)) return false;
    coin -= amount;
    saveCoin(coin);
    renderCoin();
    return true;
  }
  function earn(amount){
    coin += amount;
    saveCoin(coin);
    renderCoin();
  }

  renderCoin();

  resetBtn.addEventListener("click", (e) => {
    e.preventDefault();
    coin = DEFAULT_COIN;
    saveCoin(coin);
    renderCoin();
    toast("コインを初期化しました（1000）");
  });

  // ---------- toast ----------
  let toastTimer = null;
  function toast(text){
    slotHint.textContent = text;
    slotHint.style.opacity = "1";
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      slotHint.style.opacity = ".85";
      slotHint.textContent = "回すと30コイン消費します。";
    }, 2200);
  }

  // ---------- slot ----------
  const SYMBOLS = ["🍒","🔔","🍋","7️⃣","⭐","💎","BAR"];
  let autoLeft = 0;
  let slotBusy = false;

  function spinOnce(){
    if (slotBusy) return;
    if (!spend(30)){
      slotResult.className = "result lose";
      slotResult.textContent = "コインが足りません（30必要）";
      return;
    }

    slotBusy = true;
    spinBtn.disabled = true;
    slotAutoBtn.disabled = true;
    slotResult.className = "result";
    slotResult.textContent = "";

    const pick = () => SYMBOLS[Math.floor(Math.random()*SYMBOLS.length)];
    const isWin = (arr) => (arr[0] === arr[1] && arr[1] === arr[2]);

    // animation
    const start = performance.now();
    const dur = 950;
    const tick = (t) => {
      const p = Math.min(1, (t-start)/dur);
      reelEls.forEach((el) => { el.textContent = pick(); });
      if (p < 1){
        requestAnimationFrame(tick);
      } else {
        // settle
        // ランダムに3リールを止めて、3つ同じなら当たり（確率はランダム）
        const finals = [pick(), pick(), pick()];
        reelEls.forEach((el, i) => el.textContent = finals[i]);

        if (isWin(finals)) {
          earn(500);
          slotResult.className = "result win";
          slotResult.textContent = "🎉 当たり！ +500コイン";
        } else {
          slotResult.className = "result lose";
          slotResult.textContent = "はずれ…";
        }
        slotBusy = false;
        spinBtn.disabled = false;
        slotAutoBtn.disabled = false;
        if (autoLeft > 0){
          autoLeft--;
          setTimeout(spinOnce, 220);
        }
      }
    };
    requestAnimationFrame(tick);
  }

  spinBtn.addEventListener("click", spinOnce);
  slotAutoBtn.addEventListener("click", () => {
    if (slotBusy) return;
    autoLeft = 10;
    spinOnce();
  });

  // ---------- minigame physics ----------
  // Canvas logical size is fixed by element width/height attributes.
  const W = canvas.width;
  const H = canvas.height;

  const GRAVITY = 900;         // px/s^2
  const AIR_DAMP = 0.999;      // velocity damping
  const RESTITUTION = 0.62;    // bounce
  const FRICTION = 0.985;

  // Playfield layout
  const wallPad = 18;
  const launchAnchor = { x: W - 48, y: H - 72 };
  const launchMaxPull = 78;

  // Holes at bottom (bonus coins)
  const holes = [
    { bonus: 10,  label: "+10"  },
    { bonus: 20,  label: "+20"  },
    { bonus: 50,  label: "+50"  },
    { bonus: 20,  label: "+20"  },
    { bonus: 10,  label: "+10"  },
  ];
  function holesGeometry(){
    const y = H - 32;
    const totalW = W - wallPad*2;
    const slotW = totalW / holes.length;
    return holes.map((h, i) => ({
      ...h,
      i,
      x0: wallPad + i*slotW,
      x1: wallPad + (i+1)*slotW,
      cx: wallPad + (i+0.5)*slotW,
      y0: y-18,
      y1: H,
    }));
  }
  const holeRects = holesGeometry();

  holesList.innerHTML = "";
  holeRects.forEach(h => {
    const el = document.createElement("div");
    el.className = "hole-pill";
    el.textContent = `穴${h.i+1}：${h.label}`;
    holesList.appendChild(el);
  });

  // Pegs (pins)
  const pegs = [];
  const pegRows = 8;
  const pegCols = 8;
  const pegStartY = 92;
  const pegGapX = (W - wallPad*2) / (pegCols-1);
  const pegGapY = 44;
  for (let r=0; r<pegRows; r++){
    const offset = (r % 2) * (pegGapX/2);
    for (let c=0; c<pegCols-1; c++){
      const x = wallPad + offset + c*pegGapX;
      const y = pegStartY + r*pegGapY;
      if (x < wallPad+10 || x > W-wallPad-10) continue;
      pegs.push({ x, y, r: 6.2 });
    }
  }

  // Ball state
  const balls = [];
  let nextBallId = 1;

  // Game state
  let paused = false;
  let dragging = false;
  let dragPos = { x: launchAnchor.x, y: launchAnchor.y };
  let currentBallId = 0;
  let running = false; // active ball exists and not ended
  let lastT = performance.now();
  let raf = null;

  function setStateText(t){ stateLabel.textContent = t; }
  function setBallCount(n){ ballLabel.textContent = String(n); }
  function setLastWinText(t){ lastWinEl.textContent = t; }

  setStateText("待機中");
  setBallCount(0);
  setLastWinText("-");

  function showOverlay(){ overlay.classList.remove("hidden"); }
  function hideOverlay(){ overlay.classList.add("hidden"); }

  function resetMiniUI(){
    paused = false;
    pauseBtn.textContent = "一時停止";
    setStateText("待機中");
    setBallCount(0);
    currentBallId = 0;
    running = false;
    dragging = false;
    dragPos = { x: launchAnchor.x, y: launchAnchor.y };
    showOverlay();
  }

  function addBall(){
    // costs 10 coins
    if (!spend(10)){
      setLastWinText("コイン不足（10必要）");
      return;
    }
    // One active ball at a time (simple)
    balls.length = 0;
    const r = 9;
    const b = {
      id: nextBallId++,
      x: launchAnchor.x,
      y: launchAnchor.y,
      vx: 0,
      vy: 0,
      r,
      active: true,
      launched: false
    };
    balls.push(b);
    currentBallId = b.id;
    running = true;
    setBallCount(1);
    setStateText("発射待ち（引いて離す）");
    hideOverlay();
    ensureLoop();
  }

  startMiniBtn.addEventListener("click", addBall);

  pauseBtn.addEventListener("click", () => {
    if (!running){
      toast("ミニゲームは待機中です。");
      return;
    }
    paused = !paused;
    pauseBtn.textContent = paused ? "再開" : "一時停止";
    setStateText(paused ? "一時停止中" : (dragging ? "発射待ち（引いて離す）" : "プレイ中"));
  });

  abortBtn.addEventListener("click", () => {
    // Interrupt any time (no reward)
    balls.length = 0;
    if (raf) cancelAnimationFrame(raf);
    raf = null;
    setLastWinText("中断しました（獲得なし）");
    resetMiniUI();
  });

  // ---------- input handling (pull & release) ----------
  function pointerPos(ev){
    const rect = canvas.getBoundingClientRect();
    return {
      x: (ev.clientX - rect.left) * (canvas.width / rect.width),
      y: (ev.clientY - rect.top) * (canvas.height / rect.height)
    };
  }

  function hasBallWaiting(){
    const b = balls[0];
    return !!b && b.active && !b.launched;
  }

  function clampPull(p){
    // Pull vector from anchor to p, clamp length.
    const dx = p.x - launchAnchor.x;
    const dy = p.y - launchAnchor.y;
    const len = Math.hypot(dx, dy) || 1;
    const cl = Math.min(launchMaxPull, len);
    return {
      x: launchAnchor.x + dx/len*cl,
      y: launchAnchor.y + dy/len*cl
    };
  }

  function onDown(ev){
    if (!running || paused) return;
    if (!hasBallWaiting()) return;

    const p = pointerPos(ev);
    const b = balls[0];
    // allow dragging near anchor/ball
    const near = (Math.hypot(p.x - b.x, p.y - b.y) < 34) || (Math.hypot(p.x - launchAnchor.x, p.y - launchAnchor.y) < 40);
    if (!near) return;

    dragging = true;
    dragPos = clampPull(p);
    setStateText("発射待ち（引いて離す）");
    canvas.setPointerCapture?.(ev.pointerId);
  }

  function onMove(ev){
    if (!dragging) return;
    const p = pointerPos(ev);
    dragPos = clampPull(p);
  }

  function launch(){
    const b = balls[0];
    if (!b || !b.active || b.launched) return;

    // velocity opposite to pull direction
    const dx = launchAnchor.x - dragPos.x;
    const dy = launchAnchor.y - dragPos.y;
    const power = Math.hypot(dx, dy);
    // calibrate to feel like pinball shooter
    const k = 11.5;
    b.vx = (dx / (power || 1)) * (power * k * 0.45);
    b.vy = (dy / (power || 1)) * (power * k);
    b.launched = true;
    setStateText("プレイ中");
  }

  function onUp(ev){
    if (!dragging) return;
    dragging = false;
    launch();
  }

  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", () => { dragging = false; });

  // ---------- physics ----------
  function resolveCircleCollision(ball, peg){
    const dx = ball.x - peg.x;
    const dy = ball.y - peg.y;
    const dist = Math.hypot(dx, dy) || 1;
    const minDist = ball.r + peg.r;
    if (dist >= minDist) return;

    // push out
    const nx = dx / dist;
    const ny = dy / dist;
    const overlap = (minDist - dist);
    ball.x += nx * overlap;
    ball.y += ny * overlap;

    // reflect velocity along normal
    const vn = ball.vx*nx + ball.vy*ny;
    if (vn < 0){
      ball.vx -= (1 + RESTITUTION) * vn * nx;
      ball.vy -= (1 + RESTITUTION) * vn * ny;
      // small spin noise
      ball.vx += (Math.random() - 0.5) * 12;
    }
  }

  function resolveWalls(ball){
    // left/right walls
    const left = wallPad + ball.r;
    const right = W - wallPad - ball.r;

    if (ball.x < left){
      ball.x = left;
      ball.vx = Math.abs(ball.vx) * RESTITUTION;
    } else if (ball.x > right){
      ball.x = right;
      ball.vx = -Math.abs(ball.vx) * RESTITUTION;
    }

    // top
    const top = 34 + ball.r;
    if (ball.y < top){
      ball.y = top;
      ball.vy = Math.abs(ball.vy) * RESTITUTION;
    }
  }

  function checkHole(ball){
    const yLine = H - 44;
    if (ball.y < yLine) return null;

    // if ball is within a hole region, it "falls in"
    for (const h of holeRects){
      if (ball.x >= h.x0 && ball.x < h.x1){
        return h;
      }
    }
    return null;
  }

  function endBall(hole){
    // award coins
    const win = 30 + (hole?.bonus ?? 0);
    earn(win);
    setLastWinText(`+${win}（30+${hole.bonus}）`);
    balls.length = 0;
    setBallCount(0);
    running = false;
    dragging = false;
    setStateText("待機中");
    showOverlay();
  }

  // ---------- render ----------
  function drawGlowCircle(x, y, r, alpha=1){
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI*2);
    ctx.fill();
    ctx.restore();
  }

  function draw(){
    // background is CSS; here draw board details
    ctx.clearRect(0,0,W,H);

    // frame
    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,.18)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(wallPad-6, 26, W-(wallPad-6)*2, H-40, 22);
    ctx.stroke();
    ctx.restore();

    // pegs
    ctx.save();
    ctx.fillStyle = "rgba(34,211,238,.55)";
    for (const p of pegs){
      drawGlowCircle(p.x, p.y, p.r, 0.9);
    }
    ctx.restore();

    // holes
    for (const h of holeRects){
      ctx.save();
      ctx.fillStyle = "rgba(0,0,0,.35)";
      ctx.fillRect(h.x0, h.y0, h.x1-h.x0, h.y1-h.y0);

      // label
      ctx.fillStyle = "rgba(255,255,255,.85)";
      ctx.font = "900 12px ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Noto Sans JP";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(h.label, h.cx, H - 22);

      // separators
      ctx.strokeStyle = "rgba(255,255,255,.12)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(h.x0, h.y0);
      ctx.lineTo(h.x0, H);
      ctx.stroke();
      ctx.restore();
    }

    // launcher lane
    ctx.save();
    ctx.strokeStyle = "rgba(124,92,255,.35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(W - wallPad - 32, H - 170);
    ctx.lineTo(W - wallPad - 32, H - 44);
    ctx.stroke();
    ctx.restore();

    // pull line
    if (hasBallWaiting()){
      ctx.save();
      ctx.strokeStyle = "rgba(255,255,255,.35)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(launchAnchor.x, launchAnchor.y);
      ctx.lineTo(dragPos.x, dragPos.y);
      ctx.stroke();
      ctx.restore();

      // anchor
      ctx.save();
      ctx.fillStyle = "rgba(255,255,255,.20)";
      drawGlowCircle(launchAnchor.x, launchAnchor.y, 10, 1);
      ctx.restore();
    }

    // ball
    const b = balls[0];
    if (b){
      ctx.save();
      // glow
      ctx.fillStyle = "rgba(124,92,255,.35)";
      drawGlowCircle(b.x, b.y, b.r+7, 0.6);
      ctx.fillStyle = "rgba(255,255,255,.92)";
      drawGlowCircle(b.x, b.y, b.r, 1);
      ctx.restore();
    }

    // pause overlay
    if (paused && running){
      ctx.save();
      ctx.fillStyle = "rgba(0,0,0,.55)";
      ctx.fillRect(0,0,W,H);
      ctx.fillStyle = "rgba(255,255,255,.9)";
      ctx.font = "900 22px ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Noto Sans JP";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("PAUSE", W/2, H/2);
      ctx.restore();
    }
  }

  // ---------- loop ----------
  function ensureLoop(){
    if (raf) return;
    lastT = performance.now();
    raf = requestAnimationFrame(loop);
  }

  function loop(t){
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.033, (t - lastT) / 1000);
    lastT = t;

    if (!paused && running){
      const b = balls[0];
      if (b){
        if (!b.launched){
          // stick to drag pos while waiting
          b.x = dragPos.x;
          b.y = dragPos.y;
        } else {
          // integrate
          b.vy += GRAVITY * dt;
          b.x += b.vx * dt;
          b.y += b.vy * dt;

          b.vx *= Math.pow(AIR_DAMP, dt*60);
          b.vy *= Math.pow(AIR_DAMP, dt*60);

          // collisions
          resolveWalls(b);
          for (const p of pegs) resolveCircleCollision(b, p);

          // floor friction-ish (above holes line)
          if (b.y > H - 60){
            b.vx *= Math.pow(FRICTION, dt*60);
          }

          // hole
          const hole = checkHole(b);
          if (hole){
            endBall(hole);
          }
        }
      }
    } else if (!running){
      // stop loop if completely idle (but keep drawing once)
      cancelAnimationFrame(raf);
      raf = null;
    }

    draw();
  }

  // initial draw
  draw();

  // on resize: keep canvas internal size fixed, CSS scales it; no need.
}
const CoinArcadeView = ({ onBack }) => {
  const mountedRef = useRef(false);
  useEffect(() => {
    if (mountedRef.current) return;
    mountedRef.current = true;
    // Initialize after first paint so DOM nodes are present
    requestAnimationFrame(() => {
      try {
        __initCoinArcade();
      } catch (e) {
        console.error("Coin Arcade init failed:", e);
      }
    });
}, []);
  return /* @__PURE__ */ jsxs("div", { id: "coinArcadeRoot", className: "w-full h-full flex flex-col bg-[#0b0b13] text-white", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between px-6 py-5 border-b border-white/10", children: [
      /* @__PURE__ */ jsx("button", { className: "text-sm font-bold text-white/80", onClick: onBack, children: "\u623B\u308B" }),
      /* @__PURE__ */ jsx("div", { className: "text-lg font-extrabold tracking-wide", children: "Coin Arcade" }),
      /* @__PURE__ */ jsx("div", { className: "text-sm font-bold", children: /* @__PURE__ */ jsxs("span", { children: ["\u30B3\u30A4\u30F3: ", /* @__PURE__ */ jsx("span", { id: "coin" })] }) })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "flex-1 overflow-auto p-6", children: [
      /* @__PURE__ */ jsxs("div", { className: "bg-white/5 rounded-3xl p-6 mb-6", children: [
        /* @__PURE__ */ jsx("div", { className: "text-sm font-bold text-white/80 mb-3", children: "\u30B9\u30ED\u30C3\u30C8 (100\u30B3\u30A4\u30F3 / \u5F53\u305F\u308A 500\u30B3\u30A4\u30F3)" }),
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-4", children: [
          /* @__PURE__ */ jsxs("div", { className: "flex gap-2", children: [
            /* @__PURE__ */ jsx("div", { id: "reel0", className: "w-16 h-16 rounded-2xl bg-black/30 flex items-center justify-center text-2xl font-extrabold" }),
            /* @__PURE__ */ jsx("div", { id: "reel1", className: "w-16 h-16 rounded-2xl bg-black/30 flex items-center justify-center text-2xl font-extrabold" }),
            /* @__PURE__ */ jsx("div", { id: "reel2", className: "w-16 h-16 rounded-2xl bg-black/30 flex items-center justify-center text-2xl font-extrabold" })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "flex-1 flex flex-col gap-2", children: [
            /* @__PURE__ */ jsxs("div", { className: "flex gap-3", children: [
              /* @__PURE__ */ jsx("button", { id: "spinBtn", className: "px-4 py-3 rounded-2xl bg-green-500 text-white font-extrabold" , children: "\u56DE\u3059" }),
              /* @__PURE__ */ jsx("button", { id: "slotAutoBtn", className: "px-4 py-3 rounded-2xl bg-white/10 text-white font-extrabold", children: "\u81EA\u52D5" }),
              /* @__PURE__ */ jsx("button", { id: "resetBtn", className: "px-4 py-3 rounded-2xl bg-white/10 text-white font-extrabold", children: "\u30EA\u30BB\u30C3\u30C8" })
            ] }),
            /* @__PURE__ */ jsx("div", { id: "slotHint", className: "text-xs text-white/60" }),
            /* @__PURE__ */ jsx("div", { id: "slotResult", className: "text-sm font-bold" })
          ] })
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "bg-white/5 rounded-3xl p-6", children: [
        /* @__PURE__ */ jsx("div", { className: "text-sm font-bold text-white/80 mb-3", children: "\u30DF\u30CB\u30B2\u30FC\u30E0 (10\u30B3\u30A4\u30F3 / \u7403)" }),
        /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap gap-3 mb-4", children: [
          /* @__PURE__ */ jsx("button", { id: "startMiniBtn", className: "px-4 py-3 rounded-2xl bg-blue-500 text-white font-extrabold", children: "\u958B\u59CB" }),
          /* @__PURE__ */ jsx("button", { id: "pauseBtn", className: "px-4 py-3 rounded-2xl bg-white/10 text-white font-extrabold", children: "\u4E00\u6642\u505C\u6B62" }),
          /* @__PURE__ */ jsx("button", { id: "abortBtn", className: "px-4 py-3 rounded-2xl bg-white/10 text-white font-extrabold", children: "\u4E2D\u65AD" })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between text-xs text-white/70 mb-3", children: [
          /* @__PURE__ */ jsx("div", { id: "stateLabel" }),
          /* @__PURE__ */ jsx("div", { children: /* @__PURE__ */ jsxs("span", { children: ["\u7403: ", /* @__PURE__ */ jsx("span", { id: "ballLabel" })] }) })
        ] }),
        /* @__PURE__ */ jsx("div", { className: "relative", children: /* @__PURE__ */ jsx("canvas", { id: "game", width: 380, height: 520, className: "w-full max-w-[420px] mx-auto rounded-3xl bg-black/30 block" }) }),
        /* @__PURE__ */ jsx("div", { id: "overlay", className: "hidden" }),
        /* @__PURE__ */ jsxs("div", { className: "mt-4 flex items-center justify-between", children: [
          /* @__PURE__ */ jsx("div", { className: "text-xs text-white/70", children: /* @__PURE__ */ jsxs("span", { children: ["\u6700\u7D42\u7372\u5F97: ", /* @__PURE__ */ jsx("span", { id: "lastWin" })] }) }),
          /* @__PURE__ */ jsx("div", { id: "holesList", className: "flex flex-wrap gap-2 justify-end" })
        ] })
      ] })
    ] })
  ] });
};
// ===================== /Coin Arcade =====================

function App() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [view, setView] = useState("auth");
  // If URL hash is "#coin-arcade", open Coin Arcade without changing existing UI by default.
  useEffect(() => {
    const applyHash = () => {
      if (typeof window !== "undefined" && window.location && window.location.hash === "#coin-arcade") {
        setView("coin-arcade");
      }
    };
    applyHash();
    window.addEventListener("hashchange", applyHash);
    return () => window.removeEventListener("hashchange", applyHash);
  }, []);

  const [activeChatId, setActiveChatId] = useState(null);
  const [allUsers, setAllUsers] = useState([]);
  const [chats, setChats] = useState([]);
  const [posts, setPosts] = useState([]);
  const [postsHasMore, setPostsHasMore] = useState(true);
  const [postsLoadingMore, setPostsLoadingMore] = useState(false);
  const postsCursorRef = useRef(null);
  const postsTopCursorRef = useRef(null);
  const postsReachedEndRef = useRef(false);
  const POSTS_PAGE_SIZE = 5;

  const [notification, setNotification] = useState(null);
  const [miniGameInvite, setMiniGameInvite] = useState(null);
  const [miniGameInviteFrom, setMiniGameInviteFrom] = useState(null);
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [mutedChats, setMutedChats] = useState(() => {
    const saved = localStorage.getItem("mutedChats");
    return saved ? JSON.parse(saved) : [];
  });
  const [activeCall, setActiveCall] = useState(null);
  const [userEffects, setUserEffects] = useState([]);
  const [activeEffect, setActiveEffect] = useState("Normal");
  const [currentChatBackground, setCurrentChatBackground] = useState(null);
  const processedMsgIds = useRef(/* @__PURE__ */ new Set());
  useEffect(() => {
    if (user) syncPushPrefs(user); // ミュート中のトークをサーバーにも反映（アプリを閉じている間の通知に効かせる）
  }, [mutedChats, user?.uid]);
  const toggleMuteChat = (chatId) => {
    setMutedChats((prev) => {
      const next = prev.includes(chatId) ? prev.filter((id) => id !== chatId) : [...prev, chatId];
      localStorage.setItem("mutedChats", JSON.stringify(next));
      return next;
    });
  };
  useEffect(() => {
    const unlockAudio = () => {
      initAudioContext();
      window.removeEventListener("click", unlockAudio);
      window.removeEventListener("touchstart", unlockAudio);
    };
    window.addEventListener("click", unlockAudio);
    window.addEventListener("touchstart", unlockAudio);
    // Use public/manifest.json; do not inject data-URL manifests at runtime.
    try {
      document.querySelectorAll('link[rel="icon"], link[rel="shortcut icon"]').forEach((el) => el.parentNode?.removeChild(el));
      const iconLink = document.createElement("link");
      iconLink.rel = "icon";
      iconLink.href = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><text y="48" font-size="48">\u{1F4AC}</text></svg>';
      document.head.appendChild(iconLink);
    } catch {
    }
    setPersistence(auth, browserLocalPersistence);
    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      if (u) {
        setUser(u);
        const docSnap = await getDoc(doc(db, "artifacts", appId, "public", "data", "users", u.uid));
        if (docSnap.exists()) {
          setProfile(docSnap.data());
        } else {
                    let savedGuest = null;
          if (u.isAnonymous) {
            try {
              savedGuest = JSON.parse(localStorage.getItem("guestProfile") || "null");
            } catch {
              savedGuest = null;
            }
          }
          const initialProfile = {
            uid: u.uid,
            name: savedGuest?.name || u.displayName || `User_${u.uid.slice(0, 4)}`,
            id: savedGuest?.id || `user_${u.uid.slice(0, 6)}`,
            status: savedGuest?.status || "よろしくお願いします！",
            birthday: savedGuest?.birthday || "",
            avatar: savedGuest?.avatar || "https://api.dicebear.com/7.x/avataaars/svg?seed=" + u.uid,
            cover: savedGuest?.cover || "https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800&q=80",
            friends: Array.isArray(savedGuest?.friends) ? savedGuest.friends : [],
            hiddenFriends: Array.isArray(savedGuest?.hiddenFriends) ? savedGuest.hiddenFriends : [],
            hiddenChats: Array.isArray(savedGuest?.hiddenChats) ? savedGuest.hiddenChats : [],
            wallet: typeof savedGuest?.wallet === "number" ? savedGuest.wallet : 1e3,
            isBanned: false
          };
          await setDoc(doc(db, "artifacts", appId, "public", "data", "users", u.uid), initialProfile);
          setProfile(initialProfile);
        }
        setView(takePendingView() || "home");
      } else {
        setUser(null);
        setProfile(null);
        setView("auth");
      }
    });
    return () => {
      unsubscribe();
      window.removeEventListener("click", unlockAudio);
      window.removeEventListener("touchstart", unlockAudio);
    };
  }, []);
  const showNotification = (msg) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3e3);
  };

  // Listen for mini-game invites sent by admin
  useEffect(() => {
    if (!user?.uid) return;
    const qInv = query(
      collection(db, "artifacts", appId, "public", "data", "minigame_invites"),
      where("toUid", "==", user.uid),
      where("status", "==", "pending"),
      limit(1)
    );
    const unsub = onSnapshot(qInv, (snap) => {
      if (snap.empty) {
        setMiniGameInvite(null);
        setMiniGameInviteFrom(null);
        return;
      }
      const d = snap.docs[0];
      const inv = { id: d.id, ...d.data() };
      setMiniGameInvite(inv);
      const fromUid = inv.fromUid;
      if (fromUid) {
        const u = allUsers.find((x) => x.uid === fromUid) || null;
        setMiniGameInviteFrom(u);
      } else {
        setMiniGameInviteFrom(null);
      }
      if (!processedMsgIds.current.has("minigame_inv_" + d.id)) {
        processedMsgIds.current.add("minigame_inv_" + d.id);
        showNotification("ミニゲームの招待が届きました！");
      }
    });
    return () => unsub();
  }, [user?.uid, allUsers]);
  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    showNotification("ID\u3092\u30B3\u30D4\u30FC\u3057\u307E\u3057\u305F");
  };

const loadMorePosts = async () => {
  if (!user) return;
  if (!postsHasMore || postsLoadingMore) return;
  const cursor = postsCursorRef.current;
  if (!cursor) return;
  setPostsLoadingMore(true);
  try {
    const q = query(
      collection(db, "artifacts", appId, "public", "data", "posts"),
      orderBy("createdAt", "desc"),
      startAfter(cursor),
      limit(POSTS_PAGE_SIZE)
    );
    const snap = await getDocs(q);
    const more = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    if (more.length > 0) {
      setPosts((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        const merged = [...prev, ...more.filter((p) => !seen.has(p.id))];
        merged.sort((a, b) => {
          const ta = a.createdAt?.toMillis ? a.createdAt.toMillis() : a.createdAt?.seconds ? a.createdAt.seconds * 1e3 : 0;
          const tb = b.createdAt?.toMillis ? b.createdAt.toMillis() : b.createdAt?.seconds ? b.createdAt.seconds * 1e3 : 0;
          return tb - ta;
        });
        return merged;
      });
      postsCursorRef.current = snap.docs[snap.docs.length - 1];
    }
    if (snap.docs.length < POSTS_PAGE_SIZE) { postsReachedEndRef.current = true; setPostsHasMore(false); }
  } catch (e) {
    console.error("loadMorePosts failed:", e);
  } finally {
    setPostsLoadingMore(false);
  }
};

  useEffect(() => {
    if (!user) return;
    const unsubProfile = onSnapshot(doc(db, "artifacts", appId, "public", "data", "users", user.uid), (doc2) => {
      if (doc2.exists()) setProfile(doc2.data());
    });
    const unsubUsers = onSnapshot(query(collection(db, "artifacts", appId, "public", "data", "users")), (snap) => {
      setAllUsers(snap.docs.map((d) => d.data()));
    });
    const unsubEffects = onSnapshot(query(collection(db, "artifacts", appId, "public", "data", "users", user.uid, "effects"), orderBy("createdAt", "desc")), (snap) => {
      setUserEffects(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    const unsubChats = onSnapshot(query(collection(db, "artifacts", appId, "public", "data", "chats"), where("participants", "array-contains", user.uid)), (snap) => {
      const chatList = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      snap.docChanges().forEach((change) => {
        if (change.type === "added" || change.type === "modified") {
          const data = change.doc.data();
          const lastMsg = data.lastMessage;
          if (lastMsg && lastMsg.senderId !== user.uid && lastMsg.createdAt) {
            const now = Date.now();
            let msgTime = 0;
            if (lastMsg.createdAt?.seconds) {
              msgTime = lastMsg.createdAt.seconds * 1e3;
            } else if (lastMsg.createdAt?.toMillis) {
              msgTime = lastMsg.createdAt.toMillis();
            } else if (lastMsg.createdAt instanceof Date) {
              msgTime = lastMsg.createdAt.getTime();
            } else {
              msgTime = now;
            }
            const msgUniqueKey = `${change.doc.id}_${msgTime}`;
            if (now - msgTime < 3e4 && !processedMsgIds.current.has(msgUniqueKey)) {
              if (messageAlertsEnabled(change.doc.id)) playNotificationSound();
              notifyNewMessage(change.doc.id, data, lastMsg);
              processedMsgIds.current.add(msgUniqueKey);
            }
          }
        }
      });
      setChats(chatList);
      setActiveCall((prev) => {
        const incoming = chatList.find((c) => c.callStatus?.status === "ringing" && c.callStatus.callerId !== user.uid);
        if (incoming && (!prev || prev.chatId !== incoming.id || prev?.callData?.sessionId !== incoming.callStatus?.sessionId)) {
          return {
            chatId: incoming.id,
            callData: incoming.callStatus,
            isVideo: incoming.callStatus?.callType !== "audio",
            isGroupCall: false,
            isCaller: false,
            phase: "incoming"
          };
        }
        if (!prev) return prev;
        if (prev.isGroupCall) return prev;
        const currentChat = chatList.find((c) => c.id === prev.chatId);
        const status = currentChat?.callStatus?.status;
        if (!currentChat || !currentChat.callStatus) return null;
        if (status === "accepted") {
          return { ...prev, phase: "inCall", callData: currentChat.callStatus, isVideo: currentChat.callStatus?.callType !== "audio", isCaller: currentChat.callStatus?.callerId === user.uid };
        }
        if (status === "ringing") {
          const incomingCall = currentChat.callStatus?.callerId !== user.uid;
          return { ...prev, phase: incomingCall ? "incoming" : "dialing", callData: currentChat.callStatus, isVideo: currentChat.callStatus?.callType !== "audio", isCaller: !incomingCall };
        }
        return null;
      });
    });
        // VOOM: 少しずつ読み込む（limit=5）
    setPosts([]);
    postsCursorRef.current = null;
    setPostsHasMore(true);
    postsReachedEndRef.current = false;

    const firstPostsQuery = query(
      collection(db, "artifacts", appId, "public", "data", "posts"),
      orderBy("createdAt", "desc"),
      limit(POSTS_PAGE_SIZE)
    );
    const unsubPosts = onSnapshot(firstPostsQuery, (snap) => {
      const first = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      // 最新ページの末尾カーソル（常に更新）
      if (snap.docs.length > 0) {
        postsTopCursorRef.current = snap.docs[snap.docs.length - 1];
        // まだ「追加読み込み」を始めていない場合は、ページングカーソルも初期化
        if (!postsCursorRef.current) postsCursorRef.current = postsTopCursorRef.current;
      } else {
        postsTopCursorRef.current = null;
        if (!postsCursorRef.current) postsCursorRef.current = null;
      }
      // 末尾まで到達済みでなければ、最新ページが満杯かどうかで hasMore を更新（後から投稿が増えた場合も true に戻せる）
      setPostsHasMore(!postsReachedEndRef.current && snap.docs.length === POSTS_PAGE_SIZE);
      setPosts((prev) => {
        const map = new Map(prev.map((p) => [p.id, p]));
        first.forEach((p) => map.set(p.id, p));
        const merged = Array.from(map.values());
        merged.sort((a, b) => {
          const ta = a.createdAt?.toMillis ? a.createdAt.toMillis() : a.createdAt?.seconds ? a.createdAt.seconds * 1e3 : 0;
          const tb = b.createdAt?.toMillis ? b.createdAt.toMillis() : b.createdAt?.seconds ? b.createdAt.seconds * 1e3 : 0;
          return tb - ta;
        });
        return merged;
      });
    });
    return () => {
      unsubProfile();
      unsubUsers();
      unsubChats();
      unsubPosts();
      unsubEffects();
    };
  }, [user]);
  const addFriendById = async (targetId) => {
    if (!targetId) return;
    const targetUser = allUsers.find((u) => u.id === targetId || u.uid === targetId);
    if (targetUser && targetUser.uid !== user.uid) {
      if ((profile.friends || []).includes(targetUser.uid)) {
        showNotification("\u65E2\u306B\u53CB\u3060\u3061\u3067\u3059\u3002");
        return;
      }
      await updateDoc(doc(db, "artifacts", appId, "public", "data", "users", user.uid), { friends: arrayUnion(targetUser.uid) });
      await updateDoc(doc(db, "artifacts", appId, "public", "data", "users", targetUser.uid), { friends: arrayUnion(user.uid) });
      showNotification(`${targetUser.name}\u3092\u8FFD\u52A0\u3057\u307E\u3057\u305F`);
      setSearchModalOpen(false);
    } else {
      showNotification("\u30E6\u30FC\u30B6\u30FC\u304C\u898B\u3064\u304B\u308A\u307E\u305B\u3093");
    }
  };
  const startChatWithUser = async (targetUid) => {
    const existingChat = chats.find(
      (c) => !c.isGroup && c.participants.includes(targetUid) && c.participants.includes(user.uid)
    );
    if (existingChat) {
      setActiveChatId(existingChat.id);
      setView("chatroom");
    } else {
      const targetUser = allUsers.find((u) => u.uid === targetUid);
      const newChat = {
        name: targetUser ? targetUser.name : "Chat",
        icon: targetUser ? targetUser.avatar : "",
        participants: [user.uid, targetUid],
        isGroup: false,
        createdBy: user.uid,
        updatedAt: serverTimestamp(),
        lastMessage: { content: "\u30C1\u30E3\u30C3\u30C8\u3092\u958B\u59CB\u3057\u307E\u3057\u305F", senderId: user.uid, readBy: [user.uid] }
      };
      try {
        const ref = await addDoc(collection(db, "artifacts", appId, "public", "data", "chats"), newChat);
        setActiveChatId(ref.id);
        setView("chatroom");
      } catch (e) {
        showNotification("\u30A8\u30E9\u30FC\u304C\u767A\u751F\u3057\u307E\u3057\u305F");
      }
    }
  };
  const cleanupCallSignaling = async (chatId, targetSessionId = null) => {
    try {
      const signalingRef = doc(db, "artifacts", appId, "public", "data", "chats", chatId, "call_signaling", "session");
      const candidatesCol = collection(db, "artifacts", appId, "public", "data", "chats", chatId, "call_signaling", "candidates", "list");
      try {
        if (!targetSessionId) {
          await deleteDoc(signalingRef);
        } else {
          const signalingSnap = await getDoc(signalingRef).catch(() => null);
          const signalingData = signalingSnap?.data?.();
          if (signalingData?.sessionId === targetSessionId) {
            await deleteDoc(signalingRef);
          }
        }
      } catch {
      }
      const candidatesQuery = targetSessionId ? query(candidatesCol, where("sessionId", "==", targetSessionId)) : candidatesCol;
      const snap = await getDocs(candidatesQuery).catch(() => null);
      if (!snap) return;
      const BATCH_LIMIT = 450;
      let batch = writeBatch(db);
      let i = 0;
      for (const d of snap.docs) {
        batch.delete(d.ref);
        i++;
        if (i % BATCH_LIMIT === 0) {
          await batch.commit();
          batch = writeBatch(db);
        }
      }
      await batch.commit();

      // 通話中のリアクション・お絵かきも消す
      const fxCol = collection(db, "artifacts", appId, "public", "data", "chats", chatId, "call_fx");
      const fxSnap = await getDocs(targetSessionId ? query(fxCol, where("sessionId", "==", targetSessionId)) : fxCol).catch(() => null);
      if (fxSnap) await Promise.all(fxSnap.docs.map((d) => deleteDoc(d.ref).catch(() => {})));
    } catch (e) {
      console.warn("cleanupCallSignaling failed (non-fatal):", e);
    }
  };

const cleanupGroupCallArtifacts = async (chatId, sessionId) => {
  if (!chatId || !sessionId) return;
  try {
    const sessionRef = doc(db, "artifacts", appId, "public", "data", "chats", chatId, "group_calls", sessionId);

    const deleteDocsInCollection = async (colRef) => {
      const snap = await getDocs(colRef).catch(() => null);
      if (!snap) return;
      const BATCH_LIMIT = 450;
      let batch = writeBatch(db);
      let i = 0;
      for (const d of snap.docs) {
        batch.delete(d.ref);
        i++;
        if (i % BATCH_LIMIT === 0) {
          await batch.commit();
          batch = writeBatch(db);
        }
      }
      await batch.commit();
    };

    const pairsCol = collection(sessionRef, "pairs");
    const pairsSnap = await getDocs(pairsCol).catch(() => null);
    if (pairsSnap) {
      for (const pairDoc of pairsSnap.docs) {
        await deleteDocsInCollection(collection(pairDoc.ref, "candidates"));
        await deleteDoc(pairDoc.ref).catch(() => {});
      }
    }

    await deleteDocsInCollection(collection(sessionRef, "participants"));
    await deleteDocsInCollection(query(collection(db, "artifacts", appId, "public", "data", "chats", chatId, "call_fx"), where("sessionId", "==", sessionId)));
    await deleteDoc(sessionRef).catch(() => {});
  } catch (e) {
    console.warn("cleanupGroupCallArtifacts failed (non-fatal):", e);
  }
};

const leaveGroupCall = async (chatId, sessionId, { forceClear = false } = {}) => {
  if (!chatId || !sessionId) return;
  const chatRef = doc(db, "artifacts", appId, "public", "data", "chats", chatId);
  const sessionRef = doc(db, "artifacts", appId, "public", "data", "chats", chatId, "group_calls", sessionId);
  try {
    await deleteDoc(doc(sessionRef, "participants", user.uid)).catch(() => {});
    const remainingSnap = await getDocs(query(collection(sessionRef, "participants"), limit(1))).catch(() => null);
    const isEmpty = !!remainingSnap?.empty;

    const chatSnap = await getDoc(chatRef).catch(() => null);
    const cs = chatSnap?.data?.()?.callStatus || null;
    const shouldClear = forceClear || (cs?.status === "group" && cs?.sessionId === sessionId && isEmpty);

    if (shouldClear) {
      await updateDoc(chatRef, { callStatus: deleteField() }).catch(() => {});
    }
    if (isEmpty) {
      await cleanupGroupCallArtifacts(chatId, sessionId);
    }
  } catch (e) {
    console.warn("leaveGroupCall failed (non-fatal):", e);
  }
};

  const startVideoCall = async (chatId, isVideo = true, isJoin = false, joinCallerId, joinSessionId) => {
  const chat = chats.find((c) => c.id === chatId);
  const isGroup = chat?.isGroup;
  const callType = isVideo ? "video" : "audio";
  const chatRef = doc(db, "artifacts", appId, "public", "data", "chats", chatId);

  // Join an existing call (used by "参加する" button)
  if (isJoin) {
    const callerId = joinCallerId || chat?.callStatus?.callerId || user.uid;
    const sessionId = joinSessionId || chat?.callStatus?.sessionId || `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;

    if (isGroup) {
      try {
        const sessionRef = doc(db, "artifacts", appId, "public", "data", "chats", chatId, "group_calls", sessionId);
        await setDoc(sessionRef, { sessionId, callType, updatedAt: serverTimestamp() }, { merge: true });
        await setDoc(doc(sessionRef, "participants", user.uid), {
          uid: user.uid,
          name: profile?.name || user.displayName || "",
          joinedAt: serverTimestamp(),
          videoEnabled: !!isVideo,
          screenSharing: false
        }, { merge: true });
      } catch (e) {
        console.warn("Failed to join group call presence (non-fatal):", e);
      }
    }

    setActiveCall({
      chatId,
      callData: { callerId, sessionId, callType, status: "accepted" },
      isVideo,
      isGroupCall: !!isGroup,
      isCaller: callerId === user.uid,
      phase: "inCall"
    });
    return;
  }

  // Start a new call
  if (isGroup) {
    try {
      const sessionId = `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;

      // Store session info on the chat so everyone joins the same session.
      await updateDoc(chatRef, {
        callStatus: {
          status: "group",
          callerId: user.uid,
          callType,
          sessionId,
          timestamp: Date.now()
        }
      });
      pushNotify(user, { kind: "call", chatId });

      const sessionRef = doc(db, "artifacts", appId, "public", "data", "chats", chatId, "group_calls", sessionId);
      await setDoc(sessionRef, { sessionId, callType, hostId: user.uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }, { merge: true });
      await setDoc(doc(sessionRef, "participants", user.uid), {
        uid: user.uid,
        name: profile?.name || user.displayName || "",
        joinedAt: serverTimestamp(),
        videoEnabled: !!isVideo,
        screenSharing: false
      }, { merge: true });

      await addDoc(collection(db, "artifacts", appId, "public", "data", "chats", chatId, "messages"), {
        senderId: user.uid,
        content: "通話を開始しました",
        type: "call_invite",
        callType,
        callSessionId: sessionId,
        createdAt: serverTimestamp(),
        readBy: [user.uid]
      });

      setActiveCall({
        chatId,
        callData: { callerId: user.uid, sessionId, callType, status: "accepted" },
        isVideo,
        isGroupCall: true,
        isCaller: true,
        phase: "inCall"
      });
    } catch (e) {
      console.error(e);
      showNotification("開始に失敗しました");
    }
  } else {
    try {
      const sessionId = `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
      await cleanupCallSignaling(chatId);
      await updateDoc(chatRef, {
        callStatus: {
          status: "ringing",
          callerId: user.uid,
          callType,
          sessionId,
          timestamp: Date.now()
        }
      });
      pushNotify(user, { kind: "call", chatId });
      setActiveCall({
        chatId,
        callData: { status: "ringing", callerId: user.uid, callType, sessionId },
        isVideo,
        isGroupCall: false,
        isCaller: true,
        phase: "dialing"
      });
    } catch (e) {
      console.error(e);
      showNotification("発信に失敗しました");
    }
  }
};
  const endCall = async (chatId, callData, { clearStatus = true } = {}) => {
  const isGroup = !!(activeCall && activeCall.chatId === chatId && activeCall.isGroupCall);
  stopRing();
  closeCallNotification(chatId);
  if (!isGroup && callData?.status === "ringing" && callData?.callerId === user.uid && callData?.sessionId) {
    pushNotify(user, { kind: "missed", chatId, sessionId: callData.sessionId }); // 相手に「不在着信」を通知
  }
  try {
    if (isGroup) {
      const sessionId = callData?.sessionId || activeCall?.callData?.sessionId || null;
      if (sessionId) {
        await leaveGroupCall(chatId, sessionId, { forceClear: clearStatus });
      }
    } else {
      if (clearStatus) {
        await updateDoc(doc(db, "artifacts", appId, "public", "data", "chats", chatId), { callStatus: deleteField() });
      }
      await cleanupCallSignaling(chatId, callData?.sessionId || null);
    }
  } catch (e) {
    console.error("Failed to end call:", e);
  } finally {
    setActiveCall(null);
  }
};  const acceptIncomingCall = async () => {
    if (!activeCall) return;
    stopRing();
    closeCallNotification(activeCall.chatId);
    try {
      const callData = activeCallChat?.callStatus || activeCall.callData || {};
      const nextCallData = {
        ...callData,
        status: "accepted",
        callerId: callData.callerId,
        callType: callData.callType || (activeCall?.isVideo ? "video" : "audio"),
        sessionId: callData.sessionId || `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`,
        acceptedBy: user.uid,
        acceptedAt: Date.now()
      };
      await updateDoc(doc(db, "artifacts", appId, "public", "data", "chats", activeCall.chatId), { callStatus: nextCallData });
      setActiveCall((prev) => prev ? { ...prev, phase: "inCall", callData: nextCallData, isCaller: false } : prev);
    } catch (e) {
      console.error(e);
      showNotification("\u5FDC\u7B54\u306B\u5931\u6557\u3057\u307E\u3057\u305F");
    }
  };
  useEffect(() => {
    if (!activeCall || !chats.length) return;
    const callChat = chats.find((c) => c.id === activeCall.chatId);
    if (callChat && callChat.backgroundImage) {
      setCurrentChatBackground(callChat.backgroundImage);
    } else {
      setCurrentChatBackground(null);
    }
  }, [activeCall, chats]);
  const activeCallChat = activeCall ? chats.find((c) => c.id === activeCall.chatId) : null;
  const syncedCallData = activeCallChat?.callStatus || activeCall?.callData || null;
  const effectiveCallPhase = useMemo(() => {
    if (!activeCall) return null;
    if (activeCall.isGroupCall) return activeCall.phase;
    const callStatus = syncedCallData?.status;
    if (!callStatus) return activeCall.phase || null;
    if (callStatus === "accepted") return "inCall";
    if (callStatus === "ringing") {
      return syncedCallData?.callerId === user.uid ? "dialing" : "incoming";
    }
    return activeCall.phase || null;
  }, [activeCall, syncedCallData, user?.uid]);
  return /* @__PURE__ */ jsx("div", { className: "w-full h-[100dvh] bg-[#d7dbe1] flex justify-center overflow-hidden", children: /* @__PURE__ */ jsxs("div", { className: "w-[430px] max-w-full h-[100dvh] bg-[#f3f4f6] border-x border-gray-300 flex flex-col relative overflow-hidden", children: [
    notification && /* @__PURE__ */ jsx("div", { className: "fixed top-10 left-1/2 -translate-x-1/2 z-[300] bg-black/85 text-white px-6 py-2 rounded-full text-xs font-bold shadow-2xl animate-bounce", children: notification }),
    !user ? /* @__PURE__ */ jsx(AuthView, { onLogin: setUser, showNotification }) : /* @__PURE__ */ jsxs(Fragment, { children: [
      activeCall ? effectiveCallPhase === "incoming" ? /* @__PURE__ */ jsx(
        IncomingCallOverlay,
        {
          callData: syncedCallData || activeCall.callData,
          allUsers,
          onDecline: () => endCall(activeCall.chatId, syncedCallData || activeCall.callData),
          onAccept: acceptIncomingCall
        }
      ) : effectiveCallPhase === "dialing" ? /* @__PURE__ */ jsx(
        OutgoingCallOverlay,
        {
          callData: syncedCallData || activeCall.callData,
          allUsers,
          onCancel: () => endCall(activeCall.chatId, syncedCallData || activeCall.callData)
        }
      ) : /* @__PURE__ */ jsxs("div", { className: "relative w-full h-full", children: [
        activeCall.isGroupCall ? /* @__PURE__ */ jsx(
  GroupCallView,
  {
    user,
    chatId: activeCall.chatId,
    room: { user, profile, allUsers, chat: activeCallChat, db, appId },
    callData: syncedCallData || activeCall.callData,
    effects: userEffects,
    isVideoEnabled: activeCall.isVideo,
    activeEffect,
    backgroundUrl: currentChatBackground,
    onEndCall: () => endCall(activeCall.chatId, syncedCallData || activeCall.callData, { clearStatus: !activeCall.isGroupCall })
  }
) : /* @__PURE__ */ jsx(
  VideoCallView,
  {
    user,
    chatId: activeCall.chatId,
    room: { user, profile, allUsers, chat: activeCallChat, db, appId },
    callData: syncedCallData || activeCall.callData,
    isCaller: activeCall.isCaller,
    effects: userEffects,
    isVideoEnabled: activeCall.isVideo,
    activeEffect,
    backgroundUrl: currentChatBackground,
    onEndCall: () => endCall(activeCall.chatId, syncedCallData || activeCall.callData, { clearStatus: !activeCall.isGroupCall })
  }
),
        /* @__PURE__ */ jsxs("div", { className: "call-effect-bar absolute top-4 left-0 right-0 px-4 flex gap-2 overflow-x-auto scrollbar-hide z-[1001]", children: [
          /* @__PURE__ */ jsx("button", { onClick: () => setActiveEffect("Normal"), className: `p-2 rounded-xl text-xs font-bold whitespace-nowrap ${activeEffect === "Normal" ? "bg-white text-black" : "bg-black/50 text-white"}`, children: "Normal" }),
          userEffects.map((ef) => /* @__PURE__ */ jsxs("button", { onClick: () => setActiveEffect(ef.name), className: `p-2 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-1 ${activeEffect === ef.name ? "bg-white text-black" : "bg-black/50 text-white"}`, children: [
            /* @__PURE__ */ jsx(Sparkles, { className: "w-3 h-3" }),
            " ",
            ef.name
          ] }, ef.id))
        ] })
      ] }) : /* @__PURE__ */ jsxs("div", { className: "flex-1 overflow-hidden relative", children: [
        view === "home" && /* @__PURE__ */ jsx(HomeView, { user, profile, allUsers, chats, setView, setActiveChatId, setSearchModalOpen, startChatWithUser, showNotification }),
        view === "voom" && /* @__PURE__ */ jsx(VoomView, { user, allUsers, profile, posts, showNotification, db, appId, onLoadMore: loadMorePosts, hasMore: postsHasMore, loadingMore: postsLoadingMore }),
        view === "chatroom" && /* @__PURE__ */ jsx(ChatRoomView, { user, profile, allUsers, chats, activeChatId, setActiveChatId, setView, db, appId, mutedChats, toggleMuteChat, showNotification, addFriendById, startChatWithUser, startVideoCall }, `${user.uid}:${activeChatId}`),
        view === "profile" && /* @__PURE__ */ jsx(ProfileEditView, { user, profile, setView, showNotification, copyToClipboard }),
        view === "qr" && /* @__PURE__ */ jsx(QRScannerView, { user, setView, addFriendById }),
        view === "group-create" && /* @__PURE__ */ jsx(GroupCreateView, { user, profile, allUsers, chats, setView, showNotification }),
        view === "birthday-cards" && /* @__PURE__ */ jsx(BirthdayCardBox, { user, setView }),
        view === "sticker-create" && /* @__PURE__ */ jsx(StickerEditor, { user, profile, onClose: () => setView("sticker-store"), showNotification }),
        view === "sticker-store" && /* @__PURE__ */ jsx(StickerStoreView, { user, setView, showNotification, profile, allUsers }),
        view === "coin-arcade" && /* @__PURE__ */ jsx(CoinArcadeView, { onBack: () => setView("home") }),
        view === "news" && /* @__PURE__ */ jsx(NewsView, { user, db, appId, showNotification }),
        view === "wallet" && /* @__PURE__ */ jsx(WalletView, { user, profile, allUsers, chats, db, appId, setView, showNotification }),
        view === "services" && /* @__PURE__ */ jsx(ServicesView, { setView }),
        view === "devtools" && /* @__PURE__ */ jsx(DevToolsView, { user, setView }),
        view === "charge" && /* @__PURE__ */ jsx(ChargeView, { user, db, appId, setView, showNotification }),
        view === "openchat" && /* @__PURE__ */ jsx(OpenChatView, { user, profile, db, appId, setView, setActiveChatId, showNotification }),
        view === "keep" && /* @__PURE__ */ jsx(KeepView, { user, db, appId, setView, showNotification }),
        view === "calendar" && /* @__PURE__ */ jsx(CalendarView, { user, profile, allUsers, db, appId, setView, showNotification }),
        view === "weather" && /* @__PURE__ */ jsx(WeatherView, { setView, showNotification }),
        view === "fortune" && /* @__PURE__ */ jsx(FortuneView, { user, setView }),
        view === "settings" && /* @__PURE__ */ jsx(SettingsView, { user, profile, allUsers, chats, setView, mutedChats, toggleMuteChat, onLogout: async () => { await unsubscribePush(user); signOut(auth); }, db, appId, showNotification }),
        view === "reminders" && /* @__PURE__ */ jsx(RemindersView, { user, setView, showNotification }),
        view === "ringtone" && /* @__PURE__ */ jsx(RingtoneView, { profile, allUsers, setView, showNotification }),
        view === "toolbox" && /* @__PURE__ */ jsx(ToolboxView, { setView, showNotification }),
        view === "integrations" && /* @__PURE__ */ jsx(IntegrationsView, { user, chats, allUsers, setView, showNotification }),
        (view === "tools-translate" || view === "tools-fx" || view === "tools-wiki") && /* @__PURE__ */ jsx(ToolsView, { tab: view.slice(6), setView, showNotification }),
        view === "pachinko" && /* @__PURE__ */ jsx(PachinkoView, { user, profile, onBack: () => setView("home"), showNotification }),
        view === "minigame" && /* @__PURE__ */ jsx(ShootingMiniGameView, { user, invite: miniGameInvite, onBack: () => { setView("home"); setMiniGameInvite(null); setMiniGameInviteFrom(null); }, showNotification })
      ] }),
      miniGameInvite && view !== "minigame" && /* @__PURE__ */ jsx(MiniGameInviteModal, {
        invite: miniGameInvite,
        fromUser: miniGameInviteFrom,
        onAccept: async () => {
          try {
            if (miniGameInvite?.id) {
              await updateDoc(doc(db, "artifacts", appId, "public", "data", "minigame_invites", miniGameInvite.id), { status: "accepted", acceptedAt: serverTimestamp() });
            }
          } catch (e) {
            console.error(e);
          }
          setView("minigame");
        },
        onDecline: async () => {
          try {
            if (miniGameInvite?.id) {
              await updateDoc(doc(db, "artifacts", appId, "public", "data", "minigame_invites", miniGameInvite.id), { status: "dismissed", dismissedAt: serverTimestamp() });
            }
          } catch (e) {
            console.error(e);
          }
          setMiniGameInvite(null);
          setMiniGameInviteFrom(null);
        }
      }),

      searchModalOpen && /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-[400] flex items-center justify-center p-6 bg-black/60", children: /* @__PURE__ */ jsxs("div", { className: "bg-white w-full max-w-sm rounded-[32px] p-8", children: [
        /* @__PURE__ */ jsx("h2", { className: "text-xl font-bold mb-6", children: "\u691C\u7D22" }),
        /* @__PURE__ */ jsx("input", { className: "w-full bg-gray-50 rounded-2xl py-4 px-6 mb-6 outline-none", placeholder: "ID\u3092\u5165\u529B", value: searchQuery, onChange: (e) => setSearchQuery(e.target.value) }),
        /* @__PURE__ */ jsxs("div", { className: "flex gap-4", children: [
          /* @__PURE__ */ jsx("button", { className: "flex-1 py-4 text-gray-600 font-bold", onClick: () => setSearchModalOpen(false), children: "\u9589\u3058\u308B" }),
          /* @__PURE__ */ jsx("button", { className: "flex-1 py-4 bg-green-500 text-white rounded-2xl font-bold", onClick: () => addFriendById(searchQuery), children: "\u8FFD\u52A0" })
        ] })
      ] }) }),
      /* @__PURE__ */ jsx(AlarmWatcher, {}),
      user && jsx(Mascot, { user, db, appId, view, chatId: view === "chatroom" && !activeCall ? activeChatId : null, inCall: !!activeCall && effectiveCallPhase === "inCall", blocked: profile?.blockedUsers }),
      user && /* @__PURE__ */ jsx(RingSync, { db, appId, uid: user.uid }),
      user && /* @__PURE__ */ jsx(LaunchNotifier, { user, profile, chats, mutedChats, hiddenChats: profile?.hiddenChats, setView, setActiveChatId, allUsers, db, appId, showNotification }),
      user && /* @__PURE__ */ jsx(PaymentWatcher, { user, db, appId, setView, showNotification }),
      user && !activeCall && NAV_VIEWS.includes(view) && /* @__PURE__ */ jsx(BottomNav, {
        view,
        setView,
        unreadTotal: countUnread(user, chats, mutedChats, profile?.hiddenChats || [])
      })
    ] }),
    /* @__PURE__ */ jsx("style", { children: `.scrollbar-hide::-webkit-scrollbar { display: none; } .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }` })
  ] }) });
}
var App_13_default = App;
export {
  App_13_default as default
};
