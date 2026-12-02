// The things that fall, fly and burst: shards, mines, harpoon bolts, power-ups and particles.
// Plain objects in arrays; the world owns the lists, this file only builds and moves them.

import { FIELD, MINE, POWERUP, SHARD } from './config.js';
import { randInt } from './random.js';

export const KIND_SHARD = 'shard';
export const KIND_MINE = 'mine';
export const KIND_BOLT = 'bolt';
export const KIND_POWER = 'power';
export const KIND_PARTICLE = 'particle';

export const POWER_MAGNET = 'magnet';
export const POWER_SHIELD = 'shield';

function fallSpeed(random, min, max, waveBoost) {
  return (min + random() * (max - min)) * waveBoost;
}

export function makeShard(random, wave, waveBoost) {
  const roll = random();
  const kind = roll < 0.06 ? 'gold' : roll < 0.28 ? 'big' : 'small';
  const spec = SHARD[kind];
  const drift = kind === 'gold' ? (random() - 0.5) * 90 : (random() - 0.5) * 36;
  return {
    kind: KIND_SHARD,
    shardKind: kind,
    x: randInt(random, 24, FIELD.width - 24),
    y: -30 - random() * 60,
    vx: drift,
    vy: fallSpeed(random, spec.fallMin, spec.fallMax, waveBoost),
    size: spec.size,
    points: spec.points,
    color: spec.color,
    spin: (random() - 0.5) * 3.2,
    angle: random() * Math.PI * 2,
    t: random() * 10,
  };
}

export function makeMine(random, waveBoost) {
  return {
    kind: KIND_MINE,
    x: randInt(random, 30, FIELD.width - 30),
    y: -30 - random() * 80,
    vx: (random() - 0.5) * 44,
    vy: fallSpeed(random, MINE.fallMin, MINE.fallMax, waveBoost),
    size: MINE.size,
    points: MINE.points,
    spin: (random() - 0.5) * 1.6,
    angle: random() * Math.PI * 2,
    blink: random() * 10,
  };
}

export function makeBolt(x, y) {
  return { kind: KIND_BOLT, x, y, vx: 0, vy: -780, width: 5, height: 18 };
}

export function makePowerup(random, x, y) {
  return {
    kind: KIND_POWER,
    power: random() < 0.5 ? POWER_MAGNET : POWER_SHIELD,
    x,
    y,
    vx: 0,
    vy: POWERUP.fallSpeed,
    size: 16,
    t: 0,
  };
}

export function makeParticle(x, y, color, speed, life, size) {
  const a = Math.random() * Math.PI * 2;
  const s = speed * (0.4 + Math.random() * 0.8);
  return {
    kind: KIND_PARTICLE,
    x, y,
    vx: Math.cos(a) * s,
    vy: Math.sin(a) * s - 40,
    color,
    life,
    maxLife: life,
    size: size || 3,
  };
}

/** A burst of sparks at a point; returns the particles to add. */
export function burst(x, y, color, count, speed) {
  const out = [];
  for (let i = 0; i < count; i++) out.push(makeParticle(x, y, color, speed, 0.45 + Math.random() * 0.4));
  return out;
}

/** A short-lived floating "+25" style label. */
export function makeFloater(x, y, text, color) {
  return { x, y, text, color, life: 0.9, maxLife: 0.9 };
}
