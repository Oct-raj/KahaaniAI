export type Language = "en" | "hi" | "hinglish";
export type LanguagePref = Language | "auto";
export type Visibility = "private" | "unlisted" | "public";
export type Importance = "low" | "medium" | "high" | "critical";

export interface Chapter {
  title: string;
  scene: string;
  beat: string;
}

export interface Character {
  id: string;
  name: string;
  description: string;
  tagline: string;
  categories: string[];
  personality: string[];
  speakingStyle: string;
  likes: string[];
  dislikes: string[];
  fears: string[];
  goals: string[];
  setting: string;
  background: string;
  relationshipWithUser: string;
  firstMessage: string;
  language: LanguagePref;
  coverColor: string;
  creatorName: string;
  createdAt: number; // epoch ms; larger = newer
  popularity: number; // for Trending / Popular sorts
  chapters: Chapter[];
  custom?: boolean;
  visibility?: Visibility;
  draft?: boolean;
  ageCategory?: string;
  gender?: string;
}

export interface Relationship {
  trust: number;
  friendship: number;
  romance: number;
  anger: number;
  respect: number;
}

export interface Memory {
  id: string;
  text: string;
  category: "user" | "story" | "relationship";
  importance: Importance;
  createdAt: number;
}

export interface Message {
  id: string;
  sender: "user" | "character";
  text: string;
  timestamp: number;
}

export interface Conversation {
  id: string;
  characterId: string;
  messages: Message[];
  relationship: Relationship;
  memories: Memory[];
  chapter: number; // 1-based index into character.chapters
  createdAt: number;
  updatedAt: number;
}

export interface Profile {
  name: string;
  language: LanguagePref;
  theme: "dark" | "light";
}

export interface StoreShape {
  profile: Profile;
  favorites: string[];
  conversations: Record<string, Conversation>; // keyed by characterId
  customCharacters: Character[];
  reports: string[];
}

export interface EngineResult {
  reply: string;
  suggestions: string[];
  relationship: Relationship;
  relationshipDelta: Partial<Relationship>;
  newMemories: Memory[];
  chapter: number;
  chapterAdvanced: boolean;
  language: Language;
}
