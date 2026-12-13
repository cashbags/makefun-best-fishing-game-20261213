// audio.js — WebAudio synth only: cast whoosh, bobber plip, bite splash,
// reel clicks under tension, catch chime arpeggio by rarity, shop coins.
// No files, no network. Starts on first user gesture; M mutes.
let ctx = null, muted = false;
export function setMuted(v) { muted = v; }
export function isMuted() { return muted; }
function ensure() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return; const c = ensure(); if (!c) return;
  const t = c.currentTime + delay;
  const osc = c.createOscillator(), g = c.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(c.destination); osc.start(t); osc.stop(t + dur + 0.02);
}
function noise(dur, gain = 0.08, freq = 900, delay = 0) {
  if (muted) return; const c = ensure(); if (!c) return;
  const t = c.currentTime + delay;
  const len = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource(); src.buffer = buf;
  const filter = c.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq;
  const g = c.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(c.destination); src.start(t);
}
export const sfx = {
  cast() { noise(0.35, 0.06, 1400); tone(320, 0.3, 'sine', 0.03, 720); },
  plip() { tone(620, 0.14, 'sine', 0.1, 240); noise(0.08, 0.04, 1800); },
  nibble() { tone(880, 0.07, 'triangle', 0.05, 660); },
  bite() { noise(0.25, 0.14, 700); tone(180, 0.22, 'triangle', 0.12, 90); },
  hook() { tone(520, 0.12, 'triangle', 0.12, 980); },
  reel(tension) { tone(1200 + tension * 9, 0.03, 'square', 0.018); },
  surge() { noise(0.3, 0.09, 500); },
  snap() { noise(0.12, 0.16, 2600); tone(1400, 0.18, 'sawtooth', 0.05, 300); },
  escape() { tone(420, 0.4, 'sine', 0.09, 170); noise(0.3, 0.07, 600, 0.05); },
  catchFish(rarity) {
    const base = [0, 523, 587, 659, 784, 880][rarity] || 523;
    [1, 1.25, 1.5, 2].forEach((m, i) => tone(base * m, 0.34, 'triangle', 0.11, null, i * 0.09));
    if (rarity >= 4) [2.5, 3].forEach((m, i) => tone(base * m, 0.5, 'sine', 0.08, null, 0.36 + i * 0.12));
  },
  coin() { tone(1320, 0.09, 'square', 0.05); tone(1760, 0.16, 'square', 0.05, null, 0.07); },
  buy() { sfx.coin(); tone(880, 0.2, 'triangle', 0.09, null, 0.12); },
  quest() { [659, 784, 988, 1319].forEach((f, i) => tone(f, 0.3, 'triangle', 0.1, null, i * 0.1)); },
  click() { tone(740, 0.05, 'triangle', 0.05); },
  dayEnd() { [392, 494, 587, 784].forEach((f, i) => tone(f, 0.5, 'sine', 0.09, null, i * 0.16)); },
};
