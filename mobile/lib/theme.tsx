import React, { createContext, useContext } from "react";
import { Platform } from "react-native";
import { useStore } from "./useStore.tsx";

// Unslop direction, shared with the web app: warm paper neutrals, one deep
// marigold accent, serif display type, quiet chrome. Every screen reads
// colours from this object — no scattered hex values in components.

export interface Theme {
  bg: string;
  surface: string;
  raised: string;
  border: string;
  text: string;
  text2: string;
  muted: string;
  accent: string;
  onAccent: string;
  danger: string;
  coverText: string;
  serif: string;
  sans: string;
}

const SERIF = Platform.select({ ios: "Georgia", android: "serif", default: "Georgia" }) as string;
const SANS = Platform.select({ ios: "System", android: "sans-serif", default: "System" }) as string;

export const DARK_THEME: Theme = {
  bg: "#161513",
  surface: "#1c1a18",
  raised: "#262421",
  border: "#35312c",
  text: "#efe9de",
  text2: "#c9c0b0",
  muted: "#9a917f",
  accent: "#dda448",
  onAccent: "#1f1b16",
  danger: "#e08a7a",
  coverText: "#f3ead9",
  serif: SERIF,
  sans: SANS,
};

export const LIGHT_THEME: Theme = {
  bg: "#f7f4ee",
  surface: "#fdfbf7",
  raised: "#efe9dd",
  border: "#ddd5c5",
  text: "#1f1b16",
  text2: "#4d463a",
  muted: "#7d7462",
  accent: "#9a6206",
  onAccent: "#fdfbf7",
  danger: "#b0402c",
  coverText: "#f3ead9",
  serif: SERIF,
  sans: SANS,
};

const ThemeContext = createContext<Theme>(DARK_THEME);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [store] = useStore();
  const theme = store.profile.theme === "light" ? LIGHT_THEME : DARK_THEME;
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  return useContext(ThemeContext);
}
