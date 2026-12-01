import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Character, Conversation, StoreShape } from "./types.ts";
import { CHARACTERS } from "./data.ts";

// Same store shape and helpers as the web app (lib/store.ts there), with
// localStorage replaced by AsyncStorage. State lives in an in-memory cache
// after init; every mutation persists the whole shape, exactly like web.

const KEY = "kahaani-ai-v1";

export const DEFAULT_STORE: StoreShape = {
  profile: { name: "", language: "auto", theme: "dark" },
  favorites: [],
  conversations: {},
  customCharacters: [],
  reports: [],
};

function normalize(parsed: Partial<StoreShape>): StoreShape {
  return {
    ...DEFAULT_STORE,
    ...parsed,
    profile: { ...DEFAULT_STORE.profile, ...(parsed.profile ?? {}) },
    favorites: parsed.favorites ?? [],
    conversations: parsed.conversations ?? {},
    customCharacters: parsed.customCharacters ?? [],
    reports: parsed.reports ?? [],
  };
}

export async function loadStore(): Promise<StoreShape> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return DEFAULT_STORE;
    return normalize(JSON.parse(raw) as Partial<StoreShape>);
  } catch {
    return DEFAULT_STORE;
  }
}

export function saveStore(store: StoreShape): void {
  // Fire-and-forget, mirroring the web store: the in-memory state is the
  // source of truth for the session; AsyncStorage is the durable copy.
  AsyncStorage.setItem(KEY, JSON.stringify(store)).catch(() => {
    // storage unavailable — app keeps working in-memory
  });
}

export async function clearAllData(): Promise<void> {
  try {
    await AsyncStorage.removeItem(KEY);
  } catch {
    // nothing else to do — in-memory reset happens in the provider
  }
}

export function allCharacters(store: StoreShape): Character[] {
  const custom = store.customCharacters.filter((c) => !c.draft);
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
