const express = require("express");
const router = express.Router();

const {
  askMatch,
} = require("../controllers/ask.controller");

// Ask questions about match data
router.post("/:id/ask", askMatch);

module.exports = router;