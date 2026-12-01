import type { Character } from "@/lib/types";

// Signature element: a thin bookmark-ribbon chapter thread.
// Used only in chat / story contexts.
export default function ChapterThread({ character, current }: { character: Character; current: number }) {
  return (
    <div className="thread" role="img" aria-label={`Chapter ${current} of ${character.chapters.length}: ${character.chapters[current - 1]?.title ?? ""}`}>
      <span className="thread-line"><span className="thread-fill" style={{ width: `${((current - 1) / Math.max(1, character.chapters.length - 1)) * 100}%` }} /></span>
      {character.chapters.map((c, i) => (
        <span key={c.title} className={i + 1 <= current ? "thread-node done" : "thread-node"} title={c.title} />
      ))}
      <span className="thread-label">Chapter {current} · {character.chapters[current - 1]?.title}</span>
    </div>
  );
}
