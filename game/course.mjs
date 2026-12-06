// Course data for every level. One level is "current" at a time: setLevel()
// swaps the exported live bindings, so the simulation and renderers always
// read the active course. In the browser the level is chosen before the world
// is built (the page reloads on a level change).
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

export let LEVEL = null;          // { id, name, tagline, theme, features }
export let LENGTH = 2250;
export let sections = [];         // [{ end, slope, name }]
export let iceStrips = [];        // boost chevrons
export let fishingHoles = [];     // level 1 hazards (kept for older callers)
export let hazards = [];          // every slow-down hazard: { id, z, x, radius, kind: 'hole' | 'icicle' | 'falling' }
// A 'falling' icicle hangs from the tunnel ceiling and drops as Pip approaches:
// it starts to fall FALL_LEAD metres ahead and lands when Pip is FALL_LAND metres away.
export const FALL_LEAD = 62, FALL_LAND = 5;
export const fallProgress = (hazard, z) => clamp(1 - (hazard.z - z - FALL_LAND) / (FALL_LEAD - FALL_LAND), 0, 1);
export let giftBumps = [];        // { id, z, x }
export let ramps = [];
export let rooftops = [];         // rideable raised surfaces (roofs, crystal ledges)
export let rings = [];
export let coins = [];
export let presents = [];         // collectible golden presents: { id, z, x, y }
export let tunnels = [];          // { id, start, end, halfWidth, ceiling, style: 'tube' | 'cavern' }
export let iceZones = [];         // low-drag ice: { start, end, halfWidth, center(z) }
export let prompts = [];          // { at, text } route hints
export let STREAM_START = 450;
export let STREAM_END = 900;
export const STREAM_HALF_WIDTH = 8;

let centerFn = z => 0;
export function slope(z){ for(const s of sections) if(z<s.end) return s.slope; return sections.at(-1).slope; }
export function height(z){ let out=LEVEL.summit,prev=0; for(const s of sections){ const n=Math.max(0,Math.min(z,s.end)-prev); out-=n*Math.tan(s.slope*Math.PI/180); prev=s.end; } return out; }
export function center(z){ return centerFn(z); }
export function section(z){ for(const s of sections) if(z<s.end) return s.name; return sections.at(-1).name; }
export function streamCenter(z) {
  return 1.7 * Math.sin((z - STREAM_START) / 83) + .65 * Math.sin((z - STREAM_START) / 29);
}
export function tunnelAt(z){ return tunnels.find(t => z >= t.start && z < t.end) || null; }

function ledge(id, start, end, x, roofHeight, width = 6.5) {
  return { id, start, end, x, width, height: roofHeight, worldY: height(start) + roofHeight };
}
function trailCoins(count, spacing, rampList, wave) {
  return Array.from({ length: count }, (_, i) => {
    const z = 35 + i * spacing;
    const ramp = rampList.find(r => !r.route && z >= r.z && z < r.z + 55);
    return { id: 'c' + i, z, x: ramp ? ramp.x : wave(z), y: ramp ? Math.sin((z - ramp.z) / 55 * Math.PI) * 4 : 1.3 };
  });
}
function ledgeCoins(list) {
  return list.flatMap(roof => Array.from({ length: 4 }, (_, i) => {
    const z = roof.start + 12 + i * 5;
    return { id: roof.id + '-c' + i, x: roof.x, z, y: roof.worldY - height(z) + 1.3 };
  }));
}

function buildPenguinPeak() {
  LEVEL = { id: 1, name: 'Penguin Peak', tagline: 'Summit to Christmas Village', theme: 'village', summit: 1240, avalanche: { base: 34.4, gain: 4.2 },
    features: { stream: true, village: true } };
  LENGTH = 2250;
  sections = [
    { end: 450, slope: 14, name: 'SUMMIT DROP' }, { end: 900, slope: 9, name: 'FROZEN STREAM' },
    { end: 1450, slope: 11, name: 'JUMP VALLEY' }, { end: 1900, slope: 7, name: 'CHRISTMAS VILLAGE' },
    { end: 2400, slope: 4, name: 'HOME STRETCH' },
  ];
  centerFn = z => Math.sin(z/230)*5+Math.sin(z/700)*9;
  STREAM_START = 450; STREAM_END = 900;
  const strip = (id, z, offset, width = 3.8) => ({ id, z, x: streamCenter(z) + offset, width, length: 10 });
  iceStrips = [
    strip('stream-welcome', 491, -1, 5.6), strip('stream-west-entry', 548, -5.2), strip('stream-east-entry', 582, 5.1),
    strip('stream-west-mid', 642, -5), strip('stream-east-mid', 691, 5.2), strip('stream-center', 739, .5, 4.4),
    strip('stream-west-exit', 803, -5.1), strip('stream-east-exit', 849, 5.1),
  ];
  const hole = (id, z, offset, radius) => ({ id, z, x: streamCenter(z) + offset, radius, kind: 'hole' });
  fishingHoles = [
    hole('west-hole-1', 519, -5.2, 1.55), hole('east-hole-1', 548, 5.35, 1.65), hole('west-hole-2', 598, -4.8, 1.65),
    hole('east-hole-2', 629, 5.3, 1.65), hole('west-hole-3', 685, -5.3, 1.65), hole('east-hole-3', 730, 5.1, 1.65),
    hole('west-hole-4', 764, -5.2, 1.65), hole('east-hole-4', 799, 5.3, 1.65), hole('west-hole-5', 855, -5.1, 1.65),
    hole('east-hole-5', 878, 5.2, 1.55),
  ];
  hazards = fishingHoles;
  giftBumps = [];
  for (let z = 980; z < LENGTH; z += 210) giftBumps.push({ id: 'g' + z, z, x: Math.sin(z) * 8 });
  const villageRamps = [
    { id: 'village-west', z: 1433, x: -5.7, width: 6.5, power: 15, route: true },
    { id: 'village-east', z: 1655, x: 5.7, width: 6.5, power: 15, route: true },
  ];
  ramps = [
    ...Array.from({length:17},(_,i)=>({id:'r'+i,z:100+i*122,x:i<3?0:Math.sin(i*1.9)*5,width:i<3?16:10,power:i%4===3?13:10}))
      .filter(ramp => ramp.z < STREAM_START || (ramp.z >= STREAM_END && ramp.z < 1420)),
    ...villageRamps,
    ...Array.from({ length: 3 }, (_, i) => ({
      id: 'home-ramp-' + i, z: 1808 + i * 122, x: Math.sin((14 + i) * 1.9) * 5, width: 10, power: i === 1 ? 13 : 10,
    })),
  ];
  rooftops = [
    ledge('west-chalet', 1474, 1512, -5.7, 4.7), ledge('west-workshop', 1520, 1568, -5.7, 4.2),
    ledge('east-chalet', 1695, 1730, 5.7, 4.7), ledge('east-workshop', 1738, 1786, 5.7, 4.2),
  ];
  rings = [
    { id: 'west-ring', z: 1463, x: -5.7, y: 9.4, radius: 2.7, reward: 8 },
    { id: 'east-ring', z: 1683, x: 5.7, y: 9.7, radius: 2.7, reward: 8 },
  ];
  coins = [...trailCoins(330, 6.6, ramps, z => Math.sin(z / 100) * 3.8), ...ledgeCoins(rooftops)];
  // The Frozen Stream now runs through an ice tunnel for its middle stretch.
  tunnels = [{ id: 'stream-tunnel', start: 646, end: 766, halfWidth: 9.5, ceiling: 8.5, style: 'tube' }];
  iceZones = [{ start: STREAM_START, end: STREAM_END, halfWidth: STREAM_HALF_WIDTH, center: streamCenter }];
  const roofY = roof => roof.worldY - height(roof.start + 30) + 1.4;
  presents = [
    { id: 'p-summit', z: 300, x: 9.2, y: 1.2 },                        // far edge of the Summit Drop
    { id: 'p-tunnel', z: 712, x: streamCenter(712) - 6.4, y: 1.2 },    // deep in the tunnel, between two holes
    { id: 'p-roof-west', z: rooftops[1].start + 30, x: -5.7, y: roofY(rooftops[1]) },
    { id: 'p-ring-east', z: 1689, x: 5.7, y: 8.6 },                    // just past the east sky ring
    { id: 'p-home', z: 2105, x: -8.8, y: 1.2 },
  ];
  prompts = [
    { at: 556, text: 'Ice tunnel ahead · Ride the chevrons' },
    ...villageRamps.map(ramp => ({ at: ramp.z - 90, text: 'Rooftop ramp ahead · Keep ' + (ramp.x < 0 ? 'right' : 'left') })),
  ];
}

function buildCrystalCaverns() {
  LEVEL = { id: 2, name: 'Crystal Caverns', tagline: 'Through the heart of the glacier', theme: 'glacier', summit: 1620, avalanche: { base: 38.6, gain: 3 },
    features: { stream: false, village: false } };
  LENGTH = 2600;
  sections = [
    { end: 340, slope: 15, name: 'GLACIER GATE' }, { end: 960, slope: 10, name: 'THE BLUE TUBE' },
    { end: 1260, slope: 12, name: 'CREVASSE LEAP' }, { end: 1900, slope: 8, name: 'CRYSTAL CAVERN' },
    { end: 2310, slope: 11, name: 'AURORA CHUTE' }, { end: 2800, slope: 5, name: 'DAYLIGHT' },
  ];
  centerFn = z => Math.sin(z/190)*7+Math.sin(z/560)*11;
  STREAM_START = -1; STREAM_END = -1;
  tunnels = [
    { id: 'blue-tube', start: 350, end: 950, halfWidth: 7.5, ceiling: 8, style: 'tube' },
    { id: 'crystal-cavern', start: 1270, end: 1890, halfWidth: 10.5, ceiling: 15, style: 'cavern' },
    { id: 'aurora-chute', start: 1910, end: 2310, halfWidth: 6, ceiling: 6.5, style: 'tube' },
  ];
  // Each tunnel floor is ice; the line that snakes down it is the fast one.
  const snake = (z, amp, period) => amp * Math.sin(z / period);
  iceZones = [
    { start: 350, end: 950, halfWidth: 7.5, center: z => 0 },
    { start: 1270, end: 1890, halfWidth: 10.5, center: z => 0 },
    { start: 1910, end: 2310, halfWidth: 6, center: z => 0 },
  ];
  const strip = (id, z, x, width = 3.6) => ({ id, z, x, width, length: 10 });
  iceStrips = [
    strip('tube-1', 392, 0, 5.4), strip('tube-2', 470, -4.2), strip('tube-3', 548, 4.2), strip('tube-4', 640, -4), strip('tube-5', 722, 4.1),
    strip('tube-6', 810, 0, 4.2), strip('tube-7', 892, -4.1),
    strip('cavern-1', 1330, 6.5), strip('cavern-2', 1470, -6.8), strip('cavern-3', 1612, 0, 4.4), strip('cavern-4', 1760, 6.6),
    strip('chute-1', 1950, 0, 4.6), strip('chute-2', 2030, -3), strip('chute-3', 2110, 3), strip('chute-4', 2190, 0, 4.2),
  ];
  const icicle = (id, z, x, radius = 1.5) => ({ id, z, x, radius, kind: 'icicle' });
  const falling = (id, z, x, radius = 1.45) => ({ id, z, x, radius, kind: 'falling' });
  hazards = [
    icicle('tube-i1', 430, 4.6), icicle('tube-i2', 508, -4.4), icicle('tube-i3', 596, 4.4), icicle('tube-i4', 600, -1.2, 1.3),
    icicle('tube-i5', 682, -4.5), icicle('tube-i6', 766, 4.6), icicle('tube-i7', 770, 0, 1.3), icicle('tube-i8', 852, 4.3), icicle('tube-i9', 925, -1.5, 1.3),
    icicle('cav-i1', 1380, -2.2, 1.8), icicle('cav-i2', 1400, 2.6, 1.6), icicle('cav-i3', 1540, 6.4, 1.8), icicle('cav-i4', 1560, -1.4, 1.6),
    icicle('cav-i5', 1690, -6.6, 1.8), icicle('cav-i6', 1700, 3.2, 1.6), icicle('cav-i7', 1830, 0, 1.9),
    falling('fall-1', 560, -1.4), falling('fall-2', 742, 2.4), falling('fall-3', 1450, 1.2), falling('fall-4', 1640, -3.2),
    falling('fall-5', 1765, -5.4), falling('fall-6', 2030, 2.6), falling('fall-7', 2262, -1),
    icicle('chute-i1', 1990, 3.4, 1.25), icicle('chute-i2', 2070, -3.4, 1.25), icicle('chute-i3', 2150, 3.3, 1.25), icicle('chute-i4', 2222, -3.2, 1.25),
  ];
  fishingHoles = [];
  giftBumps = [{ id: 'g1', z: 1050, x: -6 }, { id: 'g2', z: 1180, x: 6.5 }, { id: 'g3', z: 2380, x: 6 }, { id: 'g4', z: 2470, x: -5.5 }];
  const ledgeRamps = [
    { id: 'ledge-west', z: 1318, x: -6.6, width: 6, power: 12.5, route: true },
    { id: 'ledge-east', z: 1596, x: 6.6, width: 6, power: 12.5, route: true },
  ];
  ramps = [
    { id: 'gate-0', z: 96, x: 0, width: 16, power: 10 }, { id: 'gate-1', z: 196, x: 0, width: 14, power: 11 },
    { id: 'gate-2', z: 300, x: 0, width: 12, power: 9 },
    { id: 'leap-0', z: 990, x: 0, width: 14, power: 14 }, { id: 'leap-1', z: 1090, x: -3, width: 11, power: 15 },
    { id: 'leap-2', z: 1190, x: 3, width: 11, power: 13 },
    ...ledgeRamps,
    { id: 'cavern-kicker', z: 1790, x: 0, width: 9, power: 10 },
    { id: 'day-0', z: 2340, x: 0, width: 14, power: 12 }, { id: 'day-1', z: 2410, x: -3, width: 10, power: 13 },
    { id: 'day-2', z: 2510, x: 3, width: 10, power: 10 },
  ];
  rooftops = [
    ledge('west-ledge', 1348, 1396, -6.6, 4.4, 6), ledge('west-shelf', 1404, 1452, -6.6, 3.9, 6),
    ledge('east-ledge', 1626, 1672, 6.6, 4.4, 6), ledge('east-shelf', 1680, 1730, 6.6, 3.9, 6),
  ];
  rings = [
    { id: 'leap-ring-a', z: 1040, x: 0, y: 10.5, radius: 2.8, reward: 8 },
    { id: 'leap-ring-b', z: 1142, x: -3, y: 11.2, radius: 2.7, reward: 8 },
    { id: 'day-ring', z: 2392, x: 0, y: 8.8, radius: 2.8, reward: 10 },
  ];
  const wave = z => {
    const t = tunnelAt(z);
    return t ? snake(z, Math.min(4.2, t.halfWidth - 2.6), t.style === 'cavern' ? 95 : 62) : Math.sin(z / 110) * 3.4;
  };
  coins = [...trailCoins(380, 6.7, ramps, wave), ...ledgeCoins(rooftops)];
  const shelfY = roof => roof.worldY - height(roof.start + 28) + 1.4;
  presents = [
    { id: 'q-gate', z: 246, x: -9, y: 1.2 },
    { id: 'q-tube', z: 598, x: 1.6, y: 1.2 },            // threads the two icicles at 596 / 600
    { id: 'q-leap', z: 1146, x: -3, y: 9.6 },            // behind the second crevasse ring
    { id: 'q-shelf', z: rooftops[1].start + 28, x: -6.6, y: shelfY(rooftops[1]) },
    { id: 'q-cavern', z: 1695, x: -1.6, y: 1.2 },        // between cavern icicles
    { id: 'q-chute', z: 2150, x: -3.6, y: 1.2 },
  ];
  prompts = [
    { at: 250, text: 'Ice tunnel ahead · Tuck and ride the chevrons' },
    { at: 470, text: 'Watch the ceiling · Dodge falling icicles' },
    { at: 1228, text: 'Crystal ledges ahead · Take the side kickers' },
    { at: 1880, text: 'Aurora Chute · Tight and fast' },
  ];
}

export const LEVELS = [
  { id: 1, name: 'Penguin Peak', tagline: 'Summit to Christmas Village', build: buildPenguinPeak },
  { id: 2, name: 'Crystal Caverns', tagline: 'Through the heart of the glacier', build: buildCrystalCaverns },
];
export function setLevel(id) {
  (LEVELS.find(level => level.id === id) || LEVELS[0]).build();
  return LEVEL;
}
function initialLevel() {
  try { return Number(globalThis.localStorage?.getItem('sledsurfer-level')) || 1; } catch { return 1; }
}
setLevel(initialLevel());
