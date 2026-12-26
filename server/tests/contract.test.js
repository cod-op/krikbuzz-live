// Run against a live server: BASE_URL=http://localhost:5000 npm test
const test = require("node:test");
const assert = require("node:assert");
const BASE = process.env.BASE_URL;

const api = async (path, body, token) => {
  const res = await fetch(BASE + "/api" + path, {
    method: body ? "POST" : "GET",
    headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
};
const listen = (since, count) =>
  new Promise((resolve, reject) => {
    const WebSocket = require("ws");
    const ws = new WebSocket(`${BASE.replace(/^http/, "ws")}/ws?matchId=demo&since=${since}`);
    const seqs = [];
    ws.on("error", reject);
    ws.on("message", (raw) => {
      const m = JSON.parse(raw);
      if (m.type === "ball") seqs.push(m.seq);
      if (seqs.length === count) { ws.close(); resolve(seqs); }
    });
  });
const openChatSocket = () =>
  new Promise((resolve, reject) => {
    const WebSocket = require("ws");
    const ws = new WebSocket(`${BASE.replace(/^http/, "ws")}/ws?matchId=demo`);
    ws.on("error", reject);
    ws.on("message", (raw) => {
      if (JSON.parse(raw).type === "connected") resolve(ws);
    });
  });

test("contract", { skip: !BASE, timeout: 90000 }, async (t) => {
  const user = { email: `t${Date.now()}@x.com`, password: "password123", name: "Tester" };
  let token, last;

  await t.test("health and auth", async () => {
    assert.equal((await api("/health")).body.status, "ok");
    assert.ok((await api("/auth/signup", user)).body.token);
    token = (await api("/auth/login", user)).body.token;
    assert.ok(token);
    assert.equal((await api("/matches/demo/simulate", {}, token)).status, 403);
  });
  await t.test("balls after seq", async () => {
    const { balls } = (await api("/matches/demo/balls?since=0")).body;
    last = balls.at(-1).seq;
    assert.ok(balls.every((b, i) => !i || b.seq > balls[i - 1].seq));
  });
  await t.test("50 clients replay and go live in order", async () => {
    const since = Math.max(0, last - 5);
    const all = await Promise.all(Array.from({ length: 50 }, () => listen(since, 8)));
    for (const seqs of all) assert.deepEqual(seqs, Array.from({ length: 8 }, (_, i) => since + 1 + i));
  });
  await t.test("no double prediction", async () => {
    const match = (await api("/matches")).body.matches.find((m) => m.id === "demo");
    const body = { ...match.predictionWindow, bucket: "6-10" };
    const first = await api("/matches/demo/predictions", body, token);
    const second = await api("/matches/demo/predictions", body, token);
    assert.ok([201, 400].includes(first.status));
    assert.ok([400, 409].includes(second.status));
    assert.equal((await api("/matches/demo/leaderboard")).status, 200);
  });
  await t.test("chat moderation and rate limit", async () => {
    assert.equal((await api("/matches/demo/chat", { text: "you bastard" }, token)).status, 422);
    const ws = await openChatSocket();
    try {
      const receivedChat = new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error("Timed out waiting for the chat event")), 10000);
        ws.on("message", (raw) => {
          const message = JSON.parse(raw);
          if (message.type === "chat") {
            clearTimeout(timer);
            resolve(message.chat);
          }
        });
      });
      const sent = await api("/matches/demo/chat", { text: "Realtime test" }, token);
      assert.equal(sent.status, 201);
      const event = await receivedChat;
      assert.equal(event._id, sent.body.chat._id);
      assert.equal(event.text, "Realtime test");
    } finally {
      ws.close();
    }

    const statuses = [];
    for (let i = 0; i < 4; i++) statuses.push((await api("/matches/demo/chat", { text: "Great shot" }, token)).status);
    assert.equal(statuses.at(-1), 429);
  });
  await t.test("ask", async () => {
    const res = await api("/matches/demo/ask", { question: "who is the top scorer?" }, token);
    assert.equal(typeof res.body.answer, "string");
  });
});
