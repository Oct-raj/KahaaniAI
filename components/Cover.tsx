import type { Character } from "@/lib/types";

// Book-cover tile built in code (unslop moment): solid muted cloth colour,
// monogram initial, title typography. No photos, no emoji.
export default function Cover({ character, large = false }: { character: Character; large?: boolean }) {
  return (
    <div className={large ? "cover cover-large" : "cover"} style={{ background: character.coverColor }} aria-hidden="true">
      <span className="cover-spine" />
      <span className="cover-initial">{character.name.charAt(0)}</span>
      <span className="cover-name">{character.name}</span>
      <span className="cover-tag">{character.tagline}</span>
      <span className="cover-rule" />
      <span className="cover-author">a KahaaniAI story</span>
    </div>
  );
}
