import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { defineConfig, type Plugin } from "vite";

const root = new URL("./public/", import.meta.url).pathname;
const files = Object.fromEntries((readdirSync(root, { recursive: true }) as string[]).filter((f) => !f.startsWith("small/") && !/\.(tsv|txt|md)$/.test(f) && statSync(root + f).isFile()).sort().map((f) => {
  const name = createHash("md5").update(readFileSync(root + f)).digest("hex").slice(0, 8);
  return [f, (existsSync(`${root}small/${name}.webp`) ? "*" : "") + name];
}));
const LATER = ["track", "sleds", "dome", "orbit", "halls", "fair", "carousel", "spins", "village", "wood", "beds", "inn", "stations", "cabin", "tunnel", "course", "chalet", "subs", "bazaar", "trail", "fort", "mine", "jungle", "river", "launch"];
const ahead: Plugin = {
  name: "ahead",
  transformIndexHtml: {
    order: "post",
    handler(html, { bundle }) {
      if (!bundle) return html;
      const main = Object.values(bundle).find((c) => c.type === "chunk" && c.facadeModuleId?.endsWith("/src/main.ts")), seen = new Set<string>();
      if (main?.type !== "chunk") throw new Error("no main chunk");
      const add = (f: string) => { const c = bundle[f]; if (seen.has(f) || c?.type !== "chunk") return; seen.add(f); c.imports.forEach(add); };
      add(main.fileName);
      for (const f of main.dynamicImports) { const c = bundle[f]; if (c?.type === "chunk" && !LATER.some((n) => c.facadeModuleId?.includes(`/parts/${n}/`))) add(f); }
      return [...seen].filter((f) => !html.includes(f)).map((f) => ({ tag: "link", attrs: { rel: "modulepreload", crossorigin: true, href: `./${f}` }, injectTo: "head" as const }));
    },
  },
};

export default defineConfig({
  base: "./",
  define: { __FILES__: JSON.stringify(files) },
  plugins: [ahead],
  server: { port: 4400, strictPort: true, hmr: false, watch: { ignored: ["**/shots/**", "**/refs/**", "**/data/**"] } },
  worker: { format: "es" },
  build: { target: "es2022", rollupOptions: { output: { entryFileNames: "assets/[name]-[hash].js", chunkFileNames: "assets/[name]-[hash].js", assetFileNames: "assets/[name]-[hash][extname]" } } },
});
