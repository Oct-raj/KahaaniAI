import { NextResponse } from "next/server";

// Safe status only — reports whether a server AI key exists, never the key.
export async function GET() {
  return NextResponse.json({
    aiConfigured: Boolean(process.env.AI_API_KEY),
    engine: process.env.AI_API_KEY ? "server-ai" : "local",
    model: process.env.AI_API_KEY ? (process.env.AI_MODEL ?? "gpt-4o-mini") : null,
  });
}
