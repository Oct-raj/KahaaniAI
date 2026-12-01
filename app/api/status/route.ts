import { NextResponse } from "next/server";

// Required so the GitHub Pages static-export build (output: "export") can
// include this route: it is emitted as a static JSON file there. The client
// does not fetch it in static mode (see lib/mode.ts). On a server this
// reports build-time configuration; AI env vars are set before building in
// every supported deploy flow (Vercel sets env before build), so the value
// is the same one a per-request check would return.
export const dynamic = "force-static";

// Safe status only — reports whether a server AI key exists, never the key.
export async function GET() {
  return NextResponse.json({
    aiConfigured: Boolean(process.env.AI_API_KEY),
    engine: process.env.AI_API_KEY ? "server-ai" : "local",
    model: process.env.AI_API_KEY ? (process.env.AI_MODEL ?? "gpt-4o-mini") : null,
  });
}
