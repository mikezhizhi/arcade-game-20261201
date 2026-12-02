// The game's rules and state, with no drawing and no browser in it: the salvage skiff, the
// falling shards and mines, harpoon bolts, power-ups, waves, combo scoring, lives and game over.
// step() advances one fixed step and returns what happened as bit flags, so the caller can
// react (sounds, floats) without the world knowing about screens or sound.

import {
  BOLT, COMBO_MAX, COMBO_STEP, FIELD, LIVES, MINE, POWERUP, SHARD, SKIFF, STEP, WAVE,
} from './config.js';
import {
  KIND_BOLT, KIND_MINE, KIND_POWER, KIND_SHARD, POWER_MAGNET, POWER_SHIELD,
  burst, makeBolt, makeFloater, makeMine, makePowerup, makeShard,
} from './entities.js';

export const EVENT_CATCH = 1;
export const EVENT_GOLD = 2;
export const EVENT_SHOOT = 4;
export const EVENT_MINE_DOWN = 8;
export const EVENT_HIT = 16;
export const EVENT_POWER = 32;
export const EVENT_WAVE_CLEAR = 64;
export const EVENT_OVER = 128;
export const EVENT_DROP = 256;
export const EVENT_SHIELD_SAVE = 512;

function netRect(skiff) {
  return {
    x: skiff.x - SKIFF.netWidth / 2,
    y: skiff.y - SKIFF.netHeight - 4,
    width: SKIFF.netWidth,
    height: SKIFF.netHeight + 10,
  };
}

function hitsRect(e, r) {
  return e.x > r.x && e.x < r.x + r.width && e.y > r.y && e.y < r.y + r.height;
}

export function createWorld(random) {
  const skiff = {
    x: FIELD.width / 2,
    y: SKIFF.y,
    width: SKIFF.width,
    height: SKIFF.height,
    invulnerable: 0,
    tilt: 0,
  };
  const world = {
    random,
    skiff,
    shards: [],
    mines: [],
    bolts: [],
    powers: [],
    particles: [],
    floaters: [],
    score: 0,
    credits: 0,
    wave: 1,
    lives: LIVES,
    combo: 0,
    bestCombo: 0,
    multiplier: 1,
    shardsCaught: 0,
    minesDestroyed: 0,
    shotsFired: 0,
    shotsHit: 0,
    magnetTimer: 0,
    shield: false,
    spawnTimer: 0.6,
    spawnedThisWave: 0,
    intermission: 0,
    waveClearShown: 0,
    time: 0,
    over: false,
    best: 0,
  };
  return world;
}

function waveBoost(world) {
  return 1 + (world.wave - 1) * WAVE.speedPerWave;
}

function waveQuota(world) {
  return WAVE.quotaBase + (world.wave - 1) * WAVE.quotaPerWave;
}

function spawnPattern(world) {
  const { random } = world;
  const boost = waveBoost(world);
  const roll = random();
  const lane = 30 + random() * (FIELD.width - 60);
  const count = roll < 0.12 ? 4 : roll < 0.35 ? 3 : roll < 0.6 ? 2 : 1;
  for (let i = 0; i < count; i++) {
    const shard = makeShard(random, world.wave, boost);
    if (count > 1) {
      shard.x = Math.max(24, Math.min(FIELD.width - 24, lane + (i - (count - 1) / 2) * 46));
      shard.y = -30 - i * 44 - random() * 20;
    }
    world.shards.push(shard);
    world.spawnedThisWave += 1;
  }
  const mineChance = Math.min(0.42, WAVE.mineChanceBase + (world.wave - 1) * WAVE.mineChancePerWave);
  if (random() < mineChance) world.mines.push(makeMine(random, boost));
}

function catchShard(world, shard) {
  const mult = world.multiplier;
  const gained = shard.points * mult;
  world.score += gained;
  world.credits += shard.points;
  world.combo += 1;
  world.shardsCaught += 1;
  if (world.combo > world.bestCombo) world.bestCombo = world.combo;
  world.multiplier = Math.min(COMBO_MAX, 1 + Math.floor(world.combo / COMBO_STEP));
  const cx = shard.x;
  const cy = shard.y;
  world.particles.push(...burst(cx, cy, shard.color, shard.shardKind === 'gold' ? 16 : 8, 170));
  world.floaters.push(makeFloater(cx, cy - 10, `+${gained}`, shard.color));
  return shard.shardKind === 'gold' ? EVENT_CATCH | EVENT_GOLD : EVENT_CATCH;
}

function loseLife(world) {
  world.lives -= 1;
  world.combo = 0;
  world.multiplier = 1;
  world.skiff.invulnerable = 2;
  world.particles.push(...burst(world.skiff.x, world.skiff.y, '#ff5d73', 26, 260));
  if (world.lives <= 0) {
    world.over = true;
    return EVENT_HIT | EVENT_OVER;
  }
  return EVENT_HIT;
}

/**
 * Advance the world one fixed step. steer is -1/0/1 from keys, targetX the pointer's x (or
 * null), firing whether the harpoon button is held. Returns event bit flags.
 */
export function stepWorld(world, steer, targetX, firing, dt) {
  if (world.over) return 0;
  let events = 0;
  const { random, skiff } = world;
  world.time += dt;

  if (world.intermission > 0) {
    world.intermission -= dt;
    if (world.intermission <= 0) {
      world.wave += 1;
      world.spawnedThisWave = 0;
      world.spawnTimer = 0.5;
    }
  }

  // --- steering: keys move at fixed speed, the mouse pulls the skiff toward the pointer ---
  const prevX = skiff.x;
  if (targetX !== null && targetX !== undefined) {
    const dx = targetX - skiff.x;
    const maxMove = SKIFF.speed * 1.25 * dt;
    skiff.x += Math.max(-maxMove, Math.min(maxMove, dx));
  } else if (steer !== 0) {
    skiff.x += steer * SKIFF.speed * dt;
  }
  skiff.x = Math.max(SKIFF.width / 2, Math.min(FIELD.width - SKIFF.width / 2, skiff.x));
  skiff.tilt = Math.max(-0.22, Math.min(0.22, (skiff.x - prevX) * 0.045));
  if (skiff.invulnerable > 0) skiff.invulnerable -= dt;
  if (world.magnetTimer > 0) world.magnetTimer -= dt;

  // --- firing ---
  world.fireCooldown = (world.fireCooldown || 0) - dt;
  if (firing && world.fireCooldown <= 0) {
    world.bolts.push(makeBolt(skiff.x, skiff.y - SKIFF.netHeight - 8));
    world.fireCooldown = BOLT.cooldown;
    world.shotsFired += 1;
    events |= EVENT_SHOOT;
  }

  // --- spawning ---
  if (world.intermission <= 0) {
    world.spawnTimer -= dt;
    const interval = Math.max(0.28, 0.65 - (world.wave - 1) * 0.05);
    if (world.spawnTimer <= 0 && world.spawnedThisWave < waveQuota(world)) {
      spawnPattern(world);
      world.spawnTimer = interval * (0.75 + random() * 0.5);
    }
  }

  // --- bolts ---
  for (let i = world.bolts.length - 1; i >= 0; i--) {
    const bolt = world.bolts[i];
    bolt.y += bolt.vy * dt;
    if (bolt.y < -24) world.bolts.splice(i, 1);
  }

  // --- bolts vs mines ---
  for (let i = world.bolts.length - 1; i >= 0; i--) {
    const bolt = world.bolts[i];
    let spent = false;
    for (let j = world.mines.length - 1; j >= 0; j--) {
      const mine = world.mines[j];
      const dx = bolt.x - mine.x;
      const dy = bolt.y - mine.y;
      if (dx * dx + dy * dy < (mine.size + 10) * (mine.size + 10)) {
        world.bolts.splice(i, 1);
        spent = true;
        world.mines.splice(j, 1);
        world.minesDestroyed += 1;
        world.shotsHit += 1;
        world.score += MINE.points;
        world.credits += MINE.points;
        world.particles.push(...burst(mine.x, mine.y, '#ff8a5e', 18, 230));
        world.floaters.push(makeFloater(mine.x, mine.y - 12, `+${MINE.points}`, '#ffb347'));
        if (random() < 0.12) world.powers.push(makePowerup(random, mine.x, mine.y));
        events |= EVENT_MINE_DOWN;
        break;
      }
    }
    if (spent) continue;
  }

  // --- shards: fall, magnet pull, catch or drop ---
  const net = netRect(skiff);
  for (let i = world.shards.length - 1; i >= 0; i--) {
    const s = world.shards[i];
    s.t += dt;
    s.angle += s.spin * dt;
    s.y += s.vy * dt;
    s.x += s.vx * dt;
    if (s.x < s.size) { s.x = s.size; s.vx = Math.abs(s.vx); }
    if (s.x > FIELD.width - s.size) { s.x = FIELD.width - s.size; s.vx = -Math.abs(s.vx); }
    if (world.magnetTimer > 0) {
      const dx = skiff.x - s.x;
      const dy = (skiff.y - 20) - s.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < 230 * 230) {
        const d = Math.sqrt(d2) || 1;
        s.x += (dx / d) * 260 * dt;
        s.y += (dy / d) * 120 * dt;
      }
    }
    if (hitsRect(s, net)) {
      events |= catchShard(world, s);
      world.shards.splice(i, 1);
      continue;
    }
    if (s.y > FIELD.floorY + 10) {
      if (world.combo >= COMBO_STEP) {
        world.floaters.push(makeFloater(s.x, FIELD.floorY - 14, 'COMBO LOST', '#ff5d73'));
        events |= EVENT_DROP;
      }
      world.combo = 0;
      world.multiplier = 1;
      world.particles.push(...burst(s.x, FIELD.floorY, '#5a639a', 5, 90));
      world.shards.splice(i, 1);
    }
  }

  // --- mines: fall, hit the skiff or fizzle on the floor ---
  for (let i = world.mines.length - 1; i >= 0; i--) {
    const m = world.mines[i];
    m.angle += m.spin * dt;
    m.blink += dt;
    m.y += m.vy * dt;
    m.x += m.vx * dt;
    if (m.x < m.size) { m.x = m.size; m.vx = Math.abs(m.vx); }
    if (m.x > FIELD.width - m.size) { m.x = FIELD.width - m.size; m.vx = -Math.abs(m.vx); }
    const dx = m.x - skiff.x;
    const dy = m.y - skiff.y;
    const hitR = m.size + SKIFF.width / 2 - 14;
    if (dx * dx + dy * dy < hitR * hitR && skiff.invulnerable <= 0) {
      world.mines.splice(i, 1);
      if (world.shield) {
        world.shield = false;
        world.skiff.invulnerable = 1.2;
        world.particles.push(...burst(m.x, m.y, '#7dffb0', 20, 220));
        events |= EVENT_SHIELD_SAVE;
      } else {
        events |= loseLife(world);
      }
      continue;
    }
    if (m.y > FIELD.floorY + 10) {
      world.particles.push(...burst(m.x, FIELD.floorY, '#ff4d5e', 6, 110));
      world.mines.splice(i, 1);
    }
  }

  // --- power-ups: fall into the net ---
  for (let i = world.powers.length - 1; i >= 0; i--) {
    const p = world.powers[i];
    p.t += dt;
    p.y += p.vy * dt;
    if (hitsRect(p, net)) {
      if (p.power === POWER_MAGNET) world.magnetTimer = POWERUP.magnetSeconds;
      else world.shield = true;
      world.particles.push(...burst(p.x, p.y, '#7dffb0', 12, 160));
      world.floaters.push(makeFloater(p.x, p.y - 12, p.power === POWER_MAGNET ? 'MAGNET!' : 'SHIELD!', '#7dffb0'));
      world.powers.splice(i, 1);
      events |= EVENT_POWER;
      continue;
    }
    if (p.y > FIELD.floorY + 10) world.powers.splice(i, 1);
  }

  // --- particles and floaters decay ---
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const p = world.particles[i];
    p.life -= dt;
    if (p.life <= 0) { world.particles.splice(i, 1); continue; }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 320 * dt;
  }
  for (let i = world.floaters.length - 1; i >= 0; i--) {
    const f = world.floaters[i];
    f.life -= dt;
    f.y -= 34 * dt;
    if (f.life <= 0) world.floaters.splice(i, 1);
  }

  // --- wave clear: quota spawned and the sky is empty ---
  if (
    world.intermission <= 0 &&
    world.spawnedThisWave >= waveQuota(world) &&
    world.shards.length === 0 &&
    world.mines.length === 0
  ) {
    const bonus = WAVE.clearBonus + (world.wave - 1) * 50;
    world.score += bonus;
    world.credits += bonus;
    world.intermission = 2.6;
    world.waveClearShown = bonus;
    world.floaters.push(makeFloater(FIELD.width / 2, 200, `WAVE ${world.wave} CLEAR  +${bonus}`, '#ffe14d'));
    events |= EVENT_WAVE_CLEAR;
  }

  return events;
}

/** Force the game-over state through the normal path (used by the screenshot scene). */
export function forceGameOver(world, score, wave, shardsCaught, bestCombo, minesDestroyed) {
  world.score = score;
  world.wave = wave;
  world.shardsCaught = shardsCaught;
  world.bestCombo = bestCombo;
  world.minesDestroyed = minesDestroyed;
  world.lives = 0;
  world.over = true;
  return EVENT_OVER;
}

export function accuracy(world) {
  if (world.shotsFired === 0) return 0;
  return Math.round((world.shotsHit / world.shotsFired) * 100);
}

export { SHARD };
export const WAVE_QUOTA = waveQuota;
