import { createAudio, type Sfx } from "@/game/audio";
import { LEVELS, PLAYER_H, PLAYER_W, type LevelDef, type MoverDef, type Rect } from "@/game/levels";

const SPEED = 228;
const ACCEL_G = 2800;
const ACCEL_A = 1600;
const FRICTION = 3400;
const G_UP = 1280;
const G_FALL = 2480;
const G_APEX = 640;
const JUMP_V = -528;
const DJUMP_V = -468;
const WALL_VX = 268;
const WALL_VY = -500;
const SLIDE_MAX = 78;
const TERMINAL = 760;
const COYOTE = 0.11;
const BUFFER = 0.13;
const STEP = 1 / 60;

const SAVE_KEY = "iluminary-v1";

type Tint = "ember" | "spark" | "rose" | "gold";

type Light = { x: number; y: number; r: number; a: number; tint: Tint };

type Burst = Light & { life: number; max: number };

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  tint: Tint;
};

type LiveMover = MoverDef & {
  id: string;
  ox: number;
  oy: number;
  prevX: number;
  prevY: number;
};

type Collider = Rect & { kind: "solid" | "oneway" | "mover"; id: string };

export type Mode = "menu" | "levels" | "play" | "pause" | "dead" | "win";

export type Snapshot = {
  mode: Mode;
  levelIndex: number;
  levelName: string;
  attempts: number;
  hasCheckpoint: boolean;
  best: Array<number | null>;
  hint: string;
  shake: boolean;
  muted: boolean;
};

export type GameApi = {
  startLevel: (index: number) => void;
  respawn: () => void;
  restart: () => void;
  pause: () => void;
  resume: () => void;
  menu: () => void;
  showLevels: () => void;
  next: () => void;
  hold: (code: string, down: boolean) => void;
  toggleMute: () => void;
  toggleShake: () => void;
  destroy: () => void;
};

declare global {
  interface Window {
    __controlsTest?: {
      getX: () => number;
      getY: () => number;
      getSpeed: () => number;
      getYaw: () => number;
      setKeys: (codes: string[]) => void;
    };
  }
}

const TINT: Record<Tint, string> = {
  ember: "240,180,90",
  spark: "122,215,255",
  rose: "255,93,115",
  gold: "255,225,168",
};

type Save = { best: Array<number | null>; shake: boolean; mute: boolean };

function loadSave(): Save {
  const empty: Save = { best: LEVELS.map(() => null), shake: true, mute: false };
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<Save>;
    const best = LEVELS.map((_, i) => {
      const n = parsed.best?.[i];
      return typeof n === "number" && n > 0 ? n : null;
    });
    return {
      best,
      shake: parsed.shake !== false,
      mute: parsed.mute === true,
    };
  } catch {
    return empty;
  }
}

function clamp(v: number, a: number, b: number) {
  return Math.max(a, Math.min(b, v));
}

function overlap(a: Rect, b: Rect) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function prefersReducedMotion() {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

export function createGame(canvas: HTMLCanvasElement, onChange: (snap: Snapshot) => void): GameApi {
  const context = canvas.getContext("2d");
  const world = document.createElement("canvas");
  const dark = document.createElement("canvas");
  const worldContext = world.getContext("2d");
  const darkContext = dark.getContext("2d");
  if (!context || !worldContext || !darkContext) throw new Error("Canvas no disponible");
  const ctx: CanvasRenderingContext2D = context;
  const wctx: CanvasRenderingContext2D = worldContext;
  const dctx: CanvasRenderingContext2D = darkContext;

  const audio: Sfx = createAudio();
  const save = loadSave();
  if (prefersReducedMotion()) save.shake = false;

  const keys = new Set<string>();
  const touch = new Set<string>();
  let qa: Set<string> | null = null;

  let mode: Mode = "menu";
  let levelIndex = 0;
  let level: LevelDef = LEVELS[0];
  let attempts = 1;
  let hint = "";
  let hintT = 0;
  let time = 0;
  let menuT = 0;
  let trauma = 0;
  let freeze = 0;
  let charge = 0;
  let rideId: string | null = null;
  let snapCam = true;
  let raf = 0;
  let acc = 0;
  let last = performance.now();
  let viewW = 800;
  let viewH = 450;
  let destroyed = false;

  const cam = { x: 0, y: 0 };
  const bursts: Burst[] = [];
  const particles: Particle[] = [];
  let movers: LiveMover[] = [];
  let spawn = { x: 0, y: 0 };
  let checkpointOn = false;
  let stepCool = 0;
  let slideCool = 0;
  let portalHum = 0;
  let jumpBuffer = 0;

  const player = {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    facing: 1,
    grounded: false,
    wallL: false,
    wallR: false,
    sliding: false,
    coyote: 0,
    jumps: 1,
    jumpCut: false,
    drop: 0,
    wallLock: 0,
    invuln: 0,
    anim: 0,
    squash: 0,
    prevX: 0,
    prevY: 0,
  };

  let prevJump = false;
  let prevPause = false;
  let prevRestart = false;
  const actions = {
    moveX: 0,
    down: false,
    jump: false,
    jumpPressed: false,
    pausePressed: false,
    restartPressed: false,
  };

  function persist() {
    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({ best: save.best, shake: save.shake, mute: save.mute }),
    );
  }

  function emit() {
    onChange({
      mode,
      levelIndex,
      levelName: level.name,
      attempts,
      hasCheckpoint: checkpointOn,
      best: save.best.slice(),
      hint: hintT > 0 ? hint : "",
      shake: save.shake,
      muted: save.mute,
    });
  }

  function held(code: string) {
    if (qa) return qa.has(code);
    return keys.has(code) || touch.has(code);
  }

  function burst(x: number, y: number, r: number, life: number, tint: Tint, a = 1) {
    bursts.push({ x, y, r, life, max: life, tint, a });
    if (bursts.length > 72) bursts.splice(0, bursts.length - 72);
  }

  function spark(x: number, y: number, tint: Tint, n: number, speed: number) {
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * Math.PI * 2;
      const sp = speed * (0.35 + Math.random());
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp - 20,
        life: 0.28 + Math.random() * 0.35,
        max: 0.63,
        size: 1.4 + Math.random() * 2.2,
        tint,
      });
    }
    if (particles.length > 160) particles.splice(0, particles.length - 160);
  }

  function feetToBody(feetX: number, feetY: number) {
    player.x = feetX - PLAYER_W / 2;
    player.y = feetY - PLAYER_H;
  }

  function bootLevel(index: number) {
    levelIndex = clamp(index, 0, LEVELS.length - 1);
    level = LEVELS[levelIndex];
    attempts = 1;
    checkpointOn = false;
    charge = 0;
    rideId = null;
    bursts.length = 0;
    particles.length = 0;
    hint = level.hint;
    hintT = 4.4;
    movers = level.movers.map((m, i) => ({
      ...m,
      id: `m${i}`,
      ox: m.x,
      oy: m.y,
      prevX: m.x,
      prevY: m.y,
    }));
    spawn = {
      x: level.spawn.x - PLAYER_W / 2,
      y: level.spawn.y - PLAYER_H,
    };
    placePlayer(spawn.x, spawn.y);
    snapCam = true;
    mode = "play";
    emit();
  }

  function placePlayer(x: number, y: number) {
    player.x = x;
    player.y = y;
    player.vx = 0;
    player.vy = 0;
    player.grounded = false;
    player.wallL = false;
    player.wallR = false;
    player.sliding = false;
    player.coyote = 0;
    player.jumps = 1;
    player.jumpCut = false;
    player.drop = 0;
    player.wallLock = 0;
    jumpBuffer = 0;
    player.invuln = 0.45;
    player.squash = 0;
    player.prevX = x;
    player.prevY = y;
    rideId = null;
  }

  function doJump(double: boolean) {
    player.vy = double ? DJUMP_V : JUMP_V;
    player.grounded = false;
    player.coyote = 0;
    player.jumpCut = true;
    player.sliding = false;
    actions.jumpPressed = false;
    const cx = player.x + PLAYER_W / 2;
    const cy = player.y + PLAYER_H * 0.45;
    if (double) {
      burst(cx, cy, 280, 1.05, "spark");
      spark(cx, player.y + PLAYER_H, "spark", 12, 140);
    } else {
      burst(cx, cy, 240, 0.95, "ember");
      spark(cx, player.y + PLAYER_H, "ember", 8, 110);
    }
    audio.jump(double);
    trauma = Math.min(1, trauma + (double ? 0.16 : 0.08));
  }

  function doWallJump() {
    let dir = player.facing;
    if (player.wallL && !player.wallR) dir = 1;
    else if (player.wallR && !player.wallL) dir = -1;
    else dir = player.facing === 0 ? 1 : -player.facing;
    player.vx = dir * WALL_VX;
    player.vy = WALL_VY;
    player.facing = dir;
    player.jumps = 1;
    player.coyote = 0;
    player.jumpCut = true;
    player.sliding = false;
    player.wallLock = 0.14;
    player.grounded = false;
    actions.jumpPressed = false;
    const x = dir > 0 ? player.x : player.x + PLAYER_W;
    burst(x, player.y + PLAYER_H * 0.5, 150, 0.7, "gold");
    spark(x, player.y + 10, "gold", 8, 120);
    audio.jump(false);
  }

  function die() {
    if (player.invuln > 0 || mode !== "play") return;
    mode = "dead";
    trauma = 0.85;
    freeze = 0.05;
    const cx = player.x + PLAYER_W / 2;
    burst(cx, player.y + 12, 220, 0.7, "rose", 0.9);
    spark(cx, player.y + 16, "rose", 18, 180);
    audio.die();
    emit();
  }

  function win() {
    if (mode !== "play") return;
    mode = "win";
    const prev = save.best[levelIndex];
    if (prev == null || attempts < prev) save.best[levelIndex] = attempts;
    persist();
    trauma = 0.28;
    burst(level.goal.x, level.goal.y, 280, 1.3, "spark");
    spark(level.goal.x, level.goal.y, "gold", 22, 160);
    audio.win();
    emit();
  }

  function colliders(): Collider[] {
    const list: Collider[] = [];
    level.solids.forEach((s, i) => list.push({ ...s, kind: "solid", id: `s${i}` }));
    level.oneways.forEach((s, i) => list.push({ ...s, kind: "oneway", id: `o${i}` }));
    for (const m of movers) {
      list.push({ x: m.x, y: m.y, w: m.w, h: m.h, kind: "mover", id: m.id });
    }
    return list;
  }

  function updateMovers(dt: number) {
    for (const m of movers) {
      m.prevX = m.x;
      m.prevY = m.y;
      const o = Math.sin((time * Math.PI * 2) / m.period + (m.phase ?? 0));
      if (m.axis === "x") {
        m.x = m.ox + o * m.amp;
        m.y = m.oy;
      } else {
        m.x = m.ox;
        m.y = m.oy + o * m.amp;
      }
      void dt;
    }
  }

  function resolveX(cols: Collider[]) {
    player.wallL = false;
    player.wallR = false;
    const body: Rect = { x: player.x, y: player.y, w: PLAYER_W, h: PLAYER_H };
    for (const s of cols) {
      if (s.kind !== "solid") continue;
      if (!overlap(body, s)) continue;
      const prevRight = player.prevX + PLAYER_W;
      const prevLeft = player.prevX;
      if (player.x + PLAYER_W > s.x && prevRight <= s.x + 0.8) {
        player.x = s.x - PLAYER_W;
        if (player.vx > 0) player.vx = 0;
        player.wallR = true;
      } else if (player.x < s.x + s.w && prevLeft >= s.x + s.w - 0.8) {
        player.x = s.x + s.w;
        if (player.vx < 0) player.vx = 0;
        player.wallL = true;
      }
      body.x = player.x;
    }
  }

  function probeWalls(cols: Collider[]) {
    const left: Rect = { x: player.x - 3, y: player.y + 6, w: 4, h: PLAYER_H - 12 };
    const right: Rect = { x: player.x + PLAYER_W - 1, y: player.y + 6, w: 4, h: PLAYER_H - 12 };
    for (const s of cols) {
      if (s.kind === "oneway") continue;
      if (overlap(left, s)) player.wallL = true;
      if (overlap(right, s)) player.wallR = true;
    }
  }

  function resolveY(cols: Collider[]) {
    const body: Rect = { x: player.x, y: player.y, w: PLAYER_W, h: PLAYER_H };
    for (const s of cols) {
      if (!overlap(body, s)) continue;
      const prevBottom = player.prevY + PLAYER_H;
      const prevTop = player.prevY;
      const fromAbove = prevBottom <= s.y + 2.5 && player.vy >= 0;
      const canLand = s.kind === "solid" || (player.drop <= 0 && fromAbove);
      if (canLand && player.y + PLAYER_H > s.y && fromAbove) {
        const impact = player.vy;
        player.y = s.y - PLAYER_H;
        player.vy = 0;
        player.grounded = true;
        if (s.kind === "mover") rideId = s.id;
        if (impact > 260) {
          player.squash = 0.12;
          trauma = Math.min(1, trauma + 0.18);
          freeze = Math.max(freeze, 0.035);
          burst(player.x + PLAYER_W / 2, player.y + PLAYER_H, 130, 0.45, "gold", 0.75);
          spark(player.x + PLAYER_W / 2, player.y + PLAYER_H, "ember", 6, 80);
          audio.land();
        }
      } else if (s.kind === "solid" && player.y < s.y + s.h && prevTop >= s.y + s.h - 2 && player.vy < 0) {
        player.y = s.y + s.h;
        player.vy = 0;
      }
      body.y = player.y;
    }
  }

  function pollPad() {
    const pads = navigator.getGamepads?.();
    if (!pads) return { x: 0, jump: false, down: false, pause: false };
    let x = 0;
    let jump = false;
    let down = false;
    let pause = false;
    for (const pad of pads) {
      if (!pad || pad.mapping !== "standard") continue;
      const ax = pad.axes[0] ?? 0;
      const ay = pad.axes[1] ?? 0;
      const mag = Math.hypot(ax, ay);
      const dz = 0.18;
      if (mag > dz) {
        const scale = (mag - dz) / (1 - dz) / mag;
        x += ax * scale;
      }
      if (pad.buttons[14]?.pressed) x -= 1;
      if (pad.buttons[15]?.pressed) x += 1;
      if (pad.buttons[0]?.pressed || pad.buttons[12]?.pressed) jump = true;
      if (pad.buttons[13]?.pressed || ay > 0.55) down = true;
      if (pad.buttons[9]?.pressed) pause = true;
    }
    return { x: clamp(x, -1, 1), jump, down, pause };
  }

  function readActions() {
    const pad = pollPad();
    let mx = 0;
    if (held("KeyA") || held("ArrowLeft")) mx -= 1;
    if (held("KeyD") || held("ArrowRight")) mx += 1;
    mx = clamp(mx + pad.x, -1, 1);
    const jump = held("Space") || held("KeyW") || held("ArrowUp") || pad.jump;
    const down = held("KeyS") || held("ArrowDown") || pad.down;
    const pause = held("Escape") || held("KeyP") || pad.pause;
    const restart = held("KeyR");
    actions.moveX = mx;
    actions.down = down;
    actions.jump = jump;
    actions.jumpPressed = jump && !prevJump;
    actions.pausePressed = pause && !prevPause;
    actions.restartPressed = restart && !prevRestart;
    prevJump = jump;
    prevPause = pause;
    prevRestart = restart;
  }

  function simulate(dt: number) {
    time += dt;
    if (mode !== "play") {
      decayFx(dt);
      return;
    }
    if (freeze > 0) {
      freeze -= dt;
      decayFx(dt);
      return;
    }

    updateMovers(dt);
    if (rideId) {
      const m = movers.find((item) => item.id === rideId);
      if (m) {
        player.x += m.x - m.prevX;
        player.y += m.y - m.prevY;
      }
    }

    readActions();

    if (actions.pausePressed) {
      mode = "pause";
      emit();
      return;
    }
    if (actions.restartPressed) {
      bootLevel(levelIndex);
      return;
    }

    const left = actions.moveX < -0.2;
    const right = actions.moveX > 0.2;
    const accel = player.grounded ? ACCEL_G : ACCEL_A;
    if (left && !right) player.vx -= accel * dt;
    else if (right && !left) player.vx += accel * dt;
    else if (player.grounded) {
      const f = FRICTION * dt;
      if (Math.abs(player.vx) <= f) player.vx = 0;
      else player.vx -= Math.sign(player.vx) * f;
    } else {
      player.vx *= Math.exp(-0.7 * dt);
    }
    player.vx = clamp(player.vx, -SPEED, SPEED);
    if (left && !right) player.facing = -1;
    else if (right && !left) player.facing = 1;

    if (player.wallLock > 0) player.wallLock -= dt;
    const pushL = left && player.wallL;
    const pushR = right && player.wallR;
    player.sliding =
      player.wallLock <= 0 && !player.grounded && player.vy > 0 && (pushL || pushR);

    let g = player.vy < 0 ? G_UP : G_FALL;
    if (!player.grounded && Math.abs(player.vy) < 100 && actions.jump) g = G_APEX;
    if (player.sliding) g = 820;
    player.vy += g * dt;
    if (player.sliding && player.vy > SLIDE_MAX) player.vy = SLIDE_MAX;
    if (player.vy > TERMINAL) player.vy = TERMINAL;

    if (!actions.jump && player.jumpCut && player.vy < 0) {
      player.vy *= 0.48;
      player.jumpCut = false;
    }

    if (actions.jumpPressed) jumpBuffer = BUFFER;

    const canGround = (player.grounded || player.coyote > 0) && player.drop <= 0;
    let usedJump = false;
    if (actions.down && player.grounded && actions.jumpPressed) {
      player.drop = 0.18;
      player.grounded = false;
      player.coyote = 0;
      player.y += 3;
      usedJump = true;
    } else if (canGround && jumpBuffer > 0) {
      doJump(false);
      usedJump = true;
    } else if (player.sliding && jumpBuffer > 0) {
      doWallJump();
      usedJump = true;
    } else if (
      actions.jumpPressed &&
      !player.grounded &&
      player.coyote <= 0 &&
      player.jumps > 0
    ) {
      player.jumps -= 1;
      doJump(true);
      usedJump = true;
    }
    if (usedJump) jumpBuffer = 0;
    else jumpBuffer = Math.max(0, jumpBuffer - dt);

    if (player.drop > 0) player.drop -= dt;

    const cols = colliders();
    player.grounded = false;
    const keepRide = rideId;
    rideId = null;

    const xSteps = Math.max(1, Math.ceil(Math.abs(player.vx * dt) / 6));
    const sx = (player.vx * dt) / xSteps;
    for (let i = 0; i < xSteps; i++) {
      player.prevX = player.x;
      player.x += sx;
      resolveX(cols);
    }
    probeWalls(cols);

    const ySteps = Math.max(1, Math.ceil(Math.abs(player.vy * dt) / 6));
    const sy = (player.vy * dt) / ySteps;
    for (let i = 0; i < ySteps; i++) {
      player.prevY = player.y;
      player.y += sy;
      resolveY(cols);
    }

    if (!rideId && keepRide && player.grounded) {
      const m = movers.find((item) => item.id === keepRide);
      if (m) {
        const feet = player.y + PLAYER_H;
        const horiz = player.x + PLAYER_W > m.x + 4 && player.x < m.x + m.w - 4;
        if (horiz && Math.abs(feet - m.y) < 6) rideId = m.id;
      }
    }

    if (player.grounded) {
      player.coyote = COYOTE;
      player.jumps = 1;
    } else {
      player.coyote = Math.max(0, player.coyote - dt);
    }

    if (player.grounded && Math.abs(player.vx) > 36) {
      stepCool -= dt;
      if (stepCool <= 0) {
        stepCool = 0.12;
        burst(player.x + PLAYER_W / 2, player.y + PLAYER_H, 86, 0.42, "ember", 0.7);
        spark(player.x + PLAYER_W / 2, player.y + PLAYER_H - 1, "ember", 2, 40);
        audio.step();
      }
      player.anim += dt * (12 + Math.abs(player.vx) / 40);
    } else {
      player.anim += dt * 2;
    }

    if (player.sliding) {
      slideCool -= dt;
      if (slideCool <= 0) {
        slideCool = 0.07;
        const x = player.wallL ? player.x : player.x + PLAYER_W;
        burst(x, player.y + PLAYER_H * 0.55, 64, 0.32, "gold", 0.85);
        spark(x, player.y + 8, "gold", 2, 50);
        audio.slide();
      }
    }

    if (player.squash > 0) player.squash -= dt;
    if (player.invuln > 0) player.invuln -= dt;

    const inset: Rect = {
      x: player.x + 3,
      y: player.y + 4,
      w: PLAYER_W - 6,
      h: PLAYER_H - 6,
    };
    if (player.invuln <= 0) {
      for (const h of level.hazards) {
        if (overlap(inset, h)) {
          die();
          break;
        }
      }
    }
    if (player.y > level.h + 24 || player.x < -48 || player.x > level.w + 24) die();

    for (const c of level.checkpoints) {
      const dx = player.x + PLAYER_W / 2 - c.x;
      const dy = player.y + PLAYER_H - c.y;
      if (dx * dx + dy * dy < 34 * 34) {
        const nx = c.x - PLAYER_W / 2;
        const ny = c.y - PLAYER_H;
        if (!checkpointOn || spawn.x !== nx || spawn.y !== ny) {
          spawn = { x: nx, y: ny };
          checkpointOn = true;
          burst(c.x, c.y - 16, 170, 1.1, "gold");
          spark(c.x, c.y - 18, "gold", 10, 90);
          audio.check();
          emit();
        }
      }
    }

    const pcx = player.x + PLAYER_W / 2;
    const pcy = player.y + PLAYER_H * 0.45;
    const gx = pcx - level.goal.x;
    const gy = pcy - level.goal.y;
    if (gx * gx + gy * gy < 40 * 40) {
      charge += dt;
      portalHum -= dt;
      if (portalHum <= 0) {
        portalHum = 0.12;
        audio.portal();
      }
      if (charge >= 0.48) win();
    } else {
      charge = Math.max(0, charge - dt * 1.6);
    }

    decayFx(dt);
    if (hintT > 0) {
      hintT -= dt;
      if (hintT <= 0) emit();
    }
  }

  function decayFx(dt: number) {
    for (let i = bursts.length - 1; i >= 0; i--) {
      bursts[i].life -= dt;
      if (bursts[i].life <= 0) bursts.splice(i, 1);
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 40 * dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
  }

  function handleMenus() {
    if (mode === "play") return;
    readActions();
    if (mode === "menu" && actions.jumpPressed) bootLevel(levelIndex);
    else if (mode === "dead" && actions.jumpPressed) respawn();
    else if (mode === "dead" && actions.restartPressed) bootLevel(levelIndex);
    else if (mode === "pause" && (actions.pausePressed || actions.jumpPressed)) {
      mode = "play";
      emit();
    } else if (mode === "win" && actions.jumpPressed) next();
  }

  function respawn() {
    if (mode !== "dead") return;
    attempts += 1;
    placePlayer(spawn.x, spawn.y);
    charge = 0;
    jumpBuffer = 0;
    mode = "play";
    burst(spawn.x + PLAYER_W / 2, spawn.y + 8, 120, 0.6, "ember");
    emit();
  }

  function next() {
    if (levelIndex < LEVELS.length - 1) bootLevel(levelIndex + 1);
    else {
      mode = "menu";
      emit();
    }
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    viewW = Math.max(320, rect.width);
    viewH = Math.max(240, rect.height);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const bw = Math.floor(viewW * dpr);
    const bh = Math.floor(viewH * dpr);
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
    if (world.width !== Math.floor(viewW) || world.height !== Math.floor(viewH)) {
      world.width = Math.floor(viewW);
      world.height = Math.floor(viewH);
      dark.width = world.width;
      dark.height = world.height;
    }
  }

  function updateCamera(dt: number) {
    const look = player.facing * Math.min(84, viewW * 0.1);
    let dx = player.x + PLAYER_W / 2 - viewW * 0.4 + look;
    let dy = player.y + PLAYER_H / 2 - viewH * 0.5;
    if (level.w <= viewW) dx = (level.w - viewW) / 2;
    else dx = clamp(dx, 0, level.w - viewW);
    if (level.h <= viewH) dy = (level.h - viewH) / 2;
    else dy = clamp(dy, 0, level.h - viewH);
    if (snapCam) {
      cam.x = dx;
      cam.y = dy;
      snapCam = false;
      return;
    }
    const k = 1 - Math.exp(-4.5 * dt);
    cam.x += (dx - cam.x) * k;
    cam.y += (dy - cam.y) * k;
  }

  function hash(n: number) {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  }

  function drawBlock(g: CanvasRenderingContext2D, r: Rect, lip: string) {
    const grd = g.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
    grd.addColorStop(0, "#7d7598");
    grd.addColorStop(0.22, "#4e4668");
    grd.addColorStop(1, "#2a243c");
    g.fillStyle = grd;
    g.fillRect(r.x, r.y, r.w, r.h);
    g.fillStyle = "#efe6d4";
    g.fillRect(r.x, r.y, r.w, 4);
    g.fillStyle = lip;
    g.fillRect(r.x, r.y + 4, r.w, 3);
    g.strokeStyle = "rgba(255,244,220,0.05)";
    g.lineWidth = 1;
    const cracks = 2 + Math.floor(hash(r.x + r.y) * 3);
    for (let i = 0; i < cracks; i++) {
      const x = r.x + 8 + hash(r.x * 3 + i) * (r.w - 16);
      g.beginPath();
      g.moveTo(x, r.y + 8);
      g.lineTo(x + (hash(i + r.y) - 0.5) * 14, r.y + Math.min(r.h - 6, 28 + hash(i) * 40));
      g.stroke();
    }
  }

  function drawSpikes(g: CanvasRenderingContext2D, r: Rect) {
    const n = Math.max(1, Math.floor(r.w / 14));
    const sw = r.w / n;
    for (let i = 0; i < n; i++) {
      g.fillStyle = i % 2 ? "#ff5d73" : "#c43755";
      g.beginPath();
      g.moveTo(r.x + i * sw, r.y + r.h);
      g.lineTo(r.x + i * sw + sw / 2, r.y);
      g.lineTo(r.x + (i + 1) * sw, r.y + r.h);
      g.fill();
    }
  }

  function drawCrystal(g: CanvasRenderingContext2D, x: number, y: number, on: boolean) {
    g.save();
    g.translate(x, y);
    g.fillStyle = "#3a3348";
    g.fillRect(-10, -5, 20, 7);
    g.fillStyle = on ? "#f0b45a" : "#6d675c";
    g.beginPath();
    g.moveTo(0, -30);
    g.lineTo(9, -10);
    g.lineTo(0, -2);
    g.lineTo(-9, -10);
    g.closePath();
    g.fill();
    if (on) {
      g.globalAlpha = 0.45 + Math.sin(time * 5) * 0.15;
      g.fillStyle = "#fff1cc";
      g.fill();
    }
    g.restore();
  }

  function drawPortal(g: CanvasRenderingContext2D, x: number, y: number, power: number) {
    g.save();
    g.translate(x, y);
    const spin = time * 2.2;
    for (let i = 0; i < 3; i++) {
      g.save();
      g.rotate(spin * (i % 2 ? -1 : 1) + i);
      g.scale(1, 0.38 + i * 0.12);
      g.strokeStyle = i === 1 ? "#7ad7ff" : "#f0b45a";
      g.globalAlpha = 0.75 + power * 0.25;
      g.lineWidth = 2.2;
      g.beginPath();
      g.arc(0, 0, 18 - i * 4, 0, Math.PI * 2);
      g.stroke();
      g.restore();
    }
    g.globalAlpha = 0.35 + power * 0.55;
    g.fillStyle = "#d7f6ff";
    g.beginPath();
    g.arc(0, 0, 4 + power * 6, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  function drawHero(
    g: CanvasRenderingContext2D,
    x: number,
    y: number,
    facing: number,
    pose: "idle" | "run" | "jump" | "fall" | "slide",
  ) {
    g.save();
    const bob = pose === "idle" ? Math.sin(time * 2.4) * 1.1 : 0;
    const stride = pose === "run" ? Math.sin(player.anim) : pose === "jump" ? 0.7 : pose === "fall" ? -0.4 : 0;
    const squash = player.squash > 0 ? 0.82 : pose === "jump" ? 1.12 : 1;
    g.translate(x + PLAYER_W / 2, y + PLAYER_H);
    g.scale((facing < 0 ? -1 : 1) * 1.7, 1.7);
    g.scale(1 / squash, squash);
    if (pose === "slide") g.rotate(-0.35);
    g.translate(0, bob);

    g.fillStyle = "rgba(255,214,140,0.9)";
    g.beginPath();
    g.arc(2, -26, 18, 0, Math.PI * 2);
    g.fill();

    g.strokeStyle = "#161311";
    g.lineWidth = 3.4;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(-2, -12);
    g.lineTo(-5 - stride * 6, -1);
    g.moveTo(2, -12);
    g.lineTo(4 + stride * 6, -1);
    g.stroke();
    g.fillStyle = "#3a2418";
    g.fillRect(-9 - stride * 5, -3.2, 8, 3.4);
    g.fillRect(1 + stride * 5, -3.2, 8, 3.4);
    g.fillStyle = "#e0a15a";
    g.fillRect(-9 - stride * 5, -3.2, 8, 1.1);
    g.fillRect(1 + stride * 5, -3.2, 8, 1.1);

    g.fillStyle = "#3c3648";
    g.beginPath();
    g.moveTo(-12, -32);
    g.quadraticCurveTo(-18, -16, -11, -4);
    g.lineTo(11, -3);
    g.quadraticCurveTo(15, -18, 9, -32);
    g.closePath();
    g.fill();
    g.strokeStyle = "#c9863a";
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(-11, -6);
    g.quadraticCurveTo(0, -2, 11, -5);
    g.stroke();

    g.fillStyle = "#1b1816";
    g.beginPath();
    g.arc(0, -34, 9.2, Math.PI * 0.95, Math.PI * 2.05);
    g.quadraticCurveTo(10, -24, 7, -20);
    g.lineTo(-7, -20);
    g.quadraticCurveTo(-10, -24, -9, -34);
    g.fill();

    g.fillStyle = "#ead7c6";
    g.beginPath();
    g.ellipse(3, -32, 3.3, 3.7, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#1a120e";
    g.fillRect(4, -33.2, 1.5, 1.7);
    g.strokeStyle = "#e0a15a";
    g.lineWidth = 1.15;
    g.beginPath();
    g.arc(2, -36, 4.4, Math.PI * 1.05, Math.PI * 1.95);
    g.stroke();

    g.fillStyle = "#f0b45a";
    g.fillRect(7, -18, 2.5, 4.2);
    g.fillStyle = "rgba(255,220,150,0.85)";
    g.beginPath();
    g.arc(8.2, -14, 3.2, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  function poseOf(): "idle" | "run" | "jump" | "fall" | "slide" {
    if (player.sliding) return "slide";
    if (!player.grounded && player.vy < -40) return "jump";
    if (!player.grounded) return "fall";
    if (Math.abs(player.vx) > 24) return "run";
    return "idle";
  }

  function drawRuins(g: CanvasRenderingContext2D, w: number, h: number, seed: number) {
    let x = 20;
    let i = 0;
    while (x < w) {
      const rh = 70 + hash(seed + i * 5) * 200;
      const rw = 14 + hash(seed + i) * 22;
      g.fillStyle = "rgba(54,46,74,0.55)";
      g.fillRect(x, h - rh - 8, rw, rh);
      x += 64 + hash(seed + i * 2) * 80;
      i++;
    }
  }

  function drawWorld(g: CanvasRenderingContext2D) {
    g.clearRect(0, 0, viewW, viewH);
    g.save();
    g.translate(-Math.round(cam.x), -Math.round(cam.y));
    drawRuins(g, level.w, level.h, level.id * 17);
    for (const s of level.solids) drawBlock(g, s, "#f0b45a");
    for (const o of level.oneways) {
      g.fillStyle = "#5c6e86";
      g.fillRect(o.x, o.y, o.w, o.h);
      g.fillStyle = "#7ad7ff";
      for (let x = o.x + 4; x < o.x + o.w - 4; x += 10) g.fillRect(x, o.y, 5, 2);
    }
    for (const m of movers) {
      drawBlock(g, m, "#7ad7ff");
      g.strokeStyle = "rgba(122,215,255,0.35)";
      g.setLineDash([4, 6]);
      g.beginPath();
      if (m.axis === "x") {
        g.moveTo(m.ox - m.amp, m.oy + m.h / 2);
        g.lineTo(m.ox + m.amp + m.w, m.oy + m.h / 2);
      } else {
        g.moveTo(m.ox + m.w / 2, m.oy - m.amp);
        g.lineTo(m.ox + m.w / 2, m.oy + m.amp + m.h);
      }
      g.stroke();
      g.setLineDash([]);
    }
    for (const h of level.hazards) drawSpikes(g, h);
    for (const c of level.checkpoints) {
      const on =
        checkpointOn &&
        Math.abs(spawn.x + PLAYER_W / 2 - c.x) < 2 &&
        Math.abs(spawn.y + PLAYER_H - c.y) < 2;
      drawCrystal(g, c.x, c.y, on);
    }
    drawPortal(g, level.goal.x, level.goal.y, charge / 0.48);
    g.restore();
  }

  function collectLights(): Light[] {
    const lights: Light[] = [];
    if (mode === "play" || mode === "pause" || mode === "dead" || mode === "win") {
      const move = clamp(Math.abs(player.vx) / SPEED, 0, 1);
      lights.push({
        x: player.x + PLAYER_W / 2,
        y: player.y + PLAYER_H * 0.7,
        r: 108 + move * 96,
        a: 0.78 + move * 0.2,
        tint: "ember",
      });
      if (checkpointOn) {
        lights.push({
          x: spawn.x + PLAYER_W / 2,
          y: spawn.y + PLAYER_H - 18,
          r: 110,
          a: 0.55,
          tint: "gold",
        });
      }
      const pulse = 0.45 + Math.sin(time * 2.2) * 0.15;
      lights.push({
        x: level.goal.x,
        y: level.goal.y,
        r: 78 + pulse * 36,
        a: 0.55 + pulse * 0.25,
        tint: "spark",
      });
      if (Math.sin(time * 1.3) > 0.92) {
        lights.push({
          x: level.goal.x,
          y: level.goal.y,
          r: 240,
          a: 0.35,
          tint: "spark",
        });
      }
      for (const m of movers) {
        const beat = 0.28 + Math.sin(time * 3.1 + m.ox * 0.01) * 0.12;
        lights.push({
          x: m.x + m.w / 2,
          y: m.y + 4,
          r: 62,
          a: beat,
          tint: "spark",
        });
      }
      for (const c of level.checkpoints) {
        const active =
          checkpointOn &&
          Math.abs(spawn.x + PLAYER_W / 2 - c.x) < 2 &&
          Math.abs(spawn.y + PLAYER_H - c.y) < 2;
        if (!active && Math.sin(time * 2.4 + c.x) > 0.2) {
          lights.push({ x: c.x, y: c.y - 18, r: 42, a: 0.22, tint: "gold" });
        }
      }
    }
    for (const b of bursts) {
      const k = Math.max(0, b.life / b.max);
      lights.push({ x: b.x, y: b.y, r: b.r * (0.65 + 0.35 * k), a: b.a * k, tint: b.tint });
    }
    return lights;
  }

  function punchDark(lights: Light[]) {
    dctx.clearRect(0, 0, viewW, viewH);
    dctx.fillStyle = "rgba(5,4,10,0.97)";
    dctx.fillRect(0, 0, viewW, viewH);
    dctx.globalCompositeOperation = "destination-out";
    dctx.save();
    dctx.translate(-Math.round(cam.x), -Math.round(cam.y));
    for (const L of lights) {
      const grd = dctx.createRadialGradient(L.x, L.y, L.r * 0.08, L.x, L.y, L.r);
      grd.addColorStop(0, `rgba(0,0,0,${clamp(L.a, 0, 1)})`);
      grd.addColorStop(0.45, `rgba(0,0,0,${clamp(L.a * 0.55, 0, 1)})`);
      grd.addColorStop(1, "rgba(0,0,0,0)");
      dctx.fillStyle = grd;
      dctx.beginPath();
      dctx.arc(L.x, L.y, L.r, 0, Math.PI * 2);
      dctx.fill();
    }
    dctx.restore();
    dctx.globalCompositeOperation = "source-over";
  }

  function drawColorGlow(lights: Light[]) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.translate(-Math.round(cam.x), -Math.round(cam.y));
    for (const L of lights) {
      const grd = ctx.createRadialGradient(L.x, L.y, 0, L.x, L.y, L.r * 0.85);
      const rgb = TINT[L.tint];
      grd.addColorStop(0, `rgba(${rgb},${0.62 * L.a})`);
      grd.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = grd;
      ctx.beginPath();
      ctx.arc(L.x, L.y, L.r * 0.85, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawParticles() {
    ctx.save();
    ctx.translate(-Math.round(cam.x), -Math.round(cam.y));
    for (const p of particles) {
      const k = Math.max(0, p.life / p.max);
      ctx.globalAlpha = k;
      ctx.fillStyle = `rgb(${TINT[p.tint]})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * k, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawPlayer() {
    if (player.invuln > 0 && Math.sin(time * 42) > 0.2 && mode === "play") return;
    ctx.save();
    ctx.translate(-Math.round(cam.x), -Math.round(cam.y));
    drawHero(ctx, player.x, player.y, player.facing, poseOf());
    ctx.restore();
  }

  function vignette() {
    const grd = ctx.createRadialGradient(
      viewW * 0.5,
      viewH * 0.45,
      viewW * 0.2,
      viewW * 0.5,
      viewH * 0.5,
      viewW * 0.72,
    );
    grd.addColorStop(0, "rgba(0,0,0,0)");
    grd.addColorStop(1, "rgba(0,0,0,0.55)");
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, viewW, viewH);
  }

  function renderAttract() {
    menuT += STEP;
    const wide = viewW > 800;
    const cx = wide ? viewW * 0.78 : viewW * 0.55;
    const floor = wide ? viewH * 0.64 : viewH * 0.3;
    wctx.clearRect(0, 0, viewW, viewH);
    wctx.fillStyle = "#2a243c";
    wctx.fillRect(cx - 180, floor, 360, 28);
    wctx.fillStyle = "#f0b45a";
    wctx.fillRect(cx - 180, floor, 360, 3);
    const cycle = menuT % 4.8;
    const jumping = cycle > 1.3 && cycle < 2.15;
    const py = jumping ? floor - 78 - Math.sin(((cycle - 1.3) / 0.85) * Math.PI) * 46 : floor - 4;
    if (cycle > 1.28 && cycle < 1.36) {
      burst(cx - 20, floor, 160, 0.7, "ember");
      spark(cx - 20, floor, "ember", 6, 90);
    }
    drawPortal(wctx, cx + 120, floor - 48, 0.2 + (cycle > 3 ? 0.6 : 0));
    ctx.fillStyle = "#07060c";
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.drawImage(world, 0, 0);
    const lights: Light[] = [
      { x: cx - 20, y: py - 20, r: jumping ? 150 : 54, a: jumping ? 0.9 : 0.4, tint: "ember" },
      { x: cx + 120, y: floor - 48, r: 90, a: 0.55, tint: "spark" },
    ];
    for (const b of bursts) {
      const k = Math.max(0, b.life / b.max);
      lights.push({ x: b.x, y: b.y, r: b.r * k, a: k, tint: b.tint });
    }
    dctx.clearRect(0, 0, viewW, viewH);
    dctx.fillStyle = "rgba(5,4,10,0.96)";
    dctx.fillRect(0, 0, viewW, viewH);
    dctx.globalCompositeOperation = "destination-out";
    for (const L of lights) {
      const grd = dctx.createRadialGradient(L.x, L.y, 4, L.x, L.y, L.r);
      grd.addColorStop(0, `rgba(0,0,0,${L.a})`);
      grd.addColorStop(1, "rgba(0,0,0,0)");
      dctx.fillStyle = grd;
      dctx.beginPath();
      dctx.arc(L.x, L.y, L.r, 0, Math.PI * 2);
      dctx.fill();
    }
    dctx.globalCompositeOperation = "source-over";
    ctx.drawImage(dark, 0, 0);
    drawHero(ctx, cx - 20 - PLAYER_W / 2, py - PLAYER_H, 1, jumping ? "jump" : "idle");
    drawParticles();
    vignette();
  }

  function render() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const sh = save.shake && !prefersReducedMotion() ? trauma * trauma : 0;
    const ox = Math.sin(time * 53) * 8 * sh;
    const oy = Math.cos(time * 41) * 6 * sh;

    if (mode === "menu" || mode === "levels") {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderAttract();
      return;
    }

    updateCamera(STEP);
    drawWorld(wctx);
    const lights = collectLights();
    punchDark(lights);

    ctx.fillStyle = "#07060c";
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.save();
    ctx.translate(ox, oy);
    ctx.drawImage(world, 0, 0);
    ctx.drawImage(dark, 0, 0);
    drawColorGlow(lights);
    drawParticles();
    if (mode !== "dead") drawPlayer();
    vignette();
    if (charge > 0 && mode === "play") {
      ctx.save();
      ctx.translate(level.goal.x - cam.x, level.goal.y - cam.y);
      ctx.strokeStyle = "rgba(122,215,255,0.8)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 26, -Math.PI / 2, -Math.PI / 2 + (charge / 0.48) * Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  function frame(now: number) {
    if (destroyed) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (mode !== "play") {
      handleMenus();
      time += dt;
    }
    acc += dt;
    let steps = 0;
    while (acc >= STEP && steps < 5) {
      if (mode === "play") simulate(STEP);
      else decayFx(STEP);
      acc -= STEP;
      steps++;
    }
    trauma = Math.max(0, trauma - dt * 1.5);
    render();
    raf = requestAnimationFrame(frame);
  }

  function onKeyDown(e: KeyboardEvent) {
    const watch = new Set([
      "ArrowLeft",
      "ArrowRight",
      "ArrowUp",
      "ArrowDown",
      "Space",
      "KeyW",
      "KeyA",
      "KeyS",
      "KeyD",
      "KeyR",
      "KeyP",
      "Escape",
    ]);
    if (watch.has(e.code)) e.preventDefault();
    keys.add(e.code);
    audio.unlock();
  }
  function onKeyUp(e: KeyboardEvent) {
    keys.delete(e.code);
  }
  function onBlur() {
    keys.clear();
  }
  function onVis() {
    if (document.visibilityState === "visible") audio.resume();
    else keys.clear();
  }

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onBlur);
  document.addEventListener("visibilitychange", onVis);
  const ro = new ResizeObserver(() => resize());
  ro.observe(canvas);
  resize();
  audio.setMuted(save.mute);
  emit();

  window.__controlsTest = {
    getX: () => player.x,
    getY: () => player.y,
    getSpeed: () => player.vx,
    getYaw: () => player.facing,
    setKeys: (codes: string[]) => {
      qa = new Set(codes);
    },
  };

  raf = requestAnimationFrame(frame);

  return {
    startLevel(index: number) {
      audio.unlock();
      bootLevel(index);
    },
    respawn() {
      audio.unlock();
      respawn();
    },
    restart() {
      audio.unlock();
      bootLevel(levelIndex);
    },
    pause() {
      if (mode === "play") {
        mode = "pause";
        emit();
      }
    },
    resume() {
      if (mode === "pause") {
        mode = "play";
        emit();
      }
    },
    menu() {
      mode = "menu";
      emit();
    },
    showLevels() {
      mode = "levels";
      emit();
    },
    next() {
      audio.unlock();
      next();
    },
    hold(code: string, down: boolean) {
      if (down) touch.add(code);
      else touch.delete(code);
      if (down) audio.unlock();
    },
    toggleMute() {
      save.mute = !save.mute;
      audio.setMuted(save.mute);
      persist();
      emit();
    },
    toggleShake() {
      save.shake = !save.shake;
      persist();
      emit();
    },
    destroy() {
      destroyed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("visibilitychange", onVis);
      if (window.__controlsTest) delete window.__controlsTest;
    },
  };
}

