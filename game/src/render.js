// All drawing: pitch, stands and crowd, goals, players, ball, scoreboard,
// banners, confetti and the title / full-time overlays.
import { VIEW_W, VIEW_H, PITCH, TEAMS, PLAYER_RADIUS, BALL_RADIUS } from './config.js';
import { clockText, winnerText } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStands(ctx, state) {
  // Stands above and below the pitch, with a crowd that bounces on a goal.
  const bounce = state.crowdEnergy > 0 ? Math.sin(performance.now() / 90) * 3 * state.crowdEnergy : 0;
  for (const [y0, h] of [[8, 52], [668, 44]]) {
    ctx.fillStyle = '#274b8f';
    ctx.fillRect(0, y0, VIEW_W, h);
    ctx.fillStyle = '#1d3a6e';
    for (let x = 0; x < VIEW_W; x += 26) {
      ctx.fillRect(x, y0 + h - 8, 26, 8);
    }
    const colors = ['#ffd23f', '#ff5964', '#ffffff', '#35d461', '#ff9f43'];
    for (let i = 0; i < 90; i++) {
      const x = 14 + ((i * 137) % 1250);
      const y = y0 + 10 + ((i * 53) % (h - 18)) + (i % 3 === 0 ? bounce : 0);
      ctx.fillStyle = colors[i % colors.length];
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawPitch(ctx) {
  ctx.fillStyle = '#2f9e4f';
  ctx.fillRect(PITCH.left, PITCH.top, PITCH.right - PITCH.left, PITCH.bottom - PITCH.top);
  // Mowing stripes.
  ctx.fillStyle = '#2a8f47';
  const stripeW = (PITCH.right - PITCH.left) / 10;
  for (let i = 0; i < 10; i += 2) {
    ctx.fillRect(PITCH.left + i * stripeW, PITCH.top, stripeW, PITCH.bottom - PITCH.top);
  }
  // Boundary and markings.
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.left, PITCH.top, PITCH.right - PITCH.left, PITCH.bottom - PITCH.top);
  ctx.beginPath();
  ctx.moveTo(640, PITCH.top);
  ctx.lineTo(640, PITCH.bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(640, 363, 80, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(640, 363, 5, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes.
  ctx.strokeRect(PITCH.left, 222, 150, 282);
  ctx.strokeRect(PITCH.right - 150, 222, 150, 282);
  ctx.strokeRect(PITCH.left, 288, 56, 150);
  ctx.strokeRect(PITCH.right - 56, 288, 56, 150);
  // Penalty spots.
  ctx.beginPath();
  ctx.arc(PITCH.left + 108, 363, 4, 0, Math.PI * 2);
  ctx.arc(PITCH.right - 108, 363, 4, 0, Math.PI * 2);
  ctx.fill();
  // Corner arcs.
  for (const [cx, cy, a0] of [
    [PITCH.left, PITCH.top, 0],
    [PITCH.right, PITCH.top, Math.PI / 2],
    [PITCH.right, PITCH.bottom, Math.PI],
    [PITCH.left, PITCH.bottom, -Math.PI / 2],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 22, a0, a0 + Math.PI / 2);
    ctx.stroke();
  }
}

function drawGoals(ctx) {
  // Goal frames and nets, left (Komodo attacks) and right (Garuda attacks).
  for (const side of [-1, 1]) {
    const gx = side < 0 ? PITCH.left : PITCH.right;
    const nx = side < 0 ? gx - PITCH.goalDepth : gx;
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const x = nx + (side < 0 ? (i / 4) * PITCH.goalDepth : (i / 4) * PITCH.goalDepth);
      ctx.beginPath();
      ctx.moveTo(x, PITCH.goalTop);
      ctx.lineTo(x, PITCH.goalBottom);
      ctx.stroke();
    }
    for (let y = PITCH.goalTop; y <= PITCH.goalBottom; y += 15) {
      const backX = side < 0 ? gx - PITCH.goalDepth : gx + PITCH.goalDepth;
      ctx.beginPath();
      ctx.moveTo(backX, y);
      ctx.lineTo(gx, y);
      ctx.stroke();
    }
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.strokeRect(
      side < 0 ? gx - PITCH.goalDepth : gx,
      PITCH.goalTop, PITCH.goalDepth, PITCH.goalBottom - PITCH.goalTop,
    );
  }
}

function drawPlayer(ctx, p, highlighted) {
  const team = TEAMS[p.team];
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(p.x + 2, p.y + 13, PLAYER_RADIUS, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Highlight ring and arrow for the human-controlled player.
  if (highlighted) {
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_RADIUS + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - PLAYER_RADIUS - 22);
    ctx.lineTo(p.x - 8, p.y - PLAYER_RADIUS - 10);
    ctx.lineTo(p.x + 8, p.y - PLAYER_RADIUS - 10);
    ctx.closePath();
    ctx.fill();
  }
  // Body and kit.
  ctx.fillStyle = team.color;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // Facing tick.
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(p.x + Math.cos(p.facing) * (PLAYER_RADIUS + 2), p.y + Math.sin(p.facing) * (PLAYER_RADIUS + 2));
  ctx.stroke();
  // Number.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), p.x, p.y + 0.5);
  // Low stamina: a small warning bar under the player.
  if (p.stamina < 25 && p.team === 'garuda') {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(p.x - 16, p.y + PLAYER_RADIUS + 5, 32, 5);
    ctx.fillStyle = '#ff5964';
    ctx.fillRect(p.x - 16, p.y + PLAYER_RADIUS + 5, 32 * (p.stamina / 100), 5);
  }
}

function drawBall(ctx, ball, owned) {
  const scale = 1 + ball.z / 220;
  const shadowY = ball.y + 12 + ball.z * 0.12;
  ctx.fillStyle = `rgba(0,0,0,${Math.max(0.08, 0.3 - ball.z / 500)})`;
  ctx.beginPath();
  ctx.ellipse(ball.x, shadowY, BALL_RADIUS * 1.1, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  const by = ball.y - ball.z * 0.55;
  // A gold halo while a player has the ball, so it still reads at speed
  // and when the contact sheet shrinks it.
  if (owned) {
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(ball.x, by, BALL_RADIUS * scale + 4, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, by, BALL_RADIUS * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222222';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#222222';
  ctx.beginPath();
  ctx.arc(ball.x - 2, by - 1, 2.6, 0, Math.PI * 2);
  ctx.fill();
}

function drawScoreboard(ctx, state) {
  const w = 420;
  const x = (VIEW_W - w) / 2;
  ctx.fillStyle = 'rgba(10,16,28,0.92)';
  roundRect(ctx, x, 12, w, 44, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    `${TEAMS.garuda.short} ${state.score.garuda} - ${state.score.komodo} ${TEAMS.komodo.short}`,
    x + w / 2 - 52, 35,
  );
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 24px Arial, sans-serif';
  ctx.fillText(clockText(state), x + w - 52, 35);
  // Team colours at the board's ends.
  ctx.fillStyle = TEAMS.garuda.color;
  ctx.fillRect(x + 8, 22, 14, 24);
  ctx.fillStyle = TEAMS.komodo.color;
  ctx.fillRect(x + w - 118, 22, 14, 24);
}

function drawFooter(ctx, state) {
  ctx.fillStyle = 'rgba(10,16,28,0.85)';
  ctx.fillRect(0, 712 - 22, VIEW_W, 22);
  ctx.fillStyle = '#cfe3ff';
  ctx.font = '13px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('Move WASD / Arrows  •  Pass Space / Click  •  Shoot Shift  •  Sprint L  •  Pause P  •  Mute M  •  Restart R', 12, 701);
  // Sprint bar for the highlighted player.
  const hero = state.highlighted;
  if (hero) {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('SPRINT', VIEW_W - 132, 701);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(VIEW_W - 122, 695, 110, 11);
    ctx.fillStyle = hero.stamina < 25 ? '#ff5964' : '#35d461';
    ctx.fillRect(VIEW_W - 122, 695, 110 * (hero.stamina / 100), 11);
  }
}

function drawBanner(ctx, state) {
  if (!state.banner) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, state.bannerTimer + 0.4);
  ctx.font = 'bold 92px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#10203a';
  ctx.strokeText(state.banner, 640, 330);
  ctx.fillStyle = '#ffd23f';
  ctx.fillText(state.banner, 640, 330);
  ctx.restore();
}

function drawConfetti(ctx, state) {
  for (const c of state.confetti) {
    ctx.globalAlpha = Math.max(0, Math.min(1, c.life));
    ctx.fillStyle = c.color;
    ctx.fillRect(c.x, c.y, c.size, c.size * 0.6);
  }
  ctx.globalAlpha = 1;
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(8,14,26,0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 84px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#10203a';
  ctx.strokeText('GARUDA KICKOFF', 640, 250);
  ctx.fillText('GARUDA KICKOFF', 640, 250);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 30px Arial, sans-serif';
  ctx.fillText('Garuda FC  vs  Komodo FC  •  5 v 5', 640, 315);
  ctx.fillStyle = '#ffffff';
  ctx.font = '22px Arial, sans-serif';
  ctx.fillText('Press any key or click to kick off', 640, 375);
  ctx.font = '18px Arial, sans-serif';
  ctx.fillStyle = '#cfe3ff';
  ctx.fillText('WASD move  •  Space pass  •  Shift shoot  •  L sprint', 640, 415);
}

function drawFullTime(ctx, state) {
  ctx.fillStyle = 'rgba(8,14,26,0.68)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 72px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#10203a';
  ctx.strokeText('FULL TIME', 640, 240);
  ctx.fillText('FULL TIME', 640, 240);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 34px Arial, sans-serif';
  ctx.fillText(
    `${TEAMS.garuda.short} ${state.score.garuda} - ${state.score.komodo} ${TEAMS.komodo.short}   •   ${winnerText(state)}`,
    640, 310,
  );
  ctx.fillStyle = '#ffffff';
  ctx.font = '24px Arial, sans-serif';
  ctx.fillText(
    `Passes ${state.stats.passes}    Shots ${state.stats.shots}    Tackles ${state.stats.tackles}`,
    640, 360,
  );
  ctx.fillStyle = '#cfe3ff';
  ctx.font = '20px Arial, sans-serif';
  ctx.fillText('Press R to play again', 640, 410);
}

export function drawGame(ctx, state) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawStands(ctx, state);
  drawPitch(ctx);
  drawGoals(ctx);
  // Draw players furthest first so the ball reads on top.
  const sorted = [...state.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayer(ctx, p, p === state.highlighted && state.phase !== 'title');
  drawBall(ctx, state.ball, !!state.ball.owner);
  drawConfetti(ctx, state);
  drawScoreboard(ctx, state);
  drawBanner(ctx, state);
  drawFooter(ctx, state);
  if (state.phase === 'title') drawTitle(ctx, state);
  if (state.phase === 'fulltime') drawFullTime(ctx, state);
}
