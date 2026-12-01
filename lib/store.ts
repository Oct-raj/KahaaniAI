"use client";
import type { Character, Conversation, StoreShape } from "./types";
import { CHARACTERS } from "./data";

const KEY = "kahaani-ai-v1";

export const DEFAULT_STORE: StoreShape = {
  profile: { name: "", language: "auto", theme: "dark" },
  favorites: [],
  conversations: {},
  customCharacters: [],
  reports: [],
};

export function loadStore(): StoreShape {
  if (typeof window === "undefined") return DEFAULT_STORE;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return DEFAULT_STORE;
    const parsed = JSON.parse(raw) as Partial<StoreShape>;
    return {
      ...DEFAULT_STORE,
      ...parsed,
      profile: { ...DEFAULT_STORE.profile, ...(parsed.profile ?? {}) },
      favorites: parsed.favorites ?? [],
      conversations: parsed.conversations ?? {},
      customCharacters: parsed.customCharacters ?? [],
      reports: parsed.reports ?? [],
    };
  } catch {
    return DEFAULT_STORE;
  }
}

export function saveStore(store: StoreShape): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(store));
  } catch {
    // storage full / unavailable — app keeps working in-memory
  }
}

export function clearAllData(): void {
  if (typeof window !== "undefined") window.localStorage.removeItem(KEY);
}

export function allCharacters(store: StoreShape): Character[] {
  const custom = store.customCharacters.filter((c) => !c.draft);
  const draftsAndCustom = store.customCharacters;
  void draftsAndCustom;
  return [...CHARACTERS, ...custom];
}

export function findCharacter(store: StoreShape, id: string): Character | undefined {
  return allCharacters(store).find((c) => c.id === id) ??
    store.customCharacters.find((c) => c.id === id);
}

export function recentConversations(store: StoreShape): Conversation[] {
  return Object.values(store.conversations).sort((a, b) => b.updatedAt - a.updatedAt);
}

export function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
