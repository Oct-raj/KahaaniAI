// Build-mode flag. NEXT_PUBLIC_STATIC_EXPORT=1 is set only for the GitHub
// Pages build (see next.config.ts). In static mode there is no server, so
// the client calls the local story engine directly and never fetches
// /api/chat or /api/status. In a normal (server) build this is false and
// the API routes are used exactly as before. The value is inlined by Next
// at build time, so each build is one mode or the other — never mixed.
export const STATIC_MODE = process.env.NEXT_PUBLIC_STATIC_EXPORT === "1";

import { CHARACTERS } from "./data";

const SEED_IDS = new Set(CHARACTERS.map((c) => c.id));

// Static-export routing for characters that are not prerendered.
// A static export can only serve pages generated at build time — the 9
// seed characters get real /character/<id> and /chat/<id> pages, but a
// character created on the device has an id nobody could prerender, and
// its clean URL is a 404 on a static host (hard load AND in-app navigation:
// the router has no payload for it and falls back to a full page load).
// So in static mode, links to non-seed characters go through one extra
// prerendered "play" page and carry the real id in the query string; the
// profile/chat clients resolve that id at runtime (see the page files).
// In a server build these helpers return the normal clean URLs, unchanged.
export const CUSTOM_SENTINEL = "play";

export function characterPath(id: string): string {
  return STATIC_MODE && !SEED_IDS.has(id)
    ? `/character/${CUSTOM_SENTINEL}?c=${encodeURIComponent(id)}`
    : `/character/${id}`;
}

export function chatPath(id: string): string {
  return STATIC_MODE && !SEED_IDS.has(id)
    ? `/chat/${CUSTOM_SENTINEL}?c=${encodeURIComponent(id)}`
    : `/chat/${id}`;
}
