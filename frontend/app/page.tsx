"use client";

import { useState, useEffect, useCallback } from "react";
import Sidebar from "./components/Sidebar";
import ChatArea from "./components/ChatArea";
import MessageInput from "./components/MessageInput";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

interface Conversation {
  id: string;
  title: string;
  createdAt: string;
}

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
}

export default function Home() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [currentConvId, setCurrentConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);

  // Fetch conversation list
  const fetchConversations = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/v1/conversations`);
      const data = await res.json();
      setConversations(data.conversations ?? []);
    } catch (err) {
      console.error("Failed to fetch conversations:", err);
    }
  }, []);

  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  // Select a conversation
  const selectConversation = async (id: string) => {
    try {
      const res = await fetch(`${API_BASE}/api/v1/conversations/${id}`);
      const data = await res.json();
      setCurrentConvId(id);
      setMessages(
        data.messages.map((m: { id: string; role: string; content: string }) => ({
          id: m.id,
          role: m.role as "user" | "assistant",
          content: m.content,
        }))
      );
    } catch (err) {
      console.error("Failed to fetch conversation:", err);
    }
  };

  // Start new chat
  const startNewChat = () => {
    setCurrentConvId(null);
    setMessages([]);
  };

  // Send message
  const sendMessage = async (content: string) => {
    // Add user message to UI
    const userMsg: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content,
    };
    setMessages((prev) => [...prev, userMsg]);
    setIsStreaming(true);

    // Add placeholder for assistant response
    setMessages((prev) => [
      ...prev,
      { id: "streaming", role: "assistant", content: "" },
    ]);

    try {
      const res = await fetch(`${API_BASE}/api/v1/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: currentConvId,
          message: content,
        }),
      });

      if (!res.ok || !res.body) {
        throw new Error("Failed to send message");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let assistantContent = "";
      let newConvId = currentConvId;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.startsWith("data:")) continue;
          const jsonStr = line.slice(5).trim();
          if (!jsonStr) continue;

          try {
            const event = JSON.parse(jsonStr);

            if (event.type === "conversationId") {
              newConvId = event.conversationId;
              setCurrentConvId(newConvId);
            } else if (event.type === "content") {
              assistantContent += event.content;
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === "streaming"
                    ? { ...m, content: assistantContent }
                    : m
                )
              );
            } else if (event.type === "done") {
              // Replace streaming placeholder with final message
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === "streaming"
                    ? { ...m, id: crypto.randomUUID() }
                    : m
                )
              );
            }
          } catch {
            // Skip malformed JSON
          }
        }
      }

      // Refresh conversation list
      fetchConversations();
    } catch (err) {
      console.error("Streaming error:", err);
      setMessages((prev) => prev.filter((m) => m.id !== "streaming"));
    } finally {
      setIsStreaming(false);
    }
  };

  return (
    <div className="flex h-screen">
      <Sidebar
        conversations={conversations}
        currentId={currentConvId}
        onSelect={selectConversation}
        onNew={startNewChat}
      />

      <div className="flex-1 flex flex-col">
        <ChatArea messages={messages} isStreaming={isStreaming} />
        <MessageInput onSend={sendMessage} disabled={isStreaming} />
      </div>
    </div>
  );
}
