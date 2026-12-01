# KahaaniAI — Android app (Expo / React Native)

The KahaaniAI Android app. Same product as the web app in the parent folder,
same story engine, same characters, same memory and relationship rules —
running fully on-device.

KahaaniAI is an AI-powered interactive story and character chat app:
discover a character, start their story, chat in English, Hindi or Hinglish,
and watch the character remember you, the relationship change, and the
chapter advance.

## Run it

```bash
cd mobile
npm install
npx expo start        # scan the QR code with Expo Go, or press "a" for an emulator
```

Verified versions: Expo SDK 52, React Native 0.76.9, React 18.3.1,
React Navigation 7, TypeScript strict.

> Sandbox note: in the Baxter workspace filesystem, `npm install` needs
> `npm install --no-bin-links` (the shared filesystem rejects the `chown`
> npm performs when linking the `jscodeshift` bin shim, a React Native
> codegen dependency). On a normal machine plain `npm install` works.
> Without `.bin` links, invoke tools directly, e.g.
> `node node_modules/typescript/bin/tsc --noEmit` and
> `node node_modules/expo/bin/cli export --platform android`.

## Verify

```bash
npm test                                   # engine tests — 19/19
node node_modules/typescript/bin/tsc --noEmit   # strict typecheck — clean
npx expo export --platform android         # production bundle → dist/
```

## Build the APK (later step)

The installable APK is built with EAS Build, the same route used for the
Skill Buzz app:

```bash
npx eas build --platform android --profile preview   # APK (eas.json)
```

`app.json` already carries the Android package `com.octraj.kahaaniai`,
name "KahaaniAI", version 0.1.0. Pushing to GitHub and running the EAS
build are handled as separate steps — this folder is source-only.

## Architecture

The app shares its brain with the web app by keeping identical copies of
the pure logic modules:

| File | What it is |
| --- | --- |
| `lib/types.ts` | Shared types — Character, Conversation, Relationship, Memory, StoreShape. Identical to web. |
| `lib/data.ts` | The 9 seed characters (Anaya, Aarav, Meera, Kabir, Zoya, Rohan, Ishita, Dev, Tara) with full personalities and 5 chapters each, plus the 10 PRD categories. Identical to web. |
| `lib/engine.ts` | The local story engine: language detection (English / Hindi / Hinglish), memory extraction and recall, relationship deltas, chapter advancement, in-character reply generation. Pure TypeScript, no platform imports. Identical to web. |
| `lib/store.ts` | Same store shape and helpers as web (`allCharacters`, `findCharacter`, `recentConversations`, `uid`), with persistence on AsyncStorage instead of localStorage. |
| `lib/useStore.tsx` | One `StoreProvider` owning the in-memory cache + AsyncStorage writes; `useStore()` returns the same `[store, update, ready]` triple as the web hook. |
| `lib/theme.tsx` | The unslop theme: warm paper neutrals, one deep marigold accent, serif display type. Dark is the default (night reading); light is paper in daylight. Every colour in the app comes from this object. |

Navigation is React Navigation: a bottom-tab shell (Home, Discover,
Create, Library, Profile) with CharacterProfile and Chat pushed on the
stack above it.

## How chat works on mobile

Everything runs on the **local story engine, in-app**. There are no server
calls in this version: the chat screen calls the same `generateReply` the
web `/api/chat` route calls server-side when no AI key is configured, with
the same inputs (character, relationship, memories, chapter, recent
history, language preference). Memory extraction, relationship changes and
chapter advancement therefore behave identically on web and mobile.

If a remote AI base URL / API key is ever configured for the web backend,
it is **ignored on mobile in this version** — mobile stays on the local
engine until a dedicated mobile AI pass is done. Nothing in the UI claims
otherwise: the Profile screen states plainly that replies are generated on
this device.

## Honest notes

- **Guest mode only.** Sign-in (email/Google) is not in this version; the
  Profile screen says so. All data — profile, favorites, conversations,
  memories, created characters, reports — lives only on the device in
  AsyncStorage, and "Clear all data" removes it.
- **Custom characters** created in the app are fully chat-able and stored
  on-device; they are not published anywhere (there is no backend yet).
- **Reports** are stored on-device, as the report dialog says.
- The web app's static-export sentinel routes (`/chat/play?c=…`) have no
  mobile equivalent — React Navigation passes real ids, so no workaround
  is needed here.
