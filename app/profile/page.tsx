"use client";
import { useEffect, useState } from "react";
import { Moon, Sun, Trash2 } from "lucide-react";
import { useStore } from "@/lib/useStore";
import { STATIC_MODE } from "@/lib/mode";
import { clearAllData } from "@/lib/store";
import type { LanguagePref } from "@/lib/types";

interface Status { aiConfigured: boolean; engine: string; model: string | null }

export default function ProfilePage() {
  const [store, update, ready] = useStore();
  const [status, setStatus] = useState<Status | null>(null);

  useEffect(() => {
    // Static export (GitHub Pages) has no server to ask — the local engine
    // is the engine, so report it directly instead of fetching a route
    // that does not exist there.
    if (STATIC_MODE) {
      setStatus({ aiConfigured: false, engine: "local", model: null });
      return;
    }
    fetch("/api/status").then((r) => r.json()).then(setStatus).catch(() => setStatus(null));
  }, []);

  const dark = store.profile.theme === "dark";
  const convCount = Object.keys(store.conversations).length;

  return (
    <div>
      <header className="page-head">
        <div>
          <h1 className="page-title">Profile and settings</h1>
          <p className="page-sub">You are reading as a guest. Everything is stored only on this device.</p>
        </div>
      </header>

      {!ready ? <div className="skeleton" /> : (
        <div className="form">
          <div className="field">
            <label htmlFor="display-name">Display name</label>
            <input
              id="display-name" className="input" value={store.profile.name}
              onChange={(e) => update((s) => ({ ...s, profile: { ...s.profile, name: e.target.value } }))}
              placeholder="What should characters and the home screen call you"
            />
            <span className="hint">Characters can also learn your name when you tell them in chat — try “my name is …” or “mera naam … hai”.</span>
          </div>

          <div className="field">
            <label htmlFor="lang">Language preference</label>
            <select
              id="lang" className="select" value={store.profile.language}
              onChange={(e) => update((s) => ({ ...s, profile: { ...s.profile, language: e.target.value as LanguagePref } }))}
            >
              <option value="auto">Auto — match the message</option>
              <option value="en">English</option>
              <option value="hi">Hindi</option>
              <option value="hinglish">Hinglish</option>
            </select>
          </div>

          <div className="toggle-row">
            <div>
              <div style={{ fontWeight: 500 }}>Theme</div>
              <div className="meta">{dark ? "Dark — night reading" : "Light — paper in daylight"}</div>
            </div>
            <button
              type="button" className="btn btn-secondary"
              onClick={() => update((s) => ({ ...s, profile: { ...s.profile, theme: dark ? "light" : "dark" } }))}
            >
              {dark ? <Sun size={18} strokeWidth={1.5} /> : <Moon size={18} strokeWidth={1.5} />}
              {dark ? "Light" : "Dark"}
            </button>
          </div>

          <div className="toggle-row">
            <div>
              <div style={{ fontWeight: 500 }}>AI engine</div>
              <div className="meta">
                {status === null
                  ? "Checking…"
                  : status.aiConfigured
                    ? `Server AI configured (${status.model}) — replies come from the configured model, with memory and relationship rules applied server-side`
                    : "Local story engine — no server AI key is configured, so replies are generated on this device by the built-in engine"}
              </div>
            </div>
          </div>

          <div className="toggle-row">
            <div>
              <div style={{ fontWeight: 500 }}>Account</div>
              <div className="meta">Guest mode is on. Email and Google sign-in are coming soon — not available in this version, and nothing here pretends otherwise.</div>
            </div>
          </div>

          <div className="toggle-row">
            <div>
              <div style={{ fontWeight: 500 }}>Delete all conversations</div>
              <div className="meta">{convCount} conversation{convCount === 1 ? "" : "s"} on this device. Characters and favorites stay.</div>
            </div>
            <button
              type="button" className="btn btn-danger"
              disabled={convCount === 0}
              onClick={() => {
                if (window.confirm("Delete all conversations? Memories and relationship progress will be lost.")) {
                  update((s) => ({ ...s, conversations: {} }));
                }
              }}
            >
              <Trash2 size={18} strokeWidth={1.5} /> Delete
            </button>
          </div>

          <div className="toggle-row" style={{ borderBottom: "none" }}>
            <div>
              <div style={{ fontWeight: 500 }}>Clear all data</div>
              <div className="meta">Removes your profile, favorites, conversations and created characters from this device.</div>
            </div>
            <button
              type="button" className="btn btn-danger"
              onClick={() => {
                if (window.confirm("Clear all KahaaniAI data from this device? This cannot be undone.")) {
                  clearAllData();
                  window.location.reload();
                }
              }}
            >
              <Trash2 size={18} strokeWidth={1.5} /> Clear all
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
