Usage: open chatgpt.com, choose Deep research, paste everything below the line. If it asks clarifying questions, reply: "Use the pre-answered clarifications in my prompt; proceed."

---

**Role:** You are a senior game designer and researcher specializing in arcade racing, action sports and physics momentum games.

**Task:** Produce an exhaustive, citation-backed report on the most popular momentum and speed games and the exact mechanics that make them work, so I can choose features for my downhill sled browser game "Sled Surfer". This is NOT a market sizing exercise and NOT a general history of racing games.

## Pre-answered clarifications
- **Scope:** snow sports and sledding games, physics momentum games (Tiny Wings style), kart and arcade racers, action-sports trick games, endless runners and browser slope games.
- **My game:**
- Game: "Sled Surfer", a single-player downhill sled momentum game for the browser (Three.js / WebGL 2 with a Canvas fallback), played with keyboard or phone touch.
- Current prototype ("Penguin Peak"): Pip the penguin sleds a 2,250 m Christmas mountain in about 60 s. Gravity adds speed, while rolling resistance, drag and carving remove it. Braking trades speed for tighter steering. Each run has 3 manual turbo charges. The normal speed cap is 44 m/s and the turbo cap is 67 m/s. Ramps launch automatically.
- Tricks: 180 spin (100 points), 360 spin (240), tail grab (125), flip (150), +50 per extra distinct move type in one jump. Points bank on landing and incomplete tricks never crash. Landings restore up to 1.5 m/s, plus 2 m/s per flip.
- Course: ice chevron boost strips, fishing holes (-20% speed), gift-box bumps (-6%), rideable rooftops, rings, magnetic coins. A center line gives beginners a clear route and side lines reward skill.
- Meta: wallet coins, upgrades (Launch, Glide, Income), best time and best trick score saved locally.
- **Tension:** a beginner must finish first try with no tutorial; experts need deep skill expression.
- **Depth and audience:** design-level detail with exact rules and numbers where published; audience is a solo developer.
- **Recency:** 2010 to 2026, plus older classics (SSX, Tony Hawk, Sonic) where they define the genre.
- **Format:** markdown with tables; concrete recommendations over generic advice.

## Required report structure
### 1. Ranked list of the most popular momentum and speed games
Sales, downloads or plays with dates and a one-line hook per game.
### 2. Speed models
What builds and bleeds speed in each game, with numbers where published.
### 3. Tricks, combos and boost economies
Combo rules, multipliers, repetition penalties, and how tricks become speed.
### 4. Level and route design
Safe line vs risky fast line, shortcuts, hazards, rhythm.
### 5. Speed feel
Camera, field of view, audio, particles, haptics and hit-stop, with parameter values.
### 6. Meta and retention
Ghosts, medals, missions, daily challenges, upgrades and cosmetics.
### 7. Browser and touch constraints
Load time, performance, touch steering, Poki and CrazyGames SDK requirements.
### 8. 30 prioritized feature recommendations for Sled Surfer
Table: feature, source game, suggested numbers, effort (S/M/L), expected impact.

## Source and verification rules
Prefer developer postmortems, GDC talks, interviews, official manuals and mechanics wikis. Use forums and reviews only for player sentiment. **Critical:** these names came to me secondhand and may be wrong: Snow Rider 3D, Slope, Tiny Wings "perfect slide" and fever mechanics, SSX Tricky boost and Uber tricks, THPS trick degradation, OlliOlli perfect landings, Alto's Adventure goals, Lonely Mountains: Snow Riders, Grand Mountain Adventure, Mario Kart mini-turbo tiers, Burnout boost refill, and Sonic Physics Guide values. Verify each against a primary source and name the correct equivalent if it is wrong. Cite every load-bearing claim with source and date, present conflicting evidence instead of silently choosing, and end with a list of claims you could not verify.
