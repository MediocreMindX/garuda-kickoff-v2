// Deterministic screenshot scenes. Each one places the match in a fixed,
// readable state and signals the screenshot tool through window.__shotReady.
import { placeKickoff } from './world.js';

function setPlayer(state, team, num, x, y, facing) {
  const p = state.players.find((q) => q.team === team && q.num === num);
  p.x = x;
  p.y = y;
  if (facing !== undefined) p.facing = facing;
  return p;
}

export function applyShot(state, shot) {
  if (shot === 'start') {
    placeKickoff(state, 'garuda');
    state.phase = 'title';
    state.score.garuda = 0;
    state.score.komodo = 0;
    state.clock = 120;
  } else if (shot === 'play') {
    placeKickoff(state, 'garuda');
    state.phase = 'play';
    state.score.garuda = 1;
    state.score.komodo = 0;
    state.clock = 72; // 1:12 left
    // A mid-match shape: Garuda forward on the ball near the Komodo goal,
    // a teammate wide, defenders pressing behind.
    const hero = setPlayer(state, 'garuda', 4, 1010, 330, 0);
    setPlayer(state, 'garuda', 5, 880, 470, 0);
    setPlayer(state, 'garuda', 2, 700, 250, 0);
    setPlayer(state, 'garuda', 3, 640, 500, 0);
    setPlayer(state, 'garuda', 1, 120, 363, 0);
    setPlayer(state, 'komodo', 1, 1190, 360, Math.PI);
    setPlayer(state, 'komodo', 2, 980, 250, Math.PI);
    setPlayer(state, 'komodo', 3, 960, 470, Math.PI);
    setPlayer(state, 'komodo', 4, 1120, 300, Math.PI);
    setPlayer(state, 'komodo', 5, 830, 360, Math.PI);
    state.ball.owner = hero;
    state.ball.x = hero.x + 22;
    state.ball.y = hero.y;
    state.highlighted = hero;
    state.stats.passes = 9;
    state.stats.shots = 3;
    state.stats.tackles = 2;
  } else if (shot === 'end') {
    placeKickoff(state, 'garuda');
    state.phase = 'fulltime';
    state.score.garuda = 2;
    state.score.komodo = 1;
    state.clock = 0;
    // A finished match: players spread across the pitch, ball at midfield.
    setPlayer(state, 'garuda', 4, 760, 300, 0);
    setPlayer(state, 'garuda', 5, 900, 460, 0);
    setPlayer(state, 'garuda', 2, 420, 240, 0);
    setPlayer(state, 'garuda', 3, 480, 520, 0);
    setPlayer(state, 'garuda', 1, 110, 363, 0);
    setPlayer(state, 'komodo', 1, 1190, 363, Math.PI);
    setPlayer(state, 'komodo', 2, 700, 280, Math.PI);
    setPlayer(state, 'komodo', 3, 740, 480, Math.PI);
    setPlayer(state, 'komodo', 4, 980, 330, Math.PI);
    setPlayer(state, 'komodo', 5, 620, 420, Math.PI);
    state.ball.owner = null;
    state.ball.x = 640;
    state.ball.y = 363;
    state.ball.vx = 0;
    state.ball.vy = 0;
    state.stats.passes = 18;
    state.stats.shots = 7;
    state.stats.tackles = 6;
  }
  window.__shotReady = true;
}
