// GET /api/push/key — ブラウザが購読に使う VAPID 公開鍵（公開してよい値）
import { json } from "../../_lib/util.js";

import { vapidKeys } from "../../_lib/webpush.js";
import { pushConfigured } from "../../_lib/push.js";

export const onRequestGet = ({ env }) => {
  const enabled = pushConfigured(env);
  return json({ publicKey: enabled ? vapidKeys(env).publicKey : null, enabled });
};
