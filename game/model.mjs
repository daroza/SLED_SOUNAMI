export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const cost=l=>Math.round(25*1.18**l/5)*5;
export const reward=(distance,pickups,income,won)=>Math.floor((15+Math.floor(distance/5)+pickups+(won?100:0))*(1+.08*income));

// Medal times in seconds, derived from an expert reference run (Author) using
// the Trackmania-style ladder: Gold 1.08x, Silver 1.2x, Bronze 1.4x (tuned against bot runs).
const MEDAL_LABELS = { author: 'Author', gold: 'Gold', silver: 'Silver', bronze: 'Bronze' };
const MEDAL_TIMES = {
  1: { author: 42.5, gold: 46, silver: 51, bronze: 59.5 },
  2: { author: 51, gold: 55, silver: 60, bronze: 66.5 },
};
export const medalsFor = (level = 1) => Object.entries(MEDAL_TIMES[level] || MEDAL_TIMES[1]).map(([id, time]) => ({ id, label: MEDAL_LABELS[id], time }));
export const MEDALS = medalsFor(1);
export const MEDAL_ICON = { author: '🏔️', gold: '🥇', silver: '🥈', bronze: '🥉' };
export const medalRank = id => { const i = MEDALS.findIndex(m => m.id === id); return i < 0 ? 0 : MEDALS.length - i; };
export function medalFor(time, level = 1) {
  if (!(time > 0)) return null;
  return medalsFor(level).find(medal => time <= medal.time)?.id ?? null;
}
export function nextMedal(time, level = 1) {
  const better = medalsFor(level).filter(medal => !(time > 0) || time > medal.time);
  return better.at(-1) ?? null;
}

// Per-level save fields. Level 1 keeps the original names so old saves carry over.
export const levelKeys = (level = 1) => level === 2
  ? { bestTime: 'bestTime2', bestAvalanche: 'bestAvalanche2', medal: 'medal2' }
  : { bestTime: 'bestTime', bestAvalanche: 'bestAvalanche', medal: 'medal' };

// ---- Wardrobe: golden presents unwrap into gear. Some gear is pure style, some adds a small perk.
// Perks stack but are capped (see gearFor) so a full wardrobe is a nudge, never a requirement.
export const SLOTS = [
  { id: 'hat', label: 'Hats', base: 'santa', baseName: 'Santa hat', icon: '🎅' },
  { id: 'scarf', label: 'Scarves', base: 'classic', baseName: 'Red scarf', icon: '🧣' },
  { id: 'eyes', label: 'Eyewear', base: 'none', baseName: 'None', icon: '🚫' },
  { id: 'back', label: 'Back', base: 'pack', baseName: 'Backpack', icon: '🎒' },
  { id: 'paint', label: 'Sled paint', base: 'classic', baseName: 'Classic red', icon: '🛷' },
  { id: 'spoiler', label: 'Spoilers', base: 'none', baseName: 'None', icon: '🚫' },
  { id: 'runners', label: 'Runners', base: 'none', baseName: 'Stock', icon: '🚫' },
  { id: 'trail', label: 'Trails', base: 'snow', baseName: 'Snow spray', icon: '❄️' },
];
export const ITEMS = [
  { id: 'hat-elf', slot: 'hat', variant: 'elf', name: 'Elf hat', icon: '🧝', rarity: 'common' },
  { id: 'hat-earmuffs', slot: 'hat', variant: 'earmuffs', name: 'Fluffy earmuffs', icon: '🎧', rarity: 'common' },
  { id: 'hat-tophat', slot: 'hat', variant: 'tophat', name: 'Snowman top hat', icon: '🎩', rarity: 'rare' },
  { id: 'hat-antlers', slot: 'hat', variant: 'antlers', name: 'Reindeer antlers', icon: '🦌', rarity: 'rare' },
  { id: 'hat-crown', slot: 'hat', variant: 'crown', name: 'Ice king crown', icon: '👑', rarity: 'legendary' },
  { id: 'scarf-candy', slot: 'scarf', variant: 'candy', name: 'Candy cane scarf', icon: '🍬', rarity: 'common' },
  { id: 'scarf-tinsel', slot: 'scarf', variant: 'tinsel', name: 'Tinsel scarf', icon: '✨', rarity: 'rare' },
  { id: 'scarf-aurora', slot: 'scarf', variant: 'aurora', name: 'Aurora scarf', icon: '🌌', rarity: 'legendary', perk: { flow: 1.05 }, perkText: '+5% Flow' },
  { id: 'eyes-goggles', slot: 'eyes', variant: 'goggles', name: 'Ski goggles', icon: '🥽', rarity: 'common', perk: { carve: .94 }, perkText: 'Smoother carving' },
  { id: 'eyes-shades', slot: 'eyes', variant: 'shades', name: 'Star shades', icon: '😎', rarity: 'rare' },
  { id: 'back-cape', slot: 'back', variant: 'cape', name: 'Hero cape', icon: '🦸', rarity: 'rare', perk: { flow: 1.05 }, perkText: '+5% Flow' },
  { id: 'back-wings', slot: 'back', variant: 'wings', name: 'Angel wings', icon: '🪽', rarity: 'rare' },
  { id: 'back-rocket', slot: 'back', variant: 'rocket', name: 'Rocket pack', icon: '🚀', rarity: 'legendary', perk: { cap: .4 }, perkText: '+1.4 km/h top speed' },
  { id: 'paint-candy', slot: 'paint', variant: 'candy', name: 'Candy stripe paint', icon: '🍭', rarity: 'common' },
  { id: 'paint-midnight', slot: 'paint', variant: 'midnight', name: 'Midnight star paint', icon: '🌙', rarity: 'rare' },
  { id: 'paint-gold', slot: 'paint', variant: 'gold', name: 'Solid gold paint', icon: '🏆', rarity: 'legendary' },
  { id: 'spoiler-racing', slot: 'spoiler', variant: 'racing', name: 'Racing spoiler', icon: '🏁', rarity: 'rare', perk: { cap: .5 }, perkText: '+1.8 km/h top speed' },
  { id: 'spoiler-carbon', slot: 'spoiler', variant: 'carbon', name: 'Carbon mega wing', icon: '🏎️', rarity: 'legendary', perk: { cap: .9 }, perkText: '+3.2 km/h top speed' },
  { id: 'runners-waxed', slot: 'runners', variant: 'waxed', name: 'Waxed wood skis', icon: '🎿', rarity: 'common', perk: { carve: .88 }, perkText: 'Lose less speed turning' },
  { id: 'runners-ice', slot: 'runners', variant: 'ice', name: 'Glowing ice runners', icon: '🧊', rarity: 'legendary', perk: { carve: .82, cap: .3 }, perkText: 'Best carving, +1 km/h' },
  { id: 'trail-candy', slot: 'trail', variant: 'candy', name: 'Peppermint trail', icon: '🍥', rarity: 'common' },
  { id: 'trail-sparkle', slot: 'trail', variant: 'sparkle', name: 'Gold sparkle trail', icon: '🌟', rarity: 'rare' },
  { id: 'trail-rainbow', slot: 'trail', variant: 'rainbow', name: 'Rainbow trail', icon: '🌈', rarity: 'legendary', perk: { flow: 1.05 }, perkText: '+5% Flow' },
];
export const RARITY_WEIGHT = { common: 60, rare: 30, legendary: 10 };
export const DUPLICATE_COINS = 150;
export const itemById = id => ITEMS.find(item => item.id === id) || null;
export const equippedItem = (save, slot) => ITEMS.find(item => item.slot === slot && item.variant === save.equipped?.[slot] && save.owned.includes(item.id)) || null;

// What the simulation and renderers read as run.gear.
export function gearFor(save) {
  const gear = { cap: 0, carve: 1, flow: 1 };
  for (const slot of SLOTS) {
    const item = equippedItem(save, slot.id);
    gear[slot.id] = item ? item.variant : slot.base;
    if (item?.perk) {
      gear.cap += item.perk.cap || 0;
      gear.carve *= item.perk.carve ?? 1;
      gear.flow *= item.perk.flow ?? 1;
    }
  }
  gear.cap = clamp(gear.cap, 0, 1.5);
  gear.carve = clamp(gear.carve, .75, 1);
  gear.flow = clamp(gear.flow, 1, 1.15);
  return gear;
}
export function equip(save, slot, variant) {
  const def = SLOTS.find(s => s.id === slot);
  if (!def) return false;
  if (variant !== def.base && !ITEMS.some(item => item.slot === slot && item.variant === variant && save.owned.includes(item.id))) return false;
  save.equipped[slot] = variant;
  return true;
}
// Opens one present. Always a new item while any remain (rarity weighted), then coins.
export function openPresent(save, random = Math.random) {
  const pool = ITEMS.filter(item => !save.owned.includes(item.id));
  if (!pool.length) { save.wallet += DUPLICATE_COINS; return { coins: DUPLICATE_COINS, rarity: 'common' }; }
  const total = pool.reduce((sum, item) => sum + RARITY_WEIGHT[item.rarity], 0);
  let roll = random() * total, pick = pool.at(-1);
  for (const item of pool) { roll -= RARITY_WEIGHT[item.rarity]; if (roll < 0) { pick = item; break; } }
  save.owned.push(pick.id);
  return { item: pick, rarity: pick.rarity };
}

// Goal tiers: three goals at a time. Finishing a tier unlocks the next one.
export const GOAL_REWARD = 40;
export const TIER_REWARD = 150;
export const GOAL_TIERS = [
  [
    { text: 'Stomp 1 Perfect landing', test: r => r.perfects >= 1 },
    { text: 'Collect 150 coins in one run', test: r => r.coins >= 150 },
    { text: 'Earn a Bronze medal', test: r => r.medalRank >= 1 },
  ],
  [
    { text: 'Bank a 400 point trick', test: r => r.bestTrick >= 400 },
    { text: 'Ride a rooftop or crystal ledge', test: r => r.roofLandings >= 1 },
    { text: 'Catch 5 ice chevrons', test: r => r.chevrons >= 5 },
  ],
  [
    { text: 'Build a jump chain of 5', test: r => r.bestCombo >= 5 },
    { text: 'Fly through a sky ring', test: r => r.rings >= 1 },
    { text: 'Earn a turbo charge from Flow', test: r => r.turbosEarned >= 1 },
  ],
  [
    { text: 'Trigger Frenzy (5 Perfects)', test: r => r.frenzies >= 1 },
    { text: 'Score 2,500 trick points', test: r => r.trickScore >= 2500 },
    { text: 'Earn a Silver medal', test: r => r.medalRank >= 2 },
  ],
  [
    { text: 'Finish with no slush or icicle hits', test: r => r.won && r.slushHits === 0 && !r.icicleHits },
    { text: 'Land 3 near misses', test: r => r.nearMisses >= 3 },
    { text: 'Escape the avalanche', test: r => r.won && r.avalancheMode },
  ],
  [
    { text: 'Thread both sky rings', test: r => r.rings >= 2 },
    { text: 'Ride 4 rooftops or ledges in one run', test: r => r.roofLandings >= 4 },
    { text: 'Earn a Gold medal', test: r => r.medalRank >= 3 },
  ],
  [
    { text: 'Score 6,000 trick points', test: r => r.trickScore >= 6000 },
    { text: 'Escape the avalanche under 48 s', test: r => r.won && r.avalancheMode && r.t <= 48 },
    { text: 'Earn an Author medal', test: r => r.medalRank >= 4 },
  ],
  [
    { text: 'Finish Crystal Caverns', test: r => r.won && r.level === 2 },
    { text: 'Grab 3 golden presents in one run', test: r => r.presents >= 3 },
    { text: 'Clear Crystal Caverns without an icicle hit', test: r => r.won && r.level === 2 && !r.icicleHits },
  ],
  [
    { text: 'Escape the avalanche in Crystal Caverns', test: r => r.won && r.level === 2 && r.avalancheMode },
    { text: 'Grab every golden present in one run', test: r => r.presents >= r.presentTotal && r.presentTotal > 0 },
    { text: 'Earn Gold in Crystal Caverns', test: r => r.level === 2 && r.medalRank >= 3 },
  ],
];
export const currentGoals = save => GOAL_TIERS[Math.min(save.goalTier, GOAL_TIERS.length - 1)];
export const goalsFinished = save => save.goalTier >= GOAL_TIERS.length;

// Applies a finished run to goal progress. Returns what changed so the UI can celebrate it.
export function applyGoals(save, stats) {
  const result = { completed: [], tierCleared: false, coins: 0 };
  if (goalsFinished(save)) return result;
  currentGoals(save).forEach((goal, i) => {
    if (save.goalsDone[i] || !goal.test(stats)) return;
    save.goalsDone[i] = true;
    result.completed.push(i);
    result.coins += GOAL_REWARD;
  });
  if (save.goalsDone.every(Boolean)) {
    save.goalTier++;
    save.goalsDone = [false, false, false];
    result.tierCleared = true;
    result.coins += TIER_REWARD;
  }
  save.wallet += result.coins;
  return result;
}

export function cleanSave(raw){
  const n=(x,max)=>clamp(Number.isFinite(x)?Math.floor(x):0,0,max);
  const time=x=>Number.isFinite(x)&&x>0?x:0;
  const vol=(x,d)=>Number.isFinite(x)?clamp(x,0,1):d;
  return {
    wallet:n(raw?.wallet,1e7),best:n(raw?.best,2250),bestTrickScore:n(raw?.bestTrickScore,1e8),
    levels:Array.from({length:3},(_,i)=>n(raw?.levels?.[i],15)),
    bestTime:time(raw?.bestTime),bestAvalanche:time(raw?.bestAvalanche),
    bestTime2:time(raw?.bestTime2),bestAvalanche2:time(raw?.bestAvalanche2),
    // Music is opt-in: musicOn is a newer flag so older saves also start with music off.
    sound:raw?.sound!==false,music:vol(raw?.music,.7)||.7,musicOn:raw?.musicOn===true,sfx:vol(raw?.sfx,.9),
    medal:MEDALS.some(m=>m.id===raw?.medal)?raw.medal:null,
    medal2:MEDALS.some(m=>m.id===raw?.medal2)?raw.medal2:null,
    unlocked2:raw?.unlocked2===true||time(raw?.bestTime)>0||time(raw?.bestAvalanche)>0,
    owned:[...new Set(Array.isArray(raw?.owned)?raw.owned:[])].filter(id=>ITEMS.some(item=>item.id===id)),
    equipped:Object.fromEntries(SLOTS.map(slot=>[slot.id,typeof raw?.equipped?.[slot.id]==='string'?raw.equipped[slot.id]:slot.base])),
    presentsOpened:n(raw?.presentsOpened,1e7),
    goalTier:n(raw?.goalTier,GOAL_TIERS.length),
    goalsDone:Array.from({length:3},(_,i)=>raw?.goalsDone?.[i]===true),
    runs:n(raw?.runs,1e7),perfects:n(raw?.perfects,1e8),escapes:n(raw?.escapes,1e7),
    avalanche:raw?.avalanche===true,ghost:raw?.ghost!==false,
  };
}
export function purchase(save,i){if(!Number.isInteger(i)||i<0||i>2||save.levels[i]>=15||save.wallet<cost(save.levels[i]))return false;save.wallet-=cost(save.levels[i]);save.levels[i]++;return true;}

// Ghost recording: flat number array of [x, y, z, spinAngle, angle] at GHOST_HZ.
export const GHOST_HZ = 10;
export function sampleGhost(samples, t) {
  if (!samples || samples.length < 10) return null;
  const f = t * GHOST_HZ, count = samples.length / 5;
  const i = Math.min(count - 1, Math.floor(f)), j = Math.min(count - 1, i + 1), k = clamp(f - i, 0, 1);
  const at = (index, field) => samples[index * 5 + field];
  const mix = field => at(i, field) + (at(j, field) - at(i, field)) * k;
  return { x: mix(0), y: mix(1), z: mix(2), spinAngle: mix(3), angle: mix(4) };
}
export function cleanGhost(raw) {
  if (!raw || !Array.isArray(raw.samples) || raw.samples.length % 5 || raw.samples.length > 5 * GHOST_HZ * 200) return null;
  if (!raw.samples.every(Number.isFinite) || !(raw.time > 0)) return null;
  return { time: raw.time, samples: raw.samples, avalanche: raw.avalanche === true };
}
