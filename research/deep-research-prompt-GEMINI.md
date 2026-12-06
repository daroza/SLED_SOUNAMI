Usage: open gemini.google.com, choose Deep Research, paste everything below the line. Before you approve, check the generated plan against the 7 numbered sections and add back any it dropped.

---

Research the most popular momentum and speed games and the exact mechanics behind them, to choose features for "Sled Surfer", a downhill sled browser game (Three.js, keyboard and touch, about 60-second runs). This is a game mechanics question, not a market sizing or history question.

**Context:**
- Game: "Sled Surfer", a single-player downhill sled momentum game for the browser (Three.js / WebGL 2 with a Canvas fallback), played with keyboard or phone touch.
- Current prototype ("Penguin Peak"): Pip the penguin sleds a 2,250 m Christmas mountain in about 60 s. Gravity adds speed, while rolling resistance, drag and carving remove it. Braking trades speed for tighter steering. Each run has 3 manual turbo charges. The normal speed cap is 44 m/s and the turbo cap is 67 m/s. Ramps launch automatically.
- Tricks: 180 spin (100 points), 360 spin (240), tail grab (125), flip (150), +50 per extra distinct move type in one jump. Points bank on landing and incomplete tricks never crash. Landings restore up to 1.5 m/s, plus 2 m/s per flip.
- Course: ice chevron boost strips, fishing holes (-20% speed), gift-box bumps (-6%), rideable rooftops, rings, magnetic coins. A center line gives beginners a clear route and side lines reward skill.
- Meta: wallet coins, upgrades (Launch, Glide, Income), best time and best trick score saved locally.
A beginner must finish a run first try, while experts need deep skill expression.

**Sources to use:** developer postmortems, GDC talks, developer interviews, official manuals, mechanics wikis (e.g. the Sonic Physics Guide) and published sales or player data, mostly 2010 to 2026 plus genre-defining classics. Forums and reviews only for player sentiment. Cite the date on every key claim.

**Cover these 7 sections:**
**1. Most popular titles.** Rank snow, sled, physics momentum, kart, action-sports, endless-runner and browser slope games by sales, downloads or plays.
**2. Speed models.** What builds and bleeds speed in each, with published numbers.
**3. Trick and boost economies.** Combo rules, multipliers, repetition penalties, and how tricks become speed.
**4. Route design.** Safe lines, risky fast lines, shortcuts, hazards and rhythm.
**5. Speed feel.** Camera, field of view, audio, particles, haptics and hit-stop, with values.
**6. Retention meta.** Ghosts, medals, missions, daily challenges, upgrades and cosmetics.
**7. Browser and touch.** Load time, performance, touch steering, Poki and CrazyGames SDK rules.

**Verification rules:** these names came secondhand and may be wrong: Snow Rider 3D, Slope, Tiny Wings "perfect slide" and fever mechanics, SSX Tricky boost and Uber tricks, THPS trick degradation, OlliOlli perfect landings, Alto's Adventure goals, Lonely Mountains: Snow Riders, Grand Mountain Adventure, Mario Kart mini-turbo tiers, Burnout boost refill, and Sonic Physics Guide values. Verify each and name the correct equivalent if it is wrong. Where sources conflict, present both. End with a short list of claims that could not be verified.

**Output:** a report with a ranked game table, per-section findings and a closing table of 30 prioritized Sled Surfer features (source game, suggested numbers, effort S/M/L).
