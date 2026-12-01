import React, { useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Flag, Heart, Play } from "lucide-react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useStore } from "../lib/useStore.tsx";
import { useTheme } from "../lib/theme.tsx";
import { findCharacter } from "../lib/store.ts";
import type { RootStackParamList } from "../lib/nav.ts";
import Cover from "../components/Cover.tsx";
import ChapterThread from "../components/ChapterThread.tsx";
import { Btn, EmptyState, Meta, SectionTitle } from "../components/common.tsx";

type Props = NativeStackScreenProps<RootStackParamList, "CharacterProfile">;

export default function CharacterProfileScreen({ navigation, route }: Props) {
  const theme = useTheme();
  const [store, update, ready] = useStore();
  const [reported, setReported] = useState(false);
  const character = ready ? findCharacter(store, route.params.characterId) : undefined;

  if (!ready) {
    return (
      <View style={[styles.screen, { backgroundColor: theme.bg }]}>
        <View style={[styles.skeleton, { backgroundColor: theme.surface }]} />
      </View>
    );
  }
  if (!character) {
    return (
      <View style={[styles.screen, { backgroundColor: theme.bg }]}>
        <EmptyState
          title="Character not found"
          body="This character may have been deleted, or the link is wrong."
          actionLabel="Back to Discover"
          onAction={() => navigation.navigate("Tabs", { screen: "Discover" })}
        />
      </View>
    );
  }

  const favorite = store.favorites.includes(character.id);
  const conv = store.conversations[character.id];
  const firstName = character.name.split(" ")[0];

  const report = () => {
    Alert.alert(
      `Report ${character.name}?`,
      "Reports are stored on this device in this MVP.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Report",
          style: "destructive",
          onPress: () => {
            update((s) => ({ ...s, reports: [...s.reports, character.id] }));
            setReported(true);
          },
        },
      ],
    );
  };

  const rows: [string, string][] = [
    ["Story introduction", character.background],
    ["Setting", character.setting],
    ["Your relationship", character.relationshipWithUser],
    ["Speaking style", character.speakingStyle],
    ["Likes", character.likes.join(", ")],
    ["Dislikes", character.dislikes.join(", ")],
    ["Genre", character.categories.join(", ")],
    ["Language", character.language === "auto" ? "Auto — matches yours" : character.language],
    ["Created by", character.creatorName],
  ];

  return (
    <ScrollView style={{ backgroundColor: theme.bg }} contentContainerStyle={styles.content}>
      <View style={styles.coverWrap}>
        <Cover character={character} variant="large" />
      </View>
      <Text style={[styles.title, { color: theme.text, fontFamily: theme.serif }]}>{character.name}</Text>
      <Text style={[styles.tagline, { color: theme.accent }]}>{character.tagline}</Text>
      <Text style={[styles.desc, { color: theme.text2 }]}>{character.description}</Text>

      <View style={styles.tags}>
        {character.personality.map((t) => (
          <View key={t} style={[styles.tag, { borderColor: theme.border, backgroundColor: theme.surface }]}>
            <Text style={[styles.tagText, { color: theme.text2 }]}>{t}</Text>
          </View>
        ))}
      </View>

      <View style={styles.actions}>
        <Pressable
          onPress={() => navigation.navigate("Chat", { characterId: character.id })}
          style={[styles.primaryBtn, { backgroundColor: theme.accent }]}
        >
          <Play size={18} strokeWidth={1.5} color={theme.onAccent} fill={theme.onAccent} />
          <Text style={[styles.primaryText, { color: theme.onAccent }]}>{conv ? "Continue story" : "Start story"}</Text>
        </Pressable>
        <Pressable
          onPress={() => update((s) => ({ ...s, favorites: favorite ? s.favorites.filter((f) => f !== character.id) : [...s.favorites, character.id] }))}
          style={[styles.secondaryBtn, { backgroundColor: theme.raised, borderColor: theme.border }]}
        >
          <Heart size={18} strokeWidth={1.5} color={theme.text} fill={favorite ? theme.text : "none"} />
          <Text style={[styles.secondaryText, { color: theme.text }]}>{favorite ? "Saved" : "Save"}</Text>
        </Pressable>
        <Pressable onPress={report} disabled={reported} style={styles.ghostBtn}>
          <Flag size={18} strokeWidth={1.5} color={reported ? theme.muted : theme.text2} />
          <Text style={[styles.secondaryText, { color: reported ? theme.muted : theme.text2 }]}>{reported ? "Reported" : "Report"}</Text>
        </Pressable>
      </View>

      <View style={styles.kvList}>
        {rows.map(([k, v]) => (
          <View key={k} style={styles.kv}>
            <Text style={[styles.kvKey, { color: theme.muted }]}>{k}</Text>
            <Text style={[styles.kvVal, { color: theme.text }]}>{v}</Text>
          </View>
        ))}
      </View>

      <View style={styles.section}>
        <SectionTitle>Chapters</SectionTitle>
        <ChapterThread character={character} current={conv?.chapter ?? 1} />
        <View style={[styles.chapterList, { borderColor: theme.border, backgroundColor: theme.surface }]}>
          {character.chapters.map((c, i) => (
            <View key={c.title} style={[styles.chapterRow, i > 0 && { borderTopColor: theme.border, borderTopWidth: 1 }]}>
              <Text style={[styles.chapterText, { color: theme.text }]} numberOfLines={2}>
                {i + 1}. {c.title} — <Text style={{ color: theme.text2 }}>{c.scene}</Text>
              </Text>
              <Meta>{conv && conv.chapter > i + 1 ? "done" : conv && conv.chapter === i + 1 ? "current" : ""}</Meta>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <SectionTitle>First message</SectionTitle>
        <View style={[styles.notice, { borderColor: theme.border, backgroundColor: theme.surface }]}>
          <Text style={[styles.noticeText, { color: theme.text2 }]}>
            {firstName}: {character.firstMessage}
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  actions: { alignItems: "center", flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 16 },
  chapterList: { borderRadius: 14, borderWidth: 1, marginTop: 12, paddingHorizontal: 14 },
  chapterRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
    justifyContent: "space-between",
    paddingVertical: 10,
  },
  chapterText: { flex: 1, fontSize: 13, lineHeight: 18 },
  content: { padding: 20, paddingBottom: 32 },
  coverWrap: { alignSelf: "center", marginBottom: 20, width: 168 },
  desc: { fontSize: 15, lineHeight: 22, marginTop: 10 },
  ghostBtn: { alignItems: "center", flexDirection: "row", gap: 6, paddingHorizontal: 8, paddingVertical: 10 },
  kv: { marginTop: 12 },
  kvKey: { fontSize: 12, marginBottom: 2 },
  kvList: { marginTop: 8 },
  kvVal: { fontSize: 14, lineHeight: 20 },
  notice: { borderRadius: 14, borderWidth: 1, padding: 14 },
  noticeText: { fontSize: 14, fontStyle: "italic", lineHeight: 20 },
  primaryBtn: {
    alignItems: "center",
    borderRadius: 9,
    flexDirection: "row",
    gap: 7,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  primaryText: { fontSize: 15, fontWeight: "500" },
  screen: { flex: 1, padding: 20 },
  secondaryBtn: {
    alignItems: "center",
    borderRadius: 9,
    borderWidth: 1,
    flexDirection: "row",
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  secondaryText: { fontSize: 14, fontWeight: "500" },
  section: { marginTop: 28 },
  skeleton: { borderRadius: 14, height: 240 },
  tag: { borderRadius: 999, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 4 },
  tagText: { fontSize: 12 },
  tagline: { fontSize: 14, fontWeight: "500", marginTop: 6 },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 14 },
  title: { fontSize: 28, fontWeight: "500", lineHeight: 34 },
});
