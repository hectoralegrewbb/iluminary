import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";

const at = (path: string) => fileURLToPath(new URL(path, import.meta.url));
const MAX_BYTES = 5_000_000;

/** Con `npm run dev`, el editor puede guardar los niveles directo en el proyecto. */
function saveLevels(): Plugin {
  return {
    name: "guardar-niveles",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use("/__niveles", (req, res) => {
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
            const data = JSON.parse(body) as { levels?: unknown };
            if (!Array.isArray(data.levels)) return reply(400, "Falta la lista de niveles");
            await writeFile(at("./src/game/customLevels.json"), `${JSON.stringify({ levels: data.levels }, null, 1)}\n`);
            reply(200, "ok");
          } catch {
            reply(400, "No se pudo guardar");
          }
        });
      });
    },
  };
}

/** `--mode prueba`: la misma página, con su propia partida guardada, para probar algo sin tocar lo publicado. */
export default defineConfig(({ mode }) => ({
  base: "./",
  define: mode === "prueba" ? { "import.meta.env.VITE_SAVE_KEY": JSON.stringify("iluminary-prueba-cloacas") } : {},
  plugins: [saveLevels()],
  resolve: { alias: { "@": at("./src") } },
  worker: { format: "es" },
  build: {
    target: "es2020",
    assetsInlineLimit: 0,
    rollupOptions: { input: { index: at("./index.html"), editor: at("./editor.html") } },
  },
}));
