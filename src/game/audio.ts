import { unlockEngine, onEngine, setBus, getEngine } from "@/audio/engine";
import { sfx } from "@/audio/sfx";
import { createAmbience, type Zone } from "@/audio/ambience";
import { createMusic } from "@/audio/music";
import { createManners, type Extra } from "@/audio/manners";
import { setChordSource } from "@/audio/synth";
import { songOf, type SongId } from "@/audio/songs";
import type { TapeSong } from "@/audio/tapes";
import { CHAPTER_THEMES, type ThemeId } from "@/audio/themes";

/** Lo que el juego le cuenta al sonido en cada cuadro. */
export type SoundScene = {
  mode: string;
  /** Zona del nivel, o la que se eligió para él (campaign.ts). */
  zone: number;
  wind: number;
  /** Luz que le queda al robot, 0 a 1. */
  light: number;
  /** Parte de la vida del nivel que ya despertó, 0 a 1. */
  awake: number;
};

/** Con menos luz que esta, la música se va tapando con el robot. */
const DIM_LIGHT = 0.5;
const PAUSE_OPENNESS = 0.3;
/** Cuando en una memoria lo que importa es el silencio. */
const HUSHED = 0.16;
/** Las escenas tienen su propia música, suene lo que suene en la laptop. */
const SCENES = /^(story|ending|cut:|memory:)/;

const ZONES: Zone[] = ["city", "avenue", "subway", "greenhouse", "ascent", "sky", "lab", "forest", "forest", "collapse", "sewer", "sewer", "sewer", "collapse", "avenue", "avenue", "greenhouse", "greenhouse", "ascent", "ascent"];
/** Lo que suena en cada escena de paso. */
const CUT_SOUND: Record<string, [ThemeId, Zone]> = { "cut:city": ["titulo", "sky"], "cut:forest": ["caida", "forest"], "cut:sky": ["ultimaLuz", "forest"] };

export function createAudio() {
  const music = createMusic();
  const amb = createAmbience();
  setChordSource(() => music.chord());
  let musicOn = true;
  let sfxOn = true;
  let ambOn = true;
  const manners = createManners();
  let muted = false;
  const apply = () => {
    setBus("music", !muted && musicOn);
    setBus("amb", !muted && sfxOn && ambOn);
    setBus("sfx", !muted && sfxOn);
  };
  onEngine(() => {
    apply();
    music.restart();
    amb.restart();
  });
  const play = <A extends unknown[]>(fn: (...a: A) => void) => (...a: A) => {
    if (!muted && sfxOn && getEngine()) fn(...a);
  };
  /** Sonido que acompaña: se puede apagar con Ambiente y nunca se amontona (audio/manners.ts). */
  const extra = <A extends unknown[]>(name: Extra, fn: (...a: A) => void) => (...a: A) => {
    if (!muted && sfxOn && ambOn && getEngine()) manners.let(name, () => fn(...a));
  };
  // ?tema=avenida toca solo ese tema, con todas sus capas; ?tema=cinta0a, una canción de una cinta
  const asked = new URLSearchParams(location.search).get("tema");
  const solo = asked && songOf(asked) ? (asked as SongId) : null;
  /** Lo que se dejó sonando en la laptop: reemplaza la música de los niveles y los menús. */
  let tape: TapeSong | null = null;
  return {
    unlock() {
      unlockEngine();
    },
    resume() {
      const e = getEngine();
      if (e && e.ctx.state === "suspended") void e.ctx.resume();
    },
    /** Con la pestaña oculta el audio se duerme; vuelve al volver. */
    sleep(hidden: boolean) {
      const e = getEngine();
      if (!e) return;
      if (hidden) void e.ctx.suspend();
      else void e.ctx.resume();
      music.pause(hidden);
    },
    setMuted(next: boolean) {
      muted = next;
      apply();
    },
    setMusic(on: boolean) {
      musicOn = on;
      apply();
    },
    setSfx(on: boolean) {
      sfxOn = on;
      apply();
    },
    /** Hojas, bichos, viento y lo demás que no hace falta para jugar. */
    setAmbient(on: boolean) {
      ambOn = on;
      apply();
    },
    /** Las cintas de la laptop. */
    tapes: {
      playing: () => tape,
      play: (id: TapeSong | null) => void (tape = id),
    },
    /** Elige música y ambiente según el modo y la zona. Barato: solo actúa cuando algo cambia. */
    scene(s: SoundScene) {
      manners.setStrict(s.mode === "play");
      const ch = Math.max(1, Math.min(ZONES.length, s.zone || 1)) - 1;
      let theme: SongId = CHAPTER_THEMES[ch];
      let zone: Zone = ZONES[ch];
      if (s.mode === "title" || s.mode === "levels" || s.mode === "options" || s.mode === "story") {
        theme = "titulo";
        zone = "city";
      } else if (s.mode === "ending") {
        theme = "final";
        zone = "dawn";
      } else if (CUT_SOUND[s.mode]) [theme, zone] = CUT_SOUND[s.mode];
      else if (s.mode.startsWith("memory:")) [theme, zone] = [s.mode.slice(7).replace("~", "") as ThemeId, "silence"];
      const byTape = tape !== null && !solo && !SCENES.test(s.mode);
      if (byTape) theme = tape!;
      if (solo) {
        theme = solo;
        zone = "silence";
      }
      music.play(theme);
      amb.set(zone);
      amb.wind(s.mode === "play" ? s.wind : 0);
      if (s.mode !== "play") amb.pour(0);
      const playing = theme !== "titulo" && theme !== "final" && theme !== "ultimaLuz" && !s.mode.startsWith("memory:") && !solo && !byTape;
      music.setLevel(!playing ? 2 : s.awake >= 0.7 ? 2 : s.awake >= 0.3 ? 1 : 0);
      if (s.mode === "pause" || (s.mode === "log" && !byTape)) music.setOpenness(PAUSE_OPENNESS);
      else if (s.mode === "play" && s.light < DIM_LIGHT) music.setOpenness(0.45 + (0.55 * s.light) / DIM_LIGHT);
      else music.setOpenness(s.mode.endsWith("~") ? HUSHED : 1);
    },
    jump: play(sfx.jump),
    walljump: play(sfx.walljump),
    land: play((hard: boolean = false) => sfx.land(hard)),
    step: play(sfx.step),
    slide: play(sfx.slide),
    die: play(() => {
      sfx.die();
      music.duck(0.3, 0.9);
    }),
    respawn: play(sfx.respawn),
    check: play(sfx.check),
    win: play(() => {
      sfx.win();
      music.duck(0.25, 2);
    }),
    portal: play(sfx.portal),
    dash: play(sfx.dash),
    pulse: play(sfx.pulse),
    collect: play(sfx.collect),
    crystal: extra("crystal", sfx.crystal),
    low: play(sfx.low),
    ui: play(sfx.ui),
    confirm: play(sfx.confirm),
    bloom: extra("bloom", sfx.bloom),
    spring: play(sfx.spring),
    orb: play(sfx.orb),
    crumble: play(sfx.crumble),
    crumbleBack: play(sfx.crumbleBack),
    awning: play(sfx.awning),
    curtain: play(sfx.curtain),
    chapter: play(sfx.chapter),
    tube: play(sfx.tube),
    crack: play(sfx.crack),
    glass: play(sfx.glass),
    switch: play(sfx.switch),
    gate: play(sfx.gate),
    wake: play(sfx.wake),
    blast: play(sfx.blast),
    stomp: play(sfx.stomp),
    roar: play(sfx.roar),
    chirp: extra("chirp", sfx.chirp),
    babble: play(sfx.babble),
    rustle: extra("rustle", sfx.rustle),
    creak: extra("creak", sfx.creak),
    chime: extra("chime", sfx.chime),
    flutter: extra("flutter", sfx.flutter),
    clink: extra("clink", sfx.clink),
    slip: play(sfx.slip),
    tick: play(sfx.tick),
    splash: play(sfx.splash),
    wade: extra("wade", sfx.wade),
    drain: play(sfx.drain),
    pour: (amount: number) => amb.pour(amount),
    zap: extra("zap", sfx.zap),
    clang: extra("clang", sfx.clang),
    snap: play(sfx.snap),
    hatch: play(sfx.hatch),
    spill: play(sfx.spill),
    skitter: play(sfx.skitter),
    knock: play(sfx.knock),
    siren: play(sfx.siren),
    allClear: play(sfx.allClear),
    key: play(sfx.key),
    bell: play(sfx.bell),
    planes: play(sfx.planes),
    punch: play(sfx.punch),
    leave: play(sfx.leave),
    /** Pistas: una luciérnaga cerca y el pitido de una memoria. No esperan turno. */
    notice: play(() => sfx.chirp("curious")),
    ping: play(sfx.chime),
  };
}

export type Sfx = ReturnType<typeof createAudio>;
