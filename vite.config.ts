import fs from "node:fs";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

if (fs.existsSync(".env")) {
  for (const line of fs.readFileSync(".env", "utf8").split("\n")) {
    const m = line.match(/^([A-Z_]+)=(.*)$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim();
  }
}

// Dev-only: runs api/chat.js (a Vercel/Netlify-style serverless handler)
// against Vite's dev server so `npm run dev` works without deploying.
function apiChatDevMiddleware(): Plugin {
  return {
    name: "api-chat-dev-middleware",
    configureServer(server) {
      server.middlewares.use("/api/chat", async (req, res) => {
        const { default: handler } = await server.ssrLoadModule("/api/chat.js");

        const chunks: Buffer[] = [];
        for await (const chunk of req) chunks.push(chunk as Buffer);
        const raw = Buffer.concat(chunks).toString("utf8");
        (req as any).body = raw ? JSON.parse(raw) : {};

        (res as any).status = (code: number) => {
          res.statusCode = code;
          return res;
        };
        (res as any).json = (body: unknown) => {
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify(body));
        };

        await handler(req, res);
      });
    },
  };
}

export default defineConfig({ plugins: [react(), apiChatDevMiddleware()] });
