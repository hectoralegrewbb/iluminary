import type { Devices, SwitchKind } from "@/game/devices";
import { TILE, type LevelDef } from "@/game/levelTypes";
import { EACH, HEART, SLOTS, wholeMachine, type MachineState, type SlotKind } from "@/game/machine/machineArt";

/**
 * Reparar la máquina del cielo. Cada interruptor, cristal o pieza del nivel tiene su lugar en ella: lo
 * que se enciende le manda su luz por el aire, y las piezas viajan con b10s hasta que llega. Con todo
 * puesto, la salida que está debajo despierta.
 */

type Item = {
  /** Su lugar en la lista de interruptores. */
  sw: number;
  kind: SlotKind;
  slot: number;
  /** Qué pieza es. */
  variant: number;
  state: "away" | "carried" | "flying" | "in";
  x: number;
  y: number;
  /** Lo que lleva volando, 0 a 1, y desde dónde salió. */
  k: number;
  from: { x: number; y: number };
};

export type Repair = {
  /** Centro y piso de la máquina. */
  x: number;
  y: number;
  items: Item[];
  state: MachineState;
  whole: boolean;
  /** Segundos desde que quedó entera. */
  since: number;
};

export type RepairEvent = { type: "took" | "sent" | "fits" | "whole"; kind: SlotKind; x: number; y: number };

const SLOT_OF: Record<SwitchKind, SlotKind> = { switch: "key", crystal: "crystal", part: "part" };
/** A esta distancia las piezas saltan solas a su lugar. */
const NEAR = 58;
const FLIGHT = 0.7;
const FOLLOW = 5;

const machineOf = (def: LevelDef) => (def.props ?? []).find((p) => p.kind === "machine");
const isTask = (kind: string) => kind !== "laser" && kind !== "gate";
/** El nivel tiene una máquina y cosas para ponerle. */
export const needsRepair = (def: LevelDef) => !!machineOf(def) && (def.devices ?? []).some((d) => isTask(d.kind));

export function createRepair(def: LevelDef, devices: Devices): Repair | null {
  const place = machineOf(def);
  if (!place || !needsRepair(def)) return null;
  const seen: Record<SlotKind, number> = { part: 0, crystal: 0, key: 0 };
  const items = devices.switches.map((s, sw): Item => {
    const kind = SLOT_OF[s.kind];
    // cada pieza tiene su lugar; lo demás se reparte en orden
    const slot = (kind === "part" ? s.variant : seen[kind]++) % EACH;
    const at = { x: s.x, y: s.y - 8 };
    return { sw, kind, slot, variant: s.variant, state: "away", ...at, k: 0, from: at };
  });
  const r: Repair = { x: place.x * TILE + TILE / 2, y: (place.y + 1) * TILE, items, state: wholeMachine(), whole: false, since: 0 };
  refresh(r);
  return r;
}

const LIST = { part: "parts", crystal: "crystals", key: "keys" } as const;
/** Lo que nadie tiene que traer ya está puesto. */
function refresh(r: Repair) {
  for (const kind of Object.keys(LIST) as SlotKind[]) {
    for (let n = 0; n < EACH; n++) r.state[LIST[kind]][n] = r.items.filter((i) => i.kind === kind && i.slot === n).every((i) => i.state === "in");
  }
}

const slotAt = (r: Repair, i: Item) => ({ x: r.x + SLOTS[i.kind][i.slot].x, y: r.y - SLOTS[i.kind][i.slot].up });

export function stepRepair(r: Repair, d: Devices, hero: { x: number; y: number }, dt: number): RepairEvent[] {
  const ev: RepairEvent[] = [];
  let carried = 0;
  for (const i of r.items) {
    const tell = (type: RepairEvent["type"]) => ev.push({ type, kind: i.kind, x: i.x, y: i.y });
    const launch = () => Object.assign(i, { state: "flying", k: 0, from: { x: i.x, y: i.y } });
    if (i.state === "away" && d.switches[i.sw].on) {
      if (i.kind === "part") {
        i.state = "carried";
        tell("took");
      } else {
        launch();
        tell("sent");
      }
    }
    if (i.state === "carried") {
      // en fila detrás de b10s, un poco arriba
      carried++;
      i.x += (hero.x - carried * 13 - i.x) * Math.min(1, dt * FOLLOW);
      i.y += (hero.y - 15 - i.y) * Math.min(1, dt * FOLLOW);
      if (Math.hypot(hero.x - r.x, hero.y - r.y + 20) < NEAR) launch();
    }
    if (i.state !== "flying") continue;
    const to = slotAt(r, i);
    i.k = Math.min(1, i.k + dt / (i.kind === "part" ? FLIGHT : FLIGHT * 2));
    const k = i.k * i.k * (3 - 2 * i.k);
    i.x = i.from.x + (to.x - i.from.x) * k;
    i.y = i.from.y + (to.y - i.from.y) * k - Math.sin(k * Math.PI) * 26;
    if (i.k < 1) continue;
    i.state = "in";
    refresh(r);
    tell("fits");
  }
  if (r.whole) r.since += dt;
  else if (r.items.every((i) => i.state === "in")) {
    r.whole = true;
    ev.push({ type: "whole", kind: "part", x: r.x, y: r.y - HEART });
  }
  // entera pero sin energía: apenas un latido en el vidrio
  r.state.charge = r.whole ? 0.12 + Math.sin(r.since * 2.4) * 0.03 : 0;
  return ev;
}

/** Cuántas hay puestas de cada tipo, y cuántas hacen falta. */
export const tally = (r: Repair, kind: SlotKind) => {
  const list = r.items.filter((i) => i.kind === kind);
  return { done: list.filter((i) => i.state !== "away").length, all: list.length };
};
