import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        core: {
          bg: "#070B12",
          panel: "#0E1624",
          border: "rgba(255,255,255,.12)",
          green: "#42F5A7",
          blue: "#6EA8FE",
          red: "#FF5D6C",
          yellow: "#FFD166"
        }
      },
      boxShadow: {
        premium: "0 24px 90px rgba(0,0,0,.45)"
      },
      borderRadius: {
        xl2: "1.35rem"
      }
    },
  },
  plugins: [],
};
export default config;
