// Entry point: wires the canvas, input, sound, match and renderer into a
// fixed-timestep game loop, plus the deterministic ?shot= scenes.
import { VIEW_W, VIEW_H } from './config.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { createMatch, stepMatch, placeKickoff, switchHighlight } from './world.js';
import { decideMoves } from './ai.js';
import { drawGame } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 1);
const shot = params.get('shot');

const state = createMatch(seed);
const input = new Input(canvas);
const sounds = new SoundBank();
placeKickoff(state, 'garuda');

let paused = false;
let last = performance.now();
let acc = 0;
const STEP = 1 / 60;

// A shot scene renders once and stops: the screenshot tool waits for
// window.__shotReady, then captures the frame.
if (shot) {
  applyShot(state, shot);
  drawGame(ctx, state);
} else {
  requestAnimationFrame(frame);
}

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;

  // One-shot keys: mute, pause, restart, kick off from the title screen.
  if (input.isDown('m')) {
    sounds.toggleMute();
    input.keys.delete('m');
  }
  if (input.isDown('p') && state.phase === 'play') {
    paused = !paused;
    input.keys.delete('p');
  }
  if (input.isDown('r')) {
    restart();
    input.keys.delete('r');
  }
  if (state.phase === 'title' && input.consumeStart()) {
    sounds.ensure();
    state.phase = 'play';
    sounds.whistle(1);
  }
  if (state.phase === 'fulltime' && input.consumeStart()) {
    restart();
  }

  if (!paused && state.phase !== 'title') {
    acc += dt;
    while (acc >= STEP) {
      acc -= STEP;
      // Stash the one-shot actions first, then step: a press is never
      // consumed before the step that reads it.
      const pendingPass = input.consumePass();
      const pendingShoot = input.consumeShoot();
      const click = input.consumeClickPass()
        ? { x: input.mouse.x, y: input.mouse.y }
        : null;
      stepMatch(
        state,
        input.moveVector(),
        input.isDown('l'),
        pendingPass,
        pendingShoot,
        click,
        { decideMoves },
        sounds,
        STEP,
      );
    }
  }

  drawGame(ctx, state);
  requestAnimationFrame(frame);
}

function restart() {
  const fresh = createMatch(seed);
  Object.assign(state, fresh);
  placeKickoff(state, 'garuda');
  state.phase = 'play';
  switchHighlight(state);
  sounds.whistle(1);
}
