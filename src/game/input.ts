/**
 * Entrada unificada: teclado, joystick y táctil.
 * Táctil: mitad izquierda es un stick flotante; la derecha tiene botones de salto y luz.
 */

export type Action = "left" | "right" | "up" | "down" | "jump" | "dash" | "pause" | "restart" | "confirm" | "back";

export type TouchZone = { action: Action; x: number; y: number; w: number; h: number };

const KEYMAP: Record<string, Action[]> = {
  ArrowLeft: ["left"],
  KeyA: ["left"],
  ArrowRight: ["right"],
  KeyD: ["right"],
  ArrowUp: ["up"],
  KeyW: ["up"],
  ArrowDown: ["down"],
  KeyS: ["down"],
  Space: ["jump", "confirm"],
  KeyZ: ["jump", "confirm"],
  KeyK: ["jump"],
  KeyX: ["dash"],
  KeyJ: ["dash"],
  ShiftLeft: ["dash"],
  ShiftRight: ["dash"],
  KeyC: ["dash"],
  Enter: ["confirm"],
  Escape: ["pause", "back"],
  KeyP: ["pause"],
  KeyR: ["restart"],
};

export type Stick = { active: boolean; ox: number; oy: number; x: number; y: number };

export type Input = {
  held: (a: Action) => boolean;
  pressed: (a: Action) => boolean;
  moveX: () => number;
  stick: Stick;
  taps: { x: number; y: number }[];
  touchUsed: () => boolean;
  /** Llamar al final de cada frame lógico. */
  endFrame: () => void;
  poll: () => void;
  setZones: (zones: TouchZone[], stickArea: { x: number; y: number; w: number; h: number } | null) => void;
  onFirstGesture: (fn: () => void) => void;
  destroy: () => void;
};

export function createInput(
  canvas: HTMLCanvasElement,
  toLogical: (clientX: number, clientY: number) => { x: number; y: number },
): Input {
  const keys = new Set<Action>();
  const pad = new Set<Action>();
  const touch = new Map<number, Action>();
  const pressedNow = new Set<Action>();
  const prev = new Set<Action>();
  let padX = 0;
  let zones: TouchZone[] = [];
  let stickArea: { x: number; y: number; w: number; h: number } | null = null;
  let stickId: number | null = null;
  let usedTouch = false;
  const stick: Stick = { active: false, ox: 0, oy: 0, x: 0, y: 0 };
  const taps: { x: number; y: number }[] = [];
  const gestureFns: Array<() => void> = [];

  function gesture() {
    while (gestureFns.length) gestureFns.shift()?.();
  }

  function onKeyDown(e: KeyboardEvent) {
    const acts = KEYMAP[e.code];
    if (!acts) return;
    e.preventDefault();
    gesture();
    for (const a of acts) {
      if (!keys.has(a)) pressedNow.add(a);
      keys.add(a);
    }
  }
  function onKeyUp(e: KeyboardEvent) {
    const acts = KEYMAP[e.code];
    if (!acts) return;
    for (const a of acts) keys.delete(a);
  }

  function zoneAt(x: number, y: number): TouchZone | null {
    for (const z of zones) if (x >= z.x && y >= z.y && x < z.x + z.w && y < z.y + z.h) return z;
    return null;
  }

  function inStick(x: number, y: number) {
    const a = stickArea;
    return !!a && x >= a.x && y >= a.y && x < a.x + a.w && y < a.y + a.h;
  }

  function onPointerDown(e: PointerEvent) {
    e.preventDefault();
    // adentro de otra página, el preventDefault evita también que el clic traiga el teclado al juego
    window.focus();
    gesture();
    if (e.pointerType === "touch") usedTouch = true;
    const p = toLogical(e.clientX, e.clientY);
    canvas.setPointerCapture?.(e.pointerId);
    const z = zoneAt(p.x, p.y);
    if (z) {
      touch.set(e.pointerId, z.action);
      pressedNow.add(z.action);
      return;
    }
    if (stickId === null && inStick(p.x, p.y)) {
      stickId = e.pointerId;
      stick.active = true;
      stick.ox = stick.x = p.x;
      stick.oy = stick.y = p.y;
      return;
    }
    taps.push(p);
  }
  function onPointerMove(e: PointerEvent) {
    if (e.pointerId !== stickId) return;
    const p = toLogical(e.clientX, e.clientY);
    const dx = p.x - stick.ox;
    const dy = p.y - stick.oy;
    const max = 18;
    const d = Math.hypot(dx, dy);
    if (d > max) {
      stick.ox += (dx / d) * (d - max);
      stick.oy += (dy / d) * (d - max);
    }
    stick.x = p.x;
    stick.y = p.y;
  }
  function onPointerUp(e: PointerEvent) {
    touch.delete(e.pointerId);
    if (e.pointerId === stickId) {
      stickId = null;
      stick.active = false;
    }
  }
  function onBlur() {
    keys.clear();
    touch.clear();
    stickId = null;
    stick.active = false;
  }

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onBlur);
  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", onPointerUp);
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());

  function stickDir(): { x: number; y: number } {
    if (!stick.active) return { x: 0, y: 0 };
    const dx = stick.x - stick.ox;
    const dy = stick.y - stick.oy;
    return { x: Math.abs(dx) > 4 ? Math.sign(dx) * Math.min(1, Math.abs(dx) / 12) : 0, y: Math.abs(dy) > 7 ? Math.sign(dy) : 0 };
  }

  function rawHeld(a: Action): boolean {
    if (keys.has(a) || pad.has(a)) return true;
    for (const v of touch.values()) if (v === a) return true;
    const s = stickDir();
    if (a === "left") return s.x < -0.3;
    if (a === "right") return s.x > 0.3;
    if (a === "up") return s.y < 0;
    if (a === "down") return s.y > 0;
    return false;
  }

  function poll() {
    pad.clear();
    padX = 0;
    const pads = navigator.getGamepads?.() ?? [];
    for (const gp of pads) {
      if (!gp) continue;
      const ax = gp.axes[0] ?? 0;
      const ay = gp.axes[1] ?? 0;
      const b = (i: number) => gp.buttons[i]?.pressed ?? false;
      if (Math.abs(ax) > 0.25) padX = ax;
      if (ax < -0.4 || b(14)) pad.add("left");
      if (ax > 0.4 || b(15)) pad.add("right");
      if (ay < -0.5 || b(12)) pad.add("up");
      if (ay > 0.5 || b(13)) pad.add("down");
      if (b(0)) pad.add("jump").add("confirm");
      if (b(2) || b(1) || b(5)) pad.add("dash");
      if (b(9)) pad.add("pause");
      if (b(1)) pad.add("back");
    }
    for (const a of pad) if (!prev.has(a)) pressedNow.add(a);
    prev.clear();
    for (const a of pad) prev.add(a);
  }

  return {
    held: rawHeld,
    pressed: (a) => pressedNow.has(a),
    moveX() {
      const s = stickDir();
      if (s.x !== 0) return s.x;
      if (padX !== 0) return padX;
      return (rawHeld("right") ? 1 : 0) - (rawHeld("left") ? 1 : 0);
    },
    stick,
    taps,
    touchUsed: () => usedTouch,
    endFrame() {
      pressedNow.clear();
      taps.length = 0;
    },
    poll,
    setZones(z, area) {
      zones = z;
      stickArea = area;
    },
    onFirstGesture(fn) {
      gestureFns.push(fn);
    },
    destroy() {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    },
  };
}
