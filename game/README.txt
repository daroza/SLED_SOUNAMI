Snowbound Sliders - Penguin Peak (recovered deployed build)
Recovered 2026-12-05 from https://snowbound-sliders-ted.sounami.chatgpt.site/

Run locally: python -m http.server 8000  then open http://localhost:8000/?graphics=high
(ES modules need a web server; opening index.html directly from disk will not work.)

Files: index.html, style.css, game.js (UI/input/audio), model.mjs (save/upgrades/economy), course.mjs (course layout, ramps, ice, rooftops, coins), simulation.mjs (physics + tricks), world.js (Three.js high-detail renderer), lite-world.js (2D fallback renderer), alpine-sky.js (sky/mountain backdrop), vendor/ (Three.js r187).

Not included: the ChatGPT Sites widget script (platform code, not part of the game). No textures/audio exist; visuals and sound are procedural.
