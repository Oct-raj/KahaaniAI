import { Suspense } from "react";
import { CHARACTERS } from "@/lib/data";
import { CUSTOM_SENTINEL } from "@/lib/mode";
import CharacterProfileClient from "./profile-client";

// Static params for the 9 seed characters, plus one "play" sentinel page.
// The seed params are required by the GitHub Pages static export
// (output: "export" cannot render unknown dynamic params on a server).
// The sentinel page exists so characters created on the device stay
// reachable in static mode: their links carry the real id as ?c=<id>
// (see characterPath in lib/mode.ts) and the client resolves it at
// runtime. In a normal server build the seed pages are prerendered, any
// other id is still rendered on demand (dynamicParams stays at its
// default, true), and the sentinel is simply one more prerendered page
// that normal navigation never links to.
export function generateStaticParams() {
  return [
    ...CHARACTERS.map((c) => ({ id: c.id })),
    { id: CUSTOM_SENTINEL },
  ];
}

export default function CharacterProfilePage() {
  return (
    <Suspense fallback={<div className="skeleton" style={{ minHeight: 240 }} />}>
      <CharacterProfileClient />
    </Suspense>
  );
}
