// The game's rules and state, with no drawing and no browser in it: the player's ship,
// bullets, four enemy kinds, waves, power-ups, combos and particles. step() advances one
// fixed step and returns what happened as bit flags, so the caller can react without the
// world knowing about screens or sound. Nothing here allocates after createWorld returns.
import { BULLET, COMBO, ENEMY, FIELD, LIVES, MAX_LIVES, PLAYER, POWERUP, STEP, WAVE } from './config.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_KILL = 4;
export const EVENT_WAVE = 8;
export const EVENT_POWERUP = 16;

export const KIND_DRIFTER = 'drifter';
export const KIND_WEAVER = 'weaver';
export const KIND_KAMIKAZE = 'kamikaze';
export const KIND_TANK = 'tank';

const KINDS = [KIND_DRIFTER, KIND_WEAVER, KIND_KAMIKAZE, KIND_TANK];

/** Enemies in a wave: 8 in wave 1, +2 each wave after. */
function waveSize(wave) {
  return 6 + 2 * wave;
}

function pickKind(random, wave) {
  const available = KINDS.filter((kind) => ENEMY[kind].firstWave <= wave);
  // Tanks stay rare: one in eight picks at most.
  const kind = available[Math.floor(random() * available.length)];
  return kind;
}

export function createWorld(random) {
  const state = {
    time: 0,
    score: 0,
    lives: LIVES,
    wave: 1,
    kills: 0,
    combo: 0,
    comboMult: 1,
    comboTimer: 0,
    player: { x: FIELD.width / 2 - PLAYER.width / 2, y: FIELD.height - 90, invuln: 0, fireTimer: 0 },
    spread: 0,
    rapid: 0,
    shield: 0,
    bullets: [],
    enemyBullets: [],
    enemies: [],
    powerups: [],
    particles: [],
    stars: [],
    waveRemaining: 0,
    spawnTimer: 0,
    banner: '',
    bannerTimer: 0,
    over: false,
  };

  for (let i = 0; i < 90; i += 1) {
    state.stars.push({
      x: random() * FIELD.width,
      y: random() * FIELD.height,
      size: 1 + random() * 2,
      speed: 12 + random() * 40,
      twinkle: random() * Math.PI * 2,
    });
  }

  function spawnEnemy(kind) {
    const def = ENEMY[kind];
    const speedScale = 1 + (state.wave - 1) * 0.06;
    state.enemies.push({
      kind,
      x: 40 + random() * (FIELD.width - 80),
      y: -40,
      hp: def.hp,
      radius: def.radius,
      speed: def.speed * speedScale * (0.9 + random() * 0.2),
      phase: random() * Math.PI * 2,
      shootTimer: 1 + random() * BULLET.enemyInterval,
      vx: 0,
      vy: 0,
      flash: 0,
    });
  }

  function startWave(wave) {
    state.wave = wave;
    state.waveRemaining = waveSize(wave);
    state.spawnTimer = 0.6;
    state.banner = `WAVE ${wave}`;
    state.bannerTimer = 1.6;
  }

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const angle = random() * Math.PI * 2;
      const v = speed * (0.3 + random() * 0.7);
      state.particles.push({ x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v, life: 0.4 + random() * 0.4, max: 0.8, color, size: 2 + random() * 3 });
    }
  }

  function dropPowerup(x, y) {
    if (random() > POWERUP.dropChance) return;
    const roll = random();
    let kind = 'spread';
    if (roll < POWERUP.lifeChance && state.lives < MAX_LIVES) kind = 'life';
    else if (roll < 0.4) kind = 'rapid';
    else if (roll < 0.7) kind = 'shield';
    state.powerups.push({ kind, x, y, vy: POWERUP.fallSpeed });
  }

  function killEnemy(index) {
    const enemy = state.enemies[index];
    const def = ENEMY[enemy.kind];
    state.kills += 1;
    state.combo += 1;
    state.comboTimer = COMBO.window;
    state.comboMult = Math.min(1 + Math.floor(state.combo / 3), COMBO.max);
    state.score += def.score * state.comboMult;
    burst(enemy.x, enemy.y, defColor(enemy.kind), enemy.kind === KIND_TANK ? 26 : 14, 260);
    dropPowerup(enemy.x, enemy.y);
    state.enemies.splice(index, 1);
    return EVENT_KILL;
  }

  function defColor(kind) {
    return { drifter: '#ff5da2', weaver: '#ff9f1c', kamikaze: '#ff3b30', tank: '#b967ff' }[kind];
  }

  function hitPlayer() {
    if (state.shield > 0) {
      state.shield = 0;
      burst(state.player.x + PLAYER.width / 2, state.player.y + PLAYER.height / 2, '#7dff6a', 18, 240);
      return EVENT_HIT;
    }
    state.lives -= 1;
    state.combo = 0;
    state.comboMult = 1;
    state.comboTimer = 0;
    state.player.invuln = PLAYER.invulnerable;
    state.enemyBullets.length = 0;
    burst(state.player.x + PLAYER.width / 2, state.player.y + PLAYER.height / 2, '#37f6ff', 30, 320);
    if (state.lives <= 0) {
      state.over = true;
      return EVENT_HIT | EVENT_OVER;
    }
    return EVENT_HIT;
  }

  function reset() {
    state.time = 0;
    state.score = 0;
    state.lives = LIVES;
    state.kills = 0;
    state.combo = 0;
    state.comboMult = 1;
    state.comboTimer = 0;
    state.player.x = FIELD.width / 2 - PLAYER.width / 2;
    state.player.y = FIELD.height - 90;
    state.player.invuln = 0;
    state.player.fireTimer = 0;
    state.spread = 0;
    state.rapid = 0;
    state.shield = 0;
    state.bullets.length = 0;
    state.enemyBullets.length = 0;
    state.enemies.length = 0;
    state.powerups.length = 0;
    state.particles.length = 0;
    state.over = false;
    startWave(1);
  }

  /**
   * Advance one fixed step. `steer` is {x, y} in -1..1, `firing` holds the trigger.
   * In demo mode the ship drifts and fires on its own and never dies.
   */
  function step(dt, steer, firing, demo) {
    let events = 0;
    state.time += dt;

    for (const star of state.stars) {
      star.y += star.speed * dt;
      star.twinkle += dt * 3;
      if (star.y > FIELD.height) {
        star.y = -4;
        star.x = random() * FIELD.width;
      }
    }
    if (state.bannerTimer > 0) state.bannerTimer -= dt;
    if (state.spread > 0) state.spread -= dt;
    if (state.rapid > 0) state.rapid -= dt;
    if (state.shield > 0) state.shield -= dt;
    if (state.player.invuln > 0) state.player.invuln -= dt;
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) {
        state.combo = 0;
        state.comboMult = 1;
      }
    }

    const p = state.player;
    p.x = Math.min(FIELD.width - PLAYER.width, Math.max(0, p.x + steer.x * PLAYER.speed * dt));
    p.y = Math.min(FIELD.height - PLAYER.height, Math.max(PLAYER.minY, p.y + steer.y * PLAYER.speed * dt));

    p.fireTimer -= dt;
    if ((firing || demo) && p.fireTimer <= 0) {
      const cx = p.x + PLAYER.width / 2;
      const top = p.y - 6;
      state.bullets.push({ x: cx, y: top, vx: 0, vy: -PLAYER.bulletSpeed });
      if (state.spread > 0) {
        state.bullets.push({ x: cx - 14, y: top + 6, vx: -140, vy: -PLAYER.bulletSpeed * 0.94 });
        state.bullets.push({ x: cx + 14, y: top + 6, vx: 140, vy: -PLAYER.bulletSpeed * 0.94 });
      }
      p.fireTimer = state.rapid > 0 ? PLAYER.rapidFireInterval : PLAYER.fireInterval;
    }

    // Spawn the wave's formation over time, never more than the cap at once.
    if (state.waveRemaining > 0) {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0 && state.enemies.length < WAVE.maxActive) {
        spawnEnemy(pickKind(random, state.wave));
        state.waveRemaining -= 1;
        state.spawnTimer = Math.max(0.3, WAVE.spawnInterval - state.wave * 0.04);
      }
    } else if (state.enemies.length === 0 && !state.over) {
      state.score += WAVE.clearBonus;
      events |= EVENT_WAVE;
      startWave(state.wave + 1);
    }

    const px = p.x + PLAYER.width / 2;
    const py = p.y + PLAYER.height / 2;

    for (let i = state.enemies.length - 1; i >= 0; i -= 1) {
      const e = state.enemies[i];
      const def = ENEMY[e.kind];
      e.flash = Math.max(0, e.flash - dt * 6);
      if (e.kind === KIND_DRIFTER) {
        e.y += e.speed * dt;
      } else if (e.kind === KIND_WEAVER) {
        e.y += e.speed * dt;
        e.x += Math.sin(state.time * 3 + e.phase) * 170 * dt;
      } else if (e.kind === KIND_KAMIKAZE) {
        const dx = px - e.x;
        const dy = py - e.y;
        const d = Math.hypot(dx, dy) || 1;
        e.vx += (dx / d) * 420 * dt;
        e.vy += (dy / d) * 420 * dt;
        const sp = Math.hypot(e.vx, e.vy) || 1;
        const cap = e.speed * 1.4;
        e.vx = (e.vx / sp) * Math.min(sp, cap);
        e.vy = (e.vy / sp) * Math.min(sp, cap);
        e.x += e.vx * dt;
        e.y += e.vy * dt + e.speed * 0.4 * dt;
      } else {
        e.y += e.speed * dt;
        e.shootTimer -= dt;
        if (e.shootTimer <= 0 && e.y > 0 && e.y < FIELD.height * 0.6) {
          e.shootTimer = BULLET.enemyInterval * (0.8 + random() * 0.5);
          const dx = px - e.x;
          const dy = py - e.y;
          const d = Math.hypot(dx, dy) || 1;
          state.enemyBullets.push({ x: e.x, y: e.y + e.radius, vx: (dx / d) * BULLET.enemySpeed, vy: (dy / d) * BULLET.enemySpeed });
        }
      }
      if (e.y > FIELD.height + 60 || e.x < -80 || e.x > FIELD.width + 80) {
        state.enemies.splice(i, 1);
      }
    }

    for (let i = state.bullets.length - 1; i >= 0; i -= 1) {
      const b = state.bullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y < -20 || b.x < -10 || b.x > FIELD.width + 10) {
        state.bullets.splice(i, 1);
        continue;
      }
      for (let j = state.enemies.length - 1; j >= 0; j -= 1) {
        const e = state.enemies[j];
        const dx = b.x - e.x;
        const dy = b.y - e.y;
        if (dx * dx + dy * dy < (e.radius + 6) * (e.radius + 6)) {
          state.bullets.splice(i, 1);
          e.hp -= 1;
          e.flash = 1;
          if (e.hp <= 0) events |= killEnemy(j);
          break;
        }
      }
    }

    for (let i = state.enemyBullets.length - 1; i >= 0; i -= 1) {
      const b = state.enemyBullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y > FIELD.height + 10 || b.x < -10 || b.x > FIELD.width + 10) {
        state.enemyBullets.splice(i, 1);
        continue;
      }
      if (p.invuln <= 0 && !demo) {
        const dx = b.x - px;
        const dy = b.y - py;
        if (dx * dx + dy * dy < 22 * 22) {
          state.enemyBullets.splice(i, 1);
          events |= hitPlayer();
          if (state.over) return events;
        }
      }
    }

    for (let i = state.enemies.length - 1; i >= 0; i -= 1) {
      const e = state.enemies[i];
      const dx = e.x - px;
      const dy = e.y - py;
      if (dx * dx + dy * dy < (e.radius + 20) * (e.radius + 20)) {
        events |= killEnemy(i);
        if (p.invuln <= 0 && !demo) {
          events |= hitPlayer();
          if (state.over) return events;
        }
      }
    }

    for (let i = state.powerups.length - 1; i >= 0; i -= 1) {
      const u = state.powerups[i];
      u.y += u.vy * dt;
      if (u.y > FIELD.height + 20) {
        state.powerups.splice(i, 1);
        continue;
      }
      if (Math.abs(u.x - px) < 34 && Math.abs(u.y - py) < 34) {
        if (u.kind === 'spread') state.spread = POWERUP.spreadSeconds;
        else if (u.kind === 'rapid') state.rapid = POWERUP.rapidSeconds;
        else if (u.kind === 'shield') state.shield = POWERUP.shieldSeconds;
        else if (u.kind === 'life') state.lives = Math.min(MAX_LIVES, state.lives + 1);
        state.score += 25;
        burst(u.x, u.y, '#ffffff', 10, 180);
        state.powerups.splice(i, 1);
        events |= EVENT_POWERUP;
      }
    }

    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const pt = state.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }

    return events;
  }

  reset();
  return {
    state,
    step,
    reset,
    /** Test hooks: force a player hit, and force the wave-clear transition. */
    debugDamage() {
      return hitPlayer();
    },
    debugClearWave() {
      state.waveRemaining = 0;
      state.enemies.length = 0;
    },
  };
}
