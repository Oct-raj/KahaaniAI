import { Suspense } from "react";
import { CHARACTERS } from "@/lib/data";
import { CUSTOM_SENTINEL } from "@/lib/mode";
import ChatClient from "./chat-client";

// Static params for the 9 seed characters, plus one "play" sentinel page
// for characters created on the device — see app/character/[id]/page.tsx
// and chatPath in lib/mode.ts for the full explanation.
export function generateStaticParams() {
  return [
    ...CHARACTERS.map((c) => ({ characterId: c.id })),
    { characterId: CUSTOM_SENTINEL },
  ];
}

export default function ChatPage() {
  return (
    <Suspense fallback={<div className="skeleton" style={{ minHeight: 240 }} />}>
      <ChatClient />
    </Suspense>
  );
}
