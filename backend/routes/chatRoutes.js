const express = require("express");
const router = express.Router();
const { getChatResponse } = require("../services/aiChatService");
const Conversation = require("../models/Conversation");

router.post("/", async (req, res) => {
  try {
    const { message, sessionId } = req.body;

    if (!message || typeof message !== "string" || !message.trim()) {
      return res.status(400).json({ message: "Message is required" });
    }

    const result = await getChatResponse(message, sessionId);

    // Log the exchange so dashboard stats and conversation history reflect real usage
    Conversation.create({
      sessionId: sessionId || "anonymous",
      message,
      reply: result.reply,
      intent: result.intent,
      sentiment: result.sentiment,
    }).catch((err) => console.error("Failed to log conversation:", err.message));

    res.json(result);
  } catch (error) {
    console.error("Chat route failed:", error.message);
    res.status(500).json({ message: "Something went wrong while processing your message" });
  }
});

// GET recent conversations (for admin's Conversation History page)
router.get("/history", async (req, res) => {
  try {
    const conversations = await Conversation.find().sort({ createdAt: -1 }).limit(200);
    res.status(200).json(conversations);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch conversation history", error: error.message });
  }
});

module.exports = router;
