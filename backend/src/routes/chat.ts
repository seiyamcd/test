import { Hono } from "hono";
import { streamSSE } from "hono/streaming";
import OpenAI from "openai";
import pool from "../db/index.js";
import type { RowDataPacket, ResultSetHeader } from "mysql2";

const chat = new Hono();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

interface Message {
  role: "user" | "assistant";
  content: string;
}

// POST /api/v1/chat - Send message and get streaming response
chat.post("/", async (c) => {
  const { conversationId, message } = await c.req.json<{
    conversationId: string | null;
    message: string;
  }>();

  let convId = conversationId;

  try {
    // Get existing messages if conversationId exists
    let messages: Message[] = [];

    if (convId) {
      const [rows] = await pool.execute<RowDataPacket[]>(
        "SELECT role, content FROM messages WHERE conversation_id = ? ORDER BY created_at ASC",
        [convId]
      );
      messages = rows.map((row) => ({
        role: row.role as "user" | "assistant",
        content: row.content,
      }));
    } else {
      // Create new conversation
      convId = crypto.randomUUID();
      const title = message.slice(0, 50) + (message.length > 50 ? "..." : "");
      await pool.execute<ResultSetHeader>(
        "INSERT INTO conversations (id, title) VALUES (?, ?)",
        [convId, title]
      );
    }

    // Add user message to DB
    const userMsgId = crypto.randomUUID();
    await pool.execute<ResultSetHeader>(
      "INSERT INTO messages (id, conversation_id, role, content) VALUES (?, ?, ?, ?)",
      [userMsgId, convId, "user", message]
    );

    // Add user message to context
    messages.push({ role: "user", content: message });

    // Stream response
    return streamSSE(c, async (stream) => {
      // Send conversation ID first
      await stream.writeSSE({
        data: JSON.stringify({ type: "conversationId", conversationId: convId }),
      });

      const completion = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: messages.map((m) => ({ role: m.role, content: m.content })),
        stream: true,
      });

      let assistantContent = "";

      for await (const chunk of completion) {
        const content = chunk.choices[0]?.delta?.content || "";
        if (content) {
          assistantContent += content;
          await stream.writeSSE({
            data: JSON.stringify({ type: "content", content }),
          });
        }
      }

      // Save assistant message to DB
      const assistantMsgId = crypto.randomUUID();
      await pool.execute<ResultSetHeader>(
        "INSERT INTO messages (id, conversation_id, role, content) VALUES (?, ?, ?, ?)",
        [assistantMsgId, convId, "assistant", assistantContent]
      );

      await stream.writeSSE({
        data: JSON.stringify({ type: "done" }),
      });
    });
  } catch (error) {
    console.error("Chat error:", error);
    return c.json({ error: "Failed to process chat" }, 500);
  }
});

export default chat;
