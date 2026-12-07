// RPG 시제품 v0.1 — 3단계: 공격 버튼 + 첫 스킬(불꽃탄) + 불 입자
'use strict';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const ROOM = { w: 1280, h: 720 };  // 가로 화면 기준 (16:9)

// ---------- 스킬 정의 (4단계 조립 시스템의 뼈대: 형태 + 속성 + 추가 효과) ----------
const ELEMENTS = {
  fire: { name: '불', color: '#ff8a3d', glow: '#ffd36b', dot: { dps: 1.2, time: 3 } },  // 화상: 초당 피해
};
const FORMS = {
  projectile: { name: '투사체', speed: 480, radius: 11, damage: 2, cooldown: 1.2 },
};
let skill = { form: 'projectile', element: 'fire', mods: [] };

// ---------- 게임 상태 ----------
let player, enemies, bullets, particles, spawnTimer, kills, shake, gameOver;

function reset() {
  player = {
    x: ROOM.w / 2, y: ROOM.h / 2, r: 18, speed: 260,
    vx: 0, vy: 0, facing: 0, bob: 0,
    hp: 5, maxHp: 5, invuln: 0,
    fireCd: 0, fireRate: 0.28, range: 1500,  // 방 전체가 보이므로 사거리도 방 전체
    skillCd: 0,
  };
  enemies = []; bullets = []; particles = [];
  spawnTimer = 1; kills = 0; shake = 0; gameOver = false;
}
reset();

// ---------- 입력 ----------
const keys = new Set();
let attackHeldKey = false;
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  keys.add(k);
  if (gameOver && (k === 'r' || k === 'enter')) reset();
  if (k === ' ' || k === 'j') attackHeldKey = true;
  if (k === 'k' || k === '1') castSkill();
});
addEventListener('keyup', e => {
  const k = e.key.toLowerCase();
  keys.delete(k);
  if (k === ' ' || k === 'j') attackHeldKey = false;
});

// 화면 버튼 (오른쪽 아래)
const btn = {
  attack: { x: 0, y: 0, r: 58, label: '공격' },
  skill: { x: 0, y: 0, r: 42, label: '불꽃' },
};
const attackPointers = new Set();

// 가상 조이스틱: 화면 왼쪽 절반 어디든 누르면 그 자리가 중심
const stick = { active: false, id: null, cx: 0, cy: 0, dx: 0, dy: 0, max: 60 };

canvas.addEventListener('pointerdown', e => {
  if (gameOver) { reset(); return; }
  if (e.clientX < innerWidth / 2) {
    if (!stick.active) {
      stick.active = true; stick.id = e.pointerId;
      stick.cx = e.clientX; stick.cy = e.clientY; stick.dx = stick.dy = 0;
      canvas.setPointerCapture(e.pointerId);
    }
    return;
  }
  // 오른쪽: 스킬 버튼 판정 (버튼 근처를 넉넉하게 인정)
  if (Math.hypot(e.clientX - btn.skill.x, e.clientY - btn.skill.y) < btn.skill.r + 14) { castSkill(); return; }
  // 오른쪽 나머지 영역은 전부 공격 버튼으로 취급 (엄지가 빗나가도 쏘게)
  attackPointers.add(e.pointerId);
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', e => {
  if (!stick.active || e.pointerId !== stick.id) return;
  let dx = e.clientX - stick.cx, dy = e.clientY - stick.cy;
  const len = Math.hypot(dx, dy);
  if (len > stick.max) { dx = dx / len * stick.max; dy = dy / len * stick.max; }
  stick.dx = dx; stick.dy = dy;
});
const endPointer = e => {
  if (e.pointerId === stick.id) { stick.active = false; stick.id = null; stick.dx = stick.dy = 0; }
  attackPointers.delete(e.pointerId);
};
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);

function readInput() {
  let x = 0, y = 0;
  if (keys.has('a') || keys.has('arrowleft')) x -= 1;
  if (keys.has('d') || keys.has('arrowright')) x += 1;
  if (keys.has('w') || keys.has('arrowup')) y -= 1;
  if (keys.has('s') || keys.has('arrowdown')) y += 1;
  if (stick.active) { x += stick.dx / stick.max; y += stick.dy / stick.max; }
  const len = Math.hypot(x, y);
  if (len > 1) { x /= len; y /= len; }
  return { x, y };
}
const attacking = () => attackHeldKey || attackPointers.size > 0;

// ---------- 화면 크기·카메라 ----------
let scale = 1, offX = 0, offY = 0;
function resize() {
  const dpr = devicePixelRatio || 1;
  canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  // 줌아웃: 방 전체가 한 화면에 보이게
  scale = Math.min(innerWidth / ROOM.w, innerHeight / ROOM.h);
  btn.attack.x = innerWidth - 90; btn.attack.y = innerHeight - 90;
  btn.skill.x = innerWidth - 200; btn.skill.y = innerHeight - 64;
  document.getElementById('rotate').style.display = innerHeight > innerWidth ? 'flex' : 'none';
}
addEventListener('resize', resize);
resize();

let triedLock = false;
addEventListener('pointerdown', async () => {
  if (triedLock || !matchMedia('(pointer: coarse)').matches) return;
  triedLock = true;
  try {
    if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
    if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape');
  } catch (_) { /* 지원 안 하는 기기는 그냥 넘어감 */ }
}, { passive: true });

function updateCamera() {
  const sx = (Math.random() - 0.5) * shake, sy = (Math.random() - 0.5) * shake;
  offX = (innerWidth - ROOM.w * scale) / 2 + sx * scale;
  offY = (innerHeight - ROOM.h * scale) / 2 + sy * scale;
}

// ---------- 조준 ----------
function nearestEnemy() {
  let target = null, best = player.range;
  for (const e of enemies) {
    if (e.spawnT > 0) continue;
    const d = Math.hypot(e.x - player.x, e.y - player.y);
    if (d < best) { best = d; target = e; }
  }
  return target;
}

// ---------- 스킬 ----------
function castSkill() {
  if (gameOver || player.skillCd > 0) return;
  const form = FORMS[skill.form], el = ELEMENTS[skill.element];
  player.skillCd = form.cooldown;
  const t = nearestEnemy();
  const a = t ? Math.atan2(t.y - player.y, t.x - player.x) : player.facing;
  player.facing = a;
  bullets.push({
    kind: 'skill', element: skill.element,
    x: player.x + Math.cos(a) * 24, y: player.y + Math.sin(a) * 24,
    vx: Math.cos(a) * form.speed, vy: Math.sin(a) * form.speed,
    r: form.radius, damage: form.damage, life: 1.6, color: el.color,
  });
  shake = Math.max(shake, 3);
  burst(player.x + Math.cos(a) * 24, player.y + Math.sin(a) * 24, el.glow, 8, 140, 'fire');
}

// ---------- 적 ----------
function spawnEnemy() {
  let x, y, tries = 0;
  do {
    const side = Math.floor(Math.random() * 4);
    if (side < 2) { x = side === 0 ? 30 : ROOM.w - 30; y = 30 + Math.random() * (ROOM.h - 60); }
    else { y = side === 2 ? 30 : ROOM.h - 30; x = 30 + Math.random() * (ROOM.w - 60); }
    tries++;
  } while (Math.hypot(x - player.x, y - player.y) < 300 && tries < 10);
  enemies.push({ x, y, size: 26, speed: 95 + Math.random() * 40, hp: 3, flash: 0, kx: 0, ky: 0, spawnT: 0.4, burn: 0, burnTick: 0 });
}

function damageEnemy(e, amount, kx, ky) {
  e.hp -= amount; e.flash = 0.1;
  e.kx += kx; e.ky += ky;
  if (e.hp <= 0 && !e.dead) {
    e.dead = true; kills++;
    shake = Math.max(shake, 7);
    burst(e.x, e.y, '#ff6b6b', 16, 260);
    if (e.burn > 0) burst(e.x, e.y, '#ffb347', 10, 200, 'fire');
  }
}

// ---------- 입자 ----------
// type 'fire': 위로 떠오르며 빛나는 불꽃
function burst(x, y, color, n, speed, type) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, s = speed * (0.3 + Math.random() * 0.7);
    particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.4 + Math.random() * 0.3, max: 0.7, color, size: 2 + Math.random() * 3, type });
  }
}
function flame(x, y, spread, size) {
  const colors = ['#ffd36b', '#ff9f43', '#ff6b3d'];
  particles.push({
    x: x + (Math.random() - 0.5) * spread, y: y + (Math.random() - 0.5) * spread,
    vx: (Math.random() - 0.5) * 30, vy: -40 - Math.random() * 50,
    life: 0.25 + Math.random() * 0.25, max: 0.5,
    color: colors[Math.floor(Math.random() * 3)], size: size * (0.6 + Math.random() * 0.6), type: 'fire',
  });
}

// ---------- 업데이트 ----------
function update(dt) {
  shake = Math.max(0, shake - dt * 40);
  for (const p of particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
    if (p.type === 'fire') { p.vx *= 0.95; p.vy *= 0.97; } else { p.vx *= 0.9; p.vy *= 0.9; }
  }
  particles = particles.filter(p => p.life > 0);
  if (gameOver) return;

  // 이동
  const inp = readInput();
  const accel = 12;
  player.vx += (inp.x * player.speed - player.vx) * Math.min(1, accel * dt);
  player.vy += (inp.y * player.speed - player.vy) * Math.min(1, accel * dt);
  player.x = Math.max(player.r, Math.min(ROOM.w - player.r, player.x + player.vx * dt));
  player.y = Math.max(player.r, Math.min(ROOM.h - player.r, player.y + player.vy * dt));
  const moving = Math.hypot(player.vx, player.vy) > 20;
  player.bob = moving ? player.bob + dt * 12 : 0;
  player.invuln = Math.max(0, player.invuln - dt);
  player.skillCd = Math.max(0, player.skillCd - dt);

  // 조준: 가까운 적이 있으면 그쪽, 없으면 이동 방향
  const target = nearestEnemy();
  if (target) player.facing = Math.atan2(target.y - player.y, target.x - player.x);
  else if (moving) player.facing = Math.atan2(player.vy, player.vx);

  // 공격 버튼을 누르고 있는 동안 발사
  player.fireCd -= dt;
  if (attacking() && player.fireCd <= 0) {
    player.fireCd = player.fireRate;
    const a = player.facing + (Math.random() - 0.5) * 0.06;
    bullets.push({ kind: 'basic', x: player.x + Math.cos(a) * 22, y: player.y + Math.sin(a) * 22, vx: Math.cos(a) * 720, vy: Math.sin(a) * 720, r: 5, damage: 1, life: 0.9 });
    // 반동: 쏘는 반대쪽으로 살짝
    player.vx -= Math.cos(a) * 25; player.vy -= Math.sin(a) * 25;
  }

  // 탄
  for (const b of bullets) {
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    if (b.kind === 'skill') { flame(b.x, b.y, b.r, 7); flame(b.x, b.y, b.r, 5); }
    if (b.x < 0 || b.y < 0 || b.x > ROOM.w || b.y > ROOM.h) {
      if (b.kind === 'skill') burst(b.x, b.y, '#ffb347', 12, 180, 'fire');
      b.life = 0;
    }
    for (const e of enemies) {
      if (b.life <= 0 || e.dead || e.spawnT > 0) continue;
      if (Math.abs(b.x - e.x) < e.size / 2 + b.r && Math.abs(b.y - e.y) < e.size / 2 + b.r) {
        b.life = 0;
        const len = Math.hypot(b.vx, b.vy);
        const push = b.kind === 'skill' ? 380 : 220;
        if (b.kind === 'skill') {
          const el = ELEMENTS[b.element];
          e.burn = el.dot.time;   // 화상 걸기 (다시 맞으면 시간 갱신)
          burst(b.x, b.y, '#ffd36b', 18, 260, 'fire');
          shake = Math.max(shake, 5);
        } else {
          burst(b.x, b.y, '#ffffff', 4, 120);
        }
        damageEnemy(e, b.damage, b.vx / len * push, b.vy / len * push);
      }
    }
  }
  bullets = bullets.filter(b => b.life > 0);

  // 적 이동·화상·충돌
  for (const e of enemies) {
    e.flash = Math.max(0, e.flash - dt);
    if (e.spawnT > 0) { e.spawnT -= dt; continue; }
    if (e.burn > 0 && !e.dead) {
      e.burn -= dt; e.burnTick -= dt;
      if (Math.random() < dt * 25) flame(e.x, e.y - 6, e.size * 0.8, 5);
      if (e.burnTick <= 0) {
        e.burnTick = 0.5;
        damageEnemy(e, ELEMENTS.fire.dot.dps * 0.5, 0, 0);
      }
    }
    const dx = player.x - e.x, dy = player.y - e.y, d = Math.hypot(dx, dy) || 1;
    e.x += (dx / d * e.speed + e.kx) * dt;
    e.y += (dy / d * e.speed + e.ky) * dt;
    e.kx *= 0.85; e.ky *= 0.85;
    e.x = Math.max(e.size / 2, Math.min(ROOM.w - e.size / 2, e.x));
    e.y = Math.max(e.size / 2, Math.min(ROOM.h - e.size / 2, e.y));
    if (!e.dead && player.invuln <= 0 && d < player.r + e.size / 2) {
      player.hp -= 1; player.invuln = 1; shake = 10;
      player.vx -= dx / d * 300; player.vy -= dy / d * 300;
      burst(player.x, player.y, '#7fd1ff', 10, 200);
      if (player.hp <= 0) { gameOver = true; bullets = []; attackPointers.clear(); burst(player.x, player.y, '#7fd1ff', 30, 320); }
    }
  }
  for (let i = 0; i < enemies.length; i++) for (let j = i + 1; j < enemies.length; j++) {
    const a = enemies[i], b = enemies[j];
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, min = (a.size + b.size) / 2;
    if (d < min) { const push = (min - d) / 2; a.x -= dx / d * push; a.y -= dy / d * push; b.x += dx / d * push; b.y += dy / d * push; }
  }
  enemies = enemies.filter(e => !e.dead);

  spawnTimer -= dt;
  if (spawnTimer <= 0) { spawnEnemy(); spawnTimer = Math.max(0.55, 1.4 - kills * 0.02); }
}

// ---------- 그리기 ----------
function drawButton(b, active, cdRatio, color) {
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = active ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.12)';
  ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.stroke();
  if (cdRatio > 0) {   // 쿨타임: 어둡게 덮고 줄어드는 부채꼴
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.beginPath(); ctx.moveTo(b.x, b.y);
    ctx.arc(b.x, b.y, b.r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * cdRatio); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#ffffff'; ctx.font = `bold ${Math.round(b.r * 0.38)}px sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(b.label, b.x, b.y);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.globalAlpha = 1;
}

function draw() {
  ctx.fillStyle = '#15131c';
  ctx.fillRect(0, 0, innerWidth, innerHeight);

  ctx.save();
  ctx.translate(offX, offY);
  ctx.scale(scale, scale);

  // 바닥
  ctx.fillStyle = '#24202f';
  ctx.fillRect(0, 0, ROOM.w, ROOM.h);
  ctx.strokeStyle = '#2d2839'; ctx.lineWidth = 1;
  for (let x = 0; x <= ROOM.w; x += 64) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, ROOM.h); ctx.stroke(); }
  for (let y = 0; y <= ROOM.h; y += 64) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(ROOM.w, y); ctx.stroke(); }
  ctx.strokeStyle = '#6b5f8f'; ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, ROOM.w - 6, ROOM.h - 6);

  // 적
  for (const e of enemies) {
    const s = e.size * (e.spawnT > 0 ? 1 - e.spawnT / 0.4 : 1);
    ctx.globalAlpha = e.spawnT > 0 ? 0.5 : 1;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(e.x - s / 2 + 3, e.y - s / 2 + 5, s, s);
    ctx.fillStyle = e.flash > 0 ? '#ffffff' : e.burn > 0 ? '#f0703a' : '#e5484d';
    ctx.fillRect(e.x - s / 2, e.y - s / 2, s, s);
    ctx.globalAlpha = 1;
  }

  // 기본 탄
  ctx.fillStyle = '#fff6c2';
  for (const b of bullets) if (b.kind === 'basic') { ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill(); }

  // 플레이어
  if (!gameOver) {
    const blink = player.invuln > 0 && Math.floor(player.invuln * 12) % 2 === 0;
    const hop = Math.abs(Math.sin(player.bob)) * 5;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(player.x, player.y + player.r * 0.8, player.r * 0.9, player.r * 0.35, 0, 0, Math.PI * 2); ctx.fill();
    if (!blink) {
      ctx.fillStyle = '#7fd1ff';
      ctx.beginPath(); ctx.arc(player.x, player.y - hop, player.r, 0, Math.PI * 2); ctx.fill();
      // 무기(조준 방향 막대)
      ctx.strokeStyle = '#e8e2ff'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(player.x + Math.cos(player.facing) * 10, player.y - hop + Math.sin(player.facing) * 10);
      ctx.lineTo(player.x + Math.cos(player.facing) * 30, player.y - hop + Math.sin(player.facing) * 30);
      ctx.stroke(); ctx.lineCap = 'butt';
    }
  }

  // 입자 + 스킬 탄 (불은 빛나게 겹쳐 그리기)
  ctx.globalCompositeOperation = 'lighter';
  for (const b of bullets) if (b.kind === 'skill') {
    const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r * 2.2);
    g.addColorStop(0, '#fff2c0'); g.addColorStop(0.4, b.color); g.addColorStop(1, 'rgba(255,100,40,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 2.2, 0, Math.PI * 2); ctx.fill();
  }
  for (const p of particles) if (p.type === 'fire') {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (0.4 + p.life / p.max * 0.6), 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
  for (const p of particles) if (p.type !== 'fire') {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // HUD
  for (let i = 0; i < player.maxHp; i++) {
    ctx.fillStyle = i < player.hp ? '#ff6b6b' : '#3a3346';
    ctx.fillRect(12 + i * 22, 30, 16, 16);
  }
  ctx.fillStyle = '#e8e2ff'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'right';
  ctx.fillText(`처치 ${kills}`, innerWidth - 14, 44);
  ctx.textAlign = 'left';

  // 버튼
  if (!gameOver) {
    drawButton(btn.attack, attacking(), 0, '#e8e2ff');
    drawButton(btn.skill, false, player.skillCd / FORMS[skill.form].cooldown, ELEMENTS[skill.element].color);
  }

  // 조이스틱
  if (stick.active && !gameOver) {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(stick.cx, stick.cy, stick.max, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath(); ctx.arc(stick.cx + stick.dx, stick.cy + stick.dy, 24, 0, Math.PI * 2); ctx.fill();
  }

  if (gameOver) {
    ctx.fillStyle = 'rgba(10,8,16,0.6)';
    ctx.fillRect(0, 0, innerWidth, innerHeight);
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center';
    ctx.font = 'bold 36px sans-serif';
    ctx.fillText('쓰러졌다!', innerWidth / 2, innerHeight / 2 - 20);
    ctx.font = '18px sans-serif';
    ctx.fillText(`처치 ${kills} · 화면을 누르거나 R키로 다시 하기`, innerWidth / 2, innerHeight / 2 + 20);
    ctx.textAlign = 'left';
  }
}

// ---------- 루프 ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  updateCamera();
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// 테스트용
Object.defineProperty(window, '__game', { get: () => ({ player, enemies, bullets, kills, gameOver, ROOM, btn }) });
