import { collection, doc, getDoc, getDocs, orderBy, query } from "firebase/firestore";

// Each document holds base64 for one independently encoded file slice.
// Decode slices before joining: intermediate slices may have padding.
function decode(data) {
  if (!data || typeof data !== "string") throw new Error("Empty attachment chunk");
  const bytes = atob(data.replace(/^data:[^,]*;base64,/, ""));
  const result = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) result[i] = bytes.charCodeAt(i);
  return result;
}

export async function readMedia({ db, appId, chatId, id, chunkCount, fileSize, mimeType, type }, signal) {
  const base = collection(db, "artifacts", appId, "public", "data", "chats", chatId, "messages", id, "chunks");
  const parts = [];
  if (!chunkCount) {
    // Older messages may only have the ordered subcollection.
    const snapshot = await getDocs(query(base, orderBy("index", "asc")));
    for (const d of snapshot.docs) {
      signal.throwIfAborted();
      const { index, data } = d.data();
      if (Number(index) !== parts.length) throw new Error("Missing attachment chunk");
      parts.push(decode(data));
    }
  } else {
    if (!Number.isSafeInteger(chunkCount) || chunkCount < 1) throw new Error("Invalid chunk count");
    let next = 0;
    let failed = false;
    const read = async () => {
      while (!failed && next < chunkCount) {
        const i = next++;
        try {
          for (let attempt = 0; ; attempt++) {
            signal.throwIfAborted();
            try {
              const d = await getDoc(doc(base, String(i)));
              signal.throwIfAborted();
              if (!d.exists()) throw new Error("Missing attachment chunk");
              parts[i] = decode(d.data().data);
              break;
            } catch (e) {
              if (signal.aborted || attempt >= 4 || e.code === "permission-denied") throw e;
              await new Promise(resolve => setTimeout(resolve, 250 * 2 ** attempt));
            }
          }
        } catch (error) { failed = true; throw error; }
      }
    };
    await Promise.all(Array.from({ length: Math.min(6, chunkCount) }, read));
  }
  const mime = mimeType || ({ video: "video/mp4", image: "image/jpeg", audio: "audio/webm" })[type];
  const blob = new Blob(parts, { type: mime || "application/octet-stream" });
  if (!blob.size || (fileSize && blob.size !== Number(fileSize))) throw new Error("Incomplete attachment");
  return blob;
}
