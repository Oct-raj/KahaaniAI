# Optimus — Wake Word Listener

A small Android app that listens **offline** for the wake word **"Optimus"** and then
opens a target app of your choice (by default, the app labelled **Muse** on the phone).

Built with Kotlin + [Vosk](https://alphacephei.com/vosk/) offline speech recognition
(small English model, grammar-constrained to just `["optimus", "[unk]"]` for speed).

## What it does

- Runs a microphone **foreground service** with a persistent notification:
  *"Optimus sun raha hai — 'Optimus' bolo"*.
- When it hears **"Optimus"**: vibrates + beeps, shows *"Sun raha hu…"* and launches
  the target app.
- Target app is chosen from a list of installed launchable apps (searchable picker).
  On first run it auto-selects the app labelled **Muse** if present.
- No ads, no analytics. No network use at all in the app itself — recognition is
  fully on-device.

## Install

1. Download the APK (`Optimus-v1.apk`) — from the GitHub Actions artifact of this
   repo (Actions tab → latest "Build Optimus APK" run → artifact **Optimus-v1-apk**),
   or build it yourself (see below).
2. On the phone, allow "Install unknown apps" for your browser/file manager when asked,
   then open the APK and install.
3. Open **Optimus**, grant the microphone permission, and tap **"Sunna Shuru Karo"**.

## How to use

1. **Target app:** check the app shown under *"'Optimus' bolne par ye app khulegi"*.
   Tap **Target App Badlo** to pick a different one.
2. **Battery (important on OnePlus/OxygenOS):** tap
   **"Battery Restriction Hatao"** and allow Optimus to run without battery
   restrictions — otherwise OxygenOS may kill the listener in the background.
   Also keep the persistent notification enabled; it is what keeps the service alive.
3. Say **"Optimus"** — the phone vibrates/beeps and the target app opens.

## Build it yourself

- Android Studio (or Gradle 8.14 + Android SDK 34 + JDK 17).
- The Vosk model is **not** in git. Download
  `vosk-model-small-en-us-0.15.zip` from
  https://alphacephei.com/vosk/models/vosk-model-small-en-us-0.15.zip
  and copy its contents into `app/src/main/assets/model/`
  (the CI workflow in `.github/workflows/build.yml` does this automatically).
- Run: `gradle assembleDebug`

## Known limitations

- Android does not give normal apps a hardware/low-power wake word like
  "Hey Google". Optimus listens through a regular foreground service, so it
  **uses extra battery** and shows a permanent notification + mic indicator
  while listening.
- Aggressive OEM battery savers (OnePlus/OxygenOS especially) can still kill
  the service — the battery-exemption step above reduces this.
- Opening the target app from the lock screen works only as far as Android
  allows; on some devices you may need to unlock first.
- Recognition is tuned for the single word "Optimus" with a small English
  model — it can occasionally miss or false-trigger in noisy environments.
