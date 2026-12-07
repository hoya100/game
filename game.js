// RPG 시제품 v0.1 — 5단계: 조립 화면 (스킬 3칸) + 전투 흐름
'use strict';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const $ = id => document.getElementById(id);

const ROOM = { w: 1280, h: 720 };  // 가로 화면 기준 (16:9)

// ==================== 스킬 부품 ====================
const ELEMENTS = {
  fire: {
    name: '불', color: '#ff8a3d', glow: '#ffd36b',
    particles: ['#ffd36b', '#ff9f43', '#ff6b3d'], rise: true,
    desc: '맞은 적은 3초 동안 불타며 계속 피해를 입는다.',
    apply(e) { e.burn = 3; },
  },
  ice: {
    name: '얼음', color: '#6fd3ff', glow: '#e6fbff',
    particles: ['#e6fbff', '#9be7ff', '#5cc8ff'], rise: false,
    desc: '맞은 적은 느려지고, 3번 쌓이면 꽁꽁 얼어붙는다.',
    apply(e) {
      e.chill = 2;
      e.chillStacks = (e.chillStacks || 0) + 1;
      if (e.chillStacks >= 3) { e.frozen = 1.2; e.chillStacks = 0; burst(e.x, e.y, '#e6fbff', 14, 220, 'ice'); }
    },
  },
};
const FORMS = {
  projectile: { name: '투사체', short: '탄', cooldown: 1.0, damage: 2, desc: el => `가장 가까운 적에게 ${el}덩이를 날린다.` },
  blast: { name: '범위 폭발', short: '폭발', cooldown: 1.6, damage: 2, desc: el => `적 발밑에서 ${el} 폭발이 터져 주변 적을 모두 맞힌다.` },
};
const MODS = {
  split: { name: '분열', desc: { projectile: '맞으면 작은 탄 3개로 갈라진다.', blast: '주변에 작은 폭발 3개가 연달아 터진다.' } },
  homing: { name: '추적', desc: { projectile: '적을 따라 휘어진다.', blast: '움직이는 적을 끝까지 따라가 터진다.' } },
};
const has = (mods, m) => mods.includes(m);

const DEFAULT_SKILLS = [
  { form: 'projectile', element: 'fire', mods: [] },
  { form: 'blast', element: 'ice', mods: [] },
  { form: 'projectile', element: 'ice', mods: ['homing'] },
];
let skills = loadSkills();

function loadSkills() {
  try {
    const s = JSON.parse(localStorage.getItem('rpg_skills'));
    if (Array.isArray(s) && s.length === 3 && s.every(k => FORMS[k.form] && ELEMENTS[k.element] && Array.isArray(k.mods))) return s;
  } catch (_) { /* 저장 못 쓰는 환경은 기본값 */ }
  return JSON.parse(JSON.stringify(DEFAULT_SKILLS));
}
function saveSkills() { try { localStorage.setItem('rpg_skills', JSON.stringify(skills)); } catch (_) { /* 무시 */ } }

function skillName(s) {
  const pre = s.mods.map(m => MODS[m].name).join('·');
  return (pre ? pre + ' ' : '') + ELEMENTS[s.element].name + FORMS[s.form].short;
}
function skillDesc(s) {
  const f = FORMS[s.form], el = ELEMENTS[s.element];
  const lines = [f.desc(el.name), el.desc, ...s.mods.map(m => MODS[m].desc[s.form])];
  return lines.join(' ');
}

// ==================== 게임 상태 ====================
let mode = 'build';   // 'build' 조립 화면 / 'play' 전투 / 'over' 쓰러짐
let player, enemies, bullets, zones, particles, spawnTimer, kills, shake, hitstop, nextId;

function reset() {
  player = {
    x: ROOM.w / 2, y: ROOM.h / 2, r: 18, speed: 260,
    vx: 0, vy: 0, facing: 0, bob: 0,
    hp: 5, maxHp: 5, invuln: 0,
    fireCd: 0, fireRate: 0.28, range: 1500,
    skillCd: [0, 0, 0],
  };
  enemies = []; bullets = []; zones = []; particles = [];
  spawnTimer = 1; kills = 0; shake = 0; hitstop = 0; nextId = 1;
}
reset();

// ==================== 입력 ====================
const keys = new Set();
let attackHeldKey = false;
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  keys.add(k);
  if (mode === 'over' && (k === 'r' || k === 'enter')) startBattle(true);
  if (mode !== 'play') return;
  if (k === ' ' || k === 'j') attackHeldKey = true;
  if (k === '1' || k === 'k') castSkill(0);
  if (k === '2' || k === 'l') castSkill(1);
  if (k === '3' || k === 'i') castSkill(2);
});
addEventListener('keyup', e => {
  const k = e.key.toLowerCase();
  keys.delete(k);
  if (k === ' ' || k === 'j') attackHeldKey = false;
});

// 화면 버튼: 공격 1개 + 스킬 3개 (공격 버튼 주위 반원)
const btn = { attack: { x: 0, y: 0, r: 56 }, skills: [0, 1, 2].map(() => ({ x: 0, y: 0, r: 36 })) };
const attackPointers = new Set();
const stick = { active: false, id: null, cx: 0, cy: 0, dx: 0, dy: 0, max: 60 };

canvas.addEventListener('pointerdown', e => {
  if (mode !== 'play') return;
  if (e.clientX < innerWidth / 2) {
    if (!stick.active) {
      stick.active = true; stick.id = e.pointerId;
      stick.cx = e.clientX; stick.cy = e.clientY; stick.dx = stick.dy = 0;
      canvas.setPointerCapture(e.pointerId);
    }
    return;
  }
  for (let i = 0; i < 3; i++) {
    const b = btn.skills[i];
    if (Math.hypot(e.clientX - b.x, e.clientY - b.y) < b.r + 8) { castSkill(i); return; }
  }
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
function clearInput() { attackPointers.clear(); attackHeldKey = false; keys.clear(); stick.active = false; stick.id = null; stick.dx = stick.dy = 0; }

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
  const ax = innerWidth - 84, ay = innerHeight - 84;
  btn.attack.x = ax; btn.attack.y = ay;
  // 스킬 버튼: 공격 버튼 왼쪽 → 왼쪽 위 → 위
  const dist = 108, angles = [Math.PI, Math.PI * 1.25, Math.PI * 1.5];
  btn.skills.forEach((b, i) => { b.x = ax + Math.cos(angles[i]) * dist; b.y = ay + Math.sin(angles[i]) * dist; });
  $('rotate').style.display = innerHeight > innerWidth ? 'flex' : 'none';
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

// ==================== 조립 화면 (DOM) ====================
let selSlot = 0;
let needReset = true;   // 쓰러진 뒤엔 새 판, 전투 중 조립이면 이어서

function chip(label, on, color, onClick) {
  const b = document.createElement('button');
  b.className = 'chip' + (on ? ' on' : '');
  b.textContent = label;
  if (on) b.style.borderColor = color || '#e8e2ff';
  b.onclick = onClick;
  return b;
}

function renderBuild() {
  const s = skills[selSlot];
  // 스킬 칸
  const slots = $('slots'); slots.innerHTML = '';
  skills.forEach((k, i) => {
    const b = document.createElement('button');
    b.className = 'slot' + (i === selSlot ? ' on' : '');
    b.innerHTML = `<b>스킬 ${i + 1}</b>${skillName(k)}`;
    b.style.borderLeft = `6px solid ${ELEMENTS[k.element].color}`;
    b.onclick = () => { selSlot = i; renderBuild(); };
    slots.appendChild(b);
  });
  // 부품
  const rf = $('rowForm'); rf.innerHTML = '';
  for (const [key, f] of Object.entries(FORMS)) rf.appendChild(chip(f.name, s.form === key, null, () => { s.form = key; saveSkills(); renderBuild(); }));
  const re = $('rowElement'); re.innerHTML = '';
  for (const [key, el] of Object.entries(ELEMENTS)) re.appendChild(chip(el.name, s.element === key, el.color, () => { s.element = key; saveSkills(); renderBuild(); }));
  const rm = $('rowMods'); rm.innerHTML = '';
  for (const [key, m] of Object.entries(MODS)) {
    rm.appendChild(chip(m.name, has(s.mods, key), null, () => {
      const order = Object.keys(MODS);
      s.mods = (has(s.mods, key) ? s.mods.filter(x => x !== key) : [...s.mods, key].slice(-2))  // 최대 2개
        .sort((a, b) => order.indexOf(a) - order.indexOf(b));                                    // 이름 순서 고정
      saveSkills(); renderBuild();
    }));
  }
  // 설명
  const f = FORMS[s.form];
  $('desc').innerHTML = `<div class="name" style="color:${ELEMENTS[s.element].color}">${skillName(s)}</div>`
    + `<div>${skillDesc(s)}</div>`
    + `<div class="stat">피해 ${f.damage} · 쿨타임 ${f.cooldown}초 · 버튼 ${selSlot + 1}번 (PC: ${selSlot + 1}키)</div>`;
}

function openBuild() {
  if (mode === 'play') needReset = false;
  mode = 'build'; clearInput();
  $('over').style.display = 'none';
  $('openBuild').style.display = 'none';
  $('build').style.display = 'flex';
  $('startBtn').textContent = needReset ? '전투 시작 ▶' : '계속하기 ▶';
  renderBuild();
}
function startBattle(fresh) {
  if (fresh || needReset) reset();
  needReset = false;
  mode = 'play'; clearInput();
  $('build').style.display = 'none';
  $('over').style.display = 'none';
  $('openBuild').style.display = 'block';
}
function showOver() {
  mode = 'over'; needReset = true; clearInput();
  $('overScore').textContent = `처치 ${kills}`;
  $('openBuild').style.display = 'none';
  setTimeout(() => { if (mode === 'over') $('over').style.display = 'flex'; }, 700);
}
$('startBtn').onclick = () => startBattle(false);
$('openBuild').onclick = openBuild;
$('retryBtn').onclick = () => startBattle(true);
$('rebuildBtn').onclick = openBuild;
openBuild();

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
function castSkill(i) {
  if (mode !== 'play' || player.skillCd[i] > 0) return;
  const s = skills[i], form = FORMS[s.form], el = ELEMENTS[s.element];
  player.skillCd[i] = form.cooldown;
  const t = nearestEnemy(player.x, player.y, player.range);
  const a = t ? Math.atan2(t.y - player.y, t.x - player.x) : player.facing;
  player.facing = a;

  if (s.form === 'projectile') {
    spawnProjectile(player.x + Math.cos(a) * 24, player.y + Math.sin(a) * 24, a, 480, 11, form.damage, s.element, s.mods, 0, null);
    shake = Math.max(shake, 3);
    burst(player.x + Math.cos(a) * 24, player.y + Math.sin(a) * 24, el.glow, 8, 140, s.element);
  } else {
    const x = t ? t.x : player.x + Math.cos(a) * 220;
    const y = t ? t.y : player.y + Math.sin(a) * 220;
    zones.push({ x, y, r: 90, t: 0.35, max: 0.35, damage: form.damage, element: s.element, mods: s.mods, gen: 0, follow: has(s.mods, 'homing') ? t : null });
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
  if (mode !== 'play') return;
  if (hitstop > 0) { hitstop -= dt; return; }

  const inp = readInput();
  const accel = 12;
  player.vx += (inp.x * player.speed - player.vx) * Math.min(1, accel * dt);
  player.vy += (inp.y * player.speed - player.vy) * Math.min(1, accel * dt);
  player.x = Math.max(player.r, Math.min(ROOM.w - player.r, player.x + player.vx * dt));
  player.y = Math.max(player.r, Math.min(ROOM.h - player.r, player.y + player.vy * dt));
  const moving = Math.hypot(player.vx, player.vy) > 20;
  player.bob = moving ? player.bob + dt * 12 : 0;
  player.invuln = Math.max(0, player.invuln - dt);
  for (let i = 0; i < 3; i++) player.skillCd[i] = Math.max(0, player.skillCd[i] - dt);

  const target = nearestEnemy(player.x, player.y, player.range);
  if (target) player.facing = Math.atan2(target.y - player.y, target.x - player.x);
  else if (moving) player.facing = Math.atan2(player.vy, player.vx);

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

  for (const z of zones) {
    if (z.follow && !z.follow.dead) { z.x = z.follow.x; z.y = z.follow.y; }
    z.t -= dt;
    if (z.t <= 0) { detonate(z); z.done = true; }
  }
  zones = zones.filter(z => !z.done);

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
    if (!e.dead && e.frozen <= 0 && player.invuln <= 0 && d < player.r + e.size / 2) {
      player.hp -= 1; player.invuln = 1; shake = 10;
      player.vx -= dx / d * 300; player.vy -= dy / d * 300;
      burst(player.x, player.y, '#7fd1ff', 10, 200);
      if (player.hp <= 0) { bullets = []; zones = []; burst(player.x, player.y, '#7fd1ff', 30, 320); showOver(); return; }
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
function drawButton(b, label, sub, active, cdRatio, color) {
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
  ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `bold ${Math.round(b.r * 0.36)}px sans-serif`;
  ctx.fillText(label, b.x, sub ? b.y - b.r * 0.15 : b.y);
  if (sub) { ctx.font = `${Math.round(b.r * 0.26)}px sans-serif`; ctx.fillStyle = '#cfc8e8'; ctx.fillText(sub, b.x, b.y + b.r * 0.32); }
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.globalAlpha = 1;
}

function draw() {
  ctx.fillStyle = '#15131c';
  ctx.fillRect(0, 0, innerWidth, innerHeight);

  ctx.save();
  ctx.translate(offX, offY);
  ctx.scale(scale, scale);

  ctx.fillStyle = '#24202f';
  ctx.fillRect(0, 0, ROOM.w, ROOM.h);
  ctx.strokeStyle = '#2d2839'; ctx.lineWidth = 1;
  for (let x = 0; x <= ROOM.w; x += 64) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, ROOM.h); ctx.stroke(); }
  for (let y = 0; y <= ROOM.h; y += 64) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(ROOM.w, y); ctx.stroke(); }
  ctx.strokeStyle = '#6b5f8f'; ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, ROOM.w - 6, ROOM.h - 6);

  for (const z of zones) {
    const el = ELEMENTS[z.element], k = 1 - z.t / z.max;
    ctx.strokeStyle = el.color; ctx.lineWidth = 2; ctx.globalAlpha = 0.8;
    ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = el.color; ctx.globalAlpha = 0.12 + k * 0.25;
    ctx.beginPath(); ctx.arc(z.x, z.y, z.r * k, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }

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

  ctx.fillStyle = '#fff6c2';
  for (const b of bullets) if (b.kind === 'basic') { ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill(); }

  if (mode !== 'over') {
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

  if (mode === 'build') return;   // 조립 화면에선 HUD 숨김

  for (let i = 0; i < player.maxHp; i++) {
    ctx.fillStyle = i < player.hp ? '#ff6b6b' : '#3a3346';
    ctx.fillRect(12 + i * 22, 30, 16, 16);
  }
  ctx.fillStyle = '#e8e2ff'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'right';
  ctx.fillText(`처치 ${kills}`, innerWidth - 14, 44);
  ctx.textAlign = 'left';

  if (mode === 'play') {
    drawButton(btn.attack, '공격', '', attacking(), 0, '#e8e2ff');
    skills.forEach((s, i) => {
      const sub = s.mods.map(m => MODS[m].name).join('·');
      drawButton(btn.skills[i], ELEMENTS[s.element].name + FORMS[s.form].short, sub, false, player.skillCd[i] / FORMS[s.form].cooldown, ELEMENTS[s.element].color);
    });
    if (stick.active) {
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(stick.cx, stick.cy, stick.max, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath(); ctx.arc(stick.cx + stick.dx, stick.cy + stick.dy, 24, 0, Math.PI * 2); ctx.fill();
    }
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
Object.defineProperty(window, '__game', { get: () => ({ mode, player, enemies, bullets, zones, kills, ROOM, btn, skills }) });
