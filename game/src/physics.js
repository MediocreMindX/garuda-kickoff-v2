// Ball and player movement: friction, wall bounces, goal detection, and
// the shot's rise (a z height with a shadow on the ground).
import { PITCH, BALL_RADIUS, PLAYER_RADIUS } from './config.js';
import { clamp } from './random.js';

// Step the free ball one tick. Returns 'garuda' when Garuda scores (ball in
// the right-hand goal), 'komodo' when Komodo scores, else null.
export function stepBall(ball, dt) {
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;
  if (ball.z > 0) {
    ball.vz -= 900 * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = 0;
    }
  }
  const drag = Math.pow(0.35, dt);
  ball.vx *= drag;
  ball.vy *= drag;
  if (Math.abs(ball.vx) < 4) ball.vx = 0;
  if (Math.abs(ball.vy) < 4) ball.vy = 0;

  const inMouth = ball.y > PITCH.goalTop && ball.y < PITCH.goalBottom;
  const lowEnough = ball.z < PITCH.goalHeight;
  // Right goal: Garuda attacks right.
  if (ball.x + BALL_RADIUS >= PITCH.right + PITCH.goalDepth && inMouth && lowEnough) return 'garuda';
  // Left goal: Komodo attacks left.
  if (ball.x - BALL_RADIUS <= PITCH.left - PITCH.goalDepth && inMouth && lowEnough) return 'komodo';

  // Side walls and the wall behind each goal (outside the mouth).
  if (ball.y - BALL_RADIUS < PITCH.top) {
    ball.y = PITCH.top + BALL_RADIUS;
    ball.vy = Math.abs(ball.vy) * 0.55;
  }
  if (ball.y + BALL_RADIUS > PITCH.bottom) {
    ball.y = PITCH.bottom - BALL_RADIUS;
    ball.vy = -Math.abs(ball.vy) * 0.55;
  }
  if (!inMouth || !lowEnough) {
    if (ball.x - BALL_RADIUS < PITCH.left) {
      ball.x = PITCH.left + BALL_RADIUS;
      ball.vx = Math.abs(ball.vx) * 0.55;
    }
    if (ball.x + BALL_RADIUS > PITCH.right) {
      ball.x = PITCH.right - BALL_RADIUS;
      ball.vx = -Math.abs(ball.vx) * 0.55;
    }
  } else {
    // Inside the mouth, let the ball travel into the net, then stop it.
    if (ball.x < PITCH.left - PITCH.goalDepth + 4) ball.vx = 0;
    if (ball.x > PITCH.right + PITCH.goalDepth - 4) ball.vx = 0;
  }
  return null;
}

// Move a player toward (tx, ty) at the given speed, clamped to the pitch
// (goalkeepers may step a little into their own goal mouth).
export function stepPlayer(p, tx, ty, speed, dt) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.sqrt(dx * dx + dy * dy);
  if (d < 2) return;
  const step = Math.min(d, speed * dt);
  p.x += (dx / d) * step;
  p.y += (dy / d) * step;
  p.facing = Math.atan2(dy, dx);
  const margin = p.role === 'GK' ? PITCH.goalDepth : 0;
  p.x = clamp(p.x, PITCH.left - margin, PITCH.right + margin);
  p.y = clamp(p.y, PITCH.top + PLAYER_RADIUS, PITCH.bottom - PLAYER_RADIUS);
}

// Keep two players from overlapping.
export function separate(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.sqrt(dx * dx + dy * dy);
  const min = PLAYER_RADIUS * 2 - 2;
  if (d > 0.01 && d < min) {
    const push = (min - d) / 2;
    const nx = dx / d;
    const ny = dy / d;
    a.x -= nx * push;
    a.y -= ny * push;
    b.x += nx * push;
    b.y += ny * push;
  }
}
