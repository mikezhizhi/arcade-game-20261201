// Drawing only: the world's state and the current screen in, pixels out. The 960x600
// playfield is drawn at its own size; the page scales the canvas to the window. Flat vector
// shapes, glow through shadowBlur, canvas text for the HUD and the panels. Nothing here
// changes the world.

import { COMBO_STEP, FIELD, FONT, LIVES, PALETTE, SKIFF } from './config.js';
import { KIND_MINE, KIND_POWER, KIND_SHARD, POWER_MAGNET } from './entities.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const LIFE_SIZE = 11;

function starfield(random, count) {
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: random() * FIELD.width,
      y: random() * FIELD.height,
      r: 0.6 + random() * 1.7,
      tw: random() * Math.PI * 2,
      speed: 6 + random() * 22,
    });
  }
  return stars;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let seed = 1234567;
  let a = seed;
  const rnd = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const stars = starfield(rnd, 130);
  const farStars = starfield(rnd, 60);

  function drawBackground(time) {
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    g.addColorStop(0, PALETTE.spaceTop);
    g.addColorStop(1, PALETTE.spaceBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);

    // Distant planet and nebula wash, painted once per frame from fixed numbers.
    ctx.save();
    ctx.globalAlpha = 0.5;
    const pg = ctx.createRadialGradient(830, 92, 8, 830, 92, 74);
    pg.addColorStop(0, '#3d5a9e');
    pg.addColorStop(0.7, '#1c2a55');
    pg.addColorStop(1, 'rgba(20, 28, 66, 0)');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(830, 92, 74, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.09;
    ctx.fillStyle = '#b04dff';
    ctx.beginPath();
    ctx.ellipse(180, 150, 120, 48, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2ec8ff';
    ctx.beginPath();
    ctx.ellipse(700, 420, 130, 44, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    for (const layer of [farStars, stars]) {
      const drift = layer === farStars ? 0.35 : 1;
      for (const s of layer) {
        const y = (s.y + time * s.speed * drift) % FIELD.height;
        const alpha = 0.45 + 0.4 * Math.sin(time * 2 + s.tw);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#cdd8ff';
        ctx.beginPath();
        ctx.arc(s.x, y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    // The scrapyard floor.
    ctx.fillStyle = PALETTE.floor;
    ctx.fillRect(0, FIELD.floorY, FIELD.width, FIELD.height - FIELD.floorY);
    ctx.fillStyle = PALETTE.floorLine;
    ctx.fillRect(0, FIELD.floorY, FIELD.width, 3);
    ctx.fillStyle = 'rgba(90, 99, 154, 0.5)';
    for (let x = 24; x < FIELD.width; x += 86) {
      ctx.fillRect(x, FIELD.floorY + 18, 34, 4);
      ctx.fillRect(x + 12, FIELD.floorY + 30, 18, 4);
    }
  }

  function drawHeart(x, y, filled) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, 1);
    ctx.fillStyle = filled ? '#ff5d73' : 'rgba(255, 93, 115, 0.22)';
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.bezierCurveTo(-7, -4, -12, 2, 0, 11);
    ctx.bezierCurveTo(12, 2, 7, -4, 0, 4);
    ctx.fill();
    ctx.restore();
  }

  function drawSkiff(world) {
    const s = world.skiff;
    ctx.save();
    ctx.translate(s.x, s.y);
    if (s.invulnerable > 0 && Math.floor(world.time * 12) % 2 === 0) ctx.globalAlpha = 0.35;
    ctx.rotate(s.tilt);
    // Cargo net: the open scoop above the hull.
    ctx.strokeStyle = PALETTE.net;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-SKIFF.netWidth / 2, -8);
    ctx.quadraticCurveTo(0, -SKIFF.netHeight - 6, SKIFF.netWidth / 2, -8);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(159, 232, 255, 0.5)';
    ctx.lineWidth = 1;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 12, -8);
      ctx.quadraticCurveTo(i * 9, -SKIFF.netHeight + 4, 0, -SKIFF.netHeight + 2);
      ctx.stroke();
    }
    // Hull: a flat salvage skiff with a glowing keel.
    ctx.fillStyle = PALETTE.skiffHull;
    ctx.beginPath();
    ctx.moveTo(-SKIFF.width / 2, 2);
    ctx.lineTo(-SKIFF.width / 2 + 12, -10);
    ctx.lineTo(SKIFF.width / 2 - 12, -10);
    ctx.lineTo(SKIFF.width / 2, 2);
    ctx.lineTo(SKIFF.width / 2 - 8, 12);
    ctx.lineTo(-SKIFF.width / 2 + 8, 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.skiffTrim;
    ctx.fillRect(-SKIFF.width / 2 + 10, -4, SKIFF.width - 20, 4);
    ctx.fillStyle = '#1b2350';
    ctx.beginPath();
    ctx.arc(0, -4, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.skiffGlow;
    ctx.beginPath();
    ctx.arc(0, -4, 3.5, 0, Math.PI * 2);
    ctx.fill();
    // Engine glow.
    const flick = 0.6 + 0.4 * Math.sin(world.time * 31);
    ctx.fillStyle = `rgba(255, 176, 66, ${0.55 * flick})`;
    ctx.beginPath();
    ctx.moveTo(-14, 12);
    ctx.lineTo(0, 12 + 12 * flick);
    ctx.lineTo(14, 12);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    if (world.shield) {
      ctx.save();
      ctx.strokeStyle = 'rgba(125, 255, 176, 0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(s.x, s.y - 6, 52, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawShard(s) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.angle);
    ctx.shadowColor = s.color;
    ctx.shadowBlur = 12;
    ctx.fillStyle = s.color;
    const r = s.size;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.72, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r * 0.72, 0);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.55);
    ctx.lineTo(r * 0.36, 0);
    ctx.lineTo(0, r * 0.55);
    ctx.lineTo(-r * 0.36, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawMine(m) {
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.rotate(m.angle);
    ctx.fillStyle = PALETTE.mineBody;
    ctx.strokeStyle = PALETTE.mineSpike;
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * m.size * 0.7, Math.sin(a) * m.size * 0.7);
      ctx.lineTo(Math.cos(a) * (m.size + 9), Math.sin(a) * (m.size + 9));
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, m.size * 0.82, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3a4266';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    const blink = 0.5 + 0.5 * Math.sin(m.blink * 6);
    ctx.fillStyle = `rgba(255, 46, 66, ${0.4 + 0.6 * blink})`;
    ctx.shadowColor = PALETTE.mineLight;
    ctx.shadowBlur = 10 * blink;
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawPower(p) {
    ctx.save();
    ctx.translate(p.x, p.y + Math.sin(p.t * 4) * 3);
    ctx.shadowColor = '#7dffb0';
    ctx.shadowBlur = 12;
    ctx.fillStyle = p.power === POWER_MAGNET ? '#2ec8ff' : '#7dffb0';
    ctx.beginPath();
    ctx.arc(0, 0, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#06121f';
    ctx.font = '800 17px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(p.power === POWER_MAGNET ? 'M' : 'S', 0, 1);
    ctx.restore();
  }

  function drawBolt(b) {
    ctx.save();
    ctx.strokeStyle = PALETTE.bolt;
    ctx.shadowColor = '#ffe14d';
    ctx.shadowBlur = 8;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(b.x, b.y + b.height);
    ctx.stroke();
    ctx.restore();
  }

  function drawHud(world) {
    // Top bar: lives in the left corner, score centred, wave and credits right.
    ctx.fillStyle = 'rgba(4, 6, 16, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, 52);
    ctx.fillStyle = PALETTE.floorLine;
    ctx.fillRect(0, 52, FIELD.width, 2);

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    for (let i = 0; i < LIVES; i++) {
      drawHeart(26 + i * (LIFE_SIZE * 2 + 8), 26, i < world.lives);
    }
    ctx.fillStyle = PALETTE.dimText;
    ctx.font = FONT.hudSmall;
    ctx.fillText('LIVES', 26, 44);
    if (world.shield) {
      ctx.fillStyle = '#7dffb0';
      ctx.fillText('SHIELD', 96, 26);
    }
    if (world.magnetTimer > 0) {
      ctx.fillStyle = '#2ec8ff';
      ctx.fillText(`MAGNET ${Math.ceil(world.magnetTimer)}s`, world.shield ? 170 : 96, 26);
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.dimText;
    ctx.font = FONT.hudSmall;
    ctx.fillText('SCORE', FIELD.width / 2, 14);
    ctx.fillStyle = PALETTE.text;
    ctx.font = FONT.hud;
    ctx.fillText(String(world.score).padStart(6, '0'), FIELD.width / 2, 36);
    if (world.multiplier > 1) {
      ctx.fillStyle = PALETTE.gold;
      ctx.font = '700 14px "Segoe UI", Arial, sans-serif';
      ctx.fillText(`COMBO x${world.multiplier}  (${world.combo})`, FIELD.width / 2, 68);
      const barW = 120;
      const frac = (world.combo % COMBO_STEP) / COMBO_STEP;
      ctx.fillStyle = 'rgba(255, 225, 77, 0.25)';
      ctx.fillRect(FIELD.width / 2 - barW / 2, 78, barW, 4);
      ctx.fillStyle = PALETTE.gold;
      ctx.fillRect(FIELD.width / 2 - barW / 2, 78, barW * frac, 4);
    }

    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.dimText;
    ctx.font = FONT.hudSmall;
    ctx.fillText(`WAVE ${world.wave}`, FIELD.width - 24, 18);
    ctx.fillStyle = '#ffb347';
    ctx.font = FONT.hud;
    ctx.fillText(`${world.credits} CR`, FIELD.width - 24, 38);
  }

  function drawFloaters(world) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const f of world.floaters) {
      ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
      ctx.fillStyle = f.color;
      ctx.font = '800 18px "Segoe UI", Arial, sans-serif';
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawPanel(title, lines, prompt, accent, subtitle) {
    const width = 620;
    const lineH = 30;
    const extra = subtitle ? 40 : 0;
    const height = 118 + extra + lines.length * lineH + 56;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2 - 10;
    ctx.fillStyle = PALETTE.panel;
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 14);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = accent || PALETTE.text;
    ctx.font = FONT.big;
    ctx.fillText(title, FIELD.width / 2, y + 62);
    if (subtitle) {
      ctx.fillStyle = PALETTE.gold;
      ctx.font = '800 30px "Segoe UI", Arial, sans-serif';
      ctx.fillText(subtitle, FIELD.width / 2, y + 116);
    }
    ctx.font = FONT.body;
    ctx.fillStyle = PALETTE.text;
    lines.forEach((line, i) => {
      ctx.fillText(line, FIELD.width / 2, y + 118 + extra + i * lineH);
    });
    ctx.fillStyle = PALETTE.gold;
    ctx.font = FONT.sub;
    ctx.fillText(prompt, FIELD.width / 2, y + height - 30);
  }

  function drawTitle(world, best) {
    drawBackground(world.time);
    // A quiet drift of shards behind the title.
    for (const s of world.shards) drawShard(s);
    ctx.fillStyle = 'rgba(4, 6, 16, 0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#5fe8ff';
    ctx.font = FONT.title;
    ctx.shadowColor = '#2ec8ff';
    ctx.shadowBlur = 24;
    ctx.fillText('STARFALL', FIELD.width / 2, 150);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText('SALVAGE', FIELD.width / 2, 214);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.text;
    ctx.font = FONT.sub;
    ctx.fillText('Catch the falling star-shards. Blast the void mines. Don\'t drop the gold.', FIELD.width / 2, 268);
    ctx.fillStyle = PALETTE.dimText;
    ctx.font = FONT.body;
    ctx.fillText('ARROWS / WASD or MOUSE to steer  ·  SPACE or CLICK to fire the harpoon', FIELD.width / 2, 312);
    ctx.fillText('Chain catches to raise your combo multiplier — up to x5', FIELD.width / 2, 340);
    ctx.fillText('Magnet pulls shards in · Shield eats one mine · 3 lives · waves never stop', FIELD.width / 2, 368);
    if (best > 0) {
      ctx.fillStyle = PALETTE.gold;
      ctx.font = FONT.sub;
      ctx.fillText(`BEST SCORE  ${best}`, FIELD.width / 2, 414);
    }
    const blink = 0.6 + 0.4 * Math.sin(world.time * 4);
    ctx.globalAlpha = blink;
    ctx.fillStyle = PALETTE.text;
    ctx.font = '800 24px "Segoe UI", Arial, sans-serif';
    ctx.fillText('CLICK OR PRESS ENTER TO PLAY', FIELD.width / 2, 478);
    ctx.globalAlpha = 1;
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(4, 6, 16, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    drawPanel('PAUSED', ['Take a breath, salvager.', 'The shards will wait.'], 'PRESS P TO RESUME');
  }

  function drawOver(world, best) {
    drawBackground(world.time);
    ctx.fillStyle = 'rgba(4, 6, 16, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const lines = [
      `WAVE REACHED  ${world.wave}`,
      `SHARDS SALVAGED  ${world.shardsCaught}`,
      `MINES DESTROYED  ${world.minesDestroyed}`,
      `BEST COMBO  x${Math.max(1, Math.min(5, 1 + Math.floor(world.bestCombo / 5)))}  (${world.bestCombo} catches)`,
    ];
    if (world.score >= best && world.score > 0) lines.push('★ NEW BEST SCORE ★');
    drawPanel('GAME OVER', lines, 'PRESS R — INSTANT RESTART', '#ff5d73', `FINAL SCORE  ${world.score}`);
  }

  return {
    render(world, screen, best) {
      if (screen === SCREEN_TITLE) {
        drawTitle(world, best);
        return;
      }
      drawBackground(world.time);
      if (screen === SCREEN_OVER) {
        for (const p of world.particles) {
          ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        drawHud(world);
        drawOver(world, best);
        return;
      }
      for (const p of world.powers) drawPower(p);
      for (const s of world.shards) drawShard(s);
      for (const m of world.mines) drawMine(m);
      for (const b of world.bolts) drawBolt(b);
      drawSkiff(world);
      for (const p of world.particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      drawFloaters(world);
      drawHud(world);
      if (world.intermission > 0 && world.waveClearShown > 0) {
        ctx.textAlign = 'center';
        ctx.fillStyle = PALETTE.gold;
        ctx.font = FONT.big;
        ctx.fillText(`WAVE ${world.wave} CLEAR!`, FIELD.width / 2, 170);
        ctx.font = FONT.sub;
        ctx.fillStyle = PALETTE.text;
        ctx.fillText(`BONUS +${world.waveClearShown}  —  WAVE ${world.wave + 1} INCOMING`, FIELD.width / 2, 214);
      }
      if (screen === SCREEN_PAUSED) drawPaused();
    },
  };
}
