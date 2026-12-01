"use client";
import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";
import { useStore } from "@/lib/useStore";
import { allCharacters, findCharacter, recentConversations } from "@/lib/store";
import { CATEGORIES } from "@/lib/data";
import { characterPath, chatPath } from "@/lib/mode";
import CharacterCard from "@/components/CharacterCard";
import Cover from "@/components/Cover";

export default function HomePage() {
  const [store, update, ready] = useStore();
  const chars = allCharacters(store);
  const toggleFav = (id: string) =>
    update((s) => ({ ...s, favorites: s.favorites.includes(id) ? s.favorites.filter((f) => f !== id) : [...s.favorites, id] }));

  const recent = recentConversations(store);
  const recentChars = [...new Map(recent.map((c) => [c.characterId, c])).values()]
    .map((c) => findCharacter(store, c.characterId)).filter(Boolean);
  const trending = [...chars].sort((a, b) => b.popularity - a.popularity).slice(0, 6);
  const newest = [...chars].sort((a, b) => b.createdAt - a.createdAt).slice(0, 6);
  const name = store.profile.name.trim();

  return (
    <div>
      <header className="page-head">
        <div>
          <h1 className="page-title">{name ? `Your stories, ${name}` : "Stories that answer back"}</h1>
          <p className="page-sub">Pick a character, start a chapter, and say things the story will remember — in English, Hindi or Hinglish.</p>
        </div>
        <Link href="/discover" className="btn btn-secondary"><Search size={18} strokeWidth={1.5} /> Search</Link>
      </header>

      {!ready ? (
        <div className="grid"><div className="skeleton" /><div className="skeleton" /><div className="skeleton" /></div>
      ) : (
        <>
          {recent.length > 0 && (
            <section className="section" style={{ marginTop: 0 }}>
              <div className="section-head"><h2 className="section-title">Continue story</h2></div>
              <div className="continue-list">
                {recent.slice(0, 3).map((conv) => {
                  const c = findCharacter(store, conv.characterId);
                  if (!c) return null;
                  const last = conv.messages[conv.messages.length - 1];
                  return (
                    <div className="continue-row" key={conv.id}>
                      <Cover character={c} />
                      <div className="continue-main">
                        <div className="continue-name">Continue with {c.name}</div>
                        <div className="continue-last">{last ? last.text : c.firstMessage}</div>
                        <div className="meta">Chapter {conv.chapter} · Trust {conv.relationship.trust} · Friendship {conv.relationship.friendship}</div>
                      </div>
                      <Link href={chatPath(c.id)} className="btn btn-small">Continue <ArrowRight size={16} strokeWidth={1.5} /></Link>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          <section className="section" style={recent.length ? undefined : { marginTop: 0 }}>
            <div className="section-head"><h2 className="section-title">Categories</h2></div>
            <div className="chip-row">
              {CATEGORIES.map((cat) => (
                <Link key={cat} href={`/discover?category=${encodeURIComponent(cat)}`} className="chip">{cat}</Link>
              ))}
            </div>
          </section>

          <section className="section">
            <div className="section-head">
              <h2 className="section-title">Trending characters</h2>
              <Link href="/discover?sort=trending" className="section-link">See all</Link>
            </div>
            <div className="grid">
              {trending.map((c) => <CharacterCard key={c.id} character={c} favorite={store.favorites.includes(c.id)} onToggleFavorite={toggleFav} />)}
            </div>
          </section>

          <section className="section">
            <div className="section-head">
              <h2 className="section-title">New characters</h2>
              <Link href="/discover?sort=new" className="section-link">See all</Link>
            </div>
            <div className="grid">
              {newest.map((c) => <CharacterCard key={c.id} character={c} favorite={store.favorites.includes(c.id)} onToggleFavorite={toggleFav} />)}
            </div>
          </section>

          {recentChars.length > 0 && (
            <section className="section">
              <div className="section-head"><h2 className="section-title">Recently used</h2></div>
              <div className="chip-row">
                {recentChars.map((c) => c && (
                  <Link key={c.id} href={characterPath(c.id)} className="chip">{c.name}</Link>
                ))}
              </div>
            </section>
          )}
        </>
      )}
      <p className="footer-note">Guest mode — your stories are saved on this device. Sign-in is coming soon.</p>
    </div>
  );
}
