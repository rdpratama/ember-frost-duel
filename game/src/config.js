// Ember & Frost — Duel of the Last Lantern: tuning constants and fighter data.
// Every number the combat, rendering and shot staging share lives here, so a
// balance change is one edit in one place.

export const VIEW = { width: 1280, height: 720 };
export const ARENA = { x0: 70, x1: 1210, ground: 600 };
export const TIMER_SECONDS = 60;
export const ROUNDS_TO_WIN = 2;
export const MAX_HEALTH = 100;
export const MAX_METER = 100;
export const SPECIAL_METER_COST = 25;
export const METER_TRICKLE_PER_SECOND = 1.2;
export const METER_GAIN_ON_HIT_TAKEN = 5;

export const FIGHTER = {
  width: 64,
  height: 148,
  walkSpeed: 260,
  dashSpeed: 720,
  dashFrames: 12,
  jumpSpeed: 780,
  gravity: 2100,
  hitstunFrames: 12,
};

// Frame data at 60 Hz: startup / active / recovery, in frames.
export const MOVES = {
  jab: { damage: 6, range: 78, startup: 4, active: 3, recovery: 8, knockback: 90, hitstop: 4, meter: 8 },
  heavy: { damage: 12, range: 112, startup: 10, active: 4, recovery: 16, knockback: 260, hitstop: 7, meter: 12 },
  special: { damage: 9, range: 0, startup: 14, active: 2, recovery: 18, knockback: 170, hitstop: 5, meter: 0 },
};

export const PROJECTILE = { speed: 620, radius: 16, lifeSeconds: 1.6 };

export const KEYS_P1 = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  jab: 'KeyF', heavy: 'KeyG', special: 'KeyH', dash: 'ShiftLeft',
};
export const KEYS_P2 = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  jab: 'Comma', heavy: 'Period', special: 'Slash', dash: 'ShiftRight',
};

export const FIGHTER_DEFS = {
  pyra: {
    id: 'pyra', name: 'PYRA', title: 'the Ember Knight',
    body: '#c62f1e', trim: '#ff7a2f', glow: '#ffb347', dark: '#7a1a0e',
    projectile: '#ff8c2f', spark: '#ffd23f', specialName: 'emberbolt',
  },
  glacia: {
    id: 'glacia', name: 'GLACIA', title: 'the Frost Warden',
    body: '#1e6fc6', trim: '#5fd4ff', glow: '#aee9ff', dark: '#0e3a7a',
    projectile: '#5fd4ff', spark: '#bfefff', specialName: 'frostbolt',
  },
};
