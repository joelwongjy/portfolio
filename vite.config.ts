import { defineConfig } from "vite";
export default defineConfig({ base: "./", server: { port: 4400, strictPort: true, hmr: false, watch: { ignored: ["**/shots/**", "**/refs/**", "**/data/**"] } }, build: { target: "es2022", rollupOptions: { output: { entryFileNames: "assets/[name].js", chunkFileNames: "assets/[name].js", assetFileNames: "assets/[name][extname]" } } } });
