import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        obsidian: "#090909",
        graphite: {
          DEFAULT: "#171717",
          surface: "#121212",
          elevated: "#1D1D1F",
          border: "#27272A",
        },
        titanium: {
          DEFAULT: "#BFC2C7",
          muted: "#929292",
          dim: "#5C5F66",
        },
        crimson: {
          DEFAULT: "#D7193F",
          hover: "#B81435",
          muted: "#7F1D1D",
        },
        borderSubtle: "#242428",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        display: ["var(--font-space-grotesk)", "var(--font-inter)", "sans-serif"],
        editorial: ["var(--font-sora)", "var(--font-space-grotesk)", "sans-serif"],
        mono: ["var(--font-jetbrains-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      boxShadow: {
        "titanium-sm": "0 1px 0 0 rgba(191,194,199,0.08), inset 0 1px 0 0 rgba(255,255,255,0.04)",
        "graphite-lg": "0 20px 50px -12px rgba(0,0,0,0.85), 0 0 0 1px rgba(191,194,199,0.1)",
        "crimson-glow": "0 0 24px -4px rgba(215,25,63,0.35)",
      },
      backgroundImage: {
        "netra-radial": "radial-gradient(ellipse at top, rgba(191,194,199,0.06), transparent 60%)",
        "netra-crimson-radial": "radial-gradient(circle at center, rgba(215,25,63,0.14), transparent 65%)",
      },
    },
  },
  plugins: [],
};

export default config;
