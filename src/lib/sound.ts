/**
 * Tiny festive sound effects, synthesised with the Web Audio API (no audio files to download).
 * Sounds play only after a click, are quiet, and can be switched off with the 🔔 button.
 */

const SOUND_KEY = "ss-sound";
const SNOW_KEY = "ss-snow";
export const PREFS_EVENT = "ss-prefs";

const readPref = (key: string) => {
  try { return localStorage.getItem(key) !== "0"; } catch { return true; }
};
const writePref = (key: string, on: boolean) => {
  try { localStorage.setItem(key, on ? "1" : "0"); } catch { /* storage blocked */ }
  window.dispatchEvent(new Event(PREFS_EVENT));
};

export const isSoundOn = () => readPref(SOUND_KEY);
export const setSoundOn = (on: boolean) => writePref(SOUND_KEY, on);
export const isSnowOn = () => readPref(SNOW_KEY);
export const setSnowOn = (on: boolean) => writePref(SNOW_KEY, on);

let ctx: AudioContext | null = null;

/**
 * Creates or wakes the audio context. Call it inside a click handler: browsers only allow
 * audio that a user gesture started, and a context unlocked here can play later (after an await).
 */
export function unlockAudio(): AudioContext | null {
  if (!isSoundOn()) return null;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

/** One bell strike: a sine with an inharmonic overtone and a fast decay. */
function bell(ac: AudioContext, freq: number, at: number, gain = 0.12, length = 1.2) {
  const out = ac.createGain();
  out.gain.setValueAtTime(0.0001, at);
  out.gain.exponentialRampToValueAtTime(gain, at + 0.01);
  out.gain.exponentialRampToValueAtTime(0.0001, at + length);
  out.connect(ac.destination);
  for (const [mult, level] of [[1, 1], [2.76, 0.35], [5.4, 0.12]] as const) {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = "sine";
    osc.frequency.value = freq * mult;
    g.gain.value = level;
    osc.connect(g).connect(out);
    osc.start(at);
    osc.stop(at + length + 0.05);
  }
}

/** A short shake of sleigh bells: bursts of high, filtered noise. */
function sleighBells(ac: AudioContext, at: number, shakes = 6, gap = 0.12) {
  const len = Math.floor(ac.sampleRate * 0.08);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3;
  for (let i = 0; i < shakes; i++) {
    const t = at + i * gap + (i % 2) * 0.015;
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 7000 + (i % 3) * 900;
    filter.Q.value = 3;
    const g = ac.createGain();
    g.gain.value = 0.22;
    src.connect(filter).connect(g).connect(ac.destination);
    src.start(t);
  }
}

/** Sleigh bells while the gift box shakes. */
export function playShake() {
  const ac = unlockAudio();
  if (ac) sleighBells(ac, ac.currentTime, 14, 0.15);
}

/** Bright rising chime for a big reveal. */
export function playJingle() {
  const ac = unlockAudio();
  if (!ac) return;
  const t = ac.currentTime + 0.02;
  // G5, B5, D6, G6: a cheerful major arpeggio, then a sparkle on top.
  [784, 988, 1175, 1568].forEach((f, i) => bell(ac, f, t + i * 0.11, 0.1, 1.4));
  bell(ac, 2093, t + 0.5, 0.05, 1.8);
  sleighBells(ac, t + 0.05, 5, 0.1);
}

/** A single soft "ding" for small successes (guess saved, photo posted). */
export function playDing() {
  const ac = unlockAudio();
  if (ac) bell(ac, 1319, ac.currentTime + 0.01, 0.08, 0.9);
}
