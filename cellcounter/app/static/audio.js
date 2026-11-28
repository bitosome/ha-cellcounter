// Synthesised feedback sounds (Web Audio, no sound files) and optional speech.
// Every sound is a short list of notes so the shapes are testable without audio.

const C5 = 523.25, E5 = 659.25, G5 = 783.99, C6 = 1046.5, A4 = 440, A5 = 880;

/** Note lists: f = frequency (Hz), at = start (s), d = duration (s), w = forced waveform. */
export const SOUND_NOTES = {
  none: [],
  tick: [{ f: 1200, at: 0, d: 0.025 }],
  blip: [{ f: 990, at: 0, d: 0.06 }],
  double: [{ f: A5, at: 0, d: 0.08 }, { f: A5, at: 0.13, d: 0.08 }],
  triple: [{ f: C5, at: 0, d: 0.08 }, { f: E5, at: 0.12, d: 0.08 }, { f: G5, at: 0.24, d: 0.12 }],
  quad: [{ f: G5, at: 0, d: 0.07 }, { f: G5, at: 0.11, d: 0.07 }, { f: C6, at: 0.22, d: 0.07 }, { f: C6, at: 0.33, d: 0.12 }],
  long: [{ f: A4, at: 0, d: 0.45 }],
  warble: [0, 1, 2, 3, 4, 5].map((i) => ({ f: i % 2 ? 1100 : 820, at: i * 0.06, d: 0.06 })),
  chord: [{ f: C5, at: 0, d: 0.5 }, { f: E5, at: 0, d: 0.5 }, { f: G5, at: 0, d: 0.5 }],
  fanfare: [
    { f: C5, at: 0, d: 0.12 }, { f: E5, at: 0.14, d: 0.12 }, { f: G5, at: 0.28, d: 0.12 },
    { f: C6, at: 0.42, d: 0.5 }, { f: G5, at: 0.42, d: 0.5 }, { f: E5, at: 0.42, d: 0.5 },
  ],
  buzz: [{ f: 150, at: 0, d: 0.28, w: "sawtooth" }],
  undo: [{ f: 880, at: 0, d: 0.07 }, { f: 587, at: 0.09, d: 0.1 }],
  low: [{ f: 220, at: 0, d: 0.09 }],
  alarm: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ f: i % 2 ? 660 : 990, at: i * 0.15, d: 0.13, w: "square" })),
};

export const SOUND_LABELS = {
  none: "No sound", tick: "Tick", blip: "Blip", double: "Two beeps", triple: "Three rising beeps",
  quad: "Four beeps", long: "Long tone", warble: "Warble", chord: "Chord", fanfare: "Completion fanfare",
  buzz: "Error buzz", undo: "Falling two-note (undo)", low: "Low blip", alarm: "Alarm",
};

// Pentatonic steps over three octaves: neighbouring cells sound clearly different.
const PENTA = [0, 2, 4, 7, 9];
export function cellPitch(index) {
  const octave = Math.floor(index / PENTA.length);
  const semis = PENTA[index % PENTA.length] + 12 * octave;
  return Math.round(392 * 2 ** (semis / 12) * 100) / 100; // from G4 upwards
}

export class Feedback {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.volume = 0.7;
    this.timbre = "soft"; // "soft" = sine, "buzzer" = square, like a PC speaker
  }

  get supported() {
    return typeof window !== "undefined" && !!(window.AudioContext || window.webkitAudioContext);
  }

  get ready() {
    return !!this.ctx && this.ctx.state === "running";
  }

  /** Browsers allow audio only after a click or key press; call this from one. */
  async unlock() {
    if (!this.supported) return false;
    if (!this.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new Ctx({ latencyHint: "interactive" });
      this.master = this.ctx.createGain();
      this.master.gain.value = this.volume;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state !== "running") {
      try { await this.ctx.resume(); } catch { /* retried on the next gesture */ }
    }
    return this.ready;
  }

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.master) this.master.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.01);
  }

  setTimbre(t) {
    this.timbre = t === "buzzer" ? "buzzer" : "soft";
  }

  _note({ f, at, d, w }, t0, level = 1) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const wave = w || (this.timbre === "buzzer" ? "square" : "sine");
    osc.type = wave;
    osc.frequency.value = f;
    // Square and sawtooth waves sound much louder than a sine at the same gain.
    const peak = level * (wave === "sine" ? 0.6 : 0.22);
    const start = t0 + at;
    const end = start + d;
    g.gain.setValueAtTime(0, start);
    g.gain.linearRampToValueAtTime(peak, start + 0.004);
    g.gain.setValueAtTime(peak, Math.max(start + 0.004, end - 0.012));
    g.gain.linearRampToValueAtTime(0, end);
    osc.connect(g).connect(this.master);
    osc.start(start);
    osc.stop(end + 0.02);
  }

  play(id, level = 1) {
    const notes = SOUND_NOTES[id];
    if (!notes || !notes.length || !this.ctx) return;
    if (this.ctx.state !== "running") this.ctx.resume().catch(() => {});
    const t0 = this.ctx.currentTime + 0.005;
    for (const n of notes) this._note(n, t0, level);
  }

  /** The short per-key click. `freq` gives each cell its own pitch. */
  tick(freq) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + 0.002;
    this._note({ f: freq, at: 0, d: 0.035 }, t0, 0.55);
  }

  speak(text) {
    if (typeof speechSynthesis === "undefined" || !text) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 1.25;
      u.volume = Math.max(0.1, this.volume);
      speechSynthesis.speak(u);
    } catch { /* speech is optional */ }
  }
}
