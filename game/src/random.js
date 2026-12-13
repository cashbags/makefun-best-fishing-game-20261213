// random.js — one seeded stream for the whole day, so a seed replays the
// same weather, bites and fish. Shot scenes and tests lean on this.
export function hashSeed(text) {
  let h = 2166136261;
  for (const ch of String(text)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export function makeRng(seedText) {
  let s = hashSeed(seedText) || 1;
  const next = () => {
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
  return {
    next,
    range: (a, b) => a + next() * (b - a),
    int: (a, b) => a + Math.floor(next() * (b - a + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    chance: (p) => next() < p,
    // Weighted pick: entries are [value, weight] pairs.
    weighted(pairs) {
      let total = 0; for (const [, w] of pairs) total += Math.max(0, w);
      let roll = next() * total;
      for (const [value, w] of pairs) { roll -= Math.max(0, w); if (roll <= 0) return value; }
      return pairs[pairs.length - 1][0];
    },
  };
}
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
