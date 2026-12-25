const express = require("express");
const mongoose = require("mongoose");
const { protect } = require("../middleware/authmiddleware");

const Subscription = mongoose.model("PushSubscription", new mongoose.Schema({
  endpoint: { type: String, required: true, unique: true },
  keys: { p256dh: String, auth: String },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
}));
let webpush = null;
if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
  webpush = require("web-push");
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:admin@example.com", process.env.VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY);
}
// The server posts to this URL, so accept only real push services (no SSRF).
const PUSH_HOSTS = /(^|\.)(fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com|push\.apple\.com)$/;
const isPushUrl = (value) => {
  try { const u = new URL(value); return u.protocol === "https:" && PUSH_HOSTS.test(u.hostname); }
  catch { return false; }
};

const router = express.Router();
router.get("/key", (req, res) => webpush
  ? res.json({ key: process.env.VAPID_PUBLIC_KEY })
  : res.status(503).json({ message: "Wicket alerts are not set up on this server." }));
router.post("/subscribe", protect, async (req, res) => {
  const { endpoint, keys } = req.body || {};
  if (!isPushUrl(endpoint) || typeof keys?.p256dh !== "string" || typeof keys?.auth !== "string") {
    return res.status(400).json({ message: "Invalid subscription" });
  }
  await Subscription.updateOne({ endpoint }, { keys, userId: req.user.id }, { upsert: true });
  res.status(201).json({ success: true });
});

const notifyWicket = async (ball, score) => {
  if (!webpush) return;
  const payload = JSON.stringify({ title: `Wicket! ${ball.dismissedPlayer}`, body: `${score.battingTeam} ${score.runs}/${score.wickets}, bowled by ${ball.bowler}` });
  const subs = await Subscription.find().lean();
  await Promise.allSettled(subs.map((s) =>
    webpush.sendNotification({ endpoint: s.endpoint, keys: s.keys }, payload, { TTL: 60 }).catch((e) => {
      if (e.statusCode === 404 || e.statusCode === 410) return Subscription.deleteOne({ _id: s._id });
      console.error("Push failed:", e.statusCode || e.message);
    })
  ));
};
module.exports = { router, notifyWicket, isPushUrl };
