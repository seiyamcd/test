import { Hono } from "hono";
import pool from "../db/index.js";
import type { RowDataPacket } from "mysql2";

const conversations = new Hono();

// GET /api/v1/conversations - 会話一覧を取得
conversations.get("/", async (c) => {
  try {
    const [rows] = await pool.execute<RowDataPacket[]>(
      "SELECT id, title, created_at as createdAt FROM conversations ORDER BY created_at DESC"
    );
    return c.json({ conversations: rows });
  } catch (error) {
    console.error("会話一覧の取得に失敗しました:", error);
    return c.json({ error: "会話一覧の取得に失敗しました" }, 500);
  }
});

// GET /api/v1/conversations/:id - 会話の詳細を取得
conversations.get("/:id", async (c) => {
  const id = c.req.param("id");

  try {
    // 会話を取得
    const [convRows] = await pool.execute<RowDataPacket[]>(
      "SELECT id, title, created_at as createdAt FROM conversations WHERE id = ?",
      [id]
    );

    if (convRows.length === 0) {
      return c.json({ error: "会話が見つかりませんでした" }, 404);
    }

    // メッセージを取得
    const [msgRows] = await pool.execute<RowDataPacket[]>(
      "SELECT id, role, content, created_at as createdAt FROM messages WHERE conversation_id = ? ORDER BY created_at ASC",
      [id]
    );

    return c.json({
      conversation: convRows[0],
      messages: msgRows,
    });
  } catch (error) {
    console.error("会話の取得に失敗しました:", error);
    return c.json({ error: "会話の取得に失敗しました" }, 500);
  }
});

export default conversations;
