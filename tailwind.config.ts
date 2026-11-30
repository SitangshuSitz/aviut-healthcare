import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}", // badge colours live in lib/labels.ts
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          navy: "#12305B",
          blue: "#2E6FB0",
          red: "#E4463B",
          gold: "#D8A945",
          green: "#5FA35A",
          ink: "#0F1B2D",
          bg: "#F7F5F0", // warm cream, same as aviut.in
          sun: "#F4C67B", // gold highlight used on aviut.in
        },
      },
      fontFamily: {
        // SF Pro on Apple devices, Inter (loaded in app/layout.tsx) everywhere else
        sans: ["-apple-system", "BlinkMacSystemFont", "var(--font-inter)", "Inter", "Segoe UI", "Roboto", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 3px rgba(15,27,45,0.08), 0 1px 2px rgba(15,27,45,0.06)",
      },
    },
  },
  plugins: [],
};

export default config;
