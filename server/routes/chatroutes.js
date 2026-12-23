const express = require("express");
const router = express.Router();

const {
  sendMessage,
  getMessages,
} = require("../controllers/chatcontroller");

const { protect } = require("../middleware/authmiddleware");

// Get recent chat messages
router.get("/:id/chat", getMessages);

// Send message (authenticated fans)
router.post("/:id/chat", protect, sendMessage);

module.exports = router;