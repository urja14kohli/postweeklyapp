import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    port: 8000,
    allowedHosts: true,
    proxy: {
      "/api": {
        target: "https://localhost:3000",
        changeOrigin: true,
        timeout: 120000,
        secure: false,
      },
      "/uploads": {
        target: "https://localhost:3000",
        changeOrigin: true,
        secure: false,
      },
    },
  },
});
