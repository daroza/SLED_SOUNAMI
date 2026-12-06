# Sled Surfer audio

`sled-audio.mjs` is a zero-dependency, zero-asset Web Audio module for Sled Surfer. Every sound (SFX, ride ambience, music) is synthesized at runtime with oscillators, two-operator FM, filtered noise buffers and envelopes. It is engine-agnostic: the game calls it.

- `audio-demo.html`: audition page (serve the folder over HTTP, open the page, press **Unlock audio**).
- `tests/audio.test.mjs`: `node --test tests/audio.test.mjs` (uses a stub AudioContext).

## Signal flow

```
one-shot voices (max 12, oldest stolen) -> sfx bus  -\
continuous layers (wind, runners, ...)  -> sfx bus  --+-> master (mute) -> compressor/limiter -> out gain -> safety soft clip -> speakers
songs -> drive/filter (opens in turbo)   -> music bus -/
reverb sends (bells, chimes)            -> convolver (synthesized impulse) -> master
```

## API

```js
import { createSledAudio, intensityForSpeed } from './audio/sled-audio.mjs';
const audio = createSledAudio(opts);
```

`opts` (all optional): `musicVolume` (0.7), `sfxVolume` (0.9), `muted`, `maxVoices` (12), `maxSpeed` (44), `context` (use an existing or `OfflineAudioContext`), `AudioContextClass`, `document` (for `visibilitychange`, `null` to disable), `random`, `debug` (rethrow internal errors instead of warning).

| Method | Notes |
| --- | --- |
| `unlock()` | Creates or resumes the AudioContext. Call from a user gesture (pointerdown, keydown, touchend). Returns `Promise<boolean>`. Idempotent. |
| `setPaused(bool)` | Suspends or resumes the context. The tab being hidden also suspends it; becoming visible resumes it unless paused. |
| `setMusicVolume(0..1)`, `setSfxVolume(0..1)`, `setMuted(bool)` | Smoothed. Values set before unlock are kept. |
| `update(state)` | Every frame: `{ speed, maxSpeed=44, grounded, carve 0..1, braking, turbo, frenzy, avalanche 0..1, tuck, tunnel 0..1 }`. Drives wind (gain `0.1 + 0.9 (speed/maxSpeed)^1.5`, lowpass 600 Hz to 8 kHz), runner glide and snow rumble (grounded only), carve hiss (`carve * speed`, silent in air), brake scrape, turbo roar and shimmer. In the air the ground layers fade and the wind lifts. Turbo or frenzy also opens the music filter and adds drive. `avalanche` (proximity, 0 far or none, 1 about to be caught) drives a deep rolling rumble and sub tremor whose gain and cutoff rise with proximity, with random ice cracks and booms above 0.6. `tuck` makes the wind a little quieter, brighter and narrower and lightens the runners. `tunnel` (how far inside an ice tunnel) crossfades the wind into a hollow resonant whoosh, adds a glassy ice-skate ring to the runners, sends SFX into a long glassy cave reverb plus slapback, and gives the music a little cave reverb and a gentle low-pass. Transitions ease in and open quickly on the way out; bursting out plays a soft airy whoosh. |
| `coin(streak?)` | Bell "ting" climbing a pentatonic scale on consecutive pickups. The streak is tracked internally and resets after 1 s without a coin; pass a number to force the step. |
| `ring()` | Shimmering major-7/9 bell chord. |
| `launchCharge(level 0..1)` | Call every frame while charging: rising wound-up tone. It fades by itself if not called for 150 ms (checked in `update`). |
| `launch(power 0..1)` | Whoosh + boing + thump, sparkles above 0.65. Releases the charge tone. |
| `jump()` | Small "hup" and snow puff. |
| `land(grade, impact 0..1)` | `'perfect'` thump + sparkle chime, `'good'` thump + soft chime, `'sloppy'` dull scrape, `'stumble'` comedic double bonk and slide whistle. |
| `trick(type)` | `'spin180'`, `'spin360'`, `'flip'`, `'grab'` whoosh/whirl variants with stereo motion. |
| `trickBank(points, chain)` | Reward arpeggio; root climbs one major-scale step per chain link. 500+ and 2000+ points add top notes. |
| `comboBreak()`, `boostStrip()`, `turbo()`, `turboReady()`, `hitHole()`, `hitGift()`, `nearMiss()`, `roofLand()` | One-shots. |
| `medal(tier)` | `'bronze'`, `'silver'`, `'gold'`, `'author'` brass-and-bell fanfares, each grander (author adds a timpani roll). |
| `buried()` | The avalanche catches Pip (about 1.5 s): snow whoomp, low-pass closing down (music is briefly muffled too), then a muffled comedic poof. |
| `present()` | Golden present mid-run: warm sparkle chime with a tiny bell. |
| `unwrap(rarity)` | `'common'`, `'rare'`, `'legendary'`: paper rustle, rising shimmer, reveal chord that grows with rarity (about 1.6 s). |
| `icicleCrack()`, `icicleHit()`, `bonk()`, `equip()`, `levelUnlock()` | Icicle warning crack plus falling whistle; shatter plus thud; soft hollow ceiling knock; quick zip/pop; ascending fanfare with sleigh bells (about 1.5 s). |
| `stomp()` | Tiny tight tick/thup confirming the perfect-landing button press in the air. |
| `finish()`, `newBest()`, `countdown(n)`, `go()`, `uiClick()`, `frenzyStart()`, `frenzyEnd()` | One-shots. `countdown(0)` plays `go()`. |
| `music.play(name, { pool, fadeIn })` | `'jingle'`, `'deck'`, `'carol'`, `'wish'`, `'icecave'` or `'auto'` (rotates on each call, so call it once per run). `pool` limits `'auto'` to a list, each pool keeping its own rotation, e.g. `play('auto', { pool: ['jingle', 'deck', 'carol', 'wish'] })` for normal runs and `play('auto', { pool: ['carol', 'icecave'] })` for the ice cave. Called before unlock it is remembered and starts on unlock. Returns the track key. |
| `music.stop(fadeSeconds=1)` | Fades out and stops the scheduler. |
| `music.setIntensity(0..3)` | 0 lead + soft pad + sleigh bells, 1 adds bass, 2 adds kick/snare and plucked chords, 3 adds hats, 16th sleigh shakes and an octave-doubled lead. Applied on the next bar. |
| `music.setMode(mode)` | `'menu'` (100 BPM, sets intensity 0), `'run'` (track tempo 150 to 160 BPM, sets intensity 1), `'results'` (112 BPM, intensity 1). Tempo changes on the next bar. |
| `music.sting('finish')` | V7 to I bell cadence in the current track's key; plays even when music is stopped. |
| `music.scheduleAhead(seconds)` | Schedule notes now (for `OfflineAudioContext` renders). |
| `music.getStats()`, `getStats()` | Debug info (voices, bpm, bar, notes scheduled). |
| `dispose()` | Stops timers, removes listeners, closes the context it created. |
| `intensityForSpeed(speed)` | 1 below 20 m/s, 2 from 20 to 35, 3 above 35. |

Every method except `unlock` is a safe no-op before unlock, and no method throws into the game loop (errors are reported with `console.warn` unless `debug` is set).

## Integration

```js
import { createSledAudio, intensityForSpeed } from './audio/sled-audio.mjs';

const audio = createSledAudio({ musicVolume: save.musicVolume, sfxVolume: save.sfxVolume });
const unlockOnce = () => audio.unlock();
for (const ev of ['pointerdown', 'keydown', 'touchend']) addEventListener(ev, unlockOnce, { passive: true });

// Menu
audio.music.setMode('menu');
audio.music.play('auto');

// Run start
audio.music.setMode('run');
audio.music.play('auto');            // next track in the rotation
[3, 2, 1].forEach((n, i) => setTimeout(() => audio.countdown(n), i * 1000));
setTimeout(() => audio.go(), 3000);

// 60 Hz simulation step (or once per rendered frame)
function onFrame(sim) {
  audio.update({
    speed: sim.speed, maxSpeed: 44, grounded: sim.grounded, carve: sim.lateralSlip,
    braking: sim.braking, turbo: sim.turboActive, frenzy: sim.frenzyActive,
    avalanche: sim.avalancheProximity, tuck: sim.tucking, tunnel: sim.tunnelDepth,
  });
  if (sim.charging) audio.launchCharge(sim.chargeLevel);
  audio.music.setIntensity(intensityForSpeed(sim.speed)); // quantized to the bar, cheap to call every frame
}

// Simulation events
sim.on('coin', () => audio.coin());
sim.on('stomp', () => audio.stomp());
sim.on('buried', () => audio.buried());
sim.on('land', (e) => audio.land(e.grade, e.impact));
sim.on('trick', (e) => audio.trick(e.type));
sim.on('bank', (e) => audio.trickBank(e.points, e.chain));
sim.on('finish', () => { audio.finish(); audio.music.stop(0.6); audio.music.sting('finish'); });
sim.on('results', (r) => { audio.music.setMode('results'); audio.music.play('auto'); audio.medal(r.medal); });

// Pause menu and settings
pauseMenu.onOpen = () => audio.setPaused(true);
pauseMenu.onClose = () => audio.setPaused(false);
settings.onChange = (s) => { audio.setMusicVolume(s.music); audio.setSfxVolume(s.sfx); audio.setMuted(s.muted); };
```

## Music

Song data is plain "MIDI-style" arrays: each bar is a list of `[midiNote | null, beats]`, plus one chord symbol (or `[chord, beats]` list) per bar, exported as `TRACKS`. A 16th-note step sequencer runs on a 25 ms timer and schedules 120 ms ahead on the audio clock. All four melodies are public domain (Pierpont 1857; Welsh traditional; Leontovych 1914; English traditional); the harmonies, countermelodies and arrangements are original. `icecave` ("Crystal Cavern", E minor, 2/4) is an original celesta piece for the ice-cave level, not a transcription. The Carol of the Bells track uses the "Shchedryk" ostinato and its third-higher statement, then an original descending sequence on the same figure.

## Offline rendering

```js
const oc = new OfflineAudioContext(2, 44100 * 4, 44100);
const a = createSledAudio({ context: oc });
await a.unlock();
a.music.setMode('run'); a.music.setIntensity(3); a.music.play('carol'); a.music.scheduleAhead(4);
const buffer = await oc.startRendering();
```

### Tracks not included yet

These were requested but are left out because no score could be checked from this environment (web fetches to en.wikipedia.org and hooktheory.com are blocked; web search returned only shop listings, no notation) and the melodies are not certain enough from memory to ship:

- Dance of the Sugar Plum Fairy (Tchaikovsky, 1892). The ice-cave level uses the original `icecave` track until a verified transcription is added.
- Sleigh tunes: Up on the Housetop (Hanby, 1864), Over the River and Through the Wood (trad.), Troika from The Seasons Op. 37a No. 11 (Tchaikovsky, 1876), Die Schlittenfahrt from German Dance K. 605 No. 3 (Mozart, 1791), Petersburger Schlittenfahrt Op. 57 (Eilenberg, 1886).

To add one, append a `TRACKS` entry (bars of `[midi, beats]` plus one chord per bar), add its key to `TRACK_ORDER`, and the song-data test checks that every bar fills its meter. Sleigh bells are part of every arrangement automatically.
