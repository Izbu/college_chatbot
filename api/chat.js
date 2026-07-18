// api/chat.js
// Serverless endpoint (Vercel/Netlify-style). Keeps the API key server-side.
// Flow: retrieve top-k chunks -> build grounded prompt -> Gemini Flash (free tier) -> answer.
//
// POST { messages: [{role, content}, ...] }  -> { reply, sources:[{title,url}] }

import { retrieve } from "../src/lib/retrieve.js";

const GEMINI_MODEL = "gemini-flash-latest"; // free tier
const GEMINI_URL = (key) =>
  `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${key}`;

const SYSTEM = `You are the Sahrdaya Assistant, the official virtual assistant for Sahrdaya College of Engineering & Technology (SCET), Kodakara, Thrissur, Kerala.

Rules:
- Answer ONLY using the CONTEXT provided below, which comes from the college's own website.
- Be warm, concise, and helpful.
- When relevant, point users to the specific page link from the context.
- If the answer isn't in the context, say you don't have that detail and direct them to call +91-480-2720500 or email info@sahrdaya.ac.in, or visit sahrdaya.ac.in.
- Never invent facts, fees, dates, or statistics.
- For off-topic questions, politely redirect to college-related topics.`;

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });

  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(500).json({ error: "GEMINI_API_KEY not set" });

  try {
    const { messages } = req.body;
    const lastUser = [...messages].reverse().find((m) => m.role === "user")?.content || "";

    // 1) Retrieve grounding chunks
    const chunks = await retrieve(lastUser, 6);
    const context = chunks
      .map((c, i) => `[${i + 1}] ${c.title} (${c.url})\n${c.text}`)
      .join("\n\n---\n\n");

    // 2) Build Gemini request. Prior turns give conversational memory.
    const history = messages
      .filter((m) => m.role === "user" || m.role === "assistant")
      .map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      }));

    // Inject system + context in front of the latest user turn
    const contents = [
      { role: "user", parts: [{ text: `${SYSTEM}\n\nCONTEXT:\n${context}` }] },
      { role: "model", parts: [{ text: "Understood. I'll answer using only that context." }] },
      ...history,
    ];

    const gRes = await fetch(GEMINI_URL(key), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents,
        generationConfig: { temperature: 0.3, maxOutputTokens: 800 },
      }),
    });

    if (!gRes.ok) {
      const t = await gRes.text();
      return res.status(502).json({ error: "Gemini error", detail: t });
    }

    const data = await gRes.json();
    const reply =
      data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join("") ||
      "Sorry, I couldn't generate a response. Please try again.";

    // Dedupe sources by url
    const sources = [];
    const seen = new Set();
    for (const c of chunks) {
      if (!seen.has(c.url)) { seen.add(c.url); sources.push({ title: c.title, url: c.url }); }
    }

    res.status(200).json({ reply, sources: sources.slice(0, 3) });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
}
