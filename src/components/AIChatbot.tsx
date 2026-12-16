"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Send, Bot, X, Loader2, Sparkles } from "lucide-react";

type Message = {
  role: "user" | "assistant";
  content: string;
  createdAt: number;
};

const SUGGESTIONS = [
  "Ringkasan data kesehatan warga",
  "Status gizi dan stunting balita",
  "Cakupan imunisasi terbaru",
  "Jadwal Posyandu mendatang",
];

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  return text
    .split(/(\*\*[^*]+\*\*|`[^`]+`)/g)
    .filter(Boolean)
    .map((part, index) => {
      const key = `${keyPrefix}-${index}`;
      if (part.startsWith("**") && part.endsWith("**")) {
        return (
          <strong key={key} className="font-semibold text-slate-900">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith("`") && part.endsWith("`")) {
        return (
          <code
            key={key}
            className="rounded bg-slate-100 px-1 py-0.5 text-[0.8em] text-slate-700">
            {part.slice(1, -1)}
          </code>
        );
      }
      return <span key={key}>{part}</span>;
    });
}

function renderMarkdown(content: string): ReactNode[] {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let listType: "ul" | "ol" | null = null;
  let listItems: string[] = [];
  let key = 0;

  const flushList = () => {
    if (!listType || listItems.length === 0) {
      listType = null;
      listItems = [];
      return;
    }
    const items = listItems.map((item, index) => (
      <li key={`li-${key}-${index}`} className="leading-relaxed">
        {renderInline(item, `li-${key}-${index}`)}
      </li>
    ));
    blocks.push(
      listType === "ul" ? (
        <ul key={`list-${key}`} className="my-1.5 list-disc space-y-1 pl-5">
          {items}
        </ul>
      ) : (
        <ol key={`list-${key}`} className="my-1.5 list-decimal space-y-1 pl-5">
          {items}
        </ol>
      ),
    );
    key += 1;
    listType = null;
    listItems = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.replace(/\s+$/, "");
    if (!line.trim()) {
      flushList();
      continue;
    }

    const heading = /^(#{1,4})\s+(.*)$/.exec(line.trim());
    if (heading) {
      flushList();
      blocks.push(
        <p key={`h-${key}`} className="mb-1 mt-2 font-semibold text-slate-900">
          {renderInline(heading[2], `h-${key}`)}
        </p>,
      );
      key += 1;
      continue;
    }

    const bullet = /^[-*•]\s+(.*)$/.exec(line.trim());
    if (bullet) {
      if (listType !== "ul") {
        flushList();
        listType = "ul";
      }
      listItems.push(bullet[1]);
      continue;
    }

    const numbered = /^\d+[.)]\s+(.*)$/.exec(line.trim());
    if (numbered) {
      if (listType !== "ol") {
        flushList();
        listType = "ol";
      }
      listItems.push(numbered[1]);
      continue;
    }

    flushList();
    blocks.push(
      <p key={`p-${key}`} className="leading-relaxed">
        {renderInline(line, `p-${key}`)}
      </p>,
    );
    key += 1;
  }

  flushList();
  return blocks;
}

export default function AIChatbot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const welcomeMessage: Message = {
    role: "assistant",
    content:
      "Halo! Saya asisten AI PosBunda Desa Pedawang. Saya bisa membantu admin melihat ringkasan data kesehatan (balita, ibu, remaja, dewasa, lansia, TK/PAUD), status gizi dan stunting, cakupan imunisasi, jadwal Posyandu, serta mencari data warga berdasarkan nama. Silakan pilih pertanyaan cepat di bawah atau ketik pertanyaan Anda.",
    createdAt: Date.now(),
  };

  useEffect(() => {
    if (messages.length === 0) {
      setMessages([welcomeMessage]);
    }
  }, []);

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || loading) return;

    const userMsg: Message = { role: "user", content: text, createdAt: Date.now() };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "Gagal merespons" }));
        throw new Error(err.error || "Gagal merespons dari server");
      }

      const data = await res.json();
      const assistantMsg: Message = {
        role: "assistant",
        content: data.reply ?? "Maaf, tidak ada respons.",
        createdAt: Date.now(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Terjadi kesalahan";
      setError(message);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: `Maaf, ${message}. Silakan coba lagi nanti.`,
          createdAt: Date.now(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void sendMessage(input);
    }
  };

  const renderMessage = (msg: Message, index: number) => {
    const isUser = msg.role === "user";
    const time = new Date(msg.createdAt).toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });

    return (
      <div
        key={`${msg.createdAt}-${index}`}
        className={`flex ${
          isUser ? "justify-end" : "justify-start"
        } animate-in fade-in slide-in-from-bottom-2 duration-300`}>
        <div
          className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
            isUser
              ? "rounded-tr-none bg-brand-500 text-white"
              : "rounded-tl-none border border-slate-200 bg-white text-slate-700"
          }`}>
          <div className="space-y-0.5">
            {isUser ? (
              <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
            ) : (
              renderMarkdown(msg.content)
            )}
          </div>
          <span
            className={`mt-1 block text-[10px] opacity-60 ${
              isUser ? "text-right" : "text-left"
            }`}>
            {time}
          </span>
        </div>
      </div>
    );
  };

  const showSuggestions = messages.length <= 1 && !loading;

  return (
    <div className="fixed bottom-6 right-6 z-50">
      {!open ? (
        <button
          onClick={() => setOpen(true)}
          aria-label="Buka asisten AI"
          className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-500 text-white shadow-lg transition-all hover:scale-105 hover:bg-brand-600 active:scale-95">
          <Bot className="h-6 w-6" />
        </button>
      ) : (
        <div className="flex h-[540px] w-[380px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
          <div className="flex items-center justify-between bg-brand-500 px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <Bot className="h-5 w-5" />
              <div>
                <h3 className="text-sm font-semibold leading-tight">Asisten AI PosBunda</h3>
                <p className="text-[10px] opacity-80">Bantuan data kesehatan & Posyandu</p>
              </div>
            </div>
            <button
              onClick={() => setOpen(false)}
              aria-label="Tutup"
              className="transition hover:text-white/80">
              <X className="h-5 w-5" />
            </button>
          </div>

          <div
            className="flex-1 space-y-3 overflow-y-auto bg-slate-50/30 p-4"
            ref={scrollRef}>
            {messages.map(renderMessage)}

            {showSuggestions && (
              <div className="flex flex-wrap gap-2 pt-1">
                {SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => void sendMessage(suggestion)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-white px-3 py-1.5 text-left text-[11px] font-medium text-brand-700 transition hover:bg-brand-50">
                    <Sparkles className="h-3 w-3 shrink-0" />
                    {suggestion}
                  </button>
                ))}
              </div>
            )}

            {loading && (
              <div className="flex items-center justify-start gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-brand-500" />
                <span className="text-xs text-slate-500">Menyusun jawaban...</span>
              </div>
            )}
            {error && (
              <div className="flex items-center justify-start gap-2 rounded bg-red-50 px-3 py-2 text-xs text-red-600">
                <span>{error}</span>
              </div>
            )}
          </div>

          <form onSubmit={handleSend} className="border-t border-slate-200 bg-white p-3">
            <div className="flex gap-2">
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={loading}
                placeholder="Tanya data kesehatan atau jadwal..."
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500 disabled:cursor-not-allowed disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Kirim pesan"
                className="flex items-center gap-1.5 rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50">
                <Send className="h-4 w-4" />
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
