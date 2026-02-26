"use client";

import { useEffect, useRef } from "react";
import Markdown from "react-markdown";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
}

interface ChatAreaProps {
  messages: Message[];
  isStreaming: boolean;
}

export default function ChatArea({ messages, isStreaming }: ChatAreaProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  if (messages.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-semibold text-emerald-900 mb-2">
            Mini ChatGPT
          </h1>
          <p className="text-emerald-500 text-sm">
            How can I help you today?
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-3xl mx-auto px-4 py-6">
        {messages.map((msg) => (
          <div key={msg.id} className="mb-6">
            <div className="flex gap-3">
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-medium shrink-0 ${
                  msg.role === "user"
                    ? "bg-emerald-600 text-white"
                    : "bg-emerald-800 text-white"
                }`}
              >
                {msg.role === "user" ? "Y" : "AI"}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-gray-500 mb-1">
                  {msg.role === "user" ? "You" : "Assistant"}
                </p>
                <div className="text-sm text-gray-800 break-words leading-relaxed">
                  {msg.role === "assistant" ? (
                    <div className="prose prose-sm prose-emerald max-w-none">
                      <Markdown>{msg.content}</Markdown>
                      {isStreaming && msg.id === "streaming" && (
                        <span className="inline-block w-1.5 h-4 bg-gray-500 animate-pulse ml-0.5 align-middle" />
                      )}
                    </div>
                  ) : (
                    <span className="whitespace-pre-wrap">{msg.content}</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
