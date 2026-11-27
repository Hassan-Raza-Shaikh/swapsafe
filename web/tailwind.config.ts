import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  safelist: [{ pattern: /^(bg|text|ring)-(good|warn|bad|line|mint|mustard|tomato)(\/(10|30|50))?$/ }, { pattern: /^card-(teal|blush|canvas|ink|mustard|mint|tomato|mist)$/ }],
  theme: {
    extend: {
      boxShadow: { hard: "var(--hard)", "hard-sm": "var(--hard-sm)", "hard-lg": "var(--hard-lg)" },
      colors: {
        bg: "rgb(var(--bg) / <alpha-value>)",
        card: "rgb(var(--card) / <alpha-value>)",
        ink: "rgb(var(--ink) / <alpha-value>)",
        muted: "rgb(var(--muted) / <alpha-value>)",
        line: "rgb(var(--line) / <alpha-value>)",
        brand: "rgb(var(--brand) / <alpha-value>)",
        good: "rgb(var(--good) / <alpha-value>)",
        warn: "rgb(var(--warn) / <alpha-value>)",
        bad: "rgb(var(--bad) / <alpha-value>)",
        canvas: "rgb(var(--canvas) / <alpha-value>)",
        teal: "rgb(var(--teal) / <alpha-value>)",
        blush: "rgb(var(--blush) / <alpha-value>)",
        mustard: "rgb(var(--mustard) / <alpha-value>)",
        mint: "rgb(var(--mint) / <alpha-value>)",
        tomato: "rgb(var(--tomato) / <alpha-value>)",
        mist: "rgb(var(--mist) / <alpha-value>)",
      },
      fontFamily: { display: ["var(--font-display)"], body: ["var(--font-body)"] },
    },
  },
  plugins: [],
};
export default config;
