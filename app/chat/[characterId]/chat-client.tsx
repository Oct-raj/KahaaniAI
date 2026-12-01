"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { ArrowLeft, Brain, ChevronDown, RefreshCw, Send, Sparkles, TrendingUp } from "lucide-react";
import { useStore } from "@/lib/useStore";
import { CUSTOM_SENTINEL, STATIC_MODE, characterPath } from "@/lib/mode";
import { findCharacter, uid } from "@/lib/store";
import { generateReply, initialRelationship } from "@/lib/engine";
import type { Character, Conversation, EngineResult, Message } from "@/lib/types";
import Cover from "@/components/Cover";
import ChapterThread from "@/components/ChapterThread";
import RelationshipPanel from "@/components/RelationshipPanel";

function newConversation(character: Character): Conversation {
  const now = Date.now();
  return {
    id: uid("conv"),
    characterId: character.id,
    messages: [{ id: uid("msg"), sender: "character", text: character.firstMessage, timestamp: now }],
    relationship: initialRelationship(character),
    memories: [],
    chapter: 1,
    createdAt: now,
    updatedAt: now,
  };
}

function fmtTime(ts: number): string {
  return new Date(ts).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

export default function ChatClient() {
  const params = useParams<{ characterId: string }>();
  const searchParams = useSearchParams();
  // Static-export sentinel route: /chat/play?c=<real id> stands in for
  // characters created on this device (see lib/mode.ts).
  const resolvedId = params.characterId === CUSTOM_SENTINEL ? (searchParams.get("c") ?? params.characterId) : params.characterId;
  const [store, update, ready] = useStore();
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const [showRel, setShowRel] = useState(false);
  const [showMem, setShowMem] = useState(false);
  const [lastFailed, setLastFailed] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const pendingRef = useRef(false);

  const character = useMemo(
    () => (ready ? findCharacter(store, resolvedId) : undefined),
    [ready, store, resolvedId],
  );
  const conv = character ? store.conversations[character.id] : undefined;

  // Create the conversation (with the character's first message) on first open.
  useEffect(() => {
    if (ready && character && !store.conversations[character.id]) {
      const c = newConversation(character);
      update((s) => (s.conversations[character.id] ? s : { ...s, conversations: { ...s.conversations, [character.id]: c } }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, character?.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [conv?.messages.length, typing]);

  useEffect(() => {
    const on = () => setOffline(false);
    const off = () => setOffline(true);
    setOffline(typeof navigator !== "undefined" && !navigator.onLine);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off); };
  }, []);

  if (!ready) return <div className="skeleton" style={{ minHeight: 240 }} />;
  if (!character) {
    return (
      <div className="empty">
        <h3>Character not found</h3>
        <p>This story cannot be opened.</p>
        <Link href="/discover" className="btn">Back to Discover</Link>
      </div>
    );
  }
  if (!conv) return <div className="skeleton" style={{ minHeight: 240 }} />;

  const lastCharMsg = [...conv.messages].reverse().find((m) => m.sender === "character");

  function localReply(userText: string, base: Conversation): EngineResult {
    // The local story engine — the exact call the /api/chat route makes
    // server-side when no AI key is configured, with the same inputs, so
    // memory, relationship and chapter behaviour is identical.
    return generateReply(character!, {
      userText,
      relationship: base.relationship,
      memories: base.memories,
      chapter: base.chapter,
      history: base.messages.slice(-12),
      lastReply: [...base.messages].reverse().find((m) => m.sender === "character")?.text,
      languagePref: store.profile.language === "auto" ? character!.language : store.profile.language,
    });
  }

  async function requestReply(userText: string, base: Conversation): Promise<EngineResult> {
    // Static export (GitHub Pages): there is no server, so the local engine
    // runs directly in the client. This is the normal path in that mode —
    // not an error or offline fallback.
    if (STATIC_MODE) return localReply(userText, base);
    // Server build: try the server route first (real AI when a key is
    // configured); fall back to the local engine when offline or it fails.
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          character,
          userText,
          relationship: base.relationship,
          memories: base.memories,
          chapter: base.chapter,
          history: base.messages.slice(-12),
          lastReply: [...base.messages].reverse().find((m) => m.sender === "character")?.text,
          languagePref: store.profile.language === "auto" ? character!.language : store.profile.language,
        }),
      });
      if (!res.ok) throw new Error("route failed");
      return (await res.json()) as EngineResult;
    } catch {
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        return localReply(userText, base);
      }
      throw new Error("Something went wrong. Try again.");
    }
  }

  async function deliver(userText: string, base: Conversation) {
    setTyping(true);
    setError(null);
    try {
      const result = await requestReply(userText, base);
      // A short, honest typing pause so the reply feels read, not pasted.
      await new Promise((r) => setTimeout(r, 450));
      const replyMsg: Message = { id: uid("msg"), sender: "character", text: result.reply, timestamp: Date.now() };
      const existing = new Set(base.memories.map((m) => m.text.toLowerCase()));
      const merged = [...base.memories, ...result.newMemories.filter((m) => !existing.has(m.text.toLowerCase()))];
      const next: Conversation = {
        ...base,
        messages: [...base.messages, replyMsg],
        relationship: result.relationship,
        memories: merged,
        chapter: result.chapter,
        updatedAt: Date.now(),
      };
      update((s) => ({ ...s, conversations: { ...s.conversations, [character!.id]: next } }));
      setSuggestions(result.suggestions);
      setLastFailed(null);
    } catch {
      setError("Something went wrong. Try again.");
      setLastFailed(userText);
    } finally {
      setTyping(false);
      pendingRef.current = false;
    }
  }

  async function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || pendingRef.current || !conv) return;
    pendingRef.current = true;
    const userMsg: Message = { id: uid("msg"), sender: "user", text: trimmed, timestamp: Date.now() };
    const base: Conversation = { ...conv, messages: [...conv.messages, userMsg], updatedAt: Date.now() };
    update((s) => ({ ...s, conversations: { ...s.conversations, [character!.id]: base } }));
    setInput("");
    setSuggestions([]);
    await deliver(trimmed, base);
  }

  async function regenerate() {
    if (pendingRef.current || !conv) return;
    const lastUser = [...conv.messages].reverse().find((m) => m.sender === "user");
    if (!lastUser) return;
    pendingRef.current = true;
    // Drop the last character reply and ask again; the engine avoids repeating it.
    const trimmedMsgs = conv.messages.filter((m) => m.id !== lastCharMsg?.id);
    const base: Conversation = { ...conv, messages: trimmedMsgs, updatedAt: Date.now() };
    update((s) => ({ ...s, conversations: { ...s.conversations, [character!.id]: base } }));
    await deliver(lastUser.text, base);
  }

  return (
    <div className="chat-wrap">
      <div className="chat-head">
        <Link href={characterPath(character.id)} className="icon-btn" aria-label="Back to character profile">
          <ArrowLeft size={18} strokeWidth={1.5} />
        </Link>
        <Cover character={character} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 500 }}>{character.name}</div>
          <div className="meta">{character.chapters[conv.chapter - 1]?.scene}</div>
        </div>
        <button type="button" className="icon-btn" aria-label="Toggle relationship panel" onClick={() => setShowRel((v) => !v)}>
          <TrendingUp size={18} strokeWidth={1.5} />
        </button>
        <button type="button" className="icon-btn" aria-label="Toggle memory view" onClick={() => setShowMem((v) => !v)}>
          <Brain size={18} strokeWidth={1.5} />
        </button>
      </div>

      <ChapterThread character={character} current={conv.chapter} />

      {offline && <div className="notice">You are offline. Messages use the local story engine and your conversation is saved on this device.</div>}
      {showRel && <div style={{ margin: "8px 0" }}><RelationshipPanel relationship={conv.relationship} /></div>}
      {showMem && (
        <div style={{ margin: "8px 0" }}>
          <p style={{ fontWeight: 500, margin: "0 0 8px" }}>What {character.name.split(" ")[0]} remembers</p>
          {conv.memories.length === 0 ? (
            <div className="notice">Nothing yet. Tell {character.name.split(" ")[0]} your name, what you like, or a secret — it will be remembered.</div>
          ) : (
            <div className="memory-list">
              {conv.memories.map((m) => (
                <div className="memory-item" key={m.id}><span>{m.text}</span><span className="meta">{m.importance}</span></div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="messages">
        {conv.messages.map((m) => (
          <div key={m.id} className={m.sender === "user" ? "msg-row user" : "msg-row character"}>
            <div className="bubble">{m.text}</div>
            <span className="msg-time">{fmtTime(m.timestamp)}</span>
          </div>
        ))}
        {typing && (
          <div className="msg-row character">
            <div className="typing" aria-label={`${character.name} is typing`}><span /><span /><span /></div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {error && (
        <div className="notice error" role="alert">
          {error}{" "}
          {lastFailed && (
            <button type="button" className="btn btn-small btn-secondary" onClick={() => { if (conv) { pendingRef.current = true; void deliver(lastFailed, conv); } }}>
              <RefreshCw size={16} strokeWidth={1.5} /> Retry
            </button>
          )}
        </div>
      )}

      {suggestions.length > 0 && !typing && (
        <div className="suggestions">
          {suggestions.map((s) => (
            <button key={s} type="button" className="suggestion" onClick={() => void send(s)}>{s}</button>
          ))}
        </div>
      )}

      <div className="chat-actions">
        <button type="button" className="btn btn-small btn-secondary" disabled={typing || !conv.messages.some((m) => m.sender === "user")} onClick={() => void regenerate()}>
          <RefreshCw size={16} strokeWidth={1.5} /> Regenerate
        </button>
        <button type="button" className="btn btn-small btn-secondary" disabled={typing} onClick={() => void send("Continue the story")}>
          <Sparkles size={16} strokeWidth={1.5} /> Continue story
        </button>
        <button type="button" className="btn btn-small btn-ghost" onClick={() => setShowMem((v) => !v)}>
          <ChevronDown size={16} strokeWidth={1.5} /> Memories ({conv.memories.length})
        </button>
      </div>

      <form
        className="composer"
        onSubmit={(e) => { e.preventDefault(); void send(input); }}
      >
        <textarea
          className="textarea"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={`Message ${character.name.split(" ")[0]}…`}
          aria-label="Message"
          rows={1}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(input); } }}
        />
        <button type="submit" className="btn send-btn" disabled={typing || !input.trim()} aria-label="Send message">
          <Send size={18} strokeWidth={1.5} />
        </button>
      </form>
    </div>
  );
}
