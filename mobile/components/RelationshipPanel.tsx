import React from "react";
import { StyleSheet, Text, View } from "react-native";
import type { Relationship } from "../lib/types.ts";
import { useTheme } from "../lib/theme.tsx";

const ROWS: { key: keyof Relationship; label: string }[] = [
  { key: "trust", label: "Trust" },
  { key: "friendship", label: "Friendship" },
  { key: "romance", label: "Romance" },
  { key: "anger", label: "Anger" },
  { key: "respect", label: "Respect" },
];

export default function RelationshipPanel({ relationship }: { relationship: Relationship }) {
  const theme = useTheme();
  return (
    <View style={[styles.panel, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <Text style={[styles.title, { color: theme.text }]}>Relationship</Text>
      {ROWS.map(({ key, label }) => (
        <View style={styles.row} key={key}>
          <Text style={[styles.label, { color: theme.text2 }]}>{label}</Text>
          <View style={[styles.track, { backgroundColor: theme.raised }]}>
            <View style={[styles.bar, { backgroundColor: theme.accent, width: `${relationship[key]}%` }]} />
          </View>
          <Text style={[styles.value, { color: theme.muted }]}>{relationship[key]}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { borderRadius: 3, height: 6 },
  label: { fontSize: 13, width: 84 },
  panel: { borderRadius: 14, borderWidth: 1, padding: 16 },
  row: { alignItems: "center", flexDirection: "row", gap: 10, marginTop: 8 },
  title: { fontSize: 15, fontWeight: "500" },
  track: { borderRadius: 3, flex: 1, height: 6, overflow: "hidden" },
  value: { fontSize: 12, textAlign: "right", width: 28 },
});
