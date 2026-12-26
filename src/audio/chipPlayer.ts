// Toca una cancion compilada. Cada voz es UN oscilador fijo que cambia de nota (como el chip de una
// consola): no crea nodos por nota, asi que no gasta memoria ni procesador en el celular.
import { midiToHz, type Chord, type CompiledSong, type EnvelopeName, type EnvelopeShape, type HitEvent, type NoteEvent, type Song, type VoiceSpec } from "@/audio/chipSong";
import { setWave, type Engine } from "@/audio/engine";

// ataque, caida, sostén (0..1) y cola, en segundos
const envelopes: Record<EnvelopeName, EnvelopeShape> = {
  pluck: { attack: 0.004, decay: 0.09, sustain: 0.12, release: 0.05 },
  short: { attack: 0.003, decay: 0.035, sustain: 0, release: 0.02 },
  hold: { attack: 0.006, decay: 0.12, sustain: 0.62, release: 0.035 },
  soft: { attack: 0.03, decay: 0.3, sustain: 0.7, release: 0.12 },
  bell: { attack: 0.003, decay: 0.3, sustain: 0.04, release: 0.22 },
  pad: { attack: 0.35, decay: 0.8, sustain: 0.8, release: 0.45 },
};

type Drum = { duration: number; volume: number; tone?: [number, number]; toneVolume?: number; noise?: "body" | "air"; filter?: number; q?: number };
type Channel = { filter: BiquadFilterNode; gain: GainNode };
type Voice = { spec: VoiceSpec; volume: number; oscillator: OscillatorNode; envelope: GainNode; layer: GainNode; shape: EnvelopeShape; wobble?: GainNode; /** los que siguen la nota: cada uno con su proporcion */ followers: { frequency: AudioParam; ratio: number }[]; sweep?: AudioParam; bell?: GainNode };

const drumLanes: Record<string, Drum> = {
  k: { tone: [150, 46], duration: 0.1, volume: 0.95 },
  t: { tone: [210, 90], duration: 0.12, volume: 0.7 },
  s: { noise: "body", filter: 1900, q: 0.6, duration: 0.075, volume: 0.62, tone: [230, 150], toneVolume: 0.35 },
  c: { noise: "body", filter: 1300, q: 1.8, duration: 0.05, volume: 0.6 },
  h: { noise: "air", filter: 8200, duration: 0.018, volume: 0.24 },
  o: { noise: "air", filter: 7000, duration: 0.09, volume: 0.24 },
  r: { noise: "body", filter: 2900, q: 9, duration: 0.02, volume: 1 },
  a: { noise: "body", filter: 4300, q: 12, duration: 0.09, volume: 1.1 },
  // electronica: bombo largo, palmas y chasquido
  K: { tone: [175, 44], duration: 0.13, volume: 1.15 },
  p: { noise: "body", filter: 1500, q: 0.9, duration: 0.085, volume: 0.75 },
  z: { noise: "air", filter: 3200, duration: 0.008, volume: 0.42 },
  // destruccion: estruendo y chapa que se retuerce
  b: { tone: [84, 27], duration: 0.42, volume: 1.2, noise: "body", filter: 180, q: 0.5 },
  m: { noise: "body", filter: 520, q: 22, duration: 0.3, volume: 2.2 },
};

const OPEN_HZ = 17000;
const openHz = (k: number) => 220 * Math.pow(OPEN_HZ / 220, Math.max(0, Math.min(1, k)));

const rooms = new Map<string, AudioBuffer>();
/** Cola de una sala: ruido que se apaga y se oscurece. Corta: en el celular cada segundo cuesta. */
function roomBuffer(ctx: BaseAudioContext, seconds: number) {
  const key = `${seconds}:${ctx.sampleRate}`;
  const ready = rooms.get(key);
  if (ready) return ready;
  const n = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buffer.getChannelData(ch);
    let low = 0;
    for (let i = 0; i < n; i++) {
      const k = i / n;
      low += (Math.random() * 2 - 1 - low) * (0.6 * Math.exp(-k * 2.6) + 0.05);
      d[i] = low * Math.exp(-k * 5.5) * Math.min(1, i / (ctx.sampleRate * 0.015));
    }
  }
  rooms.set(key, buffer);
  return buffer;
}

/** Curva de saturacion suave. */
function dirtCurve(amount: number) {
  const curve = new Float32Array(1024);
  const k = 1 + amount * 24;
  for (let i = 0; i < curve.length; i++) curve[i] = Math.tanh(((i / 511.5) - 1) * k) / Math.tanh(k);
  return curve;
}

export class ChipPlayer {
  rate = 1;
  chunk = 0;
  /** cuando termina un tema de una sola vez */
  endsAt = 0;
  private readonly context: AudioContext;
  private stopped = false;
  private nextTime = 0;
  private chordLog: { time: number; chord: Chord }[] = [];
  private readonly sources: AudioScheduledSourceNode[] = [];
  private readonly output: GainNode;
  /** Donde salen las voces: el filtro de la cancion, si lo hay. */
  private readonly synths: AudioNode;
  private readonly fader: GainNode;
  /** Filtro de toda la cancion, para las secciones con open. */
  private readonly gate: BiquadFilterNode | null = null;
  private readonly ducked: GainNode;
  private readonly room: GainNode | null = null;
  private readonly echo: GainNode;
  private readonly voices: Record<string, Voice>;
  private readonly drumBus: GainNode;
  private readonly channels: { body: Channel; air: Channel };
  private readonly thump: { oscillator: OscillatorNode; gain: GainNode };

  // target: nodo donde sale. level: capa inicial (0 = solo lo basico).
  constructor(
    private readonly engine: Engine,
    private readonly song: Song,
    private readonly compiled: CompiledSong,
    target: AudioNode,
    private level = 0,
  ) {
    this.context = engine.ctx;
    this.output = this.context.createGain();
    this.output.gain.value = song.gain ?? 1;
    this.fader = this.context.createGain();
    this.output.connect(this.fader).connect(target);
    this.synths = this.output;
    if (compiled.chunks.some((c) => c.open)) {
      this.gate = this.context.createBiquadFilter();
      this.gate.type = "lowpass";
      this.gate.frequency.value = OPEN_HZ;
      this.gate.connect(this.output);
      this.synths = this.gate;
    }
    this.ducked = this.context.createGain();
    this.ducked.connect(this.synths);
    if (song.hall) this.room = this.buildRoom(song.hall);
    this.echo = this.buildEcho();
    this.voices = Object.fromEntries(Object.entries(song.voices).map(([id, spec]) => [id, this.buildVoice(spec, song.mix?.[id] ?? 1)]));
    this.drumBus = this.context.createGain();
    this.drumBus.gain.value = song.drumVolume ?? 0.5;
    this.drumBus.connect(this.output);
    this.channels = { body: this.noiseChannel(engine.noiseCrunch, "bandpass"), air: this.noiseChannel(engine.noiseWhite, "highpass") };
    this.thump = this.buildThump();
  }

  private get stepSeconds() {
    return 60 / this.song.bpm / 4 / this.rate;
  }

  private source<N extends AudioScheduledSourceNode>(node: N): N {
    this.sources.push(node);
    return node;
  }

  private buildRoom(seconds: number) {
    const send = this.context.createGain();
    const room = this.context.createConvolver();
    room.buffer = roomBuffer(this.context, seconds);
    send.connect(room).connect(this.output);
    return send;
  }

  private buildEcho() {
    const { context } = this;
    const echo = context.createGain();
    const delay = context.createDelay(1.5);
    delay.delayTime.value = Math.min(1.4, (this.song.echoSteps || 3) * this.stepSeconds);
    const dull = context.createBiquadFilter();
    dull.type = "lowpass";
    dull.frequency.value = 2600;
    const feedback = context.createGain();
    feedback.gain.value = this.song.echoFeedback ?? 0.32;
    echo.connect(delay).connect(dull).connect(this.output);
    dull.connect(feedback).connect(delay);
    return echo;
  }

  private isOpen(spec: VoiceSpec) {
    return this.level >= (spec.at ?? 0);
  }

  private buildVoice(spec: VoiceSpec, trim: number): Voice {
    const { context, engine } = this;
    const oscillator = this.source(context.createOscillator());
    setWave(engine, oscillator, spec.wave ?? "p25");
    const envelope = context.createGain();
    envelope.gain.value = 0;
    const layer = context.createGain();
    layer.gain.value = this.isOpen(spec) ? 1 : 0;
    oscillator.connect(envelope);
    const followers: Voice["followers"] = [{ frequency: oscillator.frequency, ratio: 1 }];
    const extra = (ratio: number, cents: number, pan: number, volume: number, wave = spec.wave ?? "p25") => {
      const osc = this.source(context.createOscillator());
      setWave(engine, osc, wave);
      osc.detune.value = cents;
      const g = context.createGain();
      g.gain.value = volume;
      osc.connect(g);
      if (pan && context.createStereoPanner) {
        const side = context.createStereoPanner();
        side.pan.value = pan;
        g.connect(side).connect(envelope);
      } else g.connect(envelope);
      followers.push({ frequency: osc.frequency, ratio });
      osc.start();
    };
    if (spec.wide) for (const s of [-1, 1]) extra(1, s * spec.wide, s * 0.8, 0.75);
    if (spec.sub) extra(0.5, 0, 0, spec.sub, "triangle");
    let bell: GainNode | undefined;
    if (spec.fm) {
      const mod = this.source(context.createOscillator());
      bell = context.createGain();
      bell.gain.value = 0;
      mod.connect(bell).connect(oscillator.frequency);
      followers.push({ frequency: mod.frequency, ratio: spec.fm.ratio });
      mod.start();
    }
    let last: AudioNode = envelope;
    if (spec.dirt) {
      const shaper = context.createWaveShaper();
      shaper.curve = dirtCurve(spec.dirt);
      // satura igual a cualquier volumen: entra normalizado y sale como estaba
      const level = Math.max(0.01, (spec.volume ?? 0.2) * trim);
      const drive = context.createGain();
      drive.gain.value = 1 / level;
      last.connect(drive).connect(shaper);
      last = this.mixer(level, context.createGain());
      shaper.connect(last);
    }
    let sweep: AudioParam | undefined;
    if (spec.sweep) {
      const filter = context.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = spec.sweep.to;
      filter.Q.value = spec.sweep.q ?? 1;
      sweep = filter.frequency;
      last = last.connect(filter);
    } else if (spec.filter) {
      const filter = context.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = spec.filter;
      last = last.connect(filter);
    }
    last = last.connect(layer);
    if (spec.pan && context.createStereoPanner) {
      const panner = context.createStereoPanner();
      panner.pan.value = spec.pan;
      last = last.connect(panner);
    }
    if (spec.duck) {
      last.connect(this.mixer(spec.duck, this.ducked));
      last.connect(this.mixer(1 - spec.duck, this.synths));
    } else last.connect(this.synths);
    if (spec.hall && this.room) last.connect(this.mixer(spec.hall, this.room));
    if (spec.echo) {
      const send = context.createGain();
      send.gain.value = spec.echo;
      last.connect(send).connect(this.echo);
    }
    const voice: Voice = { followers, sweep, bell, spec, volume: (spec.volume ?? 0.2) * trim, oscillator, envelope, layer, shape: { ...envelopes[spec.env || "hold"], ...spec.shape } };
    if (spec.vibrato) {
      const wobble = this.source(context.createOscillator());
      wobble.frequency.value = 5.6;
      voice.wobble = context.createGain();
      voice.wobble.gain.value = 0;
      wobble.connect(voice.wobble).connect(oscillator.detune);
      wobble.start();
    }
    oscillator.start();
    return voice;
  }

  private mixer(volume: number, to: AudioNode) {
    const g = this.context.createGain();
    g.gain.value = volume;
    g.connect(to);
    return g;
  }

  private noiseChannel(buffer: AudioBuffer, type: BiquadFilterType): Channel {
    const source = this.source(this.context.createBufferSource());
    source.buffer = buffer;
    source.loop = true;
    const filter = this.context.createBiquadFilter();
    filter.type = type;
    const gain = this.context.createGain();
    gain.gain.value = 0;
    source.connect(filter).connect(gain).connect(this.drumBus);
    source.start(0, Math.random());
    return { filter, gain };
  }

  private buildThump() {
    const oscillator = this.source(this.context.createOscillator());
    oscillator.type = "triangle";
    const gain = this.context.createGain();
    gain.gain.value = 0;
    oscillator.connect(gain).connect(this.drumBus);
    oscillator.start();
    return { oscillator, gain };
  }

  start(at = this.context.currentTime + 0.06) {
    this.nextTime = at;
    return this;
  }

  // Agenda todo lo que suena antes de "until". Se llama cada tanto desde MusicDirector.
  schedule(until: number) {
    while (!this.stopped && this.nextTime < until) {
      if (this.nextTime < this.context.currentTime - 0.05) this.nextTime = this.context.currentTime + 0.02; // volvio de una pausa larga
      const chunk = this.compiled.chunks[this.chunk];
      const step = this.stepSeconds;
      const time = (at: number) => this.nextTime + this.swing(at) * step;
      if (this.gate && chunk.open) {
        this.gate.frequency.setValueAtTime(openHz(chunk.open[0]), this.nextTime);
        this.gate.frequency.exponentialRampToValueAtTime(openHz(chunk.open[1]), this.nextTime + 4 * step - 0.001);
      }
      chunk.chords.forEach((span) => this.logChord(time(span.at), span.chord));
      chunk.notes.forEach((note) => this.playNote(this.voices[note.voice], note, time(note.at), time(note.at + note.len) - time(note.at)));
      chunk.hits.forEach((hit) => this.playDrum(hit, time(hit.at)));
      this.nextTime += 4 * step;
      this.chunk += 1;
      if (this.chunk >= this.compiled.chunks.length) {
        this.chunk = this.compiled.loopChunk;
        if (this.song.once) {
          this.stopped = true;
          this.endsAt = this.nextTime;
        }
      }
    }
  }

  // Balanceo: atrasa la segunda mitad de cada par (swing.unit = 1 semicorcheas, 2 corcheas).
  private swing(at: number) {
    const { swing } = this.song;
    if (!swing) return at;
    const pair = swing.unit * 2;
    const base = Math.floor(at / pair) * pair;
    const inside = at - base;
    const late = 1 + swing.amount;
    return base + (inside < swing.unit ? inside * late : swing.unit * late + (inside - swing.unit) * (1 - swing.amount));
  }

  private logChord(time: number, chord: Chord) {
    this.chordLog.push({ time, chord });
    if (this.chordLog.length > 12) this.chordLog.shift();
  }

  chordAt(time: number) {
    let found: Chord | null = null;
    for (const entry of this.chordLog) if (entry.time <= time + 0.02) found = entry.chord;
    return found;
  }

  private playNote(voice: Voice, note: NoteEvent, time: number, seconds: number) {
    const { shape, spec, volume } = voice;
    const hz = midiToHz(note.midi);
    for (const { frequency, ratio } of voice.followers) {
      if (note.slide) frequency.setTargetAtTime(hz * ratio, time, spec.glide ?? 0.03);
      else frequency.setValueAtTime(hz * ratio, time);
      if (spec.bend) {
        frequency.setValueAtTime(hz * ratio * 2 ** (spec.bend / 12), time);
        frequency.setTargetAtTime(hz * ratio, time + 0.004, 0.018);
      }
    }
    if (voice.sweep && spec.sweep) {
      voice.sweep.setValueAtTime(spec.sweep.from * Math.min(1.4, 0.5 + note.vel * 0.55), time);
      voice.sweep.setTargetAtTime(spec.sweep.to, time + 0.004, spec.sweep.time);
    }
    if (voice.bell && spec.fm) {
      voice.bell.gain.setValueAtTime(hz * spec.fm.depth * note.vel, time);
      voice.bell.gain.setTargetAtTime(0, time, spec.fm.decay);
    }
    const peak = volume * note.vel;
    const { gain } = voice.envelope;
    const off = time + Math.max(0.015, seconds * (note.tight ? 1 : spec.gate ?? 0.9));
    gain.setTargetAtTime(peak, time, shape.attack / 3);
    if (time + shape.attack < off) gain.setTargetAtTime(peak * shape.sustain, time + shape.attack, shape.decay);
    gain.setTargetAtTime(0, off, shape.release);
    if (voice.wobble) {
      voice.wobble.gain.setValueAtTime(0, time);
      if (seconds > 0.28) voice.wobble.gain.setTargetAtTime(spec.vibrato ?? 0, time + 0.16, 0.12);
    }
  }

  private playDrum({ lane, vel }: HitEvent, time: number) {
    const drum = drumLanes[lane];
    if (!this.drumsOpen(lane)) return;
    const hit = (param: AudioParam, volume: number, duration: number) => {
      param.setTargetAtTime(volume * vel, time, 0.0008);
      param.setTargetAtTime(0, time + 0.004, duration);
    };
    if (drum.noise) {
      const channel = this.channels[drum.noise];
      channel.filter.frequency.setValueAtTime(drum.filter ?? 2000, time);
      channel.filter.Q.setValueAtTime(drum.q || 0.7, time);
      hit(channel.gain.gain, drum.volume, drum.duration);
    }
    if (lane === "k" || lane === "K" || lane === "b") {
      this.ducked.gain.setTargetAtTime(0.12, time, 0.004);
      this.ducked.gain.setTargetAtTime(1, time + 0.05, 0.075);
    }
    if (drum.tone) {
      this.thump.oscillator.frequency.setValueAtTime(drum.tone[0], time);
      this.thump.oscillator.frequency.exponentialRampToValueAtTime(drum.tone[1], time + 0.07);
      hit(this.thump.gain.gain, drum.toneVolume ?? drum.volume, drum.noise ? 0.04 : drum.duration);
    }
  }

  // song.drumsAt = 1 abre toda la bateria en la capa 1; { k: 1, h: 0 } lo define por golpe.
  private drumsOpen(lane: string) {
    const { drumsAt = 0 } = this.song;
    return this.level >= (typeof drumsAt === "number" ? drumsAt : drumsAt[lane] ?? 0);
  }

  setLevel(level: number, seconds = 0.5) {
    if (level === this.level) return;
    this.level = level;
    const now = this.context.currentTime;
    for (const { spec, layer } of Object.values(this.voices)) layer.gain.setTargetAtTime(this.isOpen(spec) ? 1 : 0, now, seconds / 3);
  }

  stop(seconds = 0.4) {
    this.stopped = true;
    const now = this.context.currentTime;
    this.fader.gain.cancelScheduledValues(now);
    this.fader.gain.setTargetAtTime(0, now, seconds / 4);
    const end = now + seconds + 0.1;
    this.sources.forEach((node) => node.stop(end));
    this.sources[0].onended = () => this.fader.disconnect();
  }
}
