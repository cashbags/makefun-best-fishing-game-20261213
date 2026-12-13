// world.js — TIDELANTERN game state and rules. No drawing here.
// Loop: aim -> hold to charge the cast -> release -> bobber waits ->
// nibbles lie, the true bite splashes -> strike -> reel against tension,
// reading the fish's mood (calm / run / leap) -> catch card -> log + shop.
// The tide clock and the lantern decide which fish are feeding.
import { WATERS, SPECIES, LURES, RODS, LANTERNS, WEATHERS, QUESTS, DAY_START, DAY_END, phaseOf, isDark, tideOf } from './config.js';
import { makeRng, clamp } from './random.js';
import { sfx, setMuted, isMuted } from './audio.js';

const SAVE_KEY = 'tidelantern-save-v1';
export const VIEW = { w: 1280, h: 800, waterY: 430, dockX: 210 };

function freshSave() {
  return { coins: 60, lure: 0, rod: 0, lantern: 0, ownedLures: [0], ownedRods: [0], ownedLanterns: [0],
    unlocked: [0], collection: {}, questsDone: [], bestDay: 0, totalCaught: 0, moonTotal: 0, days: 0 };
}
function loadSave() {
  try { const raw = localStorage.getItem(SAVE_KEY); if (raw) return { ...freshSave(), ...JSON.parse(raw) }; } catch { /* offline file */ }
  return freshSave();
}

export function createGame(seedText = 'tidelantern') {
  const rng = makeRng(seedText);
  const g = {
    seed: seedText, rng, save: loadSave(),
    screen: 'title', // title | play | shop | log | book | dayend
    paused: false, overlay: null, time: 0, message: '', messageT: 0,
    water: 0, clock: DAY_START + 90, weather: WEATHERS[0], weatherT: 0,
    phase: 'idle', // idle | charging | flying | waiting | bite | reeling | caught
    aim: 0.55, charge: 0, chargeDir: 1, castX: 0, bobber: null, flyT: 0,
    waitT: 0, nibbleT: 0, nibbles: 0, biteT: 0, hookedAt: 0,
    fish: null, fishX: 0, fishY: 0, tension: 0, maxTension: 0, stamina: 1,
    mood: 'calm', moodT: 0, steer: 0, perfect: false,
    today: [], dayValue: 0, casts: 0, caughtCount: 0, lastCatch: null,
    particles: [], ripples: [], toast: '', toastT: 0, shopTab: 'sell',
    buttons: [], muted: isMuted(),
  };
  g.weather = rng.pick(WEATHERS.slice(0, 3));
  return g;
}
export function persist(g) { try { localStorage.setItem(SAVE_KEY, JSON.stringify(g.save)); } catch { /* ignore */ } }
export const waterOf = (g) => WATERS[g.water];
export const lureOf = (g) => LURES[g.save.lure];
export const rodOf = (g) => RODS[g.save.rod];
export const lanternOf = (g) => LANTERNS[g.save.lantern];
export const tide = (g) => tideOf(g.clock);
export const dark = (g) => isDark(g.clock);
export const phaseName = (g) => phaseOf(g.clock);

function say(g, text, secs = 3.2) { g.message = text; g.messageT = secs; }
function toast(g, text) { g.toast = text; g.toastT = 4.5; }
export function splash(g, x, y, n = 16, colour = '#dff4ff') {
  for (let i = 0; i < n; i++) g.particles.push({
    x, y, vx: g.rng.range(-90, 90), vy: g.rng.range(-190, -40),
    life: g.rng.range(0.35, 0.8), t: 0, colour, r: g.rng.range(1.5, 3.5),
  });
  g.ripples.push({ x, y, r: 6, t: 0 });
}

// ---- species selection: water, depth, tide, weather, lantern, lure ----
export function pickSpecies(g, castFrac) {
  const lure = lureOf(g), td = tide(g);
  const pool = SPECIES.filter((sp) => sp.water === g.water);
  const pairs = pool.map((sp) => {
    let w = [0, 100, 55, 26, 11, 4][sp.rarity];
    w *= 1 + lure.rarity * (sp.rarity - 1) * 0.55;
    if (sp.deep) w *= (0.25 + castFrac * 1.5) * (1 + lure.deep);
    else w *= 1.25 - castFrac * 0.45;
    if (sp.moon) {
      // Moon fish rise only inside lantern light after dusk.
      const inLight = dark(g) && Math.abs(g.castX - VIEW.dockX) < lanternOf(g).radius + 260;
      w = inLight ? w * (2.2 + lure.moon * 2) : w * 0.03;
      if (g.weather.id === 'mist') w *= 1.6;
    }
    if (td.rising) w *= 1.15; // flood tide feeds
    if (g.weather.id === 'storm' && sp.rarity >= 4) w *= 1.7;
    if (phaseName(g) === 'Dawn' || phaseName(g) === 'Dusk') w *= 1.2;
    return [sp, Math.max(0.01, w)];
  });
  return g.rng.weighted(pairs);
}
function rollFish(g, sp) {
  const spread = g.rng.range(0.55, 1.65);
  const kg = Math.max(0.05, +(sp.kg * spread).toFixed(2));
  const value = Math.max(1, Math.round(sp.value * (0.6 + spread * 0.55)));
  return { sp, kg, value, isNew: !g.save.collection[sp.id] };
}

// ---- actions (keyboard + mouse both land here) ----
export function startDay(g, waterIndex) {
  if (!g.save.unlocked.includes(waterIndex)) return;
  g.water = waterIndex; g.screen = 'play'; g.paused = false; g.overlay = null;
  g.clock = DAY_START + 60; g.today = []; g.dayValue = 0; g.casts = 0; g.caughtCount = 0;
  g.phase = 'idle'; g.fish = null; g.bobber = null; g.lastCatch = null;
  g.weather = g.rng.pick(WEATHERS.slice(0, 3)); g.weatherT = 0;
  say(g, `${waterOf(g).name} — hold SPACE or mouse to charge the cast, release to throw.`);
}
export function pressCast(g) {
  if (g.screen !== 'play' || g.paused) return;
  if (g.phase === 'idle') { g.phase = 'charging'; g.charge = 0; g.chargeDir = 1; }
  else if (g.phase === 'waiting') strike(g, false);
  else if (g.phase === 'bite') strike(g, true);
  else if (g.phase === 'caught') { g.phase = 'idle'; g.lastCatch = null; checkDayEnd(g); }
}
export function releaseCast(g) {
  if (g.phase !== 'charging') return;
  const reach = rodOf(g).reach;
  const frac = clamp(0.12 + g.charge * reach, 0.05, 1);
  g.castX = VIEW.dockX + 140 + frac * (VIEW.w - VIEW.dockX - 260);
  g.phase = 'flying'; g.flyT = 0; g.casts++;
  advanceClock(g, 6);
  sfx.cast();
}
function strike(g, trueBite) {
  if (!trueBite) { // struck at a nibble: the fish spooks
    say(g, 'Too soon — that was only a nibble. Read the splash, not the ripple.');
    splash(g, g.castX, VIEW.waterY + 26, 8);
    g.phase = 'idle'; g.bobber = null; sfx.escape(); return;
  }
  g.perfect = g.biteT < 0.28;
  const castFrac = clamp((g.castX - VIEW.dockX - 140) / (VIEW.w - VIEW.dockX - 260), 0, 1);
  g.fish = rollFish(g, pickSpecies(g, castFrac));
  g.phase = 'reeling'; g.tension = 32; g.maxTension = 32; g.stamina = 1;
  g.fishX = g.castX; g.fishY = VIEW.waterY + 90; g.mood = 'calm'; g.moodT = g.rng.range(1.2, 2.2);
  say(g, g.perfect ? 'Perfect strike! Now read the fish: reel when calm, ease off when it runs.'
    : 'Hooked! Hold to reel — but ease off when it runs, or the line snaps.');
  splash(g, g.castX, VIEW.waterY + 26, 22); sfx.hook(); sfx.bite();
}
function landFish(g) {
  const f = g.fish;
  g.today.push({ id: f.sp.id, name: f.sp.name, kg: f.kg, value: f.value, rarity: f.sp.rarity, moon: f.sp.moon, clock: g.clock });
  g.dayValue += f.value; g.caughtCount++; g.save.totalCaught++;
  if (f.sp.moon) g.save.moonTotal++;
  const rec = g.save.collection[f.sp.id] || { count: 0, best: 0 };
  rec.count++; rec.best = Math.max(rec.best, f.kg); g.save.collection[f.sp.id] = rec;
  g.lastCatch = { ...f, perfect: g.perfect, steady: g.maxTension <= 85 };
  g.phase = 'caught'; g.fish = null; g.bobber = null;
  splash(g, VIEW.dockX + 90, VIEW.waterY + 10, 30);
  sfx.catchFish(f.sp.rarity);
  checkQuests(g); persist(g);
  advanceClock(g, 10);
}
function loseFish(g, why) {
  say(g, why); g.phase = 'idle'; g.fish = null; g.bobber = null; g.tension = 0;
  sfx.escape(); advanceClock(g, 5); checkDayEnd(g);
}
function advanceClock(g, minutes) {
  g.clock += minutes;
  g.weatherT += minutes;
  if (g.weatherT > 150) { g.weatherT = 0; g.weather = g.rng.pick(WEATHERS); say(g, `Weather turns: ${g.weather.name} — ${g.weather.note}.`); }
}
function checkDayEnd(g) {
  if (g.clock >= DAY_END && g.phase === 'idle') {
    g.screen = 'dayend'; g.save.days++;
    if (g.dayValue > g.save.bestDay) g.save.bestDay = g.dayValue;
    persist(g); sfx.dayEnd();
  }
}

// ---- quests ----
export function questProgress(g, q) {
  const c = g.lastCatch;
  switch (q.kind) {
    case 'dayCatch': return g.caughtCount;
    case 'rarity': return Math.max(0, ...g.today.map((t) => t.rarity));
    case 'weight': return Math.max(0, ...g.today.map((t) => t.kg));
    case 'moon': return g.today.some((t) => t.moon) ? 1 : 0;
    case 'moonTotal': return g.save.moonTotal;
    case 'deep': return g.today.some((t) => SPECIES[t.id].deep) ? 1 : 0;
    case 'perfect': return c && c.perfect ? 1 : 0;
    case 'steady': return c && c.steady ? 1 : 0;
    case 'dayValue': return g.dayValue;
    case 'waters': return g.save.unlocked.length;
    case 'species': return Object.keys(g.save.collection).length;
    default: return 0;
  }
}
function checkQuests(g) {
  for (const [i, q] of QUESTS.entries()) {
    if (g.save.questsDone.includes(i)) continue;
    if (questProgress(g, q) >= q.target) {
      g.save.questsDone.push(i); g.save.coins += q.reward;
      toast(g, `Quest complete: ${q.name}  +${q.reward} coins`); sfx.quest();
    }
  }
}

// ---- shop / log actions ----
export function sellAll(g) {
  if (!g.today.length) { say(g, 'The creel is empty — catch something first.'); return; }
  const sum = g.today.reduce((a, t) => a + t.value, 0);
  g.save.coins += sum; g.today = [];
  say(g, `Sold the day's catch for ${sum} coins. The day was worth ${g.dayValue}.`);
  sfx.coin(); persist(g);
}
function buy(g, kind, index) {
  const table = { lure: LURES, rod: RODS, lantern: LANTERNS }[kind];
  const ownedKey = { lure: 'ownedLures', rod: 'ownedRods', lantern: 'ownedLanterns' }[kind];
  const item = table[index];
  if (g.save[ownedKey].includes(index)) { g.save[kind] = index; say(g, `Equipped ${item.name}.`); sfx.click(); }
  else if (g.save.coins >= item.price) {
    g.save.coins -= item.price; g.save[ownedKey].push(index); g.save[kind] = index;
    say(g, `Bought and equipped ${item.name} for ${item.price} coins.`); sfx.buy();
  } else { say(g, `${item.name} costs ${item.price} — you hold ${g.save.coins} coins. Sell fish first.`); return; }
  persist(g);
}
export function unlockWater(g, index) {
  const w = WATERS[index];
  if (g.save.unlocked.includes(index)) { startDay(g, index); return; }
  if (g.save.coins >= w.unlock) {
    g.save.coins -= w.unlock; g.save.unlocked.push(index);
    toast(g, `Unlocked ${w.name}`); sfx.buy(); checkQuests(g); persist(g); startDay(g, index);
  } else say(g, `${w.name} needs ${w.unlock} coins — you hold ${g.save.coins}.`);
}
export function doAction(g, action) {
  const [verb, arg] = action.split(':');
  if (verb === 'water') unlockWater(g, +arg);
  else if (verb === 'screen') { g.screen = arg; g.paused = false; sfx.click(); }
  else if (verb === 'tab') { g.shopTab = arg; sfx.click(); }
  else if (verb === 'buy') { const [kind, i] = arg.split('-'); buy(g, kind, +i); }
  else if (verb === 'sell') sellAll(g);
  else if (verb === 'pause') g.paused = !g.paused;
  else if (verb === 'mute') { g.muted = !g.muted; setMuted(g.muted); }
  else if (verb === 'newday') startDay(g, g.water);
  else if (verb === 'cast') pressCast(g);
}

// ---- per-frame update ----
export function update(g, dt, input) {
  g.time += dt;
  if (g.messageT > 0) g.messageT -= dt;
  if (g.toastT > 0) g.toastT -= dt;
  for (const p of g.particles) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; }
  g.particles = g.particles.filter((p) => p.t < p.life);
  for (const r of g.ripples) { r.t += dt; r.r += 46 * dt; }
  g.ripples = g.ripples.filter((r) => r.t < 1.4);
  if (g.paused || g.screen !== 'play' || g.shotMode) return; // shot scenes hold their pose

  if (g.phase === 'charging') {
    g.charge += g.chargeDir * dt * 0.85;
    if (g.charge >= 1) { g.charge = 1; g.chargeDir = -1; }
    if (g.charge <= 0) { g.charge = 0; g.chargeDir = 1; }
  } else if (g.phase === 'flying') {
    g.flyT += dt * 1.6;
    if (g.flyT >= 1) {
      g.phase = 'waiting'; g.bobber = { x: g.castX, y: VIEW.waterY + 26 };
      g.waitT = g.rng.range(1.6, 4.2) / (g.weather.bite * (tide(g).rising ? 1.15 : 0.9));
      g.nibbleT = g.rng.range(0.7, 1.6); g.nibbles = 0;
      splash(g, g.castX, VIEW.waterY + 26, 10); sfx.plip();
      say(g, 'Bobber down. Nibbles lie — strike only on the big splash and the !');
    }
  } else if (g.phase === 'waiting') {
    g.waitT -= dt; g.nibbleT -= dt;
    if (g.nibbleT <= 0 && g.waitT > 0.4) {
      g.nibbles++; g.nibbleT = g.rng.range(0.8, 1.8);
      g.ripples.push({ x: g.castX + g.rng.range(-14, 14), y: VIEW.waterY + 28, r: 4, t: 0 });
      sfx.nibble();
    }
    if (g.waitT <= 0) { g.phase = 'bite'; g.biteT = 0; splash(g, g.castX, VIEW.waterY + 26, 26); sfx.bite(); }
  } else if (g.phase === 'bite') {
    g.biteT += dt;
    if (g.biteT > 0.95) loseFish(g, 'It spat the hook — strike faster on the splash.');
  } else if (g.phase === 'reeling' && g.fish) {
    const rod = rodOf(g), lure = lureOf(g), fight = g.fish.sp.fight;
    g.moodT -= dt;
    if (g.moodT <= 0) {
      g.mood = g.rng.weighted([['calm', 5], ['run', 2 + fight * 0.5], ['leap', 1 + fight * 0.3]]);
      g.moodT = g.rng.range(0.9, 1.9);
      if (g.mood === 'run') { sfx.surge(); splash(g, g.fishX, VIEW.waterY + 30, 14); }
      if (g.mood === 'leap') splash(g, g.fishX, VIEW.waterY + 6, 24);
    }
    const holding = input.hold;
    const moodPush = g.mood === 'run' ? 26 + fight * 5 : g.mood === 'leap' ? 16 + fight * 3 : 5;
    if (holding) {
      g.tension += (26 + fight * 5 + moodPush * 0.5) * (1 - lure.calm * 0.5) * dt / rod.tough;
      g.fishX -= (88 + rod.reel * 58) * (g.mood === 'run' ? 0.3 : 1) * dt;
      g.stamina -= dt * 0.075 * rod.reel / (0.7 + fight * 0.14);
      if (Math.random() < dt * 9) sfx.reel(g.tension);
    } else {
      g.tension -= 42 * dt;
      g.fishX += (g.mood === 'run' ? 52 + fight * 9 : 12) * dt;
      g.stamina += dt * 0.012;
    }
    g.steer = clamp(g.steer + input.steer * dt * 2.2, -1, 1);
    if (!input.steer) g.steer *= Math.pow(0.4, dt);
    // Keeping the fish in the lantern pool calms it after dark.
    const inLight = dark(g) && Math.abs(g.fishX - VIEW.dockX) < lanternOf(g).radius + 200;
    if (inLight && Math.abs(g.steer) < 0.6) g.tension -= 7 * dt;
    g.tension = clamp(g.tension, 0, 115);
    g.maxTension = Math.max(g.maxTension, g.tension);
    g.fishY = VIEW.waterY + 80 + Math.sin(g.time * 3.1) * 26 + (g.mood === 'leap' ? -95 : 0);
    if (g.tension >= 100) { sfx.snap(); loseFish(g, 'SNAP — the line broke. Ease off while it runs.'); }
    else if (g.fishX <= VIEW.dockX + 105 || g.stamina <= 0) landFish(g);
    else if (g.fishX > VIEW.w - 60) loseFish(g, 'It reached the deep and was gone.');
  }
}
export { say };
