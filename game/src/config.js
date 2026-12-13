// config.js — the whole content table of TIDELANTERN: 6 waters, 36 species,
// 12 lures, 6 rods, 4 lanterns, 18 quests, 5 weathers. Names, colours and
// numbers live here; world.js only reads them, render.js only draws them.
//
// The signature: a tide clock and a lantern. The tide rises and falls with
// the day's clock and moves which fish feed; after dusk your lantern throws
// a pool of light on the water, and moon species only rise inside it.

export const TITLE = 'TIDELANTERN';
export const TAGLINE = 'the moon pulls the fish';
export const COUNTS = '6 waters · 36 species · 12 lures · 6 rods · 18 quests';

// Each water: palette for sky/water, unlock price, depth bias, scenery kind.
export const WATERS = [
  { id: 'embermill', name: 'Embermill Pond', sub: 'the old mill race, warm at dawn', unlock: 0,
    sky: ['#ffd9a0', '#ff9d76'], water: ['#2e7f86', '#123f4d'], hill: '#5d7a52', deep: 0.2, scene: 'mill' },
  { id: 'saltmarsh', name: 'Saltmarsh Reach', sub: 'tide channels through the reeds', unlock: 120,
    sky: ['#bfe3e0', '#6fb3ad'], water: ['#2b7a7c', '#0e3a42'], hill: '#6c8a5e', deep: 0.35, scene: 'reeds' },
  { id: 'glassreed', name: 'Glassreed Lake', sub: 'still, clear, and watching back', unlock: 320,
    sky: ['#cfe8ff', '#7fb2e5'], water: ['#2f6fae', '#103a63'], hill: '#4d6f8a', deep: 0.5, scene: 'pines' },
  { id: 'copperfall', name: 'Copperfall River', sub: 'fast water under the falls', unlock: 650,
    sky: ['#ffe3b3', '#e58e5a'], water: ['#35707a', '#14384a'], hill: '#7a5a44', deep: 0.55, scene: 'falls' },
  { id: 'moonfen', name: 'Moonfen Hollow', sub: 'black water, white flowers', unlock: 1100,
    sky: ['#3a4470', '#1c2447'], water: ['#1d3a5c', '#0a1a30'], hill: '#2c3a4a', deep: 0.7, scene: 'fen' },
  { id: 'starless', name: 'The Starless Deep', sub: 'where the lantern is the only moon', unlock: 1800,
    sky: ['#141b3d', '#070b24'], water: ['#12294d', '#050f22'], hill: '#1a2438', deep: 0.95, scene: 'deep' },
];

// Species per water, common -> legendary. moon:true rises only in lantern
// light after dusk; deep:true feeds far out; fight is reel difficulty 1..5.
const S = (name, rarity, kg, value, colour, belly, pattern, opts = {}) =>
  ({ name, rarity, kg, value, colour, belly, pattern, fight: opts.fight ?? rarity, moon: !!opts.moon, deep: !!opts.deep });
export const SPECIES = [
  // Embermill Pond
  S('Cinder Minnow', 1, 0.2, 4, '#c96f3b', '#f2d5a7', 'spots'),
  S('Millrace Dace', 1, 0.5, 7, '#8fae6b', '#e8efc8', 'stripe'),
  S('Amber Perch', 2, 1.1, 16, '#d99a35', '#f7e3ae', 'bars'),
  S('Hearth Carp', 2, 2.4, 26, '#a85f35', '#eecfa0', 'scales'),
  S('Ember Koi', 3, 3.2, 58, '#e4572e', '#fff1d6', 'patches'),
  S('Old Millfather', 5, 9.5, 240, '#6e4a2f', '#d9b98a', 'scales', { fight: 5, deep: true }),
  // Saltmarsh Reach
  S('Reed Sprat', 1, 0.3, 6, '#7fb069', '#eef3d0', 'stripe'),
  S('Brine Mullet', 1, 0.8, 11, '#5e8c8a', '#dcefe8', 'scales'),
  S('Channel Bass', 2, 1.8, 28, '#3f7d6b', '#d8ecd9', 'stripe'),
  S('Saltmarsh Pike', 3, 3.6, 64, '#4a7c59', '#e6efc0', 'spots', { fight: 4 }),
  S('Tideglass Eel', 4, 2.2, 130, '#7fd1c0', '#eafff8', 'glow', { moon: true }),
  S('The Ferryman', 5, 12, 320, '#37505c', '#cfe0e2', 'bars', { fight: 5, deep: true }),
  // Glassreed Lake
  S('Mirror Smelt', 1, 0.25, 8, '#a8c8e8', '#ffffff', 'glow'),
  S('Glassreed Trout', 2, 1.4, 34, '#6fa8a0', '#f2e8c9', 'spots'),
  S('Azure Char', 3, 2.6, 78, '#3e7cb1', '#cfe8ff', 'spots', { deep: true }),
  S('Prism Grayling', 3, 1.9, 92, '#8e7cc3', '#e6defa', 'stripe'),
  S('Moonmirror Carp', 4, 5.5, 190, '#c9d6e8', '#ffffff', 'glow', { moon: true, fight: 4 }),
  S('Saint of the Lake', 5, 15, 460, '#e8eef7', '#ffffff', 'glow', { moon: true, fight: 5, deep: true }),
  // Copperfall River
  S('Copper Shiner', 1, 0.3, 9, '#c47b4a', '#f7dfba', 'stripe'),
  S('Fallside Chub', 2, 1.2, 30, '#9c6644', '#ecd9b0', 'scales'),
  S('Rapids Salmon', 3, 4.2, 105, '#c65d4e', '#f6d8c3', 'spots', { fight: 4 }),
  S('Bronze Sturgeon', 4, 8.5, 230, '#8a6d3b', '#e8d9ae', 'bars', { deep: true, fight: 5 }),
  S('Foam Dancer', 4, 2.8, 175, '#e8f4f2', '#ffffff', 'patches', { fight: 4 }),
  S('Copperfall King', 5, 18, 620, '#b87333', '#ffe0b3', 'scales', { fight: 5, deep: true }),
  // Moonfen Hollow
  S('Fen Lanternfish', 2, 0.6, 40, '#f2d16b', '#fff6d8', 'glow', { moon: true }),
  S('Blackwater Bream', 2, 1.7, 44, '#33415c', '#9fb3c8', 'scales'),
  S('Whiteflower Tench', 3, 2.9, 110, '#5c7a5e', '#f4f7e8', 'patches', { moon: true }),
  S('Mothwing Catfish', 4, 6.8, 260, '#4a4e69', '#c9ada7', 'spots', { moon: true, fight: 4 }),
  S('The Drowned Bell', 4, 4.4, 300, '#7a8ba8', '#e8eef7', 'bars', { deep: true, fight: 4 }),
  S('Mother of Moths', 5, 11, 780, '#e9e4f5', '#ffffff', 'glow', { moon: true, fight: 5, deep: true }),
  // The Starless Deep
  S('Void Sprat', 2, 0.4, 55, '#3a506b', '#a8c8e8', 'glow', { moon: true }),
  S('Lantern Angler', 3, 3.4, 180, '#5e503f', '#f2d16b', 'glow', { deep: true, fight: 4 }),
  S('Abyss Ribbon', 4, 5.2, 340, '#6a4c93', '#d8c8f0', 'stripe', { moon: true, fight: 4 }),
  S('Starless Ray', 4, 9.8, 420, '#22304a', '#8fb8dd', 'spots', { deep: true, fight: 5 }),
  S('The Ninth Moon', 5, 7.7, 900, '#f4f1de', '#ffffff', 'glow', { moon: true, fight: 5 }),
  S('What the Lantern Woke', 5, 24, 1500, '#101828', '#7fd1c0', 'glow', { moon: true, fight: 5, deep: true }),
];
SPECIES.forEach((sp, i) => { sp.id = i; sp.water = Math.floor(i / 6); });
export const RARITY = ['', 'Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
export const RARITY_COLOUR = ['', '#cfe3d8', '#8fd18b', '#6fc3df', '#c39bd3', '#f2d16b'];

// Lures: rarity/deep/moon bite weight bonuses, calm lowers tension gain.
export const LURES = [
  { name: 'Bread Crumb', price: 0, rarity: 0, deep: 0, moon: 0, calm: 0, note: 'the honest classic' },
  { name: 'Wiggle Worm', price: 40, rarity: 0.1, deep: 0, moon: 0, calm: 0, note: 'rare fish notice it' },
  { name: 'Copper Spoon', price: 90, rarity: 0.15, deep: 0.3, moon: 0, calm: 0, note: 'flashes in deep water' },
  { name: 'Reed Popper', price: 150, rarity: 0.2, deep: 0, moon: 0.2, calm: 0.1, note: 'pops at dusk' },
  { name: 'Glass Minnow', price: 240, rarity: 0.3, deep: 0.2, moon: 0, calm: 0, note: 'clear as the lake' },
  { name: 'Ember Fly', price: 360, rarity: 0.35, deep: 0, moon: 0.4, calm: 0.1, note: 'glows like a coal' },
  { name: 'Tide Pearl', price: 520, rarity: 0.45, deep: 0.4, moon: 0.2, calm: 0.15, note: 'rolls with the tide' },
  { name: 'Moth Lantern', price: 720, rarity: 0.5, deep: 0.1, moon: 0.8, calm: 0.1, note: 'moon fish follow it' },
  { name: 'Bronze Bell', price: 950, rarity: 0.6, deep: 0.5, moon: 0.3, calm: 0.25, note: 'rings under water' },
  { name: 'Saint Feather', price: 1250, rarity: 0.75, deep: 0.3, moon: 0.6, calm: 0.2, note: 'never quite sinks' },
  { name: 'Ninth Moon Bead', price: 1650, rarity: 0.9, deep: 0.6, moon: 1.0, calm: 0.3, note: 'a small held moon' },
  { name: 'Lantern Heart', price: 2200, rarity: 1.1, deep: 0.8, moon: 1.3, calm: 0.4, note: 'the light itself, hooked' },
];

// Rods: cast reach (0..1 of the water), reel speed, tension tolerance.
export const RODS = [
  { name: 'Hazel Switch', price: 0, reach: 0.62, reel: 1.0, tough: 1.0, note: 'cut from the hedge' },
  { name: 'Millwright Rod', price: 180, reach: 0.72, reel: 1.15, tough: 1.1, note: 'true and patient' },
  { name: 'Saltmarsh Cane', price: 420, reach: 0.8, reel: 1.3, tough: 1.2, note: 'bends, never breaks' },
  { name: 'Glassreed Wand', price: 800, reach: 0.88, reel: 1.45, tough: 1.3, note: 'feels every nibble' },
  { name: 'Copperfall Pike Rod', price: 1400, reach: 0.95, reel: 1.65, tough: 1.45, note: 'built for kings' },
  { name: 'Tidelantern Rod', price: 2400, reach: 1.0, reel: 1.9, tough: 1.65, note: 'the moon pulls, it holds' },
];

// Lanterns: light radius in px; moon species rise inside it after dusk.
export const LANTERNS = [
  { name: 'Pocket Candle', price: 0, radius: 90, note: 'a brave little flame' },
  { name: 'Dock Lantern', price: 200, radius: 140, note: 'steady in the breeze' },
  { name: 'Moonfen Lamp', price: 600, radius: 200, note: 'white as fen flowers' },
  { name: 'Tidelantern', price: 1500, radius: 280, note: 'the tide turns toward it' },
];

export const WEATHERS = [
  { id: 'clear', name: 'Clear', bite: 1.0, note: 'flat light, honest fish' },
  { id: 'breeze', name: 'Breeze', bite: 1.15, note: 'ripples hide the line' },
  { id: 'rain', name: 'Rain', bite: 1.3, note: 'fish rise to the drumming' },
  { id: 'mist', name: 'Mist', bite: 1.2, note: 'moon fish wander in' },
  { id: 'storm', name: 'Storm edge', bite: 0.8, note: 'wild water, wilder fish' },
];

// 18 quests: kind drives the counter in world.js; reward is coins.
export const QUESTS = [
  { name: 'First Light', text: 'Catch 3 fish in a day', kind: 'dayCatch', target: 3, reward: 30 },
  { name: 'A Full Creel', text: 'Catch 10 fish in a day', kind: 'dayCatch', target: 10, reward: 90 },
  { name: 'The Long Day', text: 'Catch 20 fish in a day', kind: 'dayCatch', target: 20, reward: 220 },
  { name: 'Something Rare', text: 'Land a Rare or better fish', kind: 'rarity', target: 3, reward: 80 },
  { name: 'Epic Reading', text: 'Land an Epic or better fish', kind: 'rarity', target: 4, reward: 200 },
  { name: 'Legend', text: 'Land a Legendary fish', kind: 'rarity', target: 5, reward: 600 },
  { name: 'Heavy Hands', text: 'Land a fish over 5 kg', kind: 'weight', target: 5, reward: 120 },
  { name: 'The Big One', text: 'Land a fish over 12 kg', kind: 'weight', target: 12, reward: 350 },
  { name: 'Moonrise', text: 'Catch a moon fish in lantern light', kind: 'moon', target: 1, reward: 140 },
  { name: 'Moon Collector', text: 'Catch 5 moon fish (all time)', kind: 'moonTotal', target: 5, reward: 400 },
  { name: 'Deep Water', text: 'Catch a deep-water fish', kind: 'deep', target: 1, reward: 110 },
  { name: 'Perfect Strike', text: 'Hook a fish in the first blink of the bite', kind: 'perfect', target: 1, reward: 100 },
  { name: 'Steady Hand', text: 'Land a fish without tension passing 85', kind: 'steady', target: 1, reward: 130 },
  { name: 'Worth the Day', text: 'A day worth 300 coins', kind: 'dayValue', target: 300, reward: 150 },
  { name: 'Golden Day', text: 'A day worth 900 coins', kind: 'dayValue', target: 900, reward: 450 },
  { name: 'New Waters', text: 'Unlock a second water', kind: 'waters', target: 2, reward: 100 },
  { name: 'Every Shore', text: 'Unlock all 6 waters', kind: 'waters', target: 6, reward: 800 },
  { name: 'The Collection', text: 'Record 18 species in the book', kind: 'species', target: 18, reward: 500 },
];

// Day clock: minutes from midnight. A day runs 05:00 -> 23:00.
export const DAY_START = 5 * 60, DAY_END = 23 * 60;
export function phaseOf(minutes) {
  if (minutes < 7 * 60) return 'Dawn';
  if (minutes < 17 * 60) return 'Day';
  if (minutes < 19.5 * 60) return 'Dusk';
  return 'Night';
}
export const isDark = (minutes) => minutes >= 17.5 * 60 || minutes < 6 * 60;
// Tide height 0..1 and its label, from the clock: two tides a day.
export function tideOf(minutes) {
  const t = (minutes - DAY_START) / (DAY_END - DAY_START);
  const height = 0.5 + 0.5 * Math.sin(t * Math.PI * 4 - Math.PI / 2);
  const rising = Math.cos(t * Math.PI * 4 - Math.PI / 2) > 0;
  const label = height > 0.85 ? 'High tide' : height < 0.15 ? 'Low tide' : rising ? 'Flood tide' : 'Ebb tide';
  return { height, rising, label };
}
export const fmtClock = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`;
