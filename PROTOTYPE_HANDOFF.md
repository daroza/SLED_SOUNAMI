# Snowbound Sliders · Penguin Peak

Penguin Peak is the playable, single-player Level 01 browser prototype of Snowbound Sliders. Guide Pip from the 1,240 m summit to the finish line over a 2,250 m Christmas mountain descent. The sled keeps moving downhill after launch. The center trail gives beginners a clear way through, while side lines reward ice slaloms, airborne tricks and rooftop landings. The design target is about a minute on stock equipment.

[Play with automatic graphics](https://snowbound-sliders-ted.sounami.chatgpt.site/) · [Play with high graphics](https://snowbound-sliders-ted.sounami.chatgpt.site/?graphics=high)

## Run and controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Launch | Hold Space at the summit, then release | Tap **Launch Pip** for a quick start, or pull down on the snow and release to charge |
| Steer | A/D or Left/Right | Drag sideways on the snow |
| Brake and carve | Hold Shift or Down | Hold **Brake** |
| Hop and flip | Press Space, W or Up to hop, then use the jump input again in the air to flip | Tap **Jump**, then tap **Flip** in the air |
| Spin | Tap Space with Left/Right or A/D for a directional 180°. Hold the pair or tap again in the same direction during the same jump to extend to 360° | Tap **Spin** for 180° or hold for 360° |
| Tail grab | G | **Grab** |
| Turbo and pause | E for turbo, Escape or P to pause | **Turbo** and the pause button |

Spin and Grab can start a hop from the snow. Each run supplies three manual turbo charges. Each turbo adds up to 7 m/s immediately and accelerates for 1.8 seconds, with a 67 m/s cap. The normal cap is 44 m/s. The summit opens on a 14° descent. Gravity adds speed on the snow, while rolling resistance, drag and carving take speed away. Ramps launch Pip automatically when he crosses the lip. Landings restore up to 1.5 m/s, plus up to 2 m/s per completed flip, subject to the speed cap. Braking trades speed for tighter steering and releasing it lets the sled regain speed.

## Course layout

Distances are measured from the summit. Ramp coordinates below are along the course.

| Section | Distance | Course features |
| --- | --- | --- |
| Summit Drop | 0–450 m | The steepest section has three broad centered ramps at 100, 222 and 344 m, plus a trail of coins. |
| Frozen Stream | 450–900 m | Eight luminous chevron strips boost a grounded sled, giving up to 3.5 m/s immediately and 0.95 seconds of extra acceleration. Ten flagged fishing holes flank the center line. A grounded hit costs 20% of forward speed once per hole, followed by gradual recovery. The center line clears them, or players can steer around and jump them. |
| Jump Valley | 900–1,450 m | Ramps at 954, 1,076, 1,198 and 1,320 m set up jumps along the coin trail. The first village kicker at 1,433 m is on screen-right. Gift-box bumps begin here. |
| Christmas Village | 1,450–1,900 m | The right-hand kicker feeds the ring at 1,463 m, then two rideable roofs. The left-hand kicker at 1,655 m feeds the ring at 1,683 m, then two more roofs. Each ring grants eight coins and each roof carries four. One standard ramp sits at 1,808 m. |
| Home Stretch | 1,900–2,250 m | The grade eases and ramps at 1,930 and 2,052 m lead into the finish. Gift boxes can still cause short slowdowns. |

There are 12 ramps, 330 trail coins and 16 rooftop coins. Nearby coins visibly pull toward Pip before pickup. The pull triples inside 5 m, so collecting a trail does not require lining up with every coin. Clipping a gift box low to the ground after the stream costs 6% speed. Steering around it or jumping high enough clears it.

## Tricks and progression

A 180° spin earns 100 points, a 360° earns 240, a tail grab earns 125, and a flip earns 150. Mixing different moves in one jump adds 50 points per additional move type. Completed moves bank on landing. A landed 180° toggles Pip between forward and backward stance, and a later 180° toggles it back. A landed 360° preserves the starting stance. Pip’s face is visible when turned toward the chase camera. Downhill movement and steering use the same controls in either stance. Incomplete moves clear safely. Landings build a separate jump chain while less than six seconds apart.

The finish grants wallet coins based on distance, pickups, a 100-coin finish bonus and the Income upgrade. The browser saves the wallet, best time, best trick score and upgrade levels locally. Launch raises starting speed, Glide reduces rolling resistance, and Income raises the finish payout. Results also show chevrons used, roof landings, rings, flips and best jump chain.

## Source and verification

Serve `game/` over HTTP (for example `cd game && python3 -m http.server 8000`). `course.mjs` owns terrain and course placements. `simulation.mjs` owns physics, tricks, collisions and pickups. `game.js` runs the simulation at 60 Hz and connects input, HUD, audio and saves. `model.mjs` owns rewards, upgrades and save validation. `world.js` and `lite-world.js` share the simulation. The automatic URL tries Three.js/WebGL 2 and falls back to Canvas. The high graphics URL requires WebGL 2 and offers a link back to automatic graphics if initialization fails.

Run `node --test tests/*.test.mjs` from `game/`, and `node --test audio/tests/*.test.mjs` for the audio module. All 25 checks pass on this revision. The 20 checks of the original ChatGPT build were not recovered.

## Sled Surfer update (December 2026)

The sections above describe the recovered Penguin Peak build. The game in `game/` has since gained the systems from `research/SLED_SURFER_RESEARCH_REPORT.md`: landing grades with a timed stomp, a Flow meter that earns turbo, Tuck, chain multiplier and repetition tax, Frenzy, medals, tiered goals, a best-run ghost, instant restart (R), share text, avalanche mode and synthesized audio (`game/sled-audio.mjs`). Brake is Shift only; S, C or Down tucks on the snow and stomps in the air. Runs start with fewer turbo charges and earn the rest.

The 3D renderer (`world.js`) drives a soft Santa hat whose tip trails and whips, a tail that wags after clean landings, a scarf ribbon that lengthens with the jump chain and glows when turbo is ready, pooled snow and sparkle particles, streaking snowfall, landing squash, camera shake, the ghost, and the avalanche (rolling wall, tumbling chunks, snow dust, whiteout and a burial mound). Shake and most field of view swing are off when the browser asks for reduced motion.

Checked in Chromium with software WebGL: full classic runs at desktop size with high graphics and at phone size, an avalanche run that buries Pip, and the Canvas fallback. No console errors. The Canvas fallback draws simpler versions of the hat, tail, scarf, ghost and avalanche. Play on real phones and hardware WebGL is still untested.
