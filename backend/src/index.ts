import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { cors } from "hono/cors";
import "dotenv/config";

import chat from "./routes/chat.js";
import conversations from "./routes/conversations.js";

const app = new Hono();

// CORSミドルウェア
app.use(
  "/api/*",
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    allowMethods: ["GET", "POST", "OPTIONS"],
    allowHeaders: ["Content-Type"],
  })
);

// ルート
app.route("/api/v1/chat", chat);
app.route("/api/v1/conversations", conversations);

// ヘルスチェック
app.get("/health", (c) => c.json({ status: "ok" }));

const port = Number(process.env.PORT) || 8080;

console.log(`Server is running on http://localhost:${port}`);

serve({
  fetch: app.fetch,
  port,
});
