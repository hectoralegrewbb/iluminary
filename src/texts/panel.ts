import { button, el, field, textInput } from "@/editor/dom";
import { GROUPS, allTexts, type GroupKey, type TextItem } from "@/game/texts/catalog";
import { changes, forget, isChanged, lost, mergeChanges, readChanges, rememberPanel, warnings, writeText } from "@/game/texts/store";
import { lookOf, overflow } from "@/texts/preview";
import "@/texts/texts.css";

/** El editor de textos: una capa sobre el juego. Lo que se escribe queda puesto en el momento. */

type Filter = GroupKey | "here" | "changed";

const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const MAX = 400;

let isOpen = false;

/** `level`: el que se está jugando, para mostrar primero lo suyo. */
export function openTexts(level: number | null) {
  if (isOpen) return;
  isOpen = true;
  rememberPanel();
  let filter: Filter = level === null ? "levels" : "here";
  let find = "";
  let picked: string | null = null;

  const message = el("p", { class: "note" });
  const say = (text: string, bad = false) => {
    message.textContent = text;
    message.classList.toggle("bad", bad);
  };

  // ---------- lista ----------

  const rows = el("div", { class: "rows" });
  const tabs = el("nav", { class: "tabs" });

  function shown(): TextItem[] {
    const all = allTexts();
    if (find) {
      const words = plain(find).split(/\s+/).filter(Boolean);
      return all.filter((t) => {
        const where = plain(`${t.where} ${t.get()} ${t.original}`);
        return words.every((w) => where.includes(w));
      });
    }
    if (filter === "here") return all.filter((t) => t.level === level);
    if (filter === "changed") return all.filter(isChanged);
    return all.filter((t) => t.group === filter);
  }

  function card(t: TextItem): HTMLElement {
    const box = el("article", { class: "text" });
    const fold = () => {
      box.className = isChanged(t) ? "text changed" : "text";
      const now = t.get();
      box.replaceChildren(el("button", { class: "shut", on: () => { picked = t.id; render(); } }, el("small", { text: t.where }), el("span", { class: now ? "" : "empty", text: now || "Vacío" })));
    };
    const unfold = () => {
      box.className = "text open";
      const looks = el("div", { class: "looks" });
      const notes = el("ul", { class: "warns" });
      const undo = button("Volver al original", () => {
        input.value = t.original;
        write(t.original);
      });
      const before = el("p", { class: "before" });
      const refresh = () => {
        const now = t.get();
        looks.replaceChildren(...lookOf(t, now));
        const long = overflow(t, now);
        notes.replaceChildren(...[...warnings(t.original, now), ...(long ? [long] : [])].map((text) => el("li", { text })));
        undo.hidden = before.hidden = !isChanged(t);
        before.textContent = `Antes: ${t.original || "vacío"}`;
      };
      const write = (v: string) => {
        if (!writeText(t, v)) say("El navegador no deja guardar: exportá antes de cerrar.", true);
        refresh();
        renderTabs();
      };
      const input = textInput(t.get(), MAX, (v) => write(v.replace(/\s*\n\s*/g, " ")), true) as HTMLTextAreaElement;
      input.rows = Math.min(7, 2 + Math.floor(t.get().length / 42));
      const split = t.look.as === "talk" && t.look.voice !== "note";
      box.replaceChildren(field(t.where, input), ...(split ? [el("p", { class: "tip", text: "Cada | separa un globo del siguiente." })] : []), notes, looks, before, el("div", { class: "row" }, undo, button("Listo", () => { picked = null; render(); }, { class: "primary" })));
      refresh();
    };
    if (picked === t.id) unfold();
    else fold();
    return box;
  }

  function orphans(): HTMLElement[] {
    const list = lost();
    if (!list.length) return [];
    return [
      el("h3", { text: "Sin lugar" }),
      el("p", { class: "tip", text: "Estos textos cambiaron por otro lado después de tu corrección, así que no se aplicó. Copiá lo que sirva y descartala." }),
      ...list.map((c) => el("article", { class: "text lost" }, el("small", { text: `Reemplazaba a: ${c.from || "vacío"}` }), el("p", { text: c.to }), button("Descartar", () => { forget(c.id); render(); }))),
    ];
  }

  const tab = (key: Filter, label: string) => button(label, () => {
    filter = key;
    find = search.value = "";
    picked = null;
    render();
    rows.scrollTop = 0;
  }, { pressed: !find && filter === key });

  function renderTabs() {
    const n = changes().length + lost().length;
    tabs.replaceChildren(...(level === null ? [] : [tab("here", "Este nivel")]), ...(Object.keys(GROUPS) as GroupKey[]).map((g) => tab(g, GROUPS[g])), tab("changed", `Cambiados ${n}`));
  }

  function render() {
    renderTabs();
    const list = shown();
    const empty = find ? "Ningún texto dice eso." : "Todavía no cambiaste ninguno.";
    rows.replaceChildren(...list.map(card), ...(filter === "changed" && !find ? orphans() : []));
    if (!rows.childElementCount) rows.append(el("p", { class: "tip", text: empty }));
    const at = rows.querySelector<HTMLElement>(".open");
    at?.scrollIntoView({ block: "nearest" });
    if (at) at.querySelector("textarea")?.focus({ preventScroll: true });
    else if (document.activeElement === document.body) root.focus();
  }

  // ---------- archivos ----------

  const pack = () => `${JSON.stringify({ texts: changes() }, null, 1)}\n`;

  function download(name: string, text: string) {
    const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
    const a = el("a");
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function take(text: string) {
    try {
      const { done, out } = mergeChanges(readChanges(JSON.parse(text)));
      render();
      say(`Entraron ${done} textos.${out ? ` ${out} no encontraron el original que reemplazaban.` : ""}`, out > 0);
    } catch (err) {
      say(err instanceof SyntaxError ? "Eso no es un JSON válido." : (err as Error).message, true);
    }
  }

  function pickFile() {
    const input = el("input");
    input.type = "file";
    input.accept = ".json,application/json";
    input.addEventListener("change", async () => input.files?.[0] && take(await input.files[0].text()));
    input.click();
  }

  async function copy() {
    if (!changes().length) return say("Todavía no cambiaste ninguno.", true);
    try {
      await navigator.clipboard.writeText(pack());
      say("Copiado. Pegalo en el chat para publicarlo.");
    } catch {
      say("El navegador no dejó copiar. Usá Bajar cambios.", true);
    }
  }

  async function toProject() {
    const res = await fetch("/__textos", { method: "POST", headers: { "content-type": "application/json" }, body: pack() }).catch(() => null);
    say(res?.ok ? "Guardado en src/game/texts/customTexts.json." : "No se pudo guardar en el proyecto.", !res?.ok);
  }

  const files = el("details", { class: "files" }, el("summary", { text: "Exportar e importar" }),
    el("p", { class: "tip", text: "Los cambios se ven solo en este navegador. Para que los vean todos, van en src/game/texts/customTexts.json." }),
    el("div", { class: "row" },
      button("Copiar cambios", () => void copy(), { class: "primary" }),
      button("Bajar cambios", () => (changes().length ? download("customTexts.json", pack()) : say("Todavía no cambiaste ninguno.", true))),
      button("Importar", pickFile),
      button("Bajar todos los textos", () => download("todosLosTextos.json", `${JSON.stringify({ texts: allTexts().map((t) => ({ id: t.id, where: t.where, from: t.original, to: t.get() })) }, null, 1)}\n`), { title: "Para corregirlos en otro programa: cambiá solo lo que dice «to» e importalo." }),
      ...(import.meta.env.DEV ? [button("Guardar en el proyecto", () => void toProject())] : []),
    ),
  );

  // ---------- marco ----------

  const search = textInput("", 60, (v) => {
    find = v.trim();
    picked = null;
    render();
  }) as HTMLInputElement;
  search.type = "search";
  search.placeholder = "Buscar en todos los textos";
  search.setAttribute("aria-label", "Buscar en todos los textos");

  const root = el("section", { class: "texts", label: "Textos del juego" }, el("header", {}, el("h2", { text: "Textos" }), search, button("Cerrar", close)), tabs, message, rows, files);
  root.setAttribute("role", "dialog");

  function close() {
    window.removeEventListener("keydown", keys, true);
    root.remove();
    isOpen = false;
  }

  function escape() {
    if (picked === null) return close();
    picked = null;
    render();
  }
  // el juego escucha el teclado en la ventana: mientras esto está abierto no le llega nada
  function keys(e: KeyboardEvent) {
    if (e.key === "Escape") {
      e.stopPropagation();
      escape();
    } else if (!root.contains(e.target as Node)) e.stopPropagation();
  }
  window.addEventListener("keydown", keys, true);
  root.addEventListener("keydown", (e) => e.stopPropagation());
  root.tabIndex = -1;
  document.body.append(root);
  render();
  if (level === null && matchMedia("(pointer: fine)").matches) search.focus();
}
