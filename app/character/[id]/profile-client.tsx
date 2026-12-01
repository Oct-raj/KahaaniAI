"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Flag, Heart, Play } from "lucide-react";
import { useStore } from "@/lib/useStore";
import { CUSTOM_SENTINEL, chatPath } from "@/lib/mode";
import { findCharacter } from "@/lib/store";
import type { Character } from "@/lib/types";
import Cover from "@/components/Cover";
import ChapterThread from "@/components/ChapterThread";

export default function CharacterProfileClient() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [store, update, ready] = useStore();
  const [character, setCharacter] = useState<Character | undefined>(undefined);
  const [reported, setReported] = useState(false);

  // Static-export sentinel route: /character/play?c=<real id> stands in for
  // characters created on this device (see lib/mode.ts). Everywhere else
  // the URL param is the id itself.
  const resolvedId = params.id === CUSTOM_SENTINEL ? (searchParams.get("c") ?? params.id) : params.id;

  useEffect(() => {
    if (ready) setCharacter(findCharacter(store, resolvedId));
  }, [ready, store, resolvedId]);

  if (!ready) return <div className="skeleton" style={{ minHeight: 240 }} />;
  if (!character) {
    return (
      <div className="empty">
        <h3>Character not found</h3>
        <p>This character may have been deleted, or the link is wrong.</p>
        <Link href="/discover" className="btn">Back to Discover</Link>
      </div>
    );
  }

  const favorite = store.favorites.includes(character.id);
  const conv = store.conversations[character.id];

  return (
    <div>
      <div className="profile-hero">
        <Cover character={character} large />
        <div>
          <h1 className="page-title">{character.name}</h1>
          <p className="page-sub" style={{ marginTop: 8 }}>{character.tagline}</p>
          <p style={{ color: "var(--text-2)", lineHeight: 1.6 }}>{character.description}</p>
          <div className="tag-row" style={{ margin: "12px 0" }}>
            {character.personality.map((t) => <span className="tag" key={t}>{t}</span>)}
          </div>
          <dl>
            <div className="kv"><dt>Story introduction</dt><dd>{character.background}</dd></div>
            <div className="kv"><dt>Setting</dt><dd>{character.setting}</dd></div>
            <div className="kv"><dt>Your relationship</dt><dd>{character.relationshipWithUser}</dd></div>
            <div className="kv"><dt>Speaking style</dt><dd>{character.speakingStyle}</dd></div>
            <div className="kv"><dt>Likes</dt><dd>{character.likes.join(", ")}</dd></div>
            <div className="kv"><dt>Dislikes</dt><dd>{character.dislikes.join(", ")}</dd></div>
            <div className="kv"><dt>Genre</dt><dd>{character.categories.join(", ")}</dd></div>
            <div className="kv"><dt>Language</dt><dd>{character.language === "auto" ? "Auto — matches yours" : character.language}</dd></div>
            <div className="kv"><dt>Created by</dt><dd>{character.creatorName}</dd></div>
          </dl>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 16 }}>
            <button type="button" className="btn" onClick={() => router.push(chatPath(character.id))}>
              <Play size={18} strokeWidth={1.5} /> {conv ? "Continue story" : "Start story"}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => update((s) => ({ ...s, favorites: favorite ? s.favorites.filter((f) => f !== character.id) : [...s.favorites, character.id] }))}
            >
              <Heart size={18} strokeWidth={1.5} fill={favorite ? "currentColor" : "none"} /> {favorite ? "Saved" : "Save"}
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              disabled={reported}
              onClick={() => {
                if (window.confirm(`Report ${character.name}? Reports are stored on this device in this MVP.`)) {
                  update((s) => ({ ...s, reports: [...s.reports, character.id] }));
                  setReported(true);
                }
              }}
            >
              <Flag size={18} strokeWidth={1.5} /> {reported ? "Reported" : "Report"}
            </button>
          </div>
        </div>
      </div>

      <section className="section">
        <div className="section-head"><h2 className="section-title">Chapters</h2></div>
        <ChapterThread character={character} current={conv?.chapter ?? 1} />
        <div className="memory-list" style={{ marginTop: 12 }}>
          {character.chapters.map((c, i) => (
            <div className="memory-item" key={c.title}>
              <span>{i + 1}. {c.title} — <span style={{ color: "var(--text-2)" }}>{c.scene}</span></span>
              <span className="meta">{conv && conv.chapter > i + 1 ? "done" : conv && conv.chapter === i + 1 ? "current" : ""}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section-head"><h2 className="section-title">First message</h2></div>
        <div className="notice">{character.firstMessage}</div>
      </section>
    </div>
  );
}
