// scripts/scrape.js
// Crawls sahrdaya.ac.in with a REAL headless browser (Playwright) so it:
//   (1) executes JavaScript -> captures JS-rendered content (news, events, dept pages)
//   (2) behaves like a real browser -> gets past basic bot protection
//
// NOTE: sahrdaya.ac.in returns 403 to plain fetch/curl. Playwright is required.
// If the site uses a Cloudflare challenge that still blocks this, run this script
// from a trusted network (e.g. on-campus) or get a content export from the site's
// student developers / Firestore backend instead — you own the site.
//
// Setup:  npm i playwright && npx playwright install chromium
// Run:    node scripts/scrape.js

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = "https://sahrdaya.ac.in";
const OUT = path.join(__dirname, "..", "data", "pages.json");

const SEEDS = [
  "/", "/about/about-us", "/admission", "/career", "/traning-and-placement",
  "/examination", "/examination/results", "/iqac", "/iqac/accreditation",
  "/iqac/kirf", "/iqac/nirf", "/research", "/committees", "/clubs",
  "/autonomous", "/hostel", "/pshysical-education", "/eca", "/news",
  "/department/cse/about/overview", "/department/ece/about/overview",
  "/department/eee/about/overview", "/department/ce/about/overview",
  "/department/ash/about/overview", "/department/bte/about/overview",
  "/department/bme/about/overview",
];

const MAX_PAGES = 300;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function normalize(href) {
  if (!href) return null;
  try {
    const u = new URL(href, ROOT);
    if (u.hostname !== new URL(ROOT).hostname) return null;
    u.hash = "";
    return u.pathname + (u.search || "");
  } catch { return null; }
}

async function crawl() {
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({
    userAgent:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    viewport: { width: 1280, height: 900 },
  });
  const page = await ctx.newPage();

  const queue = [...new Set(SEEDS.map(normalize).filter(Boolean))];
  const visited = new Set();
  const pages = [];

  while (queue.length && pages.length < MAX_PAGES) {
    const p = queue.shift();
    if (visited.has(p)) continue;
    visited.add(p);

    try {
      await page.goto(ROOT + p, { waitUntil: "networkidle", timeout: 30000 });
      await sleep(800); // let late JS (news/events) settle

      const data = await page.evaluate(() => {
        document.querySelectorAll("script,style,noscript,svg,iframe,nav,footer,header").forEach((e) => e.remove());
        const title = document.title || document.querySelector("h1")?.innerText || "";
        const nodes = [...document.querySelectorAll("h1,h2,h3,h4,p,li,td,th,a,span")];
        const seen = new Set();
        const parts = [];
        for (const n of nodes) {
          const t = (n.innerText || "").replace(/\s+/g, " ").trim();
          if (t.length > 2 && !seen.has(t)) { seen.add(t); parts.push(t); }
        }
        const links = [...document.querySelectorAll("a[href]")].map((a) => a.getAttribute("href"));
        return { title, text: parts.join("\n"), links };
      });

      if (data.text.length > 80) {
        pages.push({ url: ROOT + p, title: data.title, text: data.text });
        console.log(`[${pages.length}] ${p}  (${data.text.length} chars)`);
      }
      for (const l of data.links) {
        const n = normalize(l);
        if (n && !visited.has(n) && !queue.includes(n)) queue.push(n);
      }
    } catch (e) {
      console.warn("error", p, e.message);
    }
  }

  await browser.close();
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(pages, null, 2));
  console.log(`\nSaved ${pages.length} pages -> ${OUT}`);
}

crawl();
