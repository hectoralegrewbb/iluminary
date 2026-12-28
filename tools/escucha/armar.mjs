import { build } from "esbuild";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

/** Arma la página para escuchar los temas propuestos en un solo archivo: `npm run escucha`. */
const out = await build({ entryPoints: ["tools/escucha/page.ts"], bundle: true, minify: true, format: "iife", alias: { "@": "./src" }, write: false, logLevel: "warning" });
const code = out.outputFiles[0].text.replaceAll("</script", "<\\/script");
mkdirSync("node_modules/.cache/escucha", { recursive: true });
writeFileSync("node_modules/.cache/escucha/index.html", readFileSync("tools/escucha/page.html", "utf8").replace("/*APP*/", () => code));
console.log("node_modules/.cache/escucha/index.html");
