// main.js — TIDELANTERN boot: canvas fit, fixed-step loop, action wiring.
// Static and offline: no fetch, no external asset, keyboard + mouse.
import { createGame, update, doAction, pressCast, releaseCast, VIEW } from './world.js';
import { draw } from './render.js';
import { makeInput } from './input.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const game = createGame(params.get('seed') || 'tidelantern-20261213');
if (params.get('shot')) { game.shotMode = true; applyShot(game, params.get('shot')); }

function fit() {
  const scale = Math.min(innerWidth / VIEW.w, innerHeight / VIEW.h);
  canvas.width = Math.round(VIEW.w * scale * devicePixelRatio);
  canvas.height = Math.round(VIEW.h * scale * devicePixelRatio);
  canvas.style.width = `${VIEW.w * scale}px`;
  canvas.style.height = `${VIEW.h * scale}px`;
  canvas.style.left = `${(innerWidth - VIEW.w * scale) / 2}px`;
  canvas.style.top = `${(innerHeight - VIEW.h * scale) / 2}px`;
  canvas.style.position = 'fixed';
}
addEventListener('resize', fit); fit();

const input = makeInput(canvas, game, {
  action: (a) => doAction(game, a),
  press: () => pressCast(game),
  release: () => releaseCast(game),
});

let last = performance.now(), acc = 0, announced = '';
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  acc += dt;
  const step = 1 / 60;
  while (acc >= step) { update(game, step, input.pollSteer()); acc -= step; }
  const sx = canvas.width / VIEW.w, sy = canvas.height / VIEW.h;
  ctx.setTransform(sx, 0, 0, sy, 0, 0);
  draw(game, ctx);
  const line = `${game.screen} ${game.phase} caught ${game.caughtCount} day worth ${game.dayValue}`;
  if (line !== announced) { announced = line; status.textContent = line; }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
// Test/capture handle: state is read-only from outside the game.
window.__tidelantern = game;
