import {
  LENGTH, LEVEL, FALL_LEAD, clamp, coins, fallProgress, giftBumps, hazards, height, iceStrips, iceZones,
  presents, ramps, rings, rooftops, sections, slope, tunnelAt,
} from './course.mjs?v=302';

const NORMAL_CAP = 44;
const TURBO_CAP = 67;
const TURBO_DURATION = 1.8;
const MAX_TURBO_CHARGES = 3;
const ICE_CAP = 51;
const ICE_BOOST_DURATION = .95;
const ICE_HIT_DURATION = 1.15;
const SPIN_HALF_DURATION = .26;
const GRAB_DURATION = .30;
const FLIP_DURATION = .65;
const EXTENSION_TRICKS = [
  { kind: 'superman', key: 'supermanPose', label: 'Superman', duration: .60, points: 225 },
  { kind: 'nohander', key: 'noHanderPose', label: 'No-Hander', duration: .48, points: 175 },
];

const START_TURBO_CHARGES = 2;
const STOMP_WINDOW = .24;
const STOMP_LOCK = .5;
const MIN_GRADED_AIR = .38;
const FRENZY_DURATION = 8;
const FRENZY_PERFECTS = 5;
const REPEAT_TAX = [1, .6, .3, .1];
export const MAX_CHAIN_MULTIPLIER = 3;
export const chainMultiplier = combo => Math.min(MAX_CHAIN_MULTIPLIER, 1 + .25 * combo);

export function newRun(options = {}) {
  return {
    landGrade: null, landImpact: 0, jumpAir: 0, stomp: 0, stompLock: 0,
    tuck: false, flowMeter: 0, style: 0, frenzy: 0, frenzies: 0,
    perfects: 0, goods: 0, sloppies: 0, nearMiss: 0, nearMisses: 0,
    slushHits: 0, chevrons: 0, bumps: 0, bestTrick: 0, turbosUsed: 0, turbosEarned: 0,
    trickCounts: new Map(), topSpeed: 0, lastMultiplier: 1,
    crashes: 0, penalty: 0, respawn: 0, checkpoint: 0, crashAt: null,
    avalanche: options.avalanche ? { z: -110, v: 0 } : null, buried: false, ghost: null,
    presents: 0, tunnel: null, inTunnel: 0, gear: options.gear || null, icicleHits: 0, tunnelBonks: 0,
    z: 0, x: 0, v: 0, vx: 0, y: 0, vy: 0, t: 0,
    coins: 0, flips: 0, jumps: 0, airtime: 0, rings: 0, roofLandings: 0,
    bestCombo: 0, combo: 0, comboTime: 0, pending: 0, angle: 0, rotation: 0,
    trickScore: 0, pendingTrickScore: 0, lastTrick: null, airMoves: [],
    ridingBackward: false, spinAngle: 0, spinDegrees: 0, spinBaseDirection: 0, spinTime: 0,
    grabPose: 0, grabTimeLeft: 0,
    supermanPose: 0, noHanderPose: 0, extensionTrick: null, extensionTime: 0,
    used: new Set(), magnetized: new Map(), rocket: true, turboCharges: START_TURBO_CHARGES,
    boost: 0, jumpCooldown: 0, ended: false, ground: 0, roof: null,
    braking: false, impact: 0, land: 0, flow: 0, iceBoost: 0, iceHit: 0,
  };
}

// Section starts double as checkpoints. A building crash respawns Pip at the last one.
export const CRASH_PENALTY = 10;
export const checkpoints = () => [0, ...sections.slice(0, -1).map(s => s.end)];
const RESPAWN_BLINK = 2.2;
const RESPAWN_SPEED = 24;

function crash(run, building, events) {
  run.crashAt = { x: run.x, y: run.y, z: run.z, building: building.id };
  run.crashes++;
  run.penalty += CRASH_PENALTY;
  run.t += CRASH_PENALTY;
  resetAirMoves(run);
  run.z = run.checkpoint;
  run.x = 0; run.vx = 0; run.y = 0; run.vy = 0; run.ground = 0; run.roof = null;
  run.v = RESPAWN_SPEED;
  run.boost = 0; run.iceBoost = 0; run.iceHit = 0; run.frenzy = 0;
  run.combo = 0; run.comboTime = 0; run.trickCounts.clear();
  run.jumpAir = 0; run.stomp = 0; run.jumpCooldown = 0; run.ridingBackward = false;
  run.impact = 1;
  run.respawn = RESPAWN_BLINK;
  // The slide keeps coming: the restart leaves at most a short head start.
  if (run.avalanche) run.avalanche.z = Math.min(run.avalanche.z, run.z - 45);
  events.push('crash');
}

export function launch(run, charge, level = 0) {
  run.v = (32 + .3 * level) * (.88 + .12 * clamp(charge, 0, 1));
}

export function turbo(run) {
  if (run.ended || run.v <= 0 || run.boost > 0 || run.frenzy > 0 || run.turboCharges === 0) return false;
  run.turboCharges--;
  run.turbosUsed++;
  run.rocket = run.turboCharges > 0;
  run.boost = TURBO_DURATION;
  run.v = Math.min(TURBO_CAP, run.v + 7);
  return true;
}

export function jump(run) {
  if (run.ended || run.vy !== 0 || run.y > run.ground + .05 || run.jumpCooldown > 0) return false;
  run.vy = run.roof ? 8.5 : 7.5;
  run.y += .06;
  run.jumpCooldown = .65;
  run.jumps++;
  return true;
}

// A well-timed press just before touchdown "stomps" the landing for a Perfect grade.
export function stomp(run) {
  if (run.ended || run.stompLock > 0) return false;
  if (run.vy === 0 && run.y <= run.ground + .03) return false;
  run.stomp = STOMP_WINDOW;
  run.stompLock = STOMP_LOCK;
  return true;
}

function addFlow(run, amount, events) {
  run.flowMeter += amount;
  while (run.flowMeter >= 1 && run.turboCharges < MAX_TURBO_CHARGES) {
    run.flowMeter -= 1;
    run.turboCharges++;
    run.turbosEarned++;
    run.rocket = true;
    events.push('turbo-ready');
  }
  if (run.turboCharges >= MAX_TURBO_CHARGES) run.flowMeter = Math.min(run.flowMeter, 1);
}

function nearMiss(run, id, events) {
  if (run.used.has('nm-' + id)) return;
  run.used.add('nm-' + id);
  run.nearMiss = 1;
  run.nearMisses++;
  addFlow(run, .07, events);
  events.push('near-miss');
}

export function flip(run) {
  return startTrick(run, 'flip');
}

export function startTrick(run, kind, direction = 1) {
  if (run.ended || (run.y <= run.ground + .03 && run.vy === 0)) return false;
  const spinDirection = direction < 0 ? -1 : 1;
  if (run.spinDegrees) {
    if (kind !== 'spin' || run.spinDegrees !== 180 || run.spinBaseDirection !== spinDirection) return false;
    run.spinDegrees = 360;
    return true;
  }
  if (run.rotation || run.grabTimeLeft || run.extensionTrick) return false;

  if (kind === 'spin') {
    const existing = run.airMoves.find(move => move.kind === 'spin');
    if (existing) {
      if (existing.degrees !== 180 || existing.direction !== spinDirection || run.airMoves.at(-1) !== existing) return false;
      run.spinDegrees = 360;
      run.spinTime = SPIN_HALF_DURATION;
    } else {
      run.spinDegrees = 180;
      run.spinTime = 0;
    }
    run.spinBaseDirection = spinDirection;
    return true;
  }
  if (kind === 'grab' && !run.airMoves.some(move => move.kind === 'grab')) {
    run.grabTimeLeft = GRAB_DURATION;
    return true;
  }
  if (kind === 'flip' && run.y > run.ground + 1) {
    run.rotation = FLIP_DURATION;
    return true;
  }
  const extension = EXTENSION_TRICKS.find(trick => trick.kind === kind);
  if (extension && !run.airMoves.some(move => move.kind === kind)) {
    run.extensionTrick = extension.kind;
    run.extensionTime = 0;
    return true;
  }
  return false;
}

function advanceTrick(run, dt) {
  if (run.spinDegrees) {
    const duration = SPIN_HALF_DURATION * run.spinDegrees / 180;
    run.spinTime = Math.min(duration, run.spinTime + dt);
    run.spinAngle = run.spinBaseDirection * Math.PI * run.spinTime / SPIN_HALF_DURATION;
    if (run.spinTime === duration) {
      const degrees = run.spinDegrees;
      const direction = run.spinBaseDirection;
      const points = degrees === 360 ? 240 : 100;
      const label = degrees + '° ' + (direction < 0 ? 'Left' : 'Right') + ' Spin';
      const previous = run.airMoves.find(move => move.kind === 'spin');
      if (previous) {
        run.pendingTrickScore -= previous.points;
        run.airMoves.pop();
      }
      run.airMoves.push({ kind: 'spin', degrees, direction, label, points });
      run.pendingTrickScore += points;
      run.spinDegrees = 0;
      run.spinBaseDirection = 0;
    }
  } else if (run.grabTimeLeft > 0) {
    run.grabTimeLeft = Math.max(0, run.grabTimeLeft - dt);
    run.grabPose = Math.sin(Math.PI * run.grabTimeLeft / GRAB_DURATION);
    if (!run.grabTimeLeft) {
      run.airMoves.push({ kind: 'grab', label: 'Tail Grab', points: 125 });
      run.pendingTrickScore += 125;
    }
  } else if (run.rotation > 0) {
    run.rotation = Math.max(0, run.rotation - dt);
    run.angle = (1 - run.rotation / FLIP_DURATION) * Math.PI * 2;
    if (!run.rotation) {
      run.pending++;
      run.airMoves.push({ kind: 'flip', label: 'Flip', points: 150 });
      run.pendingTrickScore += 150;
      run.angle = 0;
    }
  } else if (run.extensionTrick) {
    const { kind, key, label, duration, points } = EXTENSION_TRICKS.find(trick => trick.kind === run.extensionTrick);
    run.extensionTime = Math.min(duration, run.extensionTime + dt);
    const progress = run.extensionTime / duration;
    const envelope = Math.min(progress, 1 - progress, .25) * 4;
    run[key] = envelope * envelope * (3 - 2 * envelope);
    if (run.extensionTime === duration) {
      run.airMoves.push({ kind, label, points });
      run.pendingTrickScore += points;
      run.extensionTrick = null;
      run.extensionTime = 0;
    }
  }
}

function resetAirMoves(run) {
  run.airMoves.length = 0;
  run.pendingTrickScore = 0;
  run.pending = 0;
  run.rotation = 0;
  run.angle = 0;
  run.spinAngle = 0;
  run.spinDegrees = 0;
  run.spinBaseDirection = 0;
  run.spinTime = 0;
  run.grabTimeLeft = 0;
  run.grabPose = 0;
  run.supermanPose = 0;
  run.noHanderPose = 0;
  run.extensionTrick = null;
  run.extensionTime = 0;
}

function collectCoins(run, dt) {
  let collected = 0;
  const pickupY = run.y + .9;

  for (const coin of coins) {
    if (run.used.has(coin.id) || run.magnetized.has(coin.id)) continue;
    const dz = coin.z - run.z;
    const dx = coin.x - run.x;
    const dy = coin.y - pickupY;
    if (dz < -2 || dz > 14 || Math.abs(dx) > 6 || Math.abs(dy) > 6.5) continue;
    if ((dx / 6) ** 2 + (dy / 6.5) ** 2 + (dz / 15) ** 2 > 1.15) continue;
    run.magnetized.set(coin.id, { x: coin.x, y: coin.y, z: coin.z });
  }

  for (const [id, coin] of run.magnetized) {
    const dx = run.x - coin.x;
    const dy = pickupY - coin.y;
    const dz = run.z - coin.z;
    const distance = Math.hypot(dx, dy, dz);
    const pull = distance < 5 ? 24 : 8;
    const advance = 1 - Math.exp(-pull * dt);
    coin.x += dx * advance;
    coin.y += dy * advance;
    coin.z += (dz + run.v * .025) * advance;

    if (Math.hypot(run.x - coin.x, pickupY - coin.y, run.z - coin.z) < 1.15) {
      run.magnetized.delete(id);
      run.used.add(id);
      run.coins++;
      collected++;
    }
  }
  return collected;
}

function crossIceFeatures(run, oldX, oldZ, events, airborne = false) {
  const dx = run.x - oldX;
  const dz = run.z - oldZ;

  for (const strip of airborne ? [] : iceStrips) {
    const entry = strip.z - strip.length / 2;
    const exit = strip.z + strip.length / 2;
    if (run.used.has(strip.id) || run.z < entry || oldZ > exit) continue;
    const enterX = oldX + dx * clamp((entry - oldZ) / dz, 0, 1);
    const exitX = oldX + dx * clamp((exit - oldZ) / dz, 0, 1);
    if (Math.max(enterX, exitX) < strip.x - strip.width / 2 ||
        Math.min(enterX, exitX) > strip.x + strip.width / 2) continue;
    run.used.add(strip.id);
    run.iceBoost = ICE_BOOST_DURATION;
    run.v = Math.max(run.v, Math.min(ICE_CAP, run.v + 3.5));
    run.chevrons++;
    addFlow(run, .05, events);
    events.push('ice-boost');
  }

  for (const hole of hazards) {
    if (airborne && hole.kind === 'hole') continue;
    if (run.used.has(hole.id) || run.z < hole.z - hole.radius || oldZ > hole.z + hole.radius) continue;
    if (hole.kind === 'falling' && fallProgress(hole, run.z) < .55) continue;
    const closest = clamp(((hole.x - oldX) * dx + (hole.z - oldZ) * dz) / (dx * dx + dz * dz), 0, 1);
    const holeGap = Math.hypot(oldX + dx * closest - hole.x, oldZ + dz * closest - hole.z);
    if (holeGap > hole.radius) {
      if (holeGap < hole.radius + 1.25) nearMiss(run, hole.id, events);
      continue;
    }
    run.used.add(hole.id);
    run.iceHit = ICE_HIT_DURATION;
    run.v = Math.max(8, run.v * .8);
    run.slushHits++;
    if (hole.kind !== 'hole') { run.icicleHits++; run.impact = 1; }
    events.push(hole.kind === 'hole' ? 'ice-hit' : 'icicle-hit');
  }
}

export function step(run, dt, input = {}) {
  if (run.ended || dt <= 0) return [];
  const events = [];
  run.t += dt;
  run.braking = !!input.brake;
  run.stomp = Math.max(0, run.stomp - dt);
  run.stompLock = Math.max(0, run.stompLock - dt);
  run.nearMiss = Math.max(0, run.nearMiss - dt * 2.5);
  const wasFrenzy = run.frenzy > 0;
  run.frenzy = Math.max(0, run.frenzy - dt);
  if (wasFrenzy && !run.frenzy) events.push('frenzy-end');
  run.jumpCooldown = Math.max(0, run.jumpCooldown - dt);
  run.impact = Math.max(0, run.impact - dt * 2);
  run.land = Math.max(0, run.land - dt * 3);
  run.respawn = Math.max(0, run.respawn - dt);

  let airborne = run.y > run.ground + .03 || run.vy !== 0;
  const oldRoof = run.roof;
  const oldX = run.x;
  const oldY = run.y;
  const oldZ = run.z;
  const tunnel = tunnelAt(run.z);
  const edge = tunnel ? tunnel.halfWidth - 1 : 11;
  run.tunnel = tunnel ? tunnel.id : null;
  run.inTunnel += ((tunnel ? 1 : 0) - run.inTunnel) * (1 - Math.exp(-dt * 6));
  const gear = run.gear || {};
  const target = clamp(input.target ?? run.x, -edge, edge);
  run.tuck = !!input.tuck && !airborne && !run.braking;
  const response = airborne ? 5 : run.braking ? 16 : run.tuck ? 6.5 : 11;
  const lateralCap = run.braking ? 15 : run.tuck ? 7.5 : 12;
  const desired = clamp((target - run.x) * response, -lateralCap, lateralCap);
  run.vx += (desired - run.vx) * (1 - Math.exp(-dt * (airborne ? 5 : 14)));
  run.x = clamp(run.x + run.vx * dt, -edge, edge);
  if (Math.abs(run.x) >= edge) run.vx = 0;

  const gravity = airborne ? 0 : (run.tuck ? 22 : 18) * Math.sin(slope(run.z) * Math.PI / 180);
  const onIce = iceZones.some(zone => run.z >= zone.start && run.z < zone.end && Math.abs(run.x - zone.center(run.z)) < zone.halfWidth);
  const glide = 1 - .02 * clamp(input.glide || 0, 0, 15);
  const drag = airborne ? .08 : (onIce ? .14 : .35) * glide * (run.tuck ? .8 : 1) + (run.tuck ? .0018 : .0019) * run.v * run.v;
  const turnLoss = Math.abs(run.vx) * .012 * (gear.carve ?? 1);
  const brake = run.braking && run.v > 20 ? 9 : 0;
  const turboTime = Math.min(run.boost, dt);
  const iceTime = Math.min(run.iceBoost, dt);
  const recovery = Math.min(run.iceHit, dt) * (airborne || run.braking ? 0 : 3.5);
  const frenzyTime = run.frenzy > 0 ? dt : 0;
  const activeCap = turboTime > 0 || frenzyTime > 0 ? TURBO_CAP : iceTime > 0 ? ICE_CAP : (run.tuck ? NORMAL_CAP + 2 : NORMAL_CAP) + (gear.cap || 0);
  const speedCap = Math.max(activeCap, run.v - 10 * dt);
  run.v = clamp(run.v + (gravity - drag - turnLoss - brake) * dt + 30 * turboTime + (turboTime > 0 ? 0 : 16 * frenzyTime) + 10 * iceTime + recovery, 8, speedCap);
  run.topSpeed = Math.max(run.topSpeed, run.v);
  run.boost = Math.max(0, run.boost - dt);
  run.iceBoost = Math.max(0, run.iceBoost - dt);
  run.iceHit = Math.max(0, run.iceHit - dt);
  run.z += run.v * dt;

  const rampSurface = ramps.find(ramp =>
    run.z >= ramp.z - 8 && run.z < ramp.z && Math.abs(run.x - ramp.x) < ramp.width / 2
  );
  const ground = rampSurface ? (run.z - (rampSurface.z - 8)) / 4 : 0;
  const roof = rooftops.find(candidate =>
    run.z >= candidate.start && run.z <= candidate.end && Math.abs(run.x - candidate.x) < candidate.width / 2
  );
  const roofHeight = roof ? roof.worldY - height(run.z) : 0;
  const stayingOnRoof = !airborne && roof && oldRoof === roof.id;
  run.ground = stayingOnRoof ? roofHeight : ground;

  if (stayingOnRoof) {
    run.y = roofHeight;
  } else if (!airborne && oldRoof) {
    // Preserve the sled's world elevation when it slides off an edge.
    run.y += height(oldZ) - height(run.z);
    airborne = true;
  } else if (!airborne) {
    run.y = run.ground;
  }

  if (!stayingOnRoof) run.roof = null;

  const takeoff = ramps.find(ramp =>
    !airborne && oldZ < ramp.z && run.z >= ramp.z &&
    !run.used.has(ramp.id) && Math.abs(run.x - ramp.x) < ramp.width / 2
  );
  if (takeoff) {
    run.used.add(takeoff.id);
    run.vy = takeoff.power + Math.min(3, run.v * .04);
    run.y = 2;
    run.jumps++;
    airborne = true;
    events.push('jump');
  }

  // Riding into a village building below its roofline is a crash.
  if (roof && LEVEL.id === 1 && !stayingOnRoof && !run.respawn && run.y + height(run.z) < roof.worldY - .45) {
    crash(run, roof, events);
    return events;
  }
  for (const mark of checkpoints()) {
    if (mark > run.checkpoint && run.z >= mark) {
      run.checkpoint = mark;
      events.push('checkpoint');
    }
  }

  for (const gift of giftBumps) {
    if (gift.z < oldZ || gift.z >= run.z || run.used.has(gift.id) || run.y >= 1.3) continue;
    const gap = Math.abs(run.x - gift.x);
    if (gap < 1.2) {
      run.used.add(gift.id);
      run.v *= .94;
      run.impact = 1;
      run.bumps++;
      events.push('bump');
    } else if (gap < 2.5) nearMiss(run, gift.id, events);
  }
  for (const hazard of hazards) {
    if (hazard.kind !== 'falling' || run.used.has('crack-' + hazard.id)) continue;
    if (run.z >= hazard.z - FALL_LEAD && run.z < hazard.z) { run.used.add('crack-' + hazard.id); events.push('icicle-crack'); }
  }

  if (airborne) {
    const beforeFall = run.y;
    run.vy -= 18 * dt;
    run.y += run.vy * dt;
    if (tunnel && run.y > tunnel.ceiling - 1.6 && run.vy > 0) {
      // Bonk the tunnel ceiling: the jump is cut short but nothing is lost.
      run.y = tunnel.ceiling - 1.6;
      run.vy = -1;
      run.tunnelBonks++;
      events.push('bonk');
    }
    run.airtime += dt;
    run.jumpAir += dt;

    if (roof && run.vy <= 0 && oldY + height(oldZ) >= roof.worldY && run.y <= roofHeight) {
      run.ground = roofHeight;
      run.roof = roof.id;
      run.roofLandings++;
      events.push('roof');
    }

    const landed = run.y <= run.ground;
    const fallingFraction = landed ? clamp((beforeFall - run.ground) / (beforeFall - run.y || 1), 0, 1) : 1;
    advanceTrick(run, dt * fallingFraction);
    if (landed) {
      const impactSpeed = -run.vy;
      const midTrick = !!(run.spinDegrees || run.rotation || run.grabTimeLeft || run.extensionTrick);
      const graded = run.jumpAir >= MIN_GRADED_AIR;
      const grade = !graded ? null : midTrick ? 'sloppy' : run.stomp > 0 ? 'perfect' : 'good';
      run.y = run.ground;
      run.vy = 0;
      run.land = 1;
      run.landGrade = grade;
      run.landImpact = clamp(impactSpeed / 22, .15, 1);
      if (run.pending && grade !== 'sloppy') {
        run.flips += run.pending;
        events.push('flip');
      }
      const flipBonus = grade === 'sloppy' ? 0 : run.pending;
      const variety = new Set(run.airMoves.map(move => move.kind)).size;
      const airScale = clamp(run.jumpAir / 1.5, .6, 1.4);
      const restore = grade === 'sloppy' ? 0
        : Math.min(6.5, (1.5 + 2 * flipBonus + .5 * Math.max(0, variety - 1)) * airScale + (grade === 'perfect' ? .9 : 0));
      run.v = Math.min(Math.max(run.v, speedCap), run.v + restore);
      run.lastTrick = null;
      if (grade === 'sloppy') {
        run.v = Math.max(8, run.v * .95);
        run.impact = Math.max(run.impact, .7);
        run.sloppies++;
        run.combo = 0;
        run.comboTime = 0;
        run.trickCounts.clear();
        events.push('sloppy');
      } else {
        if (run.pendingTrickScore) {
          if (run.airMoves.some(move => move.kind === 'spin' && move.degrees === 180)) {
            run.ridingBackward = !run.ridingBackward;
          }
          let base = 0;
          for (const move of run.airMoves) {
            const key = move.kind === 'spin' ? 'spin' + move.degrees : move.kind;
            const seen = run.trickCounts.get(key) || 0;
            base += move.points * REPEAT_TAX[Math.min(seen, REPEAT_TAX.length - 1)];
            run.trickCounts.set(key, seen + 1);
          }
          base += 50 * (variety - 1);
          const multiplier = chainMultiplier(run.combo) * (grade === 'perfect' ? 1.5 : 1) * (run.frenzy > 0 ? 2 : 1);
          const points = Math.round(base * multiplier / 5) * 5;
          run.lastMultiplier = multiplier;
          run.lastTrick = { label: run.airMoves.map(move => move.label).join(' + '), points, multiplier, grade };
          run.trickScore += points;
          run.bestTrick = Math.max(run.bestTrick, points);
          addFlow(run, Math.min(.5, base / 1400), events);
          events.push('trick-bank');
        }
        run.combo++;
        run.bestCombo = Math.max(run.bestCombo, run.combo);
        run.comboTime = 6;
        if (grade === 'perfect') {
          run.perfects++;
          addFlow(run, (.22 + Math.min(.12, .03 * run.combo)) * (gear.flow ?? 1), events);
          events.push('perfect');
          if (!run.frenzy && ++run.style >= FRENZY_PERFECTS) {
            run.style = 0;
            run.frenzy = FRENZY_DURATION;
            run.frenzies++;
            events.push('frenzy');
          }
        } else if (grade === 'good') {
          run.goods++;
          addFlow(run, .08, events);
        }
      }
      resetAirMoves(run);
      run.jumpAir = 0;
      run.stomp = 0;
      events.push('land');
    }
  }

  if (!airborne || run.y < run.ground + 2.2) crossIceFeatures(run, oldX, oldZ, events, airborne);

  for (const present of presents) {
    if (run.used.has(present.id) || Math.abs(present.z - run.z) > 3.2) continue;
    if (Math.hypot(present.x - run.x, present.y - (run.y + .9), (present.z - run.z) * .55) < 2.3) {
      run.used.add(present.id);
      run.presents++;
      events.push('present');
    }
  }

  for (const ring of rings) {
    if (!airborne || run.used.has(ring.id) || ring.z <= oldZ || ring.z > run.z) continue;
    const progress = (ring.z - oldZ) / (run.z - oldZ);
    const x = oldX + (run.x - oldX) * progress;
    const y = oldY + (run.y - oldY) * progress + .9;
    if (Math.hypot(x - ring.x, y - ring.y) <= ring.radius) {
      run.used.add(ring.id);
      run.rings++;
      run.coins += ring.reward;
      events.push('ring');
    }
  }

  const collected = collectCoins(run, dt);
  for (let i = 0; i < collected; i++) events.push('coin');
  run.comboTime -= dt;
  if (run.comboTime <= 0 && run.combo) { run.combo = 0; run.trickCounts.clear(); events.push('chain-end'); }
  if (run.avalanche) {
    const a = run.avalanche;
    const gap = run.z - a.z;
    // The slide accelerates down the mountain and surges when Pip gets too far ahead.
    const pacing = LEVEL.avalanche || { base: 34.4, gain: 4.2 };
    const base = pacing.base + pacing.gain * clamp(a.z / LENGTH, 0, 1);
    // Rubber band: it never falls far behind a fast rider, so the pressure stays on.
    const pace = gap > 80 ? Math.max(base, run.v + Math.min(16, (gap - 80) * .2)) : base;
    a.v += (pace - a.v) * (1 - Math.exp(-dt * 1.2));
    a.z += a.v * dt;
    if (a.z >= run.z && run.z < LENGTH) {
      run.buried = true;
      run.ended = true;
      resetAirMoves(run);
      events.push('buried');
      return events;
    }
  }
  run.flow += (clamp((run.v - 22) / 20, 0, 1) - run.flow) * dt * 3;
  if (run.z >= LENGTH) {
    run.z = LENGTH;
    run.ended = true;
    resetAirMoves(run);
    events.push('finish');
  }
  return events;
}
