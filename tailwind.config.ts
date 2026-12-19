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
        // Brush green: `brush` for fills and rings, `brushink` for text.
        brush: "rgb(var(--brush) / <alpha-value>)",
        brushink: "rgb(var(--brush-ink) / <alpha-value>)",
        // Red, only for warnings: `danger` for fills and rings, `dangerink` for text.
        danger: "rgb(var(--danger) / <alpha-value>)",
        dangerink: "rgb(var(--danger-ink) / <alpha-value>)",
        rift: { ground: "#2b4a2d", deep: "#1b3220", lane: "#385a37", river: "#35646a", path: "#e4f5c4" },
      },
      // Headings in Manrope: a little tighter than the default, a little more for the largest titles.
      letterSpacing: { tighter: "-0.03em", tight: "-0.02em" },
      fontFamily: {
        sans: ["var(--font-body)", "system-ui", "sans-serif"],
        display: ["var(--font-body)", "system-ui", "sans-serif"],
        tough: ["var(--font-tough)", "system-ui", "sans-serif"],
      },
    },
  },
} satisfies Config
