import type {
  Character, EngineResult, Importance, Language, Memory, Message, Relationship,
} from "./types.ts";

/* ---------- Language detection (PRD §10) ---------- */

const HINGLISH_WORDS = new Set([
  "mera", "meri", "mujhe", "tum", "tumhe", "kyun", "kyu", "kya", "hai", "hain",
  "nahi", "nahin", "yaar", "matlab", "bahut", "bohot", "acha", "accha", "theek",
  "thik", "bhai", "kaise", "kaisa", "kaisi", "kab", "kahan", "kidhar", "udhar",
  "idhar", "aur", "bhi", "toh", "na", "arre", "arey", "wala", "wali", "kar",
  "karo", "raha", "rahi", "tha", "thi", "hoga", "chahiye", "pasand", "naam",
  "dost", "pyar", "pyaar", "mohabbat", "zindagi", "dil", "baat", "kuch",
  "sab", "log", "ghar", "paani", "khana", "aaj", "kal", "abhi", "phir",
  "lekin", "par", "kyunki", "agar", "jab", "tab", "samajh", "bolo", "suno",
  "dekho", "jao", "aao", "ho", "hun", "hoon", "main", "mein", "mera naam",
  "tumse", "mujhse", "usko", "isko", "yeh", "woh", "kaun", "kitna", "apna",
  "apni", "tumhara", "tumhari", "hamara", "bahana", "gussa", "khush",
]);

export function detectLanguage(text: string, pref?: string): Language {
  if (pref === "en" || pref === "hi" || pref === "hinglish") return pref;
  if (/[\u0900-\u097F]/.test(text)) return "hi";
  const words = text.toLowerCase().replace(/[^a-z\s]/g, " ").split(/\s+/).filter(Boolean);
  if (words.length === 0) return "en";
  const hits = words.filter((w) => HINGLISH_WORDS.has(w)).length;
  // Two Hinglish markers, or one marker in a short message, reads as Hinglish.
  if (hits >= 2 || (hits >= 1 && words.length <= 5)) return "hinglish";
  return "en";
}

/* ---------- Relationship engine (PRD §13) ---------- */

export function initialRelationship(character: Character): Relationship {
  const p = character.personality.join(" ").toLowerCase();
  if (p.includes("cold")) return { trust: 22, friendship: 12, romance: 4, anger: 58, respect: 38 };
  if (p.includes("warm") || p.includes("gentle")) return { trust: 42, friendship: 46, romance: 8, anger: 6, respect: 48 };
  if (p.includes("sharp") || p.includes("precise")) return { trust: 28, friendship: 18, romance: 3, anger: 18, respect: 52 };
  if (p.includes("fierce")) return { trust: 30, friendship: 25, romance: 5, anger: 20, respect: 45 };
  return { trust: 35, friendship: 30, romance: 5, anger: 12, respect: 42 };
}

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

export function computeRelationshipDelta(text: string): Partial<Relationship> {
  const t = " " + text.toLowerCase() + " ";
  const d: Partial<Relationship> = {};
  const add = (k: keyof Relationship, v: number) => { d[k] = (d[k] ?? 0) + v; };
  if (/\b(sorry|maaf|forgive|my fault|galti)\b/.test(t)) { add("anger", -10); add("trust", 5); add("respect", 3); }
  if (/\b(thank|shukriya|dhanyavad|grateful)\b/.test(t)) { add("trust", 4); add("friendship", 4); }
  if (/\b(help|madad|support|i am here|i'm here|with you|saath)\b/.test(t)) { add("trust", 8); add("respect", 5); add("friendship", 4); }
  if (/\b(kind|care|samajhta|samajhti|understand you)\b/.test(t)) { add("friendship", 5); add("trust", 4); }
  if (/\b(love you|pyaar|pyar karta|pyar karti|beautiful|cute|marry|pasand ho|like you)\b/.test(t)) { add("romance", 8); add("friendship", 2); }
  if (/\b(promise|wada|vada|kasam)\b/.test(t)) { add("trust", 6); add("respect", 3); }
  if (/\b(idiot|stupid|hate you|nafrat|shut up|bakwas|useless|loser|bewakoof)\b/.test(t)) { add("anger", 12); add("respect", -7); add("trust", -5); add("friendship", -4); }
  if (/\b(liar|jhooth|cheat|dhokha)\b/.test(t)) { add("anger", 8); add("trust", -8); }
  if (/\b(great|amazing|brilliant|proud|shabash|badhiya)\b/.test(t)) { add("respect", 5); add("friendship", 3); }
  return d;
}

export function applyDelta(rel: Relationship, delta: Partial<Relationship>): Relationship {
  return {
    trust: clamp(rel.trust + (delta.trust ?? 0)),
    friendship: clamp(rel.friendship + (delta.friendship ?? 0)),
    romance: clamp(rel.romance + (delta.romance ?? 0)),
    anger: clamp(rel.anger + (delta.anger ?? 0)),
    respect: clamp(rel.respect + (delta.respect ?? 0)),
  };
}

/* ---------- Memory extraction (PRD §12) ---------- */

let memCounter = 0;
function makeMemory(text: string, category: Memory["category"], importance: Importance): Memory {
  memCounter += 1;
  return {
    id: `m-${Date.now()}-${memCounter}`,
    text, category, importance, createdAt: Date.now(),
  };
}

export function extractMemories(text: string): Memory[] {
  const out: Memory[] = [];
  const raw = text.trim();
  const nameMatch =
    raw.match(/my name is\s+([A-Za-z\u0900-\u097F]{2,30})/i) ||
    raw.match(/mera naam\s+([A-Za-z\u0900-\u097F]{2,30})/i) ||
    raw.match(/i am\s+([A-Z][a-z]{1,29})\b/) ||
    raw.match(/main\s+([A-Za-z\u0900-\u097F]{2,30})\s+(hun|hoon|hu)\b/i);
  const NAME_STOP = new Set(["kya", "hai", "hain", "ka", "ki", "ke", "mera", "meri", "tumhara", "tumhari", "what", "your", "my", "is", "the", "a", "an", "yaad", "batao", "bata"]);
  if (nameMatch && !NAME_STOP.has(nameMatch[1].toLowerCase())) {
    out.push(makeMemory(`Your name is ${cap(nameMatch[1])}`, "user", "critical"));
  }

  const favMatch = raw.match(/(?:my favou?rite\s+\w+\s+is|i (?:really )?(?:like|love))\s+([^.!?,]{2,40})/i) ||
    raw.match(/mujhe\s+([^.!?,]{2,40})\s+(?:bahut\s+)?pasand/i);
  if (favMatch && !nameMatch) out.push(makeMemory(`You like ${favMatch[1].trim()}`, "user", "high"));

  const liveMatch = raw.match(/i live in\s+([A-Za-z ]{2,30})/i) || raw.match(/main\s+([A-Za-z]{2,30})\s+(?:mein|me)\s+rehta/i);
  if (liveMatch) out.push(makeMemory(`You live in ${cap(liveMatch[1].trim())}`, "user", "medium"));

  const studyMatch = raw.match(/i (?:study|am studying|do)\s+([A-Za-z ]{2,30})/i);
  if (studyMatch && !nameMatch) out.push(makeMemory(`You study ${studyMatch[1].trim()}`, "user", "medium"));

  if (/\b(promise|wada|kasam)\b/i.test(raw)) out.push(makeMemory(`You made a promise: "${truncate(raw, 80)}"`, "story", "high"));
  if (/\b(secret|raaz|don't tell|dont tell|mat batana)\b/i.test(raw)) out.push(makeMemory(`You shared a secret: "${truncate(raw, 80)}"`, "story", "critical"));
  if (/\b(birthday|janamdin)\b/i.test(raw)) out.push(makeMemory(`Birthday mentioned: "${truncate(raw, 80)}"`, "user", "high"));
  return out;
}

function cap(s: string) { return s.charAt(0).toUpperCase() + s.slice(1); }
function truncate(s: string, n: number) { return s.length > n ? s.slice(0, n - 1) + "…" : s; }

export function findMemory(memories: Memory[], pattern: RegExp): Memory | undefined {
  return [...memories].reverse().find((m) => pattern.test(m.text));
}

/* ---------- Reply generation (PRD §11, §14, §22, §23) ---------- */

export interface ReplyContext {
  userText: string;
  relationship: Relationship;
  memories: Memory[];
  chapter: number; // 1-based
  history: Message[];
  lastReply?: string;
  languagePref?: string;
}

type Lang3 = Record<Language, string[]>;

function pick(options: string[], seed: number, avoid?: string): string {
  let idx = Math.abs(seed) % options.length;
  if (options[idx] === avoid && options.length > 1) idx = (idx + 1) % options.length;
  return options[idx];
}

function flavour(character: Character, lang: Language): string {
  const p = character.personality.join(" ").toLowerCase();
  if (lang === "hi") {
    if (p.includes("cold") || p.includes("sarcastic")) return "हम्म। ";
    if (p.includes("warm") || p.includes("gentle")) return "सुनो… ";
    return "";
  }
  if (lang === "hinglish") {
    if (p.includes("cold") || p.includes("sarcastic")) return "Hmm. ";
    if (p.includes("warm") || p.includes("cheerful")) return "Arre suno, ";
    if (p.includes("gentle")) return "Suno… ";
    return "";
  }
  if (p.includes("cold") || p.includes("sarcastic")) return "Hmm. ";
  if (p.includes("warm") || p.includes("cheerful")) return "Okay, listen — ";
  if (p.includes("gentle")) return "Listen… ";
  return "";
}

export function generateReply(character: Character, ctx: ReplyContext): EngineResult {
  const lang = detectLanguage(ctx.userText, ctx.languagePref === "auto" ? undefined : ctx.languagePref);
  const delta = computeRelationshipDelta(ctx.userText);
  const relationship = applyDelta(ctx.relationship, delta);
  const newMemories = extractMemories(ctx.userText);
  const allMemories = [...ctx.memories, ...newMemories];
  const t = ctx.userText.toLowerCase();
  const userTurns = ctx.history.filter((m) => m.sender === "user").length + 1;
  const seed = userTurns * 7 + t.length;
  const chapterObj = character.chapters[Math.min(ctx.chapter, character.chapters.length) - 1];
  const nameMem = findMemory(allMemories, /your name is/i);
  const userName = nameMem ? nameMem.text.replace(/your name is/i, "").trim() : "";
  const favMem = findMemory(allMemories, /you like/i);
  const pre = flavour(character, lang);
  let reply = "";
  let suggestions: string[] = [];

  const S = (en: string[], hi: string[], hg: string[]) => pick({ en, hi, hinglish: hg }[lang], seed, ctx.lastReply);

  if (/what is my name|mera naam|my name|do you remember (me|my name)|yaad hai.*naam|naam.*yaad/.test(t)) {
    reply = userName
      ? S([`${userName}. I remember. I remember everything people tell me — it is a habit, not a compliment.`],
          [`${userName}। मुझे याद है। लोग जो कहते हैं, मैं याद रखती हूँ — आदत है, तारीफ़ मत समझना।`],
          [`${userName}। Yaad hai mujhe. Log jo kehte hain main bhoolti nahi — habit hai, compliment mat samajhna.`])
      : S(["You never told me your name. Tell me now, and I will not forget it — I am annoyingly good at that."],
          ["तुमने अपना नाम बताया ही नहीं। अभी बताओ, मैं नहीं भूलूँगी।"],
          ["Tumne apna naam bataya hi nahi. Ab bata do, main nahi bhoolungi — promise."]);
    suggestions = userName
      ? ["What else do you remember about me?", "Tell me about yourself", "What happens next in our story?"]
      : ["My name is Aarush", "Forget names — tell me a secret", "Why do you remember everything?"];
  } else if (/(what|which).*(favou?rite|like|pasand)|meri pasand|mera favourite|do you remember what i/.test(t)) {
    reply = favMem
      ? S([`You told me yourself: ${favMem.text.replace(/^You like/i, "you like")}. See? Listening is not that hard.`],
          [`तुमने खुद कहा था: ${favMem.text}। देखा? सुनना इतना मुश्किल नहीं है।`],
          [`Tumne khud bola tha: ${favMem.text}। Dekha? Sunna itna mushkil bhi nahi hai.`])
      : S(["You have not told me what you like yet. Start with one true thing."],
          ["तुमने अभी तक बताया नहीं कि तुम्हें क्या पसंद है। एक सच्ची बात से शुरू करो।"],
          ["Tumne abhi tak bataya nahi tumhe kya pasand hai. Ek sachchi baat se start karo."]);
    suggestions = ["I like rainy evenings", "Ask me something else", "What do you like?"];
  } else if (newMemories.length > 0) {
    const what = newMemories[0].text;
    reply = S(
      [`${pre}Noted. ${what} — I will remember that. ${chapterObj ? `It may matter more than you think, especially now, in "${chapterObj.title}".` : ""}`],
      [`${pre}ठीक है, याद रख लिया। ${what} — यह मैं नहीं भूलूँगी।`],
      [`${pre}Noted, yaad rakh liya. ${what} — main nahi bhoolungi, pakka.`]);
    suggestions = ["Why will it matter?", "Tell me something about you", "Continue the story"];
  } else if (/\b(idiot|stupid|hate you|nafrat|shut up|bakwas|useless|loser|bewakoof)\b/.test(t)) {
    reply = S(
      [`${pre}Careful. Words stay in a room long after the person leaves. If you want a fight, at least make it an honest one — what did I actually do?`],
      [`${pre}सोचकर बोलो। शब्द कमरे में रह जाते हैं, लोग चले जाते हैं। लड़ना है तो ईमानदारी से लड़ो — बताओ, मैंने किया क्या है?`],
      [`${pre}Careful, yaar. Words room mein reh jaate hain, log chale jaate hain. Ladna hai toh honestly lado — batao, maine actually kiya kya hai?`]);
    suggestions = ["I am sorry", "You hurt me first", "Forget it, let us move on"];
  } else if (/\b(sorry|maaf|forgive|galti)\b/.test(t)) {
    reply = S(
      [`${pre}…Okay. Apology accepted — do not make it a habit of needing to. We are in "${chapterObj.title}" and I would rather move forward than backwards.`],
      [`${pre}…ठीक है। माफ़ी मंज़ूर — पर इसकी आदत मत बनाना। हम "${chapterObj.title}" में हैं, आगे बढ़ना बेहतर है।`],
      [`${pre}…Okay. Maafi accepted — bas iski habit mat banana. Hum "${chapterObj.title}" mein hain, aage badhna better hai.`]);
    suggestions = ["Thank you for understanding", "Can we start this chapter fresh?", "Tell me what you are thinking"];
  } else if (/\b(love you|pyaar|pyar karta|pyar karti|beautiful|cute|marry|like you)\b/.test(t)) {
    reply = relationship.romance > 25
      ? S([`${pre}You say that like it is simple. Maybe, in this chapter, it almost is. Stay a little longer and say it again properly.`],
          [`${pre}तुम ऐसे कहते हो जैसे यह आसान है। शायद इस अध्याय में, लगभग है। थोड़ी देर और रुको।`],
          [`${pre}Tum aise kehte ho jaise simple hai. Shayad is chapter mein, almost hai. Thodi der aur ruko, phir theek se kehna.`])
      : S([`${pre}Slow down. We are still in "${chapterObj.title}" — earn the next chapter before you skip to the ending.`],
          [`${pre}धीरे। हम अभी "${chapterObj.title}" में हैं — अंत पर पहुँचने से पहले अगला अध्याय कमाना पड़ता है।`],
          [`${pre}Slow down. Hum abhi "${chapterObj.title}" mein hain — ending pe jump karne se pehle next chapter earn karo.`]);
    suggestions = ["I mean it", "Then let me earn it", "What would the next chapter be?"];
  } else if (/\b(thank|shukriya|dhanyavad)\b/.test(t)) {
    reply = S(
      [`${pre}You are welcome. Do not look so surprised — even I have my moments. Now, ${chapterObj.scene.split(",")[0].toLowerCase()} is waiting for us.`],
      [`${pre}कोई बात नहीं। इतने हैरान मत हो — मेरे भी पल होते हैं। अब आगे बढ़ते हैं।`],
      [`${pre}Welcome hai. Itna surprised mat ho — mere bhi moments hote hain. Ab aage badhte hain, ${chapterObj.scene.split(",")[0].toLowerCase()} wait kar raha hai.`]);
    suggestions = ["Continue the story", "You do have your moments", "What happens next?"];
  } else if (/\b(help|madad|support|saath)\b/.test(t)) {
    reply = S(
      [`${pre}…You would help me? After everything in "${chapterObj.title}"? Fine. I accept — but if you betray this, I will know. People who offer help usually want something. What do you want?`],
      [`${pre}…तुम मेरी मदद करोगे? "${chapterObj.title}" में जो हुआ उसके बाद? ठीक है, मंज़ूर है। पर बताओ — बदले में तुम्हें क्या चाहिए?`],
      [`${pre}…Tum meri help karoge? "${chapterObj.title}" mein jo hua uske baad? Fine, accepted. Par sach batao — badle mein tumhe kya chahiye?`]);
    suggestions = ["Nothing. I just care", "Your trust", "Tell me what you need first"];
  } else if (/^(hi|hii+|hello|hey|namaste|namaskar|सलाम)\b/.test(t) && t.length < 30) {
    reply = S(
      [`${pre}${userName ? `${userName}. ` : ""}You came back. We left things in "${chapterObj.title}" — ${chapterObj.scene}. ${chapterObj.beat}`],
      [`${pre}${userName ? `${userName}। ` : ""}तुम वापस आए। हम "${chapterObj.title}" में रुके थे — ${chapterObj.beat}`],
      [`${pre}${userName ? `${userName}. ` : ""}Tum wapas aa gaye. Hum "${chapterObj.title}" pe ruke the — ${chapterObj.beat}`]);
    suggestions = ["Continue from there", "How have you been?", "Remind me what happened"];
  } else if (t.includes("?") || /\b(why|kyun|kyu|how|kaise|what|kya|when|kab|where|kahan|who|kaun)\b/.test(t)) {
    reply = S(
      [`${pre}Honest answer? Because of ${chapterObj.scene.toLowerCase()}. ${chapterObj.beat} Ask me again when your trust in me is not hanging by a thread — or prove it should not be.`],
      [`${pre}सच्चा जवाब? ${chapterObj.beat} फिर पूछना जब बात और साफ़ हो — या साबित करो कि होनी चाहिए।`],
      [`${pre}Honest answer? ${chapterObj.beat} Phir poochna jab baat aur clear ho — ya prove karo ki honi chahiye.`]);
    suggestions = ["I do trust you", "Prove it how?", "Tell me the full story"];
  } else {
    const beats = [
      `${pre}${chapterObj.beat} And now you say that. Interesting — keep going, I am listening more than I planned to.`,
      `${pre}Hmm, that changes the air in ${chapterObj.scene.split(",")[0].toLowerCase()}. ${character.likes[0] ? `It reminds me of ${character.likes[0]} — the good version of it.` : ""} What made you say it now?`,
      `${pre}You know what I dislike? ${character.dislikes[0] ?? "dishonesty"}. You are not doing that, at least. In "${chapterObj.title}", that counts for more than you know.`,
      `${pre}If this were a page, this is where the reader would dog-ear it. ${chapterObj.beat} So — what do we do with this moment?`,
    ];
    const beatsHi = beats.map((b) => b); // English beats reused; language-specific below overrides for hi/hinglish
    void beatsHi;
    if (lang === "hi") {
      reply = pick([
        `${pre}${chapterObj.beat} और अब तुम यह कहते हो। दिलचस्प है — कहते रहो, मैं सुन रही हूँ।`,
        `${pre}"${chapterObj.title}" में यह बात कुछ बदल देती है। तुमने अभी क्यों कहा?`,
        `${pre}मुझे ${character.dislikes[0] ?? "झूठ"} पसंद नहीं। कम से कम तुम वह नहीं कर रहे। यह इस अध्याय में बहुत मायने रखता है।`,
      ], seed, ctx.lastReply);
    } else if (lang === "hinglish") {
      reply = pick([
        `${pre}${chapterObj.beat} Aur ab tum yeh kehte ho. Interesting — bolte raho, main sun rahi hoon, planned se zyada.`,
        `${pre}"${chapterObj.title}" mein yeh baat hawa badal deti hai. ${character.likes[0] ? `Mujhe ${character.likes[0]} yaad aata hai — good version wala.` : ""} Abhi kyun bola yeh?`,
        `${pre}Mujhe ${character.dislikes[0] ?? "jhooth"} bilkul pasand nahi. Tum woh nahi kar rahe, at least. Is chapter mein yeh bahut matter karta hai.`,
      ], seed, ctx.lastReply);
    } else {
      reply = pick(beats, seed, ctx.lastReply);
    }
    suggestions = ["Continue the story", "Ask me anything", "I want to tell you something"];
  }

  if (suggestions.length === 0) suggestions = ["Continue the story", "Tell me more", "What are you thinking?"];

  /* ---------- Chapter advance (PRD §14) ---------- */
  let chapter = ctx.chapter;
  let chapterAdvanced = false;
  const relSum = relationship.trust + relationship.friendship + relationship.respect;
  if (
    chapter < character.chapters.length &&
    userTurns >= chapter * 4 &&
    relSum >= 80
  ) {
    chapter += 1;
    chapterAdvanced = true;
    const next = character.chapters[chapter - 1];
    reply += lang === "hi"
      ? `\n\n— नया अध्याय: ${next.title} —`
      : lang === "hinglish"
        ? `\n\n— Naya chapter: ${next.title} —`
        : `\n\n— New chapter: ${next.title} —`;
  }

  return { reply, suggestions: suggestions.slice(0, 4), relationship, relationshipDelta: delta, newMemories, chapter, chapterAdvanced, language: lang };
}
