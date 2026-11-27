import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        serif: ["var(--font-serif)", "Georgia", "serif"],
      },
      colors: {
        // Mağaza vitrini tema renkleri (CSS değişkenleriyle dinamik)
        t: {
          bg: "rgb(var(--t-bg) / <alpha-value>)",
          surface: "rgb(var(--t-surface) / <alpha-value>)",
          primary: "rgb(var(--t-primary) / <alpha-value>)",
          "primary-fg": "rgb(var(--t-primary-fg) / <alpha-value>)",
          accent: "rgb(var(--t-accent) / <alpha-value>)",
          text: "rgb(var(--t-text) / <alpha-value>)",
          muted: "rgb(var(--t-muted) / <alpha-value>)",
          border: "rgb(var(--t-border) / <alpha-value>)",
        },
        // Platform (landing / panel) renkleri
        brand: {
          50: "#ecfdf5",
          100: "#d1fae5",
          200: "#a7f3d0",
          500: "#10b981",
          600: "#059669",
          700: "#047857",
          800: "#065f46",
          900: "#064E3B",
          950: "#022c22",
        },
        gold: {
          300: "#e6cf8f",
          400: "#d6b45f",
          500: "#c9a24a",
          600: "#b08a36",
        },
        rose: {
          dust: "#D9777F",
        },
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(16px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        "slide-in-right": {
          "0%": { transform: "translateX(100%)" },
          "100%": { transform: "translateX(0)" },
        },
        "slide-in-up": {
          "0%": { transform: "translateY(100%)" },
          "100%": { transform: "translateY(0)" },
        },
        "scale-in": {
          "0%": { opacity: "0", transform: "scale(0.95)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
        float: {
          "0%,100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-8px)" },
        },
        pop: {
          "0%": { transform: "scale(1)" },
          "50%": { transform: "scale(1.15)" },
          "100%": { transform: "scale(1)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.6s cubic-bezier(0.22,1,0.36,1) both",
        "fade-in": "fade-in 0.3s ease-out both",
        "slide-in-right": "slide-in-right 0.35s cubic-bezier(0.22,1,0.36,1) both",
        "slide-in-up": "slide-in-up 0.35s cubic-bezier(0.22,1,0.36,1) both",
        "scale-in": "scale-in 0.25s cubic-bezier(0.22,1,0.36,1) both",
        float: "float 5s ease-in-out infinite",
        pop: "pop 0.3s ease-out",
      },
    },
  },
  plugins: [],
};

export default config;
