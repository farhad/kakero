import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": "http://localhost:4174"
    }
  },
  test: {
    environment: "jsdom",
    exclude: ["dist/**", "dist-server/**", "node_modules/**"],
    globals: true,
    setupFiles: "./vitest.setup.ts"
  }
});
