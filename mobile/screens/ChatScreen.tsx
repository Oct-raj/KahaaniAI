import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View,
} from "react-native";
import { ArrowLeft, Brain, RefreshCw, Send, Sparkles, TrendingUp } from "lucide-react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useStore } from "../lib/useStore.tsx";
import { useTheme } from "../lib/theme.tsx";
import { findCharacter, uid } from "../lib/store.ts";
import { generateReply, initialRelationship } from "../lib/engine.ts";
import type { Character, Conversation, Message } from "../lib/types.ts";
import type { RootStackParamList } from "../lib/nav.ts";
import Cover from "../components/Cover.tsx";
import ChapterThread from "../components/ChapterThread.tsx";
import RelationshipPanel from "../components/RelationshipPanel.tsx";
import { EmptyState } from "../components/common.tsx";

type Props = NativeStackScreenProps<RootStackParamList, "Chat">;

function newConversation(character: Character): Conversation {
  const now = Date.now();
  return {
    id: uid("conv"),
    characterId: character.id,
    messages: [{ id: uid("msg"), sender: "character", text: character.firstMessage, timestamp: now }],
    relationship: initialRelationship(character),
    memories: [],
    chapter: 1,
    createdAt: now,
    updatedAt: now,
  };
}

function fmtTime(ts: number): string {
  return new Date(ts).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

export default function ChatScreen({ navigation, route }: Props) {
  const theme = useTheme();
  const [store, update, ready] = useStore();
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showRel, setShowRel] = useState(false);
  const [showMem, setShowMem] = useState(false);
  const listRef = useRef<FlatList<Message>>(null);
  const pendingRef = useRef(false);

  const character = useMemo(
    () => (ready ? findCharacter(store, route.params.characterId) : undefined),
    [ready, store, route.params.characterId],
  );
  const conv = character ? store.conversations[character.id] : undefined;

  // Create the conversation (with the character's first message) on first open.
  useEffect(() => {
    if (ready && character && !store.conversations[character.id]) {
      const c = newConversation(character);
      update((s) => (s.conversations[character.id] ? s : { ...s, conversations: { ...s.conversations, [character.id]: c } }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, character?.id]);

  useEffect(() => {
    if (conv?.messages.length) {
      const t = setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 60);
      return () => clearTimeout(t);
    }
  }, [conv?.messages.length, typing]);

  if (!ready) {
    return <View style={[styles.screen, { backgroundColor: theme.bg }]}><View style={[styles.skeleton, { backgroundColor: theme.surface }]} /></View>;
  }
  if (!character) {
    return (
      <View style={[styles.screen, { backgroundColor: theme.bg }]}>
        <EmptyState
          title="Character not found"
          body="This story cannot be opened."
          actionLabel="Back to Discover"
          onAction={() => navigation.navigate("Tabs", { screen: "Discover" })}
        />
      </View>
    );
  }
  if (!conv) {
    return <View style={[styles.screen, { backgroundColor: theme.bg }]}><View style={[styles.skeleton, { backgroundColor: theme.surface }]} /></View>;
  }

  const lastCharMsg = [...conv.messages].reverse().find((m) => m.sender === "character");
  const firstName = character.name.split(" ")[0];

  // The local story engine runs in-app on mobile — the same generateReply
  // call the web /api/chat route makes server-side when no AI key is
  // configured, with the same inputs, so memory, relationship and chapter
  // behaviour is identical across web and app.
  async function deliver(userText: string, base: Conversation) {
    setTyping(true);
    try {
      const result = generateReply(character!, {
        userText,
        relationship: base.relationship,
        memories: base.memories,
        chapter: base.chapter,
        history: base.messages.slice(-12),
        lastReply: [...base.messages].reverse().find((m) => m.sender === "character")?.text,
        languagePref: store.profile.language === "auto" ? character!.language : store.profile.language,
      });
      // A short, honest typing pause so the reply feels read, not pasted.
      await new Promise((r) => setTimeout(r, 700));
      const replyMsg: Message = { id: uid("msg"), sender: "character", text: result.reply, timestamp: Date.now() };
      const existing = new Set(base.memories.map((m) => m.text.toLowerCase()));
      const merged = [...base.memories, ...result.newMemories.filter((m) => !existing.has(m.text.toLowerCase()))];
      const next: Conversation = {
        ...base,
        messages: [...base.messages, replyMsg],
        relationship: result.relationship,
        memories: merged,
        chapter: result.chapter,
        updatedAt: Date.now(),
      };
      update((s) => ({ ...s, conversations: { ...s.conversations, [character!.id]: next } }));
      setSuggestions(result.suggestions);
    } finally {
      setTyping(false);
      pendingRef.current = false;
    }
  }

  async function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || pendingRef.current || !conv) return;
    pendingRef.current = true;
    const userMsg: Message = { id: uid("msg"), sender: "user", text: trimmed, timestamp: Date.now() };
    const base: Conversation = { ...conv, messages: [...conv.messages, userMsg], updatedAt: Date.now() };
    update((s) => ({ ...s, conversations: { ...s.conversations, [character!.id]: base } }));
    setInput("");
    setSuggestions([]);
    await deliver(trimmed, base);
  }

  async function regenerate() {
    if (pendingRef.current || !conv) return;
    const lastUser = [...conv.messages].reverse().find((m) => m.sender === "user");
    if (!lastUser) return;
    pendingRef.current = true;
    // Drop the last character reply and ask again; the engine avoids repeating it.
    const trimmedMsgs = conv.messages.filter((m) => m.id !== lastCharMsg?.id);
    const base: Conversation = { ...conv, messages: trimmedMsgs, updatedAt: Date.now() };
    update((s) => ({ ...s, conversations: { ...s.conversations, [character!.id]: base } }));
    await deliver(lastUser.text, base);
  }

  return (
    <KeyboardAvoidingView
      style={[styles.screen, { backgroundColor: theme.bg }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={[styles.head, { borderBottomColor: theme.border }]}>
        <Pressable onPress={() => navigation.navigate("CharacterProfile", { characterId: character.id })} hitSlop={8} accessibilityLabel="Back to character profile">
          <ArrowLeft size={22} strokeWidth={1.5} color={theme.text} />
        </Pressable>
        <Cover character={character} variant="mini" />
        <View style={styles.headMain}>
          <Text style={[styles.headName, { color: theme.text }]} numberOfLines={1}>{character.name}</Text>
          <Text style={[styles.headScene, { color: theme.muted }]} numberOfLines={1}>
            {character.chapters[conv.chapter - 1]?.scene}
          </Text>
        </View>
        <Pressable onPress={() => setShowRel((v) => !v)} hitSlop={8} accessibilityLabel="Toggle relationship panel">
          <TrendingUp size={20} strokeWidth={1.5} color={showRel ? theme.accent : theme.text2} />
        </Pressable>
        <Pressable onPress={() => setShowMem((v) => !v)} hitSlop={8} accessibilityLabel="Toggle memory view">
          <Brain size={20} strokeWidth={1.5} color={showMem ? theme.accent : theme.text2} />
        </Pressable>
      </View>

      <View style={styles.threadWrap}>
        <ChapterThread character={character} current={conv.chapter} />
      </View>

      {showRel && (
        <View style={styles.panelWrap}>
          <RelationshipPanel relationship={conv.relationship} />
        </View>
      )}
      {showMem && (
        <View style={[styles.memPanel, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={[styles.memTitle, { color: theme.text }]}>What {firstName} remembers</Text>
          {conv.memories.length === 0 ? (
            <Text style={[styles.memEmpty, { color: theme.text2 }]}>
              Nothing yet. Tell {firstName} your name, what you like, or a secret — it will be remembered.
            </Text>
          ) : (
            conv.memories.map((m) => (
              <View key={m.id} style={styles.memRow}>
                <Text style={[styles.memText, { color: theme.text }]}>{m.text}</Text>
                <Text style={[styles.memImp, { color: theme.muted }]}>{m.importance}</Text>
              </View>
            ))
          )}
        </View>
      )}

      <FlatList
        ref={listRef}
        data={conv.messages}
        keyExtractor={(m) => m.id}
        contentContainerStyle={styles.messages}
        renderItem={({ item }) => (
          <View style={[styles.msgRow, item.sender === "user" ? styles.msgUser : styles.msgChar]}>
            <View
              style={[
                styles.bubble,
                item.sender === "user"
                  ? { backgroundColor: theme.accent, borderBottomRightRadius: 4 }
                  : { backgroundColor: theme.surface, borderColor: theme.border, borderWidth: 1, borderBottomLeftRadius: 4 },
              ]}
            >
              <Text style={[styles.bubbleText, { color: item.sender === "user" ? theme.onAccent : theme.text }]}>{item.text}</Text>
            </View>
            <Text style={[styles.time, { color: theme.muted }]}>{fmtTime(item.timestamp)}</Text>
          </View>
        )}
        ListFooterComponent={
          typing ? (
            <View style={[styles.msgRow, styles.msgChar]}>
              <View style={[styles.bubble, styles.typingBubble, { backgroundColor: theme.surface, borderColor: theme.border, borderWidth: 1 }]}>
                <Text style={[styles.typingText, { color: theme.muted }]}>{firstName} is typing…</Text>
              </View>
            </View>
          ) : null
        }
      />

      {suggestions.length > 0 && !typing && (
        <View style={styles.suggestions}>
          {suggestions.map((s) => (
            <Pressable
              key={s}
              onPress={() => void send(s)}
              style={[styles.suggestion, { borderColor: theme.border, backgroundColor: theme.surface }]}
            >
              <Text style={[styles.suggestionText, { color: theme.text2 }]}>{s}</Text>
            </Pressable>
          ))}
        </View>
      )}

      <View style={styles.actions}>
        <Pressable
          onPress={() => void regenerate()}
          disabled={typing || !conv.messages.some((m) => m.sender === "user")}
          style={[styles.actionBtn, { backgroundColor: theme.raised, opacity: typing || !conv.messages.some((m) => m.sender === "user") ? 0.45 : 1 }]}
        >
          <RefreshCw size={14} strokeWidth={1.5} color={theme.text} />
          <Text style={[styles.actionText, { color: theme.text }]}>Regenerate</Text>
        </Pressable>
        <Pressable
          onPress={() => void send("Continue the story")}
          disabled={typing}
          style={[styles.actionBtn, { backgroundColor: theme.raised, opacity: typing ? 0.45 : 1 }]}
        >
          <Sparkles size={14} strokeWidth={1.5} color={theme.text} />
          <Text style={[styles.actionText, { color: theme.text }]}>Continue story</Text>
        </Pressable>
        <Pressable onPress={() => setShowMem((v) => !v)} style={styles.actionBtnGhost}>
          <Text style={[styles.actionText, { color: theme.text2 }]}>Memories ({conv.memories.length})</Text>
        </Pressable>
      </View>

      <View style={[styles.composer, { borderTopColor: theme.border }]}>
        <TextInput
          value={input}
          onChangeText={setInput}
          placeholder={`Message ${firstName}…`}
          placeholderTextColor={theme.muted}
          style={[styles.input, { color: theme.text, backgroundColor: theme.surface, borderColor: theme.border }]}
          accessibilityLabel="Message"
          multiline
        />
        <Pressable
          onPress={() => void send(input)}
          disabled={typing || !input.trim()}
          style={[styles.sendBtn, { backgroundColor: theme.accent, opacity: typing || !input.trim() ? 0.45 : 1 }]}
          accessibilityLabel="Send message"
        >
          <Send size={18} strokeWidth={1.5} color={theme.onAccent} />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  actionBtn: {
    alignItems: "center",
    borderRadius: 9,
    flexDirection: "row",
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  actionBtnGhost: { alignItems: "center", flexDirection: "row", paddingHorizontal: 6, paddingVertical: 7 },
  actionText: { fontSize: 13, fontWeight: "500" },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingHorizontal: 16, paddingVertical: 8 },
  bubble: { borderRadius: 16, paddingHorizontal: 13, paddingVertical: 10 },
  bubbleText: { fontSize: 15, lineHeight: 21 },
  composer: {
    alignItems: "flex-end",
    borderTopWidth: 1,
    flexDirection: "row",
    gap: 8,
    padding: 12,
  },
  head: {
    alignItems: "center",
    borderBottomWidth: 1,
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  headMain: { flex: 1, minWidth: 0 },
  headName: { fontSize: 15, fontWeight: "500" },
  headScene: { fontSize: 12, marginTop: 1 },
  input: {
    borderRadius: 9,
    borderWidth: 1,
    flex: 1,
    fontSize: 15,
    maxHeight: 110,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  memEmpty: { fontSize: 13, lineHeight: 19, marginTop: 6 },
  memImp: { fontSize: 11 },
  memPanel: {
    borderRadius: 14,
    borderWidth: 1,
    marginHorizontal: 16,
    marginTop: 8,
    maxHeight: 190,
    padding: 14,
  },
  memRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
    justifyContent: "space-between",
    marginTop: 7,
  },
  memText: { flex: 1, fontSize: 13 },
  memTitle: { fontSize: 14, fontWeight: "500" },
  messages: { gap: 12, padding: 16 },
  msgChar: { alignSelf: "flex-start", alignItems: "flex-start" },
  msgRow: { maxWidth: "82%" },
  msgUser: { alignSelf: "flex-end", alignItems: "flex-end" },
  panelWrap: { marginHorizontal: 16, marginTop: 8 },
  screen: { flex: 1 },
  sendBtn: {
    alignItems: "center",
    borderRadius: 9,
    height: 44,
    justifyContent: "center",
    width: 44,
  },
  skeleton: { borderRadius: 14, height: 240, margin: 20 },
  suggestion: {
    borderRadius: 999,
    borderWidth: 1,
    marginBottom: 8,
    marginRight: 8,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  suggestionText: { fontSize: 13 },
  suggestions: { flexDirection: "row", flexWrap: "wrap", paddingHorizontal: 16, paddingTop: 4 },
  threadWrap: { paddingHorizontal: 16, paddingTop: 10 },
  time: { fontSize: 11, marginTop: 3 },
  typingBubble: { borderBottomLeftRadius: 4 },
  typingText: { fontSize: 13, fontStyle: "italic" },
});
