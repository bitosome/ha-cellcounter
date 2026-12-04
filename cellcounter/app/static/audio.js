// Synthesised feedback sounds (Web Audio, no sound files) and optional speech.
// Sound is the main channel of this app: the user counts with their eyes on the
// microscope. Every sound is a short list of notes, so shapes are testable
// without audio hardware (tests/core.test.mjs).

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
  ready: [{ f: G5, at: 0, d: 0.07 }, { f: C6, at: 0.09, d: 0.12 }],
  arm: [{ f: E5, at: 0, d: 0.06 }, { f: E5, at: 0.09, d: 0.06 }, { f: A4, at: 0.18, d: 0.1 }],
};

export const SOUND_LABELS = {
  none: "No sound", tick: "Tick", blip: "Blip", double: "Two beeps", triple: "Three rising beeps",
  quad: "Four beeps", long: "Long tone", warble: "Warble", chord: "Chord", fanfare: "Completion fanfare",
  buzz: "Error buzz", undo: "Falling two-note (undo)", low: "Low blip", alarm: "Alarm", ready: "Ready chime", arm: "Correction: press the cell's key",
};

/** Sounds that are alerts (use the alert volume); everything else is a key click. */
const CLICK_SOUNDS = new Set(["tick", "low"]);

// Pentatonic steps over three octaves: neighbouring tones are clearly different,
// and any two of them sound pleasant together.
const PENTA = [0, 2, 4, 7, 9];
const NOTE_NAMES = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
export const TONE_COUNT = 15;

// From C5 (523 Hz) up: laptop speakers reproduce this range well; lower notes can be nearly inaudible.
export function cellPitch(index) {
  const i = ((index % TONE_COUNT) + TONE_COUNT) % TONE_COUNT;
  const semis = PENTA[i % PENTA.length] + 12 * Math.floor(i / PENTA.length);
  return Math.round(523.25 * 2 ** (semis / 12) * 100) / 100;
}

export function toneName(index) {
  const i = ((index % TONE_COUNT) + TONE_COUNT) % TONE_COUNT;
  const semis = PENTA[i % PENTA.length] + 12 * Math.floor(i / PENTA.length); // 0 = C5
  return `${NOTE_NAMES[semis % 12]}${5 + Math.floor(semis / 12)}`;
}

export class Feedback {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.volume = 0.8;       // master
    this.clickLevel = 0.6;   // key clicks relative to master
    this.alertLevel = 1;     // milestones, completion, errors
    this.timbre = "soft";    // "soft" = sine, "buzzer" = square, like a PC speaker
    this.keepAwake = true;
    this.keeper = null;
    this.onstate = null;     // called with the AudioContext state when it changes
  }

  get supported() {
    return typeof window !== "undefined" && !!(window.AudioContext || window.webkitAudioContext);
  }

  get ready() {
    return !!this.ctx && this.ctx.state === "running";
  }

  get state() {
    return this.ctx ? this.ctx.state : "off";
  }

  /** Browsers allow audio only after a click or key press; call this from one. */
  async unlock() {
    if (!this.supported) return false;
    if (!this.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new Ctx({ latencyHint: "interactive" });
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : this.volume;
      this.master.connect(this.ctx.destination);
      this.ctx.onstatechange = () => {
        if (this.onstate) this.onstate(this.ctx.state);
      };
      this._updateKeeper();
    }
    if (this.ctx.state !== "running") {
      try { await this.ctx.resume(); } catch { /* retried on the next gesture */ }
    }
    if (this.onstate) this.onstate(this.ctx.state);
    return this.ready;
  }

  configure({ volume, clickVolume, alertVolume, timbre, keepAwake, muted }) {
    if (muted !== undefined) this.muted = !!muted;
    if (volume !== undefined) this.volume = Math.max(0, Math.min(1, volume));
    if (clickVolume !== undefined) this.clickLevel = Math.max(0, Math.min(1, clickVolume));
    if (alertVolume !== undefined) this.alertLevel = Math.max(0, Math.min(1, alertVolume));
    if (timbre !== undefined) this.timbre = timbre === "buzzer" ? "buzzer" : "soft";
    if (keepAwake !== undefined) this.keepAwake = !!keepAwake;
    if (this.master) this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.01);
    this._updateKeeper();
  }

  /**
   * Bluetooth and many USB headsets switch their output off after a few seconds
   * of digital silence; the first sound after that is cut off or delayed. A
   * constant signal far below hearing (about -80 dB) keeps them awake.
   */
  _updateKeeper() {
    if (!this.ctx) return;
    if (this.keepAwake && !this.keeper) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.frequency.value = 50;
      g.gain.value = 0.0001;
      osc.connect(g).connect(this.ctx.destination);
      osc.start();
      this.keeper = { osc, g };
    } else if (!this.keepAwake && this.keeper) {
      try { this.keeper.osc.stop(); } catch { /* already stopped */ }
      this.keeper.g.disconnect();
      this.keeper = null;
    }
  }

  _note({ f, at, d, w }, t0, level) {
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

  play(id) {
    const notes = SOUND_NOTES[id];
    if (!notes || !notes.length || !this.ctx) return;
    if (this.ctx.state !== "running") this.ctx.resume().catch(() => {});
    const level = CLICK_SOUNDS.has(id) ? this.clickLevel : this.alertLevel;
    const t0 = this.ctx.currentTime + 0.005;
    for (const n of notes) this._note(n, t0, level);
  }

  /** The short per-key click. `freq` gives each cell its own pitch. */
  tick(freq) {
    if (!this.ctx) return;
    if (this.ctx.state !== "running") this.ctx.resume().catch(() => {});
    this._note({ f: freq, at: 0, d: 0.05 }, this.ctx.currentTime + 0.002, this.clickLevel);
  }

  /** A clearly audible note (previews, Test keys): longer than a key click, at the alert volume. */
  tone(freq, duration = 0.2) {
    if (!this.ctx) return;
    if (this.ctx.state !== "running") this.ctx.resume().catch(() => {});
    this._note({ f: freq, at: 0, d: duration }, this.ctx.currentTime + 0.003, this.alertLevel);
  }

  speak(lang, text) {
    if (typeof speechSynthesis === "undefined" || !text) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang === "et" ? "et-EE" : "en-US";
      const voice = speechSynthesis.getVoices().find((v) => v.lang && v.lang.toLowerCase().startsWith(u.lang.slice(0, 2)));
      if (voice) u.voice = voice;
      u.rate = 1.25;
      u.volume = Math.max(0.1, this.volume);
      speechSynthesis.speak(u);
    } catch { /* speech is optional */ }
  }
}
