import { createAudio } from "@/game/audio";
import { drawTextCentered, textWidth, drawText } from "@/game/font";
import { createFx } from "@/game/fx";
import { createInput } from "@/game/input";
import { drawCrumbles, drawCurtains, drawOrbs, drawSprings, drawWind, gadgetLights } from "@/game/gadgetsDraw";
import { resetGadgets, stepGadgets, windFor } from "@/game/gadgets";
import { gadgetFeedback } from "@/game/gadgetsPlay";
import { actionFlash } from "@/game/actionLight";
import { touchesHazard } from "@/game/hazards";
import { strongLightOf } from "@/game/strongLight";
import { canInstall, installApp } from "@/pwa";
import { CHAPTERS, DASH_LEVEL, LEVELS, TILE } from "@/game/levels";
import { createLighting, type Light } from "@/game/lighting";
import { PAL } from "@/game/palette";
import { HERO_H, HERO_SPEED, HERO_W, createPlayer, stepPlayer, type PhysEvent, type Player } from "@/game/player";
import * as draw from "@/game/render";
import { countBits, loadSave, storeSave } from "@/game/save";
import { buildSprites } from "@/game/sprites";
import { drawLife, lifeLights, updateLife } from "@/game/life";
import { GOAL_TIME, createStage, solidPlatforms, updateCrystals, updateFireflies, updateMovers, type Stage } from "@/game/stage";
import { drawEnding, drawIntro } from "@/game/story";
import { drawHint, drawHud, drawMenu, drawPanel, drawTitle, drawTouch, formatTime, inRect, touchLayout, type Hit, type MenuItem, type Rect } from "@/game/ui";

type Mode = "title" | "levels" | "options" | "play" | "pause" | "win" | "story" | "ending";

const STEP = 1 / 60;
const BRASA_DRAIN = 1 / 3;
const BRASA_GRACE = 0.35;
/** Antes de recordar el estallido, el botón de luz solo late: alumbra y vuelve en este tiempo. */
const PULSE_COOL = 0.9;
const HINT_TIME = 5;
/** Hasta qué profundidad, en píxeles, se filtra el amanecer del último nivel. */
const DAWN_REACH = 54 * TILE;
/** En vertical entra menos mundo a los costados: la cámara mira más adelante. */
const NARROW_VIEW = 300;
/** Cada cuántas caídas seguidas en el mismo tramo se vuelve a mostrar la ayuda. */
const HINT_EVERY = 3;

export function startGame(screen: HTMLCanvasElement) {
  const sctx = screen.getContext("2d")!;
  const scene = document.createElement("canvas");
  const g = scene.getContext("2d")!;
  const worldC = document.createElement("canvas");
  const wg = worldC.getContext("2d")!;
  const sprites = buildSprites();
  const lighting = createLighting();
  const fx = createFx();
  const audio = createAudio();
  const save = loadSave(LEVELS.length);
  fx.settings.shake = save.shake;
  fx.settings.haptics = save.haptics;
  audio.setMuted(save.mute);
  audio.setMusic(save.music);
  audio.setSfx(save.sfx);
  let windNow = 0;

  let W = 320;
  let H = 180;
  /** Alto de la vista del mundo y su posición: en vertical el mundo va arriba y los controles abajo. */
  let VH = 180;
  let VY = 0;
  let scale = 1;
  let offX = 0;
  let offY = 0;
  let dpr = 1;

  const input = createInput(screen, (cx, cy) => ({ x: (cx * dpr - offX) / scale, y: (cy * dpr - offY) / scale }));
  input.onFirstGesture(() => audio.unlock());

  let mode: Mode = "title";
  let optionsBack: Mode = "title";
  let sel = 0;
  let levelsChapter = -1;
  let chapterCard = false;
  let hits: Hit[] = [];
  let pauseRect: Rect | null = null;
  let t = 0;

  let stage: Stage = createStage(0, save.levels[0].sparks);
  let player: Player = createPlayer(0, 0);
  let brasa = 1;
  let stillT = 0;
  let armed = false;
  let lowT = 0;
  let attempts = 1;
  let levelTime = 0;
  let hintT = 0;
  let hintText = "";
  let falls = 0;
  let pulseT = 0;
  let deathT = 0;
  let deathMsg = "";
  let lifeFound = 0;
  let storyT = 0;
  let iris = 1;
  let introT = 0;
  let winT = 0;
  let spawn = { x: 0, y: 0 };
  let ghostT = 0;
  let trailT = 0;
  let blinkT = 2;
  const ghosts: draw.Ghost[] = [];
  const look: draw.HeroLook = { sx: 1, sy: 1, blink: false, dashing: false, flicker: false };
  const cam = { x: 0, y: 0 };
  let titleCamT = 0;
  const forceTouch = new URLSearchParams(location.search).has("tactil");
  const coarse = window.matchMedia?.("(pointer: coarse)").matches ?? false;
  const isTouch = () => forceTouch || coarse || input.touchUsed();

  function persist() {
    save.shake = fx.settings.shake;
    save.haptics = fx.settings.haptics;
    storeSave(save);
  }

  // ---------- Pantalla ----------

  function resize() {
    dpr = Math.min(3, window.devicePixelRatio || 1);
    const cw = Math.floor(window.innerWidth * dpr);
    const ch = Math.floor(window.innerHeight * dpr);
    screen.width = cw;
    screen.height = ch;
    const portrait = ch > cw;
    scale = Math.max(1, Math.floor(Math.min(cw / (portrait ? 260 : 300), ch / 170)));
    W = Math.min(480, Math.floor(cw / scale));
    H = Math.min(640, Math.floor(ch / scale));
    offX = Math.floor((cw - W * scale) / 2);
    offY = Math.floor((ch - H * scale) / 2);
    scene.width = W;
    scene.height = H;
    VH = portrait ? Math.min(H, Math.round(W * 1.05)) : H;
    VY = portrait ? Math.max(0, Math.floor((H - VH) * 0.3)) : 0;
    worldC.width = W;
    worldC.height = VH;
    lighting.resize(W, VH);
    sctx.imageSmoothingEnabled = false;
  }

  // ---------- Niveles ----------

  function loadLevel(index: number) {
    stage = createStage(index, save.levels[index].sparks);
    spawn = { x: stage.def.spawn.x * TILE + TILE / 2, y: stage.def.spawn.y * TILE };
    attempts = 1;
    lifeFound = 0;
    levelTime = 0;
    say(stage.def.hint);
    falls = 0;
    pulseT = 0;
    chapterCard = index === 0 || LEVELS[index - 1].chapter !== stage.def.chapter;
    introT = chapterCard ? 2.6 : 1.6;
    if (chapterCard) audio.chapter();
    fx.clear();
    ghosts.length = 0;
    placeHero();
    snapCamera();
    mode = "play";
  }

  /** Muestra un consejo con los nombres de los controles que se están usando. */
  function say(text: string) {
    const touch = isTouch();
    hintText = text
      .replace("{luz}", touch ? "LUZ" : "X")
      .replace("{salto}", touch ? "SALTO" : "Z")
      .replace("{abajo}", "abajo")
      .replace("{arriba}", "arriba");
    hintT = HINT_TIME;
  }

  /** El robot recuerda el estallido en el Subte. Después lo tiene también al volver a niveles anteriores. */
  function canDash() {
    return stage.index >= DASH_LEVEL || save.unlocked > DASH_LEVEL;
  }

  function lightReady() {
    return canDash() ? player.dashReady || player.grounded : pulseT <= 0;
  }

  function pulse() {
    pulseT = PULSE_COOL;
    const x = player.x + HERO_W / 2;
    const y = player.y + HERO_H / 2;
    fx.flash(x, y, 84, 0.8, "ember", 0.95);
    fx.burst(x, y, PAL.emberLight, 8, 50, 10);
    audio.pulse();
    fx.haptic(10);
  }

  function placeHero() {
    player = createPlayer(spawn.x, spawn.y);
    brasa = 1;
    stillT = 0;
    armed = false;
    iris = 0;
    resetGadgets(stage.gadgets, stage.grid);
    fx.flash(spawn.x, spawn.y - 8, 70, 0.9, "gold");
    fx.burst(spawn.x, spawn.y - 6, PAL.gold, 10, 50, 40);
  }

  function snapCamera() {
    const tgt = cameraTarget();
    cam.x = tgt.x;
    cam.y = tgt.y;
  }

  function cameraTarget() {
    const lookX = player.facing * (W < NARROW_VIEW ? 42 : 26) + player.vx * 0.12;
    const lookY = player.vy > 120 ? 30 : 0;
    let x = player.x + HERO_W / 2 + lookX - W / 2;
    let y = player.y + HERO_H / 2 + lookY - VH * 0.55;
    x = stage.pxW <= W ? (stage.pxW - W) / 2 : Math.max(0, Math.min(stage.pxW - W, x));
    y = stage.pxH <= VH ? (stage.pxH - VH) / 2 : Math.max(0, Math.min(stage.pxH - VH, y));
    return { x, y };
  }

  // ---------- Juego ----------

  function heroLight(): Light {
    const motion = Math.min(1, Math.abs(player.vx) / HERO_SPEED);
    const flick = Math.sin(t * 23) * 1.2 + Math.sin(t * 7.3) * 1.5;
    return {
      x: player.x + HERO_W / 2,
      y: player.y + HERO_H * 0.55,
      r: 28 + brasa * 40 + motion * 8 + flick + followers() * 5,
      a: 0.5 + brasa * 0.5,
      tint: brasa < 0.3 ? "rose" : "ember",
    };
  }

  function followers() {
    return stage.sparks.filter((s) => s.taken).length;
  }

  /** Luz viva: la que enciende cristales (destellos de acciones y luciérnagas que te siguen). */
  function liveLights(): Light[] {
    const live = fx.lights();
    for (const s of stage.sparks) if (s.taken) live.push({ x: s.x, y: s.y, r: 20, a: 0.7, tint: "life" });
    return live;
  }

  function dawnAmbient(camY: number) {
    if (!stage.def.dawn) return 0;
    const k = 1 - (camY + VH / 2) / DAWN_REACH;
    return Math.max(0, Math.min(0.75, k * 0.85));
  }

  function worldLights(): Light[] {
    const lights: Light[] = [];
    if (stage.def.dawn) {
      for (let i = 0; i < 3; i++) lights.push({ x: stage.pxW / 2 + Math.sin(t * 0.4 + i) * 6, y: 12 + i * 26, r: 70 - i * 10, a: 0.9, tint: "gold" });
    }
    if (mode !== "title" && deathT <= 0) lights.push(heroLight());
    for (const c of stage.checkpoints) {
      if (c.on) lights.push({ x: c.x, y: c.y - 8, r: 40 + Math.sin(t * 3) * 2, a: 0.75, tint: "gold" });
      else if (Math.sin(t * 2 + c.x) > 0) lights.push({ x: c.x, y: c.y - 8, r: 16, a: 0.4, tint: "gold" });
    }
    const pulse = Math.sin(t * 2.2) * 0.5 + 0.5;
    lights.push({ x: stage.goal.x, y: stage.goal.y, r: 30 + pulse * 10 + (stage.charge / GOAL_TIME) * 30, a: 0.8, tint: "spark" });
    for (const m of stage.movers) lights.push({ x: m.x + m.w / 2, y: m.y + 3, r: 22, a: 0.45, tint: "spark" });
    for (const s of stage.sparks) lights.push({ x: s.x, y: s.y, r: s.taken ? 20 : 14 + Math.sin(t * 5 + s.bob) * 3, a: s.taken ? 0.7 : 0.6, tint: "life" });
    for (const b of stage.beacons) lights.push({ x: b.x + 1, y: b.y - 1, r: 15 + Math.sin(t * 1.8 + b.x) * 1.5, a: 0.55, tint: "gold" });
    lights.push(...lifeLights(stage.life, t));
    lights.push(...gadgetLights(stage.gadgets, t));
    lights.push(...draw.cableLights(stage, t, cam.x, cam.y, W, VH));
    for (const c of stage.crystals) if (c.energy > 0) lights.push({ x: c.x + c.w / 2, y: c.y + 2, r: 24, a: Math.min(1, c.energy * 2) * 0.6, tint: "spark" });
    return lights.concat(fx.lights());
  }

  function feet() {
    return { x: player.x + HERO_W / 2, y: player.y + HERO_H };
  }

  function onEvent(e: PhysEvent) {
    const f = feet();
    const cy = player.y + HERO_H / 2;
    const light = actionFlash(e, player);
    if (light) fx.flash(light.x, light.y, light.r, light.life, light.tint, light.a);
    switch (e.type) {
      case "jump":
        fx.puff(f.x, f.y, PAL.ash, 5, 40);
        audio.jump(false);
        fx.haptic(8);
        look.sx = 0.72;
        look.sy = 1.3;
        brasa = Math.min(1, brasa + 0.06);
        break;
      case "djump":
        fx.burst(f.x, f.y, PAL.sparkLight, 10, 60, 60);
        audio.jump(true);
        fx.haptic(12);
        look.sx = 0.7;
        look.sy = 1.35;
        brasa = Math.min(1, brasa + 0.08);
        break;
      case "walljump": {
        const wx = player.facing === 1 ? player.x : player.x + HERO_W;
        fx.puff(wx, cy, PAL.gold, 5, 30, 20);
        audio.walljump();
        fx.haptic(10);
        look.sx = 0.75;
        look.sy = 1.25;
        break;
      }
      case "land": {
        const hard = e.impact > 230;
        fx.puff(f.x, f.y, PAL.ash, hard ? 8 : 4, hard ? 70 : 40, 8);
        audio.land(hard);
        if (hard) {
          fx.shake(0.18);
          fx.haptic(14);
        }
        look.sx = hard ? 1.4 : 1.2;
        look.sy = hard ? 0.65 : 0.82;
        break;
      }
      case "step":
        fx.puff(f.x - player.facing * 3, f.y, PAL.ashDark, 1, 12, 6);
        audio.step();
        break;
      case "slide": {
        const wx = player.wallL ? player.x : player.x + HERO_W;
        fx.puff(wx, cy + 3, PAL.gold, 1, 10, 4);
        audio.slide();
        break;
      }
      case "dash":
        fx.burst(player.x + HERO_W / 2, cy, PAL.sparkLight, 18, 110, 20);
        audio.dash();
        fx.shake(0.22);
        fx.hitstop(0.035);
        fx.haptic(22);
        brasa = Math.min(1, brasa + 0.15);
        look.sx = e.dx !== 0 ? 1.35 : 0.75;
        look.sy = e.dx !== 0 ? 0.75 : 1.35;
        break;
      case "drop":
        fx.puff(f.x, f.y, PAL.ashDark, 3, 20, 4);
        break;
    }
  }

  function die(msg: string) {
    if (deathT > 0) return;
    deathT = 0.75;
    deathMsg = msg;
    const cx = player.x + HERO_W / 2;
    const cy = player.y + HERO_H / 2;
    fx.flash(cx, cy, 50, 0.6, msg === "Cortocircuito" ? "spark" : "ember", 0.9);
    fx.burst(cx, cy, msg === "Cortocircuito" ? PAL.sparkLight : PAL.emberLight, 12, 70, 120);
    fx.shake(0.25);
    fx.hitstop(0.06);
    fx.haptic([30, 30, 40]);
    audio.die();
  }

  function stepPlay(dt: number) {
    if (fx.frozen()) {
      fx.update(dt);
      return;
    }
    t += dt;
    updateMovers(stage, dt);
    fx.update(dt);
    if (introT > 0) introT -= dt;
    if (hintT > 0) hintT -= dt;
    if (iris < 1) iris = Math.min(1, iris + dt * 2.6);
    for (let i = ghosts.length - 1; i >= 0; i--) {
      ghosts[i].life -= dt;
      if (ghosts[i].life <= 0) ghosts.splice(i, 1);
    }

    if (input.pressed("pause")) {
      openPause();
      return;
    }
    if (input.pressed("restart")) {
      loadLevel(stage.index);
      return;
    }
    if (pauseRect && input.taps.some((p) => inRect(p, pauseRect!))) {
      openPause();
      return;
    }

    if (deathT > 0) {
      deathT -= dt;
      updateCrystals(stage, liveLights(), dt);
      if (deathT <= 0) {
        attempts += 1;
        falls += 1;
        if (falls % HINT_EVERY === 0) say(hintText);
        placeHero();
        audio.respawn();
      }
      return;
    }
    levelTime += dt;

    if (pulseT > 0) pulseT -= dt;
    const light = input.pressed("dash");
    if (light && !canDash() && pulseT <= 0) pulse();

    const wind = windFor(stage.gadgets, stage.grid, player);
    windNow = wind.windUp || wind.windX ? 1 : 0;
    const events = stepPlayer(
      player,
      {
        ...wind,
        moveX: input.moveX(),
        up: input.held("up"),
        down: input.held("down"),
        jump: input.held("jump"),
        jumpPressed: input.pressed("jump"),
        dashPressed: light && canDash(),
      },
      stage.grid,
      solidPlatforms(stage),
      dt,
    );
    events.forEach(onEvent);
    const heard = new Set<string>();
    for (const e of stepGadgets(stage.gadgets, stage.grid, player, dt, strongLightOf(fx.flashes), true)) {
      if (heard.has(e.type) && e.type !== "spring" && e.type !== "orb") continue;
      heard.add(e.type);
      gadgetFeedback(e, fx, audio);
      if (e.type === "spring" || e.type === "orb") {
        brasa = Math.min(1, brasa + 0.12);
        look.sx = 0.7;
        look.sy = 1.35;
      }
    }
    if (wind.windUp && Math.random() < 0.3) fx.puff(player.x + HERO_W / 2, player.y + HERO_H, PAL.ash, 1, 20, 40);
    look.dashing = player.dashT > 0;
    look.sx += (1 - look.sx) * Math.min(1, dt * 12);
    look.sy += (1 - look.sy) * Math.min(1, dt * 12);
    blinkT -= dt;
    look.blink = blinkT < 0.12;
    if (blinkT < 0) blinkT = 2 + Math.random() * 3;

    if (player.dashT > 0) {
      ghostT -= dt;
      if (ghostT <= 0) {
        ghostT = 0.025;
        ghosts.push({ x: player.x, y: player.y, life: 0.22, facing: player.facing });
      }
    }
    trailT -= dt;
    if (trailT <= 0) {
      trailT = 0.06;
      if (Math.abs(player.vx) > 30 || !player.grounded) {
        fx.particles.push({
          x: player.x + HERO_W / 2 - player.facing * 3,
          y: player.y + 7,
          vx: -player.facing * 10,
          vy: -12,
          life: 0.35,
          max: 0.4,
          color: brasa < 0.3 ? PAL.rose : Math.random() < 0.5 ? PAL.emberLight : PAL.ember,
          grav: -10,
          size: 1,
        });
      }
    }

    // Brasa: se carga moviéndote, se apaga si te quedás quieto.
    const moving = Math.abs(player.vx) > 20 || !player.grounded || player.sliding;
    if (moving) armed = true;
    if (!armed) {
      brasa = 1;
    } else if (moving) {
      stillT = 0;
      brasa = Math.min(1, brasa + dt * 0.6);
    } else {
      stillT += dt;
      if (stillT > BRASA_GRACE) brasa -= dt * BRASA_DRAIN * Math.max(0.4, 1 - followers() * 0.2);
    }
    if (armed && brasa < 0.3 && !moving) {
      lowT -= dt;
      if (lowT <= 0) {
        lowT = 0.45;
        audio.low();
        fx.haptic(6);
      }
    }
    if (brasa <= 0) {
      brasa = 0;
      die("Tu luz se apagó");
      return;
    }

    for (const id of updateCrystals(stage, liveLights(), dt)) {
      const c = stage.crystals.find((item) => item.id === id);
      if (c) fx.burst(c.x + c.w / 2, c.y + 2, PAL.sparkLight, 4, 30, 30);
      audio.crystal();
    }

    if (touchesHazard(stage.grid, player)) {
      die("Cortocircuito");
      return;
    }
    if (player.y > stage.pxH + 16) {
      die("Caíste a la oscuridad");
      return;
    }

    const f = feet();
    stage.checkpoints.forEach((c, i) => {
      if (Math.abs(f.x - c.x) < 9 && Math.abs(f.y - c.y) < 12 && !c.on) {
        stage.checkpoints.forEach((o) => (o.on = false));
        c.on = true;
        spawn = { x: c.x, y: c.y };
        brasa = 1;
        fx.flash(c.x, c.y - 8, 90, 1.1, "gold");
        fx.burst(c.x, c.y - 10, PAL.gold, 14, 70, 30);
        audio.check();
        fx.haptic(16);
        falls = 0;
        const words = stage.def.lamps?.[i];
        if (words) say(words);
      }
    });
    stage.sparks.forEach((s) => {
      if (s.taken) return;
      if (Math.abs(f.x - s.x) < 8 && Math.abs(player.y + HERO_H / 2 - s.y) < 10) {
        s.taken = true;
        brasa = Math.min(1, brasa + 0.4);
        const got = stage.sparks.filter((x) => x.taken).length;
        fx.flash(s.x, s.y, 70, 0.9, "life");
        fx.burst(s.x, s.y, PAL.firefly, 12, 60, 10);
        audio.collect(got - 1);
        fx.haptic(12);
      }
    });

    updateFireflies(stage, player.x + HERO_W / 2, player.y + HERO_H / 2, dt);
    for (const l of updateLife(stage.life, worldLights(), dt, t, { x: player.x + HERO_W / 2, y: player.y + HERO_H })) {
      lifeFound++;
      fx.burst(l.x + 2, l.y - 3, l.kind === "mushroom" ? PAL.sparkLight : PAL.firefly, 4, 24, -10);
      audio.bloom();
      if (l.kind === "mouse" || l.kind === "snail" || l.kind === "moth") fx.haptic(5);
    }

    const gx = player.x + HERO_W / 2 - stage.goal.x;
    const gy = player.y + HERO_H / 2 - stage.goal.y;
    if (gx * gx + gy * gy < 12 * 12) {
      stage.charge += dt;
      if (Math.random() < 0.4) audio.portal();
      if (stage.charge >= GOAL_TIME) win();
    } else stage.charge = Math.max(0, stage.charge - dt * 1.5);
  }

  function win() {
    const rec = save.levels[stage.index];
    if (rec.bestAttempts === null || attempts < rec.bestAttempts) rec.bestAttempts = attempts;
    if (rec.bestTime === null || levelTime < rec.bestTime) rec.bestTime = levelTime;
    stage.sparks.forEach((s, i) => {
      if (s.taken) rec.sparks |= 1 << i;
    });
    rec.life = Math.max(rec.life, lifeFound);
    save.unlocked = Math.max(save.unlocked, Math.min(LEVELS.length, stage.index + 2));
    persist();
    fx.flash(stage.goal.x, stage.goal.y, 200, 1.6, "spark");
    fx.burst(stage.goal.x, stage.goal.y, PAL.gold, 30, 140, 40);
    fx.shake(0.3);
    fx.haptic([20, 40, 20, 40, 60]);
    audio.win();
    sel = 0;
    winT = 0;
    if (stage.index === LEVELS.length - 1) {
      storyT = 0;
      mode = "ending";
      return;
    }
    mode = "win";
  }

  // ---------- Menús ----------

  function openPause() {
    mode = "pause";
    sel = 0;
    audio.ui();
  }

  function onOff(v: boolean) {
    return v ? "SÍ" : "NO";
  }

  function menuItems(): MenuItem[] {
    switch (mode) {
      case "title": {
        const next = save.levels.findIndex((l) => l.bestAttempts === null);
        return [
          { label: next > 0 ? "Seguir" : "Jugar", run: () => (next === 0 ? startStory() : loadLevel(next < 0 ? 0 : next)) },
          { label: "Niveles", run: () => go("levels") },
          { label: "Opciones", run: () => openOptions("title") },
          ...(canInstall() ? [{ label: "Instalar app", run: () => void installApp() }] : []),
        ];
      }
      case "levels": {
        if (levelsChapter < 0) {
          return [
            ...CHAPTERS.map((name, c) => {
              const ids = LEVELS.map((l, i) => (l.chapter === c + 1 ? i : -1)).filter((i) => i >= 0);
              const done = ids.filter((i) => save.levels[i].bestAttempts !== null).length;
              return { label: `${c + 1} ${name}`, value: `${done}/${ids.length}`, run: () => { levelsChapter = c; sel = 0; } };
            }),
            { label: "Volver", run: () => go("title") },
          ];
        }
        const list = LEVELS.map((l, i) => ({ l, i })).filter(({ l }) => l.chapter === levelsChapter + 1);
        return [
          ...list.map(({ l, i }) => {
            const rec = save.levels[i];
            const best = rec.bestAttempts === null ? "nuevo" : `vida ${rec.life}  ${countBits(rec.sparks)}/3`;
            return { label: `${i + 1} ${l.name}`, value: best, run: () => loadLevel(i) };
          }),
          { label: "Volver", run: () => { levelsChapter = -1; sel = 0; } },
        ];
      }
      case "options":
        return [
          { label: "Música", value: onOff(save.music), run: () => { save.music = !save.music; audio.setMusic(save.music); persist(); } },
          { label: "Sonidos", value: onOff(save.sfx), run: () => { save.sfx = !save.sfx; audio.setSfx(save.sfx); persist(); } },
          { label: "Vibración", value: onOff(fx.settings.haptics), run: () => { fx.settings.haptics = !fx.settings.haptics; persist(); fx.haptic(20); } },
          { label: "Temblor", value: onOff(fx.settings.shake), run: () => { fx.settings.shake = !fx.settings.shake; persist(); fx.shake(0.3); } },
          { label: "Volver", run: () => go(optionsBack) },
        ];
      case "pause":
        return [
          { label: "Continuar", run: () => (mode = "play") },
          { label: "Reiniciar nivel", run: () => loadLevel(stage.index) },
          { label: "Opciones", run: () => openOptions("pause") },
          { label: "Salir al inicio", run: () => go("title") },
        ];
      case "win": {
        const last = stage.index === LEVELS.length - 1;
        return [
          last ? { label: "Volver al inicio", run: () => go("title") } : { label: "Siguiente", run: () => loadLevel(stage.index + 1) },
          { label: "Repetir", run: () => loadLevel(stage.index) },
          { label: "Niveles", run: () => go("levels") },
        ];
      }
      default:
        return [];
    }
  }

  function openOptions(from: Mode) {
    optionsBack = from;
    go("options");
  }

  function go(next: Mode) {
    if (next === "title") stage = createStage(0, save.levels[0].sparks);
    if (next === "levels") levelsChapter = mode !== "title" && stage.def.chapter ? stage.def.chapter - 1 : -1;
    mode = next;
    sel = 0;
    audio.ui();
  }

  function startStory() {
    storyT = 0;
    mode = "story";
    audio.ui();
  }

  /** Intro y final: avanzan solos y se saltean con salto, confirmar o un toque. */
  function stepStory(dt: number) {
    t += dt;
    storyT += dt;
    const skip = input.pressed("confirm") || input.pressed("jump") || input.taps.length > 0;
    if (!skip || storyT < 0.5) return;
    if (mode === "story") {
      if (storyT < 5.5) storyT = 5.5;
      else loadLevel(0);
    } else if (storyT > 6) go("title");
    else storyT = Math.max(storyT, 6);
  }

  function stepMenu(dt: number) {
    t += dt;
    fx.update(dt);
    if (mode === "win") winT += dt;
    if (mode === "title" || mode === "levels" || mode === "options") {
      titleCamT += dt;
      updateMovers(stage, dt);
    }
    const items = menuItems();
    if (input.pressed("up")) {
      sel = (sel + items.length - 1) % items.length;
      audio.ui();
      fx.haptic(4);
    }
    if (input.pressed("down")) {
      sel = (sel + 1) % items.length;
      audio.ui();
      fx.haptic(4);
    }
    if (input.pressed("back")) {
      if (mode === "pause") mode = "play";
      else if (mode === "options") go(optionsBack);
      else if (mode === "levels" && levelsChapter >= 0) {
        levelsChapter = -1;
        sel = 0;
      } else if (mode === "levels") go("title");
      return;
    }
    if (mode === "win" && winT < 0.4) return;
    for (const tap of input.taps) {
      const hit = hits.find((h) => inRect(tap, h));
      if (hit) {
        sel = hit.index;
        fx.haptic(8);
        items[hit.index].run();
        return;
      }
    }
    if (input.pressed("confirm")) {
      fx.haptic(8);
      items[sel]?.run();
    }
  }

  // ---------- Dibujo ----------

  function renderWorld(withHero: boolean) {
    const sh = fx.offset();
    const view: draw.View = { g: wg, w: W, h: VH, camX: Math.round(cam.x) + sh.x, camY: Math.round(cam.y) + sh.y, t, sprites };
    draw.drawBackground(view, stage);
    draw.drawTerrain(view, stage);
    draw.drawMovers(view, stage);
    draw.drawCrystals(view, stage);
    drawCrumbles(wg, stage.gadgets, view.camX, view.camY, W, VH, t);
    drawSprings(wg, stage.gadgets, view.camX, view.camY, W, VH);
    drawOrbs(wg, stage.gadgets, view.camX, view.camY, W, VH, t);
    draw.drawBeacons(view, stage);
    draw.drawCheckpoints(view, stage);
    draw.drawPortal(view, stage);
    drawLife(wg, stage.life, sprites, view.camX, view.camY, t, W, VH);
    draw.drawFireflies(view, stage);
    if (withHero) {
      draw.drawGhosts(view, ghosts);
      if (deathT <= 0) draw.drawHero(view, player, look);
    }
    draw.drawParticles(view, fx);
    let lights = worldLights();
    if (mode === "title" || mode === "levels" || mode === "options") lights = lights.concat(titleLights(view));
    wg.drawImage(lighting.render(lights, view.camX, view.camY, dawnAmbient(view.camY)), 0, 0);
    drawCurtains(wg, stage.gadgets, view.camX, view.camY, W, VH, t);
    drawWind(wg, stage.gadgets, view.camX, view.camY, W, VH, t);
    draw.drawCrystalGhosts(view, stage);
    draw.drawCableSparks(view, stage);
    draw.drawMotes(view, stage.index);
  }

  function titleLights(view: draw.View): Light[] {
    const x = view.camX + W / 2 + Math.sin(titleCamT * 0.7) * W * 0.35;
    const y = view.camY + VH * 0.62 + Math.sin(titleCamT * 1.9) * 14;
    if (Math.random() < 0.08) fx.puff(x, y, PAL.emberLight, 1, 8, 10);
    return [
      { x, y, r: 60, a: 0.95, tint: "ember" },
      { x: view.camX + W / 2, y: view.camY + 34, r: 90, a: 0.55, tint: "ember" },
    ];
  }

  function drawIris() {
    if (iris >= 1) return;
    const cx = Math.round(player.x + HERO_W / 2 - cam.x);
    const cy = Math.round(player.y + HERO_H / 2 - cam.y);
    const r = Math.max(0, Math.floor((iris * Math.max(W, VH) * 1.2) / 4) * 4);
    wg.fillStyle = PAL.void;
    for (let y = 0; y < VH; y += 2) {
      const dy = y - cy;
      if (Math.abs(dy) >= r) {
        wg.fillRect(0, y, W, 2);
        continue;
      }
      const half = Math.floor(Math.sqrt(r * r - dy * dy) / 2) * 2;
      wg.fillRect(0, y, Math.max(0, cx - half), 2);
      wg.fillRect(cx + half, y, W, 2);
    }
  }

  function render() {
    g.imageSmoothingEnabled = false;
    wg.imageSmoothingEnabled = false;
    pauseRect = null;
    hits = [];
    g.fillStyle = PAL.void;
    g.fillRect(0, 0, W, H);
    const playing = mode === "play" || mode === "pause" || mode === "win";
    if (mode === "story" || mode === "ending") {
      input.setZones([], null);
      if (mode === "story") drawIntro(g, W, H, storyT, sprites);
      else {
        const total = save.levels.reduce((n, l) => n + l.life, 0);
        const flies = save.levels.reduce((n, l) => n + countBits(l.sparks), 0);
        drawEnding(g, W, H, storyT, sprites, [`Vida descubierta: ${total}`, `Luciérnagas: ${flies}/${LEVELS.length * 3}`]);
      }
      present();
      return;
    }
    if (playing) {
      if (mode === "play") {
        const tgt = cameraTarget();
        cam.x += (tgt.x - cam.x) * 0.12;
        cam.y += (tgt.y - cam.y) * 0.1;
      }
      renderWorld(true);
      drawIris();
      placeWorld();
      if (mode === "play") renderPlayUi();
    } else {
      cam.x = Math.max(0, Math.min(stage.pxW - W, (Math.sin(titleCamT * 0.05) * 0.5 + 0.5) * (stage.pxW - W)));
      cam.y = Math.max(0, stage.pxH - VH);
      renderWorld(false);
      placeWorld();
    }
    renderMenus();
    const touch = isTouch();
    if (mode === "play" && touch) {
      const lay = touchLayout(W, H, 4);
      input.setZones(lay.zones, lay.stickArea);
      drawTouch(g, lay, input.stick, input.held("jump"), input.held("dash"), lightReady());
    } else input.setZones([], null);
    present();
  }

  function present() {
    sctx.fillStyle = PAL.void;
    sctx.fillRect(0, 0, screen.width, screen.height);
    sctx.imageSmoothingEnabled = false;
    sctx.drawImage(scene, offX, offY, W * scale, H * scale);
  }

  function placeWorld() {
    g.drawImage(worldC, 0, VY);
    if (VY > 0) {
      g.fillStyle = PAL.stoneDark;
      g.fillRect(0, VY - 1, W, 1);
      g.fillRect(0, VY + VH, W, 1);
    }
  }

  function renderPlayUi() {
    g.save();
    g.translate(0, VY);
    const pr = drawHud(g, W, {
      level: stage.index + 1,
      total: LEVELS.length,
      name: stage.def.name,
      life: lifeFound,
      lifeTotal: stage.life.length,
      brasa,
      dashReady: lightReady(),
      sparks: stage.sparks.map((s) => s.taken || s.had),
      time: levelTime,
    }, t);
    pauseRect = { ...pr, y: pr.y + VY };
    if (introT > 0) {
      const y = Math.round(VH * 0.36);
      if (introT > 0.15 || Math.floor(introT * 40) % 2) {
        if (chapterCard && stage.def.chapter) {
          drawTextCentered(g, `Capítulo ${stage.def.chapter}`, W / 2, y - 26, PAL.ash, 1, PAL.void);
          drawTextCentered(g, CHAPTERS[stage.def.chapter - 1], W / 2, y - 18, PAL.gold, 1, PAL.void);
        }
        drawTextCentered(g, `Nivel ${stage.index + 1}`, W / 2, y, PAL.ember, 1, PAL.void);
        drawTextCentered(g, stage.def.name, W / 2, y + 10, PAL.emberHot, 2, PAL.void);
        if (stage.def.fresh) drawTextCentered(g, `Aprendés: ${stage.def.fresh}`, W / 2, y + 27, PAL.sparkLight, 1, PAL.void);
      }
    } else if (hintT > 0) drawHint(g, W, hintText, Math.min(1, hintT));
    if (deathT > 0 && deathMsg) drawTextCentered(g, deathMsg, W / 2, Math.round(VH * 0.42), PAL.emberLight, 1, PAL.void);
    g.restore();
  }

  function renderMenus() {
    const items = menuItems();
    if (items.length === 0) return;
    const cx = W / 2;
    if (mode === "title") {
      drawTitle(g, cx, Math.round(H * 0.16), t);
      drawTextCentered(g, "La luz nace de cada paso", cx, Math.round(H * 0.16) + 22, PAL.ash, 1, PAL.void);
      hits = drawMenu(g, items, sel, cx, Math.round(H * 0.5), t);
      const help = isTouch() ? "Stick a la izquierda. Salto y luz a la derecha" : "Flechas: mover  Z: salto  X: luz  Esc: pausa";
      drawTextCentered(g, help, cx, H - 12, PAL.ashDark);
      return;
    }
    const titles: Record<string, string> = { levels: "Niveles", options: "Opciones", pause: "Pausa", win: "Un rincón encendido" };
    if (mode === "levels" && levelsChapter >= 0) titles.levels = `Capítulo ${levelsChapter + 1}  ${CHAPTERS[levelsChapter]}`;
    const width = mode === "levels" ? Math.min(W - 16, 220) : 150;
    const extra = mode === "win" ? 34 : 0;
    const h = 26 + extra + items.length * 14 + 6;
    const panel = { x: Math.round(cx - width / 2 - 8), y: Math.max(4, Math.round(H / 2 - h / 2)), w: width + 16, h };
    if (mode === "pause" || mode === "win") {
      g.globalAlpha = 0.55;
      g.fillStyle = PAL.void;
      g.fillRect(0, 0, W, H);
      g.globalAlpha = 1;
    }
    drawPanel(g, panel, mode === "win" ? PAL.gold : PAL.ember);
    drawTextCentered(g, titles[mode] ?? "", cx, panel.y + 7, mode === "win" ? PAL.gold : PAL.emberLight, 1);
    if (mode === "win") {
      const got = stage.sparks.filter((s) => s.taken).length;
      const rows = [
        ["Nivel", stage.def.name],
        ["Vida descubierta", `${lifeFound}/${stage.life.length}`],
        ["Luciérnagas", `${got}/3`],
        ["Tiempo", formatTime(levelTime)],
      ];
      rows.forEach(([k, v], i) => {
        const y = panel.y + 18 + i * 8;
        drawText(g, k, panel.x + 12, y, PAL.ash);
        drawText(g, v, panel.x + panel.w - 12 - textWidth(v), y, PAL.bone);
      });
    }
    hits = drawMenu(g, items, sel, cx, panel.y + 20 + extra, t, width);
  }

  // ---------- Bucle ----------

  let acc = 0;
  let last = performance.now();
  let raf = 0;

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    acc += Math.min(0.1, (now - last) / 1000);
    last = now;
    input.poll();
    let steps = 0;
    while (acc >= STEP && steps < 5) {
      if (mode === "play") stepPlay(STEP);
      else if (mode === "story" || mode === "ending") stepStory(STEP);
      else stepMenu(STEP);
      acc -= STEP;
      steps++;
      input.endFrame();
    }
    render();
    audio.scene({
      mode,
      chapter: stage.def.chapter ?? 1,
      wind: windNow,
      light: brasa,
      awake: lifeFound / Math.max(1, stage.life.length),
    });
  }

  function onVisibility() {
    if (document.hidden && mode === "play") openPause();
    audio.sleep(document.hidden);
  }

  resize();
  const direct = Number(new URLSearchParams(location.search).get("nivel"));
  if (direct >= 1 && direct <= LEVELS.length) loadLevel(direct - 1);
  if (new URLSearchParams(location.search).has("final")) {
    storyT = 0;
    mode = "ending";
  }
  snapCamera();
  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", onVisibility);
  raf = requestAnimationFrame(frame);

  return () => {
    cancelAnimationFrame(raf);
    input.destroy();
    window.removeEventListener("resize", resize);
    document.removeEventListener("visibilitychange", onVisibility);
  };
}
