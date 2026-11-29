// All drawing: the dusk bridge stage, two vector fighters, projectiles and
// sparks, the HUD, banners and the title / end / pause overlays.

import { VIEW, ARENA, MAX_HEALTH, MAX_METER, ROUNDS_TO_WIN, FIGHTER_DEFS } from './config.js';

const GOLD = '#ffd23f';
const CREAM = '#f5e9d0';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'center', weight = 'bold') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function outlinedText(ctx, str, x, y, size, color, align = 'center') {
  ctx.font = `bold ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 12);
  ctx.strokeStyle = 'rgba(12, 4, 20, 0.85)';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function drawStage(ctx, timeSec) {
  // Dusk sky.
  const sky = ctx.createLinearGradient(0, 0, 0, ARENA.ground);
  sky.addColorStop(0, '#1b1035');
  sky.addColorStop(0.55, '#4a2350');
  sky.addColorStop(1, '#8a3b2e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, ARENA.ground + 4);

  // Moon with halo and craters.
  const halo = ctx.createRadialGradient(1000, 130, 20, 1000, 130, 190);
  halo.addColorStop(0, 'rgba(255, 236, 180, 0.5)');
  halo.addColorStop(1, 'rgba(255, 236, 180, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(800, -60, 400, 380);
  ctx.fillStyle = '#ffedb8';
  ctx.beginPath();
  ctx.arc(1000, 130, 68, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(214, 178, 110, 0.55)';
  for (const [cx, cy, r] of [[978, 108, 12], [1022, 148, 16], [1006, 96, 8]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Two mountain ridges.
  ctx.fillStyle = '#2c1740';
  ctx.beginPath();
  ctx.moveTo(0, ARENA.ground);
  ctx.lineTo(0, 470); ctx.lineTo(180, 330); ctx.lineTo(360, 460);
  ctx.lineTo(560, 350); ctx.lineTo(760, 480); ctx.lineTo(980, 360);
  ctx.lineTo(1180, 470); ctx.lineTo(1280, 400); ctx.lineTo(1280, ARENA.ground);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3a1e52';
  ctx.beginPath();
  ctx.moveTo(0, ARENA.ground);
  ctx.lineTo(0, 530); ctx.lineTo(240, 430); ctx.lineTo(480, 520);
  ctx.lineTo(720, 440); ctx.lineTo(960, 530); ctx.lineTo(1280, 450);
  ctx.lineTo(1280, ARENA.ground);
  ctx.closePath(); ctx.fill();

  // Stone bridge deck and rails.
  ctx.fillStyle = '#5d4a3a';
  ctx.fillRect(0, ARENA.ground, VIEW.width, 120);
  ctx.fillStyle = '#6d5844';
  for (let x = 0; x < VIEW.width; x += 64) ctx.fillRect(x, ARENA.ground, 2, 120);
  ctx.fillStyle = '#7d6750';
  ctx.fillRect(0, ARENA.ground, VIEW.width, 6);
  ctx.fillStyle = '#3c2f26';
  for (let x = 40; x < VIEW.width; x += 160) {
    ctx.fillRect(x, ARENA.ground - 46, 8, 46);
  }
  ctx.fillStyle = '#4a3a2e';
  ctx.fillRect(0, ARENA.ground - 52, VIEW.width, 8);

  // Lantern posts with flickering glow.
  for (const [lx, phase] of [[130, 0], [1150, 2.1]]) {
    const flicker = 0.75 + 0.25 * Math.sin(timeSec * 7 + phase);
    const glow = ctx.createRadialGradient(lx, ARENA.ground - 92, 4, lx, ARENA.ground - 92, 90);
    glow.addColorStop(0, `rgba(255, 190, 90, ${0.5 * flicker})`);
    glow.addColorStop(1, 'rgba(255, 190, 90, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 90, ARENA.ground - 182, 180, 180);
    ctx.fillStyle = '#2e2118';
    ctx.fillRect(lx - 4, ARENA.ground - 130, 8, 130);
    ctx.fillStyle = '#ffb347';
    roundRect(ctx, lx - 16, ARENA.ground - 128, 32, 40, 6);
    ctx.fill();
    ctx.fillStyle = '#2e2118';
    ctx.fillRect(lx - 20, ARENA.ground - 134, 40, 8);
    ctx.fillRect(lx - 20, ARENA.ground - 86, 40, 6);
  }

  // Drifting embers and snow.
  for (let i = 0; i < 42; i++) {
    const ex = (i * 97 + 53) % VIEW.width;
    const ey = (ARENA.ground - ((i * 173 + timeSec * (14 + (i % 5) * 6)) % ARENA.ground));
    ctx.fillStyle = i % 2 ? 'rgba(255, 150, 60, 0.8)' : 'rgba(190, 230, 255, 0.7)';
    ctx.beginPath();
    ctx.arc(ex, ey, i % 3 === 0 ? 2.4 : 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWeapon(ctx, f, handX, handY, pose) {
  const def = f.def;
  ctx.save();
  ctx.translate(handX, handY);
  if (def.id === 'pyra') {
    // Sword: blade forward, angled by pose.
    const angle = pose === 'heavy' ? -1.1 : pose === 'jab' ? 0.1 : 0.5;
    ctx.rotate(angle * f.facing);
    ctx.strokeStyle = '#e8e8f0';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(58 * f.facing, 0); ctx.stroke();
    ctx.strokeStyle = def.trim;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(58 * f.facing, 0); ctx.stroke();
    ctx.fillStyle = '#8a6a2f';
    ctx.fillRect(-4, -3, 10, 6);
  } else {
    // Spear: long shaft with a bright head.
    const angle = pose === 'heavy' ? -0.9 : pose === 'jab' ? 0.05 : 0.35;
    ctx.rotate(angle * f.facing);
    ctx.strokeStyle = '#7a5a34';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-26 * f.facing, 0); ctx.lineTo(64 * f.facing, 0); ctx.stroke();
    ctx.fillStyle = def.glow;
    ctx.beginPath();
    ctx.moveTo(64 * f.facing, -7); ctx.lineTo(82 * f.facing, 0); ctx.lineTo(64 * f.facing, 7);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function drawFighter(ctx, f, timeSec) {
  const def = f.def;
  const x = f.x;
  const feet = f.y;
  const dir = f.facing;

  // Gold aura ring while the special is ready.
  if (f.meter >= 25 && f.state !== 'ko') {
    const pulse = 0.35 + 0.15 * Math.sin(timeSec * 5);
    ctx.strokeStyle = `rgba(255, 210, 63, ${pulse})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, feet - 74, 52, 82, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.save();
  if (f.state === 'ko') {
    // Lying flat, head away from the foe.
    ctx.translate(x, feet - 10);
    ctx.rotate(-1.45 * dir);
    ctx.translate(0, 10);
  } else {
    ctx.translate(x, feet);
    if (f.state === 'dash') ctx.rotate(0.16 * dir);
    if (f.state === 'hit') ctx.rotate(-0.08 * dir);
    if (f.state === 'win') ctx.translate(0, -Math.abs(Math.sin(timeSec * 4)) * 6);
  }

  const walkSwing = f.state === 'walk' ? Math.sin(f.stateFrames * 0.55) * 12 : 0;
  const crouch = f.state === 'block' ? 8 : 0;
  const hipY = -78 + crouch;
  const shoulderY = -118 + crouch;
  const headY = -134 + crouch;

  // Legs.
  ctx.strokeStyle = def.dark;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  const legSpread = f.state === 'ko' ? 4 : 10;
  ctx.beginPath(); ctx.moveTo(0, hipY); ctx.lineTo(-legSpread + walkSwing, -4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, hipY); ctx.lineTo(legSpread - walkSwing, -4); ctx.stroke();

  // Tabard torso, belt, shoulder guards.
  ctx.fillStyle = def.body;
  roundRect(ctx, -23, shoulderY, 46, 46, 8);
  ctx.fill();
  ctx.fillStyle = def.trim;
  ctx.fillRect(-23, shoulderY + 18, 46, 4);
  ctx.fillStyle = '#d8b25a';
  ctx.fillRect(-23, hipY - 4, 46, 8);
  ctx.fillStyle = def.dark;
  ctx.beginPath(); ctx.arc(-20, shoulderY + 4, 10, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(20, shoulderY + 4, 10, 0, Math.PI * 2); ctx.fill();

  // Head: flame spikes for Pyra, ice crown for Glacia.
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath(); ctx.arc(dir * 3, headY, 15, 0, Math.PI * 2); ctx.fill();
  if (def.id === 'pyra') {
    ctx.fillStyle = def.trim;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(dir * 3 + i * 10 - 6, headY - 10);
      ctx.lineTo(dir * 3 + i * 10, headY - 30 - Math.abs(i) * -4);
      ctx.lineTo(dir * 3 + i * 10 + 6, headY - 10);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = def.glow;
    ctx.beginPath();
    ctx.moveTo(dir * 3 - 4, headY - 12);
    ctx.lineTo(dir * 3, headY - 26);
    ctx.lineTo(dir * 3 + 4, headY - 12);
    ctx.closePath(); ctx.fill();
  } else {
    ctx.fillStyle = def.glow;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(dir * 3 + i * 11 - 5, headY - 11);
      ctx.lineTo(dir * 3 + i * 11, headY - 30);
      ctx.lineTo(dir * 3 + i * 11 + 5, headY - 11);
      ctx.closePath(); ctx.fill();
    }
  }
  // Eyes look toward the foe.
  ctx.fillStyle = '#1a1020';
  ctx.beginPath(); ctx.arc(dir * 8, headY - 2, 2.2, 0, Math.PI * 2); ctx.fill();

  // Arms and weapon, posed by state.
  const front = dir;
  const handNear = { x: front * 18, y: shoulderY + 22 };
  let handFar = { x: front * 26, y: shoulderY + 14 };
  let pose = 'idle';
  if (f.state === 'attack') {
    pose = f.attackKind;
    if (f.attackKind === 'jab') handFar = { x: front * 52, y: shoulderY + 10 };
    if (f.attackKind === 'heavy') handFar = { x: front * 22, y: shoulderY - 34 };
    if (f.attackKind === 'special') handFar = { x: front * 48, y: shoulderY + 12 };
  } else if (f.state === 'block') {
    pose = 'block';
    handFar = { x: front * 34, y: shoulderY + 8 };
  } else if (f.state === 'win') {
    handFar = { x: front * 20, y: shoulderY - 44 };
  } else if (f.state === 'jump') {
    handFar = { x: front * 24, y: shoulderY - 18 };
  }

  // Back arm.
  ctx.strokeStyle = def.body;
  ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(-front * 14, shoulderY + 8); ctx.lineTo(handNear.x - front * 12, handNear.y + 8); ctx.stroke();

  // Front arm + weapon.
  ctx.beginPath(); ctx.moveTo(front * 14, shoulderY + 8); ctx.lineTo(handFar.x, handFar.y); ctx.stroke();
  drawWeapon(ctx, f, handFar.x, handFar.y, pose);

  // Heavy slash arc.
  if (f.state === 'attack' && f.attackKind === 'heavy' && f.attackIsActive()) {
    ctx.strokeStyle = def.id === 'pyra' ? 'rgba(255, 180, 80, 0.85)' : 'rgba(160, 220, 255, 0.85)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(front * 30, shoulderY, 62, -1.2 * front, 0.9 * front, front < 0);
    ctx.stroke();
  }

  // Special palms-forward glow.
  if (f.state === 'attack' && f.attackKind === 'special') {
    const glow = ctx.createRadialGradient(handFar.x, handFar.y, 2, handFar.x, handFar.y, 30);
    glow.addColorStop(0, 'rgba(255,255,255,0.95)');
    glow.addColorStop(0.4, def.projectile);
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(handFar.x, handFar.y, 30, 0, Math.PI * 2); ctx.fill();
  }

  // Block shield arc.
  if (f.state === 'block') {
    ctx.strokeStyle = 'rgba(120, 190, 255, 0.9)';
    ctx.fillStyle = 'rgba(120, 190, 255, 0.18)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(front * 40, shoulderY + 6, 34, -Math.PI / 2.4, Math.PI / 2.4);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }

  ctx.restore();
}

function drawProjectiles(ctx, projectiles) {
  for (const p of projectiles) {
    const glow = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.radius + 14);
    glow.addColorStop(0, '#ffffff');
    glow.addColorStop(0.35, p.owner.def.projectile);
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.radius + 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(p.x, p.y, 7, 0, Math.PI * 2); ctx.fill();
  }
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function healthBar(ctx, x, y, w, frac, flip, low) {
  ctx.fillStyle = '#160a1c';
  ctx.strokeStyle = '#8a6a2f';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, 26, 5);
  ctx.fill(); ctx.stroke();
  if (frac > 0) {
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#ffd23f');
    grad.addColorStop(0.55, '#ff7a2f');
    grad.addColorStop(1, '#d42a1a');
    ctx.fillStyle = grad;
    const fw = Math.max(0, w * frac);
    if (flip) {
      roundRect(ctx, x + w - fw, y + 2, fw, 22, 4);
    } else {
      roundRect(ctx, x + 2, y + 2, fw - 2 > 0 ? fw - 2 : 0, 22, 4);
    }
    ctx.fill();
  }
  if (low) {
    const blink = 0.25 + 0.25 * Math.sin(Date.now() / 120);
    ctx.fillStyle = `rgba(255, 40, 30, ${blink})`;
    roundRect(ctx, x + 2, y + 2, w - 4, 22, 4);
    ctx.fill();
  }
}

function drawHud(ctx, match) {
  const [pyra, glacia] = match.fighters;
  healthBar(ctx, 40, 26, 520, pyra.health / MAX_HEALTH, false, pyra.health <= 25);
  healthBar(ctx, 720, 26, 520, glacia.health / MAX_HEALTH, true, glacia.health <= 25);

  text(ctx, `${FIGHTER_DEFS.pyra.name} — ${FIGHTER_DEFS.pyra.title}`, 40, 66, 16, CREAM, 'left');
  text(ctx, `${FIGHTER_DEFS.glacia.name} — ${FIGHTER_DEFS.glacia.title}`, 1240, 66, 16, CREAM, 'right');

  // Round pips under each bar.
  for (let i = 0; i < ROUNDS_TO_WIN; i++) {
    ctx.fillStyle = i < pyra.roundsWon ? GOLD : 'rgba(245, 233, 208, 0.25)';
    ctx.beginPath(); ctx.arc(52 + i * 26, 88, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = i < glacia.roundsWon ? GOLD : 'rgba(245, 233, 208, 0.25)';
    ctx.beginPath(); ctx.arc(1228 - i * 26, 88, 8, 0, Math.PI * 2); ctx.fill();
  }

  // Timer in a gold-ringed circle.
  ctx.fillStyle = '#160a1c';
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(640, 42, 30, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  text(ctx, String(Math.max(0, Math.ceil(match.timer))), 640, 44, 28, '#ffffff');

  // Meter bars at the bottom, label above, SPECIAL READY below.
  for (const [fighter, x, align] of [[pyra, 40, 'left'], [glacia, 840, 'right']]) {
    const w = 400;
    text(ctx, `METER — ${fighter.def.id === 'pyra' ? 'H' : '/'} for ${fighter.def.specialName}`, x, 652, 14, CREAM, align);
    ctx.fillStyle = '#160a1c';
    ctx.strokeStyle = '#8a6a2f';
    ctx.lineWidth = 2;
    roundRect(ctx, x, 664, w, 12, 4);
    ctx.fill(); ctx.stroke();
    const mw = w * (fighter.meter / MAX_METER);
    if (mw > 0) {
      ctx.fillStyle = fighter.def.glow;
      roundRect(ctx, x + 1, 665, Math.max(0, mw - 2), 10, 3);
      ctx.fill();
    }
    if (fighter.meter >= 25) {
      text(ctx, 'SPECIAL READY', x + w / 2, 694, 15, GOLD);
    }
  }
}

function drawBanner(ctx, match) {
  if (!match.banner) return;
  outlinedText(ctx, match.banner, 640, 300, 84, match.bannerColor || GOLD);
  if (match.subBanner) outlinedText(ctx, match.subBanner, 640, 372, 28, CREAM);
}

function drawTitle(ctx, match) {
  ctx.fillStyle = 'rgba(10, 6, 20, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  outlinedText(ctx, 'EMBER & FROST', 640, 150, 76, GOLD);
  text(ctx, 'DUEL OF THE LAST LANTERN', 640, 212, 30, CREAM);
  text(ctx, 'PYRA the Ember Knight  vs  GLACIA the Frost Warden', 640, 262, 22, '#ffd9a0');
  text(ctx, 'Best of 3 rounds · 60 seconds a round · first to 2 round wins', 640, 296, 17, CREAM);

  match.buttons = [];
  const buttons = [
    { id: 'cpu', label: '1P vs CPU  (press 1)', x: 390, y: 340, w: 220, h: 56 },
    { id: 'versus', label: '2 PLAYERS  (press 2)', x: 670, y: 340, w: 220, h: 56 },
  ];
  for (const b of buttons) {
    ctx.fillStyle = '#c62f1e';
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 3;
    roundRect(ctx, b.x, b.y, b.w, b.h, 10);
    ctx.fill(); ctx.stroke();
    text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, 18, '#ffffff');
    match.buttons.push(b);
  }

  text(ctx, 'P1 — A/D move · W jump · S block · F jab · G heavy · H special · Shift dash', 640, 450, 17, CREAM);
  text(ctx, 'P2 — Arrows move/jump/block · , jab · . heavy · / special · Right Shift dash', 640, 478, 17, CREAM);
  text(ctx, 'M mute · Esc pause · R rematch', 640, 512, 17, '#c9b8a0');
  text(ctx, 'Block to chip only 1 damage · land hits to fill your meter · 25 meter fires a bolt', 640, 556, 16, '#c9b8a0');
}

function drawEnd(ctx, match) {
  ctx.fillStyle = 'rgba(10, 6, 20, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const winner = match.winner;
  const name = winner ? winner.def.name : 'NO ONE';
  outlinedText(ctx, `${name} WINS`, 640, 260, 72, GOLD);
  text(ctx, `${name.toLowerCase()} takes the Last Lantern.`, 640, 330, 26, CREAM);
  text(ctx, `Final rounds — ${match.fighters[0].roundsWon} : ${match.fighters[1].roundsWon}`, 640, 372, 20, CREAM);
  const b = { id: 'rematch', label: 'REMATCH  (press R)', x: 530, y: 420, w: 220, h: 56 };
  ctx.fillStyle = '#c62f1e';
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 3;
  roundRect(ctx, b.x, b.y, b.w, b.h, 10);
  ctx.fill(); ctx.stroke();
  text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, 18, '#ffffff');
  match.buttons = [b];
}

export function render(ctx, match, shake, timeSec) {
  ctx.save();
  if (shake > 0) {
    ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  }
  drawStage(ctx, timeSec);
  for (const f of match.fighters) drawFighter(ctx, f, timeSec);
  drawProjectiles(ctx, match.projectiles);
  drawParticles(ctx, match.particles);
  ctx.restore();

  if (match.phase !== 'title') drawHud(ctx, match);
  drawBanner(ctx, match);
  if (match.phase === 'title') drawTitle(ctx, match);
  if (match.phase === 'over') drawEnd(ctx, match);
  if (match.paused && match.phase !== 'title') {
    ctx.fillStyle = 'rgba(10, 6, 20, 0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    outlinedText(ctx, 'PAUSED', 640, 340, 64, CREAM);
    text(ctx, 'Esc to resume', 640, 400, 20, CREAM);
  }
}
