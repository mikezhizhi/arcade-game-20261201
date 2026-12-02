// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there. The
// game moves between four screens: title, play, paused and game over.
//
// ?seed=N fixes the falling pattern. ?shot=title|play|storm|over (with &seed=N) stages that
// scene instead of running the loop, paints it once and sets window.__shotReady for a
// screenshot.

import { BEST_KEY, LIVES, STEP } from './config.js';
import { createRandom } from './random.js';
import {
  EVENT_CATCH, EVENT_GOLD, EVENT_HIT, EVENT_MINE_DOWN, EVENT_OVER, EVENT_POWER,
  EVENT_SHIELD_SAVE, EVENT_SHOOT, EVENT_WAVE_CLEAR, createWorld, stepWorld,
} from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createAudio } from './audio.js';
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, createRenderer } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const input = createInput(canvas);
const audio = createAudio();
const renderer = createRenderer(canvas);

function loadBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    /* best score is decoration; storage may be unavailable */
  }
}

let best = loadBest();
let world = createWorld(createRandom(seed));
let screen = SCREEN_TITLE;
let accumulator = 0;
let lastTime = 0;
let musicBeat = 0;

function startGame() {
  world = createWorld(createRandom(Math.floor(Math.random() * 4294967296)));
  screen = SCREEN_PLAY;
  audio.unlock();
}

function handleEvents(events) {
  if (events & EVENT_CATCH) audio.pickup(world.combo);
  if (events & EVENT_GOLD) audio.gold();
  if (events & EVENT_SHOOT) audio.fire();
  if (events & EVENT_MINE_DOWN) audio.mineDown();
  if (events & EVENT_HIT) audio.hit();
  if (events & EVENT_POWER) audio.power();
  if (events & EVENT_SHIELD_SAVE) audio.power();
  if (events & EVENT_WAVE_CLEAR) audio.waveClear();
  if (events & EVENT_OVER) {
    audio.gameOver();
    if (world.score > best) {
      best = world.score;
      saveBest(best);
    }
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(MAX_FRAME, (now - lastTime) / 1000 || 0);
  lastTime = now;
  const actions = input.takeActions();
  if (actions & ACTION_MUTE) audio.setMuted(!audio.isMuted());
  if (actions & ACTION_CONFIRM) audio.unlock();

  if (screen === SCREEN_TITLE) {
    world.time += dt;
    if (actions & ACTION_CONFIRM) startGame();
  } else if (screen === SCREEN_PLAY) {
    if (actions & ACTION_PAUSE) {
      screen = SCREEN_PAUSED;
    } else {
      accumulator += dt;
      while (accumulator >= STEP) {
        accumulator -= STEP;
        const events = stepWorld(world, input.steer(), input.targetX(), input.fireHeld(), STEP);
        handleEvents(events);
        if (world.over) screen = SCREEN_OVER;
      }
      musicBeat += dt;
      if (musicBeat > 0.42) {
        musicBeat = 0;
        audio.musicStep();
      }
    }
  } else if (screen === SCREEN_PAUSED) {
    if (actions & ACTION_PAUSE) screen = SCREEN_PLAY;
    if (actions & ACTION_RESTART) startGame();
  } else if (screen === SCREEN_OVER) {
    world.time += dt;
    if (actions & ACTION_RESTART || actions & ACTION_CONFIRM) startGame();
  }
  renderer.render(world, screen, best);
}

// Screenshot mode: stage one fixed scene, paint it once, flag readiness, never loop.
if (shot) {
  const staged = stageShot(shot, createRandom(seed));
  world = staged.world;
  screen = staged.screen;
  renderer.render(world, screen, best);
  window.__shotReady = true;
} else {
  requestAnimationFrame((now) => {
    lastTime = now;
    requestAnimationFrame(frame);
  });
}
