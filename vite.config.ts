import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  // Served from GitHub Pages at https://jonalgarza.github.io/phantom-lab/
  base: "/phantom-lab/",
  build: {
    rolldownOptions: {
      output: {
        // Rarely-changing vendors get their own long-cached chunk.
        codeSplitting: {
          groups: [
            { name: "react-vendor", test: /[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
            { name: "i18n", test: /[\\/]node_modules[\\/](i18next|react-i18next)[\\/]/ },
          ],
        },
      },
    },
  },
  plugins: [react(), tailwindcss()],
});
