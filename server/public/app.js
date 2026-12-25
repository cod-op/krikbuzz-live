const $ = (id) => document.getElementById(id);
const store = (k, v) => v === undefined ? JSON.parse(localStorage.getItem(k) || "null") : localStorage.setItem(k, JSON.stringify(v));
let token = store("token"), lastSeq = 0, win = null, match = null, delay = 1000;
let balls = store("balls") || [];

const say = (text) => { $("msg").textContent = text; };
async function api(path, body) {
  const res = await fetch("/api" + path, {
    method: body ? "POST" : "GET",
    headers: { "Content-Type": "application/json", ...(token && { Authorization: "Bearer " + token }) },
    body: body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && token) { setToken(null); }
  if (!res.ok) throw new Error(data.message || "Request failed. Try again.");
  return data;
}
function setToken(value) {
  token = value; store("token", value);
  $("auth").hidden = !!value; $("user").hidden = !value;
}
function item(list, text, cls, top) {
  const el = $(list);
  if (!el.dataset.filled) { el.textContent = ""; el.dataset.filled = 1; }
  const li = document.createElement("li");
  li.textContent = text; li.className = cls || "";
  el[top ? "prepend" : "append"](li);
  while (el.children.length > 60) el[top ? "lastChild" : "firstChild"].remove();
  return li;
}
function showScore(board) {
  const i = board.innings.find((x) => x.inningsNumber === board.currentInnings);
  if (!i) return;
  win = board.predictionWindow;
  $("teams").textContent = `${i.battingTeam} v ${i.bowlingTeam}, innings ${i.inningsNumber}`;
  $("score").textContent = `${i.runs}/${i.wickets}`;
  $("meta").textContent = `Score ${i.runs} for ${i.wickets}. Overs ${i.overs}, run rate ${i.runRate}. ${i.striker} on strike.`;
  if (win) $("pt").textContent = `Predict runs in over ${win.over + 1}${win.innings === i.inningsNumber ? "" : " of the next innings"}`;
}
const rows = new Map();
function showBall(b) {
  const what = b.isWicket ? "Wicket" : b.extraType !== "none" ? `${b.runs} ${b.extraType}` : `${b.runs} run${b.runs === 1 ? "" : "s"}`;
  const label = `${b.over}.${b.ballInOver} ${what}. ${b.commentary || `${b.bowler} to ${b.batsman}`}`;
  rows.set(b.seq, item("balls", label, b.isWicket ? "w" : "", true));
}
const leaderboard = () => api("/matches/demo/leaderboard").then(({ leaderboard: l }) => {
  if (!l.length) return;
  $("leaders").textContent = "";
  l.slice(0, 10).forEach((u) => item("leaders", `${u.rank}. ${u.name}: ${u.points} points`));
}).catch(() => {});

function connect() {
  const ws = new WebSocket(`${location.origin.replace(/^http/, "ws")}/ws?matchId=demo&since=${lastSeq}`);
  ws.onopen = () => { delay = 1000; $("net").textContent = "Live"; };
  ws.onclose = () => {
    $("net").textContent = "Offline. Showing the last saved score, reconnecting…";
    setTimeout(connect, delay); delay = Math.min(delay * 2, 15000);
  };
  ws.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (m.type === "ball" && m.seq > lastSeq) {
      lastSeq = m.seq; showBall(m.ball);
      balls = [...balls.slice(-29), m.ball]; store("balls", balls);
      if (m.scoreboard) { showScore(m.scoreboard); store("board", m.scoreboard); }
    } else if (m.type === "commentary") {
      const li = rows.get(m.seq);
      if (li) li.textContent = li.textContent.split(". ")[0] + ". " + m.commentary;
    } else if (m.type === "chat") item("chats", `${m.chat.user.name}: ${m.chat.text}`);
    else if (m.type === "overCompleted") leaderboard();
    else if (m.type === "inningsSummary") item("balls", `Innings ${m.innings}: ${m.text} ${m.highlights.join(" ")}`, "", true);
  };
}

async function start() {
  setToken(token);
  balls.forEach(showBall);
  if (store("board")) showScore(store("board"));
  try {
    match = (await api("/matches")).matches.find((m) => m.id === "demo");
    showScore(match);
    const saved = balls.at(-1)?.seq || 0;
    // Resume from the saved ball; after a long absence load only the last 30.
    lastSeq = match.lastBallSeq - saved <= 30 && saved <= match.lastBallSeq ? saved : Math.max(0, match.lastBallSeq - 30);
    const { messages } = await api("/matches/demo/chat");
    messages.forEach((c) => item("chats", `${c.user.name}: ${c.text}`));
  } catch (e) {
    lastSeq = balls.at(-1)?.seq || 0;
    say("Could not reach the server. Saved scores are shown.");
  }
  leaderboard(); connect();
}

const submit = (id, fn) => $(id).addEventListener("submit", async (e) => {
  e.preventDefault(); say("");
  try { await fn(e.target, e.submitter); } catch (err) { say(err.message); }
});
submit("auth", async (form, button) => {
  const data = Object.fromEntries(new FormData(form));
  setToken((await api("/auth/" + (button?.value || "login"), data)).token);
  form.reset();
});
submit("chat", async (form) => { await api("/matches/demo/chat", { text: form.text.value }); form.reset(); });
const ask = async (speak) => {
  $("answer").textContent = "Checking the match data…";
  try {
    const { answer } = await api("/matches/demo/ask", { question: $("ask").q.value });
    $("answer").textContent = answer;
    if (speak && window.speechSynthesis) speechSynthesis.speak(new SpeechSynthesisUtterance(answer));
  } catch (e) { $("answer").textContent = e.message; }
};
submit("ask", () => ask(false));

// Voice "Ask the match" (hidden where the browser has no speech recognition).
const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
$("mic").hidden = !Speech;
$("mic").onclick = () => {
  const rec = new Speech();
  rec.lang = "en-IN";
  rec.onresult = (e) => { $("ask").q.value = e.results[0][0].transcript; ask(true); };
  rec.onerror = () => say("Could not hear you. Allow the microphone or type your question.");
  rec.onend = () => { $("mic").textContent = "Speak"; };
  $("mic").textContent = "Listening…";
  rec.start();
};

$("buckets").onclick = async (e) => {
  if (e.target.tagName !== "BUTTON") return;
  if (!token) return say("Log in to predict.");
  try {
    await api("/matches/demo/predictions", { ...win, bucket: e.target.textContent });
    say(`Prediction saved: ${e.target.textContent} in over ${win.over + 1}.`);
  } catch (err) { say(err.message); }
};
$("logout").onclick = () => setToken(null);

$("push").onclick = async () => {
  try {
    if (!("PushManager" in window)) throw new Error("This browser has no push support. On iPhone, add the app to the Home Screen first.");
    const { key } = await api("/push/key");
    if ((await Notification.requestPermission()) !== "granted") throw new Error("Allow notifications in browser settings.");
    const reg = await navigator.serviceWorker.ready;
    const bytes = Uint8Array.from(atob(key.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
    const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes });
    await api("/push/subscribe", sub.toJSON());
    say("Wicket alerts are on.");
  } catch (err) { say(err.message); }
};

if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js");
start();
