import { button, byId, el } from "@/editor/dom";
import { download, fileName, saveToProject, type Drafts } from "@/editor/drafts";
import { miniMap } from "@/editor/thumbs";
import { blankDoc, defToDoc, newKey, parseDoc, type LevelDoc } from "@/game/levelDoc";
import { LEVEL_IDS, levelNumber } from "@/game/campaign";
import { DASH_LEVEL, EDITED, LAST_LEVEL, LEVELS } from "@/game/levels";

/** Ventanas del editor: elegir nivel, exportar y ayuda. */

type Host = { open: (doc: LevelDoc) => void; current: () => LevelDoc; drafts: Drafts; say: (text: string, bad?: boolean) => void };

const box = () => byId<HTMLDialogElement>("dialog");

function show(title: string, ...content: HTMLElement[]) {
  const d = box();
  d.replaceChildren(el("header", {}, el("h2", { text: title }), button("Cerrar", () => d.close())), ...content);
  d.setAttribute("aria-label", title);
  if (!d.open) d.showModal();
}

const slotText = (d: LevelDoc) => (d.slot === undefined ? "No va al juego" : d.slot ? `Reemplaza al ${levelNumber(d.slot)}` : "Nivel nuevo");

const STATES = { new: "Borrador", changed: "Con cambios sin guardar", saved: "Guardado en el juego" };

/** Un nivel del juego como borrador propio. */
function fromGame(i: number): LevelDoc {
  const edited = EDITED.find((d) => d.slot === LEVELS[i].id);
  // sale del nivel ya armado, para que traiga los textos corregidos
  return { ...defToDoc(LEVELS[i], edited?.dash ?? i >= DASH_LEVEL), ...(edited && { key: edited.key }), slot: LEVEL_IDS[i] };
}

export function createDialogs(host: Host) {
  function start(doc: LevelDoc) {
    host.open(doc);
    box().close();
  }

  function pickFile() {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json,application/json";
    input.addEventListener("change", async () => {
      const file = input.files?.[0];
      if (!file) return;
      try {
        const raw = JSON.parse(await file.text()) as { levels?: unknown[] };
        const docs = (Array.isArray(raw.levels) ? raw.levels : [raw]).map(parseDoc);
        if (!docs.length) throw new Error("El archivo no tiene niveles.");
        // un nivel que ya está entre los borradores entra como copia, para no pisar trabajo
        const known = new Set(host.drafts.list().map((d) => d.doc.key));
        const fresh = docs.map((d) => (known.has(d.key) ? { ...d, key: newKey() } : d));
        fresh.forEach((d) => host.drafts.save(d));
        start(fresh[0]);
        host.say(fresh.length > 1 ? `Se importaron ${fresh.length} niveles.` : `Se importó "${fresh[0].name}".`);
      } catch (err) {
        host.say(err instanceof SyntaxError ? "El archivo no es un JSON válido." : (err as Error).message, true);
        box().close();
      }
    });
    input.click();
  }

  function levels() {
    const mine = host.drafts.list().map(({ doc, live }) => {
      const del = button("Borrar", () => {
        if (del.dataset.sure) {
          host.drafts.remove(doc.key);
          if (doc.key === host.current().key) host.open(host.drafts.list()[0]?.doc ?? blankDoc());
          levels();
        } else {
          del.dataset.sure = "1";
          del.textContent = "¿Seguro?";
        }
      }, { class: "danger" });
      return el(
        "div",
        { class: "card" },
        miniMap(doc),
        el("b", { text: doc.name }),
        el("small", { text: `${doc.map[0].length} × ${doc.map.length} · ${slotText(doc)} · ${STATES[host.drafts.state(doc)]}` }),
        el("div", { class: "row" }, button("Abrir", () => start(doc), { class: "primary" }), ...(live ? [button("Sacar del juego", () => { host.drafts.withdraw(doc.key); levels(); })] : []), button("Copiar", () => {
          const twin = { ...doc, key: newKey(), name: `${doc.name} (copia)`.slice(0, 40), slot: undefined };
          host.drafts.save(twin);
          start(twin);
        }), del),
      );
    });
    // si ya lo venía editando, se sigue desde ahí: empezar del original es otra cosa
    const own = (i: number) => {
      const draft = host.drafts.forSlot(LEVEL_IDS[i]);
      return draft ? [button("Seguir editando", () => start(draft), { class: "primary" }), button("Desde el original", () => start(fromGame(i)))] : [button("Editar", () => start(fromGame(i)))];
    };
    const game = LEVELS.slice(0, LAST_LEVEL + 1).map((def, i) =>
      el("div", { class: "card" }, miniMap(fromGame(i)), el("b", { text: `${i + 1}. ${def.name}` }), el("div", { class: "row" }, ...own(i))),
    );
    show(
      "Niveles",
      el("div", { class: "row" }, button("Nuevo en blanco", () => start(blankDoc()), { class: "primary" }), button("Importar archivo", pickFile)),
      el("h3", { text: "Mis niveles" }),
      mine.length ? el("div", { class: "cards" }, ...mine) : el("p", { text: "Todavía no guardaste ninguno." }),
      el("h3", { text: "Niveles del juego" }),
      el("div", { class: "cards" }, ...game),
    );
  }

  function exportar() {
    const doc = host.current();
    const pack = host.drafts.gameLevels();
    const list = pack.length ? el("ul", {}, ...pack.map((d) => el("li", { text: `${d.name}: ${slotText(d).toLowerCase()}` }))) : el("p", { text: "Todavía no guardaste ningún nivel. Usá el botón Guardar." });
    show(
      "Exportar",
      el("p", { text: "Con Guardar, el nivel se juega en este navegador. Si borrás los datos del sitio, o si es una ventana privada, se pierde: bajá una copia de lo que te importe." }),
      el("h3", { text: "Este nivel" }),
      el(
        "div",
        { class: "row" },
        button("Bajar archivo", () => download(fileName(doc), doc), { class: "primary" }),
        button("Copiar como texto", async () => {
          try {
            await navigator.clipboard.writeText(JSON.stringify(doc));
            host.say("Copiado: pegalo en el chat o en un archivo .json.");
          } catch {
            host.say("El navegador no dejó copiar. Usá Bajar archivo.", true);
          }
          box().close();
        }),
      ),
      el("h3", { text: "Para que lo jueguen todos" }),
      list,
      el(
        "div",
        { class: "row" },
        button("Bajar customLevels.json", () => download("customLevels.json", { levels: pack }), { disabled: !pack.length }),
        ...(import.meta.env.DEV
          ? [button("Guardar en el proyecto", async () => {
              const ok = await saveToProject(pack).catch(() => false);
              host.say(ok ? "Guardado en src/game/customLevels.json." : "No se pudo guardar en el proyecto.", !ok);
              box().close();
            }, { class: "primary" })]
          : []),
      ),
      el("p", { text: "Este archivo reemplaza a src/game/customLevels.json en el repositorio, y al publicar lo ve todo el mundo. Con el editor abierto desde npm run dev se guarda ahí directo." }),
    );
  }

  function help() {
    const rows: [string, string][] = [
      ["Clic", "Pone el elemento elegido"],
      ["Clic derecho", "Borra"],
      ["Alt + clic", "Toma el elemento que está en el mapa"],
      ["Rueda", "Mueve la vista (con Shift, de costado)"],
      ["Ctrl + rueda", "Acerca y aleja"],
      ["Espacio + arrastrar", "Mueve la vista"],
      ["B  R  E  V", "Pincel, rectángulo, borrar, seleccionar"],
      ["Flechas", "Mueven lo seleccionado o la vista"],
      ["Ctrl + Z / Ctrl + Y", "Deshacer y rehacer"],
      ["Ctrl + C / X / V", "Copiar, cortar y pegar la zona o el elemento"],
      ["Supr", "Borra lo seleccionado"],
      ["Ctrl + S", "Guardar en el juego"],
      ["P", "Probar desde el inicio"],
      ["O", "Probar desde una casilla"],
      ["Esc", "Suelta lo que tengas en la mano"],
    ];
    show("Atajos", el("div", { class: "keys" }, ...rows.flatMap(([k, v]) => [el("kbd", { text: k }), el("span", { text: v })])));
  }

  return { levels, exportar, help };
}
