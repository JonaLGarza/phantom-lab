import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  // Served from GitHub Pages at https://jonalgarza.github.io/phantom-lab/
  base: "/phantom-lab/",
  build: {
    rollupOptions: {
      output: {
        // Rarely-changing vendors get their own long-cached chunk.
        manualChunks: {
          "react-vendor": ["react", "react-dom", "react-dom/client"],
          i18n: ["i18next", "react-i18next"],
        },
      },
    },
  },
  plugins: [react(), tailwindcss()],
});
