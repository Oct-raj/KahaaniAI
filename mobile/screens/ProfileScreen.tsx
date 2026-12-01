import React from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Moon, Sun, Trash2 } from "lucide-react-native";
import { useStore } from "../lib/useStore.tsx";
import { useTheme } from "../lib/theme.tsx";
import { clearAllData, DEFAULT_STORE } from "../lib/store.ts";
import type { LanguagePref } from "../lib/types.ts";
import { Chip } from "../components/common.tsx";

const LANG_OPTIONS: { value: LanguagePref; label: string }[] = [
  { value: "auto", label: "Auto — match the message" },
  { value: "en", label: "English" },
  { value: "hi", label: "Hindi" },
  { value: "hinglish", label: "Hinglish" },
];

export default function ProfileScreen() {
  const theme = useTheme();
  const [store, update, ready] = useStore();
  const dark = store.profile.theme === "dark";
  const convCount = Object.keys(store.conversations).length;

  const deleteAllConversations = () => {
    Alert.alert(
      "Delete all conversations",
      "Delete all conversations? Memories and relationship progress will be lost.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => update((s) => ({ ...s, conversations: {} })),
        },
      ],
    );
  };

  const clearEverything = () => {
    Alert.alert(
      "Clear all data",
      "Clear all KahaaniAI data from this device? This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear all",
          style: "destructive",
          onPress: async () => {
            await clearAllData();
            update(() => DEFAULT_STORE);
          },
        },
      ],
    );
  };

  return (
    <ScrollView style={{ backgroundColor: theme.bg }} contentContainerStyle={styles.content}>
      <Text style={[styles.title, { color: theme.text, fontFamily: theme.serif }]}>Profile and settings</Text>
      <Text style={[styles.sub, { color: theme.text2 }]}>
        You are reading as a guest. Everything is stored only on this device.
      </Text>

      {!ready ? (
        <View style={[styles.skeleton, { backgroundColor: theme.surface }]} />
      ) : (
        <View style={{ marginTop: 20 }}>
          <View style={styles.field}>
            <Text style={[styles.label, { color: theme.text }]}>Display name</Text>
            <TextInput
              value={store.profile.name}
              onChangeText={(v) => update((s) => ({ ...s, profile: { ...s.profile, name: v } }))}
              placeholder="What should characters and the home screen call you"
              placeholderTextColor={theme.muted}
              style={[styles.input, { color: theme.text, backgroundColor: theme.surface, borderColor: theme.border }]}
            />
            <Text style={[styles.hint, { color: theme.muted }]}>
              Characters can also learn your name when you tell them in chat — try “my name is …” or “mera naam … hai”.
            </Text>
          </View>

          <View style={styles.field}>
            <Text style={[styles.label, { color: theme.text }]}>Language preference</Text>
            <View style={styles.chips}>
              {LANG_OPTIONS.map((o) => (
                <Chip
                  key={o.value}
                  label={o.label}
                  active={store.profile.language === o.value}
                  onPress={() => update((s) => ({ ...s, profile: { ...s.profile, language: o.value } }))}
                />
              ))}
            </View>
          </View>

          <View style={[styles.row, { borderBottomColor: theme.border }]}>
            <View style={styles.rowMain}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>Theme</Text>
              <Text style={[styles.meta, { color: theme.muted }]}>{dark ? "Dark — night reading" : "Light — paper in daylight"}</Text>
            </View>
            <Pressable
              onPress={() => update((s) => ({ ...s, profile: { ...s.profile, theme: dark ? "light" : "dark" } }))}
              style={[styles.toggleBtn, { backgroundColor: theme.raised, borderColor: theme.border }]}
            >
              {dark ? <Sun size={18} strokeWidth={1.5} color={theme.text} /> : <Moon size={18} strokeWidth={1.5} color={theme.text} />}
              <Text style={[styles.toggleText, { color: theme.text }]}>{dark ? "Light" : "Dark"}</Text>
            </Pressable>
          </View>

          <View style={[styles.row, { borderBottomColor: theme.border }]}>
            <View style={styles.rowMain}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>AI engine</Text>
              <Text style={[styles.meta, { color: theme.muted }]}>
                Local story engine — in the app, replies are generated on this device by the built-in engine, with the same memory and relationship rules as the web version.
              </Text>
            </View>
          </View>

          <View style={[styles.row, { borderBottomColor: theme.border }]}>
            <View style={styles.rowMain}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>Account</Text>
              <Text style={[styles.meta, { color: theme.muted }]}>
                Guest mode is on. Email and Google sign-in are coming soon — not available in this version, and nothing here pretends otherwise.
              </Text>
            </View>
          </View>

          <View style={[styles.row, { borderBottomColor: theme.border }]}>
            <View style={styles.rowMain}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>Delete all conversations</Text>
              <Text style={[styles.meta, { color: theme.muted }]}>
                {convCount} conversation{convCount === 1 ? "" : "s"} on this device. Characters and favorites stay.
              </Text>
            </View>
            <Pressable
              onPress={deleteAllConversations}
              disabled={convCount === 0}
              style={[styles.dangerBtn, { borderColor: theme.danger, opacity: convCount === 0 ? 0.45 : 1 }]}
            >
              <Trash2 size={16} strokeWidth={1.5} color={theme.danger} />
              <Text style={[styles.toggleText, { color: theme.danger }]}>Delete</Text>
            </Pressable>
          </View>

          <View style={styles.row}>
            <View style={styles.rowMain}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>Clear all data</Text>
              <Text style={[styles.meta, { color: theme.muted }]}>
                Removes your profile, favorites, conversations and created characters from this device.
              </Text>
            </View>
            <Pressable
              onPress={clearEverything}
              style={[styles.dangerBtn, { borderColor: theme.danger }]}
            >
              <Trash2 size={16} strokeWidth={1.5} color={theme.danger} />
              <Text style={[styles.toggleText, { color: theme.danger }]}>Clear all</Text>
            </Pressable>
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: "row", flexWrap: "wrap" },
  content: { padding: 20, paddingBottom: 32 },
  dangerBtn: {
    alignItems: "center",
    borderRadius: 9,
    borderWidth: 1,
    flexDirection: "row",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  field: { marginBottom: 18 },
  hint: { fontSize: 12, lineHeight: 17, marginTop: 6 },
  input: {
    borderRadius: 9,
    borderWidth: 1,
    fontSize: 15,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  label: { fontSize: 14, fontWeight: "500", marginBottom: 7 },
  meta: { fontSize: 12, lineHeight: 17, marginTop: 3 },
  row: {
    alignItems: "center",
    borderBottomWidth: 1,
    flexDirection: "row",
    gap: 12,
    paddingVertical: 14,
  },
  rowMain: { flex: 1 },
  rowTitle: { fontSize: 15, fontWeight: "500" },
  skeleton: { borderRadius: 14, height: 200, marginTop: 20 },
  sub: { fontSize: 14, lineHeight: 20, marginTop: 8 },
  title: { fontSize: 26, fontWeight: "500", lineHeight: 32 },
  toggleBtn: {
    alignItems: "center",
    borderRadius: 9,
    borderWidth: 1,
    flexDirection: "row",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  toggleText: { fontSize: 14, fontWeight: "500" },
});
