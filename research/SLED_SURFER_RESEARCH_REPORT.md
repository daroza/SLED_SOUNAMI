# Sled Surfer: Momentum and Speed Game Research Report

*Merged from five parallel research passes (December 2026): snow and sled games, physics momentum games, trick and combo systems, casual and browser retention, and speed feel. Prepared for the Sled Surfer project, using the Penguin Peak prototype as the baseline.*

## How to read the confidence tags

The research agents could mostly see search summaries, not full pages. Every factual claim carries one of these tags:

- **[Sourced]**: a search result supported it. The URL is in the Sources section.
- **[Known]**: widely known about the game but not checked this session. Probably right, so verify it before you quote it.
- **[Suggested]**: a design proposal or tuning value made up for Sled Surfer. It is a starting point for playtesting, not a fact.

Where sources disagreed, both versions are kept. See section 9.

---

## 1. Executive summary

Penguin Peak already has a better core than the browser genre leader. Snow Rider 3D, the most-played browser sled game, has no tricks, an instant crash and a thin meta of unlockable sleds. Penguin Peak has gravity-driven speed, tricks, boost strips, rooftop lines, rings and upgrades. The gap is not the amount of content. **The gap is that tricks, landings and route choice don't yet feed back into speed strongly enough, and a run has no target beyond "beat my best time".**

Ten moves give the most value, in priority order:

1. **Landing quality controls speed.** Grade every landing as Perfect, Good or Sloppy by the angle between the sled and the slope. Perfect landings add speed, and sloppy ones scrub it. This is the shared core of Tiny Wings, OlliOlli, Trials and Alto's.
2. **Tricks refill turbo.** Keep the 3 turbo charges, but let banked tricks and Perfect landings refill them through a Flow meter. This closes the loop that SSX, Alto's and Sonic Rush are built around: tricks feed speed, and speed feeds more tricks.
3. **A Tuck input.** Holding Tuck on downslopes multiplies gravity gain and makes Pip slower to turn. This is a single skill lever taken from Tiny Wings' dive and Sonic's roll.
4. **A medal ladder per course.** Bronze, Silver, Gold and Author times, using Trackmania's ratios of roughly 1.5x, 1.2x and 1.06x the Author time. Every run gets a target.
5. **Three goals per course.** Short checklists like Alto's, for example "land a 360", "ride both village roofs" and "finish under 55 s".
6. **A ghost of your best run.** Saved in local storage, so no server is needed.
7. **Instant restart under 1 second.** This is the main driver of "one more run" in Trials, Trackmania and every Poki hit.
8. **Speed feel stack.** Dynamic field of view, a low trailing camera that looks ahead, wind audio tied to speed, stretched snowfall, carve spray, landing squash and trauma-based shake. All of these are cheap in Three.js.
9. **A soft chaser.** An avalanche or blizzard front in the last section that slows you rather than ending the run (Tiny Wings' sunset, Ski Safari's avalanche).
10. **A browser-first launch.** Under 5 seconds to first play, first input starts the run, portrait-friendly touch, and the Poki and CrazyGames SDK flow at the results screen.

**Name check:** a Roblox game called "Sled Surfers" already exists, with about 8.7M visits according to a third-party tracker [Sourced, but the tracker is unofficial]. Check trademark and search results before you publish under "Sled Surfer".

---

## 2. Penguin Peak today: strengths and gaps

| Area | What it does now | Gap the research points to |
|---|---|---|
| Speed model | Gravity, rolling resistance, drag, carve loss, brake for steering. 44 m/s cap, 67 m/s with turbo | No player-controlled way to *gain* speed from terrain (no tuck or dive). Landing angle doesn't matter |
| Tricks | 180, 360, flip, grab, +50 per extra move type, banked on landing, failed tricks clear safely | Tricks give points and a small speed restore, but no meter or resource. No landing grade and no repetition tax |
| Turbo | 3 fixed charges per run | Can't be earned, so tricks have no strategic link to speed |
| Route design | Clear center line, side lines with ice, rooftops, rings | Good already. The village kickers are a strong example of a high line. Could add speed gates and clear branch signposts |
| Penalties | Holes cost 20%, gift boxes cost 6% | Fine. Could add a way to recover the loss (Sonic ring scatter) and telegraph hazards earlier at speed |
| Goals | Best time, best trick score | No medals, goals, ghost or daily run |
| Meta | Wallet, Launch, Glide, Income upgrades | Good shape. Hill Climb Racing shows each upgrade should fix one failure the player can feel |
| Platform | Three.js with Canvas fallback, keyboard and touch | Load time, restart time and the portal SDK flow are not measured yet |

---

## 3. The landscape: which games matter and why

| Game | Type | Reach (where sourced) | What to take from it |
|---|---|---|---|
| Subway Surfers | Endless runner | 4 billion lifetime downloads (SYBO, 2023) [Sourced] | Mission sets that raise a multiplier, rotating themes |
| Hill Climb Racing 1 and 2 | Physics driving | Franchise passed 1 billion downloads (2018) [Sourced] | Upgrades that each fix a physics failure, readable failures |
| Alto's Adventure and Odyssey | Snowboard endless | Adventure 20M+ Android downloads (Red Bull, a later figure says 35M+). Odyssey earned about $1M in 8 months [Sourced] | Trick-fed momentum boost, three goals per level, ambient beauty, Zen mode |
| Tiny Wings | Terrain momentum | Major 2011 iOS hit, solo developer [Sourced] | Dive on downslopes, perfect-slide streak into fever, sunset chaser |
| SSX Tricky, SSX 3, SSX 2012 | Arcade snowboard | Genre-defining [Known] | Tricks fill boost, Uber and TRICKY jackpot, combo bank, ghosts |
| Sonic the Hedgehog (classic, Rush, Generations) | Platform momentum | Genre-defining [Known] | Exact slope physics, rolling as a slope multiplier, trick-fed boost gauge |
| Mario Kart, Crash Team Racing, Burnout 3 | Kart and arcade racing | Genre-defining [Known] | Charge tiers shown by color, boost reserves, risk fills boost |
| Tony Hawk's Pro Skater, OlliOlli | Trick games | Genre-defining [Known] | Combo linking, landing-timing grades, repetition penalties |
| Trackmania | Time trial racer | Large ongoing community [Known] | Medal ladder, Track of the Day, ghosts, instant restart |
| Snow Rider 3D | Browser sled | CrazyGames rating 8.1 from about 82,540 votes [Sourced] | Closest browser competitor. Its meta is thin, which is your opening |
| Slope | Browser speed | Long-running Y8 hit, play counts unverified [Sourced/Unverified] | A tight core with no meta can still last for years |
| Lonely Mountains: Snow Riders (2025) | Downhill skiing | OpenCritic 81, Steam Very Positive [Sourced] | Many lines, fast respawn. Camera complaints are a warning |
| Grand Mountain Adventure: Wonderlands | Open slope | Steam 94% positive [Sourced] | Tiered challenge passes that unlock new areas |
| Ski Safari | Avalanche chase | Popular 2012 iOS game [Sourced] | Moving fail wall, animals that work as power-ups |
| Jetpack Joyride, Crossy Road | Casual meta | Major F2P hits [Sourced] | Three active missions, a cosmetic coin sink |
| Roblox sled games (Sled RNG, Sled Surfers) | Roblox | About 13.4M and 8.7M visits [Sourced, unofficial tracker] | Shows demand for the theme. Watch the name collision |

---

## 4. Mechanics deep dives

### 4.1 Tiny Wings: landing slope is everything

- One input. Holding makes the bird dive, and releasing lets it glide. Diving on a downslope adds speed, and landing on an upslope kills it [Sourced].
- A "perfect slide" is a landing that meets a downslope cleanly. Three in a row trigger **fever**, a higher score state. Sources disagree on whether fever doubles points or raises a multiplier [Sourced, conflicting].
- Blue speed coins add speed but can break a slide chain [Sourced]. A pickup that is both reward and risk.
- The sunset chases you and ends the run when it catches you [Sourced]. A soft timer, with no death animation.
- Andreas Illiger built it alone in about 7 months and aimed for a "dream of flying" feeling. The core idea was inspired by Wavespark [Sourced].

**Why it matters for Sled Surfer:** Pip is already sliding down hills. Tiny Wings proves that one rule, "landing angle and slope decide whether you gain or lose speed", produces a deep skill game with almost no UI.

### 4.2 Alto's Adventure and Odyssey: momentum as a reward

- Chaining tricks fills a momentum meter. When it's full the scarf glows and Alto gets a boost strong enough to smash rocks and clear chasms. The meter drains over time [Sourced].
- Tricks lengthen the scarf, so the character itself shows the combo state [Sourced].
- Trick chains carry a multiplier. Odyssey's wingsuit glides longer when charged by tricks [Sourced].
- Every level has three goals. Clearing them levels you up and unlocks characters with matching goals [Sourced]. Some players found certain goals grindy [Sourced].
- Zen mode removes failure [Known].
- Backflips are the main trick, and a bad landing crashes the run [Known].

### 4.3 SSX: tricks fill boost, boost feeds tricks

- **SSX Tricky:** landing tricks fills the boost meter. Falling or hitting objects drains some of it. A full meter unlocks Uber tricks. Six Ubers spell T-R-I-C-K-Y and lock boost full for the rest of the race. Knocking down a rival fills the meter at once [Sourced].
- Sources disagree on whether the Uber window is timed. One says 20 seconds [Sourced, conflicting].
- **SSX 3:** tricks chain across airs, rails and presses. Each trick's base value goes into a Combo Bank, multiplied by a rising multiplier. The bank cashes in when the combo expires or at the finish. Chevrons beside the score show how close the combo is to expiring. Guides advise building to 20x before cashing in [Sourced]. SSX 3 replaced permanent boost with about 20 seconds of free boost [Sourced, single source].
- **SSX 2012:** RiderNet ghosts show the time or score to beat. Rewind exists but costs so much that reviewers called it nearly useless [Sourced].

**Lesson:** SSX moved from permanent jackpot boost to a timed window, probably because permanent boost made races trivial. Any Sled Surfer jackpot state should be short.

### 4.4 Sonic: published slope physics

These Sonic Physics Guide values were seen in search summaries. Check them on the guide itself before copying [Sourced, secondary]:

| Value | Classic Sonic (pixels per frame) |
|---|---|
| Ground acceleration | 0.046875 |
| Deceleration (braking) | 0.5 |
| Top running speed | 6 |
| Air acceleration | 0.09375 (twice ground) |
| Gravity | 0.21875 |
| Jump force | 6.5 |
| Slope factor, running | 0.125 x sin(angle) |
| Slope factor, rolling downhill | 0.3125 |
| Slope factor, rolling uphill | 0.078125 |

What this teaches:

- **Rolling is a slope multiplier.** Downhill, rolling gets 2.5 times the running slope force. Uphill it gets 0.625 times. The player controls the shape of the body, not the speed directly. This maps exactly to a Tuck button.
- **Weak acceleration, strong braking** makes speed feel earned and heavy.
- **Air control is generous** (twice ground acceleration), so jumps feel controllable.
- **Loops are speed gates** [Known]. Below a minimum speed you fall off. Sled Surfer can use the same idea for a high line.
- **Ring scatter** is a graded penalty you can partly recover from [Known].
- **Sonic Rush's Tension Gauge** fills from tricks, enemies and checkpoints. When full, boost is unlimited for a short window that more tricks can extend. **Generations** lets trick energy overfill past the gauge's maximum [Sourced, fan wiki].

### 4.5 Trick and combo systems

- **Tony Hawk's Pro Skater:** manuals and reverts link combos across flat ground and ramps. Repeated reverts in one combo slow your exit speed [Sourced], so long combos carry a speed cost. The special meter fills from landed tricks [Sourced]. Repeated tricks are worth less, but the exact decay rate is unverified [Known].
- **OlliOlli and OlliOlli World:** landings are graded Sloppy, Good or Perfect. Perfect grinds and manuals raise both base score and multiplier [Sourced]. In the original game a Perfect grind raised the multiplier by two steps and a normal grind by one [Sourced, 2014 game]. A wipeout drops your score back to where it was before that combo [Sourced].
- **Mario Kart:** holding a drift charges blue, then orange, then purple mini-turbo tiers [Sourced]. In Mario Kart Wii the Super Mini-Turbo lasts three times as long as the basic one [Sourced]. The cleanest risk and reward in the genre: commit longer, get a bigger release.
- **Crash Team Racing:** chain up to three power-slide boosts, with reserves that carry forward [Known].
- **Burnout 3:** dangerous driving fills boost, and takedowns refill and extend the bar [Known]. Risk is the fuel for more speed.

### 4.6 Trackmania and Trials: targets and ghosts

- Four medals per map: Bronze, Silver, Gold and Author. Community analysis puts the default ratios at about 1.5x, 1.2x and 1.06x the Author time [Sourced, community source].
- Track of the Day features one curated map each day with a 24-hour leaderboard. A sample: Author 58.248 s, Gold 1:02, Silver 1:10, Bronze 1:28 [Sourced].
- A community description of what the medals mean: Bronze is a run with contact that still stays on the road, Silver is a clean run on a non-ideal line, and Gold is the first tier that should feel like an achievement for an average player [Sourced].
- Instant restart and checkpoint resets are the core repeat-play loop in Trials [Known].

### 4.7 Hill Climb Racing: upgrades you can feel

- The game began as a physics test. A run ends when the fuel runs out or the driver hits his head [Sourced].
- Upgrades include engine, suspension, tires, 4WD and fuel tank [Sourced]. Each one removes a specific wall, so the player feels it on the next run [Known].
- Fingersoft's 2026 web port interview says web players need faster hooks than mobile players [Sourced].

### 4.8 Browser sled games: Snow Rider 3D and Slope

- **Snow Rider 3D:** an endless sled down a procedural slope. Dodge trees, rocks and snowmen, and collect gifts to unlock more than 10 sleds. Built in Unity WebGL [Sourced]. A crash ends the run at once [Known]. No tricks.
- **Slope:** an endless ball on a procedural track by Rob Kay, published on Y8 in 2014. No levels and no meta [Sourced].
- **Lesson:** the leaders of this browser niche win on immediacy, not depth. Sled Surfer can match their immediacy and beat their depth.

### 4.9 Casual meta systems

- **Subway Surfers:** completing a set of missions raises the score multiplier. The World Tour rotates city themes every few weeks, and sources disagree on exactly how often [Sourced].
- **Jetpack Joyride:** three active missions at a time from a large pool. Vehicles break up the pace. Only two gadgets can be equipped [Sourced].
- **Crossy Road:** characters are cosmetic only, sold through a 100-coin prize machine or bought directly [Sourced].

### 4.10 Modern downhill games

- **Lonely Mountains: Snow Riders:** precise skiing physics and up to 8-player online racing. Only 3 mountains. PC Gamer found skis slower to build speed than the bikes in Downhill. Players criticized the camera [Sourced].
- **Grand Mountain Adventure: Wonderlands:** ski passes earned from challenges unlock lifts and areas. Challenges mix races and trick-score tasks [Sourced].
- **Steep:** reviewers called the controls clunky and the game repetitive. A safety mode that blocks tricks below a set height felt too restrictive [Sourced].
- **Riders Republic:** adjustable landing assistance [Sourced]. One preview said more lenient landings plus speed boosts would feel better [Sourced].

---

## 5. Cross-game patterns

1. **Tricks feed speed.** SSX, Alto's, Sonic Rush and Burnout all turn skillful or risky play into the boost resource. This is the core loop of the genre, and Penguin Peak only has a weak version of it.
2. **Landing quality is a multiplier, not a gate.** Tiny Wings, OlliOlli and Trials all grade the landing and let the grade change speed or multiplier.
3. **Commitment charges a bigger release.** Mario Kart drift tiers, Tiny Wings dives and Sonic's roll all reward holding an input on the right terrain.
4. **Jackpot states are short.** SSX dropped permanent TRICKY boost for a timed window.
5. **Failure is short and partial.** SSX, Sonic and Lonely Mountains respawn fast or keep you moving. Hard crashes work in endless runners, but they fight a 60-second course.
6. **Every run has a target.** Medals (Trackmania), goals (Alto's), missions (Jetpack Joyride, Subway Surfers).
7. **Ghosts and daily seeds create shared, repeatable challenges** with no need for a live service.
8. **Upgrades should be felt.** Hill Climb Racing ties each upgrade to a physics failure.
9. **Camera complaints come up again and again** (Lonely Mountains, Grand Mountain Adventure). At high speed the camera is part of the game design.
10. **Web players decide in seconds.** Poki's data and guidance repeatedly say a game must be playable in under 3 to 5 seconds and show its fun right away.

---

## 6. Proposed systems for Sled Surfer

All numbers in this section are **[Suggested]** starting values. Put them in a debug panel and tune them in playtests.

### 6.1 Landing grades

Measure the angle between Pip's sled and the slope surface at touchdown.

| Grade | Angle error | Speed effect | Score multiplier | Flow gain |
|---|---|---|---|---|
| Perfect | under 8° | Full current restore, plus a 0.5 m/s kick | x1.5 | +25% of a charge |
| Good | 8° to 20° | Full current restore | x1.0 | +10% |
| Sloppy | 20° to 40° | 40% restore, then 1 m/s lost over 0.4 s | x0.5 | 0 |
| Stumble | over 40° | No restore, 1.5 m/s lost, chain broken | x0 | 0 |

Keep the rule that failed tricks never crash. A stumble costs speed and the chain, not the run. On touch, the landing window can be 30% wider by default, since Riders Republic shows assist options are welcome.

Optional skill window: pressing Tuck or Jump within 0.15 s of touchdown upgrades a Good landing to Perfect. This is like a Titanfall slide-hop or a Tiny Wings release.

### 6.2 Downslope landings and the Tuck input

- Landing on a down-facing slope adds speed, and landing on an up-facing slope costs speed, scaled by how much the slope faces down. This is the Tiny Wings rule.
- **Tuck** (Down or S held, or a touch button): on downslopes, gravity gain is multiplied by 1.6. On upslopes it's multiplied by 0.7. Steering is halved and the brake is disabled. These follow the ratios in Sonic's rolling physics, scaled down.
- Tuck conflicts with the current Brake on Down. Suggested split: Shift brakes, and Down or S tucks. On touch, Brake and Tuck become a vertical swipe or two buttons.

### 6.3 Flow meter and trick-fed turbo

- Start each run with **1** turbo charge, with room to hold **3**.
- Banked landings fill **Flow**, with the amount set by grade (table above). Each extra chain link adds +5%. A full Flow meter adds one charge.
- Flow can overfill by up to 50%, as in Sonic Generations, so experts can chain turbos.
- Landing speed restore stays as it is today (1.5 m/s plus 2 m/s per flip), plus 0.5 m/s per extra distinct move type, **capped at 6 m/s** per landing so the loop can't run away.
- Scale the restore by air time: restore x clamp(airtime / 1.5 s, 0.6, 1.5). Long hang time is risky, because Pip is not gaining speed on the ground, so it should pay more.
- Show charge tiers in three colors: blue, then orange, then purple, like Mario Kart.

### 6.4 Combo bank and repetition tax

- Landings less than 6 s apart keep the chain alive (existing rule). Each link adds +0.25x to the multiplier, up to x3. Draw the 6-second timer as a draining ring that pulses under 2 s, like SSX 3's chevrons.
- The chain banks when it expires or at the finish line, as in SSX 3.
- Repeating the same move within a chain pays 60%, then 30%, then 10% (Tony Hawk style).

### 6.5 Frenzy (jackpot state)

- A separate Style meter fills only from Perfect landings. Five Perfects fill it.
- Frenzy lasts **8 s**: unlimited turbo, x2 score, a music change when it starts and a hard cut when it ends.
- Theme option: light up P, I, P on the HUD as Pip lands his first three different trick types, like spelling TRICKY in SSX.

### 6.6 Course structure and route design

- **Teach in the first 10 seconds.** Make sure the Summit Drop asks for one ramp jump, one tuck section and one coin line before the first hazard, as Titanfall 2's campaign teaches movement early.
- **Speed gates.** A rooftop or half-pipe line that holds Pip only above about 30 m/s. Below that, he drops to the safe center line, the way Sonic falls off a loop.
- **Branch signposts.** Every split shows its risk with color: cyan for the fast line, gold for the coin line, red-striped for hazards.
- **Recoverable penalties.** When Pip hits a fishing hole, spill 3 to 5 coins ahead of him, as Sonic scatters rings. The speed loss becomes a short recovery game.
- **Soft chaser.** A blizzard front in the Home Stretch that you only outrun at speed. If it catches you, you lose speed and the screen goes white, but the run doesn't end. Use it in a "Storm" variant of the course, not the base course.
- **Near-miss bonus.** Passing within 1 m of a tree or gift box without touching it gives +5% Flow, like Burnout's dangerous driving.

### 6.7 Goals, medals, ghosts and daily runs

- **Medals:** Author time = your best developer run on stock gear. Gold 1.06x, Silver 1.2x, Bronze 1.5x. With the 57.08 s center-line simulation result, that's Author about 55 s, Gold about 58 s, Silver about 66 s and Bronze about 83 s. Recompute after the physics changes.
- **Three goals per course**, drawn from a hand-written pool: "Land a Perfect 360", "Ride both roofs in the village", "Clear the stream without hitting a hole", "Finish with a 5-landing chain". Clearing all three unlocks the next tier of goals and pays wallet coins.
- **Ghost:** record position, heading and trick state at 10 Hz. A 60-second run is about 600 samples, a few kilobytes in local storage. Replay it as a translucent Pip. Later, offer an "Author ghost" built from the developer's run.
- **Daily course:** take a seed from the date and use it to move boost strips, gift boxes and coin lines. Keep a local best per day and a text result to share, like "Sled Surfer Daily 12-05: 54.31 s Gold, 3 Perfects".

### 6.8 Meta and upgrades

Each upgrade should fix one thing the player can feel:

| Upgrade | Fixes |
|---|---|
| Launch | Slow start |
| Glide (wax) | Lost speed on flat sections |
| Grip (new) | Speed lost while carving |
| Magnet (new) | Missed coins |
| Flow (new) | Slow turbo refill |
| Income | Slow wallet growth |

- **Always-pay runs:** every finish pays something, even a bad run.
- **Cosmetic coin sink:** sleds, scarves and trails, in the style of Crossy Road. Sleds that handle differently (heavy and fast versus light with more air), like Snow Rider 3D, can come later as a second layer.
- **Hooks for a 1, 3 and 7 day return**, matching Poki's retention benchmarks: a daily course plus a local streak counter.

---

## 7. Speed feel specification

All values are **[Suggested]**. They come from the speed-feel research, which drew on Swink's *Game Feel*, "Juice it or lose it", Vlambeer's "Art of Screenshake" and Eiserloh's camera talk.

### Camera

| Item | Value |
|---|---|
| Vertical field of view | 65° at rest, 80° at 44 m/s, +10° during turbo (about 90°). Critically damped, 0.25 s response. Never above 95° |
| Arm length | 6 m at rest, 9 m at 44 m/s, 11 m during turbo |
| Height and pitch | 1.6 to 2.2 m, dropping about 15% at top speed. Pitch 12° to 18° down |
| Look-ahead | Target = Pip's position + velocity x 0.35 s |
| Roll on carve | 35% of Pip's lean, capped at 8°, 0.2 s smoothing. Can be turned off in settings |
| In the air | Pitch eases toward the landing spot |
| Turbo kick | Field of view +10° in 0.1 s, camera pulls back 1 to 2 m, shake trauma 0.3 |

### Screen, particles and world

- Speed lines fade in from about 26 m/s. Vignette up to 25% opacity. Keep the center of the screen clear.
- Falling snow stretches along the velocity direction. This is very cheap and very effective.
- Carve spray: 0 to 150 particles per second, 0.6 to 1.0 s lifetime, capped at 300, drawn with one instanced draw call.
- Trees and stakes 1 to 4 m from the line, with markers every 15 to 25 m for a rhythmic flicker. Add texture to the snow (tracks, ridges), because plain white has no motion cues.

### Impacts

- Landing squash: 10 to 20% squash on the vertical axis over 0.06 s, spring back over 0.25 s, camera dips 0.15 m.
- Shake = trauma², with trauma = clamp(impact / 20, 0, 0.6), decaying at 1.5 per second, using Perlin noise.
- Hit-stop as a brief slowdown: time scale 0.3 for 60 ms on hard landings, not a full freeze.
- Slow motion only for air time over 2.5 s: ease to 0.7 at the top of the jump, back to normal before the landing window.

### Audio

- Wind gain = 0.1 + 0.9 x (speed / 44)^1.5, with a low-pass filter sweeping from 600 Hz to 8 kHz and playback rate from 0.8 to 1.4.
- Carve hiss scales with sideways slip and goes silent in the air.
- A landing thump at 60 to 120 Hz.
- A whoosh when Pip passes within 3 m of an obstacle, with playback rate 0.9 to 1.1 to fake Doppler.
- Music layers come in at 20 m/s and 35 m/s, timed to the bar line. Turbo and Frenzy get a stinger.
- A rising pitch on each chain link.

### Physics feel

- Arcade gravity of about 18 m/s² along the slope, with quadratic drag set so top speed on a standard slope is 44 m/s.
- Gravity x1.4 while falling, for snappier arcs.
- Steering rate = base / (1 + speed / 25).
- Auto-align to the slope over 0.08 s on the ground and 0.6 s in the air.
- Air steering at 0.6x ground steering.
- Coyote time 100 ms, input buffer 120 ms.
- Snap to the ground within 0.5 m, so small crests don't launch Pip by accident.
- Ramp magnetism: within 1.5 m and 20°, steer toward the ramp at up to 25° per second.
- Steering input ramps up over 0.08 s and returns to center over 0.15 s, with a response curve exponent of 1.4.

### Readability and accessibility

- Draw hazards out to speed x 3 s, about 200 m during turbo. Place warning markers 30 to 60 m before hazards.
- Fixed color language, always paired with a shape: red or orange for danger, cyan for boost, gold for pickups, green for ramps. Give hazards dark silhouettes with rim light so they stand out on white snow.
- Settings to reduce motion: field of view changes, roll, shake, blur and speed lines. Respect `prefers-reduced-motion` by default, and keep flashes under 3 per second (WCAG 2.3.1).
- Haptics on Android: 15 to 30 ms on landing, 40 ms on turbo, at most once per 100 ms, with a toggle. iOS Safari support has historically been missing, so check it.

### Touch

- Drag anywhere to steer, relative to where the finger went down, with an 8% dead zone.
- Action buttons at least 48 px, in the bottom 40% of the screen.
- A left-handed mirror option.
- `touch-action: none`, and handle `pointercancel`.
- Support portrait play.

---

## 8. Browser and platform checklist

| Item | Target | Source |
|---|---|---|
| Cold load to first play | Under 5 s, ideally about 3 s | Poki [Sourced] |
| Initial download | 3 to 5 MB ideal. CrazyGames allows at most 50 MB, or 20 MB for its mobile homepage | Meta, CrazyGames [Sourced] |
| First screen | No menu before the first run. First input fires `gameplayStart()` | Poki SDK [Sourced] |
| Restart | Under 1 s from the results screen | [Suggested] |
| Ads | `gameplayStop()` then a commercial break at the results screen only, never mid-run. Mute and pause input during ads | Poki SDK [Sourced] |
| Rewarded break | "Double coins" with an explicit warning first | Poki SDK [Sourced] |
| First minute | More than 50% of players should get past the first minute | Poki developer spotlight [Sourced] |
| Performance | When frame time goes over 14 ms, scale back blur, field of view effects and particles first. The Canvas fallback uses sprite speed lines | [Suggested] |

Proof from Poki: one studio rebuilt a WebGL port in HTML5 and cut median load time from 29.5 s to 3.7 s, and 72% of visitors went on to play [Sourced].

---

## 9. Prioritized feature backlog

Effort: S is under a day, M is 1 to 3 days, L is more than 3 days, for one developer working in the existing code.

| # | Feature | Source | Effort | Impact |
|---|---|---|---|---|
| 1 | Landing grades by sled-to-slope angle | Tiny Wings, OlliOlli, Trials | M | Very high |
| 2 | Downslope landing bonus and upslope penalty | Tiny Wings | S | High |
| 3 | Flow meter that refills turbo charges | SSX, Alto's, Sonic Rush | M | Very high |
| 4 | Tuck input | Sonic roll, Tiny Wings dive | M | High |
| 5 | Medal ladder (Bronze, Silver, Gold, Author) | Trackmania | S | High |
| 6 | Instant restart under 1 s | Trials, Trackmania, Poki | S | High |
| 7 | Dynamic field of view, low trailing camera, look-ahead | Racing games, Swink | S | High |
| 8 | Wind audio and carve hiss tied to speed | Speed-feel research | S | High |
| 9 | Stretched snowfall and carve spray | Speed-feel research | S | High |
| 10 | Landing squash, trauma shake, hit-stop slowdown | Vlambeer, Eiserloh | S | Medium |
| 11 | Ghost of your best run | Trackmania, SSX 2012 | M | High |
| 12 | Three goals per course | Alto's, Jetpack Joyride | M | High |
| 13 | Chain timer ring and combo bank | SSX 3 | S | Medium |
| 14 | Repetition tax | Tony Hawk | S | Medium |
| 15 | Frenzy jackpot state, 8 s | SSX, Sonic Rush | M | Medium |
| 16 | Chain-link pitch and music layers | SSX, adaptive audio | M | Medium |
| 17 | Daily seeded course and shareable result | Trackmania Track of the Day | M | High |
| 18 | Near-miss Flow bonus | Burnout 3 | S | Medium |
| 19 | Coin spill on hole hits | Sonic ring scatter | S | Medium |
| 20 | Speed-gate high line | Sonic loops | M | Medium |
| 21 | Warning markers and hazard silhouettes | Readability research | S | Medium |
| 22 | Reduce-motion settings and `prefers-reduced-motion` | WCAG, MDN | S | Medium |
| 23 | Grip, Magnet and Flow upgrades | Hill Climb Racing | M | Medium |
| 24 | Cosmetic sled and scarf shop | Crossy Road | M | Medium |
| 25 | Scarf that grows with the combo and glows when turbo is ready | Alto's | S | Medium |
| 26 | Storm variant with a blizzard chaser | Tiny Wings, Ski Safari | L | Medium |
| 27 | Poki or CrazyGames SDK flow and rewarded double coins | Poki SDK | M | High at launch |
| 28 | Load budget under 5 s and streamed assets | Poki, CrazyGames | M | High at launch |
| 29 | Local first-minute telemetry | Poki developer spotlight | S | Medium |
| 30 | Sleds that handle differently | Snow Rider 3D | L | Low to medium |

**Suggested first sprint:** items 1, 2, 3, 5, 6, 7, 8 and 9. Together they change how the game feels and give every run a target, and they all sit inside `simulation.mjs`, `game.js` and the camera code.

---

## 10. Conflicts and unverified claims

**Where sources disagreed**

- Tiny Wings fever: doubles points, or raises the multiplier.
- SSX Tricky Uber window: timed (one source says 20 s), or open-ended.
- Alto's Adventure downloads: 20M+ or 35M+ (different dates).
- Alto's wingsuit unlock: 7,000 coins, or the level system.
- Snow Rider 3D: developer and currency (gifts or coins) are disputed. Two CrazyGames regional pages show different ratings.
- Subway Surfers World Tour: how often the theme rotates.

**Unverified (from background knowledge only)**

- Tony Hawk's Pro Skater repetition decay rates and multiplier formula.
- Mario Kart drift frame counts (only community estimates exist).
- Burnout 3, Crash Team Racing, Sonic Riders, Steep, Riders Republic trick rules, Jet Set Radio and Ultrakill details.
- Hot Wheels Unleashed boost, Sonic Frontiers Cyber Space, Ski Safari details beyond the store listing.
- No developer commentary on Tiny Wings with tuning numbers was found.
- No GDC talk or published physics values for Descenders were found.
- Poki and CrazyGames pages could only be read as search snippets. Recheck the limits before you submit.
- iOS Safari vibration support.
- Roblox "Sled Surfers" visit counts come from an unofficial tracker.

**Gaps:** Line Rider, Amped, Mark McMorris Infinite Air, Distance, Dune!, Downhill Domination and any confirmed 2024 to 2026 breakout browser sled hits were not covered. The three deep research prompts in this folder ask for these, if you want to run them on ChatGPT, Gemini or Claude Research and merge the results.

**Note:** one search result seen during research contained text addressed to AI agents. The agent ignored it, and it didn't affect the findings.

---

## 11. Sources

**Snow and sled games**
- https://www.pocketgamer.biz/altos-odyssey-earns-1-million-in-its-first-eight-months
- https://sensortower.com/blog/altos-odyssey-revenue
- https://www.redbull.com/gb-en/alto-s-adventure-snowboarding-game-gets-a-sequel
- https://www.hardcoregaming101.net/altos-adventure/
- https://www.trustedreviews.com/alto-s-adventure-review
- https://gamedeveloper.com/design/quests-in-alto-s-adventure
- https://giantbomb.com/wiki/Concepts/Uber_Trick_System
- https://www.supercheats.com/xbox/ssxtrickyhints.htm
- https://en.wikipedia.org/wiki/SSX_Tricky
- https://www.ludo.guide/guide/ssx-3/building-a-combo
- https://www.ludo.guide/guide/ssx-3/tips-for-scoring-high
- https://www.gamespot.com/articles/ssx3-big-air-big-scores-big-combos/1100-6074830/
- https://kb.speeddemosarchive.com/SSX_(2012)
- https://giantbomb.com/wiki/Games/SSX_2012
- https://www.videogamer.com/reviews/ssx-review
- https://www.pcgamer.com/games/sports/lonely-mountains-snow-riders-review
- https://xboxera.com/2025/01/21/lonely-mountains-snow-riders-review
- https://opencritic.com/game/17995/lonely-mountains-snow-riders
- https://store.steampowered.com/app/2545360
- https://techraptor.net/gaming/reviews/grand-mountain-adventure-wonderlands-review
- https://store.steampowered.com/app/1247360/Grand_Mountain_Adventure_Wonderlands/
- https://www.pcgamer.com/steep-review/
- https://www.gamesradar.com/steep-review
- https://bit-tech.net/reviews/gaming/steep-review/1/
- https://www.pcgamer.com/riders-republic-review
- https://www.laptopmag.com/news/riders-republic
- https://www.crazygames.com/game/snow-rider-3d
- https://toucharcade.com/games/ski-safari
- https://www.nintendolife.com/games/n64/snowboard_kids/review
- https://www.y8.com/games/slope

**Physics momentum games**
- https://en.wikipedia.org/wiki/Tiny_Wings
- https://killscreen.com/one-andreas-illiger
- https://www.pocketgamer.com/tiny-wings/touching-the-sky-tiny-wings-tips-and-hints/
- https://www.imore.com/tiny-wings-top-10-tips-tricks-and-cheats-help-you-fly-higher-and-nest-faster
- https://info.sonicretro.org/Sonic_Physics_Guide
- https://info.sonicretro.org/Boost
- https://www.techradar.com/au/news/how-takahashi-iizuka-made-sonic-feel-like-the-fastest-creature-on-the-planet
- https://www.pocketgamer.biz/fingersoft-otto-simola-hill-climb-racing-2-10-years/
- https://defold.com/2026/03/12/Interview-Fingersoft/
- https://en.wikipedia.org/wiki/Hill_Climb_Racing
- https://blog.vjeux.com/?p=553
- https://tm.mania.exchange/blogs/entry/569/what-do-you-think-medal-times
- https://doc.trackmania.com/play/what-is-totd/
- https://www.gamedeveloper.com/road-to-igf-2023/-neon-white-and-designing-for-player-creativity
- https://www.gamedeveloper.com/design/designer-interview-getting-i-titanfall-i-s-controls-just-right
- https://gamesradar.com/how-titanfall-2s-secret-high-level-game-blesses-a-modern-shooter-with-long-lost-old-school-purity

**Trick and combo systems**
- https://www.gamesradar.com/olliolli-world-tips
- https://attackofthefanboy.com/guides/olliolli-world-tips-for-grinding-and-combos/
- https://nintendolife.com/reviews/switch-eshop/olliolli-world
- https://blog.playstation.com/?p=123751
- https://www.mariowiki.com/Mini_Turbo
- https://www.nintendolife.com/guides/mario-kart-8-deluxe-drifting-guide-how-to-drift-slipstream-and-boost
- https://kotaku.com/everything-you-didn-t-know-about-drifting-in-mario-kart-1819196173
- https://giantbomb.com/wiki/Concepts/Revert
- https://strategywiki.org/wiki/Tony_Hawk%27s_Pro_Skater_2/Gameplay

**Casual, browser and retention**
- https://poki.com/blog/what-makes-high-quality-browser-game
- https://poki.com/blog/building-multiplayer-open-world-web-games-that-run-everywhere
- https://poki.com/blog/developer-spotlight-blumgi-games-part-1
- https://poki.com/blog/building-web-browser-games-2026
- https://sdk.poki.com/sdk-documentation.html
- https://docs.crazygames.com/resources/getting-to-the-first-frame/
- https://docs.crazygames.com/requirements/technical/
- https://developers.facebook.com/documentation/games/build/game-performance
- https://defold.com/extension-poki-sdk/best-practices
- https://sybogames.com/press/4-billion-downloads
- https://www.pocketgamer.biz/making-of-crossy-road/
- https://adriancrook.com/?p=4709
- https://rowatcher.com/games/10770582427/sled-surfers

**Speed feel**
- https://www.game-feel.com/
- https://www.youtube.com/watch?v=Fy0aCDmgnxg (Juice it or lose it)
- https://www.youtube.com/watch?v=AJdEqssNZ-U (The Art of Screenshake)
- https://www.redbull.com/us-en/descenders-interview
- https://developer.mozilla.org/en-US/docs/Web/API/Vibration_API
- https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion
- https://www.w3.org/WAI/WCAG21/Understanding/three-flashes-or-below-threshold.html

---

## 12. Owner additions (December 5, 2026)

Added to the backlog at the owner's request:

| # | Feature | Notes | Effort |
|---|---|---|---|
| 31 | Better red hat for Pip | Rework the Santa hat: fuller shape, white fur brim and pom-pom, and a tip that flops and lags behind with speed and in the air | S to M |
| 32 | Penguin tail | A small cute tail that wags on Perfect landings and tricks, and tucks during Tuck | S |
| 33 | Avalanche mode | Replaces the blizzard chaser idea (item 26). A rolling avalanche chases Pip down the mountain. Speed keeps you ahead, mistakes let it close in, and getting caught ends the run. Rumble audio and screen shake grow as it nears | L |
