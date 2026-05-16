const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const Groq = require("groq-sdk");

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

/* ---------------- ENV CHECK ---------------- */
if (!process.env.GROQ_API_KEY) {
  console.error("❌ GROQ_API_KEY missing in .env");
  process.exit(1);
}

/* ---------------- INIT GROQ ---------------- */
const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

/* ---------------- HEALTH CHECK ---------------- */
app.get("/api/test", (req, res) => {
  res.json({
    status: "Server running 🚀",
    ai: "Groq connected ⚡",
  });
});

/* ---------------- CHAT API ---------------- */
app.post("/api/chat", async (req, res) => {
  try {
    const { message } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({ error: "Message is required" });
    }

    // console.log("📩 User:", message);

    const response = await groq.chat.completions.create({
      model: "llama-3.1-8b-instant", // ✅ FIXED MODEL
      messages: [
        {
          role: "system",
          content:
            "You are a helpful, friendly AI assistant. Keep responses short, simple, and clear.",
        },
        {
          role: "user",
          content: message,
        },
      ],
      temperature: 0.7,
    });

    const reply = response.choices[0].message.content;

    // console.log("🤖 Bot:", reply.slice(0, 60));

    res.json({
      reply,
    });
  } catch (error) {
    console.error("❌ Groq Error:", error.message);

    res.status(500).json({
      error: "Failed to get response from Groq",
      details: error.message,
    });
  }
});

/* ---------------- STREAMING CHAT ---------------- */
app.post("/api/chat/stream", async (req, res) => {
  try {
    const { message } = req.body;

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    const stream = await groq.chat.completions.create({
      model: "llama-3.1-8b-instant",
      messages: [
        {
          role: "user",
          content: message,
        },
      ],
      stream: true,
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content || "";

      if (content) {
        res.write(`data: ${JSON.stringify({ content })}\n\n`);
      }
    }

    res.write("data: [DONE]\n\n");
    res.end();
  } catch (error) {
    console.error("❌ Stream Error:", error.message);

    res.status(500).json({
      error: "Streaming failed",
    });
  }
});

/* ---------------- START SERVER ---------------- */
app.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
  console.log(`⚡ Groq AI ready with llama-3.1 models`);
});
