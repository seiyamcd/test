import { Hono } from "hono";
import pool from "../db/index.js";
import type { RowDataPacket } from "mysql2";

const conversations = new Hono();

// GET /api/v1/conversations - Get conversation list
conversations.get("/", async (c) => {
  try {
    const [rows] = await pool.execute<RowDataPacket[]>(
      "SELECT id, title, created_at as createdAt FROM conversations ORDER BY created_at DESC"
    );
    return c.json({ conversations: rows });
  } catch (error) {
    console.error("Failed to get conversations:", error);
    return c.json({ error: "Failed to get conversations" }, 500);
  }
});

// GET /api/v1/conversations/:id - Get conversation details
conversations.get("/:id", async (c) => {
  const id = c.req.param("id");

  try {
    // Get conversation
    const [convRows] = await pool.execute<RowDataPacket[]>(
      "SELECT id, title, created_at as createdAt FROM conversations WHERE id = ?",
      [id]
    );

    if (convRows.length === 0) {
      return c.json({ error: "Conversation not found" }, 404);
    }

    // Get messages
    const [msgRows] = await pool.execute<RowDataPacket[]>(
      "SELECT id, role, content, created_at as createdAt FROM messages WHERE conversation_id = ? ORDER BY created_at ASC",
      [id]
    );

    return c.json({
      conversation: convRows[0],
      messages: msgRows,
    });
  } catch (error) {
    console.error("Failed to get conversation:", error);
    return c.json({ error: "Failed to get conversation" }, 500);
  }
});

export default conversations;
