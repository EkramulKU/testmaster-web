import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: "#132347",
          dark: "#0C1730",
          light: "#1E3568",
        },
        gold: {
          DEFAULT: "#B08A32",
          light: "#D4B363",
          pale: "#F6EFE0",
        },
        burgundy: {
          DEFAULT: "#7C1D30",
          dark: "#5C1423",
        },
        cream: "#FAF6EE",
      },
      fontFamily: {
        sans: ["var(--font-hind-siliguri)", "system-ui", "sans-serif"],
        serif: ["var(--font-playfair)", "Georgia", "serif"],
      },
    },
  },
  plugins: [],
};

export default config;
