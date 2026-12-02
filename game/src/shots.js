// The screenshot scenes behind ?shot=title|play|storm|over. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a simple autopilot that
// chases the lowest shard and fires at mines above the skiff, so the frame is what a short
// game really looks like and the same seed always gives the same frame. The over scene stages
// the game-over screen through the world's own forceGameOver path.

import { FIELD, STEP } from './config.js';
import { makeShard } from './entities.js';
import { createWorld, forceGameOver, stepWorld } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const PLAY_SECONDS = 32;
const STORM_SECONDS = 46;

/**
 * One autopilot step: steer toward the lowest shard's x, fire when a mine hangs above us.
 * lookahead seconds of fall time are what the pilot can see; a short one plays badly.
 */
function autopilot(world) {
  let target = null;
  let lowest = -Infinity;
  for (const s of world.shards) {
    if (s.y > lowest && s.y < FIELD.floorY - 40) {
      lowest = s.y;
      target = s.x;
    }
  }
  let fire = false;
  for (const m of world.mines) {
    if (Math.abs(m.x - world.skiff.x) < 46 && m.y < world.skiff.y - 40) fire = true;
  }
  const steer = target === null ? 0 : Math.abs(target - world.skiff.x) < 6 ? 0 : target > world.skiff.x ? 1 : -1;
  return { steer, target, fire };
}

function simulate(world, seconds, fireAtMines) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i++) {
    const { steer, fire } = autopilot(world);
    stepWorld(world, steer, null, fireAtMines && fire, STEP);
    if (world.over) break;
  }
  return world;
}

export function stageShot(kind, random) {
  if (kind === 'title') {
    const world = createWorld(random);
    // A few shards drifting behind the title for depth.
    for (let i = 0; i < 7; i++) {
      const shard = makeShard(random, 1, 1);
      shard.y = 60 + random() * 320;
      world.shards.push(shard);
    }
    world.time = 3.2;
    return { world, screen: SCREEN_TITLE };
  }
  if (kind === 'over') {
    const world = createWorld(random);
    simulate(world, 6, true);
    forceGameOver(world, 12480, 7, 214, 18, 31);
    world.time = 6;
    return { world, screen: SCREEN_OVER };
  }
  if (kind === 'storm') {
    const world = createWorld(random);
    world.wave = 5;
    world.score = 4860;
    world.credits = 4860;
    world.combo = 12;
    world.multiplier = 3;
    world.shardsCaught = 96;
    simulate(world, STORM_SECONDS, true);
    return { world, screen: SCREEN_PLAY };
  }
  // play: a lively mid-wave frame with a combo running.
  const world = createWorld(random);
  simulate(world, PLAY_SECONDS, true);
  return { world, screen: SCREEN_PLAY };
}
