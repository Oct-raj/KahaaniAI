"use client";
import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { useStore } from "@/lib/useStore";
import { allCharacters } from "@/lib/store";
import { CATEGORIES } from "@/lib/data";
import CharacterCard from "@/components/CharacterCard";

type Sort = "trending" | "new" | "popular";

function DiscoverInner() {
  const params = useSearchParams();
  const [store, update, ready] = useStore();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>(params.get("category") ?? "All");
  const [sort, setSort] = useState<Sort>((params.get("sort") as Sort) || "trending");

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = allCharacters(store).filter((c) => c.visibility !== "private" || c.custom);
    if (category !== "All") list = list.filter((c) => c.categories.includes(category));
    if (q) {
      list = list.filter((c) =>
        [c.name, c.description, c.tagline, c.categories.join(" "), c.personality.join(" ")]
          .join(" ").toLowerCase().includes(q));
    }
    if (sort === "new") list = [...list].sort((a, b) => b.createdAt - a.createdAt);
    else list = [...list].sort((a, b) => b.popularity - a.popularity);
    return list;
  }, [store, query, category, sort]);

  const toggleFav = (id: string) =>
    update((s) => ({ ...s, favorites: s.favorites.includes(id) ? s.favorites.filter((f) => f !== id) : [...s.favorites, id] }));

  return (
    <div>
      <header className="page-head">
        <div>
          <h1 className="page-title">Discover</h1>
          <p className="page-sub">Search by name, genre or personality. Every character opens on chapter one.</p>
        </div>
      </header>

      <div className="search-bar">
        <Search size={18} strokeWidth={1.5} />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search characters" aria-label="Search characters" />
      </div>

      <div style={{ height: 16 }} />
      <div className="chip-row" role="group" aria-label="Categories">
        {["All", ...CATEGORIES].map((cat) => (
          <button key={cat} type="button" className={category === cat ? "chip active" : "chip"} onClick={() => setCategory(cat)}>{cat}</button>
        ))}
      </div>

      <div style={{ height: 16 }} />
      <div className="chip-row" role="group" aria-label="Sort">
        {(["trending", "new", "popular"] as Sort[]).map((s) => (
          <button key={s} type="button" className={sort === s ? "chip active" : "chip"} onClick={() => setSort(s)}>
            {s === "trending" ? "Trending" : s === "new" ? "New" : "Popular"}
          </button>
        ))}
      </div>

      <div style={{ height: 24 }} />
      {!ready ? (
        <div className="grid"><div className="skeleton" /><div className="skeleton" /><div className="skeleton" /></div>
      ) : results.length === 0 ? (
        <div className="empty">
          <h3>No characters found</h3>
          <p>Try a different search or category — or create the character you were looking for.</p>
          <a href="/create" className="btn">Create a character</a>
        </div>
      ) : (
        <div className="grid">
          {results.map((c) => <CharacterCard key={c.id} character={c} favorite={store.favorites.includes(c.id)} onToggleFavorite={toggleFav} />)}
        </div>
      )}
    </div>
  );
}

export default function DiscoverPage() {
  return (
    <Suspense fallback={<div className="grid"><div className="skeleton" /></div>}>
      <DiscoverInner />
    </Suspense>
  );
}
