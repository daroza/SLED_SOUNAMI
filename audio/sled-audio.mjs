/**
 * Sled Surfer audio
 * -----------------
 * Self-contained, zero-dependency, zero-asset Web Audio module: sound effects,
 * speed-driven ambience layers and a lookahead step-sequenced Christmas
 * soundtrack, all synthesized at runtime (oscillators, FM, filtered noise).
 *
 * Usage: const audio = createSledAudio(); button.onclick = () => audio.unlock();
 * Every method is a safe no-op until unlock() has created the AudioContext.
 */

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

const MUSIC_TRIM = 0.34; // music bus headroom under SFX at full volume
const clamp = (x, lo = 0, hi = 1) => {
  const v = Number(x);
  if (!Number.isFinite(v)) return lo;
  return v < lo ? lo : v > hi ? hi : v;
};
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const PENTA = [0, 2, 4, 7, 9];
const scaleStep = (scale, k) => 12 * Math.floor(k / scale.length) + scale[k % scale.length];

/** Music intensity for a given speed in m/s: 1 below 20, 2 from 20 to 35, 3 above 35. */
export function intensityForSpeed(speed) {
  const s = Number(speed) || 0;
  if (s < 20) return 1;
  if (s <= 35) return 2;
  return 3;
}

// ---------------------------------------------------------------------------
// Song data ("MIDI-style"): each bar is a list of [midiNote | null, beats].
// All melodies are public domain; harmonies and arrangements are original.
// ---------------------------------------------------------------------------

const rep = (bars, n) => Array.from({ length: n }, () => bars).flat();

// Jingle Bells (James Lord Pierpont, 1857), G major, 4/4.
const JB_VERSE = [
  [[62, 1], [71, 1], [69, 1], [67, 1]], // Dash-ing through the
  [[62, 3], [62, 0.5], [62, 0.5]], // snow, in a
  [[62, 1], [71, 1], [69, 1], [67, 1]], // one-horse o-pen
  [[64, 4]], // sleigh,
  [[64, 1], [72, 1], [71, 1], [69, 1]], // o'er the fields we
  [[66, 4]], // go,
  [[74, 1], [74, 1], [72, 1], [69, 1]], // laugh-ing all the
  [[71, 4]], // way.
  [[62, 1], [71, 1], [69, 1], [67, 1]], // Bells on bob-tail
  [[62, 4]], // ring,
  [[62, 1], [71, 1], [69, 1], [67, 1]], // mak-ing spir-its
  [[64, 3], [64, 1]], // bright, what
  [[64, 1], [72, 1], [71, 1], [69, 1]], // fun it is to
  [[74, 1], [74, 1], [74, 1], [74, 1]], // ride and sing a
  [[76, 1], [74, 1], [72, 1], [69, 1]], // sleigh-ing song to-
  [[67, 4]], // night!
];
const JB_HOOK = [
  [[71, 1], [71, 1], [71, 2]], // Jin-gle bells,
  [[71, 1], [71, 1], [71, 2]], // jin-gle bells,
  [[71, 1], [74, 1], [67, 1.5], [69, 0.5]], // jin-gle all the
  [[71, 4]], // way!
];
const JB_CHORUS = [
  ...JB_HOOK,
  [[72, 1], [72, 1], [72, 1.5], [72, 0.5]], // Oh what fun it
  [[72, 1], [71, 1], [71, 1], [71, 0.5], [71, 0.5]], // is to ride in a
  [[71, 1], [69, 1], [69, 1], [71, 1]], // one-horse o-pen
  [[69, 2], [74, 2]], // sleigh, hey!
  ...JB_HOOK,
  [[72, 1], [72, 1], [72, 1.5], [72, 0.5]],
  [[72, 1], [71, 1], [71, 1], [71, 0.5], [71, 0.5]],
  [[74, 1], [74, 1], [72, 1], [69, 1]], // one-horse o-pen
  [[67, 4]], // sleigh!
];
const JB_CHORDS = [
  'G', 'G', 'G', 'C', 'Am', 'D', 'D7', 'G',
  'G', 'G', 'G', 'C', 'Am', 'D7', 'D7', 'G',
  'G', 'G', 'G', 'G', 'C', [['C', 1], ['G', 3]], 'A7', 'D7',
  'G', 'G', 'G', 'G', 'C', [['C', 1], ['G', 3]], 'D7', 'G',
];

// Deck the Halls (Welsh traditional "Nos Galan"), F major, 4/4.
const DECK_LINE = [
  [[72, 1.5], [70, 0.5], [69, 1], [67, 1]], // Deck the halls with
  [[65, 1], [67, 1], [69, 1], [65, 1]], // boughs of hol-ly,
  [[67, 0.5], [69, 0.5], [70, 0.5], [67, 0.5], [69, 1.5], [67, 0.5]], // fa la la la la, la
  [[65, 1], [64, 1], [65, 2]], // la la la.
];
const DECK_LEAD = [
  ...DECK_LINE,
  ...DECK_LINE, // 'Tis the sea-son to be jol-ly
  [[67, 1.5], [69, 0.5], [70, 1], [67, 1]], // Don we now our
  [[69, 1.5], [70, 0.5], [72, 1], [67, 1]], // gay ap-par-el,
  [[69, 0.5], [71, 0.5], [72, 1], [74, 0.5], [76, 0.5], [77, 1]], // fa la la, la la la,
  [[76, 1], [74, 1], [72, 2]], // la la la.
  [[72, 1.5], [70, 0.5], [69, 1], [67, 1]], // Troll the an-cient
  [[65, 1], [67, 1], [69, 1], [65, 1]], // yule-tide car-ol,
  [[74, 0.5], [74, 0.5], [74, 0.5], [74, 0.5], [72, 1.5], [70, 0.5]], // fa la la la la, la
  [[69, 1], [67, 1], [65, 2]], // la la la.
];
const DECK_LINE_CHORDS = ['F', 'F', [['C7', 2], ['F', 2]], [['F', 1], ['C7', 1], ['F', 2]]];
const DECK_CHORDS = [
  ...DECK_LINE_CHORDS,
  ...DECK_LINE_CHORDS,
  'C7', [['F', 2], ['C', 2]], [['Dm', 2], ['G7', 2]], 'C',
  'F', 'F', [['Bb', 2], ['C7', 2]], [['F', 1], ['C7', 1], ['F', 2]],
];

// Carol of the Bells (Mykola Leontovych, "Shchedryk", 1914), G minor, 3/4.
const CB_OSTINATO = [[70, 1], [69, 0.5], [70, 0.5], [67, 1]]; // Bb A Bb G
const CB_THIRD = [[74, 1], [72, 0.5], [74, 0.5], [70, 1]]; // same figure a third up
const CB_DESCENT = [
  [[79, 1], [77, 0.5], [79, 0.5], [74, 1]],
  [[77, 1], [75, 0.5], [77, 0.5], [72, 1]],
  [[75, 1], [74, 0.5], [75, 0.5], [70, 1]],
  [[74, 1], [72, 0.5], [74, 0.5], [69, 1]],
];
const CB_LEAD = [...rep([CB_OSTINATO], 8), ...rep([CB_THIRD], 8), ...CB_DESCENT, ...CB_DESCENT];
const CB_COUNTER = [...rep([null], 8), ...rep([CB_OSTINATO], 16)];
const CB_CHORDS = [...rep(['Gm', 'Gm/F', 'Eb', 'D'], 4), ...rep(['Gm', 'F', 'Eb', 'D'], 2)];

// We Wish You a Merry Christmas (English West Country traditional), G major, 3/4.
// The pickup notes are written at the end of the preceding bar so the song loops cleanly.
const WISH_A = [
  [[67, 1], [67, 0.5], [69, 0.5], [67, 0.5], [66, 0.5]], // wish you a mer-ry
  [[64, 1], [64, 1], [64, 1]], // Christ-mas, we
  [[69, 1], [69, 0.5], [71, 0.5], [69, 0.5], [67, 0.5]], // wish you a mer-ry
  [[66, 1], [62, 1], [62, 1]], // Christ-mas, we
  [[71, 1], [71, 0.5], [72, 0.5], [71, 0.5], [69, 0.5]], // wish you a mer-ry
  [[67, 1], [64, 1], [62, 0.5], [62, 0.5]], // Christ-mas and a
  [[64, 1], [69, 1], [66, 1]], // hap-py new
  [[67, 2], [62, 1]], // year! (We / Good)
];
const WISH_B = [
  [[67, 1], [67, 1], [67, 1]], // tid-ings we
  [[66, 2], [66, 1]], // bring to
  [[67, 1], [66, 1], [64, 1]], // you and your
  [[62, 2], [69, 1]], // kin, good
  [[71, 1], [69, 1], [67, 1]], // tid-ings for
  [[74, 1], [62, 1], [62, 0.5], [62, 0.5]], // Christ-mas and a
  [[64, 1], [69, 1], [66, 1]], // hap-py new
  [[67, 2], [62, 1]], // year! (We)
];
const WISH_A_CHORDS = ['G', 'C', 'A7', 'D', 'B7', 'Em', [['C', 1], ['D7', 2]], 'G'];
const WISH_B_CHORDS = ['G', 'D', 'Em', 'D', 'G', 'Bm', [['C', 1], ['D7', 2]], 'G'];

// Crystal Cavern: an ORIGINAL celesta piece for the ice-cave level (E minor, 2/4), written for
// this game. It is not a transcription of any existing work.
const ICE_A = [
  [[71, 0.5], [76, 0.5], [79, 0.5], [78, 0.5]],
  [[76, 0.5], [71, 0.5], [72, 1]],
  [[71, 0.5], [69, 0.5], [67, 0.5], [66, 0.5]],
  [[67, 0.5], [66, 0.5], [64, 1]],
  [[71, 0.5], [76, 0.5], [79, 0.5], [81, 0.5]],
  [[83, 0.5], [81, 0.5], [79, 1]],
  [[78, 0.5], [76, 0.5], [75, 0.5], [78, 0.5]],
  [[76, 1.5], [null, 0.5]],
];
const ICE_B = [
  [[74, 0.5], [79, 0.5], [83, 0.5], [81, 0.5]],
  [[79, 0.5], [74, 0.5], [76, 1]],
  [[72, 0.5], [76, 0.5], [79, 0.5], [78, 0.5]],
  [[76, 0.5], [74, 0.5], [71, 1]],
  [[72, 0.5], [71, 0.5], [69, 0.5], [71, 0.5]],
  [[72, 0.5], [74, 0.5], [76, 1]],
  [[75, 0.5], [78, 0.5], [81, 0.5], [78, 0.5]],
  [[75, 1], [71, 1]],
];
const ICE_A_CHORDS = ['Em', [['Em', 1], ['Am', 1]], [['C', 1], ['B7', 1]], 'Em', 'Em', [['G', 1], ['C', 1]], 'B7', 'Em'];
const ICE_B_CHORDS = ['G', [['G', 1], ['C', 1]], 'C', [['G', 1], ['B7', 1]], 'Am', [['Am', 1], ['C', 1]], 'B7', 'B7'];

export const TRACKS = {
  jingle: {
    title: 'Jingle Bells', beatsPerBar: 4, runBpm: 156, tonic: 67, minor: false, shift: 12,
    lead: [...JB_VERSE, ...JB_CHORUS], chords: JB_CHORDS,
  },
  deck: {
    title: 'Deck the Halls', beatsPerBar: 4, runBpm: 150, tonic: 65, minor: false, shift: 12,
    lead: DECK_LEAD, chords: DECK_CHORDS,
  },
  carol: {
    title: 'Carol of the Bells', beatsPerBar: 3, runBpm: 152, tonic: 67, minor: true, shift: 12,
    lead: CB_LEAD, counter: CB_COUNTER, chords: CB_CHORDS,
  },
  icecave: {
    title: 'Crystal Cavern (original)', beatsPerBar: 2, runBpm: 152, tonic: 64, minor: true, shift: 12,
    lead: [...ICE_A, ...ICE_B, ...ICE_A], chords: [...ICE_A_CHORDS, ...ICE_B_CHORDS, ...ICE_A_CHORDS],
  },
  wish: {
    title: 'We Wish You a Merry Christmas', beatsPerBar: 3, runBpm: 160, tonic: 67, minor: false, shift: 12,
    lead: [...WISH_A, ...WISH_A, ...WISH_B], chords: [...WISH_A_CHORDS, ...WISH_A_CHORDS, ...WISH_B_CHORDS],
  },
};
export const TRACK_ORDER = ['jingle', 'deck', 'carol', 'wish', 'icecave'];

// ---------------------------------------------------------------------------
// Song compiler: bars of [note, beats] -> per-16th-step event tables
// ---------------------------------------------------------------------------

const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const QUALITY = { '': [0, 4, 7], m: [0, 3, 7], '7': [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], dim: [0, 3, 6], sus4: [0, 5, 7] };

export function parseChord(name) {
  const m = /^([A-G])([b#]?)(maj7|m7|m|7|dim|sus4)?(?:\/([A-G])([b#]?))?$/.exec(name);
  if (!m) throw new Error(`Bad chord "${name}"`);
  const acc = (a) => (a === 'b' ? -1 : a === '#' ? 1 : 0);
  const root = (PC[m[1]] + acc(m[2]) + 12) % 12;
  const bass = m[4] ? (PC[m[4]] + acc(m[5]) + 12) % 12 : root;
  const intervals = QUALITY[m[3] || ''];
  // Pad voicing: close position between MIDI 55 and 70.
  const notes = intervals.map((iv) => {
    let n = 48 + root + iv;
    while (n < 55) n += 12;
    while (n > 70) n -= 12;
    return n;
  }).sort((a, b) => a - b);
  let bassNote = 36 + bass;
  if (bassNote < 38) bassNote += 12;
  return { name, root, bass, intervals, notes, bassNote, fifth: bassNote + 7 > 50 ? bassNote - 5 : bassNote + 7 };
}

const compiledCache = new Map();
export function compileTrack(key) {
  if (compiledCache.has(key)) return compiledCache.get(key);
  const def = TRACKS[key];
  if (!def) throw new Error(`Unknown track "${key}"`);
  const spb = def.beatsPerBar * 4;
  const bars = def.lead.length;
  const total = bars * spb;
  const lead = new Array(total).fill(null);
  const counter = new Array(total).fill(null);
  const fill = (table, barList, label) => {
    barList.forEach((bar, b) => {
      if (!bar) return;
      let pos = 0;
      for (const [note, beats] of bar) {
        const steps = Math.round(beats * 4);
        if (Math.abs(steps - beats * 4) > 1e-6) throw new Error(`${key} ${label} bar ${b + 1}: duration not on 16th grid`);
        if (note != null) {
          const s = b * spb + Math.round(pos * 4);
          (table[s] ||= []).push({ m: note, steps });
        }
        pos += beats;
      }
      if (Math.abs(pos - def.beatsPerBar) > 1e-6) throw new Error(`${key} ${label} bar ${b + 1} has ${pos} beats`);
    });
  };
  fill(lead, def.lead, 'lead');
  if (def.counter) fill(counter, def.counter, 'counter');
  if (def.chords.length !== bars) throw new Error(`${key}: ${def.chords.length} chord bars for ${bars} lead bars`);
  const chordAt = new Array(total);
  const chordStart = new Array(total).fill(null);
  def.chords.forEach((entry, b) => {
    const parts = typeof entry === 'string' ? [[entry, def.beatsPerBar]] : entry;
    let pos = 0;
    for (const [name, beats] of parts) {
      const ch = parseChord(name);
      const s0 = b * spb + Math.round(pos * 4);
      const steps = Math.round(beats * 4);
      chordStart[s0] = { chord: ch, steps };
      for (let i = 0; i < steps; i++) chordAt[s0 + i] = ch;
      pos += beats;
    }
    if (Math.abs(pos - def.beatsPerBar) > 1e-6) throw new Error(`${key} chords bar ${b + 1} has ${pos} beats`);
  });
  const c = { key, def, spb, bars, total, lead, counter, chordAt, chordStart, shift: def.shift || 0 };
  compiledCache.set(key, c);
  return c;
}

// Rhythm patterns per meter, in 16th steps within the bar.
const PATTERNS = {
  4: { bass: [0, 8], bass3: [14], pluck: [4, 12], kick: [0, 8], kick3: [10], snare: [4, 12], ghost: [], openHat: 14 },
  3: { bass: [0], bass3: [8], pluck: [4, 8], kick: [0], kick3: [6], snare: [8], ghost: [4], openHat: 10 },
  2: { bass: [0], bass3: [4], pluck: [2, 6], kick: [0], kick3: [6], snare: [4], ghost: [], openHat: 6 },
};

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/**
 * @param {object} [opts]
 * @param {BaseAudioContext} [opts.context] use this context (e.g. an OfflineAudioContext) instead of creating one
 * @param {Function} [opts.AudioContextClass] constructor to use instead of window.AudioContext
 * @param {number} [opts.musicVolume=0.7] @param {number} [opts.sfxVolume=0.9] @param {boolean} [opts.muted=false]
 * @param {number} [opts.maxVoices=12] simultaneous one-shot voices before the oldest is stolen
 * @param {number} [opts.maxSpeed=44] default speed that maps to "full" for continuous layers
 * @param {Document|null} [opts.document] document for visibilitychange (defaults to globalThis.document)
 * @param {Function} [opts.random] RNG in [0,1) for variation (defaults to Math.random)
 * @param {boolean} [opts.debug=false] rethrow internal errors instead of warning
 */
export function createSledAudio(opts = {}) {
  const cfg = {
    maxVoices: Math.max(1, opts.maxVoices ?? 12),
    maxSpeed: opts.maxSpeed ?? 44,
    lookahead: opts.lookahead ?? 0.12,
    interval: opts.scheduleInterval ?? 25,
  };
  const rand = typeof opts.random === 'function' ? opts.random : Math.random;
  const rr = (a, b) => a + (b - a) * rand();
  const detune = (amt = 12) => rr(-amt, amt);
  const doc = opts.document !== undefined ? opts.document : (typeof document !== 'undefined' ? document : null);

  let ctx = null;
  let ready = false;
  let offline = false;
  let ownsContext = false;
  let musicVol = clamp(opts.musicVolume ?? 0.7);
  let sfxVol = clamp(opts.sfxVolume ?? 0.9);
  let muted = !!opts.muted;
  let paused = false;
  let N = null; // node graph
  let noiseBuf = null;
  const voices = [];
  const lastVals = new WeakMap();
  let coinStreak = -1;
  let lastCoinAt = -Infinity;
  let chargeLastCall = -1;
  let avNextAccent = -1;
  let lastTunnel = 0;
  let warned = 0;

  const now = () => ctx.currentTime;
  const isHidden = () => !!(doc && (doc.hidden || doc.visibilityState === 'hidden'));

  function report(err) {
    if (opts.debug) throw err;
    if (warned++ < 5 && typeof console !== 'undefined') console.warn('[sled-audio]', err);
  }
  /** Wrap a method so it is a silent no-op before unlock and never throws into the game loop. */
  const guard = (fn) => (...args) => {
    if (!ready) return undefined;
    try { return fn(...args); } catch (err) { report(err); return undefined; }
  };

  // ----- node helpers ------------------------------------------------------
  const gainNode = (v = 1) => { const g = ctx.createGain(); g.gain.value = v; return g; };
  const safeF = (f) => Math.min(Math.max(f, 1), ctx.sampleRate * 0.45);
  const filterNode = (type, freq, Q = 0.7) => {
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = safeF(freq); f.Q.value = Q; return f;
  };
  const connectAll = (node, dest) => {
    if (Array.isArray(dest)) { for (const d of dest) if (d) node.connect(d); } else node.connect(dest);
  };
  const panner = (pan) => {
    if (typeof ctx.createStereoPanner !== 'function') return null;
    const p = ctx.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); return p;
  };
  function smooth(param, value, tc) {
    const last = lastVals.get(param);
    if (last !== undefined && Math.abs(last - value) <= 1e-4 + Math.abs(value) * 0.003) return;
    lastVals.set(param, value);
    param.setTargetAtTime(value, now(), tc);
  }
  function makeNoise(seconds = 2) {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }
  /** Longer, brighter, glassy ice-cave impulse with discrete early echoes off the walls. */
  function makeCaveImpulse(seconds = 3.6) {
    const sr = ctx.sampleRate;
    const len = Math.floor(sr * seconds);
    const buf = ctx.createBuffer(2, len, sr);
    const echoes = [0.023, 0.041, 0.067, 0.097, 0.131];
    const rings = [2150, 3320, 4710];
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let lp = 0;
      const ph = rings.map(() => Math.random() * 6.28);
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        const decay = Math.exp(-t * 1.7);
        lp += (Math.random() * 2 - 1 - lp) * 0.75;
        let x = t < 0.018 ? 0 : lp * decay * 0.8;
        for (let r = 0; r < rings.length; r++) x += 0.05 * Math.sin(6.2832 * rings[r] * (1 + ch * 0.003) * t + ph[r]) * decay * Math.exp(-t * 0.6);
        d[i] = x;
      }
      for (let e = 0; e < echoes.length; e++) {
        const i = Math.floor((echoes[e] + ch * 0.004) * sr);
        if (i < len) d[i] += 0.5 * Math.pow(0.72, e);
      }
    }
    return buf;
  }
  function makeImpulse(seconds = 2.2) {
    const sr = ctx.sampleRate;
    const len = Math.floor(sr * seconds);
    const buf = ctx.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        const decay = Math.exp(-t * 3.2);
        lp += (Math.random() * 2 - 1 - lp) * (0.55 - 0.4 * (t / seconds)); // darker tail
        d[i] = t < 0.012 ? 0 : lp * decay;
      }
    }
    return buf;
  }
  function driveCurve(k = 2.6, n = 2048) {
    const c = new Float32Array(n);
    const norm = Math.tanh(k);
    for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; c[i] = Math.tanh(k * x) / norm; }
    return c;
  }
  function safetyCurve(n = 4096) {
    const c = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i / (n - 1)) * 2 - 1;
      const ax = Math.abs(x);
      c[i] = Math.sign(x) * (ax <= 0.6 ? ax : 0.6 + 0.38 * Math.tanh((ax - 0.6) / 0.38));
    }
    return c;
  }
  function loopNoise(rate = 1) {
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf; s.loop = true; s.playbackRate.value = rate;
    s.start(now(), rand() * 1.9);
    return s;
  }

  // ----- synthesis primitives ----------------------------------------------
  // Envelopes always start at 0 and end at ~-80 dB to stay click-free.
  function envelope(param, t, attack, peak, dur) {
    const a = Math.max(0.001, Math.min(attack, dur * 0.9));
    param.setValueAtTime(0, t);
    param.linearRampToValueAtTime(peak, t + a);
    param.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, a + 0.01));
  }

  /** Oscillator with pitch glide and percussive envelope. */
  function tone(dest, list, type, f, t, dur, peak, o = {}) {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(safeF(f), t);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(safeF(o.f2), t + (o.glide ?? dur));
    if (o.f3) osc.frequency.exponentialRampToValueAtTime(safeF(o.f3), t + dur);
    osc.detune.value = o.detune ?? 0;
    const g = ctx.createGain();
    envelope(g.gain, t, o.attack ?? 0.004, peak, dur);
    let head = osc;
    if (o.lp) { const f2 = filterNode('lowpass', o.lp, o.q ?? 0.8); if (o.lp2) { f2.frequency.setValueAtTime(o.lp, t); f2.frequency.exponentialRampToValueAtTime(o.lp2, t + dur); } osc.connect(f2); head = f2; }
    head.connect(g);
    connectAll(g, dest);
    osc.start(t); osc.stop(t + dur + 0.05);
    if (list) list.push(osc);
    return { osc, gain: g };
  }

  /** Filtered noise burst with optional filter sweep (f -> f2 -> f3). */
  function noise(dest, list, t, dur, peak, type, f, o = {}) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.playbackRate.value = o.rate ?? 1;
    const flt = filterNode(type, f, o.q ?? 1);
    if (o.f2) {
      flt.frequency.setValueAtTime(f, t);
      flt.frequency.exponentialRampToValueAtTime(o.f2, t + (o.mid ?? (o.f3 ? dur * 0.5 : dur)));
      if (o.f3) flt.frequency.exponentialRampToValueAtTime(o.f3, t + dur);
    }
    const g = ctx.createGain();
    envelope(g.gain, t, o.attack ?? 0.003, peak, dur);
    src.connect(flt);
    let head = flt;
    if (o.hp) { const h = filterNode('highpass', o.hp, 0.7); flt.connect(h); head = h; }
    head.connect(g);
    connectAll(g, dest);
    src.start(t, rand() * 1.5);
    src.stop(t + dur + 0.05);
    if (list) list.push(src);
    return { src, filter: flt, gain: g };
  }

  /** Two-operator FM bell (celesta / music box) plus an inharmonic "tine" partial. */
  function bell(dest, list, f, t, dur, peak, o = {}) {
    f = safeF(f);
    let ratio = o.ratio ?? 4;
    while (ratio > 1 && f * ratio > ctx.sampleRate * 0.45) ratio -= 1; // keep the modulator below Nyquist
    const index = (o.index ?? 2.2) * Math.min(1, 700 / f);
    const car = ctx.createOscillator(); car.type = 'sine'; car.frequency.value = f;
    const mod = ctx.createOscillator(); mod.type = 'sine'; mod.frequency.value = f * ratio;
    const mg = ctx.createGain();
    mg.gain.setValueAtTime(f * index, t);
    mg.gain.setTargetAtTime(f * index * 0.08, t, o.bright ?? 0.12);
    mod.connect(mg); mg.connect(car.frequency);
    if (o.detune) { car.detune.value = o.detune; mod.detune.value = o.detune; }
    const g = ctx.createGain();
    envelope(g.gain, t, 0.003, peak, dur);
    car.connect(g);
    connectAll(g, dest);
    car.start(t); mod.start(t);
    car.stop(t + dur + 0.05); mod.stop(t + dur + 0.05);
    if (list) list.push(car, mod);
    if ((o.tine ?? 0.25) > 0 && f * 5.4 < ctx.sampleRate * 0.45) {
      tone(dest, list, 'sine', f * 5.43, t, Math.min(0.12, dur), peak * (o.tine ?? 0.25), { attack: 0.002 });
    }
    return g;
  }

  /** Brass-like swell for fanfares: detuned saws through an enveloped lowpass. */
  function brass(dest, list, f, t, dur, peak) {
    const flt = filterNode('lowpass', f * 1.5, 1.2);
    flt.frequency.setValueAtTime(f * 1.2, t);
    flt.frequency.linearRampToValueAtTime(Math.min(f * 7, 12000), t + 0.06);
    flt.frequency.setTargetAtTime(Math.min(f * 3.5, 9000), t + 0.06, 0.15);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.035);
    g.gain.linearRampToValueAtTime(peak * 0.72, t + 0.14);
    g.gain.linearRampToValueAtTime(peak * 0.6, t + Math.max(0.15, dur));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.25);
    for (const c of [-6, 6]) {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = c + detune(3);
      o.connect(flt); o.start(t); o.stop(t + dur + 0.3);
      if (list) list.push(o);
    }
    flt.connect(g); connectAll(g, dest);
  }

  /** Sleigh-bell shake: a broadband jingle plus ringing narrow bands, with 3 micro-hits. */
  function sleighHit(dest, list, t, peak, len = 0.16) {
    const src = ctx.createBufferSource(); src.buffer = noiseBuf;
    const hp = filterNode('highpass', 6500, 0.7);
    const bands = [5600, 7400, 9300, 11200];
    const g = ctx.createGain();
    const p = g.gain;
    p.setValueAtTime(0, t);
    const hits = [0, 0.011 + rand() * 0.006, 0.026 + rand() * 0.008];
    hits.forEach((h, i) => {
      const lv = peak * [1, 0.65, 0.45][i];
      p.linearRampToValueAtTime(lv, t + h + 0.002);
      p.exponentialRampToValueAtTime(lv * 0.25, t + h + 0.009);
    });
    p.exponentialRampToValueAtTime(0.0001, t + len);
    src.connect(hp);
    const sum = gainNode(0.6);
    hp.connect(sum);
    for (const b of bands) {
      const bp = filterNode('bandpass', b * (1 + detune(0.03)), 14);
      const bg = gainNode(2.2);
      hp.connect(bp); bp.connect(bg); bg.connect(sum);
    }
    sum.connect(g); connectAll(g, dest);
    src.start(t, rand() * 1.5); src.stop(t + len + 0.05);
    if (list) list.push(src);
  }

  // ----- one-shot voice management -----------------------------------------
  function pruneVoices(t) {
    for (let i = voices.length - 1; i >= 0; i--) {
      if (voices[i].end < t) {
        const v = voices[i];
        voices.splice(i, 1);
        try { v.out.disconnect(); } catch (_) { /* already gone */ }
      }
    }
  }
  function steal(v, t) {
    const p = v.out.gain;
    p.cancelScheduledValues(t);
    p.setValueAtTime(p.value, t);
    p.setTargetAtTime(0, t, 0.008);
    for (const s of v.sources) { try { s.stop(t + 0.06); } catch (_) { /* already stopped */ } }
    v.end = t + 0.06;
  }
  /** Create a one-shot voice; returns { t, out, sources }. */
  function voice(dur, o = {}) {
    const t = now() + 0.005;
    pruneVoices(t);
    const live = voices.filter((v) => !v.stolen);
    if (live.length >= cfg.maxVoices) {
      const oldest = live[0];
      oldest.stolen = true;
      steal(oldest, t);
    }
    const out = gainNode(o.gain ?? 1);
    const p = o.pan != null ? panner(o.pan) : null;
    if (p) { out.connect(p); p.connect(N.sfx); } else out.connect(N.sfx);
    if (o.verb) { const s = gainNode(o.verb); out.connect(s); s.connect(N.sfxVerb); }
    const v = { t, end: t + dur + 0.1, out, sources: [], stolen: false };
    voices.push(v);
    return v;
  }

  // ----- graph construction --------------------------------------------------
  function build() {
    noiseBuf = makeNoise(2);
    const n = {};
    // Safety soft clipper after the limiter: linear below 0.6, saturating to < 1.0 above,
    // catching any transient the compressor's attack lets through.
    n.clip = ctx.createWaveShaper();
    n.clip.curve = safetyCurve();
    n.clip.oversample = '2x';
    n.clip.connect(ctx.destination);
    n.out = gainNode(0.89);
    n.out.connect(n.clip);
    n.limiter = ctx.createDynamicsCompressor();
    n.limiter.threshold.value = -9;
    n.limiter.knee.value = 3;
    n.limiter.ratio.value = 20;
    n.limiter.attack.value = 0.002;
    n.limiter.release.value = 0.14;
    n.limiter.connect(n.out);
    n.master = gainNode(muted ? 0 : 1);
    n.master.connect(n.limiter);

    n.reverb = ctx.createConvolver();
    n.reverb.buffer = makeImpulse();
    n.reverbOut = gainNode(0.32);
    n.reverb.connect(n.reverbOut); n.reverbOut.connect(n.master);

    n.sfx = gainNode(sfxVol); n.sfx.connect(n.master);
    n.sfxVerb = gainNode(sfxVol); n.sfxVerb.connect(n.reverb);
    n.music = gainNode(musicVol * MUSIC_TRIM); n.music.connect(n.master);
    n.musicVerb = gainNode(musicVol * MUSIC_TRIM); n.musicVerb.connect(n.reverb);

    // Ice tunnel: a long glassy cave reverb and a filtered slapback, fed from the sfx and music buses.
    n.cave = ctx.createConvolver();
    n.cave.buffer = makeCaveImpulse();
    n.caveOut = gainNode(0.5); n.cave.connect(n.caveOut); n.caveOut.connect(n.master);
    n.caveSfx = gainNode(0); n.sfx.connect(n.caveSfx); n.caveSfx.connect(n.cave);
    n.caveMusic = gainNode(0); n.music.connect(n.caveMusic); n.caveMusic.connect(n.cave);
    n.slapSend = gainNode(0); n.sfx.connect(n.slapSend);
    n.slapDelay = ctx.createDelay(1); n.slapDelay.delayTime.value = 0.095;
    n.slapFilter = filterNode('bandpass', 1800, 0.5);
    n.slapFb = gainNode(0.3);
    n.slapOut = gainNode(0.6);
    n.slapSend.connect(n.slapDelay); n.slapDelay.connect(n.slapFilter);
    n.slapFilter.connect(n.slapFb); n.slapFb.connect(n.slapDelay);
    n.slapFilter.connect(n.slapOut); n.slapOut.connect(n.master);

    // Music chain: songs -> musicIn -> (dry | drive) -> filter -> music bus.
    n.musicIn = gainNode(1);
    n.musicFilter = filterNode('lowpass', 9000, 0.5);
    n.driveDry = gainNode(1);
    n.driveShaper = ctx.createWaveShaper();
    n.driveShaper.curve = driveCurve();
    n.driveShaper.oversample = '2x';
    n.driveWet = gainNode(0);
    n.musicIn.connect(n.driveDry); n.driveDry.connect(n.musicFilter);
    n.musicIn.connect(n.driveShaper); n.driveShaper.connect(n.driveWet); n.driveWet.connect(n.musicFilter);
    n.musicFilter.connect(n.music);

    // Continuous layers -> loops bus -> sfx bus.
    n.loops = gainNode(1); n.loops.connect(n.sfx);
    const L = {};
    // Wind: two decorrelated noise beds panned L/R, a gust LFO, and a soft resonant whistle.
    L.wind = gainNode(0); L.wind.connect(n.loops);
    L.windFilters = [];
    for (const pan of [-0.55, 0.55]) {
      const src = loopNoise(pan < 0 ? 1 : 0.93);
      const lp = filterNode('lowpass', 600, 0.6);
      const p = panner(pan);
      src.connect(lp);
      if (p) { lp.connect(p); p.connect(L.wind); } else lp.connect(L.wind);
      L.windFilters.push(lp);
    }
    L.gustLfo = ctx.createOscillator(); L.gustLfo.frequency.value = 0.21;
    L.gustDepth = gainNode(0);
    L.gustLfo.connect(L.gustDepth); L.gustDepth.connect(L.wind.gain);
    L.gustLfo.start();
    L.whistle = gainNode(0); L.whistle.connect(n.loops);
    L.whistleBp = filterNode('bandpass', 700, 7);
    loopNoise(1.07).connect(L.whistleBp); L.whistleBp.connect(L.whistle);
    L.whistleLfo = ctx.createOscillator(); L.whistleLfo.frequency.value = 0.13;
    const wlDepth = gainNode(160); L.whistleLfo.connect(wlDepth); wlDepth.connect(L.whistleBp.frequency);
    L.whistleLfo.start();

    // Runners: band-passed glide hiss plus a low snow rumble.
    L.runner = gainNode(0); L.runner.connect(n.loops);
    L.runnerBp = filterNode('bandpass', 1200, 1.1);
    loopNoise(0.8).connect(L.runnerBp); L.runnerBp.connect(L.runner);
    L.rumble = gainNode(0); L.rumble.connect(n.loops);
    const rumbleLp = filterNode('lowpass', 220, 0.9);
    loopNoise(0.35).connect(rumbleLp); rumbleLp.connect(L.rumble);

    // Carve: bright edge hiss.
    L.carve = gainNode(0); L.carve.connect(n.loops);
    L.carveBp = filterNode('bandpass', 4500, 0.9);
    const carveHp = filterNode('highpass', 2200, 0.7);
    loopNoise(1.1).connect(carveHp); carveHp.connect(L.carveBp); L.carveBp.connect(L.carve);

    // Brake: gritty resonant scrape with an 18 Hz grain tremolo.
    L.brake = gainNode(0); L.brake.connect(n.loops);
    const brakeBp = filterNode('bandpass', 950, 2.5);
    const brakeTrem = gainNode(0.6);
    loopNoise(0.7).connect(brakeBp); brakeBp.connect(brakeTrem); brakeTrem.connect(L.brake);
    L.brakeLfo = ctx.createOscillator(); L.brakeLfo.frequency.value = 18;
    const blDepth = gainNode(0.4); L.brakeLfo.connect(blDepth); blDepth.connect(brakeTrem.gain);
    L.brakeLfo.start();

    // Turbo: low roar (detuned saws + rumble noise) and a high sparkling shimmer.
    L.turbo = gainNode(0); L.turbo.connect(n.loops);
    L.roarLp = filterNode('lowpass', 320, 1.4);
    L.roarOsc = [];
    for (const [f, d] of [[46, -8], [69.3, 7], [92, 3]]) {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d;
      const og = gainNode(0.33); o.connect(og); og.connect(L.roarLp); o.start(); L.roarOsc.push(o);
    }
    const roarNoise = filterNode('lowpass', 700, 0.7);
    const rnG = gainNode(0.8);
    loopNoise(0.6).connect(roarNoise); roarNoise.connect(rnG); rnG.connect(L.roarLp);
    L.roarLp.connect(L.turbo);
    L.shimmer = gainNode(0); L.shimmer.connect(n.loops);
    const shimTrem = gainNode(0.5);
    for (const f of [2093, 2637, 3136]) {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f * (1 + detune(0.002));
      const og = gainNode(0.12); o.connect(og); og.connect(shimTrem); o.start();
    }
    const shimBp = filterNode('bandpass', 7500, 2.5);
    loopNoise(1.2).connect(shimBp); shimBp.connect(shimTrem);
    L.shimLfo = ctx.createOscillator(); L.shimLfo.frequency.value = 11;
    const slDepth = gainNode(0.5); L.shimLfo.connect(slDepth); slDepth.connect(shimTrem.gain);
    L.shimLfo.start();
    const shimSend = gainNode(0.4); L.shimmer.connect(shimSend); shimSend.connect(n.sfxVerb);

    // Launch charge: rising wound-up tone with accelerating vibrato.
    L.charge = gainNode(0); L.charge.connect(n.loops);
    L.chargeLp = filterNode('lowpass', 1200, 4);
    L.chargeOsc = ctx.createOscillator(); L.chargeOsc.type = 'triangle'; L.chargeOsc.frequency.value = 180;
    L.chargeOsc2 = ctx.createOscillator(); L.chargeOsc2.type = 'square'; L.chargeOsc2.frequency.value = 180; L.chargeOsc2.detune.value = 702;
    const c2g = gainNode(0.25);
    L.chargeOsc.connect(L.chargeLp); L.chargeOsc2.connect(c2g); c2g.connect(L.chargeLp); L.chargeLp.connect(L.charge);
    L.chargeVib = ctx.createOscillator(); L.chargeVib.frequency.value = 5;
    L.chargeVibDepth = gainNode(25);
    L.chargeVib.connect(L.chargeVibDepth); L.chargeVibDepth.connect(L.chargeOsc.detune); L.chargeVibDepth.connect(L.chargeOsc2.detune);
    L.chargeOsc.start(); L.chargeOsc2.start(); L.chargeVib.start();

    // Avalanche: slow rolling low noise, a sub tremor with two irregular LFOs, and an accent bus
    // for cracks and booms. Everything sits on the loops bus so the limiter catches it.
    // Tunnel wind: a hollow, resonant, lower whoosh (two band-passes like a blown pipe).
    L.hollow = gainNode(0); L.hollow.connect(n.loops);
    L.hollowBp = filterNode('bandpass', 260, 5);
    L.hollowBp2 = filterNode('bandpass', 620, 7);
    const hollowSrc = loopNoise(0.85);
    const hb2g = gainNode(0.6);
    hollowSrc.connect(L.hollowBp); hollowSrc.connect(L.hollowBp2);
    L.hollowBp.connect(L.hollow); L.hollowBp2.connect(hb2g); hb2g.connect(L.hollow);
    // Ice-skate ring: very narrow resonances excited by noise, like runners singing on clear ice.
    L.ice = gainNode(0); L.ice.connect(n.loops);
    L.iceBands = [];
    const iceSrc = loopNoise(1);
    for (const [f, g] of [[3100, 1], [4650, 0.7], [6200, 0.4]]) {
      const bp = filterNode('bandpass', f, 35);
      const bg = gainNode(g);
      iceSrc.connect(bp); bp.connect(bg); bg.connect(L.ice);
      L.iceBands.push([bp, f]);
    }

    L.av = gainNode(0); L.av.connect(n.loops);
    L.avLp = filterNode('lowpass', 90, 1.1);
    const avSrc = loopNoise(0.32);
    const avLp2 = filterNode('lowpass', 600, 0.7);
    avSrc.connect(avLp2); avLp2.connect(L.avLp); L.avLp.connect(L.av);
    L.avSub = gainNode(0); L.avSub.connect(n.loops);
    const tremor = gainNode(0.55); tremor.connect(L.avSub);
    for (const [f, d] of [[36, 0], [49, 5]]) {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f; o.detune.value = d;
      o.connect(tremor); o.start();
    }
    for (const [rate, depth] of [[3.1, 0.25], [7.3, 0.2]]) {
      const lfo = ctx.createOscillator(); lfo.frequency.value = rate;
      const dg = gainNode(depth); lfo.connect(dg); dg.connect(tremor.gain); lfo.start();
    }
    L.avAccent = gainNode(1); L.avAccent.connect(n.loops);

    n.L = L;
    N = n;
  }

  // ----- lifecycle -----------------------------------------------------------
  function onVisibility() {
    if (!ctx || offline) return;
    if (isHidden()) { ctx.suspend?.().catch?.(() => {}); }
    else if (!paused) { ctx.resume?.().catch?.(() => {}); }
  }

  function unlock() {
    try {
      if (!ctx) {
        if (opts.context) {
          ctx = opts.context;
        } else {
          const AC = opts.AudioContextClass || globalThis.AudioContext || globalThis.webkitAudioContext;
          if (!AC) return Promise.resolve(false);
          try { ctx = new AC({ latencyHint: 'interactive' }); } catch (_) { ctx = new AC(); }
          ownsContext = true;
        }
        offline = typeof ctx.startRendering === 'function';
        build();
        ready = true;
        if (doc && !offline && typeof doc.addEventListener === 'function') doc.addEventListener('visibilitychange', onVisibility);
        if (M.pendingPlay) { const name = M.pendingPlay; M.pendingPlay = null; music.play(name, { pool: M.pendingPool }); }
      }
      if (!offline && ctx.state !== 'running' && !paused && !isHidden() && ctx.resume) {
        return Promise.resolve(ctx.resume()).then(() => true, () => false);
      }
      return Promise.resolve(ready);
    } catch (err) {
      report(err);
      return Promise.resolve(false);
    }
  }

  function setPaused(p) {
    paused = !!p;
    if (!ready || offline) return;
    if (paused) ctx.suspend?.().catch?.(() => {});
    else if (!isHidden()) ctx.resume?.().catch?.(() => {});
  }

  function setMusicVolume(v) {
    musicVol = clamp(v);
    if (!ready) return;
    smooth(N.music.gain, musicVol * MUSIC_TRIM, 0.05);
    smooth(N.musicVerb.gain, musicVol * MUSIC_TRIM, 0.05);
  }
  function setSfxVolume(v) {
    sfxVol = clamp(v);
    if (!ready) return;
    smooth(N.sfx.gain, sfxVol, 0.05);
    smooth(N.sfxVerb.gain, sfxVol, 0.05);
  }
  function setMuted(m) {
    muted = !!m;
    if (!ready) return;
    smooth(N.master.gain, muted ? 0 : 1, 0.04);
  }

  // ----- continuous layers ---------------------------------------------------
  function update(state = {}) {
    const L = N.L;
    const maxSpeed = state.maxSpeed > 0 ? state.maxSpeed : cfg.maxSpeed;
    const speed = Math.max(0, Number(state.speed) || 0);
    const s = Math.min(speed / maxSpeed, 1.6);
    const s1 = Math.min(s, 1);
    const grounded = state.grounded !== false;
    const carve = clamp(state.carve);
    const air = grounded ? 1 : 1.2;
    const tuck = !!state.tuck;
    const tn = clamp(state.tunnel);
    const tunnelTc = tn >= lastTunnel ? 0.25 : 0.1; // ease in, open up quickly on the way out
    const open = 1 - 0.7 * tn;

    // Tuck: a slightly quieter, brighter and narrower wind, and lighter runners.
    const wind = (0.1 + 0.9 * Math.pow(s, 1.5)) * 0.095 * air * (tuck ? 0.88 : 1);
    smooth(L.wind.gain, wind * open, Math.min(0.25, tunnelTc));
    smooth(L.hollow.gain, wind * 2.2 * tn, tunnelTc);
    smooth(L.hollowBp.frequency, 200 + 260 * s1, 0.2);
    smooth(L.hollowBp2.frequency, 480 + 520 * s1, 0.2);
    smooth(L.gustDepth.gain, wind * 0.28, 0.5);
    const lp = 600 * Math.pow(8000 / 600, s1) * (grounded ? 1 : 1.15) * (tuck ? 1.15 : 1);
    for (const f of L.windFilters) {
      smooth(f.frequency, Math.min(lp, 12000), 0.2);
      smooth(f.Q, tuck ? 2.2 : 0.6, 0.15);
    }
    smooth(L.whistle.gain, 0.035 * s1 * s1 * air * (tuck ? 1.35 : 1) * open, 0.3);
    smooth(L.whistleBp.frequency, (500 + 1500 * s1) * (tuck ? 1.25 : 1), 0.3);
    smooth(L.whistleBp.Q, tuck ? 11 : 7, 0.3);

    const groundTc = grounded ? 0.05 : 0.035; // quick drop on takeoff, slightly softer touchdown
    const roll = grounded ? smoothstep(0.3, 6, speed) : 0;
    smooth(L.runner.gain, 0.12 * roll * (0.45 + 0.55 * s1) * (tuck ? 0.8 : 1) * (1 - 0.4 * tn), groundTc);
    smooth(L.ice.gain, 0.5 * roll * (0.35 + 0.65 * s1) * tn, grounded ? 0.08 : 0.035);
    for (const [bp, f] of L.iceBands) smooth(bp.frequency, f * (1 + 0.08 * s1), 0.2);
    smooth(L.runnerBp.frequency, 800 + 1800 * s1, 0.1);
    smooth(L.rumble.gain, 0.22 * roll * (0.3 + 0.7 * s1) * (tuck ? 0.85 : 1), groundTc);

    const carveAmt = grounded ? carve * Math.min(1.2, s * 1.4) : 0;
    smooth(L.carve.gain, 0.17 * carveAmt, grounded ? 0.04 : 0.03);
    smooth(L.carveBp.frequency, 3800 + 2600 * carve, 0.08);

    const braking = grounded && state.braking && speed > 0.8;
    smooth(L.brake.gain, braking ? 0.22 * smoothstep(0.8, 14, speed) : 0, braking ? 0.03 : 0.06);

    const turbo = !!state.turbo;
    smooth(L.turbo.gain, turbo ? 0.2 : 0, turbo ? 0.06 : 0.3);
    smooth(L.roarLp.frequency, 260 + 900 * s1, 0.2);
    smooth(L.shimmer.gain, turbo ? 0.05 : 0, turbo ? 0.12 : 0.35);

    // Music opens up and gets a touch of drive in turbo or frenzy.
    const boost = turbo || !!state.frenzy;
    M.boost = boost;
    const baseCut = boost ? 18000 : M.mode === 'menu' ? 6500 : 9500;
    const cut = baseCut * Math.pow(Math.min(1, 3800 / baseCut), tn); // gentle low-pass inside a tunnel
    smooth(N.musicFilter.frequency, cut, boost ? 0.08 : tn !== lastTunnel ? tunnelTc : 0.4);
    smooth(N.caveSfx.gain, 0.9 * tn, tunnelTc);
    smooth(N.slapSend.gain, 0.35 * tn, tunnelTc);
    smooth(N.caveMusic.gain, 0.22 * tn, tunnelTc);
    if (lastTunnel >= 0.5 && tn < 0.5 && speed > 3) tunnelExit(s1);
    lastTunnel = tn;
    smooth(N.driveWet.gain, boost ? 0.32 : 0, 0.15);
    smooth(N.driveDry.gain, boost ? 0.8 : 1, 0.15);

    // Avalanche proximity: rumble gain and cutoff rise, sub tremor grows, accents above 0.6.
    const av = clamp(state.avalanche);
    smooth(L.av.gain, 0.42 * Math.pow(av, 1.4), av > 0 ? 0.3 : 0.6);
    smooth(L.avLp.frequency, 70 + 380 * av * av, 0.3);
    smooth(L.avSub.gain, 0.3 * av * av, 0.4);
    const tNow = now();
    if (av > 0.6) {
      if (avNextAccent < 0) avNextAccent = tNow + rr(0.05, 0.4);
      if (tNow >= avNextAccent) {
        avalancheAccent(av);
        avNextAccent = tNow + rr(0.5, 1.8) / (0.4 + av);
      }
    } else {
      avNextAccent = -1;
    }

    // Release a launch charge the game stopped feeding.
    if (chargeLastCall >= 0 && now() - chargeLastCall > 0.15) releaseCharge();
  }

  function releaseCharge() {
    chargeLastCall = -1;
    smooth(N.L.charge.gain, 0, 0.04);
  }

  // ----- one-shots -------------------------------------------------------------
  function coin(streak) {
    const tNow = now();
    // Coins arrive several per second on a trail: skip any that would pile up.
    if (tNow - lastCoinAt < 0.075) return;
    coinStreak = tNow - lastCoinAt > 1 ? 0 : coinStreak + 1;
    lastCoinAt = tNow;
    const step = Math.max(0, Number.isFinite(streak) ? Math.floor(streak) : coinStreak);
    // A soft, warm chime in the middle register that walks up one octave and
    // a bit, then starts over, so long trails never climb into shrill pitches.
    const f = mtof(67 + scaleStep(PENTA, step % 8));
    const v = voice(0.45, { gain: 1.0, pan: rr(-0.2, 0.2), verb: 0.18 });
    bell(v.out, v.sources, f, v.t, 0.32, 0.11, { ratio: 2, index: 0.55, detune: detune(4), tine: 0.08 });
    tone(v.out, v.sources, 'sine', f, v.t, 0.2, 0.06);
  }

  function ring() {
    const v = voice(1.7, { gain: 1.0, verb: 0.5 });
    const root = 84 + [0, 0, 2, -1][Math.floor(rand() * 4)];
    [0, 4, 7, 11, 14].forEach((iv, i) => {
      const f = mtof(root + iv);
      const t = v.t + i * 0.028;
      bell(v.out, v.sources, f, t, 1.3 - i * 0.08, 0.055, { detune: -7, ratio: 3, index: 1.2, tine: 0.2 });
      bell(v.out, v.sources, f, t, 1.3 - i * 0.08, 0.04, { detune: 7, ratio: 3, index: 1.2, tine: 0 });
    });
    noise(v.out, v.sources, v.t, 0.6, 0.05, 'highpass', 6000, { attack: 0.18 });
  }

  function launchCharge(level) {
    const lv = clamp(level);
    const L = N.L;
    chargeLastCall = now();
    const f = 170 * Math.pow(2, lv * 2.3);
    smooth(L.chargeOsc.frequency, f, 0.05);
    smooth(L.chargeOsc2.frequency, f, 0.05);
    smooth(L.chargeLp.frequency, 700 + 2600 * lv, 0.05);
    smooth(L.chargeVib.frequency, 5 + 11 * lv, 0.1);
    smooth(L.charge.gain, 0.03 + 0.07 * lv, 0.04);
  }

  function launch(power = 1) {
    const p = clamp(power);
    releaseCharge();
    const v = voice(0.8, { gain: 1.5, verb: 0.15 });
    noise(v.out, v.sources, v.t, 0.5, 0.18 + 0.18 * p, 'bandpass', 350, { f2: 2600 + 1800 * p, q: 1.4, attack: 0.12 });
    tone(v.out, v.sources, 'sine', 210, v.t, 0.3, 0.16, { f2: 560 + 500 * p, glide: 0.22, detune: detune(10) });
    tone(v.out, v.sources, 'sine', 120, v.t, 0.18, 0.4, { f2: 48, glide: 0.15 });
    if (p > 0.65) [91, 95, 98].forEach((m, i) => bell(v.out, v.sources, mtof(m), v.t + 0.16 + i * 0.05, 0.35, 0.04));
  }

  function jump() {
    const v = voice(0.25, { gain: 3.5, pan: rr(-0.1, 0.1) });
    tone(v.out, v.sources, 'sine', 250, v.t, 0.12, 0.2, { f2: 520, glide: 0.08, detune: detune(25) });
    tone(v.out, v.sources, 'triangle', 500, v.t, 0.07, 0.05, { f2: 900, glide: 0.06 });
    noise(v.out, v.sources, v.t, 0.1, 0.14, 'lowpass', 1600, { rate: 0.8 });
  }

  function land(grade = 'good', impact = 0.6) {
    const i = clamp(impact);
    const v = voice(grade === 'stumble' ? 1.0 : 0.8, { gain: 1.25, verb: grade === 'perfect' ? 0.25 : 0.06 });
    const t = v.t;
    const dull = grade === 'sloppy' || grade === 'stumble';
    tone(v.out, v.sources, 'sine', 140, t, 0.22, 0.22 + 0.33 * i, { f2: 45, glide: 0.16 });
    noise(v.out, v.sources, t, 0.16, 0.12 + 0.22 * i, 'lowpass', dull ? 900 : 1800, { rate: 0.7 });
    if (grade === 'perfect') {
      [91, 95, 98, 103].forEach((m, k) => bell(v.out, v.sources, mtof(m), t + 0.04 + k * 0.045, 0.45, 0.06, { detune: detune(8) }));
      noise(v.out, v.sources, t + 0.03, 0.35, 0.03, 'highpass', 7000, { attack: 0.06 });
    } else if (grade === 'good') {
      bell(v.out, v.sources, mtof(88), t + 0.03, 0.35, 0.05, { detune: detune(8) });
    } else if (grade === 'sloppy') {
      const sc = noise(v.out, v.sources, t + 0.02, 0.4, 0.16, 'bandpass', 950, { f2: 420, q: 3 });
      for (let k = 0; k < 6; k++) sc.gain.gain.setValueAtTime(k % 2 ? 0.05 : 0.14, t + 0.06 + k * 0.045);
      sc.gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
    } else {
      tone(v.out, v.sources, 'sine', 560, t + 0.02, 0.14, 0.22, { f2: 170, glide: 0.11 });
      tone(v.out, v.sources, 'triangle', 280, t + 0.02, 0.12, 0.1, { f2: 90, glide: 0.1 });
      tone(v.out, v.sources, 'sine', 470, t + 0.17, 0.14, 0.18, { f2: 150, glide: 0.11 });
      [0.08, 0.22, 0.36].forEach((d) => noise(v.out, v.sources, t + d, 0.12, 0.12, 'lowpass', 900, { rate: 0.6 }));
      tone(v.out, v.sources, 'sine', 900, t + 0.12, 0.55, 0.05, { f2: 260, attack: 0.03 });
    }
  }

  function whoosh(v, t, dur, peak, f1, f2, f3, pan1, pan2) {
    const p = panner(pan1);
    let dest = v.out;
    if (p) {
      p.pan.setValueAtTime(pan1, t);
      p.pan.linearRampToValueAtTime(pan2, t + dur);
      p.connect(v.out); dest = p;
    }
    noise(dest, v.sources, t, dur, peak, 'bandpass', f1, { f2, f3, q: 1.6, attack: dur * 0.45 });
  }

  function trick(type = 'spin180') {
    const v = voice(0.7, { gain: 2.6, verb: 0.1 });
    const t = v.t;
    if (type === 'spin360') {
      whoosh(v, t, 0.26, 0.2, 650, 2800, 900, -0.6, 0.6);
      whoosh(v, t + 0.17, 0.3, 0.22, 800, 3400, 1000, 0.6, -0.6);
      tone(v.out, v.sources, 'triangle', 300, t, 0.45, 0.035, { f2: 700, attack: 0.1 });
    } else if (type === 'flip') {
      whoosh(v, t, 0.4, 0.22, 300, 2200, 500, -0.3, 0.3);
      tone(v.out, v.sources, 'sine', 190, t, 0.38, 0.08, { f2: 820, glide: 0.2, f3: 300, attack: 0.05 });
    } else if (type === 'grab') {
      noise(v.out, v.sources, t, 0.09, 0.12, 'highpass', 3000, { f2: 6500 });
      tone(v.out, v.sources, 'triangle', mtof(79), t + 0.03, 0.1, 0.08);
      tone(v.out, v.sources, 'triangle', mtof(86), t + 0.09, 0.16, 0.08);
    } else {
      whoosh(v, t, 0.24, 0.2, 750, 2600, 900, -0.4, 0.4);
    }
  }

  function trickBank(points = 0, chain = 1) {
    const c = Math.max(1, Math.floor(Number(chain) || 1));
    const root = 72 + scaleStep(MAJOR, Math.min(c - 1, 11));
    const pts = Number(points) || 0;
    const ivs = [0, 4, 7, 12];
    if (pts >= 500) ivs.push(16);
    if (pts >= 2000) ivs.push(19);
    const v = voice(0.5 + ivs.length * 0.055, { gain: 2.6, verb: 0.25 });
    ivs.forEach((iv, k) => {
      const t = v.t + k * 0.055;
      const last = k === ivs.length - 1;
      const f = mtof(root + iv);
      tone(v.out, v.sources, 'square', f, t, last ? 0.3 : 0.1, 0.035, { lp: f * 3, detune: detune(4) });
      bell(v.out, v.sources, f * 2, t, last ? 0.6 : 0.25, 0.045);
    });
    if (c >= 3) sleighHit(v.out, v.sources, v.t + ivs.length * 0.055, 0.07);
  }

  function comboBreak() {
    const v = voice(0.55, { gain: 1.4 });
    tone(v.out, v.sources, 'triangle', 440, v.t, 0.15, 0.13, { f2: 370, lp: 1800, lp2: 900 });
    tone(v.out, v.sources, 'triangle', 330, v.t + 0.15, 0.32, 0.13, { f2: 220, lp: 1400, lp2: 400 });
    noise(v.out, v.sources, v.t, 0.03, 0.06, 'bandpass', 2500, { q: 2 });
  }

  function boostStrip() {
    const v = voice(0.6, { gain: 4.0, pan: rr(-0.2, 0.2), verb: 0.3 });
    tone(v.out, v.sources, 'sine', 1300, v.t, 0.16, 0.08, { f2: 3200, glide: 0.12 });
    tone(v.out, v.sources, 'sine', 1950, v.t, 0.12, 0.03, { f2: 4800, glide: 0.1 });
    bell(v.out, v.sources, 2637 * (1 + detune(0.01)), v.t + 0.08, 0.45, 0.05, { ratio: 1.41, index: 0.8, tine: 0 });
    noise(v.out, v.sources, v.t, 0.3, 0.07, 'highpass', 5500, { attack: 0.03 });
  }

  function turbo() {
    const v = voice(1.1, { gain: 1.2, verb: 0.12 });
    noise(v.out, v.sources, v.t, 0.85, 0.3, 'lowpass', 150, { f2: 7000, mid: 0.45, attack: 0.3 });
    tone(v.out, v.sources, 'sawtooth', 70, v.t, 0.75, 0.09, { f2: 260, glide: 0.5, lp: 400, lp2: 2400, attack: 0.25 });
    tone(v.out, v.sources, 'sine', 70, v.t, 0.3, 0.35, { f2: 40 });
    bell(v.out, v.sources, mtof(93), v.t + 0.42, 0.5, 0.045);
  }

  function turboReady() {
    const v = voice(0.8, { gain: 1.4, verb: 0.35 });
    bell(v.out, v.sources, mtof(83), v.t, 0.35, 0.09, { detune: detune(5) });
    bell(v.out, v.sources, mtof(88), v.t + 0.1, 0.6, 0.11, { detune: detune(5) });
    noise(v.out, v.sources, v.t + 0.08, 0.3, 0.03, 'highpass', 8000, { attack: 0.05 });
  }

  function hitHole() {
    const v = voice(0.95, { gain: 1.9 });
    const t = v.t;
    noise(v.out, v.sources, t, 0.42, 0.3, 'lowpass', 3200, { f2: 500 });
    noise(v.out, v.sources, t, 0.12, 0.12, 'highpass', 3000);
    for (let k = 0; k < 4; k++) {
      const f = rr(450, 1000);
      tone(v.out, v.sources, 'sine', f, t + 0.04 + k * rr(0.03, 0.06), 0.06, 0.06, { f2: f * 1.7 });
    }
    tone(v.out, v.sources, 'triangle', mtof(76), t + 0.24, 0.13, 0.1, { lp: 2500 });
    tone(v.out, v.sources, 'triangle', mtof(72), t + 0.38, 0.4, 0.1, { f2: mtof(67), glide: 0.35, lp: 2000 });
  }

  function hitGift() {
    const v = voice(0.7, { gain: 1.5, verb: 0.1 });
    const t = v.t;
    tone(v.out, v.sources, 'sine', 115, t, 0.2, 0.45, { f2: 55, glide: 0.12 });
    noise(v.out, v.sources, t, 0.14, 0.32, 'lowpass', 520, { rate: 0.7 });
    noise(v.out, v.sources, t + 0.005, 0.08, 0.12, 'bandpass', 1300, { q: 3 });
    sleighHit(v.out, v.sources, t + 0.05, 0.12);
    sleighHit(v.out, v.sources, t + 0.13, 0.08);
    bell(v.out, v.sources, mtof(88), t + 0.08, 0.3, 0.04);
    bell(v.out, v.sources, mtof(91), t + 0.16, 0.35, 0.04);
  }

  function nearMiss() {
    const v = voice(0.3, { gain: 3.2 });
    const dir = rand() < 0.5 ? -1 : 1;
    whoosh(v, v.t, 0.2, 0.26, 1300, 4200, 1100, -0.8 * dir, 0.8 * dir);
  }

  function roofLand() {
    const v = voice(0.4, { gain: 2.6, verb: 0.12 });
    const t = v.t;
    tone(v.out, v.sources, 'sine', 640 * (1 + detune(0.03)), t, 0.09, 0.22);
    tone(v.out, v.sources, 'sine', 1010, t, 0.05, 0.1);
    tone(v.out, v.sources, 'triangle', 185, t, 0.16, 0.28, { f2: 130 });
    noise(v.out, v.sources, t, 0.05, 0.12, 'bandpass', 900, { q: 2 });
    noise(v.out, v.sources, t + 0.02, 0.15, 0.06, 'lowpass', 1500, { rate: 0.7 });
  }

  const MEDAL = {
    bronze: { arp: [67, 72], chord: [60, 64, 67, 72], hold: 0.45, sparkle: 3, roll: 0, gain: 0.75 },
    silver: { arp: [67, 72, 76], chord: [60, 64, 67, 72, 76], hold: 0.6, sparkle: 5, roll: 0, gain: 0.8 },
    gold: { arp: [67, 72, 76, 79], chord: [48, 60, 64, 67, 72, 79], hold: 0.85, sparkle: 8, roll: 0, gain: 0.85 },
    author: { arp: [67, 72, 76, 79, 84], chord: [48, 60, 64, 67, 72, 76, 86], hold: 1.2, sparkle: 12, roll: 0.45, gain: 0.85 },
  };
  function medal(tier = 'bronze') {
    const m = MEDAL[tier] || MEDAL.bronze;
    const total = m.roll + m.arp.length * 0.11 + m.hold + 0.9;
    const v = voice(total, { verb: 0.3, gain: m.gain * 0.85 });
    let t = v.t;
    if (m.roll) {
      for (let k = 0; k < 9; k++) tone(v.out, v.sources, 'sine', 82, t + k * 0.05, 0.12, 0.06 + k * 0.02, { f2: 60 });
      t += m.roll;
    }
    m.arp.forEach((n, k) => brass(v.out, v.sources, mtof(n), t + k * 0.11, 0.1, 0.07));
    const tc = t + m.arp.length * 0.11;
    const per = 0.22 / Math.sqrt(m.chord.length);
    m.chord.forEach((n) => brass(v.out, v.sources, mtof(n), tc, m.hold, per));
    tone(v.out, v.sources, 'sine', 65, tc, 0.4, tier === 'bronze' ? 0.15 : 0.32, { f2: 48 });
    for (let k = 0; k < m.sparkle; k++) {
      bell(v.out, v.sources, mtof(84 + scaleStep(PENTA, k)), tc + 0.05 + k * 0.06, 0.5, 0.04, { detune: detune(6) });
    }
    if (tier !== 'bronze') sleighHit(v.out, v.sources, tc, 0.1, 0.25);
  }

  /** Crack or boom accent for the avalanche layer (not counted against the voice cap: short-lived). */
  function avalancheAccent(av) {
    const t = now() + 0.01;
    const p = panner(rr(-0.6, 0.6));
    const dest = p || N.L.avAccent;
    if (p) p.connect(N.L.avAccent);
    const k = 0.5 + 0.5 * av;
    if (rand() < 0.45) {
      // ice crack: sharp bright snap plus a few splintering crackles
      noise(dest, null, t, 0.07, 0.2 * k, 'bandpass', rr(1800, 3200), { q: 1.5, attack: 0.001 });
      for (let i = 0; i < 3; i++) noise(dest, null, t + 0.03 + i * rr(0.02, 0.05), 0.04, 0.08 * k, 'highpass', 2500, { attack: 0.001 });
      tone(dest, null, 'sine', 110, t, 0.25, 0.12 * k, { f2: 55 });
    } else {
      // deep boom
      tone(dest, null, 'sine', rr(62, 75), t, 0.9, 0.3 * k, { f2: 32, glide: 0.6, attack: 0.02 });
      noise(dest, null, t, 0.8, 0.22 * k, 'lowpass', 400, { f2: 120, rate: 0.4, attack: 0.03 });
    }
  }

  /** Bursting out of a tunnel: a soft airy whoosh that opens upward. */
  function tunnelExit(s1) {
    const v = voice(0.7, { gain: 1.2 });
    noise(v.out, v.sources, v.t, 0.6, 0.08 + 0.1 * s1, 'bandpass', 400, { f2: 6000, q: 0.8, attack: 0.15 });
  }

  function present() {
    const v = voice(1.3, { gain: 1.6, verb: 0.4 });
    const t = v.t;
    [72, 76, 79, 83, 86].forEach((n, i) => bell(v.out, v.sources, mtof(n), t + i * 0.045, 0.9 - i * 0.08, 0.055, { ratio: 2, index: 0.7, detune: detune(5), tine: 0.12 }));
    for (const n of [60, 64, 67]) tone(v.out, v.sources, 'triangle', mtof(n), t, 0.7, 0.025, { attack: 0.12, lp: 1500 });
    sleighHit(v.out, v.sources, t + 0.22, 0.05, 0.14);
    bell(v.out, v.sources, mtof(91), t + 0.26, 0.4, 0.022, { ratio: 3, index: 0.6 });
    noise(v.out, v.sources, t, 0.6, 0.018, 'highpass', 7000, { attack: 0.18 });
  }

  const UNWRAP = {
    common: { trill: 5, bells: [72, 76, 79, 84], brass: null, boom: false, cascade: 0 },
    rare: { trill: 7, bells: [72, 76, 79, 84, 88], brass: [60, 64, 67, 72], boom: false, cascade: 4 },
    legendary: { trill: 10, bells: [72, 76, 79, 84, 88, 91], brass: [48, 60, 64, 67, 72, 76], boom: true, cascade: 9 },
  };
  function unwrap(rarity = 'common') {
    const r = UNWRAP[rarity] || UNWRAP.common;
    const v = voice(1.7, { gain: { common: 1.4, rare: 1.05, legendary: 0.95 }[rarity] ?? 1.4, verb: 0.35 });
    const t = v.t;
    // paper rustle and a tear
    for (let k = 0; k < 10; k++) noise(v.out, v.sources, t + k * rr(0.025, 0.04), rr(0.02, 0.05), rr(0.04, 0.11), 'bandpass', rr(1500, 4500), { q: 1.5, attack: 0.002 });
    noise(v.out, v.sources, t + 0.26, 0.2, 0.07, 'bandpass', 1500, { f2: 4200, q: 1.2, attack: 0.01 });
    // rising shimmer
    noise(v.out, v.sources, t + 0.35, 0.45, 0.035, 'highpass', 2000, { f2: 9000, attack: 0.35 });
    for (let k = 0; k < r.trill; k++) bell(v.out, v.sources, mtof(72 + scaleStep(PENTA, k)), t + 0.38 + k * (0.36 / r.trill), 0.22, 0.026);
    // reveal
    const tr = t + 0.78;
    r.bells.forEach((n, i) => bell(v.out, v.sources, mtof(n), tr + i * 0.02, 0.85, 0.05, { detune: detune(5) }));
    if (r.brass) { const per = 0.18 / Math.sqrt(r.brass.length); r.brass.forEach((n) => brass(v.out, v.sources, mtof(n), tr, rarity === 'legendary' ? 0.6 : 0.4, per)); }
    if (r.boom) tone(v.out, v.sources, 'sine', 70, tr, 0.5, 0.3, { f2: 42 });
    for (let k = 0; k < r.cascade; k++) bell(v.out, v.sources, mtof(88 + scaleStep(PENTA, k)), tr + 0.08 + k * 0.05, 0.4, 0.028, { detune: detune(6) });
    if (rarity !== 'common') sleighHit(v.out, v.sources, tr, 0.08, 0.25);
  }

  function icicleCrack() {
    const v = voice(0.8, { gain: 1.4, verb: 0.2 });
    const t = v.t;
    noise(v.out, v.sources, t, 0.05, 0.25, 'bandpass', 3500, { q: 2, attack: 0.001 });
    for (let k = 0; k < 3; k++) noise(v.out, v.sources, t + 0.02 + k * rr(0.015, 0.035), 0.025, 0.1, 'highpass', 4000, { attack: 0.001 });
    bell(v.out, v.sources, rr(2800, 3300), t, 0.12, 0.04, { ratio: 1.41, index: 0.8, tine: 0 });
    tone(v.out, v.sources, 'sine', 2500, t + 0.15, 0.5, 0.07, { f2: 700, attack: 0.04 });
  }

  function icicleHit() {
    const v = voice(0.8, { gain: 1.4, verb: 0.2 });
    const t = v.t;
    tone(v.out, v.sources, 'sine', 130, t, 0.25, 0.35, { f2: 50, glide: 0.18 });
    noise(v.out, v.sources, t, 0.15, 0.22, 'lowpass', 500, { rate: 0.7 });
    noise(v.out, v.sources, t, 0.3, 0.15, 'highpass', 3500, { attack: 0.002 });
    for (let k = 0; k < 8; k++) bell(v.out, v.sources, rr(2000, 6000), t + rand() * 0.18, rr(0.15, 0.4), 0.028, { ratio: rand() < 0.5 ? 1.41 : 2.76, index: 0.8, tine: 0.3 });
  }

  function bonk() {
    const v = voice(0.35, { gain: 1.5, verb: 0.15 });
    const t = v.t;
    tone(v.out, v.sources, 'sine', 300, t, 0.18, 0.25, { f2: 240, attack: 0.002 });
    noise(v.out, v.sources, t, 0.12, 0.22, 'bandpass', 700, { q: 6, attack: 0.002 });
    tone(v.out, v.sources, 'sine', 760, t, 0.06, 0.06);
    tone(v.out, v.sources, 'sine', 470, t + 0.05, 0.22, 0.05, { f2: 560, glide: 0.08, f3: 420 });
  }

  function equip() {
    const v = voice(0.22, { gain: 1.5 });
    noise(v.out, v.sources, v.t, 0.1, 0.12, 'bandpass', 1200, { f2: 5000, q: 2, attack: 0.03 });
    tone(v.out, v.sources, 'sine', 500, v.t + 0.09, 0.07, 0.14, { f2: 900, glide: 0.04 });
  }

  function levelUnlock() {
    const v = voice(1.7, { gain: 0.9, verb: 0.35 });
    const t = v.t;
    [67, 72, 76, 79].forEach((n, k) => brass(v.out, v.sources, mtof(n), t + k * 0.1, 0.09, 0.07));
    const tc = t + 0.4;
    const chord = [60, 64, 67, 72, 79];
    chord.forEach((n) => brass(v.out, v.sources, mtof(n), tc, 0.6, 0.2 / Math.sqrt(chord.length)));
    [84, 88, 91, 96].forEach((n, k) => bell(v.out, v.sources, mtof(n), tc + 0.05 + k * 0.06, 0.6, 0.04, { detune: detune(5) }));
    for (let k = 0; k < 10; k++) sleighHit(v.out, v.sources, t + k * 0.1, 0.1 * (1 - k * 0.06), 0.14);
    tone(v.out, v.sources, 'sine', 65, tc, 0.4, 0.25, { f2: 48 });
  }

  function buried() {
    const v = voice(1.6, { gain: 1.3, verb: 0.08 });
    const t = v.t;
    // whoomp: heavy snow impact
    tone(v.out, v.sources, 'sine', 95, t, 0.55, 0.45, { f2: 32, glide: 0.4, attack: 0.008 });
    noise(v.out, v.sources, t, 0.35, 0.25, 'lowpass', 1400, { f2: 300, rate: 0.6 });
    // smothering snow: broadband rush whose lowpass closes right down
    noise(v.out, v.sources, t + 0.02, 1.0, 0.24, 'lowpass', 5000, { f2: 140, q: 0.9, attack: 0.03 });
    noise(v.out, v.sources, t + 0.1, 0.8, 0.12, 'lowpass', 900, { f2: 90, rate: 0.35, attack: 0.1 });
    // muffled comedic "poof" and a little boop from under the snow
    noise(v.out, v.sources, t + 1.05, 0.18, 0.16, 'lowpass', 700, { f2: 250, attack: 0.01 });
    tone(v.out, v.sources, 'sine', 380, t + 1.08, 0.16, 0.12, { f2: 230, lp: 650 });
    tone(v.out, v.sources, 'triangle', 300, t + 1.24, 0.2, 0.07, { f2: 180, lp: 500 });
    // briefly muffle the music too, then let update() targets take over again
    const f = N.musicFilter.frequency;
    const back = lastVals.get(f) ?? 9500;
    f.setTargetAtTime(350, t, 0.08);
    f.setTargetAtTime(back, t + 1.3, 0.35);
  }

  function stomp() {
    const v = voice(0.08, { gain: 1.6 });
    const t = v.t;
    tone(v.out, v.sources, 'sine', 1100, t, 0.03, 0.12, { f2: 420, glide: 0.025, attack: 0.001 });
    tone(v.out, v.sources, 'sine', 170, t, 0.05, 0.22, { f2: 90, glide: 0.04, attack: 0.001 });
    noise(v.out, v.sources, t, 0.012, 0.07, 'bandpass', 3200, { q: 2, attack: 0.0005 });
  }

  function finish() {
    const v = voice(1.4, { gain: 1.4, verb: 0.35 });
    [72, 76, 79, 84].forEach((n, k) => bell(v.out, v.sources, mtof(n + 12), v.t + k * 0.07, 1.0, 0.08, { detune: detune(5) }));
    sleighHit(v.out, v.sources, v.t, 0.12, 0.2);
    sleighHit(v.out, v.sources, v.t + 0.14, 0.1, 0.2);
    whoosh(v, v.t, 0.4, 0.12, 500, 3000, 1200, -0.3, 0.3);
  }

  function newBest() {
    const v = voice(1.6, { gain: 1.2, verb: 0.4 });
    for (let k = 0; k < 8; k++) bell(v.out, v.sources, mtof(79 + scaleStep(PENTA, k)), v.t + k * 0.05, 0.35, 0.06, { detune: detune(5) });
    const tc = v.t + 0.42;
    [79, 83, 86, 91].forEach((n) => bell(v.out, v.sources, mtof(n), tc, 1.0, 0.05, { detune: detune(7) }));
    brass(v.out, v.sources, mtof(67), tc, 0.5, 0.06);
    brass(v.out, v.sources, mtof(71), tc, 0.5, 0.05);
    sleighHit(v.out, v.sources, tc, 0.1, 0.25);
  }

  function countdown(n = 3) {
    if (Number(n) <= 0) { go(); return; }
    const v = voice(0.5, { gain: 2.8, verb: 0.15 });
    bell(v.out, v.sources, mtof(81), v.t, 0.4, 0.12, { ratio: 2, index: 1, tine: 0.1 });
    tone(v.out, v.sources, 'square', mtof(69), v.t, 0.12, 0.03, { lp: 2000 });
    noise(v.out, v.sources, v.t, 0.03, 0.08, 'bandpass', 2200, { q: 4 });
  }

  function go() {
    const v = voice(1.0, { gain: 2.2, verb: 0.3 });
    [93, 97, 100].forEach((n) => bell(v.out, v.sources, mtof(n), v.t, 0.8, 0.07, { ratio: 2, index: 1.2 }));
    tone(v.out, v.sources, 'square', mtof(81), v.t, 0.35, 0.035, { lp: 3000 });
    sleighHit(v.out, v.sources, v.t, 0.12, 0.25);
    whoosh(v, v.t, 0.45, 0.14, 400, 3500, 1500, -0.2, 0.2);
  }

  function uiClick() {
    const v = voice(0.06, { gain: 3.5 });
    tone(v.out, v.sources, 'sine', 1500 * (1 + detune(0.04)), v.t, 0.035, 0.12, { f2: 950, attack: 0.001 });
    noise(v.out, v.sources, v.t, 0.008, 0.05, 'highpass', 6000, { attack: 0.0005 });
  }

  function frenzyStart() {
    const v = voice(1.0, { gain: 2.6, verb: 0.3 });
    [72, 76, 79, 84, 88, 91, 96].forEach((n, k) => {
      const t = v.t + k * 0.035;
      tone(v.out, v.sources, 'sawtooth', mtof(n - 12), t, 0.14, 0.03, { lp: 800 + k * 700 });
      bell(v.out, v.sources, mtof(n), t, 0.3, 0.04);
    });
    noise(v.out, v.sources, v.t, 0.4, 0.15, 'bandpass', 300, { f2: 5000, q: 1.2, attack: 0.25 });
    sleighHit(v.out, v.sources, v.t + 0.25, 0.12, 0.25);
  }

  function frenzyEnd() {
    const v = voice(0.9, { gain: 2.8, verb: 0.25 });
    [91, 88, 84, 79].forEach((n, k) => bell(v.out, v.sources, mtof(n), v.t + k * 0.09, 0.45, 0.06 - k * 0.008));
    tone(v.out, v.sources, 'sawtooth', mtof(55), v.t, 0.5, 0.04, { lp: 2500, lp2: 300, attack: 0.02 });
  }

  // ---------------------------------------------------------------------------
  // Music engine
  // ---------------------------------------------------------------------------
  const M = {
    playing: false, key: null, c: null, step: 0, nextTime: 0, bpm: 100, pendingBpm: null,
    intensity: 0, pendingIntensity: null, mode: 'menu', autoIndex: new Map(), pendingPool: undefined, song: null, songVerb: null,
    timer: null, notes: 0, bars: 0, pendingPlay: null, boost: false, lastKey: null,
  };

  const tempoFor = (mode, c) => (mode === 'run' ? (c ? c.def.runBpm : 154) : mode === 'results' ? 112 : 100);

  function instLead(dest, f, t, dur, vel) {
    bell(dest, null, f, t, Math.min(2.2, Math.max(0.35, dur * 1.25 + 0.35)), vel, { detune: detune(3), tine: 0.22 });
  }
  function instPad(dest, chord, t, dur, level) {
    const flt = filterNode('lowpass', 900 + 500 * Math.min(M.intensity, 2), 0.6);
    const g = ctx.createGain();
    const a = Math.min(0.25, dur * 0.4);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level, t + a);
    g.gain.setValueAtTime(level, t + Math.max(a, dur - 0.05));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.45);
    for (const n of chord.notes) {
      for (const c of [-8, 8]) {
        const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(n); o.detune.value = c;
        o.connect(flt); o.start(t); o.stop(t + dur + 0.5);
      }
    }
    flt.connect(g); connectAll(g, dest);
  }
  function instPluck(dest, chord, t, level) {
    for (const n of chord.notes) tone(dest, null, 'triangle', mtof(n + 12), t, 0.18, level, { lp: 2600, lp2: 900, detune: detune(4) });
  }
  function instBass(dest, note, t, dur, level) {
    const f = mtof(note);
    tone(dest, null, 'triangle', f, t, dur, level, { lp: 700, lp2: 250, attack: 0.006 });
    tone(dest, null, 'sine', f, t, dur, level * 0.8, { attack: 0.006 });
  }
  function instKick(dest, t, level) {
    tone(dest, null, 'sine', 150, t, 0.32, level, { f2: 46, glide: 0.11, attack: 0.002 });
    noise(dest, null, t, 0.012, level * 0.25, 'lowpass', 3000);
  }
  function instSnare(dest, t, level) {
    noise(dest, null, t, 0.17, level, 'bandpass', 2600, { q: 0.7, attack: 0.004 });
    tone(dest, null, 'triangle', 200, t, 0.08, level * 0.6, { f2: 150 });
  }
  function instHat(dest, t, level, open) {
    noise(dest, null, t, open ? 0.2 : 0.04, level, 'highpass', 8000, { attack: 0.001 });
  }

  function scheduleStep(step, t) {
    const c = M.c;
    const I = M.intensity;
    const sps = 15 / M.bpm;
    const inBar = step % c.spb;
    const pat = PATTERNS[c.def.beatsPerBar] || PATTERNS[4];
    const dest = M.song;
    const wet = [M.song, M.songVerb];
    const hum = () => 1 + detune(0.07);

    const leadEvs = c.lead[step];
    if (leadEvs) {
      for (const e of leadEvs) {
        const f = mtof(e.m + c.shift);
        const accent = inBar === 0 ? 1.1 : 1;
        instLead(wet, f, t, e.steps * sps, 0.2 * accent * hum());
        if (I >= 3) instLead(wet, f * 2, t, e.steps * sps, 0.055 * hum());
        M.notes++;
      }
    }
    const ctrEvs = c.counter[step];
    if (ctrEvs) {
      for (const e of ctrEvs) { instLead(wet, mtof(e.m + c.shift - 12), t, e.steps * sps, 0.09 * hum()); M.notes++; }
    }
    const cs = c.chordStart[step];
    if (cs) { instPad(wet, cs.chord, t, cs.steps * sps, I === 0 ? 0.03 : I === 1 ? 0.024 : 0.016); M.notes++; }
    const chord = c.chordAt[step];
    if (I >= 2 && pat.pluck.includes(inBar)) { instPluck(dest, chord, t, 0.035 * hum()); M.notes++; }
    if (I >= 1 && (pat.bass.includes(inBar) || (I >= 3 && pat.bass3.includes(inBar)))) {
      let note = chord.bassNote;
      if (inBar !== 0 && !cs) note = inBar === pat.bass3[0] && I >= 3 && c.def.beatsPerBar === 4 ? chord.bassNote + 12 : chord.fifth;
      instBass(dest, note, t, sps * 6, 0.3 * hum());
      M.notes++;
    }
    // Sleigh bells: always present, denser with intensity.
    const onBeat = inBar % 4 === 0;
    const on8 = inBar % 2 === 0;
    if (onBeat) sleighHit(dest, null, t, (inBar === 0 ? 0.11 : 0.08) * hum());
    else if (on8 && I >= 2) sleighHit(dest, null, t, 0.05 * hum(), 0.1);
    else if (!on8 && I >= 3) sleighHit(dest, null, t, 0.025 * hum(), 0.07);
    if (I >= 2) {
      if (pat.kick.includes(inBar) || (I >= 3 && pat.kick3.includes(inBar))) instKick(dest, t, 0.4);
      if (pat.snare.includes(inBar)) instSnare(dest, t, 0.16 * hum());
      if (pat.ghost.includes(inBar)) instSnare(dest, t, 0.07 * hum());
    }
    if (I >= 3 && on8) instHat(dest, t, (onBeat ? 0.035 : 0.055) * hum(), inBar === pat.openHat);
  }

  function scheduleUntil(tEnd) {
    if (!M.playing || !M.c) return 0;
    const tNow = now();
    if (M.nextTime < tNow - 0.25) M.nextTime = tNow + 0.03; // recover after a stall
    let n = 0;
    while (M.nextTime < tEnd && n < 8192) {
      if (M.step % M.c.spb === 0) {
        if (M.pendingIntensity != null) { M.intensity = M.pendingIntensity; M.pendingIntensity = null; }
        if (M.pendingBpm != null) { M.bpm = M.pendingBpm; M.pendingBpm = null; }
        M.bars++;
      }
      scheduleStep(M.step, M.nextTime);
      M.nextTime += 15 / M.bpm;
      M.step = (M.step + 1) % M.c.total;
      n++;
    }
    return n;
  }

  function tick() {
    if (!ready) return;
    try { scheduleUntil(now() + cfg.lookahead); } catch (err) { report(err); }
  }
  function startTimer() {
    if (offline || M.timer) return;
    M.timer = setInterval(tick, cfg.interval);
    if (M.timer && typeof M.timer.unref === 'function') M.timer.unref();
  }
  /** Deferred cleanup that never keeps a Node process alive. */
  function later(fn, ms) {
    const id = setTimeout(() => { try { fn(); } catch (_) { /* node already gone */ } }, ms);
    if (id && typeof id.unref === 'function') id.unref();
  }
  function stopTimer() {
    if (M.timer) { clearInterval(M.timer); M.timer = null; }
  }
  function fadeOutSong(seconds) {
    const g = M.song;
    const gv = M.songVerb;
    if (!g) return;
    const t = now();
    for (const node of [g, gv]) {
      node.gain.cancelScheduledValues(t);
      node.gain.setValueAtTime(node.gain.value, t);
      node.gain.setTargetAtTime(0, t, Math.max(0.01, seconds / 4));
    }
    M.song = null; M.songVerb = null;
    if (!offline) later(() => { g.disconnect(); gv.disconnect(); }, (seconds + 3) * 1000);
  }

  const music = {
    /** Start a track key from TRACKS, or 'auto' (rotates each call, optionally within opts.pool). Returns the track key. */
    play(name = 'auto', { fadeIn = 0.4, pool } = {}) {
      if (!ready) { M.pendingPlay = name; M.pendingPool = pool; return null; }
      try {
        let key = name;
        if (name === 'auto' || !TRACKS[name]) {
          // Each distinct pool keeps its own rotation, so menu/run/cave rotations do not disturb each other.
          let list = Array.isArray(pool) ? pool.filter((k) => TRACKS[k]) : [];
          if (!list.length) list = TRACK_ORDER;
          const id = list.join(',');
          const next = ((M.autoIndex.get(id) ?? -1) + 1) % list.length;
          M.autoIndex.set(id, next);
          key = list[next];
        }
        if (M.playing) fadeOutSong(0.35);
        M.c = compileTrack(key);
        M.key = key; M.lastKey = key;
        const t = now();
        M.song = gainNode(0);
        M.song.gain.setValueAtTime(0, t);
        M.song.gain.linearRampToValueAtTime(1, t + Math.max(0.01, fadeIn));
        M.song.connect(N.musicIn);
        M.songVerb = gainNode(0.35);
        M.songVerb.connect(N.musicVerb);
        M.step = 0; M.bars = 0;
        M.nextTime = t + 0.06;
        M.bpm = tempoFor(M.mode, M.c); M.pendingBpm = null;
        if (M.pendingIntensity != null) { M.intensity = M.pendingIntensity; M.pendingIntensity = null; }
        M.playing = true;
        startTimer();
        tick();
        return key;
      } catch (err) { report(err); return null; }
    },
    /** Fade out and stop the scheduler. */
    stop(fadeSeconds = 1) {
      if (!ready) { M.pendingPlay = null; return; }
      if (!M.playing) return;
      M.playing = false;
      stopTimer();
      try { fadeOutSong(Math.max(0, Number(fadeSeconds) || 0)); } catch (err) { report(err); }
    },
    /** 0 = menu (lead, pad, sleigh bells), 1 = +bass, 2 = +drums and plucks, 3 = +hats and octave lead. Quantized to the next bar. */
    setIntensity(level) {
      const i = Math.round(clamp(level, 0, 3));
      if (M.playing) { if (i !== M.intensity) M.pendingIntensity = i; else M.pendingIntensity = null; } else M.intensity = i;
    },
    /** 'menu' (~100 BPM, intensity 0), 'run' (track tempo 150 to 160, intensity 1), 'results' (112 BPM, intensity 1). */
    setMode(mode) {
      if (!['menu', 'run', 'results'].includes(mode)) return;
      M.mode = mode;
      const bpm = tempoFor(mode, M.c);
      if (M.playing) M.pendingBpm = bpm; else M.bpm = bpm;
      music.setIntensity(mode === 'menu' ? 0 : 1);
      if (ready) smooth(N.musicFilter.frequency, M.boost ? 18000 : mode === 'menu' ? 6500 : 9500, 0.4);
    },
    /** Short musical cadence; 'finish' is a V7 to I bell-and-pad resolution. Plays even if music is stopped. */
    sting: guard((name = 'finish') => {
      const def = TRACKS[M.lastKey || 'jingle'];
      const k = def.tonic;
      const third = def.minor ? 3 : 4;
      const t = now() + 0.02;
      const g = gainNode(1); g.connect(N.musicIn);
      const gv = gainNode(0.4); gv.connect(N.musicVerb);
      const wet = [g, gv];
      const five = [k + 7, k + 11, k + 14, k + 17];
      five.forEach((n, i) => bell(wet, null, mtof(n + 12), t + i * 0.06, 0.6, 0.12));
      instPad(wet, { notes: [k - 5, k - 1, k + 2, k + 5] }, t, 0.42, 0.03);
      const t2 = t + 0.45;
      [k, k + third, k + 7, k + 12, k + 12 + third].forEach((n, i) => bell(wet, null, mtof(n + 12), t2 + i * 0.045, 1.8, 0.12));
      instPad(wet, { notes: [k - 12, k, k + third, k + 7] }, t2, 1.2, 0.035);
      instBass(g, k - 24, t2, 1.0, 0.3);
      sleighHit(g, null, t2, 0.12, 0.3);
      if (!offline) later(() => { g.disconnect(); gv.disconnect(); }, 5000);
      return name;
    }),
    /** Schedule notes up to `seconds` ahead right now (use with an OfflineAudioContext, or to prime). */
    scheduleAhead: guard((seconds = 1) => scheduleUntil(now() + Math.max(0, seconds))),
    get playing() { return M.playing; },
    get track() { return M.key; },
    get intensity() { return M.intensity; },
    get mode() { return M.mode; },
    tracks: TRACK_ORDER.slice(),
    getStats() {
      return { playing: M.playing, track: M.key, mode: M.mode, bpm: M.bpm, intensity: M.intensity,
        pendingIntensity: M.pendingIntensity, step: M.step, bars: M.bars, notesScheduled: M.notes };
    },
  };

  function dispose() {
    stopTimer();
    M.playing = false;
    if (doc && typeof doc.removeEventListener === 'function') doc.removeEventListener('visibilitychange', onVisibility);
    if (ctx && ownsContext && typeof ctx.close === 'function') ctx.close().catch?.(() => {});
    ready = false;
  }

  return {
    unlock,
    setPaused,
    setMusicVolume,
    setSfxVolume,
    setMuted,
    update: guard(update),
    coin: guard(coin),
    ring: guard(ring),
    launchCharge: guard(launchCharge),
    launch: guard(launch),
    jump: guard(jump),
    land: guard(land),
    trick: guard(trick),
    trickBank: guard(trickBank),
    comboBreak: guard(comboBreak),
    boostStrip: guard(boostStrip),
    turbo: guard(turbo),
    turboReady: guard(turboReady),
    hitHole: guard(hitHole),
    hitGift: guard(hitGift),
    nearMiss: guard(nearMiss),
    roofLand: guard(roofLand),
    medal: guard(medal),
    finish: guard(finish),
    newBest: guard(newBest),
    countdown: guard(countdown),
    go: guard(go),
    uiClick: guard(uiClick),
    frenzyStart: guard(frenzyStart),
    frenzyEnd: guard(frenzyEnd),
    buried: guard(buried),
    stomp: guard(stomp),
    present: guard(present),
    unwrap: guard(unwrap),
    icicleCrack: guard(icicleCrack),
    icicleHit: guard(icicleHit),
    bonk: guard(bonk),
    equip: guard(equip),
    levelUnlock: guard(levelUnlock),
    music,
    dispose,
    get context() { return ctx; },
    get unlocked() { return ready; },
    getStats() {
      return { unlocked: ready, state: ctx ? ctx.state : 'none', voices: voices.filter((v) => !v.stolen && (!ctx || v.end >= ctx.currentTime)).length,
        maxVoices: cfg.maxVoices, muted, paused, musicVolume: musicVol, sfxVolume: sfxVol, music: music.getStats() };
    },
  };
}

export default createSledAudio;
