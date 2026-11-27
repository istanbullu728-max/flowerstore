import type { CSSProperties } from "react";
import type { ThemeId } from "./types";

export interface ThemeInfo {
  id: ThemeId;
  name: string;
  tagline: string;
  description: string;
  vars: Record<string, string>;
}

export const THEMES: Record<ThemeId, ThemeInfo> = {
  botanical_luxury: {
    id: "botanical_luxury",
    name: "Zümrüt & Altın Butik",
    tagline: "Botanical Luxury",
    description: "Koyu zümrüt, krem zemin ve altın detaylar. Lüks butik çiçekçi hissi.",
    vars: {
      "--t-bg": "#FAF8F5",
      "--t-surface": "#FFFFFF",
      "--t-primary": "#064E3B",
      "--t-primary-fg": "#FAF8F5",
      "--t-accent": "#B8923A",
      "--t-text": "#1C1917",
      "--t-muted": "#78716C",
      "--t-border": "#E7E0D3",
    },
  },
  modern_pastel: {
    id: "modern_pastel",
    name: "Pudra & Adaçayı Minimal",
    tagline: "Modern Pastel",
    description: "Yumuşak kırık beyaz, adaçayı yeşili ve gül kurusu. Modern, yuvarlak hatlı.",
    vars: {
      "--t-bg": "#FBF8F4",
      "--t-surface": "#FFFFFF",
      "--t-primary": "#4A7C59",
      "--t-primary-fg": "#FFFFFF",
      "--t-accent": "#D9777F",
      "--t-text": "#2F3A33",
      "--t-muted": "#7E8A82",
      "--t-border": "#EDE6DC",
    },
  },
};

function hexToChannels(hex: string): string {
  const h = hex.replace("#", "");
  return `${parseInt(h.slice(0, 2), 16)} ${parseInt(h.slice(2, 4), 16)} ${parseInt(h.slice(4, 6), 16)}`;
}

/** Tailwind opaklık (/60) desteği için renkler "r g b" kanalları olarak CSS değişkenine yazılır. */
export function themeStyle(id: ThemeId): CSSProperties {
  const vars = (THEMES[id] ?? THEMES.botanical_luxury).vars;
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(vars)) out[k] = hexToChannels(v);
  return out as CSSProperties;
}

export function isThemeId(v: unknown): v is ThemeId {
  return v === "botanical_luxury" || v === "modern_pastel";
}

export const DEFAULT_CATEGORIES = [
  "Güller",
  "Orkideler",
  "Buketler",
  "Saksı Çiçekleri",
  "Çelenk & Açılış",
];
