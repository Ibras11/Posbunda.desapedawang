import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class", 
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eff7f0", 100: "#dcefe0", 200: "#bcdfc4", 300: "#8cc991",
          400: "#4ea85c", 500: "#104F17", 600: "#0c3d12", 700: "#0a2f0e",
          800: "#071f09", 900: "#031405"
        }
      },
      fontFamily: { sans: ["system-ui", "-apple-system", "Segoe UI", "sans-serif"] }
    }
  },
  plugins: []
};

export default config;