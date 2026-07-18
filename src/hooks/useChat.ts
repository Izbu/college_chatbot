// src/hooks/useChat.ts
import { useState, useCallback } from "react";

export type Source = { title: string; url: string };
export type Message = {
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
};

const WELCOME: Message = {
  role: "assistant",
  content:
    "Hi! I'm the Sahrdaya Assistant. Ask me about admissions, departments, placements, results, hostels — anything about the college.",
};

export function useChat() {
  const [messages, setMessages] = useState<Message[]>([WELCOME]);
  const [loading, setLoading] = useState(false);

  const send = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || loading) return;

      const next: Message[] = [...messages, { role: "user", content: trimmed }];
      setMessages(next);
      setLoading(true);

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: next }),
        });
        const data = await res.json();
        setMessages((m) => [
          ...m,
          {
            role: "assistant",
            content: data.reply || "Sorry, something went wrong. Please try again.",
            sources: data.sources || [],
          },
        ]);
      } catch {
        setMessages((m) => [
          ...m,
          {
            role: "assistant",
            content:
              "I couldn't reach the server. Please try again, or contact the college at +91-480-2720500.",
          },
        ]);
      } finally {
        setLoading(false);
      }
    },
    [messages, loading]
  );

  const reset = useCallback(() => setMessages([WELCOME]), []);

  return { messages, loading, send, reset };
}
