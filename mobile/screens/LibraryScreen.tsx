import React, { useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Trash2 } from "lucide-react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { CompositeScreenProps } from "@react-navigation/native";
import type { BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import { useStore } from "../lib/useStore.tsx";
import { useTheme } from "../lib/theme.tsx";
import { allCharacters, findCharacter, recentConversations } from "../lib/store.ts";
import type { Conversation } from "../lib/types.ts";
import type { RootStackParamList, TabParamList } from "../lib/nav.ts";
import CharacterCard from "../components/CharacterCard.tsx";
import Cover from "../components/Cover.tsx";
import { Chip, EmptyState, Meta } from "../components/common.tsx";

type Tab = "active" | "favorites" | "created" | "history";
type Props = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, "Library">,
  NativeStackScreenProps<RootStackParamList>
>;

export default function LibraryScreen({ navigation }: Props) {
  const theme = useTheme();
  const [store, update, ready] = useStore();
  const [tab, setTab] = useState<Tab>("active");
  const toggleFav = (id: string) =>
    update((s) => ({ ...s, favorites: s.favorites.includes(id) ? s.favorites.filter((f) => f !== id) : [...s.favorites, id] }));
  const open = (id: string) => navigation.navigate("CharacterProfile", { characterId: id });
  const start = (id: string) => navigation.navigate("Chat", { characterId: id });

  const convs = recentConversations(store);
  const favorites = allCharacters(store).filter((c) => store.favorites.includes(c.id));
  const created = store.customCharacters;

  const deleteConversation = (characterId: string, name: string) => {
    Alert.alert("Delete conversation", `Delete your conversation with ${name}? This cannot be undone.`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => update((s) => {
          const next = { ...s.conversations };
          delete next[characterId];
          return { ...s, conversations: next };
        }),
      },
    ]);
  };
  const deleteCharacter = (id: string, name: string) => {
    Alert.alert("Delete character", `Delete your character ${name} and its conversation?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => update((s) => {
          const next = { ...s.conversations };
          delete next[id];
          return { ...s, customCharacters: s.customCharacters.filter((c) => c.id !== id), conversations: next, favorites: s.favorites.filter((f) => f !== id) };
        }),
      },
    ]);
  };

  const convRows = (list: Conversation[]) => (
    list.length === 0 ? (
      <EmptyState
        title="Nothing here yet"
        body="Start a story and it will wait for you here."
        actionLabel="Discover characters"
        onAction={() => navigation.navigate("Tabs", { screen: "Discover" })}
      />
    ) : (
      <View style={styles.list}>
        {list.map((conv) => {
          const c = findCharacter(store, conv.characterId);
          if (!c) return null;
          const last = conv.messages[conv.messages.length - 1];
          return (
            <View key={conv.id} style={[styles.row, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Pressable onPress={() => open(c.id)}>
                <Cover character={c} variant="row" />
              </Pressable>
              <View style={styles.rowMain}>
                <Text style={[styles.rowName, { color: theme.text }]} numberOfLines={1}>{c.name}</Text>
                <Text style={[styles.rowLast, { color: theme.text2 }]} numberOfLines={1}>{last?.text}</Text>
                <Meta>
                  Chapter {conv.chapter} of {c.chapters.length} · {conv.messages.length} messages · {new Date(conv.updatedAt).toLocaleDateString()}
                </Meta>
              </View>
              <Pressable onPress={() => start(c.id)} style={[styles.openBtn, { backgroundColor: theme.accent }]}>
                <Text style={[styles.openText, { color: theme.onAccent }]}>Open</Text>
              </Pressable>
              <Pressable onPress={() => deleteConversation(c.id, c.name)} hitSlop={8} accessibilityLabel={`Delete conversation with ${c.name}`}>
                <Trash2 size={18} strokeWidth={1.5} color={theme.muted} />
              </Pressable>
            </View>
          );
        })}
      </View>
    )
  );

  return (
    <ScrollView style={{ backgroundColor: theme.bg }} contentContainerStyle={styles.content}>
      <Text style={[styles.title, { color: theme.text, fontFamily: theme.serif }]}>Library</Text>
      <Text style={[styles.sub, { color: theme.text2 }]}>
        Your active stories, favorites, creations and history — all on this device.
      </Text>

      <View style={styles.tabs}>
        {([["active", "Active stories"], ["favorites", "Favorites"], ["created", "Created"], ["history", "History"]] as [Tab, string][]).map(([key, label]) => (
          <Chip key={key} label={label} active={tab === key} onPress={() => setTab(key)} />
        ))}
      </View>

      {!ready ? (
        <View style={[styles.skeleton, { backgroundColor: theme.surface }]} />
      ) : tab === "active" ? (
        convRows(convs.filter((c) => c.messages.length > 1))
      ) : tab === "history" ? (
        convRows(convs)
      ) : tab === "favorites" ? (
        favorites.length === 0 ? (
          <EmptyState
            title="No favorites yet"
            body="Tap the heart on any character to keep them here."
            actionLabel="Discover characters"
            onAction={() => navigation.navigate("Tabs", { screen: "Discover" })}
          />
        ) : (
          <View style={styles.list}>
            {favorites.map((c) => (
              <CharacterCard key={c.id} character={c} favorite onToggleFavorite={toggleFav} onOpen={open} onStart={start} />
            ))}
          </View>
        )
      ) : created.length === 0 ? (
        <EmptyState
          title="No characters created yet"
          body="Your drafts and published characters will live here."
          actionLabel="Create a character"
          onAction={() => navigation.navigate("Tabs", { screen: "Create" })}
        />
      ) : (
        <View style={styles.list}>
          {created.map((c) => (
            <View key={c.id} style={[styles.row, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Cover character={c} variant="row" />
              <View style={styles.rowMain}>
                <Text style={[styles.rowName, { color: theme.text }]} numberOfLines={1}>{c.name}{c.draft ? " (draft)" : ""}</Text>
                <Text style={[styles.rowLast, { color: theme.text2 }]} numberOfLines={1}>{c.description || c.tagline}</Text>
                <Meta>{c.visibility ?? "public"} · {c.categories.join(", ")}</Meta>
              </View>
              {!c.draft && (
                <Pressable onPress={() => start(c.id)} style={[styles.openBtn, { backgroundColor: theme.accent }]}>
                  <Text style={[styles.openText, { color: theme.onAccent }]}>Chat</Text>
                </Pressable>
              )}
              <Pressable onPress={() => deleteCharacter(c.id, c.name)} hitSlop={8} accessibilityLabel={`Delete character ${c.name}`}>
                <Trash2 size={18} strokeWidth={1.5} color={theme.muted} />
              </Pressable>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, paddingBottom: 32 },
  list: { gap: 12 },
  openBtn: { borderRadius: 9, paddingHorizontal: 11, paddingVertical: 7 },
  openText: { fontSize: 13, fontWeight: "500" },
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
  skeleton: { borderRadius: 14, height: 180 },
  sub: { fontSize: 14, lineHeight: 20, marginTop: 8 },
  tabs: { flexDirection: "row", flexWrap: "wrap", marginTop: 18 },
  title: { fontSize: 26, fontWeight: "500", lineHeight: 32 },
});
