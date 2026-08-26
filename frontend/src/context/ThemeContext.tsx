import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export const THEMES = [
  { id: "dunkel-rot", label: "Dunkel (Rot)", swatch: "#c0392b" },
  { id: "hell", label: "Hell", swatch: "#a8301f" },
  { id: "wald", label: "Wald (Grün)", swatch: "#3c8a5c" },
  { id: "arkan", label: "Arkan (Blau)", swatch: "#5865c9" },
  { id: "auto", label: "Automatisch (System)", swatch: "linear-gradient(135deg, #16151d 50%, #f5f2ea 50%)" },
] as const;

export type ThemeId = (typeof THEMES)[number]["id"];
type ResolvedThemeId = Exclude<ThemeId, "auto">;
const DEFAULT_THEME: ThemeId = "dunkel-rot";
const STORAGE_KEY = "dnd-creator:theme";

function isThemeId(value: string | null): value is ThemeId {
  return THEMES.some((t) => t.id === value);
}

function readStoredTheme(): ThemeId {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return isThemeId(stored) ? stored : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
}

function systemPrefersDark(): boolean {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches;
}

interface ThemeContextValue {
  theme: ThemeId;
  setTheme: (theme: ThemeId) => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<ThemeId>(readStoredTheme);

  useEffect(() => {
    const applyResolvedTheme = () => {
      const resolved: ResolvedThemeId = theme === "auto" ? (systemPrefersDark() ? "dunkel-rot" : "hell") : theme;
      document.documentElement.setAttribute("data-theme", resolved);
    };
    applyResolvedTheme();

    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // ignore storage failures (e.g. private browsing)
    }

    if (theme !== "auto") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change", applyResolvedTheme);
    return () => media.removeEventListener("change", applyResolvedTheme);
  }, [theme]);

  return <ThemeContext.Provider value={{ theme, setTheme }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}
