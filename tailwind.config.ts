import type { Config } from "tailwindcss"

const shades = [50, 100, 200, 300, 400, 500, 600, 700, 900]

export default {
  darkMode: ["class"],
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      // A step under Tailwind's own sizes from `base` up. The two smallest stay as they are, to stay readable.
      fontSize: {
        base: ["0.9375rem", "1.5rem"],
        lg: ["1.0625rem", "1.625rem"],
        xl: ["1.1875rem", "1.75rem"],
        "2xl": ["1.375rem", "1.875rem"],
        "3xl": ["1.625rem", "2.125rem"],
        "4xl": ["2rem", "2.375rem"],
      },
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
