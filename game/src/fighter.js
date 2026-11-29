// One duellist: position, facing, health, meter and the state machine that
// turns pads into movement, attacks, blocks and knockback.

import { ARENA, FIGHTER, MOVES, MAX_HEALTH, MAX_METER, SPECIAL_METER_COST } from './config.js';

export const STATE = {
  idle: 'idle',
  walk: 'walk',
  jump: 'jump',
  dash: 'dash',
  block: 'block',
  attack: 'attack',
  hit: 'hit',
  ko: 'ko',
  win: 'win',
};

const BUSY_STATES = new Set([STATE.attack, STATE.hit, STATE.ko, STATE.win, STATE.dash]);

export class Fighter {
  constructor(def, x, facing) {
    this.def = def;
    this.reset(x, facing);
    this.roundsWon = 0;
  }

  reset(x, facing) {
    this.x = x;
    this.y = ARENA.ground;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.health = MAX_HEALTH;
    this.meter = 0;
    this.state = STATE.idle;
    this.stateFrames = 0;
    this.attackKind = null;
    this.attackFired = false;
    this.onGround = true;
  }

  get width() { return FIGHTER.width; }
  get height() { return FIGHTER.height; }
  get top() { return this.y - FIGHTER.height; }
  get isAlive() { return this.health > 0 && this.state !== STATE.ko; }
  get isBlocking() { return this.state === STATE.block; }

  get attackTotalFrames() {
    if (!this.attackKind) return 0;
    const m = MOVES[this.attackKind];
    return m.startup + m.active + m.recovery;
  }

  attackIsActive() {
    if (this.state !== STATE.attack || !this.attackKind) return false;
    const m = MOVES[this.attackKind];
    return this.stateFrames >= m.startup && this.stateFrames < m.startup + m.active;
  }

  startAttack(kind) {
    if (this.state !== STATE.idle && this.state !== STATE.walk && this.state !== STATE.block) return false;
    if (!this.onGround) return false;
    if (kind === 'special' && this.meter < SPECIAL_METER_COST) return false;
    if (kind === 'special') this.meter -= SPECIAL_METER_COST;
    this.state = STATE.attack;
    this.stateFrames = 0;
    this.attackKind = kind;
    this.attackFired = false;
    this.vx = 0;
    return true;
  }

  startDash(dir) {
    if (this.state !== STATE.idle && this.state !== STATE.walk) return false;
    if (!this.onGround) return false;
    this.state = STATE.dash;
    this.stateFrames = 0;
    this.vx = dir * FIGHTER.dashSpeed;
    return true;
  }

  startJump() {
    if (!this.onGround) return false;
    if (this.state !== STATE.idle && this.state !== STATE.walk && this.state !== STATE.block) return false;
    this.state = STATE.jump;
    this.vy = -FIGHTER.jumpSpeed;
    this.onGround = false;
    return true;
  }

  /** Apply a landed hit. Returns true when it KOs. */
  takeHit(damage, knockback, blocked) {
    if (this.state === STATE.ko) return false;
    if (blocked) {
      this.health = Math.max(0, this.health - 1);
      this.vx = knockback * 0.25;
    } else {
      this.health = Math.max(0, this.health - damage);
      this.vx = knockback;
      this.state = STATE.hit;
      this.stateFrames = 0;
      this.attackKind = null;
    }
    if (this.health <= 0) {
      this.health = 0;
      this.state = STATE.ko;
      this.stateFrames = 0;
      this.vx = knockback * 0.6;
      return true;
    }
    return false;
  }

  addMeter(amount) {
    this.meter = Math.max(0, Math.min(MAX_METER, this.meter + amount));
  }

  step(dt, pad, foe) {
    if (this.state === STATE.ko || this.state === STATE.win) {
      this.applyPhysics(dt);
      return;
    }

    // Face the foe whenever free to turn.
    if (foe && (this.state === STATE.idle || this.state === STATE.walk || this.state === STATE.block)) {
      this.facing = foe.x >= this.x ? 1 : -1;
    }

    switch (this.state) {
      case STATE.attack: {
        this.stateFrames++;
        if (this.stateFrames >= this.attackTotalFrames) {
          this.state = STATE.idle;
          this.stateFrames = 0;
          this.attackKind = null;
        }
        break;
      }
      case STATE.hit: {
        this.stateFrames++;
        this.vx *= 0.82;
        if (this.stateFrames >= FIGHTER.hitstunFrames) {
          this.state = STATE.idle;
          this.stateFrames = 0;
          this.vx = 0;
        }
        break;
      }
      case STATE.dash: {
        this.stateFrames++;
        if (this.stateFrames >= FIGHTER.dashFrames) {
          this.state = STATE.idle;
          this.stateFrames = 0;
          this.vx = 0;
        }
        break;
      }
      default: {
        if (!this.onGround) {
          this.state = STATE.jump;
        } else if (pad.block) {
          this.state = STATE.block;
          this.vx = 0;
        } else if (pad.move !== 0) {
          this.state = STATE.walk;
          this.vx = pad.move * FIGHTER.walkSpeed;
        } else {
          this.state = STATE.idle;
          this.vx = 0;
        }
        if (pad.jump) this.startJump();
        break;
      }
    }

    // Attacks and dashes are issued from any free state.
    if (this.state === STATE.idle || this.state === STATE.walk || this.state === STATE.block) {
      if (pad.dash && pad.move !== 0) this.startDash(pad.move);
      else if (pad.special) this.startAttack('special');
      else if (pad.heavy) this.startAttack('heavy');
      else if (pad.jab) this.startAttack('jab');
    }

    this.applyPhysics(dt);
  }

  applyPhysics(dt) {
    this.x += this.vx * dt;
    if (!this.onGround || this.vy !== 0) {
      this.vy += FIGHTER.gravity * dt;
      this.y += this.vy * dt;
      if (this.y >= ARENA.ground) {
        this.y = ARENA.ground;
        this.vy = 0;
        this.onGround = true;
        if (this.state === STATE.jump) {
          this.state = STATE.idle;
          this.stateFrames = 0;
        }
      } else {
        this.onGround = false;
      }
    }
    const half = FIGHTER.width / 2;
    if (this.x < ARENA.x0 + half) this.x = ARENA.x0 + half;
    if (this.x > ARENA.x1 - half) this.x = ARENA.x1 - half;
  }
}
