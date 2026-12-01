import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTheme } from "../lib/theme.tsx";

// Shared quiet-chrome building blocks (unslop): one chip style, one button
// family, one tag style, one empty state — same roles as the web CSS classes.

export function Chip({ label, active, onPress }: { label: string; active?: boolean; onPress?: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.chip,
        { borderColor: theme.border, backgroundColor: active ? theme.raised : theme.surface },
      ]}
    >
      <Text style={[styles.chipText, { color: active ? theme.text : theme.text2 }]}>{label}</Text>
    </Pressable>
  );
}

export function Tag({ label }: { label: string }) {
  const theme = useTheme();
  return (
    <View style={[styles.tag, { borderColor: theme.border, backgroundColor: theme.surface }]}>
      <Text style={[styles.tagText, { color: theme.text2 }]}>{label}</Text>
    </View>
  );
}

export function Btn({
  label,
  onPress,
  variant = "primary",
  disabled,
  small,
}: {
  label: string;
  onPress?: () => void;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  disabled?: boolean;
  small?: boolean;
}) {
  const theme = useTheme();
  const bg =
    variant === "primary" ? theme.accent :
    variant === "secondary" ? theme.raised :
    variant === "danger" ? "transparent" : "transparent";
  const fg =
    variant === "primary" ? theme.onAccent :
    variant === "danger" ? theme.danger : theme.text;
  const border =
    variant === "secondary" ? theme.border :
    variant === "danger" ? theme.danger : "transparent";
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={[
        styles.btn,
        small ? styles.btnSmall : null,
        { backgroundColor: bg, borderColor: border, opacity: disabled ? 0.45 : 1 },
      ]}
    >
      <Text style={[styles.btnText, small ? styles.btnTextSmall : null, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

export function SectionTitle({ children }: { children: string }) {
  const theme = useTheme();
  return <Text style={[styles.sectionTitle, { color: theme.text, fontFamily: theme.serif }]}>{children}</Text>;
}

export function EmptyState({
  title,
  body,
  actionLabel,
  onAction,
}: {
  title: string;
  body: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const theme = useTheme();
  return (
    <View style={[styles.empty, { borderColor: theme.border, backgroundColor: theme.surface }]}>
      <Text style={[styles.emptyTitle, { color: theme.text }]}>{title}</Text>
      <Text style={[styles.emptyBody, { color: theme.text2 }]}>{body}</Text>
      {actionLabel && onAction ? <Btn label={actionLabel} onPress={onAction} small /> : null}
    </View>
  );
}

export function Meta({ children }: { children: React.ReactNode }) {
  const theme = useTheme();
  return <Text style={[styles.meta, { color: theme.muted }]}>{children}</Text>;
}

const styles = StyleSheet.create({
  btn: {
    alignItems: "center",
    alignSelf: "flex-start",
    borderRadius: 9,
    borderWidth: 1,
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  btnSmall: { paddingHorizontal: 12, paddingVertical: 7 },
  btnText: { fontSize: 15, fontWeight: "500" },
  btnTextSmall: { fontSize: 13 },
  chip: {
    borderRadius: 999,
    borderWidth: 1,
    marginBottom: 8,
    marginRight: 8,
    paddingHorizontal: 13,
    paddingVertical: 7,
  },
  chipText: { fontSize: 13, fontWeight: "500" },
  empty: { borderRadius: 14, borderWidth: 1, gap: 8, padding: 20 },
  emptyBody: { fontSize: 14, lineHeight: 20 },
  emptyTitle: { fontSize: 16, fontWeight: "500" },
  meta: { fontSize: 12 },
  sectionTitle: { fontSize: 20, fontWeight: "500", marginBottom: 12 },
  tag: {
    borderRadius: 999,
    borderWidth: 1,
    marginBottom: 6,
    marginRight: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  tagText: { fontSize: 12 },
});
