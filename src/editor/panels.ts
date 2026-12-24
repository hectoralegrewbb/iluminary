import { CHUNKS } from "@/game/chunks";
import { GROUPS, thingItem } from "@/editor/catalog";
import { button, byId, checkbox, el, field, selectInput, slider, textInput } from "@/editor/dom";
import { clipFromRoom, resize, type Side } from "@/editor/ops";
import { CANCEL, type Store } from "@/editor/store";
import { miniMap, thumb } from "@/editor/thumbs";
import type { ToolApi } from "@/editor/tools";
import { DECOR_KINDS, LIMITS, PLANT_KINDS, lampsInOrder, type LevelDoc, type Thing } from "@/game/levelDoc";
import type { PropTint } from "@/game/levelTypes";
import { CHAPTERS, LAST_LEVEL, LEVELS } from "@/game/levels";
import type { Life } from "@/game/life";

/** Panel izquierdo (qué poner) y derecho (cómo es lo que está puesto). */

const secs = (v: number) => `${v.toFixed(1)} s`;
const cells = (v: number) => `${v} ${v === 1 ? "casilla" : "casillas"}`;

export function buildPalette(tools: ToolApi) {
  const root = byId("palette");
  const buttons = new Map<string, HTMLElement>();
  for (const [i, g] of GROUPS.entries()) {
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

  function thingFields(t: Thing, index: number): HTMLElement[] {
    const set = <K extends keyof Thing>(key: K, value: Thing[K]) => store.change((d) => (d.things[index][key] = value), `${key}:${index}`);
    const out: HTMLElement[] = [];
    const range = (key: "w" | "h" | "amp" | "period" | "len" | "r", label: string, lim: [number, number, number], show: (v: number) => string, base: number) => out.push(slider(label, t[key] ?? base, lim, show, (v) => set(key, v)));
    const flip = () => out.push(checkbox("Dar vuelta", !!t.flip, (v) => set("flip", v)));
    const tint = (base: PropTint) => out.push(field("Color", selectInput([["gold", "Ámbar"], ["ember", "Naranja"], ["spark", "Celeste"], ["rose", "Rojo"], ["life", "Verde"]], t.tint ?? base, (v) => set("tint", v as PropTint))));
    const phase = () => out.push(slider("Arranca en", Math.round((((t.phase ?? 0) / (Math.PI * 2)) % 1) * 100 + 100) % 100, [0, 95, 5], (v) => `${v}% de la vuelta`, (v) => set("phase", (v / 100) * Math.PI * 2)));
    const axis = () => out.push(field("Se mueve", selectInput([["x", "De lado a lado"], ["y", "De arriba abajo"]], t.axis ?? "x", (v) => set("axis", v as "x" | "y"))));

    switch (t.kind) {
      case "lamp":
        out.push(field("Lo que dice al encenderse", textInput(t.text ?? "", 160, (v) => set("text", v), true)), el("p", { text: "{salto}, {luz}, {abajo} y {arriba} se cambian por el control que use el jugador." }));
        break;
      case "mover":
        range("w", "Ancho", [1, 12, 1], cells, 4);
        axis();
        range("amp", "Alcance hacia cada lado", [0, 16, 0.5], cells, 3);
        range("period", "Ida y vuelta", [1, 10, 0.1], secs, 3);
        phase();
        break;
      case "drone":
        axis();
        range("amp", "Alcance hacia cada lado", [0, 16, 0.5], cells, 4);
        range("period", "Ida y vuelta", [1.5, 12, 0.1], secs, 4);
        phase();
        break;
      case "guard":
        range("amp", "Alcance hacia cada lado", [0, 30, 1], cells, 6);
        range("period", "Ida y vuelta", [2, 16, 0.1], secs, 6);
        phase();
        break;
      case "flower":
        out.push(field("Color", selectInput([["0", "Rojo"], ["1", "Ámbar"], ["2", "Celeste"]], String(t.variant ?? 0), (v) => set("variant", Number(v)))));
        break;
      case "vine":
        range("len", "Largo", [1, 4, 1], cells, 1);
        break;
      case "chain":
      case "hanging":
        range("len", "Largo", [1, 16, 1], cells, 3);
        break;
      case "neon":
        out.push(field("Texto", textInput(t.text ?? "", 14, (v) => set("text", v))));
        tint("rose");
        out.push(checkbox("Titila", t.blink !== false, (v) => set("blink", v)));
        break;
      case "glow":
        tint("gold");
        range("r", "Radio", [1, 12, 0.5], cells, 4);
        out.push(checkbox("Late", !!t.blink, (v) => set("blink", v)));
        break;
      case "embers":
      case "ash":
        range("w", "Ancho", [2, 60, 1], cells, 10);
        range("h", "Alto", [2, 40, 1], cells, 8);
        break;
      default:
        if ((DECOR_KINDS as string[]).includes(t.kind)) flip();
    }
    if (t.kind === "hanging") out.push(checkbox("Titila", t.blink !== false, (v) => set("blink", v)));
    return out;
  }

  function showThing(t: Thing, index: number) {
    const item = thingItem(t.kind);
    const only = t.kind === "start" || t.kind === "goal";
    const n = t.kind === "lamp" ? ` ${lampsInOrder(store.doc()).indexOf(t) + 1}` : "";
    root.replaceChildren(
      el("h2", { text: item.label + n }),
      el("p", { text: item.tip }),
      ...thingFields(t, index),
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
    LEVELS.slice(0, LAST_LEVEL + 1).forEach((l, i) => options.push([String(i + 1), `Reemplaza al ${i + 1}: ${l.name}`]));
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
      field("Música y ambiente", selectInput(CHAPTERS.slice(0, 5).map((c, i) => [String(i + 1), c]), String(d.chapter), (v) => set("chapter", Number(v)))),
      checkbox("El robot tiene el estallido", d.dash, (v) => set("dash", v)),
      checkbox("Entra el sol desde arriba", d.dawn, (v) => set("dawn", v)),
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
        const y = l.kind === "vine" || l.kind === "moth" ? Math.floor(l.y / 8) : Math.floor(l.y / 8) - 1;
        if (y < 0 || d.things.some((t) => t.x === x && t.y === y && (PLANT_KINDS as string[]).includes(t.kind))) continue;
        d.things.push({ kind: l.kind, x, y, variant: l.variant, ...(l.kind === "vine" ? { len: 1 } : {}) });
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

