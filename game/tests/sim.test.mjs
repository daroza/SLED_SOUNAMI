import test from 'node:test';
import assert from 'node:assert/strict';
import { newRun, launch, step, jump, flip, stomp, turbo, startTrick, chainMultiplier } from '../simulation.mjs';
import { cleanSave, medalFor, nextMedal, applyGoals, currentGoals, GOAL_TIERS, sampleGhost, cleanGhost, MEDALS } from '../model.mjs';

const DT = 1 / 60;
const airborne = run => run.vy !== 0 || run.y > run.ground + .04;
function ride(options = {}) {
  const run = newRun({ avalanche: options.avalanche });
  launch(run, options.charge ?? 1, 0);
  const seen = new Set();
  let minGap = Infinity;
  for (let i = 0; i < 60 * 200 && !run.ended; i++) {
    const air = airborne(run);
    if (options.stomp && air && run.vy < 0 && run.y - run.ground < 1.6) stomp(run);
    if (options.flip && air && run.y > run.ground + 1.2 && !run.rotation && run.pending < 1) flip(run);
    if (options.turbo && run.turboCharges && run.t > 3 && !run.boost) turbo(run);
    if (options.each) options.each(run, air);
    for (const event of step(run, DT, { target: options.outer ? 8 * Math.sin(run.z / 60) : 0, tuck: options.tuck && !air })) seen.add(event);
    if (run.avalanche) minGap = Math.min(minGap, run.z - run.avalanche.z);
  }
  return { run, seen, minGap };
}

test('stock center run still finishes in about a minute', () => {
  const { run } = ride();
  assert.equal(run.z, 2250);
  assert.ok(run.t > 54 && run.t < 60, 'time ' + run.t);
  assert.equal(run.perfects, 0);
  assert.ok(run.goods >= 8);
});

test('tucking is faster than not tucking, and turbo is faster still', () => {
  const plain = ride().run.t, tuck = ride({ tuck: true }).run.t, both = ride({ tuck: true, turbo: true }).run.t;
  assert.ok(tuck < plain - 2);
  assert.ok(both < tuck - 1);
});

test('stomped landings are Perfect, fill Flow, earn turbo and trigger Frenzy', () => {
  const { run, seen } = ride({ stomp: true, flip: true, turbo: true, tuck: true });
  assert.ok(run.perfects >= 5);
  assert.ok(run.turbosEarned >= 1);
  assert.ok(run.frenzies >= 1);
  assert.ok(seen.has('perfect') && seen.has('frenzy') && seen.has('frenzy-end') && seen.has('turbo-ready'));
  assert.ok(run.t < 44, 'expert time ' + run.t);
  assert.ok(run.turboCharges <= 3 && run.flowMeter <= 1);
});

test('stomp cannot be spammed', () => {
  const run = newRun();
  launch(run, 1, 0);
  run.y = 5; run.vy = -1;
  assert.equal(stomp(run), true);
  assert.equal(stomp(run), false);
});

test('landing mid-trick is Sloppy: no points, chain broken, speed lost', () => {
  const run = newRun();
  launch(run, 1, 0);
  for (let i = 0; i < 30; i++) step(run, DT, {});
  run.combo = 3; run.comboTime = 6;
  run.y = 1.4; run.vy = -6; run.jumpAir = 1;
  assert.equal(startTrick(run, 'flip'), true);
  const before = run.v;
  let events = [];
  for (let i = 0; i < 30 && !events.includes('land'); i++) events = step(run, DT, {});
  assert.ok(events.includes('sloppy'));
  assert.equal(run.landGrade, 'sloppy');
  assert.equal(run.combo, 0);
  assert.equal(run.trickScore, 0);
  assert.ok(run.v < before);
});

test('repeating the same trick in a chain pays less, and chains multiply score', () => {
  assert.equal(chainMultiplier(0), 1);
  assert.equal(chainMultiplier(4), 2);
  assert.equal(chainMultiplier(40), 3);
  const { run } = ride({ flip: true });
  assert.ok(run.trickScore > 0);
  assert.ok(run.bestTrick <= 150 * 3);
});

test('avalanche: clean runs escape narrowly, sloppy lines get buried', () => {
  const clean = ride({ avalanche: true });
  assert.equal(clean.run.buried, false);
  assert.ok(clean.minGap > 5 && clean.minGap < 60, 'gap ' + clean.minGap);
  const sloppy = ride({ avalanche: true, outer: true });
  assert.equal(sloppy.run.buried, true);
  assert.ok(sloppy.seen.has('buried'));
  assert.ok(sloppy.run.z < 2250);
});

test('medal ladder', () => {
  assert.equal(medalFor(42), 'author');
  assert.equal(medalFor(45.9), 'gold');
  assert.equal(medalFor(50), 'silver');
  assert.equal(medalFor(59), 'bronze');
  assert.equal(medalFor(70), null);
  assert.equal(nextMedal(70).id, 'bronze');
  assert.equal(nextMedal(47).id, 'gold');
  assert.equal(nextMedal(40), null);
  assert.ok(MEDALS.every((m, i) => i === 0 || m.time > MEDALS[i - 1].time));
});

test('goals complete individually, pay coins, and advance tiers', () => {
  const save = cleanSave({});
  let result = applyGoals(save, { perfects: 1, coins: 10, won: true, t: 80 });
  assert.deepEqual(result.completed, [0]);
  assert.equal(save.wallet, 40);
  result = applyGoals(save, { perfects: 0, coins: 200, won: true, t: 55, medalRank: 1 });
  assert.equal(result.tierCleared, true);
  assert.equal(save.goalTier, 1);
  assert.deepEqual(save.goalsDone, [false, false, false]);
  assert.equal(save.wallet, 40 + 80 + 150);
  save.goalTier = GOAL_TIERS.length;
  assert.deepEqual(applyGoals(save, {}).completed, []);
  assert.equal(currentGoals(save).length, 3);
});

test('save cleaning keeps old saves and rejects junk', () => {
  const old = cleanSave({ wallet: 50, best: 2250, bestTime: 57.1, levels: [1, 2, 3], sound: false });
  assert.equal(old.wallet, 50);
  assert.equal(old.sound, false);
  assert.equal(old.goalTier, 0);
  assert.equal(cleanSave({ medal: 'platinum', music: 9, goalTier: 99 }).medal, null);
  assert.equal(cleanSave({ music: 9 }).music, 1);
  assert.equal(cleanSave(null).sound, true);
});

test('ghost sampling interpolates and validates', () => {
  const samples = [0, 0, 0, 0, 0, 2, 0, 10, 0, 0, 4, 0, 20, 0, 0];
  assert.equal(sampleGhost(samples, .05).z, 5);
  assert.equal(sampleGhost(samples, 99).z, 20);
  assert.equal(sampleGhost([], 1), null);
  assert.equal(cleanGhost({ time: 50, samples: [1, 2, 3] }), null);
  assert.ok(cleanGhost({ time: 50, samples }));
});

test('jump and turbo basics still work', () => {
  const run = newRun();
  launch(run, 1, 0);
  assert.equal(run.turboCharges, 2);
  assert.equal(jump(run), true);
  assert.equal(turbo(run), true);
  assert.equal(run.turboCharges, 1);
});

test('wardrobe: presents unwrap new gear, perks are capped, music starts off', async () => {
  const model = await import('../model.mjs');
  const save = model.cleanSave({ music: .7, bestTime: 50 });
  assert.equal(save.musicOn, false);
  assert.equal(save.unlocked2, true);
  assert.equal(model.cleanSave({}).unlocked2, false);
  assert.equal(model.equip(save, 'hat', 'crown'), false);
  const seen = new Set();
  for (let i = 0; i < model.ITEMS.length; i++) {
    const prize = model.openPresent(save, () => .5);
    assert.ok(prize.item && !seen.has(prize.item.id));
    seen.add(prize.item.id);
  }
  const wallet = save.wallet;
  assert.equal(model.openPresent(save).coins, model.DUPLICATE_COINS);
  assert.equal(save.wallet, wallet + model.DUPLICATE_COINS);
  for (const item of model.ITEMS) assert.equal(model.equip(save, item.slot, item.variant), true);
  const gear = model.gearFor(save);
  assert.ok(gear.cap <= 1.5 && gear.carve >= .75 && gear.flow <= 1.15);
  assert.equal(model.gearFor(model.cleanSave({ equipped: { hat: 'crown' } })).hat, 'santa');
  assert.equal(model.medalFor(54, 2), 'gold');
  assert.equal(model.medalFor(54, 1), 'bronze');
});

test('level 2: mostly tunnels, finishable, icicles fall and presents are reachable', async () => {
  const course = await import('../course.mjs?v=300');
  const sim = await import('../simulation.mjs');
  course.setLevel(2);
  try {
    const covered = course.tunnels.reduce((sum, t) => sum + t.end - t.start, 0);
    assert.ok(covered / course.LENGTH > .55, 'level 2 should be mostly ice tunnels');
    const falling = course.hazards.filter(h => h.kind === 'falling');
    assert.ok(falling.length >= 5);
    assert.equal(course.fallProgress(falling[0], falling[0].z - 100), 0);
    assert.equal(course.fallProgress(falling[0], falling[0].z - 2), 1);
    for (const present of course.presents) {
      const tunnel = course.tunnelAt(present.z);
      if (tunnel) assert.ok(Math.abs(present.x - course.center(present.z)) < tunnel.halfWidth - 1 || Math.abs(present.x) < tunnel.halfWidth - 1, present.id + ' inside the walls');
    }
    const run = sim.newRun({ gear: { cap: 1.5, carve: .8, flow: 1.1 } });
    sim.launch(run, 1, 0);
    let sawTunnel = false, guard = 0;
    while (!run.ended && guard++ < 60 * 200) { sim.step(run, 1 / 60, { target: 0 }); if (run.inTunnel > .5) sawTunnel = true; }
    assert.ok(run.ended && !run.buried && sawTunnel);
    const plain = sim.newRun();
    sim.launch(plain, 1, 0);
    guard = 0;
    while (!plain.ended && guard++ < 60 * 200) sim.step(plain, 1 / 60, { target: 0 });
    assert.ok(run.t < plain.t, 'speed gear should be a little faster');
    assert.ok(plain.t - run.t < 4, 'but never a huge advantage');
  } finally { course.setLevel(1); }
});
// ---- Building crashes, checkpoints and the time penalty.
import { checkpoints, CRASH_PENALTY } from '../simulation.mjs';
import { rooftops as roofList } from '../course.mjs';

function rideInto(building, options = {}) {
  const run = newRun(options);
  launch(run, 1);
  run.z = building.start - 30; run.x = building.x; run.checkpoint = 1450;
  const events = [];
  for (let i = 0; i < 240 && !events.includes('crash'); i++) events.push(...step(run, 1 / 60, { target: building.x }));
  return { run, events };
}

test('riding into a building at ground level crashes and respawns at the checkpoint', () => {
  const { run, events } = rideInto(roofList[0]);
  assert.ok(events.includes('crash'));
  assert.equal(run.crashes, 1);
  assert.equal(run.z, 1450);
  assert.equal(run.x, 0);
  assert.equal(run.ended, false);
  assert.ok(run.respawn > 0);
  assert.equal(run.penalty, CRASH_PENALTY);
});

test('a crash adds ten seconds to the clock', () => {
  const run = newRun();
  launch(run, 1);
  run.z = roofList[0].start - .3; run.x = roofList[0].x; run.checkpoint = 1450;
  const before = run.t;
  step(run, 1 / 60, { target: run.x });
  assert.equal(run.crashes, 1);
  assert.ok(Math.abs(run.t - before - 10 - 1 / 60) < 1e-9);
});

test('landing on a roof from above is still a roof ride, not a crash', () => {
  const roof = roofList[0];
  const run = newRun();
  launch(run, 1);
  run.z = roof.start + 5; run.x = roof.x; run.y = roof.height + 3; run.vy = -1;
  const events = [];
  for (let i = 0; i < 60; i++) events.push(...step(run, 1 / 60, { target: roof.x }));
  assert.ok(events.includes('roof'));
  assert.equal(run.crashes, 0);
});

test('the center line never crashes and checkpoints advance in order', () => {
  const run = newRun();
  launch(run, 1);
  const seen = [];
  for (let i = 0; i < 60 * 200 && !run.ended; i++) {
    if (step(run, 1 / 60, { target: 0 }).includes('checkpoint')) seen.push(run.checkpoint);
  }
  assert.ok(run.ended);
  assert.equal(run.crashes, 0);
  assert.deepEqual(seen, checkpoints().slice(1));
});

test('Pip cannot crash again while blinking after a respawn', () => {
  const { run } = rideInto(roofList[0]);
  run.z = roofList[0].start + 2; run.x = roofList[0].x;
  step(run, 1 / 60, { target: run.x });
  assert.equal(run.crashes, 1);
});

test('in avalanche mode a crash leaves the slide close behind', () => {
  const { run } = rideInto(roofList[0], { avalanche: true });
  assert.equal(run.buried, false);
  assert.ok(run.z - run.avalanche.z >= 45);
});
