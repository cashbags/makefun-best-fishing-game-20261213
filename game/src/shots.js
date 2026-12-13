// shots.js — deterministic screenshot scenes (?shot=cover|shop|night|book).
// Each scene is a real game state reached through the game's own rules:
// a creel already counted, a day already worth coins, a fish on the line.
import { SPECIES, WEATHERS } from './config.js';
import { startDay, splash, VIEW } from './world.js';

function seedCreel(g, water, ids, clock) {
  if (!g.save.unlocked.includes(water)) g.save.unlocked.push(water);
  startDay(g, water);
  g.clock = clock;
  g.today = ids.map((id, i) => {
    const sp = SPECIES[id];
    const kg = +(sp.kg * (0.9 + (i % 4) * 0.22)).toFixed(2);
    return { id, name: sp.name, kg, value: Math.round(sp.value * (0.85 + (i % 3) * 0.18)), rarity: sp.rarity, moon: sp.moon, clock: clock - 220 + i * 34 };
  });
  g.caughtCount = g.today.length + 9;
  g.dayValue = g.today.reduce((a, t) => a + t.value, 0) + 214;
  g.casts = g.caughtCount + 6;
  for (const t of g.today) g.save.collection[t.id] = { count: 2, best: t.kg };
  g.save.coins = 486;
}
export function applyShot(g, name) {
  if (name === 'cover') {
    // Dusk on Glassreed Lake, mid-reel: line taut, big fish on the end,
    // catch counted and day worth in the HUD.
    seedCreel(g, 2, [12, 13, 14, 15, 16, 13, 14, 12], 18 * 60 + 24);
    g.save.unlocked = [0, 1, 2, 3];
    g.weather = WEATHERS[1];
    g.phase = 'reeling';
    g.fish = { sp: SPECIES[16], kg: 6.4, value: 214, isNew: true };
    g.fishX = 842; g.fishY = VIEW.waterY + 96; g.tension = 64; g.maxTension = 71;
    g.stamina = 0.46; g.mood = 'run'; g.moodT = 99; g.steer = 0.2;
    splash(g, 842, VIEW.waterY + 40, 26); splash(g, 760, VIEW.waterY + 52, 14);
    g.message = 'Hooked! Hold to reel — but ease off when it runs, or the line snaps.'; g.messageT = 99;
  } else if (name === 'shop') {
    seedCreel(g, 1, [6, 7, 8, 9, 10, 8, 7, 9], 16 * 60 + 40);
    g.save.unlocked = [0, 1, 2];
    g.screen = 'shop'; g.shopTab = 'sell';
    g.message = 'Sell the creel, then buy the lure the moon fish follow.'; g.messageT = 99;
  } else if (name === 'night') {
    // Moonfen Hollow at night: lantern pool lit, moon fish on the line.
    seedCreel(g, 4, [24, 25, 26, 27, 24, 26, 25, 24], 21 * 60 + 12);
    g.save.unlocked = [0, 1, 2, 3, 4];
    g.save.lantern = 2; g.save.ownedLanterns = [0, 1, 2];
    g.weather = WEATHERS[3];
    g.phase = 'reeling';
    g.fish = { sp: SPECIES[29], kg: 12.6, value: 842, isNew: true };
    g.fishX = 760; g.fishY = VIEW.waterY + 84; g.tension = 78; g.maxTension = 84;
    g.stamina = 0.32; g.mood = 'leap'; g.moodT = 99;
    splash(g, 760, VIEW.waterY + 30, 30); splash(g, 860, VIEW.waterY + 48, 16);
    g.message = 'Mother of Moths, inside the lantern light — hold steady through the leap!'; g.messageT = 99;
  } else if (name === 'book') {
    seedCreel(g, 0, [0, 1, 2, 3, 4, 6, 8, 12], 11 * 60 + 30);
    g.save.unlocked = [0, 1, 2, 3, 4];
    [0, 1, 2, 3, 4, 6, 7, 8, 9, 12, 13, 14, 18, 19, 20, 24, 25, 26].forEach((id) => {
      g.save.collection[id] = { count: 1 + id % 4, best: SPECIES[id].kg * 1.2 };
    });
    g.screen = 'book';
  } else if (name === 'title') {
    g.screen = 'title'; g.save.unlocked = [0, 1, 2]; g.save.coins = 486; g.save.bestDay = 612;
  }
  return g;
}
