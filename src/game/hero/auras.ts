import type { Particle } from "@/game/fx";
import type { Light } from "@/game/lighting";
import { PAL, type Tint } from "@/game/palette";

/**
 * Lo propio de cada apariencia: el color de su luz, lo que va soltando y un brillo que se ve aunque
 * esté a oscuras. Son solo efectos: no cambian cómo se juega ni cuánto alumbra.
 */

/** Desde dónde suelta: centro del cuerpo, pecho, pies y coronilla, en el mundo. */
export type Origin = { x: number; chest: number; feet: number; top: number; facing: 1 | -1; grounded: boolean };

/**
 * Pincel sobre el cuerpo, en las coordenadas del dibujo (10 de ancho; cabeza en filas 0 a 7, torso 8 y 9,
 * patas 10 a 13). Ya contempla hacia dónde mira, el estirón y el zoom.
 */
export type Brush = {
  t: number;
  dot: (col: number, row: number, color: string) => void;
  /** Letra del dibujo en ese lugar ("." si está vacío). */
  cell: (col: number, row: number) => string;
};

/** Dónde está b10s para sus luces chicas: centro, pies y coronilla en el mundo. */
export type LampAt = { x: number; y: number; feet: number; facing: 1 | -1; moving: boolean; grounded: boolean; t: number; /** Radio de su luz principal: las chicas se miden con él y nunca se salen de ella. */ reach: number };

export type Aura = {
  tint: Tint;
  /** Cómo late su luz: multiplica la intensidad (1 es pareja). Nunca agranda el alcance. */
  beat?: (t: number) => number;
  /** Luces chicas propias, que sí alumbran lo que tienen cerca. */
  lamps?: (at: LampAt) => Light[];
  /** Una partícula de las que suelta. */
  bit: (o: Origin) => Particle | null;
  /** Probabilidad de soltar en cada pasada mientras se mueve. */
  rate: number;
  /** Quieto también suelta, de a poco. */
  idle?: boolean;
  /** Brillo sobre el cuerpo, por encima de la oscuridad. */
  shine: (b: Brush) => void;
};

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)];

const base = (o: Origin, p: Partial<Particle>): Particle => ({ x: o.x, y: o.chest, vx: 0, vy: 0, life: 0.5, max: 0.5, color: PAL.bone, grav: 0, size: 1, ...p });
/** Vida y máximo juntos, con un poco de azar. */
const lasts = (s: number) => {
  const life = s * rnd(0.8, 1.1);
  return { life, max: life };
};

/** Cada `period` segundos, durante `span`, devuelve el avance de 0 a 1; el resto, -1. */
function every(t: number, period: number, span: number, offset = 0): number {
  const k = ((t + offset) % period) / span;
  return k <= 1 ? k : -1;
}

const PLUS = [[0, -1], [-1, 0], [1, 0], [0, 1]];
function star(b: Brush, col: number, row: number, core: string, arm: string) {
  for (const [dx, dy] of PLUS) b.dot(col + dx, row + dy, arm);
  b.dot(col, row, core);
}

/** Pasa una franja en diagonal por las celdas que elige `on`. */
function sweep(b: Brush, k: number, on: (c: string) => boolean, color: string, from = 0, to = 14) {
  const d = Math.round(from + k * (to - from));
  for (let row = 0; row < 14; row++) {
    const col = d - row;
    if (col >= 0 && col < 10 && on(b.cell(col, row))) b.dot(col, row, color);
  }
}

/** Una luz chica corrida del centro; distancias y radio en partes del alcance (adelante es hacia donde mira). */
const lamp = (at: LampAt, ahead: number, up: number, r: number, a: number, tint: Tint): Light => ({ x: at.x + at.facing * ahead * at.reach, y: at.y - up * at.reach, r: r * at.reach, a, tint });
const breath = (t: number, speed: number, depth: number) => 1 - depth + depth * Math.sin(t * speed);

/** Ruido que cambia de a saltos, para parpadeos que no sean parejos. */
const jitter = (n: number) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};

export const AURAS = {
  /** La original: brasas y la lamparita de la antena que late. */
  b10s: {
    tint: "ember",
    beat: (t) => breath(t, 3, 0.06),
    lamps: (at) => [lamp(at, 0, 0.35, 0.35, 0.4 + 0.2 * Math.max(0, Math.sin(at.t * 3)), "ember")],
    rate: 1,
    bit: (o) => base(o, { x: o.x - o.facing * 3, vx: -o.facing * 10, vy: -12, life: 0.35, max: 0.4, color: pick([PAL.emberLight, PAL.ember]), grav: -10 }),
    shine(b) {
      const beat = (Math.sin(b.t * 3) + 1) / 2;
      if (beat > 0.55) b.dot(4, 1, PAL.emberHot);
      const k = every(b.t, 3.2, 0.3);
      if (k >= 0) star(b, 4, 1, PAL.bone, PAL.emberLight);
    },
  },
  /** Se le caen escamas de óxido y la lamparita anda mal, como toda la ciudad. */
  oxido: {
    tint: "rust",
    // anda mal: de golpe baja y vuelve
    beat: (t) => (jitter(Math.floor(t * 11)) > 0.82 ? 0.72 : 1),
    rate: 0.6,
    idle: true,
    bit: (o) => base(o, { x: o.x + rnd(-3, 3), y: o.chest + rnd(-4, 2), vx: -o.facing * 6 + rnd(-4, 4), vy: 4, grav: 50, ...lasts(0.7), shape: "leaf", fade: [PAL.rustLight, PAL.rust, PAL.brick] }),
    shine(b) {
      const on = jitter(Math.floor(b.t * 11)) > 0.3;
      b.dot(2, 1, on ? PAL.emberHot : PAL.brick);
      const k = every(b.t, 4.3, 0.18, 1.1);
      if (k >= 0) star(b, 3, 4, PAL.bone, PAL.gold);
    },
  },
  /** Suelta hojitas y polen que brilla; una gota de rocío en la hoja de arriba. */
  brote: {
    tint: "life",
    beat: (t) => breath(t, 1.2, 0.08),
    lamps: (at) => [lamp(at, 0, 0.4, 0.4, 0.35 + 0.1 * Math.sin(at.t * 1.2), "life")],
    rate: 0.55,
    idle: true,
    bit: (o) =>
      Math.random() < 0.5
        ? base(o, { x: o.x + rnd(-3, 3), y: o.top + 2, vx: -o.facing * 5 + rnd(-3, 3), vy: -6, grav: 8, wob: 2, ...lasts(0.9), shape: "leaf", fade: [PAL.leaf, PAL.mossLight, PAL.moss] })
        : base(o, { x: o.x + rnd(-4, 4), y: o.top + 1, vx: rnd(-4, 4), vy: -8, grav: -2, wob: 2.5, ...lasts(1.1), color: PAL.firefly, glow: true, shape: "blink" }),
    shine(b) {
      const k = every(b.t, 2.8, 0.35);
      if (k < 0) return;
      // la gota baja por la hoja y se enciende al final
      b.dot(k < 0.5 ? 1 : 2, 0, PAL.sun);
      if (k > 0.5) star(b, 2, 0, PAL.bone, PAL.firefly);
    },
  },
  /** Burbujas que suben tambaleando y un reflejo que cruza el vidrio. */
  buzo: {
    tint: "sky",
    beat: (t) => breath(t + Math.sin(t * 0.7), 2.2, 0.07),
    // el farol del casco alumbra hacia donde mira
    lamps: (at) => [lamp(at, 0.45, 0.1, 0.45, 0.55, "sky")],
    rate: 0.55,
    idle: true,
    bit: (o) =>
      Math.random() < 0.4
        ? base(o, { x: o.x + o.facing * 2, y: o.top + 2, vx: -o.facing * 4, vy: -18, grav: -20, wob: 1.5, ...lasts(0.9), color: PAL.sparkLight, glow: true, shape: "ring" })
        : base(o, { x: o.x + o.facing * 2 + rnd(-2, 2), y: o.top + 3, vx: -o.facing * 4, vy: -14, grav: -18, wob: 1, ...lasts(0.6), color: PAL.sparkLight, glow: true }),
    shine(b) {
      const k = every(b.t, 3, 0.4, 0.6);
      if (k >= 0) {
        sweep(b, k, (c) => c === "v", PAL.bone, 5, 13);
        sweep(b, Math.max(0, k - 0.12), (c) => c === "v", PAL.sparkLight, 5, 13);
      }
      if (jitter(Math.floor(b.t * 2)) > 0.8) b.dot(4, 1, PAL.sparkLight);
    },
  },
  /** La rueda larga chispas contra el piso y el cubo destella al girar. */
  monociclo: {
    tint: "gold",
    lamps: (at) => (at.moving && at.grounded ? [{ ...lamp(at, -0.35, 0, 0.4, 0.35 + Math.random() * 0.25, "gold"), y: at.feet }] : []),
    rate: 1,
    bit: (o) =>
      o.grounded
        ? base(o, { x: o.x - o.facing * 2, y: o.feet - 1, vx: -o.facing * rnd(30, 60), vy: -rnd(20, 50), grav: 180, ...lasts(0.35), fade: [PAL.bone, PAL.gold, PAL.emberHot, PAL.goldDark] })
        : Math.random() < 0.3 ? base(o, { x: o.x, y: o.feet - 1, vx: rnd(-6, 6), vy: 10, grav: 60, ...lasts(0.3), color: PAL.gold }) : null,
    shine(b) {
      const spin = Math.floor(b.t * 10) % 4;
      b.dot(4, 11, spin === 0 ? PAL.bone : PAL.gold);
      const tip = Math.floor(b.t * 2) % 2;
      b.dot(tip ? 2 : 6, 0, PAL.gold);
    },
  },
  /** Deja cuadritos que se apagan en los cuatro verdes de la pantalla y un barrido de refresco. */
  portatil: {
    tint: "life",
    // la pantalla refresca en cuatro escalones
    beat: (t) => [1, 0.9, 0.95, 0.86][Math.floor(t * 4) % 4],
    rate: 0.7,
    bit: (o) => {
      const x = Math.round((o.x - o.facing * 4 + rnd(-2, 2)) / 2) * 2;
      const y = Math.round((o.chest + rnd(-4, 4)) / 2) * 2;
      return base(o, { x, y, size: 2, ...lasts(0.7), fade: [PAL.firefly, PAL.fireflyDark, PAL.moss, PAL.barkDark] });
    },
    shine(b) {
      const k = every(b.t, 2.4, 0.35);
      if (k < 0) return;
      const row = Math.floor(k * 14);
      for (let col = 0; col < 10; col++) if (b.cell(col, row) !== ".") b.dot(col, row, PAL.firefly);
    },
  },
  /** Se le vuelan plumas del penacho y un brillo de acero le cruza el yelmo. */
  caballero: {
    tint: "gold",
    lamps: (at) => (every(at.t, 3.5, 0.45, 0.4) >= 0 ? [lamp(at, 0, 0, 0.8, 0.6, "gold")] : []),
    rate: 0.55,
    bit: (o) => base(o, { x: o.x - o.facing * 3, y: o.top + 1, vx: -o.facing * 12, vy: -4, grav: 25, wob: 1, ...lasts(0.7), shape: "leaf", fade: [PAL.rose, PAL.roseDark] }),
    shine(b) {
      const k = every(b.t, 3.5, 0.45, 0.4);
      if (k < 0) return;
      if (k < 0.8) sweep(b, k / 0.8, (c) => c === "l" || c === "s", PAL.bone, 2, 14);
      else star(b, 2, 4, PAL.bone, PAL.metalLight);
    },
  },
  /** Estrellitas de magia y dos luces que le dan vueltas. */
  mago: {
    tint: "violet",
    lamps: (at) => [0, 1].map((i) => {
      const a = at.t * 3 + i * Math.PI;
      return lamp(at, Math.cos(a) * 0.5 * at.facing, Math.sin(a) * 0.2, 0.35, 0.6, i ? "violet" : "sky");
    }),
    rate: 0.9,
    idle: true,
    bit: (o) => base(o, { x: o.x + rnd(-3, 3), y: o.chest + rnd(-6, 0), vx: -o.facing * 8 + rnd(-4, 4), vy: -rnd(10, 18), grav: 6, ...lasts(0.6), glow: true, shape: "star", fade: [PAL.bone, PAL.sparkLight, PAL.violet] }),
    shine(b) {
      for (let i = 0; i < 2; i++) {
        const a = b.t * 3 + i * Math.PI;
        // solo se ven cuando pasan por delante
        if (Math.sin(a) > -0.15) b.dot(Math.round(4.5 + Math.cos(a) * 6), Math.round(8 + Math.sin(a) * 1.5), i ? PAL.violet : PAL.sparkLight);
      }
      b.dot(4, 3, Math.floor(b.t * 5) % 3 ? PAL.gold : PAL.bone);
    },
  },
  /** Saltan monedas y las luces del cartel corren como en una sala de juegos. */
  recreativa: {
    tint: "gold",
    beat: (t) => 0.88 + 0.12 * (Math.floor(t * 8) % 2),
    lamps: (at) => [lamp(at, 0, 0.45, 0.4, 0.45, Math.floor(at.t * 8) % 2 ? "rose" : "gold")],
    rate: 0.3,
    bit: (o) => base(o, { x: o.x - o.facing * 2, y: o.top + 1, vx: -o.facing * 20 + rnd(-8, 8), vy: -rnd(60, 80), grav: 260, ...lasts(0.55), color: PAL.gold, shape: "coin" }),
    shine(b) {
      const step = Math.floor(b.t * 8);
      for (let col = 1; col <= 7; col++) b.dot(col, 1, (col + step) % 2 ? PAL.gold : PAL.rose);
      b.dot((step % 7) + 1, 1, PAL.bone);
    },
  },
  /** Deja estrellas quietas que titilan, como si caminara por el espacio, y un satélite chiquito. */
  astronauta: {
    tint: "spark",
    lamps: (at) => {
      const a = at.t * 1.6;
      const lights = [lamp(at, Math.cos(a) * 0.55 * at.facing, Math.sin(a) * 0.15 + 0.1, 0.3, 0.55, "spark")];
      if (every(at.t, 1.2, 0.12) >= 0) lights.push(lamp(at, 0.1, 0.35, 0.25, 0.7, "ember"));
      return lights;
    },
    rate: 0.5,
    idle: true,
    bit: (o) => base(o, { x: o.x + rnd(-6, 6), y: o.chest + rnd(-8, 2), ...lasts(1), color: pick([PAL.bone, PAL.skyLow]), glow: true, shape: "twinkle" }),
    shine(b) {
      b.dot(6, 1, every(b.t, 1.2, 0.12) >= 0 ? PAL.emberHot : PAL.ember);
      const a = b.t * 1.6;
      const front = Math.sin(a) > 0 || Math.abs(Math.cos(a)) > 0.75;
      if (!front) return;
      const col = Math.round(4 + Math.cos(a) * 7);
      const row = Math.round(4 + Math.sin(a) * 2);
      b.dot(col, row, PAL.bone);
      b.dot(col + 1, row, PAL.skyMid);
      b.dot(col - 1, row, PAL.skyMid);
    },
  },
  /** Como una luciérnaga más: la panza late y otras lo acompañan un rato. */
  luciernaga: {
    tint: "life",
    beat: (t) => 0.85 + 0.15 * ((Math.sin(t * 2.6) + 1) / 2),
    lamps: (at) => [lamp(at, 0, 0, 0.6, 0.3 + 0.3 * ((Math.sin(at.t * 2.6) + 1) / 2), "life")],
    rate: 0.35,
    idle: true,
    bit: (o) => base(o, { x: o.x + rnd(-3, 3), y: o.chest, vx: -o.facing * 6 + rnd(-5, 5), vy: -rnd(6, 12), grav: -4, wob: 3, ...lasts(1.3), color: PAL.firefly, glow: true, shape: "blink" }),
    shine(b) {
      const beat = (Math.sin(b.t * 2.6) + 1) / 2;
      for (const row of [8, 9])
        for (let col = 0; col < 10; col++) {
          const c = b.cell(col, row);
          if (c === "F") b.dot(col, row, beat > 0.7 ? PAL.bone : PAL.firefly);
          else if (c === "f" && beat > 0.45) b.dot(col, row, PAL.firefly);
        }
      const side = Math.floor(b.t * 1.5) % 2;
      b.dot(1, 0, side ? PAL.bone : PAL.firefly);
      b.dot(7, 0, side ? PAL.firefly : PAL.bone);
    },
  },
  /** Los rayos de la cabeza laten hacia afuera y suben chispas tibias. */
  amanecer: {
    tint: "gold",
    beat: (t) => breath(t, 0.9, 0.1),
    lamps: (at) => [lamp(at, 0, 0.45, 0.5, every(at.t, 4, 0.3, 2) >= 0 ? 0.8 : 0.5, "gold")],
    rate: 0.55,
    idle: true,
    bit: (o) => base(o, { x: o.x + rnd(-4, 4), y: o.top + 1, vx: -o.facing * 4 + rnd(-3, 3), vy: -14, grav: -6, wob: 1, ...lasts(0.8), glow: true, fade: [PAL.sun, PAL.gold, PAL.emberLight] }),
    shine(b) {
      // cada tanto sale el sol: todos los rayos se encienden de golpe
      if (every(b.t, 4, 0.3, 2) >= 0) {
        for (let row = 0; row < 3; row++) for (let col = 0; col < 10; col++) if (b.cell(col, row) === "y") b.dot(col, row, PAL.bone);
        return;
      }
      const out = Math.floor(b.t * 4) % 2;
      if (out) for (const [c, r] of [[4, -1], [0, 0], [8, 0]]) b.dot(c, r, PAL.gold);
      else for (const [c, r] of [[4, 0], [1, 1], [7, 1]]) b.dot(c, r, PAL.bone);
    },
  },
} satisfies Record<string, Aura>;
