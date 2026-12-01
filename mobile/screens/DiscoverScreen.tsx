import React, { useEffect, useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Search } from "lucide-react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { CompositeScreenProps } from "@react-navigation/native";
import type { BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import { useStore } from "../lib/useStore.tsx";
import { useTheme } from "../lib/theme.tsx";
import { allCharacters } from "../lib/store.ts";
import { CATEGORIES } from "../lib/data.ts";
import type { RootStackParamList, TabParamList } from "../lib/nav.ts";
import CharacterCard from "../components/CharacterCard.tsx";
import { Chip, EmptyState } from "../components/common.tsx";

type Sort = "trending" | "new" | "popular";
type Props = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, "Discover">,
  NativeStackScreenProps<RootStackParamList>
>;

export default function DiscoverScreen({ navigation, route }: Props) {
  const theme = useTheme();
  const [store, update, ready] = useStore();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>(route.params?.category ?? "All");
  const [sort, setSort] = useState<Sort>(route.params?.sort ?? "trending");

  // Home chips and "See all" links arrive as tab params — pick them up
  // whenever they change, mirroring the web ?category= / ?sort= params.
  useEffect(() => {
    if (route.params?.category) setCategory(route.params.category);
    if (route.params?.sort) setSort(route.params.sort);
  }, [route.params?.category, route.params?.sort]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = allCharacters(store).filter((c) => c.visibility !== "private" || c.custom);
    if (category !== "All") list = list.filter((c) => c.categories.includes(category));
    if (q) {
      list = list.filter((c) =>
        [c.name, c.description, c.tagline, c.categories.join(" "), c.personality.join(" ")]
          .join(" ").toLowerCase().includes(q));
    }
    if (sort === "new") list = [...list].sort((a, b) => b.createdAt - a.createdAt);
    else list = [...list].sort((a, b) => b.popularity - a.popularity);
    return list;
  }, [store, query, category, sort]);

  const toggleFav = (id: string) =>
    update((s) => ({ ...s, favorites: s.favorites.includes(id) ? s.favorites.filter((f) => f !== id) : [...s.favorites, id] }));
  const open = (id: string) => navigation.navigate("CharacterProfile", { characterId: id });
  const start = (id: string) => navigation.navigate("Chat", { characterId: id });

  return (
    <ScrollView style={{ backgroundColor: theme.bg }} contentContainerStyle={styles.content}>
      <Text style={[styles.title, { color: theme.text, fontFamily: theme.serif }]}>Discover</Text>
      <Text style={[styles.sub, { color: theme.text2 }]}>
        Search by name, genre or personality. Every character opens on chapter one.
      </Text>

      <View style={[styles.searchBar, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Search size={18} strokeWidth={1.5} color={theme.muted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search characters"
          placeholderTextColor={theme.muted}
          style={[styles.searchInput, { color: theme.text }]}
          accessibilityLabel="Search characters"
        />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
        <View style={styles.chips}>
          {["All", ...CATEGORIES].map((cat) => (
            <Chip key={cat} label={cat} active={category === cat} onPress={() => setCategory(cat)} />
          ))}
        </View>
      </ScrollView>

      <View style={styles.chips}>
        {(["trending", "new", "popular"] as Sort[]).map((s) => (
          <Chip
            key={s}
            label={s === "trending" ? "Trending" : s === "new" ? "New" : "Popular"}
            active={sort === s}
            onPress={() => setSort(s)}
          />
        ))}
      </View>

      <View style={{ height: 8 }} />
      {!ready ? (
        <View style={[styles.skeleton, { backgroundColor: theme.surface }]} />
      ) : results.length === 0 ? (
        <EmptyState
          title="No characters found"
          body="Try a different search or category — or create the character you were looking for."
          actionLabel="Create a character"
          onAction={() => navigation.navigate("Tabs", { screen: "Create" })}
        />
      ) : (
        <View style={styles.list}>
          {results.map((c) => (
            <CharacterCard key={c.id} character={c} favorite={store.favorites.includes(c.id)} onToggleFavorite={toggleFav} onOpen={open} onStart={start} />
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  chipScroll: { marginBottom: 4, marginTop: 16 },
  chips: { flexDirection: "row", flexWrap: "wrap" },
  content: { padding: 20, paddingBottom: 32 },
  list: { gap: 12 },
  searchBar: {
    alignItems: "center",
    borderRadius: 9,
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    marginTop: 16,
    paddingHorizontal: 12,
  },
  searchInput: { flex: 1, fontSize: 15, paddingVertical: 11 },
  skeleton: { borderRadius: 14, height: 180 },
  sub: { fontSize: 14, lineHeight: 20, marginTop: 8 },
  title: { fontSize: 26, fontWeight: "500", lineHeight: 32 },
});
