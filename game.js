// RPG 시제품 v0.1 — 6단계: 스킬 합체 (기본 스킬 6개 → 합체 30가지, 특별 합체, 도감, 장착)
'use strict';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const $ = id => document.getElementById(id);

const ROOM = { w: 1280, h: 720 };
const FONT = '"Gowun Batang", "Nanum Myeongjo", "AppleMyungjo", serif';  // 가로 화면 기준 (16:9)

// ==================== 성질 (맞으면 무슨 일이 생기나) ====================
const NATURES = {
  pierce: { adj: '관통', color: '#e8e2ff', particles: ['#ffffff', '#e8e2ff', '#b9b0e0'], rise: false,
    desc: '더 빠르게 날아가고 적을 꿰뚫는다.' },
  fire: { adj: '화염', color: '#ff8a3d', particles: ['#ffd36b', '#ff9f43', '#ff6b3d'], rise: true,
    desc: '맞은 적은 3초 동안 불타며 계속 피해를 입는다.' },
  shock: { adj: '번개', color: '#ffe14d', particles: ['#ffffff', '#fff3a0', '#ffe14d'], rise: false,
    desc: '맞은 적에게서 번개가 옆 적으로 튄다.' },
  ice: { adj: '얼음', color: '#6fd3ff', particles: ['#e6fbff', '#9be7ff', '#5cc8ff'], rise: false,
    desc: '맞은 적은 느려지고, 3번 쌓이면 꽁꽁 얼어붙는다.' },
  wind: { adj: '돌풍', color: '#8fe8a8', particles: ['#e0ffe8', '#aef0c0', '#6fd48f'], rise: false,
    desc: '맞은 자리로 주변 적을 끌어당긴다.' },
  impact: { adj: '돌격', color: '#c9a0ff', particles: ['#f0e0ff', '#d4b4ff', '#a97ff0'], rise: false,
    desc: '적을 크게 밀쳐내고 잠깐 기절시킨다.' },
};

// ==================== 모양 (어떻게 나가나) ====================
const SHAPES = {
  arrow:   { noun: '화살',  cooldown: 0.6, damage: 1.5, desc: '빠르고 가는 탄을 쏜다.' },
  ball:    { noun: '구체',  cooldown: 1.2, damage: 2,   desc: '느린 구체를 날려, 맞으면 작게 폭발한다.' },
  bolt:    { noun: '번개',  cooldown: 1.0, damage: 2,   desc: '가장 가까운 적에게 번개가 즉시 꽂힌다.' },
  lance:   { noun: '창',    cooldown: 1.0, damage: 1.5, desc: '적을 끝까지 꿰뚫는 창을 던진다.' },
  tornado: { noun: '회오리', cooldown: 3.0, damage: 0.5, desc: '천천히 나아가며 적을 빨아들이고 계속 피해를 준다.' },
  dash:    { noun: '돌진',  cooldown: 1.5, damage: 2,   desc: '앞으로 돌진하며 부딪힌 적에게 피해를 준다. 돌진 중엔 무적.' },
  storm:   { noun: '뇌운',  cooldown: 3.5, damage: 1.2, desc: '먹구름이 떠서 주변 적에게 번개를 계속 내리꽂는다.' },
};

// ==================== 기본 스킬 ====================
const BASES = {
  arrow:     { name: '화살',    shape: 'arrow',   nature: 'pierce' },
  fireball:  { name: '파이어볼', shape: 'ball',    nature: 'fire' },
  lightning: { name: '번개',    shape: 'bolt',    nature: 'shock' },
  icelance:  { name: '얼음창',   shape: 'lance',   nature: 'ice' },
  tornado:   { name: '회오리',   shape: 'tornado', nature: 'wind' },
  dash:      { name: '돌진',    shape: 'dash',    nature: 'impact' },
};
const BASE_KEYS = Object.keys(BASES);

// 특별 합체: 이름·모양이 완전히 다른 스킬로 태어남
const SPECIALS = {
  'fireball+tornado': { name: '화염 폭풍', shape: 'tornado', natures: ['fire', 'wind'], big: true,
    desc: '거대한 불 회오리가 적을 빨아들이며 태운다.' },
  'tornado+lightning': { name: '뇌운', shape: 'storm', natures: ['shock', 'wind'],
    desc: '먹구름이 떠서 주변 적에게 번개를 계속 내리꽂는다. 번개는 옆 적으로 튄다.' },
};
const TOTAL_FUSIONS = BASE_KEYS.length * (BASE_KEYS.length - 1);

// 스킬 키: 기본 'arrow', 합체 'arrow+lightning' (앞+뒤)
function resolve(key) {
  if (SPECIALS[key]) return { ...SPECIALS[key], key, special: true, color: NATURES[SPECIALS[key].natures[0]].color };
  const [a, b] = key.split('+');
  const A = BASES[a];
  if (!b) return { key, name: A.name, shape: A.shape, natures: [A.nature], color: NATURES[A.nature].color, base: true };
  const B = BASES[b];
  return { key, name: `${NATURES[B.nature].adj} ${SHAPES[A.shape].noun}`, shape: A.shape, natures: [A.nature, B.nature], color: NATURES[B.nature].color };
}
function describe(sk) {
  if (sk.desc) return sk.desc;
  return [SHAPES[sk.shape].desc, ...sk.natures.map(n => NATURES[n].desc)].join(' ');
}

// ==================== 저장 ====================
const store = load();
function load() {
  const def = { owned: [...BASE_KEYS], discovered: [], loadout: ['arrow', 'fireball', 'lightning'] };
  try {
    const s = JSON.parse(localStorage.getItem('rpg_fusion'));
    if (s && Array.isArray(s.owned) && Array.isArray(s.loadout) && s.loadout.length === 3) {
      const valid = k => { const [a, b] = k.split('+'); return BASES[a] && (!b || BASES[b]); };
      if (s.owned.every(valid) && s.loadout.every(valid)) return { owned: s.owned, discovered: s.discovered || [], loadout: s.loadout };
    }
  } catch (_) { /* 저장 못 쓰는 환경은 기본값 */ }
  return def;
}
function save() { try { localStorage.setItem('rpg_fusion', JSON.stringify(store)); } catch (_) { /* 무시 */ } }
let loadout = store.loadout.map(resolve);
function refreshLoadout() { loadout = store.loadout.map(resolve); }

// ==================== 게임 상태 ====================
let mode = 'build';
let player, enemies, bullets, zones, particles, spawnTimer, kills, shake, hitstop, nextId;

function reset() {
  player = {
    x: ROOM.w / 2, y: ROOM.h / 2, r: 18, speed: 260,
    vx: 0, vy: 0, facing: 0, bob: 0,
    hp: 5, maxHp: 5, invuln: 0,
    fireCd: 0, fireRate: 0.28, range: 1500,
    skillCd: [0, 0, 0], dash: null,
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

// ==================== 아이콘 (모양별 SVG, 성질 색 그라데이션) ====================
const ICONS = {
  arrow:   '<path d="M12 2.5L20 20.5L12 16.5L4 20.5Z" fill="F" fill-opacity="0.28"/><path d="M12 8v6"/>',
  ball:    '<circle cx="12" cy="12" r="9" fill="F" fill-opacity="0.18"/><circle cx="12" cy="12" r="4" fill="F"/>',
  bolt:    '<path d="M12 2L14.3 9.7L22 12L14.3 14.3L12 22L9.7 14.3L2 12L9.7 9.7Z" fill="F" fill-opacity="0.35"/>',
  lance:   '<path d="M12 1.5L17.5 12L12 22.5L6.5 12Z" fill="F" fill-opacity="0.22"/><path d="M12 6v12"/>',
  tornado: '<path d="M12 3a9 9 0 1 1-9 9"/><path d="M12 7a5 5 0 1 1-5 5"/><circle cx="12" cy="12" r="1.6" fill="F"/>',
  dash:    '<path d="M3.5 5l7 7-7 7M12.5 5l7 7-7 7"/>',
  storm:   '<path d="M12 1.8l8.8 5.1v10.2L12 22.2l-8.8-5.1V6.9Z" fill="F" fill-opacity="0.15"/><path d="M12 6.5L13.3 10.7L17.5 12L13.3 13.3L12 17.5L10.7 13.3L6.5 12L10.7 10.7Z" fill="F"/>',
};
let gidN = 0;
// 룬 눈금 (원 둘레 12개, 4방향은 마름모)
const RUNE_TICKS = (() => {
  let d = '';
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2 - Math.PI / 2, c = Math.cos(a), sn = Math.sin(a);
    if (i % 3 === 0) {
      const x = 12 + c * 10.6, y = 12 + sn * 10.6, px = -sn * 0.9, py = c * 0.9;
      d += `M${(x + c * 1.3).toFixed(2)} ${(y + sn * 1.3).toFixed(2)}L${(x + px).toFixed(2)} ${(y + py).toFixed(2)}L${(x - c * 1.3).toFixed(2)} ${(y - sn * 1.3).toFixed(2)}L${(x - px).toFixed(2)} ${(y - py).toFixed(2)}Z`;
    } else {
      d += `M${(12 + c * 9.9).toFixed(2)} ${(12 + sn * 9.9).toFixed(2)}L${(12 + c * 11.1).toFixed(2)} ${(12 + sn * 11.1).toFixed(2)}`;
    }
  }
  return d;
})();
function iconSVG(sk, size) {
  const id = 'ig' + (gidN++);
  const c1 = NATURES[sk.natures[0]].color, c2 = NATURES[sk.natures[sk.natures.length - 1]].color;
  const gold = sk.base ? '#b8955a' : '#e9c77e';
  return `<svg class="ico" xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24">`
    + `<defs><linearGradient id="${id}" x1="0" y1="1" x2="1" y2="0"><stop offset="0.15" stop-color="${c1}"/><stop offset="0.85" stop-color="${c2}"/></linearGradient>`
    + `<radialGradient id="${id}r"><stop offset="0" stop-color="${c2}" stop-opacity="0.28"/><stop offset="1" stop-color="${c2}" stop-opacity="0"/></radialGradient></defs>`
    + `<circle cx="12" cy="12" r="9.6" fill="url(#${id}r)"/>`
    + `<g fill="none" stroke="${gold}" stroke-linecap="round">`
    + `<circle cx="12" cy="12" r="11.2" stroke-width="0.7"/><circle cx="12" cy="12" r="9.2" stroke-width="0.45" stroke-dasharray="0.8 1.2"/>`
    + `<path d="${RUNE_TICKS}" stroke-width="0.6" fill="${gold}"/></g>`
    + `<g transform="translate(12 12) scale(0.6) translate(-12 -12)" fill="none" stroke="url(#${id})" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${ICONS[sk.shape].replaceAll('"F"', `"url(#${id})"`)}</g></svg>`;
}
const iconImgs = {};
function iconImg(sk) {
  if (!iconImgs[sk.key]) {
    const im = new Image();
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(iconSVG(sk, 96));
    iconImgs[sk.key] = im;
  }
  return iconImgs[sk.key];
}

// ==================== 공방 화면 (장착·합체) ====================
let tab = 'forge', selected = store.loadout[0], pickA = null, pickB = null, needReset = true, revealKey = null;

function el(tag, cls, html) { const d = document.createElement(tag); if (cls) d.className = cls; if (html != null) d.innerHTML = html; return d; }
function pillsHTML(sk) {
  let h = '';
  if (sk.special) h += '<span class="pill gold">★ 특별 합체</span>';
  else if (!sk.base) h += '<span class="pill gold">✦ 합체</span>';
  return h + sk.natures.map(n => `<span class="pill" style="--c:${NATURES[n].color}">${NATURES[n].adj}</span>`).join('');
}
function recipe(key) { const [a, b] = key.split('+'); return b ? `${BASES[a].name} + ${BASES[b].name}` : '기본 스킬'; }
function detailHTML(sk) {
  const s = SHAPES[sk.shape], rep = sk.shape === 'tornado' || sk.shape === 'storm';
  return `<div class="dhead">${iconSVG(sk, 50)}<div><div class="dname" style="color:${sk.color}">${sk.name}</div><div class="pills">${pillsHTML(sk)}</div></div></div>`
    + `<div class="recipe">${recipe(sk.key)}</div>`
    + `<p class="ddesc">${describe(sk)}</p>`
    + `<div class="stats"><span>피해 <b>${s.damage}</b>${rep ? ' (반복)' : ''}</span><span>쿨타임 <b>${s.cooldown}초</b></span></div>`;
}

// 칸 3개 그리기 (장착 탭·새 스킬 화면 공용)
function renderSlots(box, highlightKey, onPick) {
  box.innerHTML = '';
  loadout.forEach((sk, i) => {
    const b = el('button', 'lslot' + (sk.key === highlightKey ? ' on' : ''), `<span class="num">${i + 1}번</span>${iconSVG(sk, 26)}<span class="lname">${sk.name}</span>`);
    b.onclick = () => onPick(i);
    box.appendChild(b);
  });
}
// 이미 다른 칸에 있는 스킬이면 서로 자리 바꾸기
function equip(key, i) {
  const j = store.loadout.indexOf(key);
  if (j >= 0 && j !== i) store.loadout[j] = store.loadout[i];
  store.loadout[i] = key;
  save(); refreshLoadout();
}

function renderBuild() {
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('on', t.dataset.tab === tab));
  $('page-equip').classList.toggle('on', tab === 'equip');
  $('page-forge').classList.toggle('on', tab === 'forge');
  const n = store.discovered.length;
  $('dexText').textContent = `합체 도감 ${n}/${TOTAL_FUSIONS}`;
  $('dexFill').style.width = (n / TOTAL_FUSIONS * 100) + '%';
  if (tab === 'equip') renderEquip(); else renderForge();
}

function renderEquip() {
  const owned = $('owned'); owned.innerHTML = '';
  $('ownedCount').textContent = store.owned.length;
  for (const key of store.owned) {
    const sk = resolve(key), slot = store.loadout.indexOf(key);
    const c = el('button', 'card stone' + (key === selected ? ' on' : ''),
      `${iconSVG(sk, 26)}<span class="cname">${sk.name}</span>${sk.base ? '' : '<span class="spark">✦</span>'}${slot >= 0 ? `<span class="badge">${slot + 1}</span>` : ''}`);
    c.style.setProperty('--c', sk.color);
    c.onclick = () => { selected = key; renderBuild(); };
    owned.appendChild(c);
  }
  $('equipDesc').innerHTML = detailHTML(resolve(selected));
  renderSlots($('slots'), selected, i => { equip(selected, i); renderBuild(); });
}

function renderForge() {
  const bases = $('bases'); bases.innerHTML = '';
  for (const key of BASE_KEYS) {
    const sk = resolve(key), role = key === pickA ? '앞' : key === pickB ? '뒤' : '';
    const c = el('button', 'mat stone' + (role ? ' on' : ''),
      `${role ? `<span class="role">${role}</span>` : ''}${iconSVG(sk, 30)}<span class="mname">${sk.name}</span><span class="pill" style="--c:${sk.color}">${NATURES[sk.natures[0]].adj}</span>`);
    c.style.setProperty('--c', sk.color);
    c.onclick = () => {
      if (key === pickA) pickA = null;
      else if (key === pickB) pickB = null;
      else if (!pickA) pickA = key;
      else if (!pickB) pickB = key;
      else { pickA = pickB; pickB = key; }
      renderBuild();
    };
    bases.appendChild(c);
  }
  const socket = (id, k, ph) => {
    const s = $(id);
    s.classList.toggle('filled', !!k);
    if (k) { const sk = resolve(k); s.style.setProperty('--c', sk.color); s.innerHTML = `${iconSVG(sk, 26)}<span style="color:${sk.color}">${sk.name}</span>`; }
    else s.innerHTML = `<span class="ph">${ph}</span>`;
    s.onclick = () => { if (id === 'boxA') pickA = null; else pickB = null; renderBuild(); };
  };
  socket('boxA', pickA, '앞 · 모양'); socket('boxB', pickB, '뒤 · 성질');

  const res = $('result'), fb = $('fuseBtn');
  const key = pickA && pickB ? `${pickA}+${pickB}` : null;
  if (!key) {
    res.innerHTML = '<div class="hint">재료 스킬 2개를 골라 줘<small>앞 스킬의 <b>모양</b>에 뒤 스킬의 <b>성질</b>이 입혀져.<br>순서를 바꾸면 다른 스킬이 태어나. 숨은 특별 합체도 있어!</small></div>';
    fb.disabled = true; fb.textContent = '합체';
  } else if (store.discovered.includes(key)) {
    res.innerHTML = detailHTML(resolve(key));
    fb.disabled = true; fb.textContent = '이미 만든 스킬';
  } else {
    const c1 = resolve(pickA).color, c2 = resolve(pickB).color;
    res.innerHTML = `<div class="mystery"><div class="orb" style="--c1:${c1};--c2:${c2}">?</div><div><div class="dname">???</div><small>처음 보는 조합이야.<br>무엇이 태어날지는 합체해 봐야 알아!</small></div></div>`;
    fb.disabled = false; fb.textContent = '합체!';
  }
}

function fuse() {
  if (!pickA || !pickB) return;
  const key = `${pickA}+${pickB}`;
  if (store.discovered.includes(key)) return;
  store.discovered.push(key);
  store.owned.push(key);
  save();
  selected = revealKey = key;
  const sk = resolve(key);
  $('revealTag').textContent = sk.special ? '★ 특별 합체 발견 ★' : '새 스킬 탄생';
  $('revealIcon').innerHTML = iconSVG(sk, 64);
  $('revealIcon').style.setProperty('--c', sk.color);
  $('revealName').textContent = sk.name;
  $('revealName').style.color = sk.color;
  $('revealRecipe').textContent = recipe(key);
  $('revealDesc').textContent = describe(sk);
  renderSlots($('revealSlots'), null, i => { equip(revealKey, i); closeReveal(); });
  $('reveal').style.display = 'flex';
  pickA = pickB = null;
  renderBuild();
}
function closeReveal() { $('reveal').style.display = 'none'; renderBuild(); }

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
document.querySelectorAll('.tab').forEach(t => { t.onclick = () => { tab = t.dataset.tab; renderBuild(); }; });
$('startBtn').onclick = () => startBattle(false);
$('openBuild').onclick = openBuild;
$('retryBtn').onclick = () => startBattle(true);
$('rebuildBtn').onclick = openBuild;
$('fuseBtn').onclick = fuse;
$('revealOk').onclick = closeReveal;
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
  if (mode !== 'play' || player.skillCd[i] > 0 || player.dash) return;
  const sk = loadout[i], shape = SHAPES[sk.shape], N = sk.natures;
  const pierce = N.includes('pierce');
  player.skillCd[i] = shape.cooldown;
  const t = nearestEnemy(player.x, player.y, player.range);
  const a = t ? Math.atan2(t.y - player.y, t.x - player.x) : player.facing;
  player.facing = a;
  const sx = player.x + Math.cos(a) * 24, sy = player.y + Math.sin(a) * 24;
  const color = sk.color;

  switch (sk.shape) {
    case 'arrow': {
      const sp = pierce ? 950 : 680;
      bullets.push({ kind: 'skill', shape: 'arrow', natures: N, color, x: sx, y: sy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 5, damage: shape.damage, life: 1.2, pierce: pierce ? 2 : 0, hit: new Set() });
      shake = Math.max(shake, 2);
      break;
    }
    case 'ball': {
      const sp = pierce ? 600 : 420;
      bullets.push({ kind: 'skill', shape: 'ball', natures: N, color, x: sx, y: sy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 12, damage: shape.damage, life: 1.8, pierce: 0, hit: new Set() });
      shake = Math.max(shake, 3);
      break;
    }
    case 'lance': {
      const sp = pierce ? 900 : 650;
      bullets.push({ kind: 'skill', shape: 'lance', natures: N, color, x: sx, y: sy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 8, damage: shape.damage, life: 1.6, pierce: 99, hit: new Set() });
      shake = Math.max(shake, 3);
      break;
    }
    case 'bolt': {
      if (pierce) {
        // 관통 번개: 조준 방향으로 곧게 뻗어 줄 선 적을 전부 맞힘
        const len = 900, ex = player.x + Math.cos(a) * len, ey = player.y + Math.sin(a) * len;
        for (const e of enemies) {
          if (e.dead || e.spawnT > 0) continue;
          if (distToSegment(e.x, e.y, player.x, player.y, ex, ey) < e.size / 2 + 12) hitEnemy(e, shape.damage, N, Math.cos(a) * 200, Math.sin(a) * 200, player.x, player.y);
        }
        boltFx(player.x, player.y, ex, ey, color, 5);
      } else if (t) {
        boltFx(player.x, player.y, t.x, t.y, color, 4);
        hitEnemy(t, shape.damage, N, Math.cos(a) * 200, Math.sin(a) * 200, t.x, t.y);
      } else {
        boltFx(player.x, player.y, player.x + Math.cos(a) * 200, player.y + Math.sin(a) * 200, color, 3);
      }
      shake = Math.max(shake, 6); hitstop = Math.max(hitstop, 0.04);
      break;
    }
    case 'tornado': {
      const sp = pierce ? 240 : 120;
      zones.push({ kind: 'tornado', natures: N, color, x: sx, y: sy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        r: sk.big ? 95 : 60, life: sk.big ? 3.2 : 2.5, tick: 0, damage: shape.damage * (sk.big ? 1.4 : 1), spin: 0 });
      break;
    }
    case 'storm': {
      const x = t ? t.x : player.x + Math.cos(a) * 200, y = t ? t.y : player.y + Math.sin(a) * 200;
      zones.push({ kind: 'storm', natures: N, color, x, y, vx: 0, vy: 0, r: 210, life: 3.2, tick: 0.2, damage: shape.damage, spin: 0 });
      break;
    }
    case 'dash': {
      const inp = readInput();
      const da = Math.hypot(inp.x, inp.y) > 0.2 ? Math.atan2(inp.y, inp.x) : a;
      const dist = pierce ? 360 : 230, time = 0.18;
      player.dash = { t: time, vx: Math.cos(da) * dist / time, vy: Math.sin(da) * dist / time, natures: N, color, damage: shape.damage, hit: new Set() };
      player.facing = da;
      shake = Math.max(shake, 4);
      break;
    }
  }
  burst(sx, sy, color, 8, 140, N[N.length - 1]);
  particles.push({ type: 'sigil', x: player.x, y: player.y + 4, vx: 0, vy: 0, life: 0.45, max: 0.45, color, size: 46 });
}

function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

// 번개 이펙트: 지그재그 선
function boltFx(x1, y1, x2, y2, color, width) {
  const pts = [[x1, y1]], n = Math.max(3, Math.floor(Math.hypot(x2 - x1, y2 - y1) / 40));
  for (let i = 1; i < n; i++) {
    const k = i / n, nx = -(y2 - y1), ny = x2 - x1, nl = Math.hypot(nx, ny) || 1;
    const off = (Math.random() - 0.5) * 34;
    pts.push([x1 + (x2 - x1) * k + nx / nl * off, y1 + (y2 - y1) * k + ny / nl * off]);
  }
  pts.push([x2, y2]);
  particles.push({ type: 'bolt', pts, color, width, life: 0.16, max: 0.16, x: 0, y: 0, vx: 0, vy: 0 });
  burst(x2, y2, '#ffffff', 6, 160, 'shock');
}

// ==================== 맞았을 때: 성질 적용 ====================
// hx, hy: 맞은 지점 (돌풍이 끌어당길 중심)
function hitEnemy(e, dmg, natures, kx, ky, hx, hy, fromChain) {
  if (e.dead) return;
  let km = 1;
  for (const n of natures) {
    if (n === 'fire') e.burn = 3;
    else if (n === 'ice') {
      e.chill = 2; e.chillStacks = (e.chillStacks || 0) + 1;
      if (e.chillStacks >= 3) { e.frozen = 1.2; e.chillStacks = 0; burst(e.x, e.y, '#e6fbff', 14, 220, 'ice'); }
    } else if (n === 'impact') { km = 2.6; e.stun = 0.45; }
    else if (n === 'wind' && hx != null) pullAround(hx, hy, 130, 520, e);
  }
  if (e.frozen > 0) km *= 0.2;
  damageEnemy(e, dmg, kx * km, ky * km);
  if (natures.includes('shock') && !fromChain) chain(e, dmg, natures);
}

function chain(from, dmg, natures) {
  let best = null, bd = 190;
  for (const o of enemies) {
    if (o === from || o.dead || o.spawnT > 0) continue;
    const d = Math.hypot(o.x - from.x, o.y - from.y);
    if (d < bd) { bd = d; best = o; }
  }
  if (!best) return;
  boltFx(from.x, from.y, best.x, best.y, NATURES.shock.color, 3);
  hitEnemy(best, dmg * 0.6, natures, 0, 0, best.x, best.y, true);
}

function pullAround(x, y, radius, strength, except) {
  for (const o of enemies) {
    if (o === except || o.dead || o.spawnT > 0) continue;
    const dx = x - o.x, dy = y - o.y, d = Math.hypot(dx, dy);
    if (d < radius && d > 1) { o.kx += dx / d * strength * (1 - d / radius); o.ky += dy / d * strength * (1 - d / radius); }
  }
  for (let i = 0; i < 6; i++) trail('wind', x + (Math.random() - 0.5) * radius, y + (Math.random() - 0.5) * radius, 10, 4);
}

function explodeAt(x, y, r, dmg, natures, color) {
  for (const e of enemies) {
    if (e.dead || e.spawnT > 0) continue;
    const d = Math.hypot(e.x - x, e.y - y);
    if (d < r + e.size / 2) hitEnemy(e, dmg, natures, (e.x - x) / (d || 1) * 300, (e.y - y) / (d || 1) * 300, x, y);
  }
  const ps = NATURES[natures[natures.length - 1]].particles;
  for (let i = 0; i < 26; i++) {
    const a = Math.random() * Math.PI * 2, s = r * (2 + Math.random() * 2.5);
    particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.35 + Math.random() * 0.25, max: 0.6, color: ps[i % 3], size: 3 + Math.random() * 4, type: natures[natures.length - 1] });
  }
  particles.push({ x, y, vx: 0, vy: 0, life: 0.3, max: 0.3, color, size: r, type: 'ring' });
  shake = Math.max(shake, 8); hitstop = Math.max(hitstop, 0.05);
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
  enemies.push({ id: nextId++, x, y, size: 26, speed: 95 + Math.random() * 40, hp: 3, flash: 0, pop: 0, kx: 0, ky: 0, spawnT: 0.4, burn: 0, burnTick: 0, chill: 0, chillStacks: 0, frozen: 0, stun: 0 });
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
const GLOW_TYPES = new Set(Object.keys(NATURES));
function burst(x, y, color, n, speed, type) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, s = speed * (0.3 + Math.random() * 0.7);
    particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.4 + Math.random() * 0.3, max: 0.7, color, size: 2 + Math.random() * 3, type });
  }
}
function trail(nature, x, y, spread, size) {
  const nt = NATURES[nature];
  particles.push({
    x: x + (Math.random() - 0.5) * spread, y: y + (Math.random() - 0.5) * spread,
    vx: (Math.random() - 0.5) * 40, vy: nt.rise ? -40 - Math.random() * 50 : (Math.random() - 0.3) * 40,
    life: 0.25 + Math.random() * 0.25, max: 0.5,
    color: nt.particles[Math.floor(Math.random() * 3)], size: size * (0.6 + Math.random() * 0.6), type: nature,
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
    const drag = GLOW_TYPES.has(p.type) ? 0.95 : p.type === 'text' ? 0.97 : 0.9;
    p.vx *= drag; p.vy *= drag;
  }
  particles = particles.filter(p => p.life > 0);
  if (mode !== 'play') return;
  if (hitstop > 0) { hitstop -= dt; return; }

  // 이동 (돌진 중엔 돌진이 우선)
  const inp = readInput();
  if (player.dash) {
    const d = player.dash;
    player.x += d.vx * dt; player.y += d.vy * dt; d.t -= dt;
    player.invuln = Math.max(player.invuln, 0.1);
    trail(d.natures[d.natures.length - 1], player.x, player.y, 20, 7);
    for (const e of enemies) {
      if (e.dead || e.spawnT > 0 || d.hit.has(e.id)) continue;
      if (Math.hypot(e.x - player.x, e.y - player.y) < player.r + e.size / 2 + 6) {
        d.hit.add(e.id);
        const len = Math.hypot(d.vx, d.vy);
        hitEnemy(e, d.damage, d.natures, d.vx / len * 380, d.vy / len * 380, e.x, e.y);
        hitstop = Math.max(hitstop, 0.03); shake = Math.max(shake, 5);
      }
    }
    if (d.t <= 0) { player.vx = d.vx * 0.15; player.vy = d.vy * 0.15; player.dash = null; }
  } else {
    const accel = 12;
    player.vx += (inp.x * player.speed - player.vx) * Math.min(1, accel * dt);
    player.vy += (inp.y * player.speed - player.vy) * Math.min(1, accel * dt);
    player.x += player.vx * dt; player.y += player.vy * dt;
  }
  player.x = Math.max(player.r, Math.min(ROOM.w - player.r, player.x));
  player.y = Math.max(player.r, Math.min(ROOM.h - player.r, player.y));
  const moving = Math.hypot(player.vx, player.vy) > 20;
  player.bob = moving ? player.bob + dt * 12 : 0;
  player.invuln = Math.max(0, player.invuln - dt);
  for (let i = 0; i < 3; i++) player.skillCd[i] = Math.max(0, player.skillCd[i] - dt);

  const target = nearestEnemy(player.x, player.y, player.range);
  if (!player.dash) {
    if (target) player.facing = Math.atan2(target.y - player.y, target.x - player.x);
    else if (moving) player.facing = Math.atan2(player.vy, player.vx);
  }

  player.fireCd -= dt;
  if (attacking() && player.fireCd <= 0 && !player.dash) {
    player.fireCd = player.fireRate;
    const a = player.facing + (Math.random() - 0.5) * 0.06;
    bullets.push({ kind: 'basic', x: player.x + Math.cos(a) * 22, y: player.y + Math.sin(a) * 22, vx: Math.cos(a) * 720, vy: Math.sin(a) * 720, r: 5, damage: 1, life: 0.9 });
    player.vx -= Math.cos(a) * 25; player.vy -= Math.sin(a) * 25;
  }

  // 탄
  for (const b of bullets) {
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    if (b.kind === 'skill') {
      const tn = b.natures[b.natures.length - 1];
      trail(tn, b.x, b.y, b.r, b.shape === 'ball' ? 8 : 5);
      if (b.shape === 'ball') trail(b.natures[0], b.x, b.y, b.r, 6);
    }
    const out = b.x < 0 || b.y < 0 || b.x > ROOM.w || b.y > ROOM.h;
    if (out || b.life <= 0) {
      if (b.kind === 'skill' && b.shape === 'ball') explodeAt(b.x, b.y, 70, b.damage, b.natures, b.color);
      b.life = 0; continue;
    }
    for (const e of enemies) {
      if (b.life <= 0 || e.dead || e.spawnT > 0) continue;
      if (b.hit && b.hit.has(e.id)) continue;
      if (Math.abs(b.x - e.x) < e.size / 2 + b.r && Math.abs(b.y - e.y) < e.size / 2 + b.r) {
        const len = Math.hypot(b.vx, b.vy);
        if (b.kind === 'skill') {
          b.hit.add(e.id);
          if (b.shape === 'ball') { explodeAt(b.x, b.y, 70, b.damage, b.natures, b.color); b.life = 0; break; }
          burst(b.x, b.y, NATURES[b.natures[b.natures.length - 1]].particles[0], 10, 220, b.natures[b.natures.length - 1]);
          shake = Math.max(shake, 3); hitstop = Math.max(hitstop, 0.025);
          hitEnemy(e, b.damage, b.natures, b.vx / len * 300, b.vy / len * 300, b.x, b.y);
          if (b.pierce > 0) b.pierce--; else b.life = 0;
        } else {
          b.life = 0;
          burst(b.x, b.y, '#ffffff', 4, 120);
          damageEnemy(e, b.damage, b.vx / len * 220, b.vy / len * 220);
        }
      }
    }
  }
  bullets = bullets.filter(b => b.life > 0);

  // 회오리·뇌운
  for (const z of zones) {
    z.x = Math.max(z.r * 0.5, Math.min(ROOM.w - z.r * 0.5, z.x + z.vx * dt));
    z.y = Math.max(z.r * 0.5, Math.min(ROOM.h - z.r * 0.5, z.y + z.vy * dt));
    z.life -= dt; z.tick -= dt; z.spin += dt * 9;
    if (z.kind === 'tornado') {
      // 계속 빨아들이기
      for (const e of enemies) {
        if (e.dead || e.spawnT > 0) continue;
        const dx = z.x - e.x, dy = z.y - e.y, d = Math.hypot(dx, dy);
        if (d < z.r + 70 && d > 4) { e.kx += dx / d * 900 * dt * 3; e.ky += dy / d * 900 * dt * 3; }
      }
      for (let i = 0; i < 3; i++) {
        const a = Math.random() * Math.PI * 2, rr = z.r * Math.random();
        trail(z.natures[i % z.natures.length], z.x + Math.cos(a) * rr, z.y + Math.sin(a) * rr, 6, z.r > 80 ? 9 : 6);
      }
      if (z.tick <= 0) {
        z.tick = 0.3;
        const tickN = z.natures.filter(n => n !== 'wind');
        for (const e of enemies) {
          if (e.dead || e.spawnT > 0) continue;
          if (Math.hypot(e.x - z.x, e.y - z.y) < z.r + e.size / 2) hitEnemy(e, z.damage, tickN, 0, 0, null, null);
        }
      }
    } else if (z.kind === 'storm') {
      if (Math.random() < dt * 8) trail('shock', z.x + (Math.random() - 0.5) * 120, z.y - 60 + (Math.random() - 0.5) * 30, 10, 6);
      if (z.tick <= 0) {
        z.tick = 0.4;
        const cands = enemies.filter(e => !e.dead && e.spawnT <= 0 && Math.hypot(e.x - z.x, e.y - z.y) < z.r);
        if (cands.length) {
          const e = cands[Math.floor(Math.random() * cands.length)];
          boltFx(e.x + (Math.random() - 0.5) * 40, e.y - 260, e.x, e.y, NATURES.shock.color, 5);
          hitEnemy(e, z.damage, z.natures, 0, 0, e.x, e.y);
          shake = Math.max(shake, 5); hitstop = Math.max(hitstop, 0.03);
        }
      }
    }
  }
  zones = zones.filter(z => z.life > 0);

  // 적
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
    e.stun = Math.max(0, e.stun - dt);
    if ((e.chill > 0 || e.frozen > 0) && Math.random() < dt * 10) trail('ice', e.x, e.y, e.size, 4);
    if (e.stun > 0 && Math.random() < dt * 12) trail('impact', e.x, e.y - 16, 16, 3);

    const slow = e.frozen > 0 || e.stun > 0 ? 0 : e.chill > 0 ? 0.5 : 1;
    const dx = player.x - e.x, dy = player.y - e.y, d = Math.hypot(dx, dy) || 1;
    e.x += (dx / d * e.speed * slow + e.kx) * dt;
    e.y += (dy / d * e.speed * slow + e.ky) * dt;
    e.kx *= 0.85; e.ky *= 0.85;
    e.x = Math.max(e.size / 2, Math.min(ROOM.w - e.size / 2, e.x));
    e.y = Math.max(e.size / 2, Math.min(ROOM.h - e.size / 2, e.y));
    if (!e.dead && e.frozen <= 0 && e.stun <= 0 && player.invuln <= 0 && d < player.r + e.size / 2) {
      player.hp -= 1; player.invuln = 1; shake = 10;
      player.vx -= dx / d * 300; player.vy -= dy / d * 300;
      burst(player.x, player.y, '#7fd1ff', 10, 200);
      if (player.hp <= 0) { bullets = []; zones = []; player.dash = null; burst(player.x, player.y, '#7fd1ff', 30, 320); showOver(); return; }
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
// 결정적 난수 (매번 같은 바닥)
function rng(seed) { return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }
const floor = (() => {
  const c = document.createElement('canvas'); c.width = ROOM.w; c.height = ROOM.h;
  const g = c.getContext('2d'), R = rng(7);
  g.fillStyle = '#0c0f18'; g.fillRect(0, 0, ROOM.w, ROOM.h);
  const H = 60;
  for (let row = 0, y = 0; y < ROOM.h; row++, y += H) {
    let x = row % 2 ? -R() * 60 : -R() * 30;
    while (x < ROOM.w) {
      const w = 70 + R() * 70, gap = 3;
      const l = 11.5 + R() * 3.5, hue = 222 + R() * 12;
      g.fillStyle = `hsl(${hue}, 12%, ${l}%)`;
      g.fillRect(x + gap, y + gap, w - gap * 2, H - gap * 2);
      g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(x + gap, y + gap, w - gap * 2, 2);
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x + gap, y + H - gap - 3, w - gap * 2, 3);
      for (let k = 0; k < 14; k++) { g.fillStyle = R() < 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.12)'; g.fillRect(x + gap + R() * (w - 8), y + gap + R() * (H - 8), 2, 2); }
      if (R() < 0.12) {
        g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 1.2; g.beginPath();
        let cx = x + w * (0.2 + R() * 0.6), cy = y + gap; g.moveTo(cx, cy);
        for (let k = 0; k < 4; k++) { cx += (R() - 0.5) * 18; cy += H / 4; g.lineTo(cx, cy); }
        g.stroke();
      }
      x += w;
    }
  }
  // 가운데 희미한 마법진
  const mx = ROOM.w / 2, my = ROOM.h / 2;
  g.save(); g.translate(mx, my);
  g.strokeStyle = 'rgba(212,175,106,0.10)'; g.fillStyle = 'rgba(212,175,106,0.10)';
  for (const [r, w] of [[230, 3], [212, 1], [150, 2], [92, 1]]) { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke(); }
  g.lineWidth = 2;
  for (const off of [0, Math.PI]) {
    g.beginPath();
    for (let i = 0; i <= 3; i++) { const a = off - Math.PI / 2 + i * Math.PI * 2 / 3; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 150, Math.sin(a) * 150); }
    g.stroke();
  }
  for (let i = 0; i < 24; i++) {
    const a = i / 24 * Math.PI * 2;
    g.save(); g.rotate(a); g.translate(0, -221);
    if (i % 2) g.fillRect(-1, -5, 2, 10); else { g.beginPath(); g.moveTo(0, -6); g.lineTo(4, 0); g.lineTo(0, 6); g.lineTo(-4, 0); g.fill(); }
    g.restore();
  }
  g.restore();
  // 가장자리 어둡게
  const v = g.createRadialGradient(mx, my, 200, mx, my, 760);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.6)');
  g.fillStyle = v; g.fillRect(0, 0, ROOM.w, ROOM.h);
  // 돌벽
  g.strokeStyle = '#2a2f40'; g.lineWidth = 16; g.strokeRect(8, 8, ROOM.w - 16, ROOM.h - 16);
  g.strokeStyle = '#11141f'; g.lineWidth = 2; g.strokeRect(1, 1, ROOM.w - 2, ROOM.h - 2);
  g.strokeStyle = 'rgba(212,175,106,0.55)'; g.lineWidth = 1.5; g.strokeRect(16.5, 16.5, ROOM.w - 33, ROOM.h - 33);
  return c;
})();

function drawButton(b, label, active, cdRatio, color, fused, icon) {
  ctx.globalAlpha = 0.94;
  const g = ctx.createRadialGradient(b.x, b.y - b.r * 0.3, b.r * 0.1, b.x, b.y, b.r);
  g.addColorStop(0, active ? '#3a4466' : '#232a40'); g.addColorStop(1, active ? '#1c2236' : '#0f1322');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = fused ? '#e9c77e' : '#a88a55'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = color; ctx.lineWidth = 1.5; ctx.globalAlpha = 0.6;
  ctx.beginPath(); ctx.arc(b.x, b.y, b.r - 4, 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = 0.94;
  ctx.fillStyle = '#efe6d0'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (icon && icon.complete && icon.naturalWidth) {
    const s = b.r * 1.08;
    ctx.drawImage(icon, b.x - s / 2, b.y - s / 2 - b.r * 0.14, s, s);
    ctx.font = `700 ${Math.max(9, Math.round(b.r * 0.26))}px ${FONT}`;
    ctx.fillText(label, b.x, b.y + b.r * 0.6);
  } else {
    ctx.font = `700 ${Math.round(b.r * 0.36)}px ${FONT}`;
    ctx.fillText(label, b.x, b.y);
  }
  if (cdRatio > 0) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.beginPath(); ctx.moveTo(b.x, b.y);
    ctx.arc(b.x, b.y, b.r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * cdRatio); ctx.closePath(); ctx.fill();
  }
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.globalAlpha = 1;
}

function draw() {
  ctx.fillStyle = '#080a12';
  ctx.fillRect(0, 0, innerWidth, innerHeight);

  ctx.save();
  ctx.translate(offX, offY);
  ctx.scale(scale, scale);

  ctx.drawImage(floor, 0, 0);

  // 스킬 발밑 마법진
  for (const p of particles) if (p.type === 'sigil') {
    const k = 1 - p.life / p.max;
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(k * 1.2);
    ctx.globalAlpha = (1 - k) * 0.9; ctx.strokeStyle = p.color; ctx.fillStyle = p.color;
    const r = p.size * (0.7 + k * 0.5);
    ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, 0, r * 0.8, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 1.5; ctx.beginPath();
    for (let i = 0; i <= 4; i++) { const a = -Math.PI / 2 + i * Math.PI * 4 / 5; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8); }
    ctx.closePath(); ctx.stroke();
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; ctx.fillRect(Math.cos(a) * r * 0.9 - 1.5, Math.sin(a) * r * 0.9 - 1.5, 3, 3); }
    ctx.restore();
  }
  ctx.globalAlpha = 1;

  // 회오리·뇌운 바닥 표시
  for (const z of zones) {
    ctx.globalAlpha = Math.min(1, z.life * 2) * 0.5;
    if (z.kind === 'tornado') {
      ctx.strokeStyle = z.color; ctx.lineWidth = 3;
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        ctx.arc(z.x, z.y, z.r * (0.35 + k * 0.3), z.spin + k * 2, z.spin + k * 2 + Math.PI * 1.2);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = 'rgba(40,40,70,0.5)';
      ctx.beginPath(); ctx.ellipse(z.x, z.y - 60, 110, 34, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = z.color; ctx.lineWidth = 1; ctx.setLineDash([6, 8]);
      ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    }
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
    const blink = !player.dash && player.invuln > 0 && Math.floor(player.invuln * 12) % 2 === 0;
    const hop = Math.abs(Math.sin(player.bob)) * 5;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(player.x, player.y + player.r * 0.8, player.r * 0.9, player.r * 0.35, 0, 0, Math.PI * 2); ctx.fill();
    if (!blink) {
      ctx.fillStyle = player.dash ? player.dash.color : '#3f6fb8';
      ctx.beginPath(); ctx.arc(player.x, player.y - hop, player.r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#e9c77e'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(player.x, player.y - hop, player.r, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#efe6d0';
      ctx.beginPath(); ctx.arc(player.x + Math.cos(player.facing) * 6, player.y - hop + Math.sin(player.facing) * 6 - 3, 6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#c9a46a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(player.x + Math.cos(player.facing) * 10, player.y - hop + Math.sin(player.facing) * 10);
      ctx.lineTo(player.x + Math.cos(player.facing) * 30, player.y - hop + Math.sin(player.facing) * 30);
      ctx.stroke(); ctx.lineCap = 'butt';
    }
  }

  // 빛나는 것들
  ctx.globalCompositeOperation = 'lighter';
  for (const b of bullets) if (b.kind === 'skill') {
    if (b.shape === 'arrow' || b.shape === 'lance') {
      const a = Math.atan2(b.vy, b.vx), L = b.shape === 'lance' ? 34 : 22;
      ctx.strokeStyle = b.color; ctx.lineWidth = b.shape === 'lance' ? 7 : 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(b.x - Math.cos(a) * L, b.y - Math.sin(a) * L); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(b.x - Math.cos(a) * L * 0.5, b.y - Math.sin(a) * L * 0.5); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.lineCap = 'butt';
    } else {
      const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r * 2.2);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.4, b.color); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 2.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  for (const p of particles) {
    if (GLOW_TYPES.has(p.type)) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (0.4 + p.life / p.max * 0.6), 0, Math.PI * 2); ctx.fill();
    } else if (p.type === 'ring') {
      const k = 1 - p.life / p.max;
      ctx.globalAlpha = 1 - k;
      ctx.strokeStyle = p.color; ctx.lineWidth = 6 * (1 - k) + 1;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (0.6 + k * 0.7), 0, Math.PI * 2); ctx.stroke();
    } else if (p.type === 'bolt') {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      for (const [w, c] of [[p.width * 2.5, p.color], [p.width * 0.6, '#ffffff']]) {
        ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(p.pts[0][0], p.pts[0][1]);
        for (const pt of p.pts) ctx.lineTo(pt[0], pt[1]);
        ctx.stroke();
      }
    }
  }
  ctx.globalCompositeOperation = 'source-over';
  for (const p of particles) {
    if (p.type === 'text') {
      ctx.globalAlpha = Math.min(1, p.life / p.max * 1.5);
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#000000'; ctx.lineWidth = 3;
      ctx.font = `700 19px ${FONT}`; ctx.textAlign = 'center';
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

  if (mode === 'build') return;

  // 생명: 붉은 보석
  for (let i = 0; i < player.maxHp; i++) {
    const x = 22 + i * 24, y = 46, full = i < player.hp;
    ctx.beginPath(); ctx.moveTo(x, y - 10); ctx.lineTo(x + 8, y); ctx.lineTo(x, y + 10); ctx.lineTo(x - 8, y); ctx.closePath();
    ctx.fillStyle = full ? '#e0464f' : '#22283a'; ctx.fill();
    ctx.strokeStyle = full ? '#e9c77e' : '#4a4f62'; ctx.lineWidth = 1.5; ctx.stroke();
    if (full) { ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.moveTo(x, y - 7); ctx.lineTo(x + 3, y - 2); ctx.lineTo(x, y); ctx.lineTo(x - 3, y - 2); ctx.fill(); }
  }
  ctx.fillStyle = '#e9c77e'; ctx.font = `700 17px ${FONT}`; ctx.textAlign = 'right';
  ctx.fillText(`처치 ${kills}`, innerWidth - 14, 44);
  ctx.textAlign = 'left';

  if (mode === 'play') {
    drawButton(btn.attack, '공격', attacking(), 0, '#efe6d0', true);
    loadout.forEach((sk, i) => drawButton(btn.skills[i], sk.name, false, player.skillCd[i] / SHAPES[sk.shape].cooldown, sk.color, !sk.base, iconImg(sk)));
    if (stick.active) {
      ctx.strokeStyle = 'rgba(233,199,126,0.4)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(stick.cx, stick.cy, stick.max, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(233,199,126,0.45)';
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
Object.defineProperty(window, '__game', { get: () => ({ mode, player, enemies, bullets, zones, kills, btn, store, loadout, resolve, BASE_KEYS }) });
