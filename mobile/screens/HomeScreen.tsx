import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { ArrowRight, Search } from "lucide-react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { CompositeScreenProps } from "@react-navigation/native";
import type { BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import { useStore } from "../lib/useStore.tsx";
import { useTheme } from "../lib/theme.tsx";
import { allCharacters, findCharacter, recentConversations } from "../lib/store.ts";
import { CATEGORIES } from "../lib/data.ts";
import type { RootStackParamList, TabParamList } from "../lib/nav.ts";
import CharacterCard from "../components/CharacterCard.tsx";
import Cover from "../components/Cover.tsx";
import { Chip, Meta, SectionTitle } from "../components/common.tsx";

type Props = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, "Home">,
  NativeStackScreenProps<RootStackParamList>
>;

export default function HomeScreen({ navigation }: Props) {
  const theme = useTheme();
  const [store, update, ready] = useStore();
  const chars = allCharacters(store);
  const toggleFav = (id: string) =>
    update((s) => ({ ...s, favorites: s.favorites.includes(id) ? s.favorites.filter((f) => f !== id) : [...s.favorites, id] }));
  const open = (id: string) => navigation.navigate("CharacterProfile", { characterId: id });
  const start = (id: string) => navigation.navigate("Chat", { characterId: id });

  const recent = recentConversations(store);
  const recentChars = [...new Map(recent.map((c) => [c.characterId, c])).values()]
    .map((c) => findCharacter(store, c.characterId))
    .filter((c) => c !== undefined);
  const trending = [...chars].sort((a, b) => b.popularity - a.popularity).slice(0, 6);
  const newest = [...chars].sort((a, b) => b.createdAt - a.createdAt).slice(0, 6);
  const name = store.profile.name.trim();

  return (
    <ScrollView style={{ backgroundColor: theme.bg }} contentContainerStyle={styles.content}>
      <View style={styles.head}>
        <View style={styles.headText}>
          <Text style={[styles.title, { color: theme.text, fontFamily: theme.serif }]}>
            {name ? `Your stories, ${name}` : "Stories that answer back"}
          </Text>
          <Text style={[styles.sub, { color: theme.text2 }]}>
            Pick a character, start a chapter, and say things the story will remember — in English, Hindi or Hinglish.
          </Text>
        </View>
        <Pressable
          onPress={() => navigation.navigate("Tabs", { screen: "Discover" })}
          style={[styles.searchBtn, { backgroundColor: theme.raised, borderColor: theme.border }]}
          accessibilityLabel="Search characters"
        >
          <Search size={18} strokeWidth={1.5} color={theme.text} />
        </Pressable>
      </View>

      {!ready ? (
        <View style={[styles.skeleton, { backgroundColor: theme.surface }]} />
      ) : (
        <>
          {recent.length > 0 && (
            <View style={styles.section}>
              <SectionTitle>Continue story</SectionTitle>
              <View style={styles.list}>
                {recent.slice(0, 3).map((conv) => {
                  const c = findCharacter(store, conv.characterId);
                  if (!c) return null;
                  const last = conv.messages[conv.messages.length - 1];
                  return (
                    <View key={conv.id} style={[styles.row, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                      <Pressable onPress={() => open(c.id)}>
                        <Cover character={c} variant="row" />
                      </Pressable>
                      <View style={styles.rowMain}>
                        <Text style={[styles.rowName, { color: theme.text }]} numberOfLines={1}>Continue with {c.name}</Text>
                        <Text style={[styles.rowLast, { color: theme.text2 }]} numberOfLines={1}>{last ? last.text : c.firstMessage}</Text>
                        <Meta>Chapter {conv.chapter} · Trust {conv.relationship.trust} · Friendship {conv.relationship.friendship}</Meta>
                      </View>
                      <Pressable
                        onPress={() => start(c.id)}
                        style={[styles.continueBtn, { backgroundColor: theme.accent }]}
                        accessibilityLabel={`Continue story with ${c.name}`}
                      >
                        <Text style={[styles.continueText, { color: theme.onAccent }]}>Continue</Text>
                        <ArrowRight size={14} strokeWidth={1.5} color={theme.onAccent} />
                      </Pressable>
                    </View>
                  );
                })}
              </View>
            </View>
          )}

          <View style={styles.section}>
            <SectionTitle>Categories</SectionTitle>
            <View style={styles.chips}>
              {CATEGORIES.map((cat) => (
                <Chip key={cat} label={cat} onPress={() => navigation.navigate("Tabs", { screen: "Discover", params: { category: cat } })} />
              ))}
            </View>
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHead}>
              <SectionTitle>Trending characters</SectionTitle>
              <Pressable onPress={() => navigation.navigate("Tabs", { screen: "Discover", params: { sort: "trending" } })}>
                <Text style={[styles.seeAll, { color: theme.accent }]}>See all</Text>
              </Pressable>
            </View>
            <View style={styles.list}>
              {trending.map((c) => (
                <CharacterCard key={c.id} character={c} favorite={store.favorites.includes(c.id)} onToggleFavorite={toggleFav} onOpen={open} onStart={start} />
              ))}
            </View>
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHead}>
              <SectionTitle>New characters</SectionTitle>
              <Pressable onPress={() => navigation.navigate("Tabs", { screen: "Discover", params: { sort: "new" } })}>
                <Text style={[styles.seeAll, { color: theme.accent }]}>See all</Text>
              </Pressable>
            </View>
            <View style={styles.list}>
              {newest.map((c) => (
                <CharacterCard key={c.id} character={c} favorite={store.favorites.includes(c.id)} onToggleFavorite={toggleFav} onOpen={open} onStart={start} />
              ))}
            </View>
          </View>

          {recentChars.length > 0 && (
            <View style={styles.section}>
              <SectionTitle>Recently used</SectionTitle>
              <View style={styles.chips}>
                {recentChars.map((c) => (
                  <Chip key={c.id} label={c.name} onPress={() => open(c.id)} />
                ))}
              </View>
            </View>
          )}
        </>
      )}
      <Text style={[styles.footer, { color: theme.muted }]}>
        Guest mode — your stories are saved on this device. Sign-in is coming soon.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: "row", flexWrap: "wrap" },
  content: { padding: 20, paddingBottom: 32 },
  continueBtn: {
    alignItems: "center",
    borderRadius: 9,
    flexDirection: "row",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  continueText: { fontSize: 13, fontWeight: "500" },
  footer: { fontSize: 12, marginTop: 8, textAlign: "center" },
  head: { flexDirection: "row", gap: 12, marginBottom: 24 },
  headText: { flex: 1 },
  list: { gap: 12 },
  row: {
    alignItems: "center",
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    gap: 12,
    padding: 12,
  },
  rowLast: { fontSize: 13 },
  rowMain: { flex: 1, gap: 3, minWidth: 0 },
  rowName: { fontSize: 14, fontWeight: "500" },
  searchBtn: {
    alignItems: "center",
    borderRadius: 9,
    borderWidth: 1,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  section: { marginBottom: 28 },
  sectionHead: { alignItems: "baseline", flexDirection: "row", justifyContent: "space-between" },
  seeAll: { fontSize: 13, fontWeight: "500" },
  skeleton: { borderRadius: 14, height: 180 },
  sub: { fontSize: 14, lineHeight: 20, marginTop: 8 },
  title: { fontSize: 26, fontWeight: "500", lineHeight: 32 },
});
