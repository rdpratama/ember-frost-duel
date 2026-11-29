// Screenshot staging: pose the match through the game's own state so each
// ?shot= scene is a real frame of the game, not a mock-up.

import { ARENA, MOVES, MAX_HEALTH } from './config.js';
import { STATE } from './fighter.js';
import { spawnProjectile } from './combat.js';

function place(match, pyra, glacia) {
  match.fighters[0].reset(pyra.x, pyra.facing);
  match.fighters[1].reset(glacia.x, glacia.facing);
  match.projectiles.length = 0;
  match.particles.length = 0;
  match.hitstop = 0;
  match.shake = 0;
  match.banner = '';
  match.subBanner = '';
  match.bannerFrames = 0;
}

export function stageShot(name, match) {
  const [pyra, glacia] = match.fighters;
  match.mode = 'versus';
  match.paused = false;

  if (name === 'fight') {
    match.phase = 'fight';
    match.round = 1;
    match.timer = 47;
    place(match, { x: 560, facing: 1 }, { x: 700, facing: -1 });
    pyra.health = 82; pyra.meter = 58; pyra.roundsWon = 1;
    glacia.health = 64; glacia.meter = 31; glacia.roundsWon = 0;
    pyra.state = STATE.block;
    glacia.state = STATE.attack;
    glacia.attackKind = 'jab';
    glacia.stateFrames = MOVES.jab.startup;
    return;
  }

  if (name === 'special') {
    match.phase = 'fight';
    match.round = 2;
    match.timer = 33;
    place(match, { x: 480, facing: 1 }, { x: 800, facing: -1 });
    pyra.health = 71; pyra.meter = 50; pyra.roundsWon = 1;
    glacia.health = 76; glacia.meter = 50; glacia.roundsWon = 1;
    // Meter first: the special costs 25, and the attack refuses below it.
    pyra.startAttack('special');
    glacia.startAttack('special');
    const boltA = spawnProjectile(pyra);
    boltA.x = 550;
    const boltB = spawnProjectile(glacia);
    boltB.x = 730;
    match.projectiles.push(boltA, boltB);
    return;
  }

  if (name === 'ko') {
    match.phase = 'round-end';
    match.round = 3;
    match.timer = 12;
    place(match, { x: 560, facing: 1 }, { x: 760, facing: -1 });
    pyra.health = 58; pyra.meter = 44; pyra.roundsWon = 2;
    glacia.health = 0; glacia.meter = 12; glacia.roundsWon = 1;
    pyra.state = STATE.win;
    glacia.state = STATE.ko;
    match.banner = 'K.O.!';
    match.subBanner = 'PYRA takes the round — 2 : 1';
    match.bannerColor = '#ffd23f';
    match.bannerFrames = 9999;
    return;
  }

  // 'title' and anything unknown: the title screen.
  match.phase = 'title';
  match.round = 1;
  match.timer = 60;
  place(match, { x: 470, facing: 1 }, { x: 810, facing: -1 });
  pyra.health = MAX_HEALTH; pyra.meter = 30; pyra.roundsWon = 0;
  glacia.health = MAX_HEALTH; glacia.meter = 45; glacia.roundsWon = 0;
}
