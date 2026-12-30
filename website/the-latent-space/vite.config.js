import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Mirrors the vercel.json rewrite so the standalone page also opens in dev and preview.
const serveSunPointer = (server) => {
  server.middlewares.use((req, _res, next) => {
    if (/^\/products\/sunpointer\/?(\?|$)/.test(req.url)) req.url = "/products/sunpointer/index.html";
    next();
  });
};

export default defineConfig({
  plugins: [
    react(),
    { name: "sunpointer-page", configureServer: serveSunPointer, configurePreviewServer: serveSunPointer },
  ],
  build: {
    outDir: "dist",
    sourcemap: true,
  },
});
