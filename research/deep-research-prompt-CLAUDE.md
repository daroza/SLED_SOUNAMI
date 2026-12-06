Usage: open claude.ai, enable Research, paste everything below the line.

---

I need a rigorous, citation-backed research report on the most popular momentum and speed games and the exact game mechanics behind them. I will use it to choose features for my downhill sled game. This is NOT a market sizing or business plan exercise, and NOT a general history of racing games. Two goals pull against each other: a beginner must finish a run on the first try with no tutorial, and an expert must have deep room to express skill through speed lines and tricks.

## My setup and constraints
- Game: "Sled Surfer", a single-player downhill sled momentum game for the browser (Three.js / WebGL 2 with a Canvas fallback), played with keyboard or phone touch.
- Current prototype ("Penguin Peak"): Pip the penguin sleds a 2,250 m Christmas mountain in about 60 s. Gravity adds speed, while rolling resistance, drag and carving remove it. Braking trades speed for tighter steering. Each run has 3 manual turbo charges. The normal speed cap is 44 m/s and the turbo cap is 67 m/s. Ramps launch automatically.
- Tricks: 180 spin (100 points), 360 spin (240), tail grab (125), flip (150), +50 per extra distinct move type in one jump. Points bank on landing and incomplete tricks never crash. Landings restore up to 1.5 m/s, plus 2 m/s per flip.
- Course: ice chevron boost strips, fishing holes (-20% speed), gift-box bumps (-6%), rideable rooftops, rings, magnetic coins. A center line gives beginners a clear route and side lines reward skill.
- Meta: wallet coins, upgrades (Launch, Glide, Income), best time and best trick score saved locally.

## Source strategy
Prioritize primary sources from 2010 to 2026: developer postmortems, GDC talks, developer interviews and blogs, official manuals and patch notes, wikis that document exact mechanics (e.g. the Sonic Physics Guide), and published sales or player-count data. Reviews and community forums (Reddit, Steam reviews) only for what players praise or complain about, never as the only support for a factual claim.

**Verification requirement:** Some names below came to me secondhand and may be wrong, renamed or superseded: Snow Rider 3D, Slope, Tiny Wings "perfect slide" and fever mechanics, SSX Tricky boost and Uber tricks, THPS trick degradation, OlliOlli perfect landings, Alto's Adventure goals, Lonely Mountains: Snow Riders, Grand Mountain Adventure, Mario Kart mini-turbo tiers, Burnout boost refill, and Sonic Physics Guide values. For each, verify it against a primary source under that exact name. If it is wrong, name the correct current equivalent explicitly. Flag anything you cannot confirm.

## Research questions
**1. Which momentum and speed games matter most?** Rank the most popular and influential titles (snow sports, sledding, physics momentum, kart racing, endless runners, browser slope games) by sales, downloads or plays, with dates.
**2. Speed models.** In each, what exactly builds and bleeds speed? How do slope, landing quality, carving, braking, drafting and boost interact? Give published numbers where they exist.
**3. Tricks, combos and boost economies.** How do tricks convert into speed or meter? What extends or breaks a combo? How are repetition and risk handled?
**4. Level and route design.** How do the best games layer a safe line with risky fast lines, shortcuts, hazards and rhythm sections?
**5. Speed feel.** Which camera, field of view, audio, particle, haptic and hit-stop techniques make speed feel fast, and with which parameter values?
**6. Meta and retention.** Ghosts, medals, missions, daily challenges, upgrades and cosmetics that drive "one more run", and how upgrades affect physics without breaking skill.
**7. Browser and touch constraints.** Load time, performance, touch steering schemes and portal SDK requirements (Poki, CrazyGames), and the effort they cost a small team.

## Deliverable
A report with a ranked game table, one mechanics deep dive per major title, a cross-game pattern synthesis, and a prioritized list of 30 concrete features for Sled Surfer, each with source game, suggested numbers and implementation effort (S/M/L). Use inline citations with publication dates on every load-bearing claim. Where evidence conflicts, present both sides. End with a section listing claims you could not verify.
