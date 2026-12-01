// Smoke tests for the local story engine. Run: npm test
// Uses Node's built-in TypeScript type-stripping to import lib/engine.ts directly.
import assert from "node:assert/strict";
import { detectLanguage, extractMemories, computeRelationshipDelta, applyDelta, generateReply, initialRelationship } from "../lib/engine.ts";
import { CHARACTERS } from "../lib/data.ts";

let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log(`ok - ${name}`);
}

const anaya = CHARACTERS.find((c) => c.id === "anaya");
assert.ok(anaya, "seed character Anaya exists");
assert.equal(CHARACTERS.length, 9, "9 seed characters");
for (const c of CHARACTERS) assert.equal(c.chapters.length, 5, `${c.id} has 5 chapters`);

check("language: English detected", () => {
  assert.equal(detectLanguage("Why do you hate me so much?"), "en");
});
check("language: Hindi (Devanagari) detected", () => {
  assert.equal(detectLanguage("तुम मुझसे इतना नफरत क्यों करती हो?"), "hi");
});
check("language: Hinglish (Roman Hindi) detected", () => {
  assert.equal(detectLanguage("Tu mujhse itna hate kyun karti hai?"), "hinglish");
});
check("language: explicit preference wins", () => {
  assert.equal(detectLanguage("hello there friend", "hi"), "hi");
});

check("memory: name extracted (English)", () => {
  const m = extractMemories("Hi, my name is Raj and I am new here");
  assert.ok(m.some((x) => /Raj/.test(x.text) && x.importance === "critical"));
});
check("memory: name extracted (Hinglish)", () => {
  const m = extractMemories("mera naam Priya hai, main Delhi se hoon");
  assert.ok(m.some((x) => /Priya/.test(x.text)));
});
check("memory: favourite extracted", () => {
  const m = extractMemories("I love monsoon rain and old songs");
  assert.ok(m.some((x) => /monsoon rain/.test(x.text)));
});
check("memory: promise stored as story memory", () => {
  const m = extractMemories("I promise I will never lie to you");
  assert.ok(m.some((x) => x.category === "story"));
});

const baseRel = initialRelationship(anaya);
check("relationship: insult raises anger, lowers respect", () => {
  const d = computeRelationshipDelta("You are an idiot, shut up");
  assert.ok((d.anger ?? 0) > 0 && (d.respect ?? 0) < 0);
});
check("relationship: help raises trust and respect", () => {
  const d = computeRelationshipDelta("I will help you, I am here with you");
  assert.ok((d.trust ?? 0) > 0 && (d.respect ?? 0) > 0);
});
check("relationship: apology lowers anger, raises trust", () => {
  const d = computeRelationshipDelta("I am sorry, it was my fault");
  assert.ok((d.anger ?? 0) < 0 && (d.trust ?? 0) > 0);
});
check("relationship: romantic raises romance", () => {
  const d = computeRelationshipDelta("Honestly, I think I love you");
  assert.ok((d.romance ?? 0) > 0);
});
check("relationship: deltas clamp to 0-100", () => {
  const r = applyDelta({ trust: 98, friendship: 2, romance: 0, anger: 99, respect: 50 },
    { trust: 50, friendship: -50, anger: 50 });
  assert.equal(r.trust, 100); assert.equal(r.friendship, 0); assert.equal(r.anger, 100);
});

const memories = extractMemories("my name is Raj");
check("recall: character remembers the user's name", () => {
  const r = generateReply(anaya, {
    userText: "What is my name?", relationship: baseRel, memories, chapter: 1, history: [],
  });
  assert.ok(/Raj/.test(r.reply), `reply should contain the name, got: ${r.reply}`);
});
check("recall: Hinglish question gets Hinglish reply with the name", () => {
  const r = generateReply(anaya, {
    userText: "mera naam kya hai, yaad hai tumhe?", relationship: baseRel, memories, chapter: 1, history: [],
  });
  assert.equal(r.language, "hinglish");
  assert.ok(/Raj/.test(r.reply));
});
check("reply: suggestions are 2-4", () => {
  const r = generateReply(anaya, {
    userText: "Hello", relationship: baseRel, memories: [], chapter: 1, history: [],
  });
  assert.ok(r.suggestions.length >= 2 && r.suggestions.length <= 4);
});
check("reply: never repeats the previous reply verbatim", () => {
  const first = generateReply(anaya, {
    userText: "The rain is nice today", relationship: baseRel, memories: [], chapter: 1,
    history: [{ id: "1", sender: "user", text: "x", timestamp: 1 }],
  });
  const second = generateReply(anaya, {
    userText: "The rain is nice today", relationship: baseRel, memories: [], chapter: 1,
    history: [
      { id: "1", sender: "user", text: "x", timestamp: 1 },
      { id: "2", sender: "user", text: "y", timestamp: 2 },
    ],
    lastReply: first.reply,
  });
  assert.notEqual(second.reply, first.reply);
});
check("chapter: advances on progress + relationship", () => {
  const history = Array.from({ length: 8 }, (_, i) => ({ id: `u${i}`, sender: "user", text: "talk", timestamp: i }));
  const r = generateReply(anaya, {
    userText: "I will help you with this, I promise",
    relationship: { trust: 60, friendship: 55, romance: 5, anger: 10, respect: 60 },
    memories: [], chapter: 1, history,
  });
  assert.equal(r.chapterAdvanced, true);
  assert.equal(r.chapter, 2);
});
check("chapter: does not advance without progress", () => {
  const r = generateReply(anaya, {
    userText: "Hello", relationship: baseRel, memories: [], chapter: 1, history: [],
  });
  assert.equal(r.chapter, 1);
  assert.equal(r.chapterAdvanced, false);
});

console.log(`\n${passed} checks passed`);
