import type { Config } from "tailwindcss"

const shades = [50, 100, 200, 300, 400, 500, 600, 700, 900]

export default {
  darkMode: ["class"],
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Neutrals invert in dark mode (see globals.css), same approach as kimcaleb.com.
        paper: "rgb(var(--paper) / <alpha-value>)",
        ink: "rgb(var(--ink) / <alpha-value>)",
        gray: Object.fromEntries(shades.map((s) => [s, `rgb(var(--gray-${s}) / <alpha-value>)`])),
        // The lime accent (named for the brush it started as): `brush` for fills and lines, `brushink` for lime text,
        // `onbrush` for text on a lime fill.
        brush: "rgb(var(--brush) / <alpha-value>)",
        brushink: "rgb(var(--brush-ink) / <alpha-value>)",
        onbrush: "rgb(var(--on-brush) / <alpha-value>)",
        // Red, only for warnings: `danger` for fills and rings, `dangerink` for text.
        danger: "rgb(var(--danger) / <alpha-value>)",
        dangerink: "rgb(var(--danger-ink) / <alpha-value>)",
        rift: { ground: "#2b4a2d", deep: "#1b3220", lane: "#385a37", river: "#35646a", path: "#e4f5c4" },
      },
      // Platypi is tuned for this spacing; the defaults are too tight for a serif.
      letterSpacing: { tighter: "-0.035em", tight: "-0.03em" },
      fontFamily: {
        sans: ["var(--font-body)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "Georgia", "serif"],
        tough: ["var(--font-tough)", "system-ui", "sans-serif"],
      },
    },
  },
} satisfies Config
