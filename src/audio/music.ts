import { getEngine } from "@/audio/engine";
import { tone, noise } from "@/audio/synth";
import { THEMES, type Theme, type ThemeId } from "@/audio/themes";

/**
 * Música: si hay un archivo para el tema (en public/music) lo toca en bucle; si no, toca el tema
 * chiptune escrito en themes.ts con un secuenciador que agenda notas un poco por adelantado.
 */
// Para usar música propia: poné el archivo en public/music y agregalo acá, por ejemplo
// despertar: "music/despertar.mp3". Si falta o no carga, suena el tema chiptune.
const FILES: Partial<Record<ThemeId, string>> = {};

const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

function note(t: Theme, chordDeg: number, deg: number, octave: number) {
  const d = chordDeg + deg;
  const len = t.scale.length;
  const o = Math.floor(d / len);
  const s = t.scale[((d % len) + len) % len];
  return midi(t.root + s + 12 * (o + octave));
}

export function createMusic() {
  let current: ThemeId | null = null;
  let timer = 0;
  let step = 0;
  let nextT = 0;
  let el: HTMLAudioElement | null = null;

  function stopAll() {
    if (timer) window.clearInterval(timer);
    timer = 0;
    if (el) {
      const old = el;
      el = null;
      const fade = window.setInterval(() => {
        old.volume = Math.max(0, old.volume - 0.08);
        if (old.volume <= 0) {
          window.clearInterval(fade);
          old.pause();
        }
      }, 60);
    }
  }

  function playSequenced(id: ThemeId) {
    const e = getEngine();
    if (!e) return;
    const t = THEMES[id];
    const eighth = 60 / t.bpm / 2;
    step = 0;
    nextT = e.ctx.currentTime + 0.6;
    const bars = t.lead.length;
    const total = bars * 8 * 3; // A, A con eco arriba, B sin melodía
    timer = window.setInterval(() => {
      const now = e.ctx.currentTime;
      while (nextT < now + 0.25) {
        const at = nextT - now;
        const i = step % total;
        const section = Math.floor(i / (bars * 8));
        const bar = Math.floor((i % (bars * 8)) / 8);
        const k = i % 8;
        const chord = t.chords[bar % t.chords.length];
        if (k === 0 && t.pad) {
          for (const deg of [0, 2, 4]) tone(note(t, chord, deg, 0), eighth * 8.4, { type: "triangle", gain: t.pad * 2.5, attack: eighth * 2.5, bus: "music", filter: 1400 });
        }
        const b = t.bass[k];
        if (b >= 0) tone(note(t, chord, b, -1), eighth * 1.6, { type: "triangle", gain: 0.3, at, bus: "music" });
        const a = t.arp[k];
        if (a >= 0) tone(note(t, chord, a, 0), eighth * 0.9, { type: t.arpWave, gain: t.arpWave === "triangle" ? 0.12 : 0.045, at, bus: "music", filter: 2400 });
        if (section < 2) {
          const l = t.lead[bar][k];
          if (l >= 0) {
            let len = 1;
            while (k + len < 8 && t.lead[bar][k + len] === -1) len++;
            tone(note(t, 0, l, (t.leadOctave ?? 0) + (section === 1 ? 1 : 0)), eighth * Math.min(len, 4) * 0.95, {
              type: t.leadWave, gain: t.leadWave === "square" ? 0.08 : 0.18, at, bus: "music", vibrato: 0.006, filter: 3200, echo: 0.35, attack: 0.015,
            });
          }
        }
        if (t.drums && section > 0) {
          if (k % 4 === 0) tone(110, 0.09, { type: "sine", gain: 0.28, slide: -60, at, bus: "music" });
          if (k % 4 === 2) noise(0.06, { gain: 0.1, freq: 1800, at, bus: "music" });
          if (k % 2 === 1) noise(0.02, { gain: 0.04, freq: 6000, at, bus: "music" });
        }
        nextT += eighth * (k % 2 === 1 ? 1 - (t.swing ?? 0) : 1 + (t.swing ?? 0));
        step++;
      }
    }, 60);
  }

  function playFile(id: ThemeId, url: string) {
    const e = getEngine();
    if (!e) return;
    const a = new Audio(url);
    a.loop = true;
    a.crossOrigin = "anonymous";
    a.volume = 1;
    try {
      e.ctx.createMediaElementSource(a).connect(e.music);
    } catch {
      /* algunos navegadores no dejan reconectar; suena directo */
    }
    a.play().catch(() => {
      if (current === id && el === a) {
        el = null;
        playSequenced(id);
      }
    });
    a.onerror = () => {
      if (current === id && el === a) {
        el = null;
        playSequenced(id);
      }
    };
    el = a;
  }

  return {
    play(id: ThemeId | null) {
      if (id === current) return;
      current = id;
      stopAll();
      if (!id || !getEngine()) return;
      const url = FILES[id];
      if (url) playFile(id, url);
      else playSequenced(id);
    },
    restart() {
      const id = current;
      current = null;
      this.play(id);
    },
    pause(paused: boolean) {
      if (el) {
        if (paused) el.pause();
        else void el.play().catch(() => {});
      }
    },
  };
}
