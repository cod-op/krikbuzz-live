// Redis is optional. Without REDIS_URL everything stays inside this process.
const id = require("crypto").randomUUID();
let pub = null;

exports.init = async (onEvent) => {
  if (!process.env.REDIS_URL) return;
  const { createClient } = require("redis");
  pub = createClient({ url: process.env.REDIS_URL });
  const sub = pub.duplicate();
  for (const client of [pub, sub]) {
    client.on("error", (e) => console.error("Redis error:", e.message));
    await client.connect();
  }
  await sub.subscribe("kb:events", (raw) => onEvent(JSON.parse(raw)));
};
// Returns false when there is no Redis, so the caller delivers locally.
exports.publish = (event) => {
  if (!pub) return false;
  pub.publish("kb:events", JSON.stringify(event)).catch((e) => console.error("Publish failed:", e.message));
  return true;
};
// Only the lock holder runs the simulator.
exports.isLeader = async () => {
  if (!pub) return true;
  if (await pub.set("kb:leader", id, { NX: true, PX: 8000 })) return true;
  if ((await pub.get("kb:leader")) !== id) return false;
  await pub.pExpire("kb:leader", 8000);
  return true;
};
// Sliding-window rate limit shared by all instances. null = no Redis.
exports.allow = async (key, max, windowMs) => {
  if (!pub) return null;
  const now = Date.now(), member = `${now}-${Math.random()}`, k = `kb:rl:${key}`;
  const res = await pub.multi()
    .zRemRangeByScore(k, 0, now - windowMs)
    .zAdd(k, { score: now, value: member })
    .zCard(k)
    .pExpire(k, windowMs)
    .exec();
  if (Number(res[2]) <= max) return true;
  await pub.zRem(k, member);
  return false;
};
