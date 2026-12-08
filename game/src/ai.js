// Opponent and teammate AI: pressing in pairs, tackles, goalkeeper
// positioning and dives, and teammates holding formation and making runs.
import { PITCH, TEAMS, BASE_SPEED, PLAYER_RADIUS } from './config.js';
import { clamp, dist } from './random.js';
import { stepPlayer } from './physics.js';
import { nearestToBall } from './world.js';

function goalX(team) {
  return TEAMS[team].attack > 0 ? PITCH.right : PITCH.left;
}

function ownGoalX(team) {
  return TEAMS[team].attack > 0 ? PITCH.left : PITCH.right;
}

export function decideMoves(state, dt) {
  const ball = state.ball;
  for (const p of state.players) {
    if (p.team === 'garuda' && p === state.highlighted) continue;
    if (p.role === 'GK') {
      goalkeeperMove(state, p, dt);
    } else if (ball.owner && ball.owner.team === p.team) {
      supportMove(state, p, dt);
    } else if (!ball.owner || ball.owner.team !== p.team) {
      pressMove(state, p, dt);
    } else {
      supportMove(state, p, dt);
    }
  }
}

// Goalkeeper: shuffle along the goal line tracking the ball, and dive at a
// fast ball heading for the goal.
function goalkeeperMove(state, p, dt) {
  const ball = state.ball;
  const gx = ownGoalX(p.team);
  const ballComing = !ball.owner && Math.abs(ball.vx) > 420 &&
    ((p.team === 'garuda' && ball.vx < 0) || (p.team === 'komodo' && ball.vx > 0));
  if (ballComing) {
    p.dive = 0.45;
    stepPlayer(p, ball.x, ball.y, BASE_SPEED * 1.5, dt);
    return;
  }
  if (p.dive > 0) {
    p.dive -= dt;
    return;
  }
  // Track the ball only part-way: the keeper holds the middle of the goal
  // and cannot cover the whole mouth, so shots aimed at the corners beat
  // the keeper while central shots get parried.
  const lean = clamp(ball.y - 363, -55, 55) * 0.6;
  const targetY = clamp(363 + lean, PITCH.goalTop + 20, PITCH.goalBottom - 20);
  const standX = gx + (p.team === 'garuda' ? 14 : -14);
  stepPlayer(p, standX, targetY, BASE_SPEED * 0.55, dt);
}

// A teammate without the ball: hold a spot up the pitch, or run into space
// ahead of the carrier to offer a passing lane.
function supportMove(state, p, dt) {
  const ball = state.ball;
  const carrier = ball.owner;
  const dir = TEAMS[p.team].attack;
  let tx;
  let ty;
  if (carrier && carrier.team === p.team) {
    // Run ahead of the carrier, wide of the ball's line.
    tx = clamp(carrier.x + dir * 190, PITCH.left + 40, PITCH.right - 40);
    ty = clamp(carrier.y + (p.home.y > 363 ? 130 : -130), PITCH.top + 40, PITCH.bottom - 40);
  } else {
    tx = p.home.x + dir * 60;
    ty = p.home.y;
  }
  stepPlayer(p, tx, ty, BASE_SPEED * 0.82, dt);
}

// Pressing: the two nearest outfield players chase the ball; the rest hold
// a compact shape between the ball and their own goal.
function pressMove(state, p, dt) {
  const ball = state.ball;
  const mates = state.players
    .filter((q) => q.team === p.team && q.role !== 'GK')
    .sort((a, b) => dist(a.x, a.y, ball.x, ball.y) - dist(b.x, b.y, ball.x, ball.y));
  const rank = mates.indexOf(p);
  if (rank === 0 || rank === 1) {
    // Chase, but aim a step ahead of the ball so the press cuts the lane.
    const lead = 0.25;
    const tx = ball.x + (ball.vx || 0) * lead;
    const ty = ball.y + (ball.vy || 0) * lead;
    stepPlayer(p, tx, ty, BASE_SPEED * (rank === 0 ? 1.02 : 0.95), dt);
  } else {
    const dir = TEAMS[p.team].attack;
    const gx = ownGoalX(p.team);
    const tx = (ball.x + gx) / 2 + dir * 40;
    const ty = p.home.y + (ball.y - 363) * 0.35;
    stepPlayer(p, tx, clamp(ty, PITCH.top + 30, PITCH.bottom - 30), BASE_SPEED * 0.8, dt);
  }
}
