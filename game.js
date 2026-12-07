// RPG 시제품 v0.1 — 4단계: 스킬 조립 구조 (형태 + 속성 + 추가 효과) + 손맛 보강
'use strict';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const ROOM = { w: 1280, h: 720 };  // 가로 화면 기준 (16:9)

// ==================== 스킬 부품 ====================
// 속성: 맞은 적에게 거는 상태 이상 + 이펙트 색
const ELEMENTS = {
  fire: {
    name: '불', color: '#ff8a3d', glow: '#ffd36b',
    particles: ['#ffd36b', '#ff9f43', '#ff6b3d'], rise: true,
    apply(e) { e.burn = 3; },                      // 화상 3초 (초당 1.2 피해)
  },
  ice: {
    name: '얼음', color: '#6fd3ff', glow: '#e6fbff',
    particles: ['#e6fbff', '#9be7ff', '#5cc8ff'], rise: false,
    apply(e) {                                     // 둔화, 3번 쌓이면 빙결
      e.chill = 2;
      e.chillStacks = (e.chillStacks || 0) + 1;
      if (e.chillStacks >= 3) { e.frozen = 1.2; e.chillStacks = 0; burst(e.x, e.y, '#e6fbff', 14, 220, 'ice'); }
    },
  },
};
// 형태: 스킬이 어떻게 나가는지
const FORMS = {
  projectile: { name: '투사체', cooldown: 1.0 },
  blast: { name: '범위 폭발', cooldown: 1.6 },
};
// 추가 효과 (최대 2개) — 순서대로 돌아가며 선택
const MOD_SETS = [[], ['split'], ['homing'], ['split', 'homing']];
const MOD_NAMES = { split: '분열', homing: '추적' };

let skill = { form: 'projectile', element: 'fire', mods: [] };
let modIndex = 0;
const has = (mods, m) => mods.includes(m);

// ==================== 게임 상태 ====================
let player, enemies, bullets, zones, particles, spawnTimer, kills, shake, hitstop, gameOver, nextId;

function reset() {
  player = {
    x: ROOM.w / 2, y: ROOM.h / 2, r: 18, speed: 260,
    vx: 0, vy: 0, facing: 0, bob: 0,
    hp: 5, maxHp: 5, invuln: 0,
    fireCd: 0, fireRate: 0.28, range: 1500,  // 방 전체가 보이므로 사거리도 방 전체
    skillCd: 0,
  };
  enemies = []; bullets = []; zones = []; particles = [];
  spawnTimer = 1; kills = 0; shake = 0; hitstop = 0; gameOver = false; nextId = 1;
}
reset();

// ==================== 입력 ====================
const keys = new Set();
let attackHeldKey = false;
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  keys.add(k);
  if (gameOver && (k === 'r' || k === 'enter')) reset();
  if (k === ' ' || k === 'j') attackHeldKey = true;
  if (k === 'k' || k === '1') castSkill();
  if (k === 'z') cycle('form');
  if (k === 'x') cycle('element');
  if (k === 'c') cycle('mods');
});
addEventListener('keyup', e => {
  const k = e.key.toLowerCase();
  keys.delete(k);
  if (k === ' ' || k === 'j') attackHeldKey = false;
});

function cycle(part) {
  if (part === 'form') {
    const list = Object.keys(FORMS); skill.form = list[(list.indexOf(skill.form) + 1) % list.length];
  } else if (part === 'element') {
    const list = Object.keys(ELEMENTS); skill.element = list[(list.indexOf(skill.element) + 1) % list.length];
  } else {
    modIndex = (modIndex + 1) % MOD_SETS.length; skill.mods = MOD_SETS[modIndex];
  }
  player.skillCd = 0;
}

// 화면 버튼
const btn = {
  attack: { x: 0, y: 0, r: 58, label: '공격' },
  skill: { x: 0, y: 0, r: 42, label: '' },
};
// 임시 조합 바꾸기 버튼 (5단계에서 조립 화면으로 바뀜)
const pickers = [
  { part: 'form', x: 0, y: 0, w: 0, h: 34 },
  { part: 'element', x: 0, y: 0, w: 0, h: 34 },
  { part: 'mods', x: 0, y: 0, w: 0, h: 34 },
];
function pickerLabel(p) {
  if (p.part === 'form') return `형태: ${FORMS[skill.form].name}`;
  if (p.part === 'element') return `속성: ${ELEMENTS[skill.element].name}`;
  return `효과: ${skill.mods.length ? skill.mods.map(m => MOD_NAMES[m]).join('+') : '없음'}`;
}
const attackPointers = new Set();

const stick = { active: false, id: null, cx: 0, cy: 0, dx: 0, dy: 0, max: 60 };

canvas.addEventListener('pointerdown', e => {
  if (gameOver) { reset(); return; }
  for (const p of pickers) {
    if (e.clientX >= p.x && e.clientX <= p.x + p.w && e.clientY >= p.y && e.clientY <= p.y + p.h) { cycle(p.part); return; }
  }
  if (e.clientX < innerWidth / 2) {
    if (!stick.active) {
      stick.active = true; stick.id = e.pointerId;
      stick.cx = e.clientX; stick.cy = e.clientY; stick.dx = stick.dy = 0;
      canvas.setPointerCapture(e.pointerId);
    }
    return;
  }
  if (Math.hypot(e.clientX - btn.skill.x, e.clientY - btn.skill.y) < btn.skill.r + 14) { castSkill(); return; }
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

// ==================== 화면 크기·카메라 ====================
let scale = 1, offX = 0, offY = 0;
function resize() {
  const dpr = devicePixelRatio || 1;
  canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  scale = Math.min(innerWidth / ROOM.w, innerHeight / ROOM.h);
  btn.attack.x = innerWidth - 90; btn.attack.y = innerHeight - 90;
  btn.skill.x = innerWidth - 200; btn.skill.y = innerHeight - 64;
  // 조합 버튼: 위쪽 가운데에 나란히
  const w = Math.min(150, (innerWidth - 260) / 3), gap = 8;
  const total = w * 3 + gap * 2;
  pickers.forEach((p, i) => { p.w = w; p.x = innerWidth / 2 - total / 2 + i * (w + gap); p.y = 8; });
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

// ==================== 조준 ====================
function nearestEnemy(x, y, maxDist, ignore) {
  let target = null, best = maxDist;
  for (const e of enemies) {
    if (e.spawnT > 0 || e.dead || (ignore && ignore.has(e.id))) continue;
    const d = Math.hypot(e.x - x, e.y - y);
    if (d < best) { best = d; target = e; }
  }
  return target;
}

// ==================== 스킬 발동 ====================
function castSkill() {
  if (gameOver || player.skillCd > 0) return;
  const form = FORMS[skill.form], el = ELEMENTS[skill.element];
  player.skillCd = form.cooldown;
  const t = nearestEnemy(player.x, player.y, player.range);
  const a = t ? Math.atan2(t.y - player.y, t.x - player.x) : player.facing;
  player.facing = a;

  if (skill.form === 'projectile') {
    spawnProjectile(player.x + Math.cos(a) * 24, player.y + Math.sin(a) * 24, a, 480, 11, 2, skill.element, skill.mods, 0, null);
    shake = Math.max(shake, 3);
    burst(player.x + Math.cos(a) * 24, player.y + Math.sin(a) * 24, el.glow, 8, 140, skill.element);
  } else {
    // 범위 폭발: 적 발밑 (없으면 앞쪽 220)
    const x = t ? t.x : player.x + Math.cos(a) * 220;
    const y = t ? t.y : player.y + Math.sin(a) * 220;
    zones.push({ x, y, r: 90, t: 0.35, max: 0.35, damage: 2, element: skill.element, mods: skill.mods, gen: 0, follow: has(skill.mods, 'homing') ? t : null });
  }
}

function spawnProjectile(x, y, a, speed, r, damage, element, mods, gen, ignore) {
  bullets.push({
    kind: 'skill', element, mods, gen,
    x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
    r, damage, life: gen ? 0.7 : 1.6, ignore: ignore || new Set(),
  });
}

function detonate(z) {
  const el = ELEMENTS[z.element];
  let hit = 0;
  for (const e of enemies) {
    if (e.dead || e.spawnT > 0) continue;
    const d = Math.hypot(e.x - z.x, e.y - z.y);
    if (d < z.r + e.size / 2) {
      const dx = (e.x - z.x) / (d || 1), dy = (e.y - z.y) / (d || 1);
      hitEnemy(e, z.damage, z.element, dx * 320, dy * 320);
      hit++;
    }
  }
  // 터지는 이펙트: 원형으로 퍼지는 입자 + 충격파 고리
  for (let i = 0; i < (z.gen ? 16 : 34); i++) {
    const a = Math.random() * Math.PI * 2, s = z.r * (2 + Math.random() * 2.5);
    particles.push({ x: z.x, y: z.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.35 + Math.random() * 0.25, max: 0.6, color: el.particles[i % 3], size: 3 + Math.random() * 4, type: z.element });
  }
  particles.push({ x: z.x, y: z.y, vx: 0, vy: 0, life: 0.3, max: 0.3, color: el.glow, size: z.r, type: 'ring' });
  shake = Math.max(shake, z.gen ? 4 : 9);
  if (hit) hitstop = Math.max(hitstop, z.gen ? 0.02 : 0.05);
  if (has(z.mods, 'split') && z.gen === 0) {
    for (let i = 0; i < 3; i++) {
      const a = i / 3 * Math.PI * 2 + Math.random() * 0.5;
      zones.push({ x: z.x + Math.cos(a) * 110, y: z.y + Math.sin(a) * 110, r: 55, t: 0.25 + i * 0.08, max: 0.25 + i * 0.08, damage: 1, element: z.element, mods: z.mods, gen: 1, follow: null });
    }
  }
}

// ==================== 적 ====================
function spawnEnemy() {
  let x, y, tries = 0;
  do {
    const side = Math.floor(Math.random() * 4);
    if (side < 2) { x = side === 0 ? 30 : ROOM.w - 30; y = 30 + Math.random() * (ROOM.h - 60); }
    else { y = side === 2 ? 30 : ROOM.h - 30; x = 30 + Math.random() * (ROOM.w - 60); }
    tries++;
  } while (Math.hypot(x - player.x, y - player.y) < 300 && tries < 10);
  enemies.push({ id: nextId++, x, y, size: 26, speed: 95 + Math.random() * 40, hp: 3, flash: 0, pop: 0, kx: 0, ky: 0, spawnT: 0.4, burn: 0, burnTick: 0, chill: 0, chillStacks: 0, frozen: 0 });
}

// 스킬 명중: 피해 + 속성 효과
function hitEnemy(e, amount, element, kx, ky) {
  if (element) ELEMENTS[element].apply(e);
  damageEnemy(e, amount, e.frozen > 0 ? kx * 0.2 : kx, e.frozen > 0 ? ky * 0.2 : ky);
}

function damageEnemy(e, amount, kx, ky, quiet) {
  e.hp -= amount; e.flash = 0.1; e.pop = 0.15;
  e.kx += kx; e.ky += ky;
  if (!quiet) floatText(e.x, e.y - 18, amount);
  if (e.hp <= 0 && !e.dead) {
    e.dead = true; kills++;
    shake = Math.max(shake, 7); hitstop = Math.max(hitstop, 0.03);
    burst(e.x, e.y, '#ff6b6b', 16, 260);
    if (e.burn > 0) burst(e.x, e.y, '#ffb347', 10, 200, 'fire');
    if (e.frozen > 0 || e.chill > 0) burst(e.x, e.y, '#e6fbff', 12, 240, 'ice');
  }
}

// ==================== 입자 ====================
function burst(x, y, color, n, speed, type) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, s = speed * (0.3 + Math.random() * 0.7);
    particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.4 + Math.random() * 0.3, max: 0.7, color, size: 2 + Math.random() * 3, type });
  }
}
// 속성별 꼬리 입자 (불은 위로 떠오름, 얼음은 반짝이며 흩날림)
function trail(element, x, y, spread, size) {
  const el = ELEMENTS[element];
  particles.push({
    x: x + (Math.random() - 0.5) * spread, y: y + (Math.random() - 0.5) * spread,
    vx: (Math.random() - 0.5) * 40, vy: el.rise ? -40 - Math.random() * 50 : (Math.random() - 0.3) * 40,
    life: 0.25 + Math.random() * 0.25, max: 0.5,
    color: el.particles[Math.floor(Math.random() * 3)], size: size * (0.6 + Math.random() * 0.6), type: element,
  });
}
function floatText(x, y, amount) {
  const v = Math.round(amount * 10) / 10;
  particles.push({ x: x + (Math.random() - 0.5) * 10, y, vx: 0, vy: -70, life: 0.6, max: 0.6, color: '#ffffff', size: 0, type: 'text', text: String(v) });
}

// ==================== 업데이트 ====================
function update(dt) {
  shake = Math.max(0, shake - dt * 40);
  for (const p of particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
    const drag = p.type === 'fire' || p.type === 'ice' ? 0.95 : p.type === 'text' ? 0.97 : 0.9;
    p.vx *= drag; p.vy *= drag;
  }
  particles = particles.filter(p => p.life > 0);
  if (gameOver) return;

  // 역경직: 아주 잠깐 멈춤 (입자는 계속 움직임)
  if (hitstop > 0) { hitstop -= dt; return; }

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

  const target = nearestEnemy(player.x, player.y, player.range);
  if (target) player.facing = Math.atan2(target.y - player.y, target.x - player.x);
  else if (moving) player.facing = Math.atan2(player.vy, player.vx);

  // 기본 공격 (버튼 누르는 동안)
  player.fireCd -= dt;
  if (attacking() && player.fireCd <= 0) {
    player.fireCd = player.fireRate;
    const a = player.facing + (Math.random() - 0.5) * 0.06;
    bullets.push({ kind: 'basic', x: player.x + Math.cos(a) * 22, y: player.y + Math.sin(a) * 22, vx: Math.cos(a) * 720, vy: Math.sin(a) * 720, r: 5, damage: 1, life: 0.9 });
    player.vx -= Math.cos(a) * 25; player.vy -= Math.sin(a) * 25;
  }

  // 탄
  const spawned = [];
  for (const b of bullets) {
    // 추적: 가까운 적 쪽으로 휘어짐
    if (b.kind === 'skill' && has(b.mods, 'homing')) {
      const t = nearestEnemy(b.x, b.y, 500, b.ignore);
      if (t) {
        const want = Math.atan2(t.y - b.y, t.x - b.x), cur = Math.atan2(b.vy, b.vx), sp = Math.hypot(b.vx, b.vy);
        let diff = want - cur; while (diff > Math.PI) diff -= Math.PI * 2; while (diff < -Math.PI) diff += Math.PI * 2;
        const na = cur + Math.max(-6 * dt, Math.min(6 * dt, diff));
        b.vx = Math.cos(na) * sp; b.vy = Math.sin(na) * sp;
      }
    }
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    if (b.kind === 'skill') { trail(b.element, b.x, b.y, b.r, b.gen ? 5 : 7); if (!b.gen) trail(b.element, b.x, b.y, b.r, 5); }
    if (b.x < 0 || b.y < 0 || b.x > ROOM.w || b.y > ROOM.h) {
      if (b.kind === 'skill') burst(b.x, b.y, ELEMENTS[b.element].glow, 10, 180, b.element);
      b.life = 0;
    }
    for (const e of enemies) {
      if (b.life <= 0 || e.dead || e.spawnT > 0 || (b.ignore && b.ignore.has(e.id))) continue;
      if (Math.abs(b.x - e.x) < e.size / 2 + b.r && Math.abs(b.y - e.y) < e.size / 2 + b.r) {
        b.life = 0;
        const len = Math.hypot(b.vx, b.vy);
        if (b.kind === 'skill') {
          burst(b.x, b.y, ELEMENTS[b.element].glow, b.gen ? 8 : 18, 260, b.element);
          shake = Math.max(shake, b.gen ? 2 : 5);
          hitstop = Math.max(hitstop, b.gen ? 0.015 : 0.04);
          hitEnemy(e, b.damage, b.element, b.vx / len * 380, b.vy / len * 380);
          // 분열: 맞은 자리에서 작은 탄 3개로 갈라짐 (맞은 적은 다시 안 맞힘)
          if (has(b.mods, 'split') && b.gen === 0) {
            const a = Math.atan2(b.vy, b.vx), ig = new Set([e.id]);
            for (const off of [-0.7, 0, 0.7]) spawned.push([b.x, b.y, a + off, 420, 7, 1, b.element, b.mods, 1, ig]);
          }
        } else {
          burst(b.x, b.y, '#ffffff', 4, 120);
          damageEnemy(e, b.damage, b.vx / len * 220, b.vy / len * 220);
        }
      }
    }
  }
  for (const s of spawned) spawnProjectile(...s);
  bullets = bullets.filter(b => b.life > 0);

  // 범위 폭발 대기 → 폭발
  for (const z of zones) {
    if (z.follow && !z.follow.dead) { z.x = z.follow.x; z.y = z.follow.y; }
    z.t -= dt;
    if (z.t <= 0) { detonate(z); z.done = true; }
  }
  zones = zones.filter(z => !z.done);

  // 적 이동·상태 이상·충돌
  for (const e of enemies) {
    e.flash = Math.max(0, e.flash - dt);
    e.pop = Math.max(0, e.pop - dt);
    if (e.spawnT > 0) { e.spawnT -= dt; continue; }
    if (e.burn > 0 && !e.dead) {
      e.burn -= dt; e.burnTick -= dt;
      if (Math.random() < dt * 25) trail('fire', e.x, e.y - 6, e.size * 0.8, 5);
      if (e.burnTick <= 0) { e.burnTick = 0.5; damageEnemy(e, 0.6, 0, 0, true); }
    }
    e.chill = Math.max(0, e.chill - dt);
    if (e.chill <= 0) e.chillStacks = 0;
    e.frozen = Math.max(0, e.frozen - dt);
    if ((e.chill > 0 || e.frozen > 0) && Math.random() < dt * 10) trail('ice', e.x, e.y, e.size, 4);

    const slow = e.frozen > 0 ? 0 : e.chill > 0 ? 0.5 : 1;
    const dx = player.x - e.x, dy = player.y - e.y, d = Math.hypot(dx, dy) || 1;
    e.x += (dx / d * e.speed * slow + e.kx) * dt;
    e.y += (dy / d * e.speed * slow + e.ky) * dt;
    e.kx *= 0.85; e.ky *= 0.85;
    e.x = Math.max(e.size / 2, Math.min(ROOM.w - e.size / 2, e.x));
    e.y = Math.max(e.size / 2, Math.min(ROOM.h - e.size / 2, e.y));
    // 얼어붙은 적은 부딪혀도 피해를 주지 않음
    if (!e.dead && e.frozen <= 0 && player.invuln <= 0 && d < player.r + e.size / 2) {
      player.hp -= 1; player.invuln = 1; shake = 10;
      player.vx -= dx / d * 300; player.vy -= dy / d * 300;
      burst(player.x, player.y, '#7fd1ff', 10, 200);
      if (player.hp <= 0) { gameOver = true; bullets = []; zones = []; attackPointers.clear(); burst(player.x, player.y, '#7fd1ff', 30, 320); }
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

// ==================== 그리기 ====================
function drawButton(b, active, cdRatio, color) {
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = active ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.12)';
  ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.stroke();
  if (cdRatio > 0) {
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

  // 범위 폭발 경고 원
  for (const z of zones) {
    const el = ELEMENTS[z.element], k = 1 - z.t / z.max;
    ctx.strokeStyle = el.color; ctx.lineWidth = 2; ctx.globalAlpha = 0.8;
    ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = el.color; ctx.globalAlpha = 0.12 + k * 0.25;
    ctx.beginPath(); ctx.arc(z.x, z.y, z.r * k, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }

  // 적
  for (const e of enemies) {
    const s = e.size * (e.spawnT > 0 ? 1 - e.spawnT / 0.4 : 1) * (1 + e.pop * 1.6);
    ctx.globalAlpha = e.spawnT > 0 ? 0.5 : 1;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(e.x - s / 2 + 3, e.y - s / 2 + 5, s, s);
    ctx.fillStyle = e.flash > 0 ? '#ffffff' : e.frozen > 0 ? '#bfefff' : e.burn > 0 ? '#f0703a' : e.chill > 0 ? '#b06a9e' : '#e5484d';
    ctx.fillRect(e.x - s / 2, e.y - s / 2, s, s);
    if (e.frozen > 0) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.strokeRect(e.x - s / 2 - 3, e.y - s / 2 - 3, s + 6, s + 6); }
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
      ctx.strokeStyle = '#e8e2ff'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(player.x + Math.cos(player.facing) * 10, player.y - hop + Math.sin(player.facing) * 10);
      ctx.lineTo(player.x + Math.cos(player.facing) * 30, player.y - hop + Math.sin(player.facing) * 30);
      ctx.stroke(); ctx.lineCap = 'butt';
    }
  }

  // 빛나는 것들 (스킬 탄, 속성 입자, 충격파)
  ctx.globalCompositeOperation = 'lighter';
  for (const b of bullets) if (b.kind === 'skill') {
    const el = ELEMENTS[b.element];
    const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r * 2.2);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.4, el.color); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 2.2, 0, Math.PI * 2); ctx.fill();
  }
  for (const p of particles) {
    if (p.type === 'fire' || p.type === 'ice') {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (0.4 + p.life / p.max * 0.6), 0, Math.PI * 2); ctx.fill();
    } else if (p.type === 'ring') {
      const k = 1 - p.life / p.max;
      ctx.globalAlpha = 1 - k;
      ctx.strokeStyle = p.color; ctx.lineWidth = 6 * (1 - k) + 1;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (0.6 + k * 0.7), 0, Math.PI * 2); ctx.stroke();
    }
  }
  ctx.globalCompositeOperation = 'source-over';
  for (const p of particles) {
    if (p.type === 'text') {
      ctx.globalAlpha = Math.min(1, p.life / p.max * 1.5);
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#000000'; ctx.lineWidth = 3;
      ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center';
      ctx.strokeText(p.text, p.x, p.y); ctx.fillText(p.text, p.x, p.y);
      ctx.textAlign = 'left';
    } else if (!p.type) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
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

  if (!gameOver) {
    // 조합 바꾸기 버튼
    ctx.font = `bold ${innerWidth < 900 ? 11 : 13}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const p of pickers) {
      ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.strokeStyle = p.part === 'element' ? ELEMENTS[skill.element].color : '#8a7fb0'; ctx.lineWidth = 2; ctx.strokeRect(p.x, p.y, p.w, p.h);
      ctx.fillStyle = '#ffffff'; ctx.fillText(pickerLabel(p) + ' ▸', p.x + p.w / 2, p.y + p.h / 2);
    }
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';

    btn.skill.label = ELEMENTS[skill.element].name + (skill.form === 'blast' ? '폭발' : '탄');
    drawButton(btn.attack, attacking(), 0, '#e8e2ff');
    drawButton(btn.skill, false, player.skillCd / FORMS[skill.form].cooldown, ELEMENTS[skill.element].color);
  }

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

// ==================== 루프 ====================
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
Object.defineProperty(window, '__game', { get: () => ({ player, enemies, bullets, zones, kills, gameOver, ROOM, btn, pickers, skill }) });
