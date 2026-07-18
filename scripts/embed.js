// scripts/embed.js
// Chunks scraped pages and builds embeddings LOCALLY (free, no API).
// Uses Xenova/transformers.js with all-MiniLM-L6-v2.
// Output: data/vectors.json  ->  [{ id, url, title, text, embedding:[...] }]
//
// Run: node scripts/embed.js   (first run downloads ~90MB model, one time)

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pipeline } from "@xenova/transformers";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const IN = path.join(__dirname, "..", "data", "pages.json");
const OUT = path.join(__dirname, "..", "data", "vectors.json");

const CHUNK_CHARS = 900;   // ~200-250 tokens per chunk
const CHUNK_OVERLAP = 150; // keep context across chunk boundaries

function chunk(text) {
  const clean = text.replace(/\n{2,}/g, "\n").trim();
  const out = [];
  let i = 0;
  while (i < clean.length) {
    out.push(clean.slice(i, i + CHUNK_CHARS));
    i += CHUNK_CHARS - CHUNK_OVERLAP;
  }
  return out;
}

async function main() {
  if (!fs.existsSync(IN)) {
    console.error("Run scripts/scrape.js first.");
    process.exit(1);
  }
  const pages = JSON.parse(fs.readFileSync(IN, "utf8"));

  console.log("Loading embedding model (first run downloads it)...");
  const embed = await pipeline("feature-extraction", "Xenova/all-MiniLM-L6-v2");

  const records = [];
  let id = 0;
  for (const page of pages) {
    const chunks = chunk(page.text);
    for (const c of chunks) {
      // prepend title so each chunk carries page context
      const input = `${page.title}\n${c}`;
      const output = await embed(input, { pooling: "mean", normalize: true });
      records.push({
        id: id++,
        url: page.url,
        title: page.title,
        text: c,
        embedding: Array.from(output.data),
      });
    }
    console.log(`embedded ${chunks.length} chunks from ${page.url}`);
  }

  fs.writeFileSync(OUT, JSON.stringify(records));
  console.log(`\nSaved ${records.length} vectors → ${OUT}`);
}

main();
