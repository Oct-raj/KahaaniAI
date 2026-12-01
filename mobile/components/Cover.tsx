import React from "react";
import { StyleSheet, Text, View } from "react-native";
import type { Character } from "../lib/types.ts";
import { useTheme } from "../lib/theme.tsx";

// Book-cover tile built in code (unslop moment, same as web): solid muted
// cloth colour, spine strip, monogram initial, serif title type.
// No photos, no emoji. Variants mirror the web sizes:
//  - "card"  92pt wide, in character cards
//  - "row"   44pt wide, in continue / library rows
//  - "mini"  40pt wide, in the chat header
//  - "large" full width, profile hero and create preview

export type CoverVariant = "card" | "row" | "mini" | "large";

const WIDTHS: Record<CoverVariant, number | undefined> = {
  card: 92,
  row: 44,
  mini: 40,
  large: undefined,
};

export default function Cover({ character, variant = "card" }: { character: Character; variant?: CoverVariant }) {
  const theme = useTheme();
  const v = variant;
  return (
    <View
      style={[
        styles.cover,
        {
          backgroundColor: character.coverColor,
          width: WIDTHS[v],
          paddingLeft: v === "large" ? 26 : v === "card" ? 18 : 13,
          paddingRight: v === "large" ? 16 : 8,
          paddingVertical: v === "large" ? 18 : v === "card" ? 10 : 5,
        },
      ]}
    >
      <View style={styles.spine} />
      <Text style={[styles.initial, { color: theme.coverText, fontFamily: theme.serif, fontSize: v === "large" ? 72 : v === "card" ? 26 : v === "row" ? 17 : 16 }]}>
        {character.name.charAt(0)}
      </Text>
      {v !== "row" && v !== "mini" && (
        <>
          <Text style={[styles.name, { color: theme.coverText, fontFamily: theme.serif, fontSize: v === "large" ? 28 : 13 }]} numberOfLines={2}>
            {character.name}
          </Text>
          {v === "large" && (
            <>
              <Text style={[styles.tag, { color: theme.coverText }]} numberOfLines={3}>{character.tagline}</Text>
              <View style={styles.rule} />
              <Text style={[styles.author, { color: theme.coverText }]}>a KahaaniAI story</Text>
            </>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  author: { fontSize: 11, marginTop: 8, opacity: 0.7 },
  cover: {
    aspectRatio: 3 / 4,
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 12,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 12,
    flexDirection: "column",
    overflow: "hidden",
    position: "relative",
  },
  initial: { lineHeight: undefined, opacity: 0.92 },
  name: { fontWeight: "500", lineHeight: 18, marginTop: "auto" },
  rule: { backgroundColor: "rgba(243,234,217,0.55)", height: 1, marginTop: 12, width: 32 },
  spine: {
    backgroundColor: "rgba(0,0,0,0.28)",
    borderRightColor: "rgba(255,255,255,0.14)",
    borderRightWidth: 1,
    bottom: 0,
    left: 0,
    position: "absolute",
    top: 0,
    width: 10,
  },
  tag: { fontSize: 12, lineHeight: 17, marginTop: 6, opacity: 0.82 },
});
