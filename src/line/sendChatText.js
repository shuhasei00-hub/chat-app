import { doc, increment, serverTimestamp, writeBatch } from "firebase/firestore";
import { dataCol, dataDoc } from "./common";
import { pushNotify } from "./pushClient";
import { MAX_SHARE_LENGTH } from "./shareTarget";

// Shared by the forwarding sheet and the compact in-call composer.
export async function sendChatText({ db, appId, user, chat, text }) {
  const content = text.trim();
  if (!chat?.participants?.includes(user.uid) || !content || content.length > MAX_SHARE_LENGTH) {
    throw new Error("送信先または本文を確認してください");
  }
  const message = { senderId: user.uid, content, type: "text", createdAt: serverTimestamp(), readBy: [user.uid] };
  const update = { lastMessage: message, updatedAt: serverTimestamp() };
  for (const id of chat.participants) {
    if (id !== user.uid) update[`unreadCounts.${id}`] = increment(1);
  }
  const batch = writeBatch(db);
  batch.set(doc(dataCol(db, appId, "chats", chat.id, "messages")), message);
  batch.update(dataDoc(db, appId, "chats", chat.id), update);
  await batch.commit();
  pushNotify(user, { kind: "message", chatId: chat.id });
}
