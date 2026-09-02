import { defineConfig } from "vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import babel from "@rolldown/plugin-babel";
import { VitePWA } from "vite-plugin-pwa";

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: false,
      includeAssets: ["logo.svg"],
      // vite-plugin-pwa only turns these on by itself when injectRegister is
      // 'auto'/unset. We register manually (injectRegister: false), so they have
      // to be set by hand — without them a new service worker parks in 'waiting'
      // forever, autoUpdate's 'activated' listener never fires, and installed
      // clients stay stranded on a stale build.
      workbox: {
        skipWaiting: true,
        clientsClaim: true,
        // Workbox's default glob is `**/*.{js,wasm,css,html}`, so the self-hosted
        // woff2 files would be fetched from the network on first paint and simply
        // never arrive offline — the app would lose its lettering in exactly the
        // basement-gym case it exists for. Widening the glob is what precaches them.
        globPatterns: ["**/*.{js,wasm,css,html,woff2}"],
      },
      manifest: {
        name: "Lift Log",
        short_name: "Lift Log",
        description: "Track your lifts, fully offline.",
        theme_color: "#16181a",
        background_color: "#16181a",
        display: "standalone",
        start_url: "/",
        scope: "/",
        icons: [
          { src: "pwa-64x64.png", sizes: "64x64", type: "image/png" },
          { src: "pwa-192x192.png", sizes: "192x192", type: "image/png" },
          { src: "pwa-512x512.png", sizes: "512x512", type: "image/png" },
          {
            src: "maskable-icon-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
    }),
  ],
});
