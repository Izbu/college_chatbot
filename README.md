# Sahrdaya Assistant — Free RAG Chatbot

A floating AI chatbot for **sahrdaya.ac.in** that answers *everything* on the site, built to run at **$0** on free tiers.

## Architecture (all free)

```
┌─────────────┐   1. one-time / occasional
│  scrape.js  │  ── crawl sitemap, extract page text ──►  data/pages.json
└─────────────┘
┌─────────────┐   2. one-time / after re-scrape
│  embed.js   │  ── local embeddings (transformers.js) ──►  data/vectors.json
└─────────────┘
┌─────────────────────────────────────────────────────────┐
│  RUNTIME (per user message)                             │
│  user question                                          │
│    → embed question (local, free)                       │
│    → cosine-similarity search over vectors.json (free)  │
│    → top-k chunks injected into prompt                   │
│    → Gemini Flash free tier generates answer            │
└─────────────────────────────────────────────────────────┘
```

**Why this is free:**
- **Embeddings**: `Xenova/all-MiniLM-L6-v2` runs locally in Node — no API, no cost, ever.
- **Vector store**: a plain `vectors.json` file + in-memory cosine similarity. No DB needed at this scale (a whole college site = a few thousand chunks). Swap for Supabase pgvector later if it grows.
- **LLM**: Google **Gemini Flash** free tier (generous daily limits).
- **Hosting**: Vercel / Netlify free tier.

## Setup

```bash
npm install
# 1. Scrape the site
node scripts/scrape.js
# 2. Build embeddings (first run downloads the model ~90MB, one time)
node scripts/embed.js
# 3. Add your free Gemini key to .env
echo "GEMINI_API_KEY=your_key_here" > .env
# 4. Run
npm run dev
```

Get a free Gemini key at https://aistudio.google.com/apikey

## Refreshing content

Re-run `scrape.js` then `embed.js` whenever the site changes (e.g. new admission dates, news). Automate with a weekly GitHub Action if you like.

## Free-tier limits to know

- Gemini free tier is rate-limited (requests/min + /day). Fine for normal traffic; may throttle during peak admission season.
- Terms can change — check current limits at ai.google.dev.
- Opt out of data-use-for-training in your Google AI Studio settings if student queries are involved.

## Migrating to full RAG later

`vectors.json` → Supabase `pgvector`; the retrieval function in `api/chat.js` is the only thing that changes. Everything else stays.
