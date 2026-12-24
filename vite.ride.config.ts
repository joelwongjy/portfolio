import { defineConfig } from "vite";
// The ride page is built on its own, after the park, so the park's files come out exactly as they always have.
export default defineConfig({ base: "./", build: { target: "es2022", emptyOutDir: false, copyPublicDir: false, assetsDir: "ride-assets", modulePreload: { polyfill: false }, rollupOptions: { input: "ride.html", output: { entryFileNames: "ride-assets/[name].js", chunkFileNames: "ride-assets/[name].js", assetFileNames: "ride-assets/[name][extname]" } } } });
