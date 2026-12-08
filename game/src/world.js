// Match state and its rules: kickoff, dribbling, passing, shooting,
// tackling, goals, the clock and full time.
import {
  PITCH, MATCH_SECONDS, TEAMS, FORMATION, PLAYER_RADIUS, BALL_RADIUS,
  BASE_SPEED, SPRINT_MULT, DRIBBLE_PENALTY, STAMINA_MAX, STAMINA_DRAIN,
  STAMINA_REGEN, STAMINA_LOW, LOW_STAMINA_SPEED, PASS_SPEED, SHOT_SPEED,
  TACKLE_RANGE, TACKLE_COOLDOWN, GOAL_BANNER_SECONDS,
} from './config.js';
import { makeRng, clamp, dist } from './random.js';
import { stepBall, stepPlayer, separate } from './physics.js';

export function formationSpot(team, role, i) {
  const f = FORMATION[i];
  const dir = TEAMS[team].attack;
  const fx = dir === 1 ? f.x : 1 - f.x;
  return {
    x: PITCH.left + fx * (PITCH.right - PITCH.left),
    y: PITCH.top + f.y * (PITCH.bottom - PITCH.top),
  };
}

export function makePlayer(team, i) {
  const spot = formationSpot(team, FORMATION[i].role, i);
  return {
    team, num: i + 1, role: FORMATION[i].role,
    x: spot.x, y: spot.y, home: { x: spot.x, y: spot.y },
    vx: 0, vy: 0, facing: TEAMS[team].attack > 0 ? 0 : Math.PI,
    stamina: STAMINA_MAX, tackleTimer: 0, dive: 0,
  };
}

export function createMatch(seed) {
  const rng = makeRng(seed || 1);
  const players = [];
  for (let i = 0; i < 5; i++) players.push(makePlayer('garuda', i));
  for (let i = 0; i < 5; i++) players.push(makePlayer('komodo', i));
  return {
    rng,
    phase: 'title', // title | play | goal | fulltime
    players,
    ball: { x: 640, y: 363, z: 0, vx: 0, vy: 0, vz: 0, owner: null },
    score: { garuda: 0, komodo: 0 },
    clock: MATCH_SECONDS,
    stats: { passes: 0, shots: 0, tackles: 0 },
    highlighted: players[3],
    banner: '',
    bannerTimer: 0,
    kickoffTeam: 'garuda',
    confetti: [],
    crowdEnergy: 0,
    message: '',
    lastScorer: null,
  };
}

export function nearestToBall(state, team) {
  let best = null;
  let bestD = Infinity;
  for (const p of state.players) {
    if (team && p.team !== team) continue;
    const d = dist(p.x, p.y, state.ball.x, state.ball.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

export function switchHighlight(state) {
  const near = nearestToBall(state, 'garuda');
  if (near) state.highlighted = near;
}

export function placeKickoff(state, teamWithBall) {
  for (const p of state.players) {
    p.x = p.home.x;
    p.y = p.home.y;
    p.facing = TEAMS[p.team].attack > 0 ? 0 : Math.PI;
    p.stamina = STAMINA_MAX;
    p.tackleTimer = 0;
    p.dive = 0;
  }
  // The team that conceded kicks off: its forwards start at the centre.
  const kickers = state.players.filter((p) => p.team === teamWithBall && p.role === 'FW');
  kickers[0].x = 640 - 24;
  kickers[0].y = 340;
  kickers[1].x = 640 + 24;
  kickers[1].y = 386;
  state.ball.x = 640;
  state.ball.y = 363;
  state.ball.z = 0;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.vz = 0;
  state.ball.owner = kickers[0];
  state.kickoffTeam = teamWithBall;
  switchHighlight(state);
}

function spawnConfetti(state, x, y) {
  const colors = ['#ffd23f', '#ff5964', '#ffffff', '#35d461', '#4d9fff'];
  for (let i = 0; i < 90; i++) {
    state.confetti.push({
      x, y,
      vx: (state.rng() - 0.5) * 420,
      vy: -state.rng() * 380 - 40,
      color: colors[i % colors.length],
      life: 1.6 + state.rng(),
      size: 4 + state.rng() * 5,
    });
  }
}

function onGoal(state, scoringTeam, sounds) {
  state.score[scoringTeam] += 1;
  state.lastScorer = scoringTeam;
  state.phase = 'goal';
  state.bannerTimer = GOAL_BANNER_SECONDS;
  state.banner = 'GOOOL!';
  state.crowdEnergy = 1;
  const gx = scoringTeam === 'garuda' ? PITCH.right : PITCH.left;
  spawnConfetti(state, gx, 360);
  if (sounds) {
    sounds.goalHorn();
    sounds.crowdCheer();
  }
  state.ball.owner = null;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.vz = 0;
}

export function doPass(state, target, sounds) {
  const owner = state.ball.owner;
  if (!owner) return false;
  let receiver = target;
  if (!receiver) {
    // Best teammate ahead of the ball carrier, in the direction faced.
    let bestScore = -Infinity;
    for (const p of state.players) {
      if (p.team !== owner.team || p === owner) continue;
      const dx = p.x - owner.x;
      const dy = p.y - owner.y;
      const d = Math.sqrt(dx * dx + dy * dy);
      const ahead = (dx * Math.cos(owner.facing) + dy * Math.sin(owner.facing)) / Math.max(d, 1);
      const score = ahead * 2 - d / 400;
      if (score > bestScore) {
        bestScore = score;
        receiver = p;
      }
    }
  }
  if (!receiver) return false;
  const tired = owner.stamina < STAMINA_LOW;
  const err = tired ? (state.rng() - 0.5) * 90 : (state.rng() - 0.5) * 14;
  const dx = receiver.x - owner.x;
  const dy = receiver.y - owner.y;
  const d = Math.max(dist(owner.x, owner.y, receiver.x, receiver.y), 1);
  const ang = Math.atan2(dy, dx) + (err * Math.PI) / 180;
  state.ball.vx = Math.cos(ang) * PASS_SPEED;
  state.ball.vy = Math.sin(ang) * PASS_SPEED;
  state.ball.vz = 0;
  state.ball.owner = null;
  state.ball.parryChecked = false;
  state.stats.passes += 1;
  owner.facing = ang;
  if (sounds) sounds.pass();
  return true;
}

export function doShoot(state, sounds) {
  const owner = state.ball.owner;
  if (!owner) return false;
  const dir = TEAMS[owner.team].attack;
  const goalX = dir > 0 ? PITCH.right + 10 : PITCH.left - 10;
  const aimY = 300 + state.rng() * 120;
  const dx = goalX - owner.x;
  const dy = aimY - owner.y;
  const d = Math.max(Math.sqrt(dx * dx + dy * dy), 1);
  const tired = owner.stamina < STAMINA_LOW;
  const spread = tired ? 0.16 : 0.07;
  const ang = Math.atan2(dy, dx) + (state.rng() - 0.5) * spread * 2;
  state.ball.vx = Math.cos(ang) * SHOT_SPEED;
  state.ball.vy = Math.sin(ang) * SHOT_SPEED;
  // A rising shot that still stays under the crossbar by the time it
  // reaches the goal: high enough to read, low enough to score.
  state.ball.vz = 140 + state.rng() * 80;
  state.ball.owner = null;
  state.ball.parryChecked = false;
  state.stats.shots += 1;
  owner.facing = ang;
  if (sounds) sounds.kick();
  return true;
}

function tryTackle(state, defender, sounds) {
  const owner = state.ball.owner;
  if (!owner || owner.team === defender.team) return;
  if (defender.tackleTimer > 0) return;
  if (dist(defender.x, defender.y, owner.x, owner.y) > TACKLE_RANGE) return;
  defender.tackleTimer = TACKLE_COOLDOWN;
  if (state.rng() < 0.55) {
    state.ball.owner = defender;
    state.stats.tackles += 1;
    if (sounds) sounds.blip();
  }
}

// One fixed step of the match. `move` is the human player's move vector,
// `sprint` whether sprint is held; `ai` is the ai module's decide function.
export function stepMatch(state, move, sprint, doPassAction, doShootAction, clickPass, ai, sounds, dt) {
  if (state.phase === 'fulltime') return;

  // Goal celebration: confetti falls, then kick off again.
  if (state.phase === 'goal') {
    state.bannerTimer -= dt;
    updateConfetti(state, dt);
    if (state.bannerTimer <= 0) {
      state.banner = '';
      const conceding = state.lastScorer === 'garuda' ? 'komodo' : 'garuda';
      placeKickoff(state, conceding);
      state.phase = 'play';
    }
    return;
  }

  if (state.phase === 'title') return;

  // Clock runs only while the ball is in play.
  state.clock -= dt;
  if (state.clock <= 0) {
    state.clock = 0;
    state.phase = 'fulltime';
    state.banner = '';
    if (sounds) sounds.whistle(3);
    return;
  }

  // Human-controlled Garuda player.
  const hero = state.highlighted;
  let speed = BASE_SPEED;
  if (sprint && hero.stamina > 0) {
    speed *= SPRINT_MULT;
    hero.stamina = Math.max(0, hero.stamina - STAMINA_DRAIN * dt);
  } else {
    hero.stamina = Math.min(STAMINA_MAX, hero.stamina + STAMINA_REGEN * dt);
  }
  if (hero.stamina < STAMINA_LOW) speed *= LOW_STAMINA_SPEED;
  if (state.ball.owner === hero) speed *= DRIBBLE_PENALTY;
  const tx = hero.x + move.x * 60;
  const ty = hero.y + move.y * 60;
  stepPlayer(hero, tx, ty, speed, dt);

  // AI moves everyone else (and the goalkeepers).
  if (ai) ai.decideMoves(state, dt);

  // Ball carrier dribbles with the ball.
  if (state.ball.owner) {
    const o = state.ball.owner;
    state.ball.x = o.x + Math.cos(o.facing) * (PLAYER_RADIUS + BALL_RADIUS - 2);
    state.ball.y = o.y + Math.sin(o.facing) * (PLAYER_RADIUS + BALL_RADIUS - 2);
    state.ball.z = 0;
  } else {
    const scorer = stepBall(state.ball, dt);
    if (scorer) {
      onGoal(state, scorer, sounds);
      return;
    }
    // A goalkeeper can parry a fast ball that comes within reach — but
    // only sometimes, and only near the ball's line, so corner shots beat
    // the keeper. One roll per shot: the check runs every step, so it must
    // not re-roll while the ball crosses the keeper.
    if (!state.ball.parryChecked && (Math.abs(state.ball.vx) > 260 || Math.abs(state.ball.vy) > 260)) {
      const defending = state.ball.vx > 0 ? 'komodo' : 'garuda';
      const gk = state.players.find((p) => p.team === defending && p.role === 'GK');
      if (gk && dist(gk.x, gk.y, state.ball.x, state.ball.y) < PLAYER_RADIUS + BALL_RADIUS + 8) {
        state.ball.parryChecked = true;
        if (state.rng() < 0.45) {
          state.ball.vx = -state.ball.vx * 0.3 + (state.rng() - 0.5) * 220;
          state.ball.vy = (state.rng() - 0.5) * 420;
          state.ball.vz = 0;
          gk.dive = 0.4;
          if (sounds) sounds.blip();
        }
      }
    }
    // A slow ball near a player is picked up.
    if (Math.abs(state.ball.vx) < 260 && Math.abs(state.ball.vy) < 260) {
      const near = nearestToBall(state);
      if (near && dist(near.x, near.y, state.ball.x, state.ball.y) < PLAYER_RADIUS + BALL_RADIUS + 2) {
        state.ball.owner = near;
        if (near.team === 'garuda') state.highlighted = near;
      }
    }
  }

  // Tackles from nearby opponents.
  if (state.ball.owner) {
    for (const p of state.players) {
      if (p.team !== state.ball.owner.team) tryTackle(state, p, sounds);
      if (p.tackleTimer > 0) p.tackleTimer -= dt;
    }
  }

  // Human actions (only when Garuda has the ball).
  if (state.ball.owner && state.ball.owner.team === 'garuda') {
    if (doShootAction) doShoot(state, sounds);
    else if (doPassAction) doPass(state, null, sounds);
    else if (clickPass) {
      const target = nearestTeammateToPoint(state, state.ball.owner, clickPass.x, clickPass.y);
      if (target) doPass(state, target, sounds);
    }
  }

  // Keep players apart and inside the pitch.
  for (let i = 0; i < state.players.length; i++) {
    for (let j = i + 1; j < state.players.length; j++) separate(state.players[i], state.players[j]);
  }
  for (const p of state.players) {
    p.x = clamp(p.x, PITCH.left - PITCH.goalDepth, PITCH.right + PITCH.goalDepth);
    p.y = clamp(p.y, PITCH.top + PLAYER_RADIUS, PITCH.bottom - PLAYER_RADIUS);
  }

  // Re-pick the highlighted Garuda player when the ball changes hands.
  if (state.ball.owner && state.ball.owner.team === 'garuda') state.highlighted = state.ball.owner;
  else if (!state.ball.owner) switchHighlight(state);

  state.crowdEnergy = Math.max(0, state.crowdEnergy - dt * 0.4);
  updateConfetti(state, dt);
}

function nearestTeammateToPoint(state, owner, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const p of state.players) {
    if (p.team !== owner.team || p === owner) continue;
    const d = dist(p.x, p.y, x, y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

function updateConfetti(state, dt) {
  for (const c of state.confetti) {
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.vy += 500 * dt;
    c.life -= dt;
  }
  state.confetti = state.confetti.filter((c) => c.life > 0 && c.y < 720);
}

export function clockText(state) {
  const s = Math.max(0, Math.ceil(state.clock));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function winnerText(state) {
  if (state.score.garuda > state.score.komodo) return 'Garuda FC wins!';
  if (state.score.komodo > state.score.garuda) return 'Komodo FC wins!';
  return 'It is a draw!';
}
