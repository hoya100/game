// RPG 시험작 v0.7 — 타이틀·캐릭터 만들기·마을·숲 던전(방 5개+보스)·성장. (data.js, art.js 뒤에 로드)
'use strict';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const $ = id => document.getElementById(id);

let ROOM = { w: 1400, h: 900 };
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

// 저장(store, save)은 data.js
let loadout = store.loadout.map(resolve);
function refreshLoadout() { loadout = store.loadout.map(resolve); }

// ==================== 게임 상태 ====================
let mode = 'title';
let player, enemies, bullets, zones, particles, kills, shake, hitstop, nextId;
let ebullets = [], pickups = [], obstacles = [], scene = null, run = null;
enemies = []; bullets = []; zones = []; particles = []; shake = 0; hitstop = 0;
function setMode(m) { mode = m; clearInput(); }

function reset() {
  const lv = store.lv, mhp = heroMaxHp(lv);
  player = {
    x: ROOM.w / 2, y: ROOM.h - 90, r: 18, speed: 260,
    vx: 0, vy: 0, facing: -Math.PI / 2, bob: 0, t: 0, flip: false, swing: 0,
    hp: mhp, maxHp: mhp, atk: heroAtk(lv), invuln: 0,
    fireCd: 0, fireRate: isMelee() ? 0.36 : 0.28, range: 1500,
    skillCd: [0, 0, 0], dash: null,
  };
  enemies = []; bullets = []; zones = []; particles = []; ebullets = []; pickups = [];
  kills = 0; shake = 0; hitstop = 0; nextId = 1;
}
// ==================== 입력 ====================
const keys = new Set();
let attackHeldKey = false;
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  keys.add(k);
  if (mode === 'town' && (k === 'e' || k === 'enter' || k === ' ')) interact();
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
  if (mode !== 'play' && mode !== 'town') return;
  if (e.clientX < innerWidth / 2) {
    if (!stick.active) {
      stick.active = true; stick.id = e.pointerId;
      stick.cx = e.clientX; stick.cy = e.clientY; stick.dx = stick.dy = 0;
      canvas.setPointerCapture(e.pointerId);
    }
    return;
  }
  if (mode === 'town') {
    if (nearSpot && Math.hypot(e.clientX - btn.attack.x, e.clientY - btn.attack.y) < btn.attack.r + 24) interact();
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
  scale = Math.max(innerHeight / 640, innerWidth / 1350);  // 캐릭터가 큼직하게 보이는 줌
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

// 카메라: 캐릭터를 따라가되 맵 밖은 조금만 보이게
const cam = { x: 0, y: 0 };
function updateCamera() {
  if (!player) return;
  const vw = innerWidth / scale, vh = innerHeight / scale, M = 90;
  const cl = (v, lo, hi) => lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, v));
  cam.x = cl(player.x, vw / 2 - M, ROOM.w + M - vw / 2);
  cam.y = cl(player.y - 30, vh / 2 - M - 140, ROOM.h + M - vh / 2);
  const k = store.settings.shake ? shake : 0;
  const sx = (Math.random() - 0.5) * k, sy = (Math.random() - 0.5) * k;
  offX = innerWidth / 2 - (cam.x + sx) * scale;
  offY = innerHeight / 2 - (cam.y + sy) * scale;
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
    + `<div class="stats"><span>Lv <b>${skillState(sk.key).lv}</b> (${skillState(sk.key).exp}/${skillNeed(skillState(sk.key).lv)})</span><span>피해 <b>${s.damage}</b>${rep ? ' (반복)' : ''}</span><span>쿨타임 <b>${s.cooldown}초</b></span></div>`;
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
  $('dexText').textContent = `합체 도감 ${n}/${TOTAL_FUSIONS} · ${MATS.common.name} ${store.mats.common || 0}`;
  $('dexFill').style.width = (n / TOTAL_FUSIONS * 100) + '%';
  if (tab === 'equip') renderEquip(); else renderForge();
}

function renderEquip() {
  const owned = $('owned'); owned.innerHTML = '';
  $('ownedCount').textContent = store.owned.length;
  for (const key of store.owned) {
    const sk = resolve(key), slot = store.loadout.indexOf(key);
    const c = el('button', 'card stone' + (key === selected ? ' on' : ''),
      `${iconSVG(sk, 26)}<span class="cname">${sk.name} <small>Lv${skillState(key).lv}</small></span>${sk.base ? '' : '<span class="spark">✦</span>'}${slot >= 0 ? `<span class="badge">${slot + 1}</span>` : ''}`);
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
      `${role ? `<span class="role">${role}</span>` : ''}${iconSVG(sk, 30)}<span class="mname">${sk.name} <small>Lv${skillState(key).lv}</small></span><span class="pill" style="--c:${sk.color}">${NATURES[sk.natures[0]].adj}</span>`);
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
    const nat = BASES[pickB].nature, miss = fuseCheck(pickA, pickB);
    res.innerHTML = `<div class="mystery"><div class="orb" style="--c1:${c1};--c2:${c2}">?</div><div><div class="dname">???</div><small>처음 보는 조합이야.<br>`
      + `필요: 두 스킬 Lv${FUSE_LV} · ${MATS.common.name} ×${FUSE_COMMON} · ${MATS[nat].name} ×${FUSE_NATURE}</small>`
      + (miss.length ? `<br><small style="color:#ff8a80">${miss.join(' · ')}</small>` : '') + `</div></div>`;
    fb.disabled = miss.length > 0; fb.textContent = miss.length ? '조건 부족' : '합체!';
  }
}

// 합체 조건: 두 스킬 Lv5 이상 + 재료 (부족한 것 목록, 비면 가능)
function fuseCheck(a, b) {
  const miss = [], nat = BASES[b].nature;
  const low = [a, b].filter(k => skillState(k).lv < FUSE_LV).map(k => `${BASES[k].name} Lv${skillState(k).lv}`);
  if (low.length) miss.push(`Lv 부족: ${low.join(', ')}`);
  if ((store.mats.common || 0) < FUSE_COMMON) miss.push(`${MATS.common.name} ${store.mats.common || 0}/${FUSE_COMMON}`);
  if ((store.mats[nat] || 0) < FUSE_NATURE) miss.push(`${MATS[nat].name} ${store.mats[nat] || 0}/${FUSE_NATURE}`);
  return miss;
}
function fuse() {
  if (!pickA || !pickB) return;
  const key = `${pickA}+${pickB}`;
  if (store.discovered.includes(key) || fuseCheck(pickA, pickB).length) return;
  store.mats.common -= FUSE_COMMON; store.mats[BASES[pickB].nature] -= FUSE_NATURE;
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
  setMode('build');
  $('build').style.display = 'flex';
  $('startBtn').textContent = '나가기 ▶';
  renderBuild();
}
function closeBuild() { $('build').style.display = 'none'; setMode('town'); }
document.querySelectorAll('.tab').forEach(t => { t.onclick = () => { tab = t.dataset.tab; renderBuild(); }; });
$('startBtn').onclick = closeBuild;
$('fuseBtn').onclick = fuse;
$('revealOk').onclick = closeReveal;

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
  const sk = loadout[i], N = sk.natures, shape = { ...SHAPES[sk.shape], damage: SHAPES[sk.shape].damage * skillMul(sk.key) };
  const pierce = N.includes('pierce');
  player.skillCd[i] = shape.cooldown * cdMul();
  useSkill(sk);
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
  if (e.boss) { e.frozen = Math.min(e.frozen, 0.5); e.stun = Math.min(e.stun, 0.15); }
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
function spawnEnemy(type, x, y) {
  const d = ENEMY[type];
  enemies.push({ id: nextId++, type, boss: type === 'boss', x, y, size: d.size, speed: d.speed * (0.9 + Math.random() * 0.2),
    hp: d.hp, maxHp: d.hp, dmg: d.dmg, exp: d.exp, kres: type === 'boss' ? 0.12 : type === 'mushroom' ? 0.6 : 1,
    t: Math.random() * 5, act: 1.5 + Math.random(), windup: 0, enraged: false,
    flash: 0, pop: 0, kx: 0, ky: 0, spawnT: 0.5, burn: 0, burnTick: 0, chill: 0, chillStacks: 0, frozen: 0, stun: 0 });
}

function damageEnemy(e, amount, kx, ky, quiet) {
  e.hp -= amount; e.flash = 0.1; e.pop = 0.15;
  e.kx += kx * e.kres; e.ky += ky * e.kres;
  if (!quiet && store.settings.numbers) floatText(e.x, e.y - 18 - e.size * 0.6, amount);
  if (e.hp <= 0 && !e.dead) {
    e.dead = true; kills++; onKill(e);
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
  const v = Math.max(1, Math.round(amount));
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
  fade = Math.max(0, fade - dt * 2.5);
  if (mode === 'town') { updateTown(dt); return; }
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
  collideObstacles(player, player.r);
  player.t += dt; player.swing = Math.max(0, player.swing - dt);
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
    basicAttack();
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
    e.t += dt;
    if (e.spawnT > 0) { e.spawnT -= dt; continue; }
    if (e.burn > 0 && !e.dead) {
      e.burn -= dt; e.burnTick -= dt;
      if (Math.random() < dt * 25) trail('fire', e.x, e.y - 6, e.size * 0.8, 5);
      if (e.burnTick <= 0) { e.burnTick = 0.5; damageEnemy(e, player.atk * 0.5, 0, 0, true); }
    }
    e.chill = Math.max(0, e.chill - dt);
    if (e.chill <= 0) e.chillStacks = 0;
    e.frozen = Math.max(0, e.frozen - dt);
    e.stun = Math.max(0, e.stun - dt);
    if ((e.chill > 0 || e.frozen > 0) && Math.random() < dt * 10) trail('ice', e.x, e.y, e.size, 4);
    if (e.stun > 0 && Math.random() < dt * 12) trail('impact', e.x, e.y - 16, 16, 3);

    const slow = e.frozen > 0 || e.stun > 0 ? 0 : e.chill > 0 ? 0.5 : 1;
    const dx = player.x - e.x, dy = player.y - e.y, d = Math.hypot(dx, dy) || 1;
    let mv = [dx / d * e.speed * slow, dy / d * e.speed * slow];
    if (e.boss) mv = bossAI(e, dt, dx, dy, d, slow);
    else if (e.type === 'sprout') { mv = [0, 0]; sproutAI(e, dt, slow); }
    e.x += (mv[0] + e.kx) * dt;
    e.y += (mv[1] + e.ky) * dt;
    e.kx *= 0.85; e.ky *= 0.85;
    e.x = Math.max(e.size / 2, Math.min(ROOM.w - e.size / 2, e.x));
    e.y = Math.max(e.size / 2, Math.min(ROOM.h - e.size / 2, e.y));
    if (!e.boss) collideObstacles(e, e.size / 2);
    if (!e.dead && e.frozen <= 0 && e.stun <= 0 && player.invuln <= 0 && d < player.r + e.size / 2) {
      hurtPlayer(e.dmg, e.x, e.y);
      if (mode !== 'play') return;
    }
  }
  for (let i = 0; i < enemies.length; i++) for (let j = i + 1; j < enemies.length; j++) {
    const a = enemies[i], b = enemies[j];
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, min = (a.size + b.size) / 2;
    if (d < min) { const push = (min - d) / 2; a.x -= dx / d * push; a.y -= dy / d * push; b.x += dx / d * push; b.y += dy / d * push; }
  }
  enemies = enemies.filter(e => !e.dead);

  updateRoom(dt);
}

// ==================== 그리기 ====================
// 결정적 난수 (매번 같은 바닥)
function rng(seed) { return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }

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
  if (!scene || !player) return;

  ctx.save();
  ctx.translate(offX, offY);
  ctx.scale(scale, scale);

  drawGround();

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

  drawWorldSorted();

  // 빛나는 것들 (몸통 높이로 조금 올려 그림)
  ctx.save(); ctx.translate(0, -28);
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
    } else if (p.type === 'slash') {
      const k = 1 - p.life / p.max;
      ctx.globalAlpha = 1 - k; ctx.strokeStyle = p.color; ctx.lineCap = 'round';
      for (const [w, rr] of [[14 * (1 - k) + 2, 0.75], [5, 0.9]]) {
        ctx.lineWidth = w; ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * rr, p.a - 1.1 + k * 0.5, p.a + 1.1 + k * 0.5); ctx.stroke();
      }
      ctx.lineCap = 'butt';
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
  drawLabels();
  ctx.restore();
  drawHud();
}
// ==================== HUD ====================
function bar(x, y, w, h, k, c1, c2) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#2a2230'; ctx.fillRect(x, y, w, h);
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, c1); g.addColorStop(1, c2);
  ctx.fillStyle = g; ctx.fillRect(x, y, w * Math.max(0, Math.min(1, k)), h);
  ctx.strokeStyle = '#a88a55'; ctx.lineWidth = 1; ctx.strokeRect(x - 1.5, y - 1.5, w + 3, h + 3);
}
function hudText(t, x, y, size, color, align) {
  ctx.font = `700 ${size}px ${FONT}`; ctx.textAlign = align || 'left';
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.strokeText(t, x, y);
  ctx.fillStyle = color; ctx.fillText(t, x, y); ctx.textAlign = 'left';
}
function drawStick() {
  if (!stick.active) return;
  ctx.strokeStyle = 'rgba(233,199,126,0.4)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(stick.cx, stick.cy, stick.max, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = 'rgba(233,199,126,0.45)';
  ctx.beginPath(); ctx.arc(stick.cx + stick.dx, stick.cy + stick.dy, 24, 0, Math.PI * 2); ctx.fill();
}
function drawHud() {
  if (fade > 0) { ctx.fillStyle = `rgba(0,0,0,${fade})`; ctx.fillRect(0, 0, innerWidth, innerHeight); }
  if (mode !== 'play' && mode !== 'town' && mode !== 'ending') return;
  const h = store.hero || { name: '' };
  hudText(`${h.name}  Lv${store.lv} · ${JOBS[store.activeJob].name}`, 16, 28, 15, '#f0d595');
  if (store.title) hudText(`「${store.title}」`, 16, 46, 12, '#d8cfb8');
  if (scene === 'town') {
    hudText(`${MATS.common.name} ${store.mats.common || 0}   ${MATS.shard.name} ${store.mats.shard || 0}`, innerWidth - 14, 28, 13, '#d8cfb8', 'right');
    hudText('경험치', 16, 66, 11, '#9c937d');
    bar(58, 58, 140, 7, store.exp / expNeed(store.lv), '#9fe07a', '#4a9a3a');
    if (nearSpot) {
      drawButton(btn.attack, '들어가기', true, 0, '#efe6d0', true);
      hudText(`${nearSpot.label} (E)`, btn.attack.x, btn.attack.y - btn.attack.r - 12, 14, '#f0d595', 'center');
    }
    drawStick();
    return;
  }
  // 던전
  bar(16, 56, 150, 12, player.hp / player.maxHp, '#ff7a7a', '#b8323c');
  hudText(`${Math.ceil(player.hp)}/${player.maxHp}`, 16, 86, 12, '#efe6d0');
  // 방 진행 (5개 + 보스)
  const cx = innerWidth / 2;
  for (let i = 0; i < ROOMS.length; i++) {
    const x = cx + (i - 2.5) * 26, y = 22, on = i === roomIdx, done = i < roomIdx;
    ctx.fillStyle = on ? '#f0d595' : done ? '#7a9a5a' : 'rgba(0,0,0,0.5)';
    ctx.strokeStyle = '#a88a55'; ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (i === ROOMS.length - 1) { ctx.moveTo(x, y - 9); ctx.lineTo(x + 9, y); ctx.lineTo(x, y + 9); ctx.lineTo(x - 9, y); ctx.closePath(); }
    else ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }
  const boss = enemies.find(e => e.boss && !e.dead);
  if (boss) {
    hudText('고목 수호자', cx, 50, 13, '#ffb38a', 'center');
    bar(cx - 120, 56, 240, 9, boss.hp / boss.maxHp, '#ffb35c', '#c0451f');
  } else if (door && door.open && !ROOMS[roomIdx].boss) hudText('길이 열렸다! 위쪽 문으로', cx, 54, 14, '#9fe07a', 'center');
  let n = 0; if (run) for (const k in run.mats) n += run.mats[k];
  hudText(`얻은 재료 ${n}`, innerWidth - 14, 28, 13, '#d8cfb8', 'right');
  if (mode === 'play') {
    drawButton(btn.attack, '공격', attacking(), 0, '#efe6d0', true);
    loadout.forEach((sk, i) => drawButton(btn.skills[i], sk.name, false, player.skillCd[i] / (SHAPES[sk.shape].cooldown * cdMul()), sk.color, !sk.base, iconImg(sk)));
    drawStick();
  }
}

// ==================== 직업·성장 ====================
const NAT_KEYS = ['fire', 'ice', 'shock', 'wind', 'impact', 'pierce'];
let fade = 0, ground = null, spots = [], nearSpot = null, door = null, roomIdx = 0, wave = 0, waves = [];

function isMelee() { return !!JOBS[store.activeJob].melee; }
function skillMul(key) {
  let m = player.atk * skillPower(skillState(key).lv);
  const aj = store.activeJob;
  if (!JOBS[aj].from && jobState(aj).branch5 === 'train') m *= 1 + TRAIN_BONUS[5];
  if (aj === 'elementalist') m *= 1.15;
  return m;
}
function cdMul() { return store.activeJob === 'mage' ? 0.9 : 1; }
function useSkill(sk) {
  const s = skillState(sk.key);
  if (s.lv >= MAX_SKILL_LV) return;
  if (++s.exp >= skillNeed(s.lv)) {
    s.exp = 0; s.lv++;
    if (run) run.skillUps[sk.key] = { name: sk.name, lv: s.lv };
    particles.push({ x: player.x, y: player.y - 70, vx: 0, vy: -40, life: 1.2, max: 1.2, color: '#f0d595', size: 0, type: 'text', text: `${sk.name} Lv${s.lv}!` });
  }
}
function gainExp(n) {
  store.exp += n;
  while (store.lv < MAX_LV && store.exp >= expNeed(store.lv)) { store.exp -= expNeed(store.lv); store.lv++; }
}
function gainJobExp(k, n) {
  const j = jobState(k);
  if (!j.lv) j.lv = 1;
  j.exp += n;
  while (j.lv < MAX_JOB_LV && j.exp >= jobExpNeed(j.lv) && masteryUsed() < masteryCap(store.lv)) { j.exp -= jobExpNeed(j.lv); j.lv++; }
}
function chooseBranch(k, choice) {
  const j = jobState(k);
  if (j.lv < 5 || j.branch5) return false;
  j.branch5 = choice;
  if (choice === 'promote') { const pj = jobState(JOBS[k].promote); if (!pj.lv) pj.lv = 1; }
  save(); return true;
}
function setActiveJob(k) {
  if (!JOBS[k] || JOBS[k].locked) return;
  if (JOBS[k].from && jobState(JOBS[k].from).branch5 !== 'promote') return;
  const j = jobState(k); if (!j.lv) j.lv = 1;
  store.activeJob = k; save();
  if (player) { player.fireRate = isMelee() ? 0.36 : 0.28; }
}
function startNewGame(hero) {
  Object.assign(store, freshStore());
  store.hero = hero; store.activeJob = hero.job;
  jobState(hero.job).lv = 1;
  store.loadout = hero.job === 'mage' ? ['fireball', 'lightning', 'icelance'] : ['dash', 'tornado', 'arrow'];
  refreshLoadout(); save(); enterTown();
}
function continueGame() { refreshLoadout(); enterTown(); }

// ==================== 공격·피해 ====================
function basicAttack() {
  const a = player.facing;
  if (isMelee()) {
    const R = 100, dmg = player.atk * (store.activeJob === 'spellblade' ? 1.25 : 1);
    player.swing = 0.22; let hit = false;
    for (const e of enemies) {
      if (e.dead || e.spawnT > 0) continue;
      const dx = e.x - player.x, dy = e.y - player.y, d = Math.hypot(dx, dy);
      if (d > R + e.size / 2) continue;
      const da = Math.abs(((Math.atan2(dy, dx) - a) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI);
      if (da > 1.15 && d > e.size / 2 + 12) continue;
      damageEnemy(e, dmg, dx / (d || 1) * 320, dy / (d || 1) * 320);
      burst(e.x, e.y, '#ffffff', 6, 180); hit = true;
    }
    if (hit) { hitstop = Math.max(hitstop, 0.045); shake = Math.max(shake, 4); }
    particles.push({ type: 'slash', x: player.x, y: player.y, a, life: 0.16, max: 0.16, vx: 0, vy: 0, color: store.activeJob === 'spellblade' ? '#ff9fd0' : '#ffffff', size: R });
    player.vx += Math.cos(a) * 60; player.vy += Math.sin(a) * 60;
  } else {
    const b = a + (Math.random() - 0.5) * 0.06;
    bullets.push({ kind: 'basic', x: player.x + Math.cos(b) * 22, y: player.y + Math.sin(b) * 22, vx: Math.cos(b) * 720, vy: Math.sin(b) * 720, r: 6, damage: player.atk, life: 0.9 });
    player.vx -= Math.cos(b) * 25; player.vy -= Math.sin(b) * 25;
  }
}
function hurtPlayer(dmg, fx, fy) {
  if (player.invuln > 0 || player.dash || mode !== 'play') return;
  if (store.activeJob === 'knight') dmg *= 0.9;
  player.hp -= dmg; player.invuln = 0.8; shake = 10;
  const dx = player.x - fx, dy = player.y - fy, d = Math.hypot(dx, dy) || 1;
  player.vx += dx / d * 300; player.vy += dy / d * 300;
  burst(player.x, player.y - 30, '#ff6b6b', 10, 200);
  if (player.hp <= 0) {
    player.hp = 0; bullets = []; zones = []; ebullets = []; player.dash = null;
    burst(player.x, player.y - 30, '#ff6b6b', 30, 320); endRun(false);
  }
}
function collideObstacles(o, r) {
  for (const ob of obstacles) {
    if (ob.r) {
      const dx = o.x - ob.x, dy = o.y - ob.y, d = Math.hypot(dx, dy), m = ob.r + r;
      if (d < m && d > 0.01) { o.x = ob.x + dx / d * m; o.y = ob.y + dy / d * m; }
    } else if (ob.box) {
      const [x1, y1, x2, y2] = ob.box;
      if (o.x > x1 - r && o.x < x2 + r && o.y > y1 - r && o.y < y2 + r) {
        const pl = o.x - (x1 - r), pr = x2 + r - o.x, pt = o.y - (y1 - r), pb = y2 + r - o.y, m = Math.min(pl, pr, pt, pb);
        if (m === pl) o.x = x1 - r; else if (m === pr) o.x = x2 + r; else if (m === pt) o.y = y1 - r; else o.y = y2 + r;
      }
    }
  }
}

// ==================== 적 AI ====================
const ENEMY = {
  slime:    { hp: 36,   speed: 115, size: 30,  dmg: 12, exp: 6 },
  mushroom: { hp: 90,   speed: 72,  size: 40,  dmg: 18, exp: 12 },
  sprout:   { hp: 55,   speed: 0,   size: 36,  dmg: 10, exp: 10 },
  boss:     { hp: 1400, speed: 70,  size: 110, dmg: 25, exp: 220 },
};
function shootSeed(x, y, a, sp, dmg, big) { ebullets.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: big ? 11 : 8, dmg, life: 4 }); }
function sproutAI(e, dt, slow) {
  if (slow === 0) { e.windup = 0; return; }
  e.act -= dt;
  e.windup = e.act < 0.5 ? 1 - e.act / 0.5 : 0;
  if (e.act <= 0) { e.act = 2.2; e.windup = 0; shootSeed(e.x, e.y, Math.atan2(player.y - e.y, player.x - e.x), 300, 10); }
}
function bossAI(e, dt, dx, dy, d, slow) {
  e.enraged = e.hp < e.maxHp / 2;
  if (slow === 0) return [0, 0];
  if (e.charge) {
    e.charge.t -= dt; trail('impact', e.x, e.y, 60, 8);
    if (e.charge.t > 0) return [e.charge.vx, e.charge.vy];
    e.charge = null;
  }
  if (e.windup > 0) {
    e.windup += dt * 1.3;
    if (e.windup >= 1) { e.windup = 0; bossAttack(e, dx, dy, d); }
    return [0, 0];
  }
  e.act -= dt * (e.enraged ? 1.5 : 1);
  if (e.act <= 0) { e.act = 2.4; e.n = ((e.n || 0) + 1) % 3; e.windup = 0.01; }
  return [dx / d * e.speed * slow, dy / d * e.speed * slow];
}
function bossAttack(e, dx, dy, d) {
  if (e.n === 1) {
    const n = e.enraged ? 18 : 12;
    for (let i = 0; i < n; i++) shootSeed(e.x, e.y, i / n * Math.PI * 2 + e.t, 250, 14, true);
    shake = Math.max(shake, 8);
  } else if (e.n === 2) {
    e.charge = { t: 0.55, vx: dx / d * 640, vy: dy / d * 640 }; shake = Math.max(shake, 6);
  } else {
    for (let i = 0; i < (e.enraged ? 4 : 3); i++) spawnEnemy('slime', e.x + (Math.random() - 0.5) * 220, e.y + 50 + Math.random() * 60);
  }
  burst(e.x, e.y - 60, '#9fe07a', 20, 260);
}
function onKill(e) {
  if (!run) return;
  run.exp += e.exp;
  const R = Math.random;
  if (e.boss) {
    for (const o of enemies) if (!o.dead && o !== e) { o.dead = true; burst(o.x, o.y, '#9fe07a', 10, 200); }
    for (let i = 0; i < 3; i++) drop(e.x + (i - 1) * 40, e.y, 'shard');
    for (let i = 0; i < 6; i++) drop(e.x + (R() - 0.5) * 180, e.y + (R() - 0.5) * 100, 'common');
    for (const k of NAT_KEYS) drop(e.x + (R() - 0.5) * 220, e.y + (R() - 0.5) * 120, k);
    hitstop = 0.25; shake = 20; run.endT = 2.2;
  } else {
    if (R() < 0.6) drop(e.x, e.y, 'common');
    if (R() < 0.18) drop(e.x + 12, e.y, NAT_KEYS[(R() * 6) | 0]);
  }
}
function drop(x, y, kind) { pickups.push({ x, y, kind, t: Math.random() * 3 }); }

// ==================== 장면: 마을 ====================
function forestRing(R, w, h) {
  const list = [];
  for (let x = -60; x < w + 100; x += 60 + R() * 30) {
    list.push({ kind: 'tree', x, y: -10 - R() * 20, v: (R() * 3) | 0 });
    list.push({ kind: 'tree', x: x + 30, y: -90 - R() * 20, v: (R() * 3) | 0 });
    list.push({ kind: R() < 0.7 ? 'bush' : 'rock', x: x + 20, y: h + 25 + R() * 25, v: (R() * 2) | 0 });
  }
  for (let y = 30; y < h + 60; y += 70 + R() * 30) {
    list.push({ kind: 'tree', x: -40 - R() * 30, y, v: (R() * 3) | 0 });
    list.push({ kind: 'tree', x: w + 40 + R() * 30, y, v: (R() * 3) | 0 });
  }
  return list;
}
function enterTown() {
  if (typeof hideScreens === 'function') hideScreens();
  $('build').style.display = 'none';
  ROOM = { w: 1600, h: 1000 }; scene = 'town'; run = null; door = null;
  reset(); player.x = 800; player.y = 680;
  const R = rng(11);
  obstacles = forestRing(R, ROOM.w, ROOM.h);
  for (const [x, y] of [[130, 900], [1470, 890], [170, 600], [1430, 600]]) obstacles.push({ kind: 'tree', x, y, v: (R() * 3) | 0, r: 26 });
  for (let i = 0; i < 18; i++) {
    const x = 80 + R() * (ROOM.w - 160), y = 480 + R() * 480;
    if (Math.abs(x - 800) < 140 || Math.hypot(x - 800, y - 660) < 220) continue;
    obstacles.push({ kind: R() < 0.4 ? 'bush' : 'flower', x, y, v: (R() * 4) | 0 });
  }
  spots = [
    { kind: 'forge', label: '공방', x: 380, y: 380, act: openBuild },
    { kind: 'gate', label: '숲 던전 1단계', x: 800, y: 290, act: startDungeon },
    { kind: 'shrine', label: '직업 사원', x: 1220, y: 380, act: () => openShrine() },
  ];
  for (const s of spots) obstacles.push({ kind: 'building', b: s, x: s.x, y: s.y, box: [s.x - 105, s.y - 80, s.x + 105, s.y - 5] });
  const o = 200;
  ground = buildGround(ROOM.w + o * 2, ROOM.h + o * 2, 5, {
    plaza: { x: 800 + o, y: 660 + o, r: 140 },
    paths: [[800 + o, 660 + o, 380 + o, 430 + o, 70], [800 + o, 660 + o, 1220 + o, 430 + o, 70], [800 + o, 660 + o, 800 + o, 340 + o, 80]],
  });
  fade = 1; setMode('town');
}
function updateTown(dt) {
  const inp = readInput();
  player.vx += (inp.x * player.speed - player.vx) * Math.min(1, 12 * dt);
  player.vy += (inp.y * player.speed - player.vy) * Math.min(1, 12 * dt);
  player.x = Math.max(player.r, Math.min(ROOM.w - player.r, player.x + player.vx * dt));
  player.y = Math.max(player.r, Math.min(ROOM.h - player.r, player.y + player.vy * dt));
  collideObstacles(player, player.r);
  player.t += dt;
  if (Math.hypot(player.vx, player.vy) > 20) player.facing = Math.atan2(player.vy, player.vx);
  nearSpot = spots.find(s => Math.hypot(player.x - s.x, player.y - (s.y + 40)) < 120) || null;
}
function interact() { if (mode === 'town' && nearSpot) { const s = nearSpot; nearSpot = null; s.act(); } }

// ==================== 장면: 숲 던전 1단계 ====================
const ROOMS = [
  { waves: [['slime', 4]], trees: 4, rocks: 3 },
  { waves: [['slime', 5], ['slime', 3, 'mushroom', 1]], trees: 6, rocks: 2 },
  { waves: [['sprout', 2, 'slime', 4], ['mushroom', 2, 'slime', 3]], trees: 5, rocks: 4 },
  { waves: [['mushroom', 3, 'sprout', 2], ['slime', 6, 'mushroom', 1]], trees: 7, rocks: 3 },
  { waves: [['sprout', 3, 'mushroom', 2, 'slime', 3], ['slime', 5, 'mushroom', 2]], trees: 6, rocks: 4 },
  { boss: true, waves: [['boss', 1]], trees: 4, rocks: 0 },
];
function startDungeon() {
  ROOM = { w: 1400, h: 900 }; scene = 'dungeon';
  reset();
  run = { room: 1, exp: 0, mats: {}, skillUps: {}, jobKey: store.activeJob, endT: 0 };
  loadRoom(0); setMode('play');
}
function loadRoom(i) {
  roomIdx = i; run.room = i + 1;
  const def = ROOMS[i], R = rng(100 + i * 17);
  player.x = ROOM.w / 2; player.y = ROOM.h - 70; player.vx = player.vy = 0; player.dash = null; player.invuln = 1;
  for (const p of pickups) run.mats[p.kind] = (run.mats[p.kind] || 0) + 1;  // 못 주운 재료는 자동으로 챙김
  enemies = []; bullets = []; zones = []; ebullets = []; pickups = [];
  obstacles = forestRing(R, ROOM.w, ROOM.h);
  for (let k = 0; k < def.trees + def.rocks; k++) {
    let x, y, tries = 0;
    do { x = 140 + R() * (ROOM.w - 280); y = 230 + R() * (ROOM.h - 420); tries++; }
    while (tries < 30 && (Math.abs(x - ROOM.w / 2) < 130 || obstacles.some(o => o.r && Math.hypot(o.x - x, o.y - y) < 170)));
    obstacles.push(k < def.trees ? { kind: 'tree', x, y, v: (R() * 3) | 0, r: 24 } : { kind: 'rock', x, y, v: (R() * 2) | 0, r: 26 });
  }
  for (let k = 0; k < 10; k++) obstacles.push({ kind: R() < 0.5 ? 'bush' : 'flower', x: 60 + R() * (ROOM.w - 120), y: 140 + R() * (ROOM.h - 220), v: (R() * 4) | 0 });
  door = { x: ROOM.w / 2, y: 60, open: false };
  ground = buildGround(ROOM.w + 400, ROOM.h + 400, 50 + i, { dark: true, paths: [[ROOM.w / 2 + 200, ROOM.h + 200, ROOM.w / 2 + 200, 250, 90]] });
  waves = def.waves; wave = 0; spawnWave();
  fade = 1;
}
function spawnWave() {
  const list = waves[wave], R = rng(500 + roomIdx * 31 + wave * 7);
  for (let j = 0; j < list.length; j += 2) for (let n = 0; n < list[j + 1]; n++) {
    const type = list[j]; let x, y, tries = 0;
    if (type === 'boss') { x = ROOM.w / 2; y = 330; }
    else do { x = 120 + R() * (ROOM.w - 240); y = 150 + R() * (ROOM.h - 450); tries++; }
    while (tries < 30 && obstacles.some(o => o.r && Math.hypot(o.x - x, o.y - y) < o.r + 40));
    spawnEnemy(type, x, y);
  }
}
function updateRoom(dt) {
  for (const b of ebullets) {
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    if (b.life <= 0 || b.x < -50 || b.y < -50 || b.x > ROOM.w + 50 || b.y > ROOM.h + 50) b.life = 0;
    else if (obstacles.some(o => o.r && Math.hypot(o.x - b.x, o.y - b.y) < o.r)) { b.life = 0; burst(b.x, b.y, '#9b7a4a', 5, 100); }
    else if (Math.hypot(b.x - player.x, b.y - player.y) < b.r + player.r) { b.life = 0; hurtPlayer(b.dmg, b.x, b.y); if (mode !== 'play') return; }
  }
  ebullets = ebullets.filter(b => b.life > 0);
  for (const p of pickups) {
    p.t += dt;
    const dx = player.x - p.x, dy = player.y - p.y, d = Math.hypot(dx, dy) || 1;
    if (d < 170 || run.endT) { const sp = run.endT ? 900 : 520; p.x += dx / d * sp * dt; p.y += dy / d * sp * dt; }
    if (d < 30) { p.got = true; run.mats[p.kind] = (run.mats[p.kind] || 0) + 1; burst(p.x, p.y - 20, MATS[p.kind].color, 8, 140); }
  }
  pickups = pickups.filter(p => !p.got);
  if (run.endT) { run.endT -= dt; if (run.endT <= 0) endRun(true); return; }
  if (!door.open && enemies.length === 0 && !ROOMS[roomIdx].boss) {
    if (wave + 1 < waves.length) { wave++; spawnWave(); }
    else { door.open = true; burst(door.x, door.y, '#9fe07a', 24, 260); shake = Math.max(shake, 6); }
  }
  if (door.open && Math.abs(player.x - door.x) < 70 && player.y < door.y + 60) loadRoom(roomIdx + 1);
}
function endRun(won) {
  if (!run || mode !== 'play') return;
  for (const p of pickups) run.mats[p.kind] = (run.mats[p.kind] || 0) + 1;
  pickups = [];
  const jk = run.jobKey;
  const r = { cleared: won, rooms: run.room, exp: run.exp, lvBefore: store.lv, jobKey: jk, jobLvBefore: jobState(jk).lv,
    mats: {}, lost: {}, title: null, skillUps: Object.values(run.skillUps) };
  for (const k in run.mats) {
    const n = run.mats[k], lost = won ? 0 : Math.floor(n / 2);
    r.mats[k] = n - lost; if (lost) r.lost[k] = lost;
    store.mats[k] = (store.mats[k] || 0) + n - lost;
  }
  gainExp(run.exp); r.lvAfter = store.lv;
  r.jobExp = Math.round(run.exp * 0.5); gainJobExp(jk, r.jobExp); r.jobLvAfter = jobState(jk).lv;
  if (won) {
    store.cleared++;
    if (!store.titles.includes(BOSS_TITLE)) { store.titles.push(BOSS_TITLE); store.title = BOSS_TITLE; r.title = BOSS_TITLE; }
  }
  save(); run = null; setMode('ending');
  setTimeout(() => showResult(r), won ? 200 : 900);
}

// ==================== 장면 그리기 ====================
function drawGround() {
  ctx.fillStyle = scene === 'town' ? '#2c5228' : '#1a3320';
  ctx.fillRect(-700, -700, ROOM.w + 1400, ROOM.h + 1400);
  if (ground) ctx.drawImage(ground, -200, -200);
  ctx.fillStyle = 'rgba(6,18,10,0.5)';
  ctx.fillRect(-700, -700, ROOM.w + 1400, 700); ctx.fillRect(-700, ROOM.h, ROOM.w + 1400, 700);
  ctx.fillRect(-700, 0, 700, ROOM.h); ctx.fillRect(ROOM.w, 0, 700, ROOM.h);
}
function drawWorldSorted() {
  const t = performance.now() / 1000, list = [];
  const vx1 = cam.x - innerWidth / scale / 2 - 160, vx2 = cam.x + innerWidth / scale / 2 + 160;
  const vy1 = cam.y - innerHeight / scale / 2 - 60, vy2 = cam.y + innerHeight / scale / 2 + 260;
  for (const o of obstacles) if (o.x > vx1 && o.x < vx2 && o.y > vy1 && o.y < vy2) list.push(o);
  for (const e of enemies) list.push({ kind: 'enemy', e, y: e.y });
  for (const p of pickups) list.push({ kind: 'pickup', p, y: p.y });
  if (door) list.push({ kind: 'door', y: door.y });
  if (player.hp > 0 || mode !== 'ending') list.push({ kind: 'hero', y: player.y });
  list.sort((a, b) => a.y - b.y);
  // 그림자
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  for (const e of enemies) { ctx.moveTo(e.x + e.size * 0.6, e.y); ctx.ellipse(e.x, e.y, e.size * 0.6, e.size * 0.22, 0, 0, Math.PI * 2); }
  ctx.moveTo(player.x + 20, player.y); ctx.ellipse(player.x, player.y, 20, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  const moving = Math.hypot(player.vx, player.vy) > 20;
  player.flip = Math.cos(player.facing) < -0.1 ? true : Math.cos(player.facing) > 0.1 ? false : player.flip;
  for (const o of list) {
    switch (o.kind) {
      case 'tree': drawTree(ctx, o.x, o.y, o.v, t); break;
      case 'rock': drawRock(ctx, o.x, o.y, o.v); break;
      case 'bush': drawBush(ctx, o.x, o.y, o.v); break;
      case 'flower': drawFlower(ctx, o.x, o.y, o.v); break;
      case 'building': drawBuilding(ctx, o.b.x, o.b.y, o.b.kind, t); break;
      case 'pickup': drawPickup(ctx, o.p.x, o.p.y, o.p.kind, o.p.t); break;
      case 'door': drawDoor(ctx, door.x, door.y, door.open, t); break;
      case 'enemy': {
        const e = o.e, a = { t: e.t, flash: e.flash, frozen: e.frozen, burn: e.burn, chill: e.chill,
          spawnK: e.spawnT > 0 ? 1 - e.spawnT / 0.5 : 1, windup: e.windup, enraged: e.enraged };
        const sc = 1 + e.pop * 1.2;
        ctx.save(); ctx.translate(e.x, e.y); ctx.scale(sc, 2 - sc);
        if (e.boss) drawBoss(ctx, 0, 0, a); else drawEnemy(ctx, 0, 0, e.type, a);
        ctx.restore();
        break;
      }
      case 'hero': {
        const blink = !player.dash && player.invuln > 0 && Math.floor(player.invuln * 12) % 2 === 0;
        if (!blink) drawHero(ctx, player.x, player.y, store.hero, store.activeJob,
          { t: player.t, moving, flip: player.flip, attack: player.swing > 0 ? 1 - player.swing / 0.22 : 0, hurt: player.invuln > 0.6 });
        break;
      }
    }
  }
  // 적 씨앗탄·기본 마법탄
  for (const b of ebullets) {
    ctx.fillStyle = '#3a2a14'; ctx.fillRect(b.x - b.r, b.y - 24 - b.r, b.r * 2, b.r * 2);
    ctx.fillStyle = '#c9e06a'; ctx.fillRect(b.x - b.r + 3, b.y - 24 - b.r + 3, b.r * 2 - 6, b.r * 2 - 6);
  }
  ctx.fillStyle = '#fff6c2';
  for (const b of bullets) if (b.kind === 'basic') { ctx.beginPath(); ctx.arc(b.x, b.y - 28, b.r, 0, Math.PI * 2); ctx.fill(); }
}
function drawLabels() {
  if (scene !== 'town') return;
  const t = performance.now() / 1000;
  ctx.font = `700 22px ${FONT}`; ctx.textAlign = 'center';
  for (const s of spots) {
    const y = s.y - 245;
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.strokeText(s.label, s.x, y);
    ctx.fillStyle = s === nearSpot ? '#ffe9a8' : '#f0d595'; ctx.fillText(s.label, s.x, y);
    if (s === nearSpot) drawNpcSpark(ctx, s.x, s.y + 40, t);
  }
  ctx.textAlign = 'left';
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
Object.defineProperty(window, '__game', { get: () => ({ mode, scene, run, roomIdx, door, player, enemies, bullets, zones, ebullets, pickups, kills, btn, store, loadout, resolve, BASE_KEYS, startDungeon, loadRoom, enterTown, endRun, damageEnemy }) });
addEventListener('DOMContentLoaded', () => openTitle());
