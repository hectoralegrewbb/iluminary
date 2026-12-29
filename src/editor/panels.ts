import { BACKDROPS, backdropId, type BackdropId } from "@/game/themes/backdrops";
import { CHUNKS } from "@/game/chunks";
import { PALETTE } from "@/editor/catalog";
import { button, byId, checkbox, el, field, selectInput, slider, textInput } from "@/editor/dom";
import { clipFromRoom, resize, type Side } from "@/editor/ops";
import { CANCEL, type Store } from "@/editor/store";
import { miniMap, thumb } from "@/editor/thumbs";
import type { ToolApi } from "@/editor/tools";
import { defaultsOf, isRole, specOf, type Unit } from "@/game/elements";
import { LIMITS, lampsInOrder, type LevelDoc, type Thing } from "@/game/levelDoc";
import type { ThemeId } from "@/game/levelTypes";
import { LEVEL_IDS, SOUNDS } from "@/game/campaign";
import { LAST_LEVEL, LEVELS } from "@/game/levels";
import type { Life } from "@/game/life";

/** Panel izquierdo (qué poner) y derecho (cómo es lo que está puesto). */

const UNITS: Record<Unit, (v: number) => string> = {
  casillas: (v) => `${v} ${v === 1 ? "casilla" : "casillas"}`,
  segundos: (v) => `${v.toFixed(1)} s`,
  vuelta: (v) => `${Math.round(v * 100)}% de la vuelta`,
  "": String,
};

export function buildPalette(tools: ToolApi) {
  const root = byId("palette");
  const buttons = new Map<string, HTMLElement>();
  for (const [i, g] of PALETTE.entries()) {
    const items = el("div", { class: "items" });
    for (const item of g.items) {
      const b = el("button", { class: "item", title: item.tip, pressed: false, on: () => tools.pick(item) }, thumb(item), item.label);
      buttons.set(item.id, b);
      items.append(b);
    }
    const box = el("details", {}, el("summary", { text: g.label }), items);
    box.open = i < 3;
    root.append(box);
  }

  const list = el("div", { class: "rooms" });
  const ids = Object.keys(CHUNKS).filter((id) => !["start", "rest", "end"].includes(id));
  const nice = (id: string) => id.replace(/([A-Z0-9]+)/g, " $1").toLowerCase();
  const show = (find: string) => {
    list.replaceChildren(
      ...ids
        .filter((id) => nice(id).includes(find.trim().toLowerCase()))
        .map((id) => {
          const clip = clipFromRoom(CHUNKS[id]);
          return el("button", { class: "item", title: `${clip.w} × ${clip.h} casillas`, on: () => tools.stamp(clip, `Sala "${nice(id)}": hacé clic donde va su esquina.`) }, miniMap(clip), nice(id));
        }),
    );
  };
  const search = textInput("", 30, show);
  search.placeholder = "Buscar sala";
  const rooms = el("details", {}, el("summary", { text: "Salas del juego" }), search, list);
  // son muchas: se dibujan recién cuando se abre
  rooms.addEventListener("toggle", () => rooms.open && !list.childElementCount && show(""));
  root.append(rooms);

  return (active: string | null) => buttons.forEach((b, id) => b.setAttribute("aria-pressed", String(id === active)));
}

type Actions = { tryFrom: (t: Thing) => void; remove: () => void; duplicate: () => void; copy: () => void; cut: () => void; say: (text: string, bad?: boolean) => void; wildLife: () => Life[] };

export function buildProps(store: Store, act: Actions) {
  const root = byId("props");

  /** Los controles salen de los campos que declara el elemento en el registro. */
  function thingFields(t: Thing, index: number): HTMLElement[] {
    const set = (key: string, value: unknown) => store.change((d) => (d.things[index] = { ...d.things[index], [key]: value }), `${key}:${index}`);
    const now = { ...defaultsOf(t.kind), ...t };
    return specOf(t.kind).fields.map((f) => {
      const v = now[f.key];
      if (f.type === "range") return slider(f.label, Number(v), [f.min, f.max, f.step], UNITS[f.unit], (n) => set(f.key, n));
      if (f.type === "check") return checkbox(f.label, v === true, (b) => set(f.key, b));
      if (f.type === "text") return field(f.label, textInput(String(v ?? ""), f.max, (s) => set(f.key, s), f.long));
      return field(f.label, selectInput(f.options, String(v), (s) => set(f.key, typeof v === "number" ? Number(s) : s)));
    });
  }

  function showThing(t: Thing, index: number) {
    const item = specOf(t.kind);
    const only = item.limit === 1;
    const n = t.kind === "lamp" ? ` ${lampsInOrder(store.doc()).indexOf(t) + 1}` : "";
    root.replaceChildren(
      el("h2", { text: item.label + n }),
      el("p", { text: item.tip }),
      ...thingFields(t, index),
      ...(t.kind === "lamp" ? [el("p", { text: "{salto}, {luz}, {abajo} y {arriba} se cambian por el control que use el jugador." })] : []),
      el(
        "div",
        { class: "row" },
        ...(t.kind === "lamp" || t.kind === "start" ? [button("Probar desde acá", () => act.tryFrom(t), { class: "primary" })] : []),
        ...(only ? [] : [button("Duplicar", act.duplicate)]),
        button("Borrar", act.remove, { class: "danger" }),
      ),
    );
  }

  function showArea() {
    root.replaceChildren(
      el("h2", { text: "Zona marcada" }),
      el("p", { text: "Arrastrala para moverla con todo lo que tiene adentro." }),
      el("div", { class: "row" }, button("Copiar", act.copy), button("Cortar", act.cut), button("Borrar", act.remove, { class: "danger" })),
    );
  }

  function slotField(d: LevelDoc): HTMLElement {
    const options: [string, string][] = [["", "Todavía no va al juego"], ["0", "Nivel nuevo, después del final"]];
    LEVELS.slice(0, LAST_LEVEL + 1).forEach((l, i) => options.push([String(LEVEL_IDS[i]), `Reemplaza al ${i + 1}: ${l.name}`]));
    return field("Lugar en el juego", selectInput(options, d.slot === undefined ? "" : String(d.slot), (v) => store.change((k) => {
      if (v === "") delete k.slot;
      else k.slot = Number(v);
    })));
  }

  function showLevel() {
    const d = store.doc();
    const set = <K extends keyof LevelDoc>(key: K, value: LevelDoc[K]) => store.change((k) => (k[key] = value), key);
    const grow = (side: Side, n: number) => {
      let ok = true;
      store.change((k) => ((ok = resize(k, side, n)) ? null : CANCEL));
      if (!ok) act.say(`El nivel va de ${LIMITS.minW} a ${LIMITS.maxW} casillas de ancho y de ${LIMITS.minH} a ${LIMITS.maxH} de alto.`, true);
    };
    const sides: [Side, string][] = [["left", "Izquierda"], ["right", "Derecha"], ["top", "Arriba"], ["bottom", "Abajo"]];
    root.replaceChildren(
      el("h2", { text: "Nivel" }),
      field("Nombre", textInput(d.name, 40, (v) => set("name", v || "Sin nombre"))),
      field("Texto al empezar", textInput(d.hint, 160, (v) => set("hint", v), true)),
      field("Aprendés (opcional)", textInput(d.fresh ?? "", 40, (v) => set("fresh", v || undefined))),
      slotField(d),
      field("Aspecto del lugar", selectInput([["ruins", "Escombros"], ["subway", "Subterráneo"], ["sewer", "Cloacas"], ["avenue", "Avenida"], ["office", "Edificios"], ["roof", "Techos"], ["city", "Ciudad aérea"], ["forest", "Bosque"]], d.theme, (v) => set("theme", v as ThemeId))),
      field("Fondo", selectInput(Object.entries(BACKDROPS).map(([id, b]) => [id, b.label]), backdropId(d), (v) => set("backdrop", v as BackdropId))),
      field("Música y ambiente", selectInput(SOUNDS.map((c, i) => [String(i + 1), c]), String(d.chapter), (v) => set("chapter", Number(v)))),
      checkbox("El robot tiene el estallido", d.dash, (v) => set("dash", v)),
      checkbox("Entra el sol desde arriba", d.dawn, (v) => set("dawn", v)),
      slider("Algo que persigue", d.chase, [0, LIMITS.chase, 5], (v) => (v ? `${v} px/s` : "No hay"), (v) => set("chase", v)),
      ...(d.chase ? [field("Quién persigue", selectInput([["fire", "Un derrumbe"], ["giant", "El robot gigante"]], d.chaser, (v) => set("chaser", v as LevelDoc["chaser"])))] : []),
      checkbox("La vida crece sola", d.autoLife, (v) => set("autoLife", v)),
      ...(d.autoLife ? [el("div", { class: "row" }, button("Pasarla a mano", () => bakeLife(), { title: "Convierte las plantas y bichitos que crecieron solos en elementos que podés mover o borrar." }))] : []),
      el("hr"),
      el("div", { class: "field" }, el("span", { text: `Tamaño: ${d.map[0].length} × ${d.map.length} casillas` })),
      el("div", { class: "sizes" }, ...sides.flatMap(([side, label]) => [el("span", { text: label }), button("−5", () => grow(side, -5), { label: `Quitar 5 de ${label}` }), button("+5", () => grow(side, 5), { label: `Agregar 5 a ${label}` })])),
      el("div", { class: "row" }, button("Cambiar las ruinas del fondo", () => store.change((k) => (k.seed = 1 + Math.floor(Math.random() * 9999))))),
    );
  }

  /** La vida automática pasa a ser parte del nivel, casilla por casilla. */
  function bakeLife() {
    const wild = act.wildLife();
    store.change((d) => {
      d.autoLife = false;
      for (const l of wild) {
        if (d.things.length >= LIMITS.things) break;
        const x = Math.floor(l.x / 8);
        const y = l.kind === "vine" || l.kind === "moth" || l.kind === "fish" ? Math.floor(l.y / 8) : Math.floor(l.y / 8) - 1;
        if (y < 0 || d.things.some((t) => t.x === x && t.y === y && isRole(t.kind, "plant"))) continue;
        d.things.push({ kind: l.kind, x, y, variant: l.variant, ...(l.kind === "vine" ? { len: Math.max(1, Math.round(l.len / 8)) } : {}) });
      }
    });
    act.say("Listo: ahora cada planta y bichito se puede mover o borrar.");
  }

  function render() {
    const sel = store.selection();
    const t = store.selectedThing();
    if (t && sel.type === "thing") showThing(t, sel.index);
    else if (sel.type === "area") showArea();
    else showLevel();
  }

  store.onChange((what) => {
    // mientras se escribe en el panel no se vuelve a armar: se perdería el foco
    if (what === "doc" && root.contains(document.activeElement) && document.activeElement?.tagName !== "BUTTON") {
      if (document.activeElement?.getAttribute("type") !== "checkbox") return;
    }
    render();
  });
  render();
}

