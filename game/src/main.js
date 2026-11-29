// Ember & Frost — Duel of the Last Lantern: the match loop. Owns the match
// object, the fixed 60 Hz world step, the CPU opponent, menus, pause and the
// ?shot= staging mode that freezes the simulation for screenshots.

import { VIEW, TIMER_SECONDS, ROUNDS_TO_WIN, KEYS_P1, KEYS_P2, FIGHTER_DEFS, MOVES } from './config.js';
import { attachInput, readPad, takeClick, endFrameInput, wasPressed } from './input.js';
import { Fighter, STATE } from './fighter.js';
import { resolveCombat, stepProjectiles, stepParticles, separateBodies, trickleMeter, spawnProjectile } from './combat.js';
import { render } from './render.js';
import { sfx, toggleMute, startDrone } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');

const match = {
  phase: 'title',
  mode: 'versus',
  fighters: [new Fighter(FIGHTER_DEFS.pyra, 420, 1), new Fighter(FIGHTER_DEFS.glacia, 860, -1)],
  projectiles: [],
  particles: [],
  timer: TIMER_SECONDS,
  round: 1,
  banner: '',
  bannerColor: '#ffd23f',
  subBanner: '',
  bannerFrames: 0,
  hitstop: 0,
  shake: 0,
  paused: false,
  winner: null,
  timeSec: 0,
  buttons: [],
  cpu: { frames: 0, plan: null },
};
window.__match = match;

function startRound(n) {
  const [pyra, glacia] = match.fighters;
  pyra.reset(420, 1);
  glacia.reset(860, -1);
  match.projectiles.length = 0;
  match.particles.length = 0;
  match.timer = TIMER_SECONDS;
  match.round = n;
  match.phase = 'intro';
  match.banner = `ROUND ${n}`;
  match.bannerColor = '#ffd23f';
  match.subBanner = '';
  match.bannerFrames = 55;
  match.hitstop = 0;
  match.shake = 0;
}

function startMatch(mode) {
  match.mode = mode;
  match.fighters[0].roundsWon = 0;
  match.fighters[1].roundsWon = 0;
  match.winner = null;
  match.cpu = { frames: 0, plan: null };
  startRound(1);
  sfx.round();
  startDrone();
}

function roundWinner() {
  const [pyra, glacia] = match.fighters;
  if (!pyra.isAlive && !glacia.isAlive) return 'draw';
  if (!pyra.isAlive) return glacia;
  if (!glacia.isAlive) return pyra;
  if (match.timer <= 0) {
    if (pyra.health === glacia.health) return 'draw';
    return pyra.health > glacia.health ? pyra : glacia;
  }
  return undefined;
}

function scoreLine() {
  return `${match.fighters[0].roundsWon} : ${match.fighters[1].roundsWon}`;
}

function endRound(winner) {
  const [pyra, glacia] = match.fighters;
  match.phase = 'round-end';
  if (winner === 'draw') {
    match.banner = 'DRAW';
    match.subBanner = 'The round is fought again';
    match.bannerColor = '#f5e9d0';
  } else {
    winner.roundsWon++;
    winner.state = STATE.win;
    const ko = !pyra.isAlive || !glacia.isAlive;
    match.banner = ko ? 'K.O.!' : 'TIME UP';
    match.bannerColor = ko ? '#ffd23f' : '#f5e9d0';
    match.subBanner = `${winner.def.name} takes the round — ${scoreLine()}`;
    if (ko) {
      match.hitstop = 24;
      match.shake = 12;
      sfx.ko();
    } else {
      sfx.round();
    }
  }
  match.bannerFrames = 80;
}

function finishRoundEnd() {
  const [pyra, glacia] = match.fighters;
  if (pyra.roundsWon >= ROUNDS_TO_WIN || glacia.roundsWon >= ROUNDS_TO_WIN) {
    match.winner = pyra.roundsWon >= ROUNDS_TO_WIN ? pyra : glacia;
    match.phase = 'over';
    match.banner = '';
    match.subBanner = '';
    return;
  }
  startRound(match.round + 1);
}

/** The CPU re-decides every 8–18 frames: walk in, strike in range, block or jump a bolt. */
function cpuPad() {
  const cpu = match.cpu;
  const me = match.fighters[1];
  const foe = match.fighters[0];
  if (cpu.frames <= 0 || !cpu.plan) {
    cpu.frames = 8 + Math.floor(Math.random() * 11);
    const dist = Math.abs(foe.x - me.x);
    const toward = foe.x > me.x ? 1 : -1;
    const plan = { move: 0, block: false, jump: false, jab: false, heavy: false, special: false, dash: false };
    const incoming = match.projectiles.find((p) => p.owner === foe && Math.abs(p.x - me.x) < 300 && Math.sign(p.vx) === -Math.sign(p.x - me.x));
    if (incoming) {
      if (Math.random() < 0.5) plan.block = true; else plan.jump = true;
    } else if (dist > 150) {
      plan.move = toward;
      if (Math.random() < 0.18) plan.dash = true;
    } else if (dist > 120) {
      plan.move = toward;
      if (Math.random() < 0.3) plan.heavy = true;
    } else {
      const roll = Math.random();
      if (roll < 0.34) plan.jab = true;
      else if (roll < 0.52) plan.heavy = true;
      else if (roll < 0.66 && me.meter >= 25) plan.special = true;
      else if (roll < 0.82) plan.block = true;
      else plan.move = -toward;
    }
    cpu.plan = plan;
    return { ...plan };
  }
  cpu.frames--;
  // Held inputs persist for the plan's life; strikes fire once, on decision.
  return { ...cpu.plan, jab: false, heavy: false, special: false, dash: false, jump: false };
}

function handleMenuKeys() {
  if (wasPressed('Digit1')) startMatch('cpu');
  else if (wasPressed('Digit2')) startMatch('versus');
  else if (wasPressed('KeyR') && match.phase === 'over') startMatch(match.mode);
  else if (wasPressed('KeyM')) toggleMute();
  else if (wasPressed('Escape') && match.phase !== 'title' && match.phase !== 'over') {
    match.paused = !match.paused;
  }
}

function handleClicks() {
  const click = takeClick();
  if (!click) return;
  startDrone();
  for (const b of match.buttons) {
    if (click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h) {
      if (b.id === 'cpu') startMatch('cpu');
      else if (b.id === 'versus') startMatch('versus');
      else if (b.id === 'rematch') startMatch(match.mode);
      return;
    }
  }
}

function stepWorld(dt) {
  match.timeSec += dt;
  handleMenuKeys();
  handleClicks();

  if (match.paused) return;

  if (match.phase === 'intro') {
    if (--match.bannerFrames <= 0) {
      match.phase = 'fight-intro';
      match.banner = 'FIGHT!';
      match.bannerColor = '#ffd23f';
      match.subBanner = '';
      match.bannerFrames = 30;
      sfx.round();
    }
    return;
  }

  if (match.phase === 'fight-intro') {
    if (--match.bannerFrames <= 0) {
      match.phase = 'fight';
      match.banner = 'FIGHT!';
      match.bannerFrames = 30;
    }
    return;
  }

  if (match.phase === 'round-end') {
    if (--match.bannerFrames <= 0) finishRoundEnd();
    return;
  }

  if (match.phase !== 'fight') return;

  // The FIGHT! banner counts down through the fight phase, then clears.
  if (match.bannerFrames > 0) {
    match.bannerFrames--;
    if (match.bannerFrames === 0) match.banner = '';
  }

  if (match.hitstop > 0) {
    match.hitstop--;
    return;
  }

  const [pyra, glacia] = match.fighters;
  const pad1 = readPad(KEYS_P1);
  const pad2 = match.mode === 'cpu' ? cpuPad() : readPad(KEYS_P2);

  pyra.step(dt, pad1, glacia);
  glacia.step(dt, pad2, pyra);
  separateBodies(pyra, glacia);

  // A special leaves the hands exactly on its startup frame.
  for (const f of match.fighters) {
    if (f.state === STATE.attack && f.attackKind === 'special' && !f.attackFired && f.stateFrames === MOVES.special.startup) {
      match.projectiles.push(spawnProjectile(f));
      f.attackFired = true;
      sfx.special();
    }
  }

  const events = [];
  resolveCombat(pyra, glacia, events, match.particles);
  stepProjectiles(match.projectiles, pyra, glacia, events, match.particles, dt);
  stepParticles(match.particles, dt);
  trickleMeter(pyra, glacia, dt);

  for (const event of events) {
    if (event.type === 'hit') sfx.jab();
    else if (event.type === 'block') sfx.block();
    else if (event.type === 'ko') sfx.ko();
    match.hitstop = Math.max(match.hitstop, event.hitstop);
    match.shake = Math.max(match.shake, event.shake || 0);
  }

  match.timer -= dt;
  if (match.timer <= 0) match.timer = 0;
  const winner = roundWinner();
  if (winner !== undefined) endRound(winner);
}

attachInput(canvas);

if (shotName) {
  stageShot(shotName, match);
  match.shot = true;
}

let last = performance.now();
let accumulator = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let elapsed = now - last;
  last = now;
  if (elapsed > 250) elapsed = 250;
  accumulator += elapsed;
  const stepMs = 1000 / 60;
  while (accumulator >= stepMs) {
    accumulator -= stepMs;
    if (match.shot) {
      match.timeSec += 1 / 60;
    } else {
      stepWorld(1 / 60);
    }
    endFrameInput();
  }
  render(ctx, match, match.shake, match.timeSec);
  if (match.shake > 0) match.shake = Math.max(0, match.shake - 0.7);
}
requestAnimationFrame(frame);
window.__gameReady = true;
