"use client";
import Link from "next/link";
import { Heart, Play } from "lucide-react";
import type { Character } from "@/lib/types";
import { characterPath, chatPath } from "@/lib/mode";
import Cover from "./Cover";

export default function CharacterCard({
  character, favorite, onToggleFavorite,
}: {
  character: Character;
  favorite: boolean;
  onToggleFavorite: (id: string) => void;
}) {
  return (
    <article className="card">
      <Link href={characterPath(character.id)} className="card-cover-link">
        <Cover character={character} />
      </Link>
      <div className="card-body">
        <div className="card-head">
          <Link href={characterPath(character.id)} className="card-name">{character.name}</Link>
          <button
            type="button"
            className={favorite ? "icon-btn active" : "icon-btn"}
            aria-label={favorite ? `Remove ${character.name} from favorites` : `Save ${character.name} to favorites`}
            onClick={() => onToggleFavorite(character.id)}
          >
            <Heart size={18} strokeWidth={1.5} fill={favorite ? "currentColor" : "none"} />
          </button>
        </div>
        <p className="card-desc">{character.description}</p>
        <div className="tag-row">
          {character.personality.slice(0, 3).map((t) => <span className="tag" key={t}>{t}</span>)}
        </div>
        <div className="card-foot">
          <span className="meta">{character.categories.join(" · ")}</span>
          <Link href={chatPath(character.id)} className="btn btn-small">
            <Play size={16} strokeWidth={1.5} /> Start
          </Link>
        </div>
      </div>
    </article>
  );
}
