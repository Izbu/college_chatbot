// src/lib/retrieve.js
// Loads vectors.json once, embeds the user query locally, returns top-k chunks.
// In-memory cosine similarity is plenty fast for a few thousand chunks.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pipeline } from "@xenova/transformers";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const VECTORS_PATH = path.join(__dirname, "..", "..", "data", "vectors.json");

let vectors = null;
let embedder = null;

async function init() {
  if (!vectors) vectors = JSON.parse(fs.readFileSync(VECTORS_PATH, "utf8"));
  if (!embedder) embedder = await pipeline("feature-extraction", "Xenova/all-MiniLM-L6-v2");
}

function cosine(a, b) {
  let dot = 0;
  for (let i = 0; i < a.length; i++) dot += a[i] * b[i];
  return dot; // vectors are already normalized, so dot product = cosine similarity
}

export async function retrieve(query, k = 5) {
  await init();
  const out = await embedder(query, { pooling: "mean", normalize: true });
  const q = Array.from(out.data);

  const scored = vectors.map((v) => ({ ...v, score: cosine(q, v.embedding) }));
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, k).map(({ url, title, text, score }) => ({ url, title, text, score }));
}
