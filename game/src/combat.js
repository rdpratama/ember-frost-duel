// Combat resolution: melee reach, projectiles, sparks, meter flow and the
// push-apart that keeps two bodies from sharing one spot.

import { ARENA, FIGHTER, MOVES, PROJECTILE, METER_GAIN_ON_HIT_TAKEN } from './config.js';

export class Projectile {
  constructor(owner, x, y) {
    this.owner = owner;
    this.x = x;
    this.y = y;
    this.vx = owner.facing * PROJECTILE.speed;
    this.radius = PROJECTILE.radius;
    this.life = PROJECTILE.lifeSeconds;
    this.dead = false;
  }

  step(dt) {
    this.x += this.vx * dt;
    this.life -= dt;
    if (this.life <= 0 || this.x < ARENA.x0 - 40 || this.x > ARENA.x1 + 40) this.dead = true;
  }
}

export class Particle {
  constructor(x, y, vx, vy, life, color, size) {
    this.x = x; this.y = y; this.vx = vx; this.vy = vy;
    this.life = life; this.maxLife = life; this.color = color; this.size = size;
  }

  step(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vy += 500 * dt;
    this.life -= dt;
  }
}

/** Radial spark burst at a hit point. */
export function burst(particles, x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
    const speed = 120 + Math.random() * 320;
    particles.push(new Particle(
      x, y,
      Math.cos(angle) * speed, Math.sin(angle) * speed - 60,
      0.25 + Math.random() * 0.3, color, 2 + Math.random() * 3,
    ));
  }
}

export function spawnProjectile(attacker) {
  return new Projectile(attacker, attacker.x + attacker.facing * 44, attacker.y - 96);
}

function bodiesOverlap(a, b) {
  return Math.abs(a.x - b.x) < FIGHTER.width && Math.abs(a.y - b.y) < FIGHTER.height;
}

/** Melee reach: from the attacker's facing edge, plus vertical overlap. */
function meleeConnects(attacker, defender) {
  if (!attacker.attackIsActive() || attacker.attackFired) return false;
  const move = MOVES[attacker.attackKind];
  if (!move || move.range === 0) return false;
  const forward = (defender.x - attacker.x) * attacker.facing;
  if (forward <= 0) return false;
  const gap = forward - FIGHTER.width;
  if (gap > move.range) return false;
  return attacker.top < defender.y && defender.top < attacker.y;
}

function landHit(attacker, defender, move, blocked, events, particles) {
  const ko = defender.takeHit(move.damage, move.knockback * attacker.facing, blocked);
  attacker.addMeter(move.meter);
  if (!blocked) defender.addMeter(METER_GAIN_ON_HIT_TAKEN);
  const impactX = (attacker.x + defender.x) / 2;
  const impactY = defender.y - 100;
  burst(particles, impactX, impactY, blocked ? '#9fd8ff' : attacker.def.spark, blocked ? 6 : 14);
  events.push({
    type: ko ? 'ko' : blocked ? 'block' : 'hit',
    hitstop: move.hitstop,
    shake: ko ? 12 : move === MOVES.heavy ? 6 : 0,
  });
  return ko;
}

/** One melee pass for both fighters, then every live projectile. */
export function resolveCombat(a, b, events, particles) {
  for (const [attacker, defender] of [[a, b], [b, a]]) {
    if (attacker.state === 'ko' || defender.state === 'ko') continue;
    if (!meleeConnects(attacker, defender)) continue;
    const move = MOVES[attacker.attackKind];
    const blocked = defender.isBlocking && defender.facing === -attacker.facing;
    attacker.attackFired = true;
    landHit(attacker, defender, move, blocked, events, particles);
  }
}

export function stepProjectiles(projectiles, a, b, events, particles, dt) {
  for (const p of projectiles) {
    p.step(dt);
    if (p.dead) continue;
    const defender = p.owner === a ? b : a;
    if (defender.state === 'ko') continue;
    const near = Math.abs(p.x - defender.x) < FIGHTER.width / 2 + p.radius;
    const tall = p.y > defender.top - p.radius && p.y < defender.y + p.radius;
    if (!near || !tall) continue;
    const blocked = defender.isBlocking && Math.sign(p.vx) === -defender.facing;
    p.dead = true;
    landHit(p.owner, defender, MOVES.special, blocked, events, particles);
  }
  for (let i = projectiles.length - 1; i >= 0; i--) {
    if (projectiles[i].dead) projectiles.splice(i, 1);
  }
}

export function stepParticles(particles, dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    particles[i].step(dt);
    if (particles[i].life <= 0) particles.splice(i, 1);
  }
}

/** Push two overlapping bodies apart so they never share one spot. */
export function separateBodies(a, b) {
  if (a.state === 'ko' || b.state === 'ko') return;
  if (!bodiesOverlap(a, b)) return;
  const push = (FIGHTER.width - Math.abs(a.x - b.x)) / 2 + 0.5;
  const dir = a.x <= b.x ? -1 : 1;
  a.x += dir * push;
  b.x -= dir * push;
  const half = FIGHTER.width / 2;
  a.x = Math.max(ARENA.x0 + half, Math.min(ARENA.x1 - half, a.x));
  b.x = Math.max(ARENA.x0 + half, Math.min(ARENA.x1 - half, b.x));
}

/** Both fighters slowly gain meter, even while nothing lands. */
export function trickleMeter(a, b, dt) {
  const gain = 1.2 * dt;
  a.addMeter(gain);
  b.addMeter(gain);
}
