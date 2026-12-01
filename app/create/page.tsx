"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/useStore";
import { uid } from "@/lib/store";
import { CATEGORIES } from "@/lib/data";
import { characterPath } from "@/lib/mode";
import type { Character, LanguagePref, Visibility } from "@/lib/types";
import Cover from "@/components/Cover";

const COVER_COLORS = ["#5b2a27", "#2e4a3f", "#274b5c", "#3a3f4a", "#6b4e16", "#4a2e3f", "#33523a", "#59331f"];
const splitList = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);

export default function CreatePage() {
  const router = useRouter();
  const [, update] = useStore();
  const [form, setForm] = useState({
    name: "", description: "", tagline: "", ageCategory: "18+", gender: "",
    personality: "", speakingStyle: "", likes: "", dislikes: "", fears: "", goals: "",
    setting: "", background: "", relationshipWithUser: "", firstMessage: "",
    language: "auto" as LanguagePref, category: "Drama",
    visibility: "public" as Visibility, coverColor: COVER_COLORS[0],
  });
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const preview: Character = useMemo(() => ({
    id: "preview",
    name: form.name || "Untitled",
    description: form.description,
    tagline: form.tagline || "A story waiting to be told",
    categories: [form.category],
    personality: splitList(form.personality),
    speakingStyle: form.speakingStyle,
    likes: splitList(form.likes),
    dislikes: splitList(form.dislikes),
    fears: splitList(form.fears),
    goals: splitList(form.goals),
    setting: form.setting,
    background: form.background,
    relationshipWithUser: form.relationshipWithUser,
    firstMessage: form.firstMessage,
    language: form.language,
    coverColor: form.coverColor,
    creatorName: "You",
    createdAt: Date.now(),
    popularity: 1,
    chapters: [1, 2, 3, 4, 5].map((n) => ({
      title: `Chapter ${n}`,
      scene: form.setting || "Where the story happens",
      beat: form.background || "The story unfolds.",
    })),
    custom: true,
    visibility: form.visibility,
    ageCategory: form.ageCategory,
    gender: form.gender,
  }), [form]);

  function save(draft: boolean) {
    if (!form.name.trim()) { setError("Give your character a name first."); return; }
    if (!draft && (!form.description.trim() || !form.firstMessage.trim())) {
      setError("To publish, add a description and a first message.");
      return;
    }
    const character: Character = { ...preview, id: uid("char"), draft, createdAt: Date.now() };
    update((s) => ({ ...s, customCharacters: [...s.customCharacters, character] }));
    router.push(draft ? "/library" : characterPath(character.id));
  }

  return (
    <div>
      <header className="page-head">
        <div>
          <h1 className="page-title">Create a character</h1>
          <p className="page-sub">Original characters only — no real people, no copyrighted characters. Your character is fully chat-able as soon as you save it.</p>
        </div>
      </header>

      <div className="split">
        <form className="form" onSubmit={(e) => e.preventDefault()}>
          <div className="field">
            <label htmlFor="name">Name</label>
            <input id="name" className="input" value={form.name} onChange={set("name")} placeholder="e.g. Naina Kapoor" />
          </div>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="age">Age category</label>
              <select id="age" className="select" value={form.ageCategory} onChange={set("ageCategory")}>
                <option>Teen (13–17)</option><option>18+</option><option>Adult (25+)</option><option>Ageless / fantasy</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="gender">Gender</label>
              <input id="gender" className="input" value={form.gender} onChange={set("gender")} placeholder="e.g. Female" />
            </div>
          </div>
          <div className="field">
            <label htmlFor="tagline">Tagline</label>
            <input id="tagline" className="input" value={form.tagline} onChange={set("tagline")} placeholder="One line that hooks a reader" />
          </div>
          <div className="field">
            <label htmlFor="desc">Description</label>
            <textarea id="desc" className="textarea" value={form.description} onChange={set("description")} placeholder="Who is this person, in two or three sentences" />
          </div>
          <div className="field">
            <label htmlFor="personality">Personality traits</label>
            <input id="personality" className="input" value={form.personality} onChange={set("personality")} placeholder="cold, witty, secretly kind" />
            <span className="hint">Comma separated</span>
          </div>
          <div className="field">
            <label htmlFor="style">Speaking style</label>
            <input id="style" className="input" value={form.speakingStyle} onChange={set("speakingStyle")} placeholder="Short dry replies, jokes when nervous" />
          </div>
          <div className="form-grid">
            <div className="field"><label htmlFor="likes">Likes</label><input id="likes" className="input" value={form.likes} onChange={set("likes")} placeholder="books, rain" /></div>
            <div className="field"><label htmlFor="dislikes">Dislikes</label><input id="dislikes" className="input" value={form.dislikes} onChange={set("dislikes")} placeholder="liars, crowds" /></div>
            <div className="field"><label htmlFor="fears">Fears</label><input id="fears" className="input" value={form.fears} onChange={set("fears")} placeholder="being forgotten" /></div>
            <div className="field"><label htmlFor="goals">Goals</label><input id="goals" className="input" value={form.goals} onChange={set("goals")} placeholder="win the scholarship" /></div>
          </div>
          <div className="field">
            <label htmlFor="setting">Story setting</label>
            <input id="setting" className="input" value={form.setting} onChange={set("setting")} placeholder="A hostel in Jaipur during fest week" />
          </div>
          <div className="field">
            <label htmlFor="background">Background and story</label>
            <textarea id="background" className="textarea" value={form.background} onChange={set("background")} placeholder="What happened before the user arrives" />
          </div>
          <div className="field">
            <label htmlFor="rel">Relationship with the user</label>
            <input id="rel" className="input" value={form.relationshipWithUser} onChange={set("relationshipWithUser")} placeholder="Rivals on the debate team" />
          </div>
          <div className="field">
            <label htmlFor="first">First message</label>
            <textarea id="first" className="textarea" value={form.firstMessage} onChange={set("firstMessage")} placeholder="The first thing they say when the story opens" />
          </div>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="cat">Category</label>
              <select id="cat" className="select" value={form.category} onChange={set("category")}>
                {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="lang">Language</label>
              <select id="lang" className="select" value={form.language} onChange={set("language")}>
                <option value="auto">Auto</option><option value="en">English</option>
                <option value="hi">Hindi</option><option value="hinglish">Hinglish</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="vis">Visibility</label>
              <select id="vis" className="select" value={form.visibility} onChange={set("visibility")}>
                <option value="private">Private</option><option value="unlisted">Unlisted</option><option value="public">Public</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="cover">Cover colour</label>
              <select id="cover" className="select" value={form.coverColor} onChange={set("coverColor")}>
                {COVER_COLORS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          {error && <div className="notice error" role="alert">{error}</div>}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button type="button" className="btn btn-secondary" onClick={() => save(true)}>Save draft</button>
            <button type="button" className="btn" onClick={() => save(false)}>Publish</button>
          </div>
        </form>

        <div className="split-side">
          <p style={{ fontWeight: 500, margin: "0 0 12px" }}>Preview</p>
          <Cover character={preview} large />
          <p className="meta" style={{ marginTop: 12 }}>This is the book-cover tile readers will see in Discover and your library.</p>
        </div>
      </div>
    </div>
  );
}
