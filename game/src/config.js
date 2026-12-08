// Shared constants for Garuda Kickoff: pitch size, teams, timing, stamina.
export const VIEW_W = 1280;
export const VIEW_H = 720;

export const PITCH = {
  left: 40,
  right: 1240,
  top: 74,
  bottom: 652,
  goalTop: 300,
  goalBottom: 420,
  goalDepth: 36,
  goalHeight: 44,
};

export const MATCH_SECONDS = 120;

export const TEAMS = {
  garuda: { name: 'Garuda FC', short: 'GAR', color: '#d92b2b', trim: '#ffffff', attack: 1 },
  komodo: { name: 'Komodo FC', short: 'KOM', color: '#2456d6', trim: '#ffffff', attack: -1 },
};

// 5v5 formation, x/y as fractions of the pitch. attack 1 means the team
// shoots at the right-hand goal; attack -1 shoots at the left-hand goal.
export const FORMATION = [
  { role: 'GK', x: 0.06, y: 0.5 },
  { role: 'DF', x: 0.26, y: 0.28 },
  { role: 'DF', x: 0.26, y: 0.72 },
  { role: 'FW', x: 0.52, y: 0.32 },
  { role: 'FW', x: 0.52, y: 0.68 },
];

export const PLAYER_RADIUS = 17;
export const BALL_RADIUS = 10;
export const BASE_SPEED = 215;
export const SPRINT_MULT = 1.45;
export const DRIBBLE_PENALTY = 0.88;

export const STAMINA_MAX = 100;
export const STAMINA_DRAIN = 30;
export const STAMINA_REGEN = 17;
export const STAMINA_LOW = 25;
export const LOW_STAMINA_SPEED = 0.75;

export const PASS_SPEED = 520;
export const SHOT_SPEED = 780;
export const TACKLE_RANGE = 26;
export const TACKLE_COOLDOWN = 1.1;
export const GOAL_BANNER_SECONDS = 2.4;
