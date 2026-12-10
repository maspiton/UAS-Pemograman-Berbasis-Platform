import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  envDir: false,
  base: "./",
  build: {
    outDir: "../.taste-skill/verification-preview",
    emptyOutDir: false,
    rollupOptions: { input: "test/verification-review.html" },
  },
});
