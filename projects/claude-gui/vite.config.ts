import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  root: "frontend",
  publicDir: "public",
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      "/api": {
        target: "http://127.0.0.1:8000",
        changeOrigin: true,
        // Browsers omit the Origin header on same-origin GETs, but the
        // backend requires an allowed Origin on every /api request.  Only
        // set it when the browser did not send one -- never override an
        // Origin the browser actually shipped.
        configure(proxy) {
          proxy.on('proxyReq', (proxyReq) => {
  const site = proxyReq.getHeader('sec-fetch-site');
  if (!proxyReq.getHeader('origin') && (!site || site === 'same-origin')) {
    proxyReq.setHeader('Origin', 'http://localhost:5173');
  }
});
        },
      },
    },
  },
  build: {
    outDir: "../dist",
    emptyOutDir: true,
  },
});
