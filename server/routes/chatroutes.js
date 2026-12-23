const express = require("express");
const router = express.Router();

const {
  sendMessage,
  getMessages,
} = require("../controllers/chat.controller");

const { protect } = require("../middleware/auth.middleware");

// Get recent chat messages
router.get("/:id/chat", getMessages);

// Send message (authenticated fans)
router.post("/:id/chat", protect, sendMessage);

module.exports = router;