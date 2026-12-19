import { useMutation } from "@tanstack/react-query";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Button } from "../../components/Button";
import { OFFLINE_MODEL_VERSION, sendChatMessage } from "./api";

type ChatMessage = { id: number; role: "user" | "assistant"; text: string; offline?: boolean };
type DockView = "closed" | "panel" | "expanded";

const GREETING: ChatMessage = {
  id: 0,
  role: "assistant",
  text: "Hi, I'm Sync Assistant. Ask me how to report debris, read air quality, or what happens to recovered material.",
};

// The panel stays under 1/3 of the screen on wide layouts; phones have no room for a side panel, so it fills the width.
const panelWidth: Record<Exclude<DockView, "closed">, string> = {
  panel: "w-full lg:w-[30vw] lg:max-w-md",
  expanded: "w-full",
};

/** A chat tab on the right edge. It opens a side panel, which can expand to fill the page. */
export function ChatDock() {
  const [view, setView] = useState<DockView>("closed");
  const [messages, setMessages] = useState<ChatMessage[]>([GREETING]);
  const [draft, setDraft] = useState("");
  const [conversationId, setConversationId] = useState<string | null>(null);
  const tabRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const send = useMutation({
    mutationFn: (message: string) => sendChatMessage({ conversationId, message, languageCode: "en-IN" }),
    onSuccess: (response) => {
      setConversationId(response.conversationId);
      setMessages((current) => [
        ...current,
        { id: current.length, role: "assistant", text: response.reply, offline: response.modelVersion === OFFLINE_MODEL_VERSION },
      ]);
    },
  });

  useEffect(() => {
    if (view !== "closed") inputRef.current?.focus();
  }, [view]);

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: "end" });
  }, [messages, send.isPending]);

  function close() {
    setView("closed");
    // The tab mounts again on the next render; focus it once it exists.
    requestAnimationFrame(() => tabRef.current?.focus());
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || send.isPending) return;
    setMessages((current) => [...current, { id: current.length, role: "user", text }]);
    setDraft("");
    send.mutate(text);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape") close();
  }

  if (view === "closed") {
    return (
      <button
        ref={tabRef}
        type="button"
        onClick={() => setView("panel")}
        aria-label="Open Sync Assistant chat"
        className="fixed top-1/2 right-0 z-30 flex -translate-y-1/2 items-center gap-2 rounded-l-2xl border border-r-0 border-molten-300/60 bg-molten-950/90 px-2.5 py-4 font-semibold text-molten-300 shadow-glow backdrop-blur-md transition hover:shadow-glow-strong [writing-mode:vertical-rl]"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-5">
          <path
            d="M4 5h16v11H9l-5 4V5z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
        Ask Sync
      </button>
    );
  }

  return (
    <aside
      role="dialog"
      aria-label="Sync Assistant chat"
      onKeyDown={handleKeyDown}
      className={`fixed top-16 right-0 bottom-0 z-30 flex flex-col border-l border-molten-400/40 bg-molten-950/95 shadow-glow-strong backdrop-blur-md transition-[width] duration-300 ${panelWidth[view]}`}
    >
      <header className="flex items-center gap-2 border-b border-molten-400/25 px-4 py-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-molten font-bold">Sync Assistant</h2>
          <p className="text-xs text-ink-muted">Help with reports, air quality and recovery</p>
        </div>
        <IconButton
          label={view === "expanded" ? "Shrink chat" : "Expand chat"}
          onClick={() => setView(view === "expanded" ? "panel" : "expanded")}
          icon={view === "expanded" ? "⇥" : "⇤"}
        />
        <IconButton label="Close chat" onClick={close} icon="✕" />
      </header>

      <div className={`flex-1 overflow-y-auto px-4 py-4 ${view === "expanded" ? "mx-auto w-full max-w-3xl" : ""}`}>
        <ol aria-live="polite" aria-label="Conversation" className="flex flex-col gap-3">
          {messages.map((message) => (
            <li key={message.id} className={`flex flex-col gap-1 ${message.role === "user" ? "items-end" : "items-start"}`}>
              <p
                className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm ${
                  message.role === "user"
                    ? "rounded-br-sm bg-linear-to-r from-molten-700 to-molten-500 text-ink"
                    : "rounded-bl-sm border border-molten-400/30 bg-molten-900/60 text-ink"
                }`}
              >
                <span className="sr-only">{message.role === "user" ? "You: " : "Assistant: "}</span>
                {message.text}
              </p>
              {message.offline && <span className="text-[11px] text-ink-muted">Offline helper · chatbot service not connected</span>}
            </li>
          ))}
          {send.isPending && <li className="text-sm text-ink-muted">Sync Assistant is typing…</li>}
        </ol>
        {send.isError && (
          <p role="alert" className="mt-3 text-sm text-danger">
            Couldn't send: {send.error.message}
          </p>
        )}
        <div ref={endRef} />
      </div>

      <form
        onSubmit={handleSubmit}
        className={`flex gap-2 border-t border-molten-400/25 p-3 ${view === "expanded" ? "mx-auto w-full max-w-3xl" : ""}`}
      >
        <label htmlFor="chat-input" className="sr-only">
          Message
        </label>
        <input
          id="chat-input"
          ref={inputRef}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Ask about reports, air quality…"
          autoComplete="off"
          maxLength={500}
          className="min-w-0 flex-1 rounded-full border border-molten-400/40 bg-molten-950/80 px-4 py-2 text-sm text-ink placeholder:text-ink-muted/50 focus:border-molten-300 focus:shadow-glow focus:outline-none"
        />
        <Button type="submit" disabled={!draft.trim() || send.isPending}>
          Send
        </Button>
      </form>
    </aside>
  );
}

function IconButton({ label, icon, onClick }: { label: string; icon: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="flex size-9 items-center justify-center rounded-full border border-molten-400/40 text-molten-300 transition hover:bg-molten-900/60 hover:shadow-glow"
    >
      <span aria-hidden="true">{icon}</span>
    </button>
  );
}
