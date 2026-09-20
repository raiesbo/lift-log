import { defineConfig, type Plugin } from "vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import babel from "@rolldown/plugin-babel";
import { VitePWA } from "vite-plugin-pwa";

// The faces the first screen is set in: body prose, the h1 and the readouts, and the condensed
// cut every label, nav tab and button wears. The other three (Barlow 500 and 700, Barlow
// Condensed 600) are reached further in and are left to be discovered normally.
const PRELOADED_FONTS = ["barlow-400", "barlow-600", "barlow-condensed-700"];

/**
 * Preloads those three from `index.html`.
 *
 * Without it the browser cannot know a font exists until it has fetched *and parsed* the
 * stylesheet that declares it, so on a cold first load the lettering starts a round trip behind
 * the CSS and the app paints its opening frame in the fallback grotesque. The filenames are
 * content-hashed, so they have to be read out of the bundle rather than written down here.
 */
function preloadFonts(): Plugin {
  return {
    name: "lift-log:preload-fonts",
    transformIndexHtml: {
      order: "post",
      handler(_html, ctx) {
        const fonts = Object.keys(ctx.bundle ?? {}).filter((file) =>
          PRELOADED_FONTS.some((name) => file.includes(`/${name}-`) && file.endsWith(".woff2")),
        );

        return fonts.map((file) => ({
          tag: "link",
          attrs: {
            rel: "preload",
            as: "font",
            type: "font/woff2",
            href: `/${file}`,
            // Fonts are fetched in CORS mode whatever their origin, so a preload without this
            // is a second, uncredited fetch of the same file rather than a warm cache hit.
            crossorigin: "anonymous",
          },
          injectTo: "head-prepend" as const,
        }));
      },
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        /*
         * Dexie gets its own chunk by name rather than by the bundler's judgement.
         *
         * It was a separate chunk for a long time without being asked to be — it is reachable from
         * the eager Log page *and* from four split routes, which is the shape the chunker hoists on
         * its own. That is a heuristic, not a contract, and it flipped: an unrelated edit to the
         * stores merged 98KB of it into the entry, which changed the launch payload by about a
         * kilobyte and the chunk-size warning from silent to firing. `client/CLAUDE.md` treats that
         * warning as the signal that something large landed on the launch path, so a false one costs
         * the next person the same investigation it cost this one.
         *
         * Naming it also buys the thing the heuristic never guaranteed: the database layer changes
         * far less often than the app does, so it keeps its hash — and its place in the precache —
         * across builds that only touch our own code.
         */
        manualChunks(id: string) {
          if (id.includes('node_modules/dexie')) return 'dexie'
          /*
           * The exercise catalog and its 91 inlined drawings, for the same reason — and this one
           * had already gone wrong the way the note above describes. The art is reachable from the
           * eager Log page (the picker shows one at first paint) and from the Exercises route, so
           * the chunker hoists it; adding the i18n layer changed the sharing graph enough to flip
           * *how*, and it came out as a 135KB chunk named `compiler-runtime` after whichever module
           * Rollup happened to pick. A chunk named for something it does not contain is a debugging
           * trap, and an unpinned one re-hashes — and re-enters the precache — on unrelated edits.
           *
           * Both catalogs ride with it: `messages/en` is the fallback every locale falls back to,
           * so it is eager by design. `messages/es` is `import()`ed and stays its own chunk, which
           * `check:pwa` asserts.
           */
          if (id.includes('/src/assets/exercises/') || id.includes('/src/data/exercises')) return 'exercise-catalog'
        },
      },
    },
  },
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    preloadFonts(),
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
        // `id` pins the app's identity independently of `start_url`, so a later change to the
        // start route updates the installed app rather than installing a second copy beside it.
        id: "/",
        name: "Lift Log",
        short_name: "Lift Log",
        description: "Track your lifts, fully offline.",
        /*
         * One build, one manifest, one `lang` — the spec has no per-locale field, so the
         * installed app's name, description and launcher shortcuts stay English whatever the
         * in-app language is set to. Those are the surfaces the app can never re-render, and two
         * of the three are brand strings anyway (PRODUCT.md, "Brand Commitments").
         *
         * Shipping a second `manifest-es.webmanifest` and swapping the <link> is not the fix:
         * `.webmanifest` is not in `workbox.globPatterns` below, and today's is precached only
         * because this plugin injects it into the precache itself — so a hand-added one would be
         * absent offline, on the very file that gates installability.
         *
         * `<html lang>` is the half that does follow the setting; `store/localeStore.ts` rewrites
         * it before the first render. `check:pwa` pins both halves so they cannot drift.
         */
        lang: "en",
        dir: "ltr",
        // Both are `--mat-900`, the app's real dark ground. They must equal each other and the two
        // `<meta name="theme-color">` tags in index.html and STATUS_BAR_COLOR in themeStore.ts —
        // a background_color that disagrees paints a visible tonal step on every cold launch,
        // between the splash and the app's first frame. check-pwa-build.ts asserts the value.
        theme_color: "#1a1917",
        background_color: "#1a1917",
        display: "standalone",
        display_override: ["standalone", "minimal-ui"],
        orientation: "portrait",
        categories: ["fitness", "health", "lifestyle"],
        start_url: "/",
        scope: "/",
        // Long-press shortcuts, straight into the three things the app is opened to do. This is
        // aimed squarely at the operating context: many short interactions, standing up, one hand.
        shortcuts: [
          { name: "Log a set", short_name: "Log", url: "/" },
          { name: "Plan a day", short_name: "Plan", url: "/plan" },
          { name: "History", short_name: "History", url: "/history" },
        ],
        icons: [
          { src: "pwa-64x64.png", sizes: "64x64", type: "image/png", purpose: "any" },
          { src: "pwa-192x192.png", sizes: "192x192", type: "image/png", purpose: "any" },
          { src: "pwa-512x512.png", sizes: "512x512", type: "image/png", purpose: "any" },
          {
            src: "maskable-icon-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
          // Android 13+ themed icons tint this layer and draw their own ground. Without it the
          // launcher cannot theme the app at all and falls back to the full-colour adaptive icon,
          // which on a tinted home screen is the one tile that does not belong.
          {
            src: "monochrome-icon-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "monochrome",
          },
        ],
      },
    }),
  ],
});
