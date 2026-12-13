# TIDELANTERN — the moon pulls the fish

[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/cashbags/makefun-best-fishing-game-20261213/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/cashbags/makefun-best-fishing-game-20261213/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

**6 waters, 36 species, 12 lures, 6 rods, 4 lanterns, 18 quests — and a tide clock: after dusk the moon fish only rise inside your lantern light.**

You fish the docks of six named waters, from Embermill Pond to the Starless Deep, where your lantern is the only moon. Charge the cast and choose your water — shallows, mid-water, or the deep where the heavy fish feed. Then read the bobber: nibbles lie, and only the true bite splashes. Strike, and the reel becomes a reading test — the fish calms, runs and leaps, the line tension climbs toward the red, and you ease off or it snaps.

## Play it

Open `game/index.html` in desktop Chrome — no build step, no network request, works offline.

- **Cast:** hold `SPACE` or the mouse to charge, release to throw
- **Strike:** `SPACE` / click on the big splash and the **!** — never on a nibble
- **Reel:** hold to reel, release to ease tension, `←`/`→` steer the fish in the lantern light
- **Screens:** `S` shop · `L` day log · `B` collection book · `T` waters · `P` pause · `R` restart day · `M` mute · `1`–`6` choose a water

## What is in the game

- **The signature mechanic — tide clock + lantern:** the tide floods and ebbs with the day's clock and moves which fish feed; weather turns (clear, breeze, rain, mist, storm edge) and dawn/dusk bite harder. After dark, moon species — the Tideglass Eel, Mother of Moths, the Ninth Moon — rise only inside your lantern's pool of light, and a bigger lantern is a bigger hunting ground.
- **A cast that is a choice:** charge power picks shallows, mid-water or deep; deep fish and better lures change the odds, rods change reach, reel speed and how much tension the line forgives.
- **A bite you must read:** fake nibbles ripple the bobber; the true bite splashes with a **!** and a sub-second strike window — strike in the first blink for a perfect hook.
- **A reel you must read:** every fish has a mood — calm (reel!), run (ease off!), leap (hold steady!) — with live line-tension and stamina meters, a snapping line at 100, and steering to keep the fish in the light.
- **A counted day, worth something:** the HUD always shows fish caught and the day's worth in coins; the day log lists every catch with its hour, weight and value; the shop sells the creel and stocks 12 lures, 6 rods and 4 lanterns.
- **Progression that persists:** 6 waters unlock with coins, 36 species fill the collection book with counts and best weights, 18 quests pay out, and coins, gear, best day and collection survive in `localStorage`.
- **Polish:** species-shaped fish (bars, spots, scales, glow), sun/moon light paths on the water, rain and mist, splash particles, a creel that fills, and WebAudio synth — cast whoosh, bobber plip, bite splash, reel clicks, rarity chimes. No network, no assets, no library.

## Structure

`game/src/config.js` (waters, species, gear, quests) · `world.js` (state and rules) · `render.js` (all canvas drawing) · `input.js` (keyboard + mouse) · `audio.js` (synth) · `random.js` (seeded RNG) · `shots.js` (screenshot scenes) · `main.js` (boot and loop). `main.ts` hands the game in; `vendor/makefun-game.ts` is the kit library, unchanged.

Built for the make.fun fishing-game competition: https://make.fun/bounty/best-fishing-game-20261213-1200 — join make.fun here: https://make.fun/r/qrg7fvky
