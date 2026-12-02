// The screenshot scenes behind ?shot=start|play|wave|end. Each one plays the real rules forward
// from a fresh world for a fixed number of steps, steered by a simple autopilot (chase the
// nearest enemy's column, sidestep enemy bullets, fire constantly), so the frame is what a
// short game really looks like and the same seed always gives the same frame.
import { FIELD, PLAYER, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const WAVE_SECONDS = 45;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;

/** Steer toward the nearest enemy's column, dodging any enemy bullet lined up on the ship. */
function autopilot(state, good) {
  const p = state.player;
  const px = p.x + PLAYER.width / 2;
  let targetX = FIELD.width / 2;
  let nearest = Infinity;
  for (const e of state.enemies) {
    if (e.y < p.y && p.y - e.y < nearest) {
      nearest = p.y - e.y;
      targetX = e.x;
    }
  }
  let x = 0;
  if (targetX > px + 10) x = 1;
  else if (targetX < px - 10) x = -1;
  if (good) {
    for (const b of state.enemyBullets) {
      if (b.y < p.y && p.y - b.y < 130 && Math.abs(b.x - px) < 46) {
        x = b.x > px ? -1 : 1;
        break;
      }
    }
    // A kamikaze (or any enemy) closing in from above: sidestep it.
    for (const e of state.enemies) {
      if (e.y < p.y && p.y - e.y < 150 && Math.abs(e.x - px) < 54) {
        x = e.x > px ? -1 : 1;
        break;
      }
    }
  }
  return { x, y: 0 };
}

function runFor(world, seconds, good, firing) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const steer = autopilot(world.state, good);
    if (world.step(STEP, steer, firing, false) & EVENT_OVER) return true;
  }
  return world.state.over;
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the best score
 * to show. Unknown names stage the title scene.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    runFor(world, PLAY_SECONDS, true, true);
    return { screen: world.state.over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'wave') {
    runFor(world, WAVE_SECONDS, true, true);
    return { screen: world.state.over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'end') {
    // A careless pilot: no firing, no dodging, so the swarm catches it.
    const steps = Math.floor(END_LIMIT_SECONDS / STEP);
    for (let i = 0; i < steps; i += 1) {
      if (world.step(STEP, { x: 0, y: 0 }, false, false) & EVENT_OVER) break;
    }
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, { x: 0, y: 0 }, true, true);
  return { screen: SCREEN_TITLE, best: 0 };
}
