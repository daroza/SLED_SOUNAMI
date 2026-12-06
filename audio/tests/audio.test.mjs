import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createSledAudio, intensityForSpeed, TRACKS, TRACK_ORDER, compileTrack, parseChord,
} from '../sled-audio.mjs';

// ---------------------------------------------------------------------------
// Minimal stub of the Web Audio API: enough surface for the module, and it
// records oscillator/buffer-source start() calls so scheduling can be checked.
// ---------------------------------------------------------------------------
class StubParam {
  constructor(v = 0) { this.value = v; this.events = []; }
  _ev(type, value, time) {
    if (!Number.isFinite(value) || !Number.isFinite(time)) throw new Error(`non-finite ${type}(${value}, ${time})`);
    this.events.push([type, value, time]);
    return this;
  }
  setValueAtTime(v, t) { return this._ev('set', v, t); }
  linearRampToValueAtTime(v, t) { return this._ev('lin', v, t); }
  exponentialRampToValueAtTime(v, t) {
    if (v <= 0) throw new Error('exponential ramp to non-positive value');
    return this._ev('exp', v, t);
  }
  setTargetAtTime(v, t, tc) { if (!(tc > 0)) throw new Error('bad time constant'); return this._ev('target', v, t); }
  cancelScheduledValues(t) { this.events = this.events.filter((e) => e[2] < t); return this; }
}
class StubNode {
  constructor(ctx) { this.context = ctx; this.outputs = new Set(); }
  connect(dest) {
    if (!dest || !(dest instanceof StubNode || dest instanceof StubParam)) throw new Error('connect to non-node');
    this.outputs.add(dest); return dest;
  }
  disconnect() { this.outputs.clear(); }
}
class StubSource extends StubNode {
  constructor(ctx) { super(ctx); this.started = null; this.stopped = null; }
  start(t = 0) {
    if (this.started !== null) throw new Error('start() called twice');
    this.started = t; this.context.starts.push(t);
  }
  stop(t = 0) { if (this.started === null) throw new Error('stop() before start()'); this.stopped = t; }
}
class StubOsc extends StubSource {
  constructor(ctx) { super(ctx); this.type = 'sine'; this.frequency = new StubParam(440); this.detune = new StubParam(0); }
}
class StubBufferSource extends StubSource {
  constructor(ctx) { super(ctx); this.buffer = null; this.loop = false; this.playbackRate = new StubParam(1); }
}
class StubBuffer {
  constructor(ch, len, sr) { this.numberOfChannels = ch; this.length = len; this.sampleRate = sr; this.data = Array.from({ length: ch }, () => new Float32Array(len)); }
  getChannelData(i) { return this.data[i]; }
}
class StubContext {
  constructor() {
    this.sampleRate = 48000; this.state = 'suspended'; this.t0 = performance.now();
    this.destination = new StubNode(this); this.starts = []; this.resumes = 0; this.suspends = 0; this.manualTime = null;
    StubContext.instances.push(this);
  }
  get currentTime() { return this.manualTime ?? (performance.now() - this.t0) / 1000; }
  resume() { this.resumes++; this.state = 'running'; return Promise.resolve(); }
  suspend() { this.suspends++; this.state = 'suspended'; return Promise.resolve(); }
  close() { this.state = 'closed'; return Promise.resolve(); }
  createGain() { const n = new StubNode(this); n.gain = new StubParam(1); return n; }
  createOscillator() { return new StubOsc(this); }
  createBufferSource() { return new StubBufferSource(this); }
  createBuffer(ch, len, sr) { return new StubBuffer(ch, len, sr); }
  createBiquadFilter() { const n = new StubNode(this); n.type = 'lowpass'; n.frequency = new StubParam(350); n.Q = new StubParam(1); n.gain = new StubParam(0); return n; }
  createDelay() { const n = new StubNode(this); n.delayTime = new StubParam(0); return n; }
  createStereoPanner() { const n = new StubNode(this); n.pan = new StubParam(0); return n; }
  createWaveShaper() { const n = new StubNode(this); n.curve = null; n.oversample = 'none'; return n; }
  createConvolver() { const n = new StubNode(this); n.buffer = null; n.normalize = true; return n; }
  createDynamicsCompressor() {
    const n = new StubNode(this);
    for (const k of ['threshold', 'knee', 'ratio', 'attack', 'release']) n[k] = new StubParam(0);
    return n;
  }
}
StubContext.instances = [];

class FakeDocument extends EventTarget {
  constructor() { super(); this.hidden = false; this.visibilityState = 'visible'; }
  setHidden(h) { this.hidden = h; this.visibilityState = h ? 'hidden' : 'visible'; this.dispatchEvent(new Event('visibilitychange')); }
}

const ONE_SHOTS = [
  ['coin', []], ['coin', [3]], ['ring', []], ['launchCharge', [0.5]], ['launch', [0.8]], ['jump', []],
  ['land', ['perfect', 1]], ['land', ['good', 0.5]], ['land', ['sloppy', 0.5]], ['land', ['stumble', 0.9]],
  ['trick', ['spin180']], ['trick', ['spin360']], ['trick', ['flip']], ['trick', ['grab']],
  ['trickBank', [2500, 4]], ['comboBreak', []], ['boostStrip', []], ['turbo', []], ['turboReady', []],
  ['hitHole', []], ['hitGift', []], ['nearMiss', []], ['roofLand', []],
  ['medal', ['bronze']], ['medal', ['silver']], ['medal', ['gold']], ['medal', ['author']],
  ['finish', []], ['newBest', []], ['countdown', [3]], ['countdown', [0]], ['go', []], ['uiClick', []],
  ['frenzyStart', []], ['frenzyEnd', []], ['buried', []], ['stomp', []],
  ['present', []], ['unwrap', ['common']], ['unwrap', ['rare']], ['unwrap', ['legendary']], ['icicleCrack', []],
  ['icicleHit', []], ['bonk', []], ['equip', []], ['levelUnlock', []],
];

function exerciseAll(audio) {
  audio.setMusicVolume(0.5); audio.setSfxVolume(0.8); audio.setMuted(true); audio.setMuted(false);
  audio.setPaused(true); audio.setPaused(false);
  audio.update({ speed: 30, grounded: true, carve: 0.5, braking: true, turbo: true, frenzy: true });
  audio.update({ speed: 60, grounded: false });
  audio.update({ speed: 40, grounded: true, tuck: true, avalanche: 0.9 });
  audio.update({ speed: 40, avalanche: 0 });
  audio.update({ speed: 30, tunnel: 1 });
  audio.update({ speed: 30, tunnel: 0 });
  audio.music.play('auto', { pool: ['carol', 'icecave'] });
  audio.update({});
  for (const [name, args] of ONE_SHOTS) audio[name](...args);
  audio.music.setMode('run');
  audio.music.setIntensity(2);
  audio.music.play('auto');
  audio.music.play('carol');
  audio.music.scheduleAhead(0.5);
  audio.music.sting('finish');
  audio.music.stop(0.5);
  audio.getStats();
}

test('intensityForSpeed thresholds', () => {
  assert.equal(intensityForSpeed(0), 1);
  assert.equal(intensityForSpeed(19.9), 1);
  assert.equal(intensityForSpeed(20), 2);
  assert.equal(intensityForSpeed(35), 2);
  assert.equal(intensityForSpeed(35.1), 3);
  assert.equal(intensityForSpeed(67), 3);
  assert.equal(intensityForSpeed(undefined), 1);
});

test('song data: every bar fills the meter and chords parse', () => {
  for (const key of TRACK_ORDER) {
    const c = compileTrack(key); // throws on bad bar lengths or chord counts
    assert.ok(c.bars >= 16, `${key} has ${c.bars} bars`);
    assert.ok(c.lead.some(Boolean));
    assert.ok(c.chordAt.every(Boolean), `${key} has a chord on every step`);
    assert.ok(TRACKS[key].runBpm >= 150 && TRACKS[key].runBpm <= 160);
  }
  assert.deepEqual(parseChord('Gm/F').notes.length, 3);
  assert.equal(parseChord('Gm/F').bass, 5);
  assert.equal(parseChord('Bb').root, 10);
});

test('melody spot checks (note accuracy of known phrases)', () => {
  const pitches = (key, from, to) => TRACKS[key].lead.slice(from, to).flat().map(([n]) => n);
  // Jingle Bells chorus "B B B, B B B, B D G A B" in G.
  assert.deepEqual(pitches('jingle', 16, 20), [71, 71, 71, 71, 71, 71, 71, 74, 67, 69, 71]);
  // Deck the Halls "C Bb A G F G A F" in F.
  assert.deepEqual(pitches('deck', 0, 2), [72, 70, 69, 67, 65, 67, 69, 65]);
  // Carol of the Bells ostinato "Bb A Bb G" in G minor.
  assert.deepEqual(pitches('carol', 0, 1), [70, 69, 70, 67]);
  // We Wish You "G G A G F# E E E" in G.
  assert.deepEqual(pitches('wish', 0, 2), [67, 67, 69, 67, 66, 64, 64, 64]);
});

test('every public method is a safe no-op before unlock', () => {
  const audio = createSledAudio({ document: null, debug: true });
  assert.equal(audio.unlocked, false);
  exerciseAll(audio);
  assert.equal(audio.music.playing, false);
  assert.equal(audio.context, null);
  audio.dispose();
});

test('unlock without any AudioContext available resolves false and stays a no-op', async () => {
  const audio = createSledAudio({ document: null, debug: true, AudioContextClass: null });
  const ok = await audio.unlock();
  assert.equal(ok, typeof globalThis.AudioContext === 'function');
  exerciseAll(audio);
  audio.dispose();
});

test('every public method runs after unlock (stub context, debug rethrows)', async () => {
  const audio = createSledAudio({ AudioContextClass: StubContext, document: null, debug: true });
  const ok = await audio.unlock();
  assert.equal(ok, true);
  assert.equal(audio.unlocked, true);
  assert.equal(audio.context.state, 'running');
  exerciseAll(audio);
  // unlock is idempotent
  assert.equal(await audio.unlock(), true);
  assert.equal(StubContext.instances.filter((c) => c === audio.context).length, 1);
  audio.dispose();
  assert.equal(audio.context.state, 'closed');
});

test('voice cap steals the oldest one-shot', async () => {
  const audio = createSledAudio({ AudioContextClass: StubContext, document: null, debug: true, maxVoices: 12 });
  await audio.unlock();
  audio.context.manualTime = 1;
  for (let i = 0; i < 40; i++) audio.medal('author');
  assert.ok(audio.getStats().voices <= 12, `voices=${audio.getStats().voices}`);
  audio.dispose();
});

test('coin streak climbs and resets after 1 s', async () => {
  const audio = createSledAudio({ AudioContextClass: StubContext, document: null, debug: true });
  await audio.unlock();
  const ctx = audio.context;
  const created = [];
  const orig = ctx.createOscillator.bind(ctx);
  ctx.createOscillator = () => { const o = orig(); created.push(o); return o; };
  const carrierOfNextCoin = () => { const i = created.length; audio.coin(); return created[i].frequency.value; };
  ctx.manualTime = 1;
  const freqs = [];
  for (let i = 0; i < 4; i++) { ctx.manualTime += 0.2; freqs.push(carrierOfNextCoin()); }
  ctx.manualTime += 2;
  freqs.push(carrierOfNextCoin());
  assert.ok(freqs[1] > freqs[0] && freqs[2] > freqs[1] && freqs[3] > freqs[2], `climbing ${freqs}`);
  assert.equal(Math.round(freqs[4]), Math.round(freqs[0]), 'streak reset after 1 s');
  audio.dispose();
});

test('music scheduler schedules notes from its timer and quantizes intensity to the bar', async () => {
  const audio = createSledAudio({ AudioContextClass: StubContext, document: null, debug: true });
  await audio.unlock();
  const ctx = audio.context;
  audio.music.setMode('run');
  audio.music.setIntensity(0);
  const key = audio.music.play('jingle');
  assert.equal(key, 'jingle');
  assert.equal(audio.music.playing, true);
  const startsAfterPlay = ctx.starts.length;
  await new Promise((r) => setTimeout(r, 700)); // real 25 ms timer, stub clock follows wall time (beat 2 is at ~0.45 s)
  const st = audio.music.getStats();
  assert.ok(st.notesScheduled > 0, 'notes were scheduled');
  assert.ok(ctx.starts.length > startsAfterPlay, 'sources were started by the timer');
  const horizon = ctx.currentTime + 0.2;
  assert.ok(ctx.starts.every((t) => t <= horizon), 'nothing scheduled far beyond the lookahead window');
  assert.equal(st.bpm, 156);

  audio.music.setIntensity(3);
  assert.equal(audio.music.intensity, 0, 'intensity change waits for the next bar');
  assert.equal(audio.music.getStats().pendingIntensity, 3);
  audio.music.scheduleAhead(2); // one 4/4 bar at 156 BPM is ~1.54 s
  assert.equal(audio.music.intensity, 3);
  audio.music.stop(0.2);
  assert.equal(audio.music.playing, false);
  const n = audio.music.getStats().notesScheduled;
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(audio.music.getStats().notesScheduled, n, 'scheduler stopped');
  audio.dispose();
});

test('music auto rotation, pending play before unlock, every track schedules', async () => {
  const audio = createSledAudio({ AudioContextClass: StubContext, document: null, debug: true });
  audio.music.play('auto'); // before unlock: remembered
  await audio.unlock();
  assert.equal(audio.music.track, 'jingle');
  const seen = [audio.music.track];
  for (let i = 0; i < 4; i++) seen.push(audio.music.play('auto'));
  assert.deepEqual(seen, ['jingle', 'deck', 'carol', 'wish', 'icecave']);
  const cave = [];
  for (let i = 0; i < 3; i++) cave.push(audio.music.play('auto', { pool: ['icecave', 'carol'] }));
  assert.deepEqual(cave, ['icecave', 'carol', 'icecave'], 'pool rotation');
  assert.equal(audio.music.play('auto'), 'jingle', 'default rotation unaffected by pool rotation');
  assert.equal(audio.music.play('auto', { pool: ['nope'] }), 'deck', 'invalid pool falls back to all tracks');
  for (const k of TRACK_ORDER) {
    audio.music.setIntensity(3);
    audio.music.play(k);
    const before = audio.music.getStats().notesScheduled;
    audio.music.scheduleAhead(4);
    assert.ok(audio.music.getStats().notesScheduled > before + 10, `${k} scheduled notes`);
  }
  audio.music.stop(0);
  audio.dispose();
});

test('visibilitychange suspends and resumes; setPaused holds suspension', async () => {
  const doc = new FakeDocument();
  const audio = createSledAudio({ AudioContextClass: StubContext, document: doc, debug: true });
  await audio.unlock();
  const ctx = audio.context;
  doc.setHidden(true);
  assert.equal(ctx.state, 'suspended');
  doc.setHidden(false);
  assert.equal(ctx.state, 'running');
  audio.setPaused(true);
  assert.equal(ctx.state, 'suspended');
  doc.setHidden(true); doc.setHidden(false);
  assert.equal(ctx.state, 'suspended', 'stays paused when tab becomes visible');
  audio.setPaused(false);
  assert.equal(ctx.state, 'running');
  audio.dispose();
});

test('accepts an injected context and never starts timers for offline contexts', async () => {
  const ctx = new StubContext();
  ctx.startRendering = () => Promise.resolve(null); // looks like an OfflineAudioContext
  const audio = createSledAudio({ context: ctx, document: null, debug: true });
  await audio.unlock();
  assert.equal(audio.context, ctx);
  assert.equal(ctx.resumes, 0, 'offline contexts are not resumed');
  audio.music.play('deck');
  const n = audio.music.scheduleAhead(3);
  assert.ok(n > 0);
  audio.dispose();
});

test('avalanche layer fires accents above 0.6 proximity, none below; tuck and new one-shots run', async () => {
  const audio = createSledAudio({ AudioContextClass: StubContext, document: null, debug: true });
  await audio.unlock();
  const ctx = audio.context;
  ctx.manualTime = 1;
  const startsAt = () => ctx.starts.length;
  let before = startsAt();
  for (let i = 0; i < 300; i++) { ctx.manualTime += 1 / 60; audio.update({ speed: 30, avalanche: 0.4, tuck: true }); }
  assert.equal(startsAt(), before, 'no accents at 0.4');
  before = startsAt();
  for (let i = 0; i < 300; i++) { ctx.manualTime += 1 / 60; audio.update({ speed: 30, avalanche: 0.95 }); }
  const accents = startsAt() - before;
  assert.ok(accents > 0, 'accents at 0.95');
  audio.buried();
  audio.stomp();
  audio.dispose();
});

test('tunnel sweep runs and bursting out of a tunnel plays an opening whoosh', async () => {
  const audio = createSledAudio({ AudioContextClass: StubContext, document: null, debug: true });
  await audio.unlock();
  const ctx = audio.context;
  ctx.manualTime = 1;
  for (let i = 0; i <= 60; i++) { ctx.manualTime += 1 / 60; audio.update({ speed: 30, tunnel: Math.min(1, i / 30) }); }
  const before = ctx.starts.length;
  ctx.manualTime += 1 / 60; audio.update({ speed: 30, tunnel: 0 });
  assert.ok(ctx.starts.length > before, 'exit whoosh started');
  assert.ok(audio.getStats().voices >= 1);
  audio.dispose();
});

test('icecave is a 2/4 track in the rotation', () => {
  assert.equal(TRACKS.icecave.beatsPerBar, 2);
  assert.ok(TRACK_ORDER.includes('icecave'));
});
