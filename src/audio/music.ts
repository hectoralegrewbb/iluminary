import { ChipPlayer } from "@/audio/chipPlayer";
import { compileSong, type CompiledSong } from "@/audio/chipSong";
import { getEngine, type Engine } from "@/audio/engine";
import { isTapeSong, songOf, type SongId } from "@/audio/songs";
import type { ThemeId } from "@/audio/themes";

/**
 * Música: elige el tema, funde uno en otro, abre capas y la tapa cuando baja la luz del robot.
 * Si hay un archivo para el tema (en public/music) suena ese; si no, la partitura de themes.ts.
 */
// Para usar música propia: poné el archivo en public/music y agregalo acá, por ejemplo
// despertar: "music/despertar.mp3". Si falta o no carga, suena el tema chiptune.
const FILES: Partial<Record<ThemeId, string>> = {};

const TICK_MS = 90;
const LOOK_AHEAD = 0.32;
const OPEN_HZ = 18000;
const CLOSED_HZ = 420;

type Chain = { ducker: GainNode; muffler: BiquadFilterNode };

export function createMusic() {
  let current: SongId | null = null;
  let level = 0;
  let openness = 1;
  let timer = 0;
  let player: ChipPlayer | null = null;
  let el: HTMLAudioElement | null = null;
  let chain: Chain | null = null;
  const compiled = new Map<SongId, CompiledSong>();
  /** Dónde quedó cada tema, para no volver siempre al comienzo. */
  const positions = new Map<SongId, number>();

  function songFor(id: SongId) {
    const song = songOf(id)!;
    const ready = compiled.get(id) ?? compileSong(song, id);
    compiled.set(id, ready);
    return { song, ready };
  }

  function input(e: Engine): Chain {
    if (chain) return chain;
    const ducker = e.ctx.createGain();
    const muffler = e.ctx.createBiquadFilter();
    muffler.type = "lowpass";
    muffler.frequency.value = OPEN_HZ;
    ducker.connect(muffler);
    muffler.connect(e.music);
    chain = { ducker, muffler };
    return chain;
  }

  function fadeFile(old: HTMLAudioElement) {
    const fade = window.setInterval(() => {
      old.volume = Math.max(0, old.volume - 0.08);
      if (old.volume <= 0) {
        window.clearInterval(fade);
        old.pause();
      }
    }, 60);
  }

  function stopAll(fade = 1.4) {
    if (timer) window.clearInterval(timer);
    timer = 0;
    // una cinta, o un tema que se toca una sola vez, empieza siempre por el principio
    if (player && current && !isTapeSong(current) && !songOf(current)?.once) positions.set(current, player.chunk);
    player?.stop(fade);
    player = null;
    if (el) fadeFile(el);
    el = null;
  }

  function tick() {
    const e = getEngine();
    if (e && player && e.ctx.state !== "suspended") player.schedule(e.ctx.currentTime + LOOK_AHEAD);
  }

  function playSequenced(id: SongId) {
    const e = getEngine();
    if (!e) return;
    const { song, ready } = songFor(id);
    player = new ChipPlayer(e, song, ready, input(e).ducker, level);
    const last = positions.get(id);
    if (last !== undefined) player.chunk = ready.sectionChunks.find((start) => start > last) ?? ready.loopChunk;
    player.start(e.ctx.currentTime + 0.5);
    tick();
    timer = window.setInterval(tick, TICK_MS);
  }

  function playFile(id: SongId, url: string) {
    const e = getEngine();
    if (!e) return;
    const a = new Audio(url);
    a.loop = true;
    a.crossOrigin = "anonymous";
    a.volume = 1;
    try {
      e.ctx.createMediaElementSource(a).connect(input(e).ducker);
    } catch {
      /* algunos navegadores no dejan reconectar; suena directo */
    }
    const fallback = () => {
      if (current !== id || el !== a) return;
      el = null;
      playSequenced(id);
    };
    a.play().catch(fallback);
    a.onerror = fallback;
    el = a;
  }

  return {
    play(id: SongId | null) {
      if (id === current) return;
      stopAll();
      current = id;
      if (!id || !getEngine()) return;
      const url = (FILES as Partial<Record<SongId, string>>)[id];
      if (url) playFile(id, url);
      else playSequenced(id);
    },
    restart() {
      const id = current;
      current = null;
      this.play(id);
    },
    pause(paused: boolean) {
      if (!el) return;
      if (paused) el.pause();
      else void el.play().catch(() => {});
    },
    /** 0 lo básico, 1 segunda voz, 2 todo. */
    setLevel(next: number) {
      if (next === level) return;
      level = next;
      player?.setLevel(next, 2.5);
    },
    /** 1 abierta, 0 como detrás de una puerta. */
    setOpenness(next: number) {
      const e = getEngine();
      if (!e || Math.abs(next - openness) < 0.03) return;
      openness = next;
      const hz = next >= 1 ? OPEN_HZ : CLOSED_HZ * Math.pow(OPEN_HZ / CLOSED_HZ, Math.max(0, next));
      input(e).muffler.frequency.setTargetAtTime(hz, e.ctx.currentTime, 0.15);
    },
    /** Baja un momento (al morir, al ganar) y vuelve sola. */
    duck(amount: number, seconds: number) {
      const e = getEngine();
      if (!e) return;
      const now = e.ctx.currentTime;
      const g = input(e).ducker.gain;
      g.cancelScheduledValues(now);
      g.setTargetAtTime(amount, now, 0.03);
      g.setTargetAtTime(1, now + seconds, 0.4);
    },
    /** Notas del acorde que suena (0 a 11), para que los efectos caigan afinados. */
    chord(): number[] | null {
      const e = getEngine();
      const c = e && player ? player.chordAt(e.ctx.currentTime) : null;
      return c ? c.shape.map((semis) => (c.root + semis) % 12) : null;
    },
  };
}
