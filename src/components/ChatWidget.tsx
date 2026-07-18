// src/components/ChatWidget.tsx
// Floating chatbot widget matched to the sahrdaya.ac.in theme (navy #182668 + gold accent).
import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useChat } from "../hooks/useChat";

const NAVY = "#182668";
const GOLD = "#C9A227";

const QUICK = ["Admissions 2026", "Departments", "Placements", "Contact"];

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const { messages, loading, send, reset } = useChat();
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  const submit = (text: string) => {
    send(text);
    setInput("");
  };

  return (
    <div className="fixed bottom-5 right-5 z-[9999] font-sans">
      {/* Panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            className="mb-3 flex h-[560px] w-[380px] max-w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-black/5"
          >
            {/* Header */}
            <div
              className="flex items-center justify-between px-4 py-3 text-white"
              style={{ background: `linear-gradient(135deg, ${NAVY} 0%, #0f1a4a 100%)` }}
            >
              <div className="flex items-center gap-2.5">
                <div
                  className="grid h-9 w-9 place-items-center rounded-full text-sm font-bold"
                  style={{ background: GOLD, color: NAVY }}
                >
                  S
                </div>
                <div className="leading-tight">
                  <div className="text-sm font-semibold tracking-wide">Sahrdaya Assistant</div>
                  <div className="text-[11px] text-white/70">Ask me anything about the college</div>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={reset}
                  title="Clear chat"
                  className="rounded-md px-2 py-1 text-xs text-white/80 hover:bg-white/10"
                >
                  Clear
                </button>
                <button
                  onClick={() => setOpen(false)}
                  title="Close"
                  className="rounded-md px-2 py-1 text-lg leading-none text-white/80 hover:bg-white/10"
                >
                  ×
                </button>
              </div>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto bg-[#F5F6FA] px-3.5 py-4">
              {messages.map((m, i) => (
                <div key={i} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
                  <div
                    className={
                      m.role === "user"
                        ? "max-w-[80%] rounded-2xl rounded-br-sm px-3.5 py-2 text-sm text-white"
                        : "max-w-[85%] rounded-2xl rounded-bl-sm bg-white px-3.5 py-2 text-sm text-gray-800 shadow-sm ring-1 ring-black/5"
                    }
                    style={m.role === "user" ? { background: NAVY } : undefined}
                  >
                    <p className="whitespace-pre-wrap leading-relaxed">{m.content}</p>
                    {m.sources && m.sources.length > 0 && (
                      <div className="mt-2 border-t border-gray-100 pt-2">
                        <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-gray-400">
                          Sources
                        </div>
                        <div className="flex flex-col gap-0.5">
                          {m.sources.map((s, j) => (
                            <a
                              key={j}
                              href={s.url}
                              target="_blank"
                              rel="noreferrer"
                              className="truncate text-[11px] hover:underline"
                              style={{ color: NAVY }}
                            >
                              → {s.title}
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex justify-start">
                  <div className="flex gap-1 rounded-2xl bg-white px-3.5 py-3 shadow-sm ring-1 ring-black/5">
                    {[0, 1, 2].map((d) => (
                      <motion.span
                        key={d}
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ background: NAVY }}
                        animate={{ opacity: [0.3, 1, 0.3] }}
                        transition={{ duration: 1, repeat: Infinity, delay: d * 0.2 }}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Quick replies (only before first user message) */}
            {messages.length === 1 && (
              <div className="flex flex-wrap gap-1.5 bg-[#F5F6FA] px-3.5 pb-2">
                {QUICK.map((q) => (
                  <button
                    key={q}
                    onClick={() => submit(q)}
                    className="rounded-full border bg-white px-3 py-1 text-xs font-medium transition hover:bg-gray-50"
                    style={{ color: NAVY, borderColor: `${NAVY}33` }}
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}

            {/* Input */}
            <div className="flex items-center gap-2 border-t border-gray-100 bg-white px-3 py-2.5">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && submit(input)}
                placeholder="Type your question..."
                className="flex-1 rounded-full bg-gray-100 px-4 py-2 text-sm outline-none focus:ring-2"
                style={{ ["--tw-ring-color" as any]: NAVY }}
              />
              <button
                onClick={() => submit(input)}
                disabled={loading || !input.trim()}
                className="grid h-9 w-9 place-items-center rounded-full text-white transition disabled:opacity-40"
                style={{ background: NAVY }}
                aria-label="Send"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Launcher */}
      <motion.button
        onClick={() => setOpen((o) => !o)}
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.94 }}
        className="ml-auto grid h-14 w-14 place-items-center rounded-full text-white shadow-xl"
        style={{ background: NAVY }}
        aria-label="Open chat"
      >
        <AnimatePresence mode="wait" initial={false}>
          {open ? (
            <motion.span key="x" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} className="text-2xl">
              ×
            </motion.span>
          ) : (
            <motion.svg key="chat" initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0, opacity: 0 }} width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path d="M21 11.5a8.38 8.38 0 0 1-8.9 8.4 8.5 8.5 0 0 1-3.8-.9L3 21l1.9-5.3A8.38 8.38 0 0 1 4 11.5 8.5 8.5 0 0 1 12.5 3 8.38 8.38 0 0 1 21 11.5Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </motion.svg>
          )}
        </AnimatePresence>
      </motion.button>
    </div>
  );
}
