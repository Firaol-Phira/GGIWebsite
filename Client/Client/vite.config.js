import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5174,
    allowedHosts: ["wright-integral-caroline-hardly.trycloudflare.com"],
    proxy: {
      "/uploads": "http://localhost:5000",

      "/api": "http://localhost:5000",
    },
  },
});
