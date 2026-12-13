// input.js — keyboard + mouse, mapped to world actions. Hold state is
// shared: SPACE and the mouse button are the same hand on the rod.
export function makeInput(canvas, game, hooks) {
  const input = { hold: false, steer: 0, keys: new Set() };
  const toGame = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * 1280, y: (e.clientY - r.top) / r.height * 800 };
  };
  canvas.addEventListener('pointermove', (e) => { game.mouse = toGame(e); });
  canvas.addEventListener('pointerdown', (e) => {
    const p = toGame(e); game.mouse = p;
    const hit = [...game.buttons].reverse().find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
    if (hit) { hooks.action(hit.action); return; }
    if (game.screen === 'play' && !game.paused) { input.hold = true; hooks.press(); }
  });
  const release = () => { if (input.hold) { input.hold = false; hooks.release(); } };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointerleave', release);
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    input.keys.add(k);
    if (k === ' ' || k === 'enter') {
      e.preventDefault();
      if (game.screen === 'title' && k === 'enter') hooks.action('water:0');
      else if (game.screen === 'play' && !game.paused) { input.hold = true; hooks.press(); }
    }
    if (k >= '1' && k <= '6' && game.screen === 'title') hooks.action(`water:${+k - 1}`);
    if (k === 's') hooks.action(game.screen === 'shop' ? 'screen:play' : 'screen:shop');
    if (k === 'l') hooks.action(game.screen === 'log' ? 'screen:play' : 'screen:log');
    if (k === 'b') hooks.action(game.screen === 'book' ? 'screen:play' : 'screen:book');
    if (k === 'p' || k === 'escape') { if (game.screen === 'play') hooks.action('pause'); else hooks.action('screen:play'); }
    if (k === 'm') hooks.action('mute');
    if (k === 'r' && game.screen === 'play') hooks.action('newday');
    if (k === 't') hooks.action('screen:title');
  });
  window.addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase();
    input.keys.delete(k);
    if (k === ' ' || k === 'enter') release();
  });
  input.pollSteer = () => {
    input.steer = (input.keys.has('arrowright') || input.keys.has('d') ? 1 : 0)
      - (input.keys.has('arrowleft') || input.keys.has('a') ? 1 : 0);
    return input;
  };
  return input;
}
