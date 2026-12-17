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
        rift: { ground: "#2b4a2d", deep: "#1b3220", lane: "#385a37", river: "#35646a", path: "#e4f5c4" },
      },
      fontFamily: {
        sans: ["var(--font-geist)", "system-ui", "sans-serif"],
        display: ["var(--font-montserrat)", "system-ui", "sans-serif"],
      },
    },
  },
} satisfies Config
