import { useCallback, useState } from "react";
import { draftKey, readLocal, writeLocal } from "./productivity";

// ChatRoomView is keyed by uid/chatId so a draft cannot leak into another room.
export default function useChatDraft(uid, chatId) {
  const key = draftKey(uid, chatId);
  const [text, update] = useState(() => readLocal(key));
  const setText = useCallback(value => { update(value); writeLocal(key, value); }, [key]);
  return [text, setText];
}
