type AudioCtor = typeof AudioContext;

export type Sfx = {
  unlock: () => void;
  resume: () => void;
  setMuted: (muted: boolean) => void;
  jump: (double: boolean) => void;
  land: () => void;
  step: () => void;
  slide: () => void;
  die: () => void;
  check: () => void;
  win: () => void;
  portal: () => void;
  dash: () => void;
  collect: (n: number) => void;
  crystal: () => void;
  low: () => void;
  ui: () => void;
  bloom: () => void;
  spring: () => void;
  orb: () => void;
  crumble: (fall: boolean) => void;
  curtain: () => void;
};

export function createAudio(): Sfx {
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let sfx: GainNode | null = null;
  let music: GainNode | null = null;
  let droneOn = false;
  let muted = false;

  function unlock() {
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext;
    if (!AC) return;
    if (!ctx) {
      ctx = new AC({ latencyHint: "interactive" });
      master = ctx.createGain();
      sfx = ctx.createGain();
      music = ctx.createGain();
      sfx.gain.value = 0.85;
      music.gain.value = 0.14;
      sfx.connect(master);
      music.connect(master);
      master.connect(ctx.destination);
      master.gain.value = muted ? 0 : 0.72;
    }
    if (ctx.state === "suspended") void ctx.resume();
    if (!droneOn) {
      droneOn = true;
      startDrone();
    }
  }

  function startDrone() {
    if (!ctx || !music) return;
    const bus = ctx.createGain();
    bus.gain.value = 0.45;
    bus.connect(music);
    startMotif(bus);
    for (const freq of [73, 110, 146]) {
      const o = ctx.createOscillator();
      o.type = "sine";
      o.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.value = freq === 73 ? 0.5 : 0.18;
      o.connect(g);
      g.connect(bus);
      o.start();
    }
  }

  /** Motivo ambiental: notas sueltas de una escala pentatónica, como gotas de luz. */
  function startMotif(bus: GainNode) {
    const scale = [293.7, 329.6, 392, 440, 523.3, 587.3, 659.3];
    const tick = () => {
      if (!ctx) return;
      if (!muted && Math.random() < 0.75) {
        const f = scale[Math.floor(Math.random() * scale.length)];
        const t = ctx.currentTime;
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = "triangle";
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.22, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
        o.connect(g);
        g.connect(bus);
        o.start(t);
        o.stop(t + 1.5);
      }
      window.setTimeout(tick, 420 + Math.random() * 900);
    };
    tick();
  }

  function tone(freq: number, dur: number, type: OscillatorType, gain: number, slide = 0) {
    if (!ctx || !sfx || muted) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(Math.max(40, freq), t);
    if (slide) {
      o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
    }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(sfx);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  function noise(dur: number, gain: number, hp = 280) {
    if (!ctx || !sfx || muted) return;
    const n = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, n, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = hp;
    const g = ctx.createGain();
    g.gain.value = gain;
    src.connect(filter);
    filter.connect(g);
    g.connect(sfx);
    src.start();
  }

  return {
    unlock,
    resume() {
      if (ctx && ctx.state === "suspended") void ctx.resume();
    },
    setMuted(next) {
      muted = next;
      if (master && ctx) {
        master.gain.setTargetAtTime(next ? 0 : 0.72, ctx.currentTime, 0.03);
      }
    },
    jump(double) {
      if (double) {
        tone(540, 0.16, "triangle", 0.11, 260);
        tone(820, 0.12, "sine", 0.05, 180);
      } else {
        tone(230, 0.1, "square", 0.04, 140);
        tone(410, 0.14, "sine", 0.08, 200);
      }
    },
    land() {
      noise(0.07, 0.16, 180);
      tone(92, 0.09, "sine", 0.07);
    },
    step() {
      noise(0.028, 0.035 + Math.random() * 0.02, 500);
    },
    slide() {
      noise(0.045, 0.03, 700);
    },
    die() {
      tone(300, 0.32, "sawtooth", 0.05, -220);
      tone(130, 0.4, "sine", 0.08, -70);
    },
    check() {
      tone(523, 0.1, "sine", 0.06);
      tone(659, 0.14, "sine", 0.05);
      tone(784, 0.2, "sine", 0.045);
    },
    win() {
      [523, 659, 784, 1046].forEach((freq, i) => {
        window.setTimeout(() => tone(freq, 0.2, "sine", 0.07), i * 85);
      });
    },
    portal() {
      tone(860 + Math.random() * 40, 0.07, "sine", 0.028, 30);
    },
    dash() {
      noise(0.18, 0.12, 900);
      tone(180, 0.18, "square", 0.05, 520);
    },
    collect(n) {
      const base = [660, 784, 988][Math.min(2, n)];
      tone(base, 0.08, "square", 0.04);
      window.setTimeout(() => tone(base * 1.5, 0.16, "triangle", 0.06), 60);
    },
    crystal() {
      tone(1180 + Math.random() * 120, 0.12, "triangle", 0.025, -200);
    },
    low() {
      tone(98, 0.16, "sine", 0.09, -20);
    },
    ui() {
      tone(520, 0.05, "square", 0.03);
    },
    bloom() {
      const notes = [587.3, 659.3, 784, 880, 1046.5, 1174.7];
      tone(notes[Math.floor(Math.random() * notes.length)], 0.35, "triangle", 0.035);
    },
    spring() {
      tone(160, 0.22, "square", 0.05, 700);
      tone(420, 0.18, "triangle", 0.05, 500);
    },
    orb() {
      tone(988, 0.08, "triangle", 0.06);
      window.setTimeout(() => tone(1319, 0.14, "triangle", 0.05), 50);
      noise(0.06, 0.05, 2400);
    },
    crumble(fall) {
      if (fall) {
        noise(0.22, 0.14, 160);
        tone(70, 0.2, "sine", 0.08, -20);
      } else noise(0.12, 0.06, 600);
    },
    curtain() {
      noise(0.3, 0.07, 1400);
      tone(330, 0.25, "sine", 0.03, 220);
    },
  };
}
