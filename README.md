# Fasora

*Har raat, ek naya raaz.*

> Formerly KahaaniAI — renamed to **Fasora** on 18 Dec 2026.

An interactive story app: discover original AI characters, chat with them in
**English, Hindi (Devanagari) and Hinglish**, and watch memory, relationships
and chapters evolve with what you say.

> Meet characters → build relationships → make choices → create memories →
> change the story.

The full product requirements live in [PRD.md](./PRD.md) — this README covers
what is actually built in this MVP and how it differs, honestly.

## Features

- **Home** — Continue Story (recent conversations with last message and
  relationship summary), category chips, Trending, New, Recently Used
- **Discover** — search by name/genre/personality, category filters, sort by
  Trending / New / Popular
- **Character profiles** — book-cover tile (built in code: monogram, solid
  muted cloth colour, title type — no photos), personality, likes/dislikes,
  story introduction, chapter list, Start Story
- **Chat** — bubbles with timestamps, typing indicator, 2–4 suggested replies,
  Regenerate, Continue Story, error state with Retry, offline note, and the
  signature bookmark-ribbon chapter thread
- **Memory** — the character extracts and stores your name (“my name is …” /
  “mera naam … hai”), favourites, promises, secrets and more, shows them in a
  Memory view, and actually recalls them later
- **Relationship engine** — Trust, Friendship, Romance, Anger and Respect move
  with what you say (kindness, help, insults, apologies, romance), clamped
  0–100 and persisted
- **Story engine** — every character has 5 chapters; chapters advance on real
  progress (conversation depth + relationship), and state persists
- **Character Creator** — all PRD §16 fields, live book-cover preview, Save
  Draft / Publish, Private / Unlisted / Public visibility; created characters
  are fully chat-able and appear in Discover and Library
- **Library** — Active Stories, Favorites, Created, History; delete
  conversations and your own characters
- **Profile / Settings** — display name, language preference, dark/light theme
  (dark is the night-reading default), delete all conversations, clear all
  data, and a live AI-engine status
- **Navigation** — mobile bottom nav + desktop sidebar, mobile-first

## Design

Built with the *unslop* direction for this product: warm, literary, quietly
playful. Ink on paper — warm paper-tinted neutrals, one deep-marigold accent,
serif display type for titles, sentence case, no gradients, no glows, no emoji
in the UI (lucide icons only). Richness lives in two moments: the book-cover
character tiles and the chapter thread in chat.

## Stack

- Next.js 15 (App Router) + TypeScript (strict), React 19, lucide-react
- Custom CSS design system in `app/globals.css` (CSS variables, both themes)
- **No database and no Firebase in this MVP** — persistence is a small typed
  `localStorage` store (`lib/store.ts`), guest-first per PRD §19. Email/Google
  sign-in is labelled “coming soon” in Settings; nothing fakes a login.
- AI via a server route (`app/api/chat/route.ts`) — keys never reach the client

## The AI: real model or local engine

`POST /api/chat` assembles the PRD §22 prompt (personality + background +
memories + relationship + story state + recent messages) and:

- **If `AI_API_KEY` is set** — calls an OpenAI-compatible chat-completions
  endpoint (`AI_BASE_URL`, `AI_MODEL`), parses the JSON reply + suggestions.
  Memory extraction, relationship deltas and chapter rules are still computed
  server-side; client-sent relationship totals are never trusted.
- **If no key is set** — a built-in **local story engine** (`lib/engine.ts`)
  answers instead. It is personality-aware, detects English / Hindi /
  Hinglish and replies in kind, extracts and recalls memories, applies
  relationship deltas and advances chapters. It is a demo/offline engine —
  good enough to feel the product, not a language model.

To plug in a real key, copy `.env.example` to `.env.local` and set
`AI_API_KEY` (and optionally `AI_BASE_URL` / `AI_MODEL`, e.g. Gemini's
OpenAI-compatible endpoint). Restart the dev server. Settings shows which
engine is live.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build
npm run typecheck  # strict TypeScript check
npm test           # engine smoke tests (language, memory, relationship, chapters)
```

## Deploy (Vercel)

Import the repo in Vercel, framework preset Next.js, and set `AI_API_KEY`,
`AI_BASE_URL`, `AI_MODEL` as environment variables if you want the server AI.
No other configuration is needed; all user data stays in the visitor's browser.

## Deploy (GitHub Pages)

GitHub Pages serves static files only, so this needs the static-export
build:

```bash
NEXT_PUBLIC_STATIC_EXPORT=1 npm run build   # emits the site into out/
```

Publish the contents of `out/` to GitHub Pages (for this repo the site is
served under the `/Fasora` project path — `next.config.ts` sets
`basePath`/`assetPrefix` accordingly, only in this mode).

**What works on Pages — everything the visitor can do.** The whole app is
client-side there: discovery, profiles, the character creator, library,
settings, and chat. Chat calls the built-in local story engine directly in
the browser (`lib/mode.ts` switches the code path at build time) — the same
engine, with the same memory extraction, relationship deltas and chapter
rules that `/api/chat` runs server-side when no AI key is configured.
Settings correctly reports the local engine; nothing tries to fetch the
API routes, so there are no failed-request errors.

**What does not work on Pages — the server AI path.** There is no server,
so `AI_API_KEY` cannot be used: `/api/chat` and `/api/status` are not part
of the exported site (the status route is emitted only as a static JSON
file so the export build has no dynamic routes). For replies from a real
model, deploy the normal build to a host with a server runtime (Vercel —
see above). The two builds come from the same codebase; a plain
`npm run build` is always the server build.

**One Pages caveat — links to characters you create.** A static export can
only serve pages generated at build time. The 9 seed characters have real
`/character/<id>` and `/chat/<id>` pages. A character created on your
device has a brand-new id, so its clean URL does not exist as a file on
Pages and would 404 — including from in-app navigation. To keep created
characters fully usable, the Pages build links to them through one extra
prerendered page — `/character/play?c=<id>` and `/chat/play?c=<id>` — and
the app resolves the real id at runtime. Everything works; only the URL
shape differs. The remaining limitation: a *clean* custom-character URL
(e.g. `/chat/char-abc123`, typed or pasted by hand) still 404s on Pages.
On a server deploy none of this applies — clean URLs work for every
character, including on hard refresh.

## Deliberately deferred from the PRD

- **Firebase Auth / Firestore (§19–20)** — replaced by guest-first local
  persistence for this MVP, per the fixed stack decision. The data shapes in
  `lib/types.ts` mirror the PRD collections so a Firestore port is mechanical.
- **Report message / block user (§24)** — Report character is implemented
  (stored locally); per-message report and blocking need accounts/moderation.
- **Edit user message (§9)** — Regenerate and Continue are in; inline message
  editing is not.
- **Admin, monetization (§30–31)** — out of MVP scope by the PRD itself.
