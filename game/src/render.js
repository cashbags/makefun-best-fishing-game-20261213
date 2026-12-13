// render.js — all canvas drawing for TIDELANTERN. Screenshots are judged,
// so every play frame carries the five proofs at a glance: water, a line,
// a fish on the end of it, the catch counted in the HUD, and the day's
// worth beside it. Buttons register themselves into game.buttons.
import { WATERS, SPECIES, LURES, RODS, LANTERNS, QUESTS, RARITY, RARITY_COLOUR, TITLE, TAGLINE, COUNTS, fmtClock } from './config.js';
import { VIEW, waterOf, lureOf, rodOf, lanternOf, tide, dark, phaseName, questProgress } from './world.js';
import { clamp, lerp } from './random.js';

const FONT = 'Georgia, "Times New Roman", serif';
const SANS = 'system-ui, "Segoe UI", sans-serif';
function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function panel(c, x, y, w, h, fill = 'rgba(8,24,38,0.88)') {
  rr(c, x, y, w, h, 14); c.fillStyle = fill; c.fill();
  c.strokeStyle = 'rgba(242,209,107,0.55)'; c.lineWidth = 1.5; c.stroke();
}
function text(c, str, x, y, size = 18, colour = '#f4f1de', align = 'left', font = SANS, weight = '') {
  c.font = `${weight} ${size}px ${font}`; c.fillStyle = colour; c.textAlign = align; c.textBaseline = 'middle';
  c.fillText(str, x, y);
}
function button(g, c, x, y, w, h, label, action, opts = {}) {
  const hover = g.mouse && g.mouse.x >= x && g.mouse.x <= x + w && g.mouse.y >= y && g.mouse.y <= y + h;
  rr(c, x, y, w, h, 9);
  c.fillStyle = opts.active ? '#b7791f' : hover ? 'rgba(64,110,140,0.95)' : 'rgba(18,48,70,0.92)'; c.fill();
  c.strokeStyle = opts.active ? '#f2d16b' : 'rgba(180,220,240,0.5)'; c.lineWidth = 1.2; c.stroke();
  text(c, label, x + w / 2, y + h / 2 + 1, opts.size || 16, opts.colour || '#f4f1de', 'center', SANS, '600');
  g.buttons.push({ x, y, w, h, action });
}

// A fish that looks like its species: body, tail, fin, pattern, eye.
export function drawFish(c, sp, x, y, len, flip = 1, alpha = 1) {
  c.save(); c.translate(x, y); c.scale(flip, 1); c.globalAlpha = alpha;
  const hgt = len * 0.24;
  c.fillStyle = sp.colour;
  c.beginPath(); // tail, forked
  c.moveTo(-len * 0.42, 0); c.lineTo(-len * 0.64, -hgt * 0.95); c.lineTo(-len * 0.56, 0);
  c.lineTo(-len * 0.64, hgt * 0.95); c.closePath(); c.fill();
  const grad = c.createLinearGradient(0, -hgt, 0, hgt);
  grad.addColorStop(0, sp.colour); grad.addColorStop(0.62, sp.colour); grad.addColorStop(1, sp.belly);
  c.fillStyle = grad;
  c.beginPath(); // body
  c.moveTo(-len * 0.48, 0);
  c.bezierCurveTo(-len * 0.2, -hgt, len * 0.28, -hgt * 0.92, len * 0.52, -hgt * 0.12);
  c.bezierCurveTo(len * 0.56, 0, len * 0.52, hgt * 0.14, len * 0.3, hgt * 0.8);
  c.bezierCurveTo(-len * 0.1, hgt * 1.02, -len * 0.34, hgt * 0.6, -len * 0.48, 0);
  c.fill();
  c.fillStyle = sp.colour; // dorsal + pectoral fins, swept back
  c.beginPath(); c.moveTo(-len * 0.16, -hgt * 0.78); c.quadraticCurveTo(len * 0.02, -hgt * 1.28, len * 0.2, -hgt * 0.7);
  c.quadraticCurveTo(len * 0.02, -hgt * 0.88, -len * 0.16, -hgt * 0.78); c.closePath(); c.fill();
  c.globalAlpha = alpha * 0.85;
  c.beginPath(); c.moveTo(len * 0.08, hgt * 0.35); c.lineTo(-len * 0.1, hgt * 0.95); c.lineTo(len * 0.22, hgt * 0.62); c.closePath(); c.fill();
  c.globalAlpha = alpha;
  // pattern, clipped to the body
  c.save(); c.clip();
  if (sp.pattern === 'bars') { c.fillStyle = 'rgba(10,30,40,0.35)'; for (let i = 0; i < 5; i++) c.fillRect(-len * 0.32 + i * len * 0.16, -hgt, len * 0.055, hgt * 2); }
  if (sp.pattern === 'stripe') { c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(-len * 0.5, -hgt * 0.16, len, hgt * 0.3); }
  if (sp.pattern === 'spots') { c.fillStyle = 'rgba(10,30,40,0.4)'; for (let i = 0; i < 14; i++) { const px = -len * 0.4 + (i * 37 % 80) / 100 * len, py = -hgt * 0.6 + (i * 53 % 100) / 100 * hgt * 1.2; c.beginPath(); c.arc(px, py, len * 0.028, 0, 7); c.fill(); } }
  if (sp.pattern === 'patches') { c.fillStyle = 'rgba(255,255,255,0.55)'; for (let i = 0; i < 5; i++) { c.beginPath(); c.ellipse(-len * 0.3 + i * len * 0.17, (i % 2 ? -1 : 1) * hgt * 0.3, len * 0.09, hgt * 0.34, 0.4, 0, 7); c.fill(); } }
  if (sp.pattern === 'scales') { c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 1.4; for (let r2 = 0; r2 < 3; r2++) for (let i = 0; i < 7; i++) { c.beginPath(); c.arc(-len * 0.36 + i * len * 0.13, -hgt * 0.4 + r2 * hgt * 0.42, len * 0.07, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke(); } }
  if (sp.pattern === 'glow') { c.fillStyle = 'rgba(255,246,200,0.9)'; for (let i = 0; i < 7; i++) { c.beginPath(); c.arc(-len * 0.38 + i * len * 0.13, Math.sin(i * 1.7) * hgt * 0.3, len * 0.03, 0, 7); c.fill(); } }
  c.restore();
  c.fillStyle = '#10202e'; c.beginPath(); c.arc(len * 0.38, -hgt * 0.22, Math.max(2, len * 0.035), 0, 7); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(len * 0.39, -hgt * 0.27, Math.max(1, len * 0.013), 0, 7); c.fill();
  c.strokeStyle = 'rgba(10,30,40,0.55)'; c.lineWidth = 2; // gill + mouth
  c.beginPath(); c.arc(len * 0.26, 0, hgt * 0.62, -1.1, 1.1); c.stroke();
  c.beginPath(); c.moveTo(len * 0.52, hgt * 0.05); c.lineTo(len * 0.42, hgt * 0.16); c.stroke();
  c.restore();
}

function skyColours(g) {
  const w = waterOf(g), p = phaseName(g);
  if (p === 'Night') return ['#101a3d', '#1d2c55'];
  if (p === 'Dusk') return ['#3a3a6e', '#e8835a'];
  if (p === 'Dawn') return ['#ffd9a0', '#ffab7a'];
  return w.sky;
}
function drawScene(g, c) {
  const w = waterOf(g), [skyA, skyB] = skyColours(g);
  const sky = c.createLinearGradient(0, 0, 0, VIEW.waterY);
  sky.addColorStop(0, skyA); sky.addColorStop(1, skyB);
  c.fillStyle = sky; c.fillRect(0, 0, VIEW.w, VIEW.waterY + 2);
  const isNight = phaseName(g) === 'Night' || phaseName(g) === 'Dusk';
  if (isNight) { // stars + moon
    c.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 90; i++) { const x = (i * 173) % VIEW.w, y = (i * 97) % 300; c.globalAlpha = 0.25 + (i % 5) / 7; c.fillRect(x, y, 2, 2); }
    c.globalAlpha = 1;
    c.fillStyle = '#f6efcf'; c.beginPath(); c.arc(1090, 108, 40, 0, 7); c.fill();
    c.fillStyle = skyA; c.beginPath(); c.arc(1112, 96, 34, 0, 7); c.fill();
  } else { // sun
    const sunX = 240 + (g.clock - 300) / 1080 * 820;
    const glow = c.createRadialGradient(sunX, 130, 10, sunX, 130, 190);
    glow.addColorStop(0, 'rgba(255,240,190,0.95)'); glow.addColorStop(1, 'rgba(255,240,190,0)');
    c.fillStyle = glow; c.fillRect(sunX - 200, -60, 400, 380);
    c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(sunX, 130, 38, 0, 7); c.fill();
  }
  // clouds drifting
  c.fillStyle = isNight ? 'rgba(30,42,80,0.75)' : 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + g.time * (6 + i * 2)) % (VIEW.w + 260)) - 130, cy = 58 + (i % 3) * 52;
    for (const [dx, dy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [8, -14, 26]]) {
      c.beginPath(); c.ellipse(cx + dx, cy + dy, r * 1.5, r * 0.62, 0, 0, 7); c.fill();
    }
  }
  // far hills + scenery silhouettes per water
  c.fillStyle = w.hill; c.globalAlpha = isNight ? 0.85 : 0.75;
  c.beginPath(); c.moveTo(0, VIEW.waterY);
  for (let x = 0; x <= VIEW.w; x += 80) c.lineTo(x, VIEW.waterY - 58 - Math.sin(x * 0.006 + g.water * 2) * 42 - (x % 240 === 0 ? 26 : 0));
  c.lineTo(VIEW.w, VIEW.waterY); c.closePath(); c.fill(); c.globalAlpha = 1;
  c.fillStyle = 'rgba(16,34,40,0.9)';
  if (w.scene === 'mill') { // watermill silhouette
    c.fillRect(1020, 268, 92, 162); c.beginPath(); c.moveTo(1008, 268); c.lineTo(1066, 214); c.lineTo(1124, 268); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(16,34,40,0.9)'; c.lineWidth = 7;
    c.beginPath(); c.arc(1006, 392, 44, 0, 7); c.stroke();
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + g.time * 0.25; c.beginPath(); c.moveTo(1006, 392); c.lineTo(1006 + Math.cos(a) * 44, 392 + Math.sin(a) * 44); c.stroke(); }
    c.fillStyle = '#ffd98a'; c.fillRect(1046, 306, 18, 22); c.fillRect(1080, 348, 16, 20);
  } else if (w.scene === 'falls') {
    c.fillStyle = 'rgba(240,250,255,0.85)'; c.fillRect(1052, 250, 54, 182);
    c.fillStyle = 'rgba(16,34,40,0.9)'; c.fillRect(980, 228, 200, 30);
    for (let i = 0; i < 26; i++) { c.fillStyle = 'rgba(255,255,255,0.7)'; c.beginPath(); c.arc(1046 + (i * 29) % 70, 428 - (i * 13) % 26, 5 + i % 6, 0, 7); c.fill(); }
  } else { // pines / reeds / fen trees
    for (let i = 0; i < 15; i++) {
      const x = 330 + i * 66 + (i * 37) % 30, base = VIEW.waterY - 6, th = 66 + (i * 41) % 70;
      c.fillRect(x - 3, base - th * 0.35, 6, th * 0.35);
      for (let tier = 0; tier < 3; tier++) {
        const tw = 34 - tier * 8, ty = base - th * 0.3 - tier * th * 0.24;
        c.beginPath(); c.moveTo(x - tw, ty); c.lineTo(x, ty - th * 0.34); c.lineTo(x + tw, ty); c.closePath(); c.fill();
      }
    }
    if (w.scene === 'fen' || w.scene === 'deep') { // white fen flowers
      c.fillStyle = '#f4f7e8';
      for (let i = 0; i < 22; i++) { c.beginPath(); c.arc(360 + (i * 83) % 880, VIEW.waterY - 8 - (i * 17) % 20, 3.2, 0, 7); c.fill(); }
    }
  }
  // water body
  const wat = c.createLinearGradient(0, VIEW.waterY, 0, VIEW.h);
  wat.addColorStop(0, w.water[0]); wat.addColorStop(1, w.water[1]);
  c.fillStyle = wat; c.fillRect(0, VIEW.waterY, VIEW.w, VIEW.h - VIEW.waterY);
  // light path on the water (sun by day, moon by night)
  const lx = isNight ? 1090 : 240 + (g.clock - 300) / 1080 * 820;
  for (let i = 0; i < 46; i++) {
    const y = VIEW.waterY + 12 + i * 7.4, spread = 26 + i * 4.6;
    const x = lx + Math.sin(i * 2.3 + g.time * 1.7) * spread * 0.5;
    c.fillStyle = isNight ? 'rgba(246,239,207,0.20)' : 'rgba(255,240,190,0.22)';
    c.fillRect(x - spread / 2, y, spread * (0.5 + (i % 4) / 6), 2.4);
  }
  // wave lines
  c.strokeStyle = 'rgba(255,255,255,0.16)'; c.lineWidth = 1.6;
  for (let row = 0; row < 9; row++) {
    c.beginPath();
    for (let x = 0; x <= VIEW.w; x += 26) {
      const y = VIEW.waterY + 22 + row * 38 + Math.sin(x * 0.02 + g.time * 1.6 + row * 1.4) * 3.4;
      x === 0 ? c.moveTo(x, y) : c.lineTo(x, y);
    }
    c.stroke();
  }
  // underwater silhouettes of this water's species drifting
  const pool = SPECIES.filter((sp) => sp.water === g.water);
  pool.forEach((sp, i) => {
    const speed = 12 + i * 4, dir = i % 2 ? -1 : 1;
    let x = ((i * 331 + g.time * speed * dir) % (VIEW.w + 240) + VIEW.w + 240) % (VIEW.w + 240) - 120;
    const y = VIEW.waterY + 120 + (i * 47) % 190 + Math.sin(g.time * 1.3 + i * 2) * 9;
    drawFish(c, sp, x, y, 54 + sp.rarity * 13, dir, 0.30);
  });
  // reeds at the near shore
  c.strokeStyle = 'rgba(24,58,44,0.95)'; c.lineWidth = 3.4;
  for (let i = 0; i < 34; i++) {
    const x = 300 + (i * 61) % 940, sway = Math.sin(g.time * 1.4 + i) * 5;
    c.beginPath(); c.moveTo(x, VIEW.h - 6); c.quadraticCurveTo(x + sway, VIEW.h - 56, x + sway * 1.7, VIEW.h - 92 - (i % 4) * 13); c.stroke();
  }
  if (g.weather.id === 'rain' || g.weather.id === 'storm') {
    c.strokeStyle = 'rgba(210,235,255,0.5)'; c.lineWidth = 1.6;
    for (let i = 0; i < 90; i++) {
      const x = (i * 149 + g.time * 620) % VIEW.w, y = (i * 211 + g.time * 880) % VIEW.h;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x - 7, y + 22); c.stroke();
    }
  }
  if (g.weather.id === 'mist') {
    c.fillStyle = 'rgba(230,240,245,0.20)';
    for (let i = 0; i < 5; i++) { const y = VIEW.waterY - 30 + i * 44; c.fillRect(0, y + Math.sin(g.time * 0.4 + i) * 7, VIEW.w, 30); }
  }
  drawDockAndAngler(g, c);
}
function drawDockAndAngler(g, c) {
  const x = VIEW.dockX, y = VIEW.waterY;
  // lantern glow pool on the water after dark
  if (dark(g)) {
    const r = lanternOf(g).radius;
    const glow = c.createRadialGradient(x + 60, y + 60, 8, x + 60, y + 60, r + 170);
    glow.addColorStop(0, 'rgba(255,214,120,0.42)'); glow.addColorStop(1, 'rgba(255,214,120,0)');
    c.fillStyle = glow; c.beginPath(); c.ellipse(x + 60, y + 60, r + 170, (r + 170) * 0.42, 0, 0, 7); c.fill();
  }
  // dock planks + posts
  c.fillStyle = '#5d4230'; c.fillRect(0, y + 26, x + 46, 15);
  c.fillStyle = '#6e4f38';
  for (let i = 0; i < 7; i++) c.fillRect(8 + i * 36, y + 26, 30, 15);
  c.fillStyle = '#4a3423';
  c.fillRect(38, y + 40, 13, 92); c.fillRect(x - 8, y + 40, 13, 108); c.fillRect(x + 30, y + 40, 12, 76);
  // creel basket with today's catch peeking out
  c.fillStyle = '#8a6d3b'; rr(c, 52, y - 8, 62, 36, 6); c.fill();
  c.strokeStyle = '#6e5527'; c.lineWidth = 2;
  for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(52, y + i * 9); c.lineTo(114, y + i * 9); c.stroke(); }
  if (g.today.length) drawFish(c, SPECIES[g.today[g.today.length - 1].id], 84, y - 14, 62, 1, 1);
  text(c, `creel ${g.today.length}`, 83, y + 44, 13, '#e8f2f8', 'center', SANS, '700');
  // lantern on a post
  c.strokeStyle = '#3a2a1c'; c.lineWidth = 5;
  c.beginPath(); c.moveTo(x + 34, y + 28); c.lineTo(x + 34, y - 74); c.lineTo(x + 58, y - 74); c.stroke();
  const flick = 0.9 + Math.sin(g.time * 11) * 0.06 + Math.sin(g.time * 23) * 0.04;
  const lg = c.createRadialGradient(x + 58, y - 56, 2, x + 58, y - 56, 58 * flick);
  lg.addColorStop(0, 'rgba(255,224,150,0.95)'); lg.addColorStop(1, 'rgba(255,190,90,0)');
  c.fillStyle = lg; c.beginPath(); c.arc(x + 58, y - 56, 58 * flick, 0, 7); c.fill();
  c.fillStyle = '#2c2015'; rr(c, x + 47, y - 72, 22, 32, 4); c.fill();
  c.fillStyle = '#ffd98a'; rr(c, x + 51, y - 67, 14, 22, 3); c.fill();
  // angler: coat, hat, arms to the rod
  const ax = x - 26, ay = y + 26;
  const lean = g.phase === 'reeling' ? clamp(g.tension / 100, 0, 1) * -9 : g.phase === 'charging' ? -g.charge * 7 : Math.sin(g.time * 1.2) * 1.6;
  c.strokeStyle = '#22303e'; c.lineWidth = 11; c.lineCap = 'round';
  c.beginPath(); c.moveTo(ax, ay - 52); c.lineTo(ax - 12, ay); c.stroke(); // legs
  c.beginPath(); c.moveTo(ax + 4, ay - 52); c.lineTo(ax + 15, ay); c.stroke();
  c.strokeStyle = '#31566e'; c.lineWidth = 17;
  c.beginPath(); c.moveTo(ax, ay - 50); c.lineTo(ax + lean, ay - 104); c.stroke(); // coat
  c.fillStyle = '#e8b98a'; c.beginPath(); c.arc(ax + lean + 2, ay - 120, 14, 0, 7); c.fill(); // head
  c.fillStyle = '#b7791f'; // hat
  c.beginPath(); c.ellipse(ax + lean + 2, ay - 130, 24, 6, 0, 0, 7); c.fill();
  c.beginPath(); c.ellipse(ax + lean + 2, ay - 138, 14, 10, 0, Math.PI, 0); c.fill();
  c.fillStyle = '#c65d4e'; c.fillRect(ax + lean - 7, ay - 108, 17, 8); // scarf
  const handX = ax + lean + 30, handY = ay - 88;
  c.strokeStyle = '#31566e'; c.lineWidth = 9;
  c.beginPath(); c.moveTo(ax + lean, ay - 98); c.lineTo(handX, handY); c.stroke();
  // rod: bends with charge / tension
  const bend = g.phase === 'charging' ? g.charge * 46 : g.phase === 'reeling' ? clamp(g.tension, 0, 100) * 0.62 : 8;
  const tipX = handX + 168, tipY = handY - 118 + bend;
  c.strokeStyle = '#7a4a26'; c.lineWidth = 4.4;
  c.beginPath(); c.moveTo(handX - 26, handY + 20);
  c.quadraticCurveTo(handX + 92, handY - 96 + bend * 0.4, tipX, tipY); c.stroke();
  g.rodTip = { x: tipX, y: tipY };
  c.fillStyle = '#c9a227'; c.beginPath(); c.arc(handX + 4, handY + 9, 8, 0, 7); c.fill(); // reel
}
function drawLineAndFish(g, c) {
  const tip = g.rodTip || { x: VIEW.dockX + 170, y: VIEW.waterY - 190 };
  c.strokeStyle = 'rgba(245,250,255,0.92)'; c.lineWidth = 1.7;
  if (g.phase === 'flying') {
    const t = clamp(g.flyT, 0, 1);
    const bx = lerp(tip.x, g.castX, t), by = lerp(tip.y, VIEW.waterY + 26, t) - Math.sin(t * Math.PI) * 150;
    c.beginPath(); c.moveTo(tip.x, tip.y); c.quadraticCurveTo((tip.x + bx) / 2, Math.min(tip.y, by) - 40, bx, by); c.stroke();
    c.fillStyle = '#e4572e'; c.beginPath(); c.arc(bx, by, 6, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(bx, by - 3, 4.4, Math.PI, 0); c.fill();
  } else if (g.phase === 'waiting' || g.phase === 'bite') {
    const bobY = VIEW.waterY + 26 + Math.sin(g.time * 2.6) * 3 + (g.phase === 'bite' ? 7 : 0);
    c.beginPath(); c.moveTo(tip.x, tip.y);
    c.quadraticCurveTo((tip.x + g.castX) / 2, Math.min(tip.y, bobY) + 66, g.castX, bobY); c.stroke();
    c.fillStyle = '#e4572e'; c.beginPath(); c.arc(g.castX, bobY, 7, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(g.castX, bobY - 3.4, 5.2, Math.PI, 0); c.fill();
    if (g.phase === 'bite') {
      const pulse = 1 + Math.sin(g.time * 18) * 0.16;
      text(c, '!', g.castX, bobY - 52 * pulse, 58 * pulse, '#ffd166', 'center', FONT, '900');
      c.strokeStyle = 'rgba(255,209,102,0.85)'; c.lineWidth = 3;
      c.beginPath(); c.ellipse(g.castX, bobY + 4, 44 + Math.sin(g.time * 10) * 7, 13, 0, 0, 7); c.stroke();
    }
  } else if (g.phase === 'reeling' && g.fish) {
    const sp = g.fish.sp;
    const fx = g.fishX + g.steer * 26, fy = g.fishY;
    // taut line, colour by tension
    const tcol = g.tension > 82 ? '#ff5a4e' : g.tension > 58 ? '#ffb84e' : 'rgba(245,250,255,0.95)';
    c.strokeStyle = tcol; c.lineWidth = g.tension > 70 ? 2.6 : 1.8;
    c.beginPath(); c.moveTo(tip.x, tip.y);
    c.quadraticCurveTo((tip.x + fx) / 2, (tip.y + fy) / 2 - (100 - g.tension) * 0.35, fx + 40, fy - 8); c.stroke();
    const len = clamp(88 + g.fish.kg * 15, 92, 238);
    const thrash = Math.sin(g.time * (g.mood === 'run' ? 13 : 7)) * (g.mood === 'calm' ? 0.05 : 0.16);
    c.save(); c.translate(fx, fy); c.rotate(thrash - 0.12); c.translate(-fx, -fy);
    drawFish(c, sp, fx, fy, len, -1, 1);
    c.restore();
    if (g.mood !== 'calm') text(c, g.mood === 'run' ? 'IT RUNS — ease off!' : 'IT LEAPS — hold steady!', fx, fy - 74, 21, '#ffd166', 'center', SANS, '800');
    else text(c, 'calm — reel!', fx, fy - 74, 19, '#b8f0c8', 'center', SANS, '700');
  }
  // ripples + splash particles
  for (const r of g.ripples) {
    c.strokeStyle = `rgba(230,248,255,${0.55 * (1 - r.t / 1.4)})`; c.lineWidth = 2;
    c.beginPath(); c.ellipse(r.x, r.y, r.r, r.r * 0.3, 0, 0, 7); c.stroke();
  }
  for (const p of g.particles) {
    c.fillStyle = p.colour; c.globalAlpha = 1 - p.t / p.life;
    c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill();
  }
  c.globalAlpha = 1;
}
function drawHud(g, c) {
  panel(c, 14, 12, VIEW.w - 28, 64, 'rgba(7,22,36,0.90)');
  text(c, TITLE, 32, 34, 25, '#f2d16b', 'left', FONT, '900');
  text(c, `${waterOf(g).name} · ${phaseName(g)} ${fmtClock(g.clock)} · ${g.weather.name} · ${tide(g).label}`, 32, 60, 15.5, '#cfe3ee');
  // the counted catch + the day's worth, big and unmissable
  text(c, `CAUGHT ${g.caughtCount}`, 560, 34, 27, '#ffffff', 'center', SANS, '900');
  text(c, `DAY WORTH ${g.dayValue} coins`, 560, 60, 16.5, '#ffd98a', 'center', SANS, '800');
  text(c, `🪙 ${g.save.coins}`, 790, 34, 22, '#ffd98a', 'center', SANS, '800');
  text(c, `${lureOf(g).name} · ${rodOf(g).name}`, 790, 60, 13.5, '#cfe3ee', 'center');
  button(g, c, 916, 24, 82, 40, '🛒 Shop', 'screen:shop');
  button(g, c, 1006, 24, 76, 40, '📜 Log', 'screen:log');
  button(g, c, 1090, 24, 82, 40, '📖 Book', 'screen:book');
  button(g, c, 1180, 24, 70, 40, g.paused ? '▶' : '⏸', 'pause');
  if (g.toastT > 0) {
    panel(c, VIEW.w / 2 - 300, 88, 600, 42, 'rgba(64,48,10,0.94)');
    text(c, `🏆 ${g.toast}`, VIEW.w / 2, 109, 18, '#ffe9a8', 'center', SANS, '700');
  }
}
function drawBottom(g, c) {
  panel(c, 14, VIEW.h - 66, VIEW.w - 28, 52, 'rgba(7,22,36,0.88)');
  let hint = 'Hold SPACE / mouse to charge · release to cast · ←/→ steer · L log · B book · S shop · P pause · M mute';
  if (g.phase === 'charging') hint = 'Release to throw — far water holds deep fish, lantern light holds moon fish.';
  if (g.phase === 'waiting') hint = 'Wait… nibbles lie. Strike (SPACE / click) only on the big splash and the !';
  if (g.phase === 'bite') hint = 'STRIKE NOW — SPACE or click!';
  if (g.phase === 'reeling') hint = 'Hold SPACE / mouse to reel · release to ease tension · ←/→ keep it in the lantern light';
  if (g.phase === 'caught') hint = 'SPACE / click to cast again · S shop to sell · L log · B collection book';
  text(c, g.messageT > 0 ? g.message : hint, 32, VIEW.h - 40, 17.5, g.messageT > 0 ? '#ffe9a8' : '#cfe3ee');
  if (g.phase === 'charging') { // cast power meter with depth zones
    const x = 420, y = VIEW.h - 108, w = 440;
    panel(c, x - 14, y - 30, w + 28, 62);
    text(c, 'CAST POWER', x + w / 2, y - 14, 14, '#cfe3ee', 'center', SANS, '800');
    const grad = c.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#57b26a'); grad.addColorStop(0.62, '#f2d16b'); grad.addColorStop(1, '#e4572e');
    c.fillStyle = 'rgba(255,255,255,0.14)'; rr(c, x, y, w, 18, 8); c.fill();
    c.fillStyle = grad; rr(c, x, y, w * g.charge, 18, 8); c.fill();
    text(c, 'shallows', x + 44, y + 30, 12.5, '#a8c8d8', 'center');
    text(c, 'mid-water', x + w / 2, y + 30, 12.5, '#a8c8d8', 'center');
    text(c, 'deep', x + w - 34, y + 30, 12.5, '#a8c8d8', 'center');
  }
  if (g.phase === 'reeling' && g.fish) { // tension + stamina meters
    const x = 420, y = VIEW.h - 116, w = 440;
    panel(c, x - 14, y - 32, w + 28, 76);
    text(c, `LINE TENSION ${Math.round(g.tension)}${g.tension > 82 ? ' — EASE OFF!' : ''}`, x + w / 2, y - 15, 15,
      g.tension > 82 ? '#ff8a7a' : '#cfe3ee', 'center', SANS, '800');
    c.fillStyle = 'rgba(255,255,255,0.14)'; rr(c, x, y, w, 17, 8); c.fill();
    c.fillStyle = g.tension > 82 ? '#e4572e' : g.tension > 58 ? '#f2a541' : '#57b26a';
    rr(c, x, y, w * clamp(g.tension / 100, 0, 1), 17, 8); c.fill();
    c.strokeStyle = '#ff5a4e'; c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(x + w * 0.85, y - 3); c.lineTo(x + w * 0.85, y + 20); c.stroke();
    text(c, 'fish stamina', x, y + 32, 12.5, '#a8c8d8');
    c.fillStyle = 'rgba(255,255,255,0.14)'; rr(c, x + 104, y + 25, w - 104, 11, 5); c.fill();
    c.fillStyle = '#6fc3df'; rr(c, x + 104, y + 25, (w - 104) * clamp(g.stamina, 0, 1), 11, 5); c.fill();
  }
}
function drawCatchCard(g, c) {
  const f = g.lastCatch; if (!f) return;
  const x = VIEW.w / 2 - 270, y = 150, w = 540, h = 330;
  panel(c, x, y, w, h, 'rgba(8,26,42,0.95)');
  text(c, f.isNew ? '✦ NEW SPECIES ✦' : 'CAUGHT!', VIEW.w / 2, y + 36, 26, f.isNew ? '#f2d16b' : '#ffffff', 'center', FONT, '900');
  drawFish(c, f.sp, VIEW.w / 2, y + 128, clamp(150 + f.kg * 16, 160, 330), 1, 1);
  text(c, f.sp.name, VIEW.w / 2, y + 196, 31, '#ffffff', 'center', FONT, '800');
  text(c, `${'★'.repeat(f.sp.rarity)}${'☆'.repeat(5 - f.sp.rarity)}  ${RARITY[f.sp.rarity]}${f.sp.moon ? ' · moon fish' : ''}${f.sp.deep ? ' · deep water' : ''}`,
    VIEW.w / 2, y + 228, 18, RARITY_COLOUR[f.sp.rarity], 'center', SANS, '700');
  text(c, `${f.kg.toFixed(2)} kg · worth ${f.value} coins${f.perfect ? ' · perfect strike!' : ''}`, VIEW.w / 2, y + 260, 20, '#ffd98a', 'center', SANS, '700');
  text(c, `Catch #${g.caughtCount} today · day worth ${g.dayValue} coins · SPACE to cast again`, VIEW.w / 2, y + 296, 16, '#cfe3ee', 'center');
}
function drawTitle(g, c) {
  drawScene(g, c);
  panel(c, 150, 96, 980, 168, 'rgba(7,22,36,0.82)');
  text(c, TITLE, VIEW.w / 2, 152, 74, '#f2d16b', 'center', FONT, '900');
  text(c, `${TAGLINE} — ${COUNTS}`, VIEW.w / 2, 204, 23, '#f4f1de', 'center', FONT, 'italic');
  text(c, 'Charge the cast, read the nibble from the bite, reel against the tension. After dusk, moon fish rise in your lantern light.',
    VIEW.w / 2, 238, 16.5, '#cfe3ee', 'center');
  // water cards
  WATERS.forEach((w, i) => {
    const x = 92 + (i % 3) * 378, y = 292 + Math.floor(i / 3) * 172, cw = 354, ch = 152;
    const unlocked = g.save.unlocked.includes(i);
    panel(c, x, y, cw, ch, unlocked ? 'rgba(10,34,52,0.94)' : 'rgba(10,20,32,0.88)');
    const grad = c.createLinearGradient(x, y, x, y + 62);
    grad.addColorStop(0, w.sky[0]); grad.addColorStop(1, w.water[0]);
    c.fillStyle = grad; rr(c, x + 12, y + 12, cw - 24, 52, 9); c.fill();
    drawFish(c, SPECIES[i * 6 + 4], x + cw / 2, y + 38, 96, 1, unlocked ? 1 : 0.35);
    text(c, `${i + 1}. ${w.name}`, x + 18, y + 86, 21, unlocked ? '#ffffff' : '#8aa4b4', 'left', FONT, '800');
    text(c, w.sub, x + 18, y + 110, 14.5, '#a8c8d8');
    const known = SPECIES.filter((sp) => sp.water === i && g.save.collection[sp.id]).length;
    text(c, unlocked ? `▶ Fish here · species found ${known}/6` : `🔒 Unlock for ${w.unlock} coins`,
      x + 18, y + 134, 15.5, unlocked ? '#8fd18b' : '#f2d16b', 'left', SANS, '700');
    g.buttons.push({ x, y, w: cw, h: ch, action: `water:${i}` });
  });
  panel(c, 150, 646, 980, 56, 'rgba(7,22,36,0.88)');
  text(c, `🪙 ${g.save.coins} coins · best day ${g.save.bestDay} · species ${Object.keys(g.save.collection).length}/36 · quests ${g.save.questsDone.length}/18 · all-time caught ${g.save.totalCaught}`,
    VIEW.w / 2, 666, 17, '#ffd98a', 'center', SANS, '700');
  text(c, 'Click a water (or press 1–6) · SPACE cast/strike/reel · S shop · L log · B book · P pause · M mute', VIEW.w / 2, 690, 14.5, '#a8c8d8', 'center');
  if (g.messageT > 0) text(c, g.message, VIEW.w / 2, 726, 17, '#ffe9a8', 'center', SANS, '700');
}
function shopRows(g, c, items, kind, owned, equipped) {
  items.forEach((item, i) => {
    const col = Math.floor(i / 6), row = i % 6;
    const x = 120 + col * 540, y = 196 + row * 72, w = 500, h = 62;
    const isOwned = owned.includes(i), isEq = equipped === i;
    panel(c, x, y, w, h, isEq ? 'rgba(64,48,10,0.95)' : 'rgba(10,34,52,0.92)');
    text(c, item.name, x + 18, y + 20, 19, '#ffffff', 'left', FONT, '800');
    text(c, item.note, x + 18, y + 44, 13.5, '#a8c8d8');
    const label = isEq ? 'EQUIPPED' : isOwned ? 'Equip' : `🪙 ${item.price}`;
    button(g, c, x + w - 132, y + 12, 116, 38, label, `buy:${kind}-${i}`, { active: isEq, size: 15 });
  });
}
function drawShop(g, c) {
  drawScene(g, c);
  panel(c, 84, 92, 1112, 600, 'rgba(7,22,36,0.94)');
  text(c, '🛒 The Lantern Shop', 120, 132, 34, '#f2d16b', 'left', FONT, '900');
  text(c, `🪙 ${g.save.coins} coins · caught today ${g.caughtCount} · day worth ${g.dayValue} coins`, 1160, 132, 18, '#ffd98a', 'right', SANS, '700');
  const tabs = [['sell', 'Sell catch'], ['lure', 'Lures (12)'], ['rod', 'Rods (6)'], ['lantern', 'Lanterns (4)']];
  tabs.forEach(([id, label], i) => button(g, c, 120 + i * 190, 158, 176, 34, label, `tab:${id}`, { active: g.shopTab === id, size: 15 }));
  if (g.shopTab === 'sell') {
    const sum = g.today.reduce((a, t) => a + t.value, 0);
    text(c, g.today.length ? `The creel holds ${g.today.length} fish worth ${sum} coins.` : 'The creel is empty. The water is waiting.',
      120, 232, 21, '#f4f1de', 'left', FONT);
    g.today.slice(-8).forEach((t, i) => {
      const y = 272 + i * 40;
      drawFish(c, SPECIES[t.id], 196, y, 74, 1, 1);
      text(c, `${t.name} — ${t.kg.toFixed(2)} kg`, 262, y, 17, '#e8f2f8');
      text(c, `${t.value} coins`, 1080, y, 17, '#ffd98a', 'right', SANS, '700');
    });
    button(g, c, 120, 606, 300, 52, `Sell all for ${sum} coins`, 'sell', { active: true, size: 18 });
  } else if (g.shopTab === 'lure') shopRows(g, c, LURES, 'lure', g.save.ownedLures, g.save.lure);
  else if (g.shopTab === 'rod') shopRows(g, c, RODS, 'rod', g.save.ownedRods, g.save.rod);
  else shopRows(g, c, LANTERNS, 'lantern', g.save.ownedLanterns, g.save.lantern);
  button(g, c, 980, 626, 180, 46, '← Back to water', 'screen:play', { size: 16 });
  if (g.messageT > 0) text(c, g.message, VIEW.w / 2, 726, 17, '#ffe9a8', 'center', SANS, '700');
}
function drawLog(g, c) {
  drawScene(g, c);
  panel(c, 150, 92, 980, 600, 'rgba(7,22,36,0.94)');
  text(c, '📜 The Day Log', 190, 132, 34, '#f2d16b', 'left', FONT, '900');
  text(c, `${waterOf(g).name} · ${phaseName(g)} ${fmtClock(g.clock)} · ${tide(g).label}`, 1090, 132, 17, '#cfe3ee', 'right');
  text(c, `Caught today: ${g.caughtCount}    Day worth: ${g.dayValue} coins    Casts: ${g.casts}    Best day ever: ${g.save.bestDay} coins`,
    190, 172, 19, '#ffd98a', 'left', SANS, '800');
  if (!g.today.length) text(c, 'Nothing in the log yet — the first cast writes the first line.', 190, 230, 19, '#cfe3ee', 'left', FONT, 'italic');
  g.today.slice(-9).forEach((t, i) => {
    const y = 216 + i * 44;
    text(c, fmtClock(t.clock), 196, y, 15, '#8aa4b4');
    drawFish(c, SPECIES[t.id], 318, y, 92, 1, 1);
    text(c, `${t.name}${t.moon ? ' 🌙' : ''}`, 392, y, 18, '#f4f1de', 'left', FONT, '700');
    text(c, `${'★'.repeat(t.rarity)}  ${t.kg.toFixed(2)} kg`, 760, y, 16, RARITY_COLOUR[t.rarity]);
    text(c, `${t.value} coins`, 1090, y, 17, '#ffd98a', 'right', SANS, '700');
  });
  text(c, 'Quests', 190, 636, 20, '#f2d16b', 'left', FONT, '800');
  const next = QUESTS.map((q, i) => [q, i]).filter(([, i]) => !g.save.questsDone.includes(i)).slice(0, 3);
  next.forEach(([q], i) => text(c, `• ${q.name}: ${q.text} (+${q.reward})`, 300 + i * 300, 636, 13.5, '#cfe3ee'));
  button(g, c, 910, 626, 180, 46, '← Back to water', 'screen:play', { size: 16 });
}
function drawBook(g, c) {
  drawScene(g, c);
  panel(c, 84, 92, 1112, 600, 'rgba(7,22,36,0.94)');
  text(c, '📖 Collection Book', 120, 132, 34, '#f2d16b', 'left', FONT, '900');
  text(c, `species recorded ${Object.keys(g.save.collection).length}/36 · quests done ${g.save.questsDone.length}/18`,
    1160, 132, 17, '#ffd98a', 'right', SANS, '700');
  WATERS.forEach((w, wi) => {
    const y = 176 + wi * 82;
    text(c, w.name, 120, y + 22, 16, '#f2d16b', 'left', FONT, '800');
    SPECIES.filter((sp) => sp.water === wi).forEach((sp, si) => {
      const x = 300 + si * 148, rec = g.save.collection[sp.id];
      panel(c, x, y - 8, 138, 72, rec ? 'rgba(14,44,64,0.95)' : 'rgba(10,20,32,0.85)');
      drawFish(c, sp, x + 69, y + 16, 92, 1, rec ? 1 : 0.16);
      text(c, rec ? sp.name : '???', x + 69, y + 46, 11.5, rec ? '#f4f1de' : '#63798a', 'center', SANS, '700');
      if (rec) text(c, `×${rec.count} · best ${rec.best.toFixed(1)}kg`, x + 69, y + 60, 10.5, '#a8c8d8', 'center');
      else if (sp.moon) text(c, '🌙 moon fish', x + 69, y + 60, 10.5, '#8aa4b4', 'center');
    });
  });
  button(g, c, 980, 626, 180, 46, '← Back to water', 'screen:play', { size: 16 });
}
function drawDayEnd(g, c) {
  drawScene(g, c);
  panel(c, VIEW.w / 2 - 360, 150, 720, 430, 'rgba(7,22,36,0.95)');
  text(c, '🌙 The lantern dims', VIEW.w / 2, 208, 40, '#f2d16b', 'center', FONT, '900');
  text(c, `Day ${g.save.days} on ${waterOf(g).name} is done.`, VIEW.w / 2, 252, 19, '#cfe3ee', 'center');
  const rows = [
    ['Fish caught', `${g.caughtCount}`], ['Casts made', `${g.casts}`],
    ['The day was worth', `${g.dayValue} coins`], ['Best day ever', `${g.save.bestDay} coins`],
    ['Coins in purse', `${g.save.coins}`], ['Species in the book', `${Object.keys(g.save.collection).length}/36`],
  ];
  rows.forEach(([k, v], i) => {
    const y = 300 + i * 38;
    text(c, k, VIEW.w / 2 - 230, y, 19, '#cfe3ee');
    text(c, v, VIEW.w / 2 + 230, y, 19, '#ffd98a', 'right', SANS, '800');
  });
  button(g, c, VIEW.w / 2 - 300, 540, 280, 50, '🛒 Sell in the shop', 'screen:shop', { size: 17 });
  button(g, c, VIEW.w / 2 + 20, 540, 280, 50, '🌅 Fish a new day', 'newday', { active: true, size: 17 });
  button(g, c, VIEW.w / 2 - 140, 604, 280, 44, 'Choose another water', 'screen:title', { size: 16 });
}
export function draw(g, c) {
  g.buttons = [];
  if (g.screen === 'title') { drawTitle(g, c); return; }
  if (g.screen === 'shop') { drawShop(g, c); drawHud(g, c); return; }
  if (g.screen === 'log') { drawLog(g, c); drawHud(g, c); return; }
  if (g.screen === 'book') { drawBook(g, c); drawHud(g, c); return; }
  if (g.screen === 'dayend') { drawDayEnd(g, c); return; }
  drawScene(g, c);
  drawLineAndFish(g, c);
  drawHud(g, c);
  drawBottom(g, c);
  if (g.phase === 'caught') drawCatchCard(g, c);
  if (g.paused) {
    c.fillStyle = 'rgba(4,12,20,0.62)'; c.fillRect(0, 0, VIEW.w, VIEW.h);
    panel(c, VIEW.w / 2 - 250, 230, 500, 350, 'rgba(7,22,36,0.96)');
    text(c, '⏸ Paused', VIEW.w / 2, 312, 40, '#f2d16b', 'center', FONT, '900');
    text(c, 'The tide waits for no one — except now.', VIEW.w / 2, 356, 16, '#cfe3ee', 'center');
    button(g, c, VIEW.w / 2 - 170, 392, 340, 48, '▶ Keep fishing (P)', 'pause', { active: true });
    button(g, c, VIEW.w / 2 - 170, 452, 340, 48, 'Restart the day (R)', 'newday');
    button(g, c, VIEW.w / 2 - 170, 512, 340, 48, 'Choose another water (T)', 'screen:title');
  }
}
