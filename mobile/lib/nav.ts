import type { NavigatorScreenParams } from "@react-navigation/native";

export type TabParamList = {
  Home: undefined;
  Discover: { category?: string; sort?: "trending" | "new" | "popular" } | undefined;
  Create: undefined;
  Library: undefined;
  Profile: undefined;
};

export type RootStackParamList = {
  Tabs: NavigatorScreenParams<TabParamList>;
  CharacterProfile: { characterId: string };
  Chat: { characterId: string };
};
