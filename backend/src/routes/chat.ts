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

// POST /api/v1/chat - メッセージを送信してストリーミングレスポンスを取得
chat.post("/", async (c) => {
  const { conversationId, message } = await c.req.json<{
    conversationId: string | null;
    message: string;
  }>();

  let convId = conversationId;

  try {
    // conversationIdが存在する場合は既存のメッセージを取得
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
      // 新しい会話を作成
      convId = crypto.randomUUID();
      const title = message.slice(0, 50) + (message.length > 50 ? "..." : "");
      await pool.execute<ResultSetHeader>(
        "INSERT INTO conversations (id, title) VALUES (?, ?)",
        [convId, title]
      );
    }

    // ユーザーメッセージをDBに保存
    const userMsgId = crypto.randomUUID();
    await pool.execute<ResultSetHeader>(
      "INSERT INTO messages (id, conversation_id, role, content) VALUES (?, ?, ?, ?)",
      [userMsgId, convId, "user", message]
    );

    // ユーザーメッセージをコンテキストに追加
    messages.push({ role: "user", content: message });

    // ストリーミングレスポンス
    return streamSSE(c, async (stream) => {
      // 最初にconversationIDを送信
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

      // アシスタントのメッセージをDBに保存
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
    console.error("チャットエラー:", error);
    return c.json({ error: "チャットの処理に失敗しました" }, 500);
  }
});

export default chat;
