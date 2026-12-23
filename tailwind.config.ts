import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: "#f6f7fb",
        ink: "#171923",
        muted: "#74798a",
        line: "#e8eaf0",
        brand: "#635bff",
      },
      boxShadow: {
        panel: "0 12px 40px rgba(24, 29, 51, 0.06)",
      },
    },
  },
  plugins: [],
};

export default config;
