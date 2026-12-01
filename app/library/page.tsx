"use client";
import { useState } from "react";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { useStore } from "@/lib/useStore";
import { allCharacters, findCharacter, recentConversations } from "@/lib/store";
import { chatPath } from "@/lib/mode";
import CharacterCard from "@/components/CharacterCard";
import Cover from "@/components/Cover";

type Tab = "active" | "favorites" | "created" | "history";

export default function LibraryPage() {
  const [store, update, ready] = useStore();
  const [tab, setTab] = useState<Tab>("active");
  const toggleFav = (id: string) =>
    update((s) => ({ ...s, favorites: s.favorites.includes(id) ? s.favorites.filter((f) => f !== id) : [...s.favorites, id] }));

  const convs = recentConversations(store);
  const favorites = allCharacters(store).filter((c) => store.favorites.includes(c.id));
  const created = store.customCharacters;

  const deleteConversation = (characterId: string, name: string) => {
    if (window.confirm(`Delete your conversation with ${name}? This cannot be undone.`)) {
      update((s) => {
        const next = { ...s.conversations };
        delete next[characterId];
        return { ...s, conversations: next };
      });
    }
  };
  const deleteCharacter = (id: string, name: string) => {
    if (window.confirm(`Delete your character ${name} and its conversation?`)) {
      update((s) => {
        const next = { ...s.conversations };
        delete next[id];
        return { ...s, customCharacters: s.customCharacters.filter((c) => c.id !== id), conversations: next, favorites: s.favorites.filter((f) => f !== id) };
      });
    }
  };

  const convRows = (list: typeof convs) => (
    list.length === 0 ? (
      <div className="empty"><h3>Nothing here yet</h3><p>Start a story and it will wait for you here.</p><Link href="/discover" className="btn">Discover characters</Link></div>
    ) : (
      <div className="continue-list">
        {list.map((conv) => {
          const c = findCharacter(store, conv.characterId);
          if (!c) return null;
          const last = conv.messages[conv.messages.length - 1];
          return (
            <div className="continue-row" key={conv.id}>
              <Cover character={c} />
              <div className="continue-main">
                <div className="continue-name">{c.name}</div>
                <div className="continue-last">{last?.text}</div>
                <div className="meta">Chapter {conv.chapter} of {c.chapters.length} · {conv.messages.length} messages · {new Date(conv.updatedAt).toLocaleDateString()}</div>
              </div>
              <Link href={chatPath(c.id)} className="btn btn-small">Open</Link>
              <button type="button" className="icon-btn" aria-label={`Delete conversation with ${c.name}`} onClick={() => deleteConversation(c.id, c.name)}>
                <Trash2 size={18} strokeWidth={1.5} />
              </button>
            </div>
          );
        })}
      </div>
    )
  );

  return (
    <div>
      <header className="page-head">
        <div>
          <h1 className="page-title">Library</h1>
          <p className="page-sub">Your active stories, favorites, creations and history — all on this device.</p>
        </div>
      </header>

      <div className="tabs" role="group" aria-label="Library sections">
        {([["active", "Active stories"], ["favorites", "Favorites"], ["created", "Created"], ["history", "History"]] as [Tab, string][]).map(([key, label]) => (
          <button key={key} type="button" className={tab === key ? "chip active" : "chip"} onClick={() => setTab(key)}>{label}</button>
        ))}
      </div>

      {!ready ? <div className="skeleton" /> : tab === "active" ? (
        convRows(convs.filter((c) => c.messages.length > 1))
      ) : tab === "history" ? (
        convRows(convs)
      ) : tab === "favorites" ? (
        favorites.length === 0 ? (
          <div className="empty"><h3>No favorites yet</h3><p>Tap the heart on any character to keep them here.</p><Link href="/discover" className="btn">Discover characters</Link></div>
        ) : (
          <div className="grid">{favorites.map((c) => <CharacterCard key={c.id} character={c} favorite onToggleFavorite={toggleFav} />)}</div>
        )
      ) : created.length === 0 ? (
        <div className="empty"><h3>No characters created yet</h3><p>Your drafts and published characters will live here.</p><Link href="/create" className="btn">Create a character</Link></div>
      ) : (
        <div className="continue-list">
          {created.map((c) => (
            <div className="continue-row" key={c.id}>
              <Cover character={c} />
              <div className="continue-main">
                <div className="continue-name">{c.name}{c.draft ? " (draft)" : ""}</div>
                <div className="continue-last">{c.description || c.tagline}</div>
                <div className="meta">{c.visibility ?? "public"} · {c.categories.join(", ")}</div>
              </div>
              {!c.draft && <Link href={chatPath(c.id)} className="btn btn-small">Chat</Link>}
              <button type="button" className="icon-btn" aria-label={`Delete character ${c.name}`} onClick={() => deleteCharacter(c.id, c.name)}>
                <Trash2 size={18} strokeWidth={1.5} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
