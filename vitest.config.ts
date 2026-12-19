import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["src/test/setup.ts"],
    coverage: {
      provider: "v8",
      include: ["src/lib/**", "src/hooks/**"],
      exclude: ["**/__tests__/**", "src/lib/chains/types.ts", "src/lib/solana.ts"],
      thresholds: { lines: 95, statements: 95, functions: 85, branches: 85 },
    },
  },
});
