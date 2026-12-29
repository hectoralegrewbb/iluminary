import { cameraTarget, createCamera, isPeeking, stepPeek } from "@/game/camera";
import { STEP, evenStep } from "@/game/clock";
import { fitScreen } from "@/game/screenFit";
import { drawIcon } from "@/game/achievements/icon";
import { createTracker } from "@/game/achievements/tracker";
import { createAudio } from "@/game/audio";
import { countBits } from "@/game/bits";
import { awakeningLights, createAwakening, drawAwakeningBack, drawAwakeningFront, endAwakening, stepAwakening, type Awakening } from "@/game/awakening/awakening";
import { drawTextCentered } from "@/game/font";
import { CALLS } from "@/game/fireflyGlow";
import { createFx } from "@/game/fx";
import { createInput } from "@/game/input";
import { resetGadgets, stepGadgets, windFor } from "@/game/gadgets";
import { gadgetFeedback } from "@/game/gadgetsPlay";
import { actionFlash } from "@/game/actionLight";
import { SEWER, chapterName, chapterTitle, cutAfterChapter, type CutId } from "@/game/campaign";
import { gatherCast, repeat, stepCast } from "@/game/cast/cast";
import { castFeedback } from "@/game/cast/castPlay";
import type { Story } from "@/game/cast/story";
import { ENDINGS, endingFor } from "@/game/finale/outcome";
import { rowsHere } from "@/game/logbook/book";
import { createLogbook } from "@/game/logbook/logbookView";
import { createNotebook } from "@/game/logbook/notebook";
import { drawMenuScreen } from "@/game/menuScreen";
import { createMenus, type MenuMode } from "@/game/menus";
import { caught, startChase } from "@/game/chase";
import { resetDevices, touchesLaser } from "@/game/devices";
import { touchesFoe } from "@/game/foes";
import { heroFeedback, heroTrail } from "@/game/heroPlay";
import { hintAlpha, hintTime, hintWords } from "@/game/hint";
import { drawGhosts, drawHero, type Ghost, type HeroLook } from "@/game/hero/heroDraw";
import { createMood, hasCompany, stepMood } from "@/game/hero/mood";
import { COMPANY_DRAIN, restsAtLamp } from "@/game/hero/rest";
import { newSkins, wardrobe, wornSkin } from "@/game/hero/wardrobe";
import { moveInGrid } from "@/game/hero/wardrobeView";
import { drawBand, drawIris } from "@/game/veil";
import { createSentinels, touchesSentinel } from "@/game/sentinels";
import { playStage } from "@/game/stagePlay";
import { createFists, touchesFist } from "@/game/giant/fists";
import { createGiant, lookBack } from "@/game/giant/giant";
import { touchesGiant } from "@/game/giant/touch";
import { drawTally } from "@/game/machine/repairDraw";
import { touchesHazard } from "@/game/hazards";
import { SOFT, shineOf, strongLightOf } from "@/game/strongLight";
import { DASH_LEVEL, LAST_LEVEL, LEVELS, TILE, staticGrid } from "@/game/levels";
import { createLighting, type Light } from "@/game/lighting";
import { PAL } from "@/game/palette";
import { HERO_H, HERO_SPEED, HERO_W, createPlayer, stepPlayer, type PhysEvent, type Player } from "@/game/player";
import * as draw from "@/game/render";
import { loadSave, storeSave } from "@/game/save";
import { buildSprites, dressHero } from "@/game/sprites";
import { HUSHED, updateLife } from "@/game/life";
import { stepNature } from "@/game/nature";
import { createNatureFeedback } from "@/game/nature/feedback";
import { drawScene, drawSceneFront, drawSceneGlow, sceneLights } from "@/game/scene";
import type { Trial } from "@/game/trial";
import { resetWater, soakOf } from "@/game/water/water";
import { createWaterPlay } from "@/game/water/waterPlay";
import { shortcutIn } from "@/game/shortcuts";
import { resetRigs } from "@/game/rigs/rigs";
import { playRigs } from "@/game/rigs/rigsPlay";
import { playStreet } from "@/game/street/streetPlay";
import { GOAL_TIME, createStage, goalAwake, solidPlatforms, stageArt, updateCrystals, updateFireflies, updateMovers, type Stage } from "@/game/stage";
import { createTheater } from "@/game/theater";
import { titleLights } from "@/game/titleLights";
import { drawHint, drawHud, drawTouch, formatTime, inRect, touchLayout, type Hit, type Rect } from "@/game/ui";
import { WORDS, put } from "@/game/texts/words";
import { takeUpdate } from "@/pwa";

type Mode = "title" | "levels" | "options" | "wardrobe" | "play" | "pause" | "log" | "win" | "show";

const BRASA_DRAIN = 1 / 3;
const BRASA_GRACE = 0.35;
/** Antes de recordar el estallido, el botón de luz solo late: alumbra y vuelve en este tiempo. */
const PULSE_COOL = 0.9;
/** Hasta qué profundidad, en píxeles, se filtra el amanecer del último nivel. */
const DAWN_REACH = 54 * TILE;
/** Cada cuántas caídas seguidas en el mismo tramo se vuelve a mostrar la ayuda. */
const HINT_EVERY = 3;
const ALL_FLIES = (LAST_LEVEL + 1) * 3;
const ALL_NOTES = LEVELS.reduce((n, l) => n + (l.props ?? []).filter((p) => p.kind === "note").length, 0);

/** Con `trial` juega solo ese nivel, sin guardar nada, y al salir vuelve al editor. */
export function startGame(screen: HTMLCanvasElement, trial: Trial | null = null) {
  const sctx = screen.getContext("2d", { alpha: false })!;
  const scene = document.createElement("canvas");
  const g = scene.getContext("2d")!;
  const worldC = document.createElement("canvas");
  const wg = worldC.getContext("2d", { alpha: false })!;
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
  audio.setAmbient(save.ambient);
  if (!trial) audio.tapes.play(save.tape);
  const natureFeedback = createNatureFeedback(fx, audio);
  const waterPlay = createWaterPlay(fx, audio);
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
  let sel = 0;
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
  const query = new URLSearchParams(location.search);
  const forceTouch = query.has("tactil");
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
    stage = createStage(trial?.def ?? LEVELS[index], index, trial ? 0 : save.levels[index].sparks, undefined, trial ? undefined : save);
    notebook.reset();
    waterPlay.reset();
    if (!trial && stage.def.zone === SEWER) notebook.note(stage.water.pools.some((p) => p.brew) ? "m:spill" : "m:sewer");
    if (!trial && stage.def.theme === "city") notebook.note("m:city");
    if (!trial && stage.def.theme === "forest") notebook.note("m:crash");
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
    gatherCast(stage.cast, stage.def, storySoFar());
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
    notebook.note("m:wake");
    mood = createMood();
    look.sx = look.sy = 1;
    presentLevel();
  }

  /** Muestra un consejo con los nombres de los controles que se están usando. */
  function say(text: string) {
    hintText = hintWords(text, isTouch());
    // el cartel del nivel lo tapa: el tiempo cuenta desde que se ve
    hintT = hintText ? hintTime(hintText) + Math.max(0, introT) : 0;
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
    resetDevices(stage.devices, stage.grid);
    resetWater(stage.water, stage.devices, spawn, stage.t);
    resetRigs(stage.rigs, stage.t);
    if (stage.sentinels.length) stage.sentinels = createSentinels(stage.def.foes, staticGrid(stage.def));
    stage.chase = startChase(stage.def, spawn.x, spawn.x < stage.def.checkpoints[0]?.x * TILE && attempts === 1);
    stage.fists = createFists(stage.def.giants);
    if (stage.giant) stage.giant = createGiant(stage.def);
    fx.flash(spawn.x, spawn.y - 8, 70, 0.9, "gold");
    fx.burst(spawn.x, spawn.y - 6, PAL.gold, 10, 50, 40);
  }

  function snapCamera() {
    cam.peek = cam.hold = 0;
    const tgt = aim();
    cam.x = tgt.x;
    cam.y = tgt.y;
  }

  const aim = () => cameraTarget(cam, player, { w: fit.viewW, h: fit.viewH }, { w: stage.pxW, h: stage.pxH }, lookBack(stage.giant, stage.chase));

  // ---------- Juego ----------

  /** La luz que se ve: bajo el agua se le va, y afuera vuelve. */
  const glow = () => brasa * stage.water.breath;

  function heroLight(): Light {
    const motion = Math.min(1, Math.abs(player.vx) / HERO_SPEED);
    const flick = Math.sin(t * 23) * 1.2 + Math.sin(t * 7.3) * 1.5;
    return {
      x: player.x + HERO_W / 2,
      y: player.y + HERO_H * 0.55,
      r: (28 + brasa * 40 + motion * 8 + flick + followers() * 5) * (0.4 + 0.6 * stage.water.breath),
      a: 0.5 + glow() * 0.5,
      tint: glow() < 0.3 ? "rose" : "ember",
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
    fx.flash(cx, cy, 50, 0.6, msg === WORDS.death.short ? "spark" : "ember", 0.9);
    fx.burst(cx, cy, msg === WORDS.death.short ? PAL.sparkLight : PAL.emberLight, 12, 70, 120);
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
    updateMovers(stage, dt, player);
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
    const pressed = input.pressed("dash");
    const booting = notebook.isBooting();
    // al lado de una laptop, o quieto junto a un cartel ya leído, la luz va para ellos
    const reads = () => player.grounded && input.moveX() === 0 && repeat(stage.cast, stage.hero, storySoFar());
    const light = pressed && !booting && !notebook.charge(stage, player) && !reads();
    if (light && !canDash() && pulseT <= 0) pulse();

    const wind = windFor(stage.gadgets, stage.grid, player);
    const soak = soakOf(stage.water, player);
    windNow = wind.windUp || wind.windX ? 1 : 0;
    const moveX = booting ? 0 : input.moveX();
    const events = stepPlayer(
      player,
      {
        ...wind,
        wet: soak.wet,
        pour: soak.pour,
        moveX,
        up: input.held("up"),
        down: input.held("down"),
        jump: input.held("jump"),
        jumpPressed: input.pressed("jump") && !booting,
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
    lifeFound += playStage(stage, player, dt, strong, fx, audio, say);
    for (const e of stepNature(stage, player, events, moveX, mood.calm, shineOf(feet(), glow(), strong), dt)) {
      natureFeedback(e, stage.theme, t);
      if (e.type === "slip") slipT += dt;
      if (e.type === "yield") notebook.note("m:branch");
    }
    if (slipT > 0.5 && !slipTold) {
      slipTold = true;
      say(WORDS.play.slick);
    }
    stepCharacters(dt);
    notebook.step(stage, player, mood, dt);
    if (stage.giant && stage.chase?.gone) notebook.note("m:giant");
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
    const shot = playRigs(stage, player, fx, audio);
    if (playStreet(stage, player, dt, fx, audio) || shot) {
      brasa = Math.min(1, brasa + 0.12);
      look.sx = 0.75;
      look.sy = 1.3;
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
        lowT = 0.7;
        audio.low();
        fx.haptic(6);
      }
    }
    if (brasa <= 0) {
      brasa = 0;
      die(WORDS.death.dark);
      return;
    }

    for (const id of updateCrystals(stage, liveLights(), dt)) {
      const c = stage.crystals.find((item) => item.id === id);
      if (c) fx.burst(c.x + c.w / 2, c.y + 2, PAL.sparkLight, 4, 30, 30);
      audio.crystal();
    }

    if (touchesHazard(stage.grid, player) || touchesFoe(stage.foes, player) || touchesLaser(stage.devices.lasers, stage.t, player) || touchesSentinel(stage.sentinels, player)) {
      die(WORDS.death.short);
      return;
    }
    const sunk = waterPlay.step(stage, player, dt);
    if (sunk) {
      die(sunk);
      return;
    }
    if (stage.giant ? touchesGiant(stage.giant, stage.chase, player) || touchesFist(stage.fists, player) : caught(stage.chase, player)) {
      die(stage.giant ? WORDS.death.giant : WORDS.death.fire);
      return;
    }
    if (player.y > stage.pxH + 16) {
      die(WORDS.death.fall);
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
        // un farol callado también calla el consejo anterior
        else hintText = "";
      }
    });
    stage.sparks.forEach((s) => {
      if (s.taken) return;
      if (!s.noticed && !s.had && Math.hypot(f.x - s.x, f.y - s.y) < CALLS) {
        s.noticed = true;
        audio.notice();
      }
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
      if (!HUSHED.has(l.kind)) audio.bloom();
      if (l.kind === "mouse" || l.kind === "snail" || l.kind === "moth") fx.haptic(5);
    }

    const gx = player.x + HERO_W / 2 - stage.goal.x;
    const gy = player.y + HERO_H / 2 - stage.goal.y;
    if (goalAwake(stage) && gx * gx + gy * gy < 12 * 12) {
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
    // el nivel que sigue se prepara ahora, con la pantalla quieta
    const after = LEVELS[stage.index + 1];
    if (after && !trial) window.setTimeout(() => stageArt(after), 350);
    const next = cutAfter();
    if (!next) mode = "win";
    else if (next === "sky") watch({ kind: "finale", ending: endingFor(save.freed, allFlies()) });
    else watch({ kind: "cut", id: next });
  }

  /** Escena que sigue a este nivel, si es el último de su capítulo. */
  function cutAfter(): CutId | null {
    const chapter = stage.def.chapter ?? 0;
    return !trial && LEVELS[stage.index + 1]?.chapter !== chapter ? cutAfterChapter(chapter) : null;
  }

  function keepRecord() {
    const rec = save.levels[stage.index];
    if (rec.bestAttempts === null || attempts < rec.bestAttempts) rec.bestAttempts = attempts;
    if (rec.bestTime === null || levelTime < rec.bestTime) rec.bestTime = levelTime;
    stage.sparks.forEach((s, i) => {
      if (s.taken) rec.sparks |= 1 << i;
    });
    rec.life = Math.max(rec.life, lifeFound);
    // vale lo que pasó la última vez: volver a jugar el escape cambia lo que sigue
    if (stage.cast.cage) save.freed = stage.cast.freed;
    save.unlocked = Math.max(save.unlocked, Math.min(LEVELS.length, stage.index + 2));
    persist();
  }

  // ---------- Historia ----------

  const theater = createTheater({
    audio,
    firstLevel: () => loadLevel(0),
    nextLevel: () => loadLevel(stage.index + 1),
    title: () => go("title"),
    // ?libre=1 o 0 muestra una u otra caída sin tocar la partida
    freed: () => (query.has("libre") ? query.get("libre") === "1" : save.freed),
    touch: isTouch,
    remembered(n) {
      save.watched = [...new Set([...save.watched, n])];
      persist();
    },
    leaveMemory: () => (query.has("memoria") ? go("title") : (mode = "log")),
    seen(e) {
      if (!save.endings.includes(e)) save.endings.push(e);
      persist();
    },
    stats: (e) => [put(WORDS.story.ending, { nombre: ENDINGS[e].name }), put(WORDS.story.totals, { luces: `${flies()}/${ALL_FLIES}`, vida: save.levels.reduce((n, l) => n + l.life, 0), carteles: `${save.notes.length}/${ALL_NOTES}` })],
  });

  function watch(show: Parameters<typeof theater.open>[0]) {
    theater.open(show);
    mode = "show";
  }

  /** Luciérnagas de la campaña, contando las que ya tiene en este nivel. */
  const flies = () => save.levels.slice(0, LAST_LEVEL + 1).reduce((n, l, i) => n + countBits(l.sparks | (i === stage.index && !trial ? takenBits() : 0)), 0);
  const takenBits = () => stage.sparks.reduce((bits, s, i) => bits | (s.taken ? 1 << i : 0), 0);
  const allFlies = () => flies() >= ALL_FLIES;
  const storySoFar = (): Story => (trial ? { flies: followers(), allFlies: 3, notes: stage.cast.spots.filter((s) => s.kind === "note" && s.done).length, freed: false, rehearsal: true } : { flies: flies(), allFlies: ALL_FLIES, notes: save.notes.length, freed: save.freed, rehearsal: false });

  /** Los personajes: qué dicen, qué oyen y qué queda anotado. */
  function stepCharacters(dt: number) {
    const hero = { x: player.x + HERO_W / 2, y: player.y + HERO_H / 2 };
    for (const e of stepCast(stage.cast, { hero, story: storySoFar(), hush: introT > 0 || hintT > 0, front: stage.chase && !stage.giant ? stage.chase.x : null, clock: t, dt })) {
      castFeedback(e, fx, audio);
      if (e.type === "freed") notebook.note("m:rescue");
      if (e.type === "read" && !trial && !save.notes.includes(e.id)) {
        save.notes.push(e.id);
        persist();
      }
    }
  }

  // ---------- Bitácora ----------

  const notebook = createNotebook({
    save, fx, audio, persist, say,
    trial: trial !== null,
    open() {
      persist();
      openLog();
    },
  });

  /** Las cintas y los logros se pueden mirar también desde el inicio. */
  let logOverTitle = false;
  let logBack: Mode = "play";
  function openLog(only?: "tapes" | "achievements") {
    logOverTitle = only !== undefined;
    logBack = only ? mode : "play";
    logbook.open(only);
    mode = "log";
  }

  const logbook = createLogbook({
    save, sprites,
    touch: isTouch,
    here: () => ({ title: stage.def.name, rows: rowsHere(stage, lifeFound) }),
    tick() {
      audio.ui();
      fx.haptic(4);
    },
    remember: (n) => watch({ kind: "memory", n }),
    deck: {
      playing: audio.tapes.playing,
      play(id) {
        audio.tapes.play(id);
        save.tape = id;
        persist();
      },
    },
    close() {
      mode = logBack;
      audio.ui();
    },
  });

  /** En una prueba del editor no se gana nada. */
  const tracker = trial ? null : createTracker({ save, audio, persist, icon: (c, a, x, y) => drawIcon(c, a, x, y, sprites) });

  // ---------- Menús ----------

  const menus = createMenus({
    save, fx, audio, persist,
    trial: trial !== null,
    level: () => stage.index,
    near: () => save.near ?? isTouch(),
    play: loadLevel,
    intro() {
      watch({ kind: "intro" });
      audio.ui();
    },
    book(tab) {
      openLog(tab);
      audio.ui();
    },
    resume: () => (mode = "play"),
    go,
    wear,
    zoom() {
      resize();
      if (menus.fromPause()) snapCamera();
    },
    top: () => (sel = 0),
  });

  function openPause() {
    mode = "pause";
    sel = 0;
    audio.ui();
  }

  function wear(id: string) {
    save.skin = id;
    dressHero(sprites, wornSkin(save));
    persist();
    audio.chirp("happy");
  }

  function go(next: Mode) {
    if (next === "title") stage = createStage(LEVELS[0], 0, save.levels[0].sparks);
    if (next === "levels") menus.showChapter(mode !== "title" ? (stage.def.chapter ?? 0) : 0);
    mode = next;
    update();
    sel = 0;
    audio.ui();
  }

  function stepMenu(dt: number) {
    t += dt;
    fx.update(dt);
    if (mode === "win") winT += dt;
    if (mode !== "pause" && mode !== "win") {
      titleCamT += dt;
      updateMovers(stage, dt);
    }
    const items = menus.items(mode);
    const dy = (input.pressed("down") ? 1 : 0) - (input.pressed("up") ? 1 : 0);
    const dx = mode === "wardrobe" ? (input.pressed("right") ? 1 : 0) - (input.pressed("left") ? 1 : 0) : 0;
    if (dx || dy) {
      sel = mode === "wardrobe" ? moveInGrid(sel, dx, dy) : (sel + items.length + dy) % items.length;
      audio.ui();
      fx.haptic(4);
    }
    if (input.pressed("back")) {
      menus.back(mode as MenuMode);
      return;
    }
    if (mode === "win" && winT < 0.4) return;
    for (const tap of input.taps) {
      const hit = hits.find((h) => inRect(tap, h));
      if (hit) {
        sel = hit.index;
        if (hit.scroll) return audio.ui();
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
    if (!withHero) lights = lights.concat(titleLights(view, titleCamT, fx));
    wg.drawImage(lighting.render(lights, view.camX, view.camY, ambient(view.camY)), 0, 0);
    drawSceneGlow(view, stage);
    draw.drawMotes(view, stage.index, stage.theme.motes);
  }

  function render() {
    g.imageSmoothingEnabled = false;
    wg.imageSmoothingEnabled = false;
    pauseRect = null;
    hits = [];
    g.clearRect(0, 0, W, H);
    const playing = mode === "play" || mode === "pause" || (mode === "log" && !logOverTitle) || mode === "win";
    if (mode === "show") {
      input.setZones([], null);
      theater.draw(g, W, H, sprites);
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
      if (mode === "play" && opening?.running) drawTextCentered(g, isTouch() ? WORDS.play.skipTouch : WORDS.play.skip, W / 2, fit.bandY + fit.bandH - 10, PAL.stoneEdge);
      else if (mode === "play") renderPlayUi();
    } else {
      cam.x = Math.max(0, Math.min(stage.pxW - fit.viewW, (Math.sin(titleCamT * 0.05) * 0.5 + 0.5) * (stage.pxW - fit.viewW)));
      cam.y = Math.max(0, stage.pxH - fit.viewH);
      renderWorld(false);
      drawBand(g, W, fit);
    }
    renderMenus();
    if (mode === "log") logbook.draw(g, W, H);
    const touch = isTouch();
    if (mode === "play" && touch && !opening?.running) {
      const lay = touchLayout(W, H, 4, screen.width / fit.scale);
      input.setZones(lay.zones, lay.stickArea);
      drawTouch(g, lay, input.stick, input.held("jump"), input.held("dash"), lightReady());
    } else input.setZones([], null);
    present(true);
  }

  /** Primero el mundo, a su escala; encima, los menús a la suya. */
  function present(world = false) {
    tracker?.draw(g, W, H);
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
      brasa: glow(),
      dashReady: lightReady(),
      sparks: stage.sparks.map((s) => s.taken || s.had),
      time: levelTime,
    }, t);
    pauseRect = { ...pr, y: pr.y + fit.bandY };
    notebook.draw(g);
    if (hintT <= 0 && introT <= 0) drawTally(g, W / 2, 9, stage.repair, stage.hero, t);
    if (introT > 0) {
      const y = Math.round(fit.bandH * 0.36);
      if (introT > 0.15 || Math.floor(introT * 40) % 2) {
        if (chapterCard && stage.def.chapter) {
          drawTextCentered(g, chapterTitle(stage.def.chapter), W / 2, y - 26, PAL.ash, 1, PAL.void);
          drawTextCentered(g, chapterName(stage.def.chapter), W / 2, y - 18, PAL.gold, 1, PAL.void);
        }
        drawTextCentered(g, trial ? "Prueba (E vuelve al editor)" : put(WORDS.play.level, { n: stage.index + 1 }), W / 2, y, PAL.ember, 1, PAL.void);
        drawTextCentered(g, stage.def.name, W / 2, y + 10, PAL.emberHot, 2, PAL.void);
        if (stage.def.fresh) drawTextCentered(g, put(WORDS.play.learn, { idea: stage.def.fresh }), W / 2, y + 27, PAL.sparkLight, 1, PAL.void);
      }
    } else if (hintT > 0) drawHint(g, W, hintText, hintAlpha(hintT));
    if (deathT > 0 && deathMsg) drawTextCentered(g, deathMsg, W / 2, Math.round(fit.bandH * 0.42), PAL.emberLight, 1, PAL.void);
    g.restore();
  }

  function renderMenus() {
    const items = menus.items(mode);
    if (!items.length) return;
    hits = drawMenuScreen(g, {
      w: W, h: H, t, sel, mode: mode as MenuMode, items, touch: isTouch(), title: menus.levelsTitle(),
      skins: () => wardrobe(save),
      worn: () => wornSkin(save).id,
      result: () => ({
        level: stage.def.name, life: `${lifeFound}/${stage.lifeTotal}`, flies: `${stage.sparks.filter((s) => s.taken).length}/3`, time: formatTime(levelTime), gained,
      }),
    });
  }

  // ---------- Bucle ----------

  let acc = 0;
  let last = performance.now();
  let raf = 0;

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    acc += evenStep(Math.min(0.1, (now - last) / 1000));
    last = now;
    input.poll();
    let steps = 0;
    while (acc >= STEP && steps < 5) {
      if (mode === "play") stepPlay(STEP);
      else if (mode === "log") {
        if (logOverTitle) titleCamT += STEP;
        logbook.step(input, STEP);
      }
      else if (mode === "show") {
        t += STEP;
        theater.step(STEP, input.pressed("confirm") || input.pressed("jump") || input.taps.length > 0, input);
      }
      else stepMenu(STEP);
      tracker?.step(STEP);
      acc -= STEP;
      steps++;
      input.endFrame();
    }
    render();
    audio.scene({
      mode: mode === "show" ? theater.sound() : mode === "play" && opening?.running ? "story" : mode === "log" && logOverTitle ? "title" : mode,
      zone: stage.def.sound ?? stage.def.zone ?? 1,
      wind: windNow,
      light: glow(),
      awake: lifeFound / Math.max(1, stage.lifeTotal),
    });
  }

  const update = () => void (mode === "title" && takeUpdate(() => mode === "title"));
  function onVisibility() {
    if (document.hidden && mode === "play") openPause();
    audio.sleep(document.hidden);
    if (!document.hidden) update();
  }

  resize();
  const direct = Number(query.get("nivel"));
  if (trial) loadLevel(0);
  else if (direct >= 1 && direct <= LEVELS.length) loadLevel(direct - 1);
  const shortcut = shortcutIn(query, save.freed, allFlies);
  if (shortcut) watch(shortcut);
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
