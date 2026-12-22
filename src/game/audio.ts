import { unlockEngine, onEngine, setBus, duckMusic, getEngine } from "@/audio/engine";
import { sfx } from "@/audio/sfx";
import { createAmbience, type Zone } from "@/audio/ambience";
import { createMusic } from "@/audio/music";
import { CHAPTER_THEMES, type ThemeId } from "@/audio/themes";

/** Lo que el juego le cuenta al sonido en cada cuadro. */
export type SoundScene = { mode: string; chapter: number; wind: number };

const ZONES: Zone[] = ["city", "avenue", "subway", "greenhouse", "ascent"];

export function createAudio() {
  const music = createMusic();
  const amb = createAmbience();
  let musicOn = true;
  let sfxOn = true;
  let muted = false;
  const apply = () => {
    setBus("music", !muted && musicOn);
    setBus("amb", !muted && sfxOn);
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
  let lastMode = "";
  // ?tema=avenida_b toca solo ese tema, para escuchar y comparar versiones
  const solo = new URLSearchParams(location.search).get("tema") as ThemeId | null;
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
    /** Elige música y ambiente según el modo y el capítulo. Barato: solo actúa cuando algo cambia. */
    scene(s: SoundScene) {
      const ch = Math.max(1, Math.min(5, s.chapter || 1)) - 1;
      let theme: ThemeId = CHAPTER_THEMES[ch];
      let zone: Zone = ZONES[ch];
      if (s.mode === "title" || s.mode === "levels" || s.mode === "options" || s.mode === "story") {
        theme = "titulo";
        zone = "city";
      } else if (s.mode === "ending") {
        theme = "final";
        zone = "dawn";
      }
      if (solo) {
        theme = solo;
        zone = "silence";
      }
      music.play(theme);
      amb.set(zone);
      amb.wind(s.mode === "play" ? s.wind : 0);
      if (s.mode !== lastMode) {
        if (s.mode === "pause") duckMusic(0.35, 9999, musicOn && !muted);
        else if (lastMode === "pause") duckMusic(1, 0, musicOn && !muted);
        lastMode = s.mode;
      }
    },
    jump: play(sfx.jump),
    walljump: play(sfx.walljump),
    land: play((hard: boolean = false) => sfx.land(hard)),
    step: play(sfx.step),
    slide: play(sfx.slide),
    die: play(() => {
      sfx.die();
      duckMusic(0.3, 0.9, musicOn && !muted);
    }),
    respawn: play(sfx.respawn),
    check: play(sfx.check),
    win: play(() => {
      sfx.win();
      duckMusic(0.25, 2, musicOn && !muted);
    }),
    portal: play(sfx.portal),
    dash: play(sfx.dash),
    collect: play(sfx.collect),
    crystal: play(sfx.crystal),
    low: play(sfx.low),
    ui: play(sfx.ui),
    confirm: play(sfx.confirm),
    bloom: play(sfx.bloom),
    spring: play(sfx.spring),
    orb: play(sfx.orb),
    crumble: play(sfx.crumble),
    crumbleBack: play(sfx.crumbleBack),
    curtain: play(sfx.curtain),
    chapter: play(sfx.chapter),
  };
}

export type Sfx = ReturnType<typeof createAudio>;
