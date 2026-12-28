const fs = require("node:fs");
const path = require("node:path");

/**
 * La partida en un archivo, en su propia carpeta: es la que se declara en Steam Cloud. Se escribe en uno
 * nuevo y recién entonces se reemplaza, así un corte de luz no la rompe. El anterior queda de respaldo.
 */
function createSaves(dir) {
  const file = path.join(dir, "partida.json");
  const backup = path.join(dir, "partida.anterior.json");
  fs.mkdirSync(dir, { recursive: true });

  const read = (from) => {
    try {
      const data = JSON.parse(fs.readFileSync(from, "utf8"));
      return data && typeof data === "object" && !Array.isArray(data) ? data : null;
    } catch {
      return null;
    }
  };
  const current = read(file);
  const data = current ?? read(backup) ?? {};
  // si el archivo estaba roto, no pisa el respaldo bueno con él
  let sound = current !== null;

  function write(key, value) {
    if (typeof key !== "string" || (value !== null && typeof value !== "string")) return;
    if (value === null) delete data[key];
    else data[key] = value;
    try {
      fs.writeFileSync(`${file}.nuevo`, JSON.stringify(data));
      if (sound) fs.copyFileSync(file, backup);
      fs.renameSync(`${file}.nuevo`, file);
      sound = true;
    } catch (e) {
      console.error("No se pudo guardar la partida:", e.message);
    }
  }

  return { all: () => ({ ...data }), write };
}

module.exports = { createSaves };
