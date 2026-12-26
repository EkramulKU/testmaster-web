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
          DEFAULT: "#141833",
          dark: "#0B1038",
          light: "#1B2266",
        },
        gold: {
          DEFAULT: "#FFB41F",
          light: "#FFC64D",
          pale: "#EEF0FF",
          ink: "#1D1400",
        },
        burgundy: {
          DEFAULT: "#3B44C9",
          dark: "#2B33A6",
        },
        cobalt: {
          DEFAULT: "#3B44C9",
          dark: "#2B33A6",
        },
        discount: "#E8356D",
        muted: "#5D6280",
        cream: "#F5F6FB",
      },
      boxShadow: {
        card: "0 8px 24px rgba(27, 34, 102, 0.08)",
        tile: "0 6px 20px rgba(27, 34, 102, 0.06)",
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
