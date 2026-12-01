import React, { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { CompositeScreenProps } from "@react-navigation/native";
import type { BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import { useStore } from "../lib/useStore.tsx";
import { useTheme } from "../lib/theme.tsx";
import { uid } from "../lib/store.ts";
import { CATEGORIES } from "../lib/data.ts";
import type { Character, LanguagePref, Visibility } from "../lib/types.ts";
import type { RootStackParamList, TabParamList } from "../lib/nav.ts";
import Cover from "../components/Cover.tsx";
import { Btn } from "../components/common.tsx";

const COVER_COLORS = ["#5b2a27", "#2e4a3f", "#274b5c", "#3a3f4a", "#6b4e16", "#4a2e3f", "#33523a", "#59331f"];
const AGE_CATEGORIES = ["Teen (13–17)", "18+", "Adult (25+)", "Ageless / fantasy"];
const splitList = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);

type Props = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, "Create">,
  NativeStackScreenProps<RootStackParamList>
>;

function OptionRow<T extends string>({
  label, options, value, onChange, labels,
}: {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (v: T) => void;
  labels?: Partial<Record<T, string>>;
}) {
  const theme = useTheme();
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: theme.text }]}>{label}</Text>
      <View style={styles.chips}>
        {options.map((o) => {
          const active = o === value;
          return (
            <Pressable
              key={o}
              onPress={() => onChange(o)}
              style={[styles.chip, { borderColor: theme.border, backgroundColor: active ? theme.raised : theme.surface }]}
            >
              <Text style={[styles.chipText, { color: active ? theme.text : theme.text2 }]}>{labels?.[o] ?? o}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function CreateScreen({ navigation }: Props) {
  const theme = useTheme();
  const [, update] = useStore();
  const [form, setForm] = useState({
    name: "", description: "", tagline: "", ageCategory: "18+", gender: "",
    personality: "", speakingStyle: "", likes: "", dislikes: "", fears: "", goals: "",
    setting: "", background: "", relationshipWithUser: "", firstMessage: "",
    language: "auto" as LanguagePref, category: "Drama",
    visibility: "public" as Visibility, coverColor: COVER_COLORS[0],
  });
  const [error, setError] = useState<string | null>(null);
  const set = <K extends keyof typeof form>(k: K) => (v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));

  const preview: Character = useMemo(() => ({
    id: "preview",
    name: form.name || "Untitled",
    description: form.description,
    tagline: form.tagline || "A story waiting to be told",
    categories: [form.category],
    personality: splitList(form.personality),
    speakingStyle: form.speakingStyle,
    likes: splitList(form.likes),
    dislikes: splitList(form.dislikes),
    fears: splitList(form.fears),
    goals: splitList(form.goals),
    setting: form.setting,
    background: form.background,
    relationshipWithUser: form.relationshipWithUser,
    firstMessage: form.firstMessage,
    language: form.language,
    coverColor: form.coverColor,
    creatorName: "You",
    createdAt: Date.now(),
    popularity: 1,
    chapters: [1, 2, 3, 4, 5].map((n) => ({
      title: `Chapter ${n}`,
      scene: form.setting || "Where the story happens",
      beat: form.background || "The story unfolds.",
    })),
    custom: true,
    visibility: form.visibility,
    ageCategory: form.ageCategory,
    gender: form.gender,
  }), [form]);

  function save(draft: boolean) {
    if (!form.name.trim()) { setError("Give your character a name first."); return; }
    if (!draft && (!form.description.trim() || !form.firstMessage.trim())) {
      setError("To publish, add a description and a first message.");
      return;
    }
    const character: Character = { ...preview, id: uid("char"), draft, createdAt: Date.now() };
    update((s) => ({ ...s, customCharacters: [...s.customCharacters, character] }));
    if (draft) navigation.navigate("Tabs", { screen: "Library" });
    else navigation.navigate("CharacterProfile", { characterId: character.id });
  }

  const textField = (
    key: keyof typeof form,
    label: string,
    placeholder: string,
    opts?: { multiline?: boolean; hint?: string },
  ) => (
    <View style={styles.field} key={key}>
      <Text style={[styles.label, { color: theme.text }]}>{label}</Text>
      <TextInput
        value={form[key] as string}
        onChangeText={(v) => set(key)(v as never)}
        placeholder={placeholder}
        placeholderTextColor={theme.muted}
        multiline={opts?.multiline}
        style={[
          styles.input,
          { color: theme.text, backgroundColor: theme.surface, borderColor: theme.border },
          opts?.multiline ? styles.textarea : null,
        ]}
      />
      {opts?.hint ? <Text style={[styles.hint, { color: theme.muted }]}>{opts.hint}</Text> : null}
    </View>
  );

  return (
    <ScrollView style={{ backgroundColor: theme.bg }} contentContainerStyle={styles.content}>
      <Text style={[styles.title, { color: theme.text, fontFamily: theme.serif }]}>Create a character</Text>
      <Text style={[styles.sub, { color: theme.text2 }]}>
        Original characters only — no real people, no copyrighted characters. Your character is fully chat-able as soon as you save it.
      </Text>

      <View style={styles.previewWrap}>
        <Text style={[styles.label, { color: theme.text }]}>Preview</Text>
        <View style={styles.previewCover}>
          <Cover character={preview} variant="large" />
        </View>
        <Text style={[styles.hint, { color: theme.muted }]}>This is the book-cover tile readers will see in Discover and your library.</Text>
      </View>

      {textField("name", "Name", "e.g. Naina Kapoor")}
      <OptionRow label="Age category" options={AGE_CATEGORIES} value={form.ageCategory} onChange={set("ageCategory")} />
      {textField("gender", "Gender", "e.g. Female")}
      {textField("tagline", "Tagline", "One line that hooks a reader")}
      {textField("description", "Description", "Who is this person, in two or three sentences", { multiline: true })}
      {textField("personality", "Personality traits", "cold, witty, secretly kind", { hint: "Comma separated" })}
      {textField("speakingStyle", "Speaking style", "Short dry replies, jokes when nervous")}
      {textField("likes", "Likes", "books, rain")}
      {textField("dislikes", "Dislikes", "liars, crowds")}
      {textField("fears", "Fears", "being forgotten")}
      {textField("goals", "Goals", "win the scholarship")}
      {textField("setting", "Story setting", "A hostel in Jaipur during fest week")}
      {textField("background", "Background and story", "What happened before the user arrives", { multiline: true })}
      {textField("relationshipWithUser", "Relationship with the user", "Rivals on the debate team")}
      {textField("firstMessage", "First message", "The first thing they say when the story opens", { multiline: true })}
      <OptionRow label="Category" options={CATEGORIES} value={form.category} onChange={set("category")} />
      <OptionRow
        label="Language"
        options={["auto", "en", "hi", "hinglish"] as const}
        value={form.language}
        onChange={set("language")}
        labels={{ auto: "Auto", en: "English", hi: "Hindi", hinglish: "Hinglish" }}
      />
      <OptionRow
        label="Visibility"
        options={["private", "unlisted", "public"] as const}
        value={form.visibility}
        onChange={set("visibility")}
        labels={{ private: "Private", unlisted: "Unlisted", public: "Public" }}
      />

      <View style={styles.field}>
        <Text style={[styles.label, { color: theme.text }]}>Cover colour</Text>
        <View style={styles.swatches}>
          {COVER_COLORS.map((c) => (
            <Pressable
              key={c}
              onPress={() => set("coverColor")(c)}
              style={[
                styles.swatch,
                { backgroundColor: c, borderColor: form.coverColor === c ? theme.accent : "transparent", borderWidth: form.coverColor === c ? 2 : 0 },
              ]}
              accessibilityLabel={`Cover colour ${c}`}
            />
          ))}
        </View>
      </View>

      {error ? (
        <View style={[styles.error, { borderColor: theme.danger }]}>
          <Text style={{ color: theme.danger }}>{error}</Text>
        </View>
      ) : null}

      <View style={styles.actions}>
        <Btn label="Save draft" variant="secondary" onPress={() => save(true)} />
        <Btn label="Publish" onPress={() => save(false)} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: "row", gap: 10, marginTop: 8 },
  chip: { borderRadius: 999, borderWidth: 1, marginBottom: 8, marginRight: 8, paddingHorizontal: 13, paddingVertical: 7 },
  chipText: { fontSize: 13, fontWeight: "500" },
  chips: { flexDirection: "row", flexWrap: "wrap" },
  content: { padding: 20, paddingBottom: 40 },
  error: { borderRadius: 9, borderWidth: 1, marginBottom: 14, padding: 12 },
  field: { marginBottom: 16 },
  hint: { fontSize: 12, marginTop: 5 },
  input: {
    borderRadius: 9,
    borderWidth: 1,
    fontSize: 15,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  label: { fontSize: 14, fontWeight: "500", marginBottom: 7 },
  previewCover: { width: 140 },
  previewWrap: { marginBottom: 20, marginTop: 20 },
  sub: { fontSize: 14, lineHeight: 20, marginTop: 8 },
  swatch: { borderRadius: 8, height: 36, marginBottom: 8, marginRight: 8, width: 36 },
  swatches: { flexDirection: "row", flexWrap: "wrap" },
  textarea: { minHeight: 76, textAlignVertical: "top" },
  title: { fontSize: 26, fontWeight: "500", lineHeight: 32 },
});
