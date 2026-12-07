// RPG 시제품 v0.1 — 1단계: 캐릭터 이동 (키보드 + 가상 조이스틱)
'use strict';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

// 방(전투 공간) 크기: 화면과 상관없이 고정된 게임 좌표
const ROOM = { w: 1280, h: 720 };  // 가로 화면 기준 (16:9)

const player = {
  x: ROOM.w / 2, y: ROOM.h / 2,
  r: 18,          // 반지름
  speed: 260,     // 초당 이동 거리
  vx: 0, vy: 0,
  facing: 0,      // 바라보는 방향(라디안)
  bob: 0,         // 걸을 때 통통 튀는 효과용 시간
};

// ---------- 입력 ----------
const keys = new Set();
addEventListener('keydown', e => keys.add(e.key.toLowerCase()));
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));

// 가상 조이스틱: 화면 왼쪽 절반 어디든 누르면 그 자리가 중심
const stick = { active: false, id: null, cx: 0, cy: 0, dx: 0, dy: 0, max: 60 };

canvas.addEventListener('pointerdown', e => {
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

// ---------- 화면 크기 맞추기 ----------
// 가로 화면 기준: 화면 세로에 게임 좌표 약 520만큼 보이게 (캐릭터가 적당히 크게)
let scale = 1, offX = 0, offY = 0;
function resize() {
  const dpr = devicePixelRatio || 1;
  canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  scale = innerHeight / 520;
  // 세로 화면이면 안내 표시 (게임은 가로 전용)
  document.getElementById('rotate').style.display = innerHeight > innerWidth ? 'flex' : 'none';
}

// 폰에서 첫 터치 때 전체화면 + 가로 고정 시도 (안드로이드 크롬에서 동작, 아이폰은 직접 돌려야 함)
let triedLock = false;
addEventListener('pointerdown', async () => {
  if (triedLock || !matchMedia('(pointer: coarse)').matches) return;
  triedLock = true;
  try {
    if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
    if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape');
  } catch (_) { /* 지원 안 하는 기기는 그냥 넘어감 */ }
}, { passive: true });

// 카메라: 캐릭터를 따라가되 방 밖은 보여 주지 않음
function updateCamera() {
  const viewW = innerWidth / scale, viewH = innerHeight / scale;
  const camX = viewW >= ROOM.w ? (ROOM.w - viewW) / 2
    : Math.max(0, Math.min(ROOM.w - viewW, player.x - viewW / 2));
  const camY = viewH >= ROOM.h ? (ROOM.h - viewH) / 2
    : Math.max(0, Math.min(ROOM.h - viewH, player.y - viewH / 2));
  offX = -camX * scale; offY = -camY * scale;
}
addEventListener('resize', resize);
resize();

// ---------- 업데이트 ----------
function update(dt) {
  const inp = readInput();
  // 부드럽게 가속·감속
  const accel = 12;
  player.vx += (inp.x * player.speed - player.vx) * Math.min(1, accel * dt);
  player.vy += (inp.y * player.speed - player.vy) * Math.min(1, accel * dt);
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  // 벽에 막히기
  player.x = Math.max(player.r, Math.min(ROOM.w - player.r, player.x));
  player.y = Math.max(player.r, Math.min(ROOM.h - player.r, player.y));

  const moving = Math.hypot(player.vx, player.vy) > 20;
  if (moving) {
    player.facing = Math.atan2(player.vy, player.vx);
    player.bob += dt * 12;
  } else {
    player.bob = 0;
  }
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
  ctx.strokeStyle = '#2d2839';
  ctx.lineWidth = 1;
  for (let x = 0; x <= ROOM.w; x += 64) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, ROOM.h); ctx.stroke(); }
  for (let y = 0; y <= ROOM.h; y += 64) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(ROOM.w, y); ctx.stroke(); }
  // 벽 테두리
  ctx.strokeStyle = '#6b5f8f';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, ROOM.w - 6, ROOM.h - 6);

  // 플레이어 (그림 한 장 + 코드 움직임 원칙: 지금은 동그라미)
  const hop = Math.abs(Math.sin(player.bob)) * 5;
  // 그림자
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(player.x, player.y + player.r * 0.8, player.r * 0.9, player.r * 0.35, 0, 0, Math.PI * 2); ctx.fill();
  // 몸통
  ctx.fillStyle = '#7fd1ff';
  ctx.beginPath(); ctx.arc(player.x, player.y - hop, player.r, 0, Math.PI * 2); ctx.fill();
  // 바라보는 방향 표시
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(player.x + Math.cos(player.facing) * player.r * 0.55,
          player.y - hop + Math.sin(player.facing) * player.r * 0.55, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // 조이스틱 (화면 좌표)
  if (stick.active) {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(stick.cx, stick.cy, stick.max, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath(); ctx.arc(stick.cx + stick.dx, stick.cy + stick.dy, 24, 0, Math.PI * 2); ctx.fill();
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
window.__game = { player, ROOM };
