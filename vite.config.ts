import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";

const at = (path: string) => fileURLToPath(new URL(path, import.meta.url));
const MAX_BYTES = 5_000_000;

/** Con `npm run dev`, los editores guardan directo en el proyecto: niveles y textos. */
const SAVES = [
  { url: "/__niveles", key: "levels", file: "./src/game/customLevels.json" },
  { url: "/__textos", key: "texts", file: "./src/game/texts/customTexts.json" },
] as const;

function saveEdits({ url, key, file }: (typeof SAVES)[number]): Plugin {
  return {
    name: `guardar-${key}`,
    apply: "serve",
    configureServer(server) {
      server.middlewares.use(url, (req, res) => {
        const reply = (code: number, text: string) => {
          res.statusCode = code;
          res.end(text);
        };
        const origin = req.headers.origin;
        if (req.method !== "POST" || !origin || new URL(origin).host !== req.headers.host) return reply(403, "Solo desde el editor");
        let body = "";
        req.on("data", (part) => {
          body += part;
          if (body.length > MAX_BYTES) req.destroy();
        });
        req.on("end", async () => {
          try {
            const list = (JSON.parse(body) as Record<string, unknown>)[key];
            if (!Array.isArray(list)) return reply(400, "Falta la lista");
            await writeFile(at(file), `${JSON.stringify({ [key]: list }, null, 1)}\n`);
            reply(200, "ok");
          } catch {
            reply(400, "No se pudo guardar");
          }
        });
      });
    },
  };
}

/** Día y hora de esta versión, en hora argentina. */
const builtAt = () => new Date().toLocaleString("es-AR", { timeZone: "America/Argentina/Buenos_Aires", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).replace(",", "");

/** `--mode prueba`: la misma página, con su propia partida guardada, para probar algo sin tocar lo publicado. */
export default defineConfig(({ mode }) => ({
  base: "./",
  define: { __BUILT__: JSON.stringify(builtAt()), ...(mode === "prueba" ? { "import.meta.env.VITE_SAVE_KEY": JSON.stringify("iluminary-prueba-cloacas") } : {}) },
  plugins: SAVES.map(saveEdits),
  resolve: { alias: { "@": at("./src") } },
  worker: { format: "es" },
  build: {
    target: "es2020",
    assetsInlineLimit: 0,
    rollupOptions: { input: { index: at("./index.html"), editor: at("./editor.html") } },
  },
}));
