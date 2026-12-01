import React from "react";
import { StyleSheet, Text, View } from "react-native";
import type { Character } from "../lib/types.ts";
import { useTheme } from "../lib/theme.tsx";

// Signature element: a thin bookmark-ribbon chapter thread.
// Used only in chat / story contexts. Same behaviour as the web component:
// a line with one node per chapter, filled up to the current chapter.
export default function ChapterThread({ character, current }: { character: Character; current: number }) {
  const theme = useTheme();
  const total = Math.max(1, character.chapters.length);
  return (
    <View style={styles.wrap} accessibilityLabel={`Chapter ${current} of ${total}: ${character.chapters[current - 1]?.title ?? ""}`}>
      <View style={styles.nodes}>
        <View style={[styles.line, { backgroundColor: theme.border }]} />
        <View
          style={[
            styles.fill,
            { backgroundColor: theme.accent, width: `${total > 1 ? ((current - 1) / (total - 1)) * 100 : 100}%` },
          ]}
        />
        {character.chapters.map((c, i) => (
          <View
            key={c.title}
            style={[
              styles.node,
              { backgroundColor: i + 1 <= current ? theme.accent : theme.raised, borderColor: theme.border },
            ]}
          />
        ))}
      </View>
      <Text style={[styles.label, { color: theme.muted }]}>
        Chapter {current} · {character.chapters[current - 1]?.title}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { height: 2, left: 0, position: "absolute", top: 5 },
  label: { fontSize: 12, marginTop: 8 },
  line: { height: 2, left: 0, position: "absolute", right: 0, top: 5 },
  node: { borderRadius: 6, borderWidth: 1, height: 12, width: 12, zIndex: 1 },
  nodes: {
    alignItems: "flex-start",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 2,
    position: "relative",
  },
  wrap: { paddingVertical: 4 },
});
