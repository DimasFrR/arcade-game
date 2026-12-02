// Drawing only: the world's state and the current screen in, pixels out. The 1280x720 playfield
// is scaled to fit the window and centred, the margin filled with the backdrop colour. Neon
// vector shapes, canvas text for the HUD and the panels. Text that holds a number is rebuilt
// only when the number changes, so a frame allocates nothing.
import { FIELD, FONT, PALETTE, PLAYER } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const POWERUP_LETTER = { spread: 'S', rapid: 'R', shield: 'H', life: '+' };
const POWERUP_COLOR = {
  spread: PALETTE.powerSpread,
  rapid: PALETTE.powerRapid,
  shield: PALETTE.powerShield,
  life: PALETTE.powerLife,
};

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    scale = Math.min(w / FIELD.width, h / FIELD.height) * dpr;
    offsetX = (canvas.width - FIELD.width * scale) / 2;
    offsetY = (canvas.height - FIELD.height * scale) / 2;
  }
  window.addEventListener('resize', resize);
  resize();

  function panel(x, y, w, h) {
    ctx.fillStyle = 'rgba(20, 8, 43, 0.92)';
    ctx.strokeStyle = '#3d2a7a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 14);
    ctx.fill();
    ctx.stroke();
  }

  function drawBackground(state) {
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const neb1 = ctx.createRadialGradient(300, 140, 20, 300, 140, 420);
    neb1.addColorStop(0, 'rgba(120, 40, 180, 0.35)');
    neb1.addColorStop(1, 'rgba(120, 40, 180, 0)');
    ctx.fillStyle = neb1;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const neb2 = ctx.createRadialGradient(1050, 560, 20, 1050, 560, 460);
    neb2.addColorStop(0, 'rgba(20, 90, 180, 0.30)');
    neb2.addColorStop(1, 'rgba(20, 90, 180, 0)');
    ctx.fillStyle = neb2;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.strokeStyle = 'rgba(29, 20, 64, 0.9)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= FIELD.width; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, FIELD.height);
      ctx.stroke();
    }
    for (let y = 0; y <= FIELD.height; y += 80) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(FIELD.width, y);
      ctx.stroke();
    }
    for (const star of state.stars) {
      const a = 0.35 + 0.65 * Math.abs(Math.sin(star.twinkle));
      ctx.globalAlpha = a;
      ctx.fillStyle = PALETTE.star;
      ctx.fillRect(star.x, star.y, star.size, star.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawPlayer(state) {
    const p = state.player;
    if (p.invuln > 0 && Math.floor(state.time * 12) % 2 === 0) return;
    const cx = p.x + PLAYER.width / 2;
    const cy = p.y + PLAYER.height / 2;
    ctx.save();
    ctx.shadowColor = PALETTE.playerGlow;
    ctx.shadowBlur = 18;
    ctx.fillStyle = PALETTE.player;
    ctx.beginPath();
    ctx.moveTo(cx, p.y);
    ctx.lineTo(p.x + PLAYER.width, p.y + PLAYER.height);
    ctx.lineTo(cx + 8, p.y + PLAYER.height - 8);
    ctx.lineTo(cx - 8, p.y + PLAYER.height - 8);
    ctx.lineTo(p.x, p.y + PLAYER.height);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#e8feff';
    ctx.beginPath();
    ctx.moveTo(cx, p.y + 8);
    ctx.lineTo(cx + 6, p.y + 20);
    ctx.lineTo(cx - 6, p.y + 20);
    ctx.closePath();
    ctx.fill();
    // Engine flame.
    const flame = 10 + Math.sin(state.time * 30) * 4;
    ctx.fillStyle = '#ff9f1c';
    ctx.beginPath();
    ctx.moveTo(cx - 6, p.y + PLAYER.height);
    ctx.lineTo(cx + 6, p.y + PLAYER.height);
    ctx.lineTo(cx, p.y + PLAYER.height + flame);
    ctx.closePath();
    ctx.fill();
    if (state.shield > 0) {
      ctx.strokeStyle = 'rgba(125, 255, 106, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, 36 + Math.sin(state.time * 6) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawEnemy(e) {
    const color = { drifter: PALETTE.drifter, weaver: PALETTE.weaver, kamikaze: PALETTE.kamikaze, tank: PALETTE.tank }[e.kind];
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.shadowColor = color;
    ctx.shadowBlur = 14;
    ctx.fillStyle = e.flash > 0 ? '#ffffff' : color;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    if (e.kind === 'drifter') {
      ctx.beginPath();
      ctx.moveTo(0, -e.radius);
      ctx.lineTo(e.radius, 0);
      ctx.lineTo(0, e.radius);
      ctx.lineTo(-e.radius, 0);
      ctx.closePath();
      ctx.fill();
    } else if (e.kind === 'weaver') {
      ctx.beginPath();
      ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2a0a1e';
      ctx.beginPath();
      ctx.arc(0, 0, e.radius * 0.45, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.kind === 'kamikaze') {
      ctx.rotate(Math.atan2(0, 1) + Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, e.radius);
      ctx.lineTo(e.radius * 0.9, -e.radius * 0.8);
      ctx.lineTo(-e.radius * 0.9, -e.radius * 0.8);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      for (let i = 0; i < 6; i += 1) {
        const a = (Math.PI / 3) * i + Math.PI / 6;
        const px = Math.cos(a) * e.radius;
        const py = Math.sin(a) * e.radius;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < e.hp; i += 1) {
        ctx.beginPath();
        ctx.arc(-8 + i * 8, 0, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawBullets(state) {
    ctx.save();
    ctx.shadowColor = PALETTE.bullet;
    ctx.shadowBlur = 10;
    ctx.fillStyle = PALETTE.bullet;
    for (const b of state.bullets) {
      ctx.beginPath();
      ctx.roundRect(b.x - 3, b.y - 12, 6, 16, 3);
      ctx.fill();
    }
    ctx.shadowColor = PALETTE.enemyBullet;
    ctx.fillStyle = PALETTE.enemyBullet;
    for (const b of state.enemyBullets) {
      ctx.beginPath();
      ctx.arc(b.x, b.y, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawPowerups(state) {
    for (const u of state.powerups) {
      ctx.save();
      ctx.shadowColor = POWERUP_COLOR[u.kind];
      ctx.shadowBlur = 12;
      ctx.fillStyle = 'rgba(20, 8, 43, 0.95)';
      ctx.strokeStyle = POWERUP_COLOR[u.kind];
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(u.x, u.y, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = POWERUP_COLOR[u.kind];
      ctx.font = `bold 18px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(POWERUP_LETTER[u.kind], u.x, u.y + 1);
      ctx.restore();
    }
  }

  function drawParticles(state) {
    for (const pt of state.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.max);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawShipIcon(x, y, size) {
    ctx.fillStyle = PALETTE.player;
    ctx.beginPath();
    ctx.moveTo(x + size / 2, y);
    ctx.lineTo(x + size, y + size);
    ctx.lineTo(x, y + size);
    ctx.closePath();
    ctx.fill();
  }

  function drawHUD(state, best) {
    ctx.textBaseline = 'alphabetic';
    // Wave, top left.
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 15px ${FONT}`;
    ctx.fillText('WAVE', 24, 30);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 30px ${FONT}`;
    ctx.fillText(String(state.wave), 24, 62);
    // Score, top centre.
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 15px ${FONT}`;
    ctx.fillText('SCORE', FIELD.width / 2, 30);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 34px ${FONT}`;
    ctx.fillText(String(state.score).padStart(6, '0'), FIELD.width / 2, 64);
    if (state.comboMult > 1) {
      ctx.fillStyle = '#ffe95e';
      ctx.font = `bold 18px ${FONT}`;
      ctx.fillText(`COMBO x${state.comboMult}`, FIELD.width / 2, 90);
      ctx.fillStyle = 'rgba(255, 233, 94, 0.35)';
      ctx.fillRect(FIELD.width / 2 - 60, 96, 120 * Math.max(0, state.comboTimer / 2.5), 4);
    }
    // Lives, top right as ship icons.
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 15px ${FONT}`;
    ctx.fillText('LIVES', FIELD.width - 24, 30);
    for (let i = 0; i < Math.max(state.lives, 0); i += 1) {
      drawShipIcon(FIELD.width - 24 - (i + 1) * 30, 42, 22);
    }
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 14px ${FONT}`;
    ctx.fillText(`BEST ${Math.max(best, state.score)}`, FIELD.width - 24, 96);
    // Active power-up timers, bottom left.
    let ty = FIELD.height - 24;
    ctx.textAlign = 'left';
    ctx.font = `bold 15px ${FONT}`;
    if (state.spread > 0) {
      ctx.fillStyle = PALETTE.powerSpread;
      ctx.fillText(`SPREAD ${Math.ceil(state.spread)}s`, 24, ty);
      ty -= 22;
    }
    if (state.rapid > 0) {
      ctx.fillStyle = PALETTE.powerRapid;
      ctx.fillText(`RAPID ${Math.ceil(state.rapid)}s`, 24, ty);
      ty -= 22;
    }
    if (state.shield > 0) {
      ctx.fillStyle = PALETTE.powerShield;
      ctx.fillText(`SHIELD ${Math.ceil(state.shield)}s`, 24, ty);
    }
    // Wave banner.
    if (state.bannerTimer > 0) {
      ctx.globalAlpha = Math.min(1, state.bannerTimer);
      ctx.textAlign = 'center';
      ctx.fillStyle = PALETTE.text;
      ctx.font = `bold 52px ${FONT}`;
      ctx.shadowColor = PALETTE.playerGlow;
      ctx.shadowBlur = 24;
      ctx.fillText(state.banner, FIELD.width / 2, FIELD.height / 2 - 60);
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
    }
  }

  function drawTitle(state, best) {
    panel(FIELD.width / 2 - 330, 150, 660, 380);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.player;
    ctx.font = `bold 64px ${FONT}`;
    ctx.shadowColor = PALETTE.playerGlow;
    ctx.shadowBlur = 28;
    ctx.fillText('NEON SURGE', FIELD.width / 2, 240);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 21px ${FONT}`;
    ctx.fillText('Blast the swarm. Chain the combo. Survive the surge.', FIELD.width / 2, 282);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `17px ${FONT}`;
    ctx.fillText('ARROWS / WASD — fly    SPACE — fire (hold)', FIELD.width / 2, 330);
    ctx.fillText('Grab S spread, R rapid, H shield, + extra life', FIELD.width / 2, 358);
    ctx.fillText('P pause    M mute', FIELD.width / 2, 386);
    ctx.fillStyle = '#ffe95e';
    ctx.font = `bold 22px ${FONT}`;
    const blink = ((state.time + 0.35) % 1) < 0.65;
    if (blink) ctx.fillText('PRESS SPACE OR CLICK TO START', FIELD.width / 2, 440);
    if (best > 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `600 17px ${FONT}`;
      ctx.fillText(`BEST SCORE ${best}`, FIELD.width / 2, 488);
    }
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(7, 3, 18, 0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(FIELD.width / 2 - 210, FIELD.height / 2 - 90, 420, 180);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 40px ${FONT}`;
    ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2 - 12);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `17px ${FONT}`;
    ctx.fillText('P or Space to resume', FIELD.width / 2, FIELD.height / 2 + 30);
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(7, 3, 18, 0.66)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(FIELD.width / 2 - 300, 170, 600, 330);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.danger;
    ctx.font = `bold 56px ${FONT}`;
    ctx.shadowColor = PALETTE.danger;
    ctx.shadowBlur = 24;
    ctx.fillText('GAME OVER', FIELD.width / 2, 252);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 16px ${FONT}`;
    ctx.fillText('FINAL SCORE', FIELD.width / 2, 300);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 52px ${FONT}`;
    ctx.fillText(String(state.score), FIELD.width / 2, 356);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `18px ${FONT}`;
    ctx.fillText(`WAVE ${state.wave}  ·  ${state.kills} SHIPS DOWN  ·  BEST ${Math.max(best, state.score)}`, FIELD.width / 2, 398);
    ctx.fillStyle = '#ffe95e';
    ctx.font = `bold 20px ${FONT}`;
    if (((state.time + 0.35) % 1) < 0.65) ctx.fillText('PRESS SPACE TO FLY AGAIN', FIELD.width / 2, 452);
  }

  return {
    draw(state, screen, best) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = PALETTE.backdrop;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
      drawBackground(state);
      if (screen !== SCREEN_TITLE) {
        for (const e of state.enemies) drawEnemy(e);
        drawBullets(state);
        drawPowerups(state);
        drawParticles(state);
        drawPlayer(state);
      } else {
        for (const e of state.enemies) drawEnemy(e);
        drawBullets(state);
        drawParticles(state);
      }
      drawHUD(state, best);
      if (screen === SCREEN_TITLE) drawTitle(state, best);
      else if (screen === SCREEN_PAUSED) drawPaused();
      else if (screen === SCREEN_OVER) drawOver(state, best);
    },
  };
}
