import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Heart, Play } from "lucide-react-native";
import type { Character } from "../lib/types.ts";
import { useTheme } from "../lib/theme.tsx";
import Cover from "./Cover.tsx";

export default function CharacterCard({
  character,
  favorite,
  onToggleFavorite,
  onOpen,
  onStart,
}: {
  character: Character;
  favorite: boolean;
  onToggleFavorite: (id: string) => void;
  onOpen: (id: string) => void;
  onStart: (id: string) => void;
}) {
  const theme = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <Pressable onPress={() => onOpen(character.id)}>
        <Cover character={character} variant="card" />
      </Pressable>
      <View style={styles.body}>
        <View style={styles.head}>
          <Pressable style={styles.nameWrap} onPress={() => onOpen(character.id)}>
            <Text style={[styles.name, { color: theme.text }]} numberOfLines={1}>{character.name}</Text>
          </Pressable>
          <Pressable
            onPress={() => onToggleFavorite(character.id)}
            hitSlop={8}
            accessibilityLabel={favorite ? `Remove ${character.name} from favorites` : `Save ${character.name} to favorites`}
          >
            <Heart size={18} strokeWidth={1.5} color={favorite ? theme.accent : theme.muted} fill={favorite ? theme.accent : "none"} />
          </Pressable>
        </View>
        <Text style={[styles.desc, { color: theme.text2 }]} numberOfLines={3}>{character.description}</Text>
        <View style={styles.tags}>
          {character.personality.slice(0, 3).map((t) => (
            <View key={t} style={[styles.tag, { borderColor: theme.border }]}>
              <Text style={[styles.tagText, { color: theme.text2 }]}>{t}</Text>
            </View>
          ))}
        </View>
        <View style={styles.foot}>
          <Text style={[styles.meta, { color: theme.muted }]} numberOfLines={1}>
            {character.categories.join(" · ")}
          </Text>
          <Pressable
            onPress={() => onStart(character.id)}
            style={[styles.startBtn, { backgroundColor: theme.accent }]}
            accessibilityLabel={`Start story with ${character.name}`}
          >
            <Play size={14} strokeWidth={1.5} color={theme.onAccent} fill={theme.onAccent} />
            <Text style={[styles.startText, { color: theme.onAccent }]}>Start</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, gap: 8, minWidth: 0 },
  card: { borderRadius: 14, borderWidth: 1, flexDirection: "row", gap: 14, padding: 14 },
  desc: { fontSize: 13, lineHeight: 19 },
  foot: { alignItems: "center", flexDirection: "row", gap: 10, justifyContent: "space-between", marginTop: "auto" },
  head: { alignItems: "center", flexDirection: "row", gap: 8, justifyContent: "space-between" },
  meta: { flex: 1, fontSize: 12 },
  name: { fontSize: 15, fontWeight: "500" },
  nameWrap: { flex: 1 },
  startBtn: {
    alignItems: "center",
    borderRadius: 9,
    flexDirection: "row",
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  startText: { fontSize: 13, fontWeight: "500" },
  tag: { borderRadius: 999, borderWidth: 1, paddingHorizontal: 9, paddingVertical: 3 },
  tagText: { fontSize: 11 },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
});
