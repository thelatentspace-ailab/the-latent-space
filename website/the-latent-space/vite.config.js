import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Mirrors the vercel.json rewrite so the standalone pages also open in dev and preview.
const serveStandalone = (server) => {
  server.middlewares.use((req, _res, next) => {
    const page = req.url.match(/^\/products\/(sunpointer|home-sunlight|shady-seat|busradar-blr)\/?(\?|$)/);
    if (page) req.url = `/products/${page[1]}/index.html`;
    next();
  });
};

export default defineConfig({
  plugins: [
    react(),
    { name: "standalone-pages", configureServer: serveStandalone, configurePreviewServer: serveStandalone },
  ],
  build: {
    outDir: "dist",
    sourcemap: true,
  },
});
