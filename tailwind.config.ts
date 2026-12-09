import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: "#121417", soft: "#4A4F57", muted: "#5A5F68" },
        paper: "#F6F6F2",
        line: "#E6E6E0",
        brand: { DEFAULT: "#2F55E4", dark: "#1F3FB8", soft: "#E3E9FF" },
        ember: { DEFAULT: "#FF7A3D", soft: "#FFF4EE", dark: "#A8420F" },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
