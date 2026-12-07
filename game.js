// RPG 시제품 v0.1 — 2단계: 적 + 자동 조준 기본 공격 + 타격감
'use strict';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const ROOM = { w: 1280, h: 720 };  // 가로 화면 기준 (16:9)

// ---------- 게임 상태 ----------
let player, enemies, bullets, particles, spawnTimer, kills, shake, gameOver;

function reset() {
  player = {
    x: ROOM.w / 2, y: ROOM.h / 2, r: 18, speed: 260,
    vx: 0, vy: 0, facing: 0, bob: 0,
    hp: 5, maxHp: 5, invuln: 0,
    fireCd: 0, fireRate: 0.4, range: 420,
  };
  enemies = []; bullets = []; particles = [];
  spawnTimer = 1; kills = 0; shake = 0; gameOver = false;
}
reset();

// ---------- 입력 ----------
const keys = new Set();
addEventListener('keydown', e => {
  keys.add(e.key.toLowerCase());
  if (gameOver && (e.key === 'r' || e.key === 'R' || e.key === 'Enter')) reset();
});
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));

// 가상 조이스틱: 화면 왼쪽 절반 어디든 누르면 그 자리가 중심
const stick = { active: false, id: null, cx: 0, cy: 0, dx: 0, dy: 0, max: 60 };

canvas.addEventListener('pointerdown', e => {
  if (gameOver) { reset(); return; }
  if (e.clientX < innerWidth / 2 && !stick.active) {
    stick.active = true; stick.id = e.pointerId;
    stick.cx = e.clientX; stick.cy = e.clientY; stick.dx = stick.dy = 0;
    canvas.setPointerCapture(e.pointerId);
  }
});
canvas.addEventListener('pointermove', e => {
  if (!stick.active || e.pointerId !== stick.id) return;
  let dx = e.clientX - stick.cx, dy = e.clientY - stick.cy;
  const len = Math.hypot(dx, dy);
  if (len > stick.max) { dx = dx / len * stick.max; dy = dy / len * stick.max; }
  stick.dx = dx; stick.dy = dy;
});
const endStick = e => {
  if (e.pointerId === stick.id) { stick.active = false; stick.id = null; stick.dx = stick.dy = 0; }
};
canvas.addEventListener('pointerup', endStick);
canvas.addEventListener('pointercancel', endStick);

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

// ---------- 화면 크기·카메라 ----------
let scale = 1, offX = 0, offY = 0;
function resize() {
  const dpr = devicePixelRatio || 1;
  canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  scale = innerHeight / 520;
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
  const viewW = innerWidth / scale, viewH = innerHeight / scale;
  const camX = viewW >= ROOM.w ? (ROOM.w - viewW) / 2
    : Math.max(0, Math.min(ROOM.w - viewW, player.x - viewW / 2));
  const camY = viewH >= ROOM.h ? (ROOM.h - viewH) / 2
    : Math.max(0, Math.min(ROOM.h - viewH, player.y - viewH / 2));
  // 화면 흔들림
  const sx = (Math.random() - 0.5) * shake, sy = (Math.random() - 0.5) * shake;
  offX = -(camX + sx) * scale; offY = -(camY + sy) * scale;
}

// ---------- 적 ----------
function spawnEnemy() {
  // 방 가장자리 중 플레이어와 먼 곳에서 등장
  let x, y, tries = 0;
  do {
    const side = Math.floor(Math.random() * 4);
    x = side === 0 ? 30 : side === 1 ? ROOM.w - 30 : 30 + Math.random() * (ROOM.w - 60);
    y = side === 2 ? 30 : side === 3 ? ROOM.h - 30 : 30 + Math.random() * (ROOM.h - 60);
    if (side < 2) y = 30 + Math.random() * (ROOM.h - 60);
    tries++;
  } while (Math.hypot(x - player.x, y - player.y) < 300 && tries < 10);
  enemies.push({ x, y, size: 26, speed: 95 + Math.random() * 40, hp: 3, flash: 0, kx: 0, ky: 0, spawnT: 0.4 });
}

// ---------- 입자 ----------
function burst(x, y, color, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, s = speed * (0.3 + Math.random() * 0.7);
    particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.4 + Math.random() * 0.3, max: 0.7, color, size: 2 + Math.random() * 3 });
  }
}

// ---------- 업데이트 ----------
function update(dt) {
  shake = Math.max(0, shake - dt * 40);
  for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.9; p.vy *= 0.9; p.life -= dt; }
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

  // 자동 조준: 사거리 안의 가장 가까운 적
  let target = null, best = player.range;
  for (const e of enemies) {
    if (e.spawnT > 0) continue;
    const d = Math.hypot(e.x - player.x, e.y - player.y);
    if (d < best) { best = d; target = e; }
  }
  if (target) player.facing = Math.atan2(target.y - player.y, target.x - player.x);
  else if (moving) player.facing = Math.atan2(player.vy, player.vx);

  // 자동 발사
  player.fireCd -= dt;
  if (target && player.fireCd <= 0) {
    player.fireCd = player.fireRate;
    const a = player.facing;
    bullets.push({ x: player.x + Math.cos(a) * 22, y: player.y + Math.sin(a) * 22, vx: Math.cos(a) * 700, vy: Math.sin(a) * 700, life: 0.8 });
  }

  // 탄
  for (const b of bullets) {
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    if (b.x < 0 || b.y < 0 || b.x > ROOM.w || b.y > ROOM.h) b.life = 0;
    for (const e of enemies) {
      if (b.life <= 0 || e.hp <= 0 || e.spawnT > 0) continue;
      if (Math.abs(b.x - e.x) < e.size / 2 + 5 && Math.abs(b.y - e.y) < e.size / 2 + 5) {
        b.life = 0;
        e.hp -= 1; e.flash = 0.1;
        const len = Math.hypot(b.vx, b.vy);
        e.kx += b.vx / len * 260; e.ky += b.vy / len * 260;   // 넉백
        burst(b.x, b.y, '#ffffff', 4, 120);
        if (e.hp <= 0) { kills++; shake = Math.max(shake, 7); burst(e.x, e.y, '#ff6b6b', 16, 260); }
      }
    }
  }
  bullets = bullets.filter(b => b.life > 0);

  // 적 이동·충돌
  for (const e of enemies) {
    e.flash = Math.max(0, e.flash - dt);
    if (e.spawnT > 0) { e.spawnT -= dt; continue; }
    const dx = player.x - e.x, dy = player.y - e.y, d = Math.hypot(dx, dy) || 1;
    e.x += (dx / d * e.speed + e.kx) * dt;
    e.y += (dy / d * e.speed + e.ky) * dt;
    e.kx *= 0.85; e.ky *= 0.85;
    e.x = Math.max(e.size / 2, Math.min(ROOM.w - e.size / 2, e.x));
    e.y = Math.max(e.size / 2, Math.min(ROOM.h - e.size / 2, e.y));
    // 플레이어와 부딪힘
    if (player.invuln <= 0 && d < player.r + e.size / 2) {
      player.hp -= 1; player.invuln = 1; shake = 10;
      player.vx -= dx / d * 300; player.vy -= dy / d * 300;
      burst(player.x, player.y, '#7fd1ff', 10, 200);
      if (player.hp <= 0) { gameOver = true; bullets = []; burst(player.x, player.y, '#7fd1ff', 30, 320); }
    }
  }
  // 적끼리 너무 겹치지 않게 살짝 밀어내기
  for (let i = 0; i < enemies.length; i++) for (let j = i + 1; j < enemies.length; j++) {
    const a = enemies[i], b = enemies[j];
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, min = (a.size + b.size) / 2;
    if (d < min) { const push = (min - d) / 2; a.x -= dx / d * push; a.y -= dy / d * push; b.x += dx / d * push; b.y += dy / d * push; }
  }
  enemies = enemies.filter(e => e.hp > 0);

  // 적 생성 (시간이 지날수록 조금씩 빨라짐)
  spawnTimer -= dt;
  if (spawnTimer <= 0) { spawnEnemy(); spawnTimer = Math.max(0.6, 1.5 - kills * 0.02); }
}

// ---------- 그리기 ----------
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
    ctx.fillStyle = e.flash > 0 ? '#ffffff' : '#e5484d';
    ctx.fillRect(e.x - s / 2, e.y - s / 2, s, s);
    ctx.globalAlpha = 1;
  }

  // 탄
  ctx.fillStyle = '#fff6c2';
  for (const b of bullets) { ctx.beginPath(); ctx.arc(b.x, b.y, 5, 0, Math.PI * 2); ctx.fill(); }

  // 플레이어
  if (!gameOver) {
    const blink = player.invuln > 0 && Math.floor(player.invuln * 12) % 2 === 0;
    const hop = Math.abs(Math.sin(player.bob)) * 5;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(player.x, player.y + player.r * 0.8, player.r * 0.9, player.r * 0.35, 0, 0, Math.PI * 2); ctx.fill();
    if (!blink) {
      ctx.fillStyle = '#7fd1ff';
      ctx.beginPath(); ctx.arc(player.x, player.y - hop, player.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(player.x + Math.cos(player.facing) * player.r * 0.55, player.y - hop + Math.sin(player.facing) * player.r * 0.55, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 입자
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // HUD: 체력·처치 수
  for (let i = 0; i < player.maxHp; i++) {
    ctx.fillStyle = i < player.hp ? '#ff6b6b' : '#3a3346';
    ctx.fillRect(12 + i * 22, 30, 16, 16);
  }
  ctx.fillStyle = '#e8e2ff'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'right';
  ctx.fillText(`처치 ${kills}`, innerWidth - 14, 44);
  ctx.textAlign = 'left';

  // 조이스틱
  if (stick.active && !gameOver) {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(stick.cx, stick.cy, stick.max, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath(); ctx.arc(stick.cx + stick.dx, stick.cy + stick.dy, 24, 0, Math.PI * 2); ctx.fill();
  }

  // 게임 오버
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

// 테스트용으로 상태를 밖에서 볼 수 있게
Object.defineProperty(window, '__game', { get: () => ({ player, enemies, bullets, kills, gameOver, ROOM }) });
