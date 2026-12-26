import { cameraTarget, createCamera, isPeeking, stepPeek } from "@/game/camera";
import { fitScreen } from "@/game/screenFit";
import { createAudio } from "@/game/audio";
import { awakeningLights, createAwakening, drawAwakeningBack, drawAwakeningFront, endAwakening, stepAwakening, type Awakening } from "@/game/awakening/awakening";
import { drawTextCentered, textWidth, drawText } from "@/game/font";
import { createFx } from "@/game/fx";
import { createInput } from "@/game/input";
import { resetGadgets, stepGadgets, windFor } from "@/game/gadgets";
import { gadgetFeedback } from "@/game/gadgetsPlay";
import { actionFlash } from "@/game/actionLight";
import { CHAPTER_NAMES, CUT_AFTER, EXTRA_CHAPTER, STAGES, type CutId } from "@/game/campaign";
import { caught, startChase } from "@/game/chase";
import { CUTSCENES } from "@/game/cutscenes";
import { touchesLaser } from "@/game/devices";
import { touchesFoe } from "@/game/foes";
import { heroFeedback, heroTrail } from "@/game/heroPlay";
import { drawGhosts, drawHero, type Ghost, type HeroLook } from "@/game/hero/heroDraw";
import { createMood, hasCompany, stepMood } from "@/game/hero/mood";
import { COMPANY_DRAIN, restsAtLamp } from "@/game/hero/rest";
import { newSkins, wardrobe, wornSkin } from "@/game/hero/wardrobe";
import { drawWardrobe, moveInGrid } from "@/game/hero/wardrobeView";
import { drawBand, drawIris } from "@/game/veil";
import { createSentinels, touchesSentinel } from "@/game/sentinels";
import { playStage } from "@/game/stagePlay";
import { touchesHazard } from "@/game/hazards";
import { SOFT, strongLightOf } from "@/game/strongLight";
import { canInstall, installApp } from "@/pwa";
import { DASH_LEVEL, LEVELS, TILE, staticGrid } from "@/game/levels";
import { createLighting, type Light } from "@/game/lighting";
import { PAL } from "@/game/palette";
import { HERO_H, HERO_SPEED, HERO_W, createPlayer, stepPlayer, type PhysEvent, type Player } from "@/game/player";
import * as draw from "@/game/render";
import { countBits, loadSave, storeSave } from "@/game/save";
import { buildSprites, dressHero } from "@/game/sprites";
import { updateLife } from "@/game/life";
import { stepNature } from "@/game/nature";
import { createNatureFeedback } from "@/game/nature/feedback";
import { drawScene, drawSceneFront, drawSceneGlow, sceneLights } from "@/game/scene";
import { exitTrial, type Trial } from "@/game/trial";
import { GOAL_TIME, createStage, solidPlatforms, updateCrystals, updateFireflies, updateMovers, type Stage } from "@/game/stage";
import { drawEnding, drawIntro } from "@/game/story";
import { drawHint, drawHud, drawMenu, drawPanel, drawTitle, drawTouch, formatTime, inRect, touchLayout, type Hit, type MenuItem, type Rect } from "@/game/ui";

type Mode = "title" | "levels" | "options" | "wardrobe" | "play" | "pause" | "win" | "story" | "cut" | "ending";

const STEP = 1 / 60;
const BRASA_DRAIN = 1 / 3;
const BRASA_GRACE = 0.35;
/** Antes de recordar el estallido, el botón de luz solo late: alumbra y vuelve en este tiempo. */
const PULSE_COOL = 0.9;
const HINT_TIME = 5;
/** Hasta qué profundidad, en píxeles, se filtra el amanecer del último nivel. */
const DAWN_REACH = 54 * TILE;
/** Cada cuántas caídas seguidas en el mismo tramo se vuelve a mostrar la ayuda. */
const HINT_EVERY = 3;

/** Con `trial` juega solo ese nivel, sin guardar nada, y al salir vuelve al editor. */
export function startGame(screen: HTMLCanvasElement, trial: Trial | null = null) {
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
  dressHero(sprites, wornSkin(save));
  fx.settings.shake = save.shake;
  fx.settings.haptics = save.haptics;
  audio.setMuted(save.mute);
  audio.setMusic(save.music);
  audio.setSfx(save.sfx);
  const natureFeedback = createNatureFeedback(fx, audio);
  let windNow = 0;
  /** Cuánto lleva resbalando en paredes lisas, y si ya se le explicó en este nivel. */
  let slipT = 0;
  let slipTold = false;

  let W = 320;
  let H = 180;
  let fit = fitScreen(320, 180, false);
  let dpr = 1;

  const input = createInput(screen, (cx, cy) => ({ x: (cx * dpr - fit.offX) / fit.scale, y: (cy * dpr - fit.offY) / fit.scale }));
  input.onFirstGesture(() => audio.unlock());

  let mode: Mode = "title";
  let optionsBack: Mode = "title";
  let sel = 0;
  /** Dónde está parado el menú de niveles: etapa y capítulo, o -1 si todavía no eligió. */
  let menuStage = -1;
  let levelsChapter = -1;
  let cut: CutId = "city";
  let chapterCard = false;
  let hits: Hit[] = [];
  let pauseRect: Rect | null = null;
  let t = 0;

  let stage: Stage = createStage(trial?.def ?? LEVELS[0], 0, save.levels[0].sparks);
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
  const ghosts: Ghost[] = [];
  let mood = createMood();
  /** La cápsula del nivel 1 y el despertar de b10s. */
  let opening: Awakening | null = null;
  /** Nombres de las apariencias ganadas en este nivel. */
  let gained: string[] = [];
  const look: HeroLook = { sx: 1, sy: 1, blink: false, dashing: false, flicker: false, gaze: 0 };
  const cam = createCamera();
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
    fit = fitScreen(cw, ch, save.near ?? isTouch());
    W = fit.w;
    H = fit.h;
    scene.width = W;
    scene.height = H;
    worldC.width = fit.viewW;
    worldC.height = fit.viewH;
    lighting.resize(fit.viewW, fit.viewH);
    sctx.imageSmoothingEnabled = false;
  }

  // ---------- Niveles ----------

  /** `again`: es el mismo nivel otra vez, sin repetir el despertar. */
  function loadLevel(index: number, again = false) {
    stage = createStage(trial?.def ?? LEVELS[index], index, trial ? 0 : save.levels[index].sparks);
    const start = trial?.start ?? stage.def.spawn;
    spawn = { x: start.x * TILE + TILE / 2, y: start.y * TILE };
    attempts = 1;
    lifeFound = 0;
    levelTime = 0;
    falls = 0;
    pulseT = 0;
    slipT = 0;
    slipTold = false;
    fx.clear();
    ghosts.length = 0;
    placeHero();
    opening = !trial && index === 0 ? createAwakening(stage, player, !again) : null;
    if (opening?.running) fx.clear();
    else presentLevel();
    snapCamera();
    mode = "play";
  }

  /** El cartel con el nombre y el primer consejo. */
  function presentLevel() {
    chapterCard = !trial && (stage.index === 0 || LEVELS[stage.index - 1].chapter !== stage.def.chapter);
    introT = chapterCard ? 2.6 : 1.6;
    if (chapterCard) audio.chapter();
    say(stage.def.hint);
  }

  function stepOpening(a: Awakening, dt: number) {
    lifeFound += stepAwakening(a, { stage, player, mood, look, crown: sprites.body.crown, fx, audio, t }, dt);
    const skip = a.t > 0.5 && (input.pressed("confirm") || input.pressed("jump") || input.taps.length > 0);
    if (skip && a.running) endAwakening(a, player);
    if (a.running) return;
    mood = createMood();
    look.sx = look.sy = 1;
    presentLevel();
  }

  /** Muestra un consejo con los nombres de los controles que se están usando. */
  function say(text: string) {
    const touch = isTouch();
    hintText = text
      .replace("{luz}", touch ? "LUZ" : "X")
      .replace("{salto}", touch ? "SALTO" : "Z")
      .replace("{abajo}", "abajo")
      .replace("{arriba}", "arriba");
    hintT = hintText ? HINT_TIME : 0;
  }

  /** El robot recuerda el estallido en el Subte. Después lo tiene también al volver a niveles anteriores. */
  function canDash() {
    if (trial) return trial.dash;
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
    mood = createMood();
    brasa = 1;
    stillT = 0;
    armed = false;
    iris = 0;
    resetGadgets(stage.gadgets, stage.grid);
    if (stage.sentinels.length) stage.sentinels = createSentinels(stage.def.foes, staticGrid(stage.def));
    stage.chase = startChase(stage.def.chase, spawn.x);
    fx.flash(spawn.x, spawn.y - 8, 70, 0.9, "gold");
    fx.burst(spawn.x, spawn.y - 6, PAL.gold, 10, 50, 40);
  }

  function snapCamera() {
    cam.peek = cam.hold = 0;
    const tgt = aim();
    cam.x = tgt.x;
    cam.y = tgt.y;
  }

  const aim = () => cameraTarget(cam, player, { w: fit.viewW, h: fit.viewH }, { w: stage.pxW, h: stage.pxH });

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

  /** Claridad del lugar: la del tema o, si entra el sol, la que se filtra desde arriba. */
  function ambient(camY: number) {
    if (!stage.def.dawn) return stage.theme.light;
    const k = 1 - (camY + fit.viewH / 2) / DAWN_REACH;
    return Math.max(stage.theme.light, Math.min(0.75, k * 0.85));
  }

  function worldLights(): Light[] {
    const lights = sceneLights(stage, t, cam.x, cam.y, fit.viewW, fit.viewH);
    if (mode !== "title" && deathT <= 0) lights.push(...(opening?.running ? awakeningLights(opening, player) : [heroLight()]));
    return lights.concat(fx.lights());
  }

  function feet() {
    return { x: player.x + HERO_W / 2, y: player.y + HERO_H };
  }

  function onEvent(e: PhysEvent) {
    const light = actionFlash(e, player);
    if (light) fx.flash(light.x, light.y, light.r, light.life, light.tint, light.a);
    brasa = Math.min(1, brasa + heroFeedback(e, player, fx, audio, look));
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
    if (opening?.running) {
      stepOpening(opening, dt);
      return;
    }
    if (input.pressed("restart")) {
      loadLevel(stage.index, true);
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
    const moveX = input.moveX();
    const events = stepPlayer(
      player,
      {
        ...wind,
        moveX,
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
    stepPeek(cam, player, (input.held("down") ? 1 : 0) - (input.held("up") ? 1 : 0), moveX !== 0, dt);
    look.gaze = isPeeking(cam) ? Math.sign(cam.peek) : 0;
    const strong = strongLightOf(fx.flashes);
    lifeFound += playStage(stage, player, dt, strong, fx, audio);
    for (const e of stepNature(stage, player, events, moveX, mood.calm, dt)) {
      natureFeedback(e, stage.theme, t);
      if (e.type === "slip") slipT += dt;
    }
    if (slipT > 0.5 && !slipTold) {
      slipTold = true;
      say("Esa pared brilla: es lisa y no hay de dónde agarrarse.");
    }
    const heard = new Set<string>();
    for (const e of stepGadgets(stage.gadgets, stage.grid, player, dt, strong, true)) {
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
      heroTrail(player, brasa, wornSkin(save).trail, fx);
    }

    // Brasa: se carga moviéndote, se apaga si te quedás quieto.
    const moving = Math.abs(player.vx) > 20 || !player.grounded || player.sliding;
    if (moving) armed = true;
    if (!armed || stage.theme.safe) {
      brasa = 1;
    } else if (moving) {
      stillT = 0;
      brasa = Math.min(1, brasa + dt * 0.6);
    } else if (restsAtLamp(stage, feet())) {
      brasa = Math.min(1, brasa + dt * 0.5);
    } else {
      stillT += dt;
      if (stillT > BRASA_GRACE) brasa -= dt * BRASA_DRAIN * (isPeeking(cam) ? 0.5 : 1) * (hasCompany(mood) ? COMPANY_DRAIN : 1) * Math.max(0.4, 1 - followers() * 0.2);
    }
    const idle = !moving && player.grounded && moveX === 0 && !isPeeking(cam) && !input.held("up") && !input.held("down");
    for (const s of stepMood(mood, { player, stage, crown: sprites.body.crown, resting: idle, cold: brasa < 0.3, t, dt })) audio.chirp(s);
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

    if (touchesHazard(stage.grid, player) || touchesFoe(stage.foes, player) || touchesLaser(stage.devices.lasers, stage.t, player) || touchesSentinel(stage.sentinels, player)) {
      die("Cortocircuito");
      return;
    }
    if (caught(stage.chase, player.x)) {
      die("El derrumbe te alcanzó");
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
        fx.flash(c.x, c.y - 8, 90, 1.1, "gold", SOFT);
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
        fx.flash(s.x, s.y, 70, 0.9, "life", SOFT);
        fx.burst(s.x, s.y, PAL.firefly, 12, 60, 10);
        audio.collect(got - 1);
        fx.haptic(12);
      }
    });

    updateFireflies(stage, player.x + HERO_W / 2, player.y + HERO_H / 2, dt);
    for (const l of updateLife(stage.life, worldLights(), dt, t, { ...feet(), calm: mood.calm }, stage.grid)) {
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
    const had = wardrobe(save);
    if (!trial) keepRecord();
    gained = newSkins(had, wardrobe(save)).map((s) => s.name);
    fx.flash(stage.goal.x, stage.goal.y, 200, 1.6, "spark");
    fx.burst(stage.goal.x, stage.goal.y, PAL.gold, 30, 140, 40);
    fx.shake(0.3);
    fx.haptic([20, 40, 20, 40, 60]);
    audio.win();
    sel = 0;
    winT = 0;
    const next = cutAfter();
    if (next) {
      cut = next;
      storyT = 0;
      mode = "cut";
    } else mode = "win";
  }

  /** Escena que sigue a este nivel, si es el último de su etapa. */
  function cutAfter(): CutId | null {
    const chapter = stage.def.chapter ?? 0;
    return !trial && LEVELS[stage.index + 1]?.chapter !== chapter ? (CUT_AFTER[chapter] ?? null) : null;
  }

  function keepRecord() {
    const rec = save.levels[stage.index];
    if (rec.bestAttempts === null || attempts < rec.bestAttempts) rec.bestAttempts = attempts;
    if (rec.bestTime === null || levelTime < rec.bestTime) rec.bestTime = levelTime;
    stage.sparks.forEach((s, i) => {
      if (s.taken) rec.sparks |= 1 << i;
    });
    rec.life = Math.max(rec.life, lifeFound);
    save.unlocked = Math.max(save.unlocked, Math.min(LEVELS.length, stage.index + 2));
    persist();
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
          { label: "Vestuario", run: () => go("wardrobe") },
          { label: "Opciones", run: () => openOptions("title") },
          ...(canInstall() ? [{ label: "Instalar app", run: () => void installApp() }] : []),
        ];
      }
      case "levels": {
        const count = (chapters: number[]) => {
          const ids = LEVELS.map((l, i) => (chapters.includes(l.chapter ?? 0) ? i : -1)).filter((i) => i >= 0);
          return { ids, value: `${ids.filter((i) => save.levels[i].bestAttempts !== null).length}/${ids.length}` };
        };
        if (menuStage < 0) {
          const extra = { name: "Nuevos", chapters: [EXTRA_CHAPTER] };
          return [
            ...[...STAGES, extra].flatMap((info, n) => {
              const { ids, value } = count(info.chapters);
              if (!ids.length) return [];
              // no se cuenta a dónde lleva hasta llegar
              const seen = n === 0 || info === extra || save.unlocked > ids[0];
              const open = () => { menuStage = n; levelsChapter = info.chapters.length === 1 ? info.chapters[0] - 1 : -1; sel = 0; };
              return [{ label: seen ? info.name : "???", value: seen ? value : "", disabled: !seen, run: seen ? open : () => audio.ui() }];
            }),
            { label: "Volver", run: () => go("title") },
          ];
        }
        if (levelsChapter < 0) {
          return [
            ...STAGES[menuStage].chapters.map((c) => ({ label: `${c} ${CHAPTER_NAMES[c - 1]}`, value: count([c]).value, run: () => { levelsChapter = c - 1; sel = 0; } })),
            { label: "Volver", run: () => { menuStage = -1; sel = 0; } },
          ];
        }
        const list = LEVELS.map((l, i) => ({ l, i })).filter(({ l }) => l.chapter === levelsChapter + 1);
        return [
          ...list.map(({ l, i }) => {
            const rec = save.levels[i];
            const best = rec.bestAttempts === null ? "nuevo" : `vida ${rec.life}  ${countBits(rec.sparks)}/3`;
            return { label: `${i + 1} ${l.name}`, value: best, run: () => loadLevel(i) };
          }),
          { label: "Volver", run: levelsBack },
        ];
      }
      case "wardrobe":
        return [
          ...wardrobe(save).map(({ skin, open }) => ({ label: skin.name, run: () => (open ? wear(skin.id) : audio.ui()) })),
          { label: "Volver", run: () => go("title") },
        ];
      case "options":
        return [
          { label: "Música", value: onOff(save.music), run: () => { save.music = !save.music; audio.setMusic(save.music); persist(); } },
          { label: "Sonidos", value: onOff(save.sfx), run: () => { save.sfx = !save.sfx; audio.setSfx(save.sfx); persist(); } },
          { label: "Vibración", value: onOff(fx.settings.haptics), run: () => { fx.settings.haptics = !fx.settings.haptics; persist(); fx.haptic(20); } },
          { label: "Temblor", value: onOff(fx.settings.shake), run: () => { fx.settings.shake = !fx.settings.shake; persist(); fx.shake(0.3); } },
          { label: "Cámara", value: save.near ?? isTouch() ? "Cerca" : "Lejos", run: () => { save.near = !(save.near ?? isTouch()); persist(); resize(); if (optionsBack === "pause") snapCamera(); } },
          { label: "Volver", run: () => go(optionsBack) },
        ];
      case "pause":
        return [
          { label: "Continuar", run: () => (mode = "play") },
          { label: "Reiniciar nivel", run: () => loadLevel(stage.index, true) },
          { label: "Opciones", run: () => openOptions("pause") },
          trial ? { label: "Volver al editor", run: exitTrial } : { label: "Salir al inicio", run: () => go("title") },
        ];
      case "win": {
        if (trial) return [{ label: "Volver al editor", run: exitTrial }, { label: "Repetir", run: () => loadLevel(0) }];
        const last = stage.index === LEVELS.length - 1;
        return [
          last ? { label: "Volver al inicio", run: () => go("title") } : { label: "Siguiente", run: () => loadLevel(stage.index + 1) },
          { label: "Repetir", run: () => loadLevel(stage.index, true) },
          { label: "Niveles", run: () => go("levels") },
        ];
      }
      default:
        return [];
    }
  }

  function wear(id: string) {
    save.skin = id;
    dressHero(sprites, wornSkin(save));
    persist();
    audio.chirp("happy");
  }

  /** Un paso atrás en el menú de niveles. */
  function levelsBack() {
    if (levelsChapter >= 0 && STAGES[menuStage]) levelsChapter = -1;
    else menuStage = levelsChapter = -1;
    sel = 0;
  }

  function openOptions(from: Mode) {
    optionsBack = from;
    go("options");
  }

  function go(next: Mode) {
    if (next === "title") stage = createStage(LEVELS[0], 0, save.levels[0].sparks);
    if (next === "levels") {
      const chapter = mode !== "title" ? (stage.def.chapter ?? 0) : 0;
      menuStage = chapter === EXTRA_CHAPTER ? STAGES.length : STAGES.findIndex((e) => e.chapters.includes(chapter));
      levelsChapter = chapter - 1;
    }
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
    if (mode === "cut") {
      if (storyT < CUTSCENES[cut].length && !(skip && storyT > 1)) return;
      if (cut === "sky") {
        storyT = 0;
        mode = "ending";
      } else loadLevel(stage.index + 1);
      return;
    }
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
    if (mode !== "pause" && mode !== "win") {
      titleCamT += dt;
      updateMovers(stage, dt);
    }
    const items = menuItems();
    const dy = (input.pressed("down") ? 1 : 0) - (input.pressed("up") ? 1 : 0);
    const dx = mode === "wardrobe" ? (input.pressed("right") ? 1 : 0) - (input.pressed("left") ? 1 : 0) : 0;
    if (dx || dy) {
      sel = mode === "wardrobe" ? moveInGrid(sel, dx, dy) : (sel + items.length + dy) % items.length;
      audio.ui();
      fx.haptic(4);
    }
    if (input.pressed("back")) {
      if (mode === "pause") mode = "play";
      else if (mode === "options") go(optionsBack);
      else if (mode === "levels" && menuStage >= 0) levelsBack();
      else if (mode === "levels" || mode === "wardrobe") go("title");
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
    const view: draw.View = { g: wg, w: fit.viewW, h: fit.viewH, camX: Math.round(cam.x) + sh.x, camY: Math.round(cam.y) + sh.y, t, sprites };
    draw.drawBackground(view, stage);
    drawScene(view, stage);
    if (withHero) {
      if (opening) drawAwakeningBack(view, opening);
      drawGhosts(view, ghosts);
      if (deathT <= 0) drawHero(view, player, look, mood, stage.nature.sink);
      drawSceneFront(view, stage);
      if (opening) drawAwakeningFront(view, opening);
    }
    draw.drawParticles(view, fx);
    let lights = worldLights();
    if (!withHero) lights = lights.concat(titleLights(view));
    wg.drawImage(lighting.render(lights, view.camX, view.camY, ambient(view.camY)), 0, 0);
    drawSceneGlow(view, stage);
    draw.drawMotes(view, stage.index, stage.theme.motes);
  }

  function titleLights(view: draw.View): Light[] {
    const x = view.camX + view.w / 2 + Math.sin(titleCamT * 0.7) * view.w * 0.35;
    const y = view.camY + view.h * 0.62 + Math.sin(titleCamT * 1.9) * 14;
    if (Math.random() < 0.08) fx.puff(x, y, PAL.emberLight, 1, 8, 10);
    return [
      { x, y, r: 60, a: 0.95, tint: "ember" },
      { x: view.camX + view.w / 2, y: view.camY + 34, r: 90, a: 0.55, tint: "ember" },
    ];
  }

  function render() {
    g.imageSmoothingEnabled = false;
    wg.imageSmoothingEnabled = false;
    pauseRect = null;
    hits = [];
    g.clearRect(0, 0, W, H);
    const playing = mode === "play" || mode === "pause" || mode === "win";
    if (mode === "story" || mode === "cut" || mode === "ending") {
      input.setZones([], null);
      g.fillStyle = PAL.void;
      g.fillRect(0, 0, W, H);
      if (mode === "story") drawIntro(g, W, H, storyT);
      else if (mode === "cut") CUTSCENES[cut].draw(g, W, H, storyT, sprites);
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
        const tgt = aim();
        cam.x += (tgt.x - cam.x) * 0.12;
        cam.y += (tgt.y - cam.y) * 0.1;
      }
      renderWorld(true);
      drawIris(wg, fit.viewW, fit.viewH, { x: player.x + HERO_W / 2 - cam.x, y: player.y + HERO_H / 2 - cam.y }, iris);
      drawBand(g, W, fit);
      if (mode === "play" && opening?.running) drawTextCentered(g, isTouch() ? "Tocá para saltear" : "Salto: saltear", W / 2, fit.bandY + fit.bandH - 10, PAL.stoneEdge);
      else if (mode === "play") renderPlayUi();
    } else {
      cam.x = Math.max(0, Math.min(stage.pxW - fit.viewW, (Math.sin(titleCamT * 0.05) * 0.5 + 0.5) * (stage.pxW - fit.viewW)));
      cam.y = Math.max(0, stage.pxH - fit.viewH);
      renderWorld(false);
      drawBand(g, W, fit);
    }
    renderMenus();
    const touch = isTouch();
    if (mode === "play" && touch && !opening?.running) {
      const lay = touchLayout(W, H, 4);
      input.setZones(lay.zones, lay.stickArea);
      drawTouch(g, lay, input.stick, input.held("jump"), input.held("dash"), lightReady());
    } else input.setZones([], null);
    present(true);
  }

  /** Primero el mundo, a su escala; encima, los menús a la suya. */
  function present(world = false) {
    sctx.fillStyle = PAL.void;
    sctx.fillRect(0, 0, screen.width, screen.height);
    sctx.imageSmoothingEnabled = false;
    const { offX, offY, scale, zoom, bandY, bandH } = fit;
    if (world) {
      sctx.save();
      sctx.beginPath();
      sctx.rect(offX, offY + bandY * scale, W * scale, bandH * scale);
      sctx.clip();
      sctx.drawImage(worldC, offX, offY + bandY * scale, fit.viewW * zoom, fit.viewH * zoom);
      sctx.restore();
    }
    sctx.drawImage(scene, offX, offY, W * scale, H * scale);
  }

  function renderPlayUi() {
    g.save();
    g.translate(0, fit.bandY);
    const pr = drawHud(g, W, {
      level: trial ? 0 : stage.index + 1,
      total: LEVELS.length,
      name: stage.def.name,
      life: lifeFound,
      lifeTotal: stage.lifeTotal,
      brasa,
      dashReady: lightReady(),
      sparks: stage.sparks.map((s) => s.taken || s.had),
      time: levelTime,
    }, t);
    pauseRect = { ...pr, y: pr.y + fit.bandY };
    if (introT > 0) {
      const y = Math.round(fit.bandH * 0.36);
      if (introT > 0.15 || Math.floor(introT * 40) % 2) {
        if (chapterCard && stage.def.chapter) {
          drawTextCentered(g, `Capítulo ${stage.def.chapter}`, W / 2, y - 26, PAL.ash, 1, PAL.void);
          drawTextCentered(g, CHAPTER_NAMES[stage.def.chapter - 1] ?? "Nuevos", W / 2, y - 18, PAL.gold, 1, PAL.void);
        }
        drawTextCentered(g, trial ? "Prueba (E vuelve al editor)" : `Nivel ${stage.index + 1}`, W / 2, y, PAL.ember, 1, PAL.void);
        drawTextCentered(g, stage.def.name, W / 2, y + 10, PAL.emberHot, 2, PAL.void);
        if (stage.def.fresh) drawTextCentered(g, `Aprendés: ${stage.def.fresh}`, W / 2, y + 27, PAL.sparkLight, 1, PAL.void);
      }
    } else if (hintT > 0) drawHint(g, W, hintText, Math.min(1, hintT));
    if (deathT > 0 && deathMsg) drawTextCentered(g, deathMsg, W / 2, Math.round(fit.bandH * 0.42), PAL.emberLight, 1, PAL.void);
    g.restore();
  }

  function renderMenus() {
    const items = menuItems();
    if (items.length === 0) return;
    const cx = W / 2;
    if (mode === "title") {
      drawTitle(g, cx, Math.round(H * 0.16), t);
      drawTextCentered(g, "La luz nace de cada paso", cx, Math.round(H * 0.16) + 22, PAL.ash, 1, PAL.void);
      hits = drawMenu(g, items, sel, cx, Math.min(Math.round(H * 0.5), H - 18 - items.length * 14), t);
      const help = isTouch() ? "Stick a la izquierda. Salto y luz a la derecha" : "Flechas: mover  Z: salto  X: luz  Esc: pausa";
      drawTextCentered(g, help, cx, H - 12, PAL.ashDark);
      return;
    }
    if (mode === "wardrobe") {
      hits = drawWardrobe(g, W, H, wardrobe(save), sel, wornSkin(save).id, t);
      return;
    }
    const titles: Record<string, string> = { levels: "Niveles", options: "Opciones", pause: "Pausa", win: "Un rincón encendido" };
    if (mode === "levels" && levelsChapter >= 0) titles.levels = `Capítulo ${levelsChapter + 1}  ${CHAPTER_NAMES[levelsChapter] ?? "Nuevos"}`;
    const width = mode === "levels" ? Math.min(W - 16, 220) : 150;
    const extra = mode === "win" ? 34 + gained.length * 8 : 0;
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
        ["Vida descubierta", `${lifeFound}/${stage.lifeTotal}`],
        ["Luciérnagas", `${got}/3`],
        ["Tiempo", formatTime(levelTime)],
        ...gained.map((name) => ["Apariencia nueva", name]),
      ];
      rows.forEach(([k, v], i) => {
        const y = panel.y + 18 + i * 8;
        drawText(g, k, panel.x + 12, y, PAL.ash);
        drawText(g, v, panel.x + panel.w - 12 - textWidth(v), y, i > 3 ? PAL.gold : PAL.bone);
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
      else if (mode === "story" || mode === "cut" || mode === "ending") stepStory(STEP);
      else stepMenu(STEP);
      acc -= STEP;
      steps++;
      input.endFrame();
    }
    render();
    audio.scene({
      mode: mode === "cut" ? `cut:${cut}` : mode === "play" && opening?.running ? "story" : mode,
      chapter: stage.def.sound ?? stage.def.chapter ?? 1,
      wind: windNow,
      light: brasa,
      awake: lifeFound / Math.max(1, stage.lifeTotal),
    });
  }

  function onVisibility() {
    if (document.hidden && mode === "play") openPause();
    audio.sleep(document.hidden);
  }

  resize();
  const direct = Number(new URLSearchParams(location.search).get("nivel"));
  if (trial) loadLevel(0);
  else if (direct >= 1 && direct <= LEVELS.length) loadLevel(direct - 1);
  if (new URLSearchParams(location.search).has("final")) {
    storyT = 0;
    mode = "ending";
  }
  // ?escena=city muestra una escena de paso
  const asked = new URLSearchParams(location.search).get("escena");
  if (asked && asked in CUTSCENES) {
    cut = asked as CutId;
    storyT = 0;
    mode = "cut";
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
