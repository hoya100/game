// 합체 v2: 동사 + 반응
// 동사 합체 — ② 칸의 기술은 더 이상 "닿은 곳에서 터지는 것"이 아니다. ①을 바꾸는 동사가 된다.
//   예) 베기 + 탄 = 베기를 날린다(검기), 파동 + 베기 = 파동을 바닥에 새긴다(함정), 탄 + 회전베기 = 탄이 내 주위를 맴돈다.
// 반응 합체 — 맞은 적에게 성질 표식이 3초 남는다. 다른 성질이 닿으면 둘이 반응해 제3의 현상이 터진다.
'use strict';
// ---------- 동사 ----------
// ② 칸 모양 → 동사. 직업 기술이 ②면 아래 VERBS_JOB.
const VERBS = {
  bolt:   { id: 'throw',  name: '날린다',   desc: '①을 빛 덩어리로 날려, 닿은 곳에서 ①이 터진다' },
  fan:    { id: 'split',  name: '갈라진다', desc: '①이 세 갈래로 갈라져 날아가, 각자 닿은 곳에서 터진다(각 60%)' },
  nova:   { id: 'echo',   name: '메아리친다', desc: '①이 나가고, 0.7초 뒤 같은 자리에서 더 크게 한 번 더 울린다' },
  cleave: { id: 'rune',   name: '새긴다',   desc: '①을 바닥에 룬으로 새긴다. 적이 밟거나 3초가 지나면 150%로 터진다' },
  spin:   { id: 'orbit',  name: '맴돈다',   desc: '①을 품은 빛 셋이 3초 동안 내 주위를 돈다. 스치는 적마다 ①이 작게 터진다' },
  dagger: { id: 'stick',  name: '꽂힌다',   desc: '단검이 적에게 꽂히고, 1초 뒤 그 적의 몸에서 ①이 140%로 터진다' },
  sprite: { id: 'seek',   name: '쫓는다',   desc: '①을 품은 정령 둘이 가까운 적을 쫓아가 터진다(각 70%)' },
  fist:   { id: 'erupt',  name: '솟는다',   desc: '①이 가까운 적 둘의 발밑에서 솟아오른다(각 70%)' },
  charge: { id: 'dash',   name: '꿰뚫는다', desc: '앞으로 꿰뚫고 달려 나가, 멈춘 자리에서 ①이 120%로 터진다(달리는 동안 무적)' },
  lance:  { id: 'pull',   name: '끌어당긴다', desc: '①을 쓴 뒤, 주위 적을 앞으로 끌어모아 한데 친다' },
};
// v13.2 직업 기술은 저마다 자기 동사를 가진다(예전에는 비슷한 모양의 동사를 빌려 써서 '메아리친다'가 여럿이었다)
const VERBS_JOB = {
  guard:   { id: 'ward',    name: '막아 낸다',   desc: '0.7초 동안 앞을 막는다. 막아 낸 순간 ①이 160%로 터지고, 아무도 치지 않으면 그대로 ①이 나간다' },
  leap:    { id: 'pound',   name: '뛰어내린다', desc: '가까운 적에게 뛰어올라, 내려앉은 자리에서 ①이 120%로 터진다(공중 무적)' },
  stance:  { id: 'riposte', name: '되받아친다', desc: '3초 동안 다가온 적에게 ①이 저절로 나간다(세 번, 각 60%)' },
  blink:   { id: 'shift',   name: '건너뛴다',   desc: '순간이동으로 적을 건너뛴다. 떠난 자리와 내린 자리에서 ①이 함께 터진다(각 75%)' },
  rune:    { id: 'brew',    name: '차오른다',   desc: '적 발밑에 마법진이 1.1초 동안 차오르고, 다 차면 ①이 180%로 터진다' },
  meteor:  { id: 'drop',    name: '내리꽂힌다', desc: '①을 품은 유성이 가까운 적 둘에게 하늘에서 떨어진다(각 80%)' },
  smoke:   { id: 'hide',    name: '덮친다',     desc: '연기 속에 숨었다가, 0.9초 뒤 가까운 적의 등 뒤에서 ①이 160%로 터진다' },
  knives:  { id: 'volley',  name: '잇따른다',   desc: '표창 셋이 잇따라 날아가, 꽂힐 때마다 ①이 터진다(각 45%)' },
  clone:   { id: 'mirror',  name: '따라 한다', desc: '①이 나가고, 적 너머에 선 그림자가 ①을 한 번 더 쓴다(80%)' },
  taunt:   { id: 'entrust', name: '맡긴다',     desc: '①이 수호수 자리에서 130%로 터지고, 1.5초 동안 적이 수호수만 본다' },
  golemUp: { id: 'march',   name: '번져 간다', desc: '①이 앞으로 세 걸음 번져 가며 갈수록 세게 터진다(45 · 70 · 105%)' },
  king:    { id: 'reign',   name: '다스린다',   desc: '정령왕의 눈이 떠서, 0.8초마다 가까운 적에게 ①을 내린다(네 번, 각 45%)' },
};
const verbOf = L => !L ? null : (L[2] ? VERBS_JOB[actOf(L)] : VERBS[L[0]]) || VERBS.bolt;
const vjosa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c < 11172 && c % 28 ? a : b); };
fuseDesc = function (s) { const v = verbOf(linkMove(s)); if (!v) return null; const n = moveName(s);
  return v.desc.replace(/①([이을은])/g, (m, j) => j === '이' ? vjosa(n, '이', '가') : j === '을' ? vjosa(n, '을', '를') : vjosa(n, '은', '는')).replace(/①/g, n); };
slotName = s => (s[2] ? uniqueDef(s[2]).name : skillName(s[0], s[1])) + (s[3] ? ' · ' + verbOf(linkMove(s)).name : '');

function verbCast(s, el, mul, mods) {   // ①을 (x, y)에서 dir로 k배 위력으로. at이 없으면 지금 내 자리에서 평소처럼
  const els = [el];
  return (x, y, dir, k, now) => {
    if (s[2]) { const act = uniqueDef(s[2]).act; if (now) doAction(act, els, mul * k); else jobPayload(act, x, y, dir, null, mul * k * 1.4, els); }
    else fireShape(s[0], els, mul, false, Object.assign({}, mods, { k, dir, at: now ? null : { x, y } }));
    burstFx(x, y, el);
  };
}
function burstFx(x, y, el) { const c = ELEMENTS[el].color === '#c9cfdc' ? '#cfe0ff' : ELEMENTS[el].color; try { burstParts(x, y, 24, 8, c, 1.2); } catch (e) {} }
function vq(t, f, e) { (S.vq = S.vq || []).push({ t, max: t, f, e }); }

castSkill = function (i) {
  const p = S.p;
  if (S.skillCd[i] > 0 || p.casting > 0 || p.lunge || p.leap) return;
  const s = LOADOUT.skills[i], el = s[1], mods = slotMods(s), mul = (mods.dmg || 1) * skillDmgMul();
  S.skillCd[i] = slotCd(s); FUSE = null;
  const v = verbOf(linkMove(s)), cast = verbCast(s, el, mul, mods), dir = aimDir(), col = ELEMENTS[el].color;
  if (!v) return cast(p.x, p.y, dir, 1, true);
  const carrier = (a, o) => S.pshots.push(Object.assign({ x: p.x, y: p.y, vx: Math.cos(a) * 620, vy: Math.sin(a) * 620, r: 8, dmg: 4 * mul, els: [el], life: 0.7, pierce: false, hit: new Set(), dir: a,
    onEnd: (x, y, d) => cast(x, y, d, 1) }, o));
  switch (v.id) {
    case 'throw': carrier(dir); break;
    case 'split': for (const o of [-0.5, 0, 0.5]) carrier(dir + o, { life: 0.3, r: 6, vx: Math.cos(dir + o) * 600, vy: Math.sin(dir + o) * 600, onEnd: (x, y, d) => cast(x, y, d, 0.6) }); break;
    case 'echo': { const x = p.x, y = p.y; cast(x, y, dir, 1, true); vq(0.7, () => { cast(x, y, dir, 1.3); S.fx.push({ type: 'nova', x, y, R: 130 * areaMul(), color: col, t: 0.5, max: 0.5 }); }); break; }
    case 'rune': { const t = nearest(500), x = t ? (p.x + t.x) / 2 : p.x + Math.cos(dir) * 120, y = t ? (p.y + t.y) / 2 : p.y + Math.sin(dir) * 120;
      (S.traps = S.traps || []).push({ x, y, t: 3, r: 44, col, fire: () => cast(x, y, dir, 1.5) }); break; }
    case 'orbit': S.orbs = { t: 3, a: 0, n: 0, col, cd: new Map(), fire: (e) => cast(e.x, e.y, Math.atan2(e.y - p.y, e.x - p.x), 0.45) }; break;
    case 'stick': carrier(dir, { r: 5, vx: Math.cos(dir) * 820, vy: Math.sin(dir) * 820, onEnd: (x, y, d, e) => { if (e) vq(1.0, () => cast(e.x, e.y, d, 1.4), e); else cast(x, y, d, 0.7); } }); break;
    case 'seek': { const ts = S.enemies.filter(e => e.state !== 'spawn').sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y)).slice(0, 2);
      (ts.length ? ts : [null, null]).forEach((e, i) => carrier(dir + (i ? 0.7 : -0.7), { homing: true, life: 1.4, r: 7, onEnd: (x, y, d) => cast(x, y, d, 0.7) })); break; }
    case 'erupt': { const ts = S.enemies.filter(e => e.state !== 'spawn').sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y)).slice(0, 2);
      if (!ts.length) ts.push({ x: p.x + Math.cos(dir) * 140, y: p.y + Math.sin(dir) * 140 });
      ts.forEach((e, i) => { S.runes.push({ x: e.x, y: e.y, t: 0.3, max: 0.3, r: 46 * areaMul(), dmg: 0, els: [el], pillar: true });   // v11.4 주먹 대신 성질마다 다른 기둥(skillfx.js pillar)
         vq(0.3 + i * 0.1, () => cast(e.x, e.y, dir, 0.7)); }); break; }
    case 'dash': p.lunge = { dir, left: 220, speed: 1300, dmg: 10 * mul, els: [el], hit: new Set(), width: 34, pl: null, plD: 0, plN: 0, onEnd: () => cast(p.x, p.y, dir, 1.2) }; p.invuln = Math.max(p.invuln, 0.3); break;
    case 'pull': { cast(p.x, p.y, dir, 1, true); const cx = p.x + Math.cos(dir) * 90, cy = p.y + Math.sin(dir) * 90;
      vq(0.25, () => { for (const e of S.enemies) if (e.state !== 'spawn' && e.kind !== 'boss' && Math.hypot(e.x - cx, e.y - cy) < 280 * areaShot()) { moveBody(e, (cx - e.x) * 0.65, (cy - e.y) * 0.65, e.r);
        S.fx.push({ type: 'zap', x: e.x, y: e.y, x2: cx, y2: cy, t: 0.12, max: 0.12 }); }
        burst(cx, cy, 80, 14 * mul, [el]); }); break; }
    // ---- v13.2 직업 기술의 동사 ----
    case 'ward': { const G = p.guard = { t: 0.7, age: 0, dir, omni: false, els: [el], mul: mul * 0.5, cd: 0 }; SND.play('guardUp'); G.onBlock = k => { G.onBlock = null; if (p.guard === G) p.guard = null; cast(p.x, p.y, G.dir, k, true); }; vq(0.7, () => { if (G.onBlock) G.onBlock(1); }); break; }
    case 'pound': { const t = nearest(280), tx = t ? t.x : p.x + Math.cos(dir) * 160, ty = t ? t.y : p.y + Math.sin(dir) * 160; SND.play('leapUp');
      p.leap = { sx: p.x, sy: p.y, tx, ty, t: 0, max: 0.35, els: [el], dmg: 12 * mul, R: 60, onEnd: () => cast(p.x, p.y, aimDir(), 1.2) }; p.invuln = Math.max(p.invuln, 0.45); break; }
    case 'riposte': S.rip = { t: 3, n: 3, cd: 0.1, el, fire: (e, a) => cast(e.x, e.y, a, 0.6) }; SND.play('stance'); break;
    case 'shift': { const x = p.x, y = p.y, t = nearest(600), m = moveInput(), a = m.x || m.y ? Math.atan2(m.y, m.x) : t ? Math.atan2(t.y - y, t.x - x) : dir; SND.play('blink');
      for (let i = 0; i < 16; i++) moveBody(p, Math.cos(a) * 10, Math.sin(a) * 10, p.size / 2); p.invuln = Math.max(p.invuln, 0.2); S.trails.push({ x: p.x, y: p.y, a: 1 }); S.fx.push({ type: 'zap', x, y, x2: p.x, y2: p.y, el, t: 0.2, max: 0.2 });
      cast(x, y, dir, 0.75); vq(0.12, () => cast(p.x, p.y, aimDir(), 0.75)); break; }
    case 'brew': { const t = nearest(500), x = t ? t.x : p.x + Math.cos(dir) * 140, y = t ? t.y : p.y + Math.sin(dir) * 140; SND.play('circle', { d: 1.1 });
      S.runes.push({ x, y, t: 1.1, max: 1.1, r: 84 * areaMul(), dmg: 0, els: [el], hollow: true }); vq(1.1, () => cast(x, y, dir, 1.8)); break; }
    case 'drop': { const ts = foesBy(p).slice(0, 2); if (!ts.length) ts.push({ x: p.x + Math.cos(dir) * 140, y: p.y + Math.sin(dir) * 140 }); SND.play('meteor');
      ts.forEach((e, i) => { const x = e.x, y = e.y, w = 0.5 + i * 0.16; S.runes.push({ x, y, t: w, max: w, r: 66 * areaMul(), dmg: 0, els: [el], fall: true, hollow: true });
        vq(w, () => { const n = S.fx.length; cast(x, y, dir, 0.8); for (let j = n; j < S.fx.length; j++) if (S.fx[j].type === 'nova') S.fx[j].slam = 2; }); }); break; }
    case 'hide': { S.stealth = Math.max(S.stealth || 0, 1.1); SND.play('smoke'); S.fx.push({ type: 'nova', x: p.x, y: p.y, R: 70, color: '#556', smoke: true, t: 0.4, max: 0.4 });
      vq(0.9, () => { const e = nearest(460), a = e ? Math.atan2(e.y - p.y, e.x - p.x) : p.face, x = e ? e.x + Math.cos(a) * (e.r + 22) : p.x + Math.cos(a) * 120, y = e ? e.y + Math.sin(a) * (e.r + 22) : p.y + Math.sin(a) * 120; S.fx.push({ type: 'nova', x, y, R: 46, color: '#556', smoke: true, t: 0.3, max: 0.3 }); cast(x, y, a + Math.PI, 1.6); }); break; }
    case 'volley': for (let i = 0; i < 3; i++) { const f = () => { const a = aimDir(); SND.play('blade', { n: 1 }); carrier(a, { x: p.x, y: p.y, r: 6, life: 0.65, look: 'star', keepLook: true, vx: Math.cos(a) * 760, vy: Math.sin(a) * 760, onEnd: (x, y, d) => cast(x, y, d, 0.45) }); }; if (i) vq(i * 0.14, f); else f(); } break;
    case 'mirror': { cast(p.x, p.y, dir, 1, true); const px = p.x, py = p.y; vq(0.35, () => { const e = nearest(420), a = e ? Math.atan2(e.y - py, e.x - px) : dir, d = e ? Math.hypot(e.x - px, e.y - py) + e.r + 46 : 200, x = px + Math.cos(a) * d, y = py + Math.sin(a) * d; SND.play('shadow'); if (!S.clone) S.clone = { x, y, t: 0.7 }; cast(x, y, a + Math.PI, 0.8); }); break; }
    case 'entrust': { const G = S.golem; if (!G) { cast(p.x, p.y, dir, 1.3, true); break; } const t = nearestFrom(G.x, G.y, 400); S.golemTaunt = Math.max(S.golemTaunt || 0, 1.5); SND.play('golemRoar'); cast(G.x, G.y, t ? Math.atan2(t.y - G.y, t.x - G.x) : dir, 1.3); break; }
    case 'march': { const x = p.x, y = p.y; SND.play('golem'); [0.45, 0.7, 1.05].forEach((k, i) => vq(0.08 + i * 0.2, () => { cast(x + Math.cos(dir) * (70 + i * 78), y + Math.sin(dir) * (70 + i * 78), dir, k); S.shake = Math.max(S.shake, 3 + i * 2); })); break; }
    case 'reign': SND.play('spiritKing'); for (let i = 0; i < 4; i++) vq(0.5 + i * 0.8, () => { const e = summonTarget(p.x, p.y, 480); if (!e) return; S.fx.push({ type: 'zap', x: p.x, y: p.y - 60, x2: e.x, y2: e.y, el, t: 0.2, max: 0.2 }); cast(e.x, e.y, Math.atan2(e.y - p.y, e.x - p.x), 0.45); }); break;
  }
};
const foesBy = o => S.enemies.filter(e => e.state !== 'spawn').sort((a, b) => Math.hypot(a.x - o.x, a.y - o.y) - Math.hypot(b.x - o.x, b.y - o.y));
const _vGuard = tryGuard; tryGuard = function (dir) { const G = S.p.guard, r = _vGuard(dir); if (r && G && G.onBlock) G.onBlock(1.6); return r; };

// ---------- 반응 ----------
// 같은 적에게 다른 성질이 3초 안에 닿으면 반응. 반응 피해에는 성질이 붙지 않는다(연쇄 폭주 방지)
const RX = (a, b) => [a, b].sort().join('+');
const REACT = {
  [RX('fire', 'ice')]:    { name: '증기 폭발', f: (e, c) => { rxBurst(e, 120, 34, c); for (const o of near(e, 140)) o.slow = 2; } },
  [RX('fire', 'wind')]:   { name: '불바람',   f: (e, c) => { rxBurst(e, 90, 16, c); for (const o of near(e, 180)) { o.onFire = o.burn = 3; o.burnDmg = SKILL_CFG.burnDmg * 2; o.burnT = o.burnT || SKILL_CFG.burnTick; } } },
  [RX('fire', 'bolt')]:   { name: '과부하',   f: (e, c) => { rxBurst(e, 150, 44, c); S.shake = Math.max(S.shake, 7); } },
  [RX('ice', 'bolt')]:    { name: '파쇄',     f: (e, c) => { rxHit(e, 55, c); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; S.pshots.push({ x: e.x, y: e.y, vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, r: 4, dmg: 6, els: [], life: 0.3, pierce: true, hit: new Set([e]), dir: a }); } } },
  [RX('ice', 'wind')]:    { name: '눈보라',   f: (e, c) => { rxBurst(e, 170, 12, c); for (const o of near(e, 190)) o.slow = 3.5; } },
  [RX('bolt', 'wind')]:   { name: '폭풍',     f: (e, c) => { let from = e; const hit = new Set([e]); for (let i = 0; i < 4; i++) { const t = S.enemies.filter(o => !hit.has(o) && o.state !== 'spawn').sort((a, b) => Math.hypot(a.x - from.x, a.y - from.y) - Math.hypot(b.x - from.x, b.y - from.y))[0]; if (!t || Math.hypot(t.x - from.x, t.y - from.y) > 300) break; hit.add(t); S.fx.push({ type: 'zap', x: from.x, y: from.y, x2: t.x, y2: t.y, t: 0.25, max: 0.25 }); damage(t, 18, 0, 1); from = t; } rxHit(e, 18, c); } },
  [RX('holy', 'dark')]:   { name: '일식',     f: (e, c) => { rxBurst(e, 160, 50, '#ffffff'); } },
  [RX('fire', 'poison')]: { name: '독 폭발',  f: (e, c) => { rxBurst(e, 130, 30, c); } },
  [RX('fire', 'plague')]: { name: '독 폭발',  f: (e, c) => { rxBurst(e, 130, 30, c); } },
  [RX('holy', 'curse')]:  { name: '정화',     f: (e, c) => { rxHit(e, 40, c); S.p.hp = Math.min(S.p.maxHp, S.p.hp + 8); } },
  [RX('death', 'nature')]: { name: '순환',    f: (e, c) => { rxBurst(e, 110, 24, c); S.p.hp = Math.min(S.p.maxHp, S.p.hp + 10); } },
  [RX('earth', 'wind')]:  { name: '모래폭풍', f: (e, c) => { rxBurst(e, 160, 14, c); for (const o of near(e, 170)) o.slow = 2.5; } },
  [RX('blood', 'dark')]:  { name: '피의 일식', f: (e, c) => { rxBurst(e, 120, 36, c); S.p.hp = Math.min(S.p.maxHp, S.p.hp + 6); } },
};
const REACT_ANY = { name: '공명', f: (e, c) => rxBurst(e, 90, 20, c) };   // 표에 없는 두 성질: 서로 울려 작게 터진다
const reactOf = (a, b) => REACT[RX(a, b)] || REACT_ANY;
function rxHint(fs) {   // 공방: 이 칸의 성질이 다른 칸의 성질과 만나면 무엇이 되는지
  if (!fs || fs[1] === 'none') return '';
  const o = [...new Set(LOADOUT.skills.map(x => x[1]).filter(k => k !== 'none' && k !== fs[1] && ELEMENTS[k]))];
  return o.map(k => `${ELEMENTS[k].name} → ${reactOf(fs[1], k).name}`).join(' · ');
}
const near = (e, R) => S.enemies.filter(o => o.state !== 'spawn' && Math.hypot(o.x - e.x, o.y - e.y) < R * areaMul() + o.r);
const mixCol = (a, b) => { const h = k => parseInt(ELEMENTS[k].color.slice(1), 16), x = h(a), y = h(b), m = s => ((x >> s & 255) + (y >> s & 255)) >> 1; return '#' + [16, 8, 0].map(s => m(s).toString(16).padStart(2, '0')).join(''); };
function rxBurst(e, R, d, c) { SND.burst('arcane', R); S.fx.push({ type: 'nova', x: e.x, y: e.y, R: R * areaMul(), color: c, t: 0.55, max: 0.55 }); S.fx.push({ type: 'ring', x: e.x, y: e.y, t: 0.35, max: 0.35 }); for (const o of near(e, R)) damage(o, d * skillDmgMul(), Math.atan2(o.y - e.y, o.x - e.x), 1.2); S.hitstop = Math.max(S.hitstop || 0, 0.06); }
function rxHit(e, d, c) { SND.burst('arcane', 60); S.fx.push({ type: 'nova', x: e.x, y: e.y, R: 60, color: c, t: 0.4, max: 0.4 }); damage(e, d * skillDmgMul(), 0, 1); S.hitstop = Math.max(S.hitstop || 0, 0.06); }

const _applyHit = applyHit;
applyHit = function (e, dmg, dir, els, chained) {
  _applyHit(e, dmg, dir, els, chained);
  if (chained || !els) return;
  for (const el of new Set(els)) { if (el === 'none' || !ELEMENTS[el]) continue;
    if (e.tag && e.tag !== el && e.tagT > 0 && !(e.rxCd > 0)) { const R = reactOf(e.tag, el), c = mixCol(e.tag, el); if (typeof FX2 !== 'undefined') { FX2.V().push({ kind: 'react', x: e.x, y: e.y, R: 130, el: e.tag, el2: el, t: 0, max: 0.5 }); FX2.motes(e.x, e.y, FX2.es(el), 12, 1.3); } e.tag = null; e.tagT = 0; e.rxCd = 0.5; R.f(e, c); S.lastRx = { name: R.name, t: 1 }; break; }
    e.tag = el; e.tagT = 3; }
};

// ---------- 매 장면 ----------
const _updateSkills = updateSkills;
updateSkills = function (dt) {
  _updateSkills(dt);
  const p = S.p;
  for (const e of S.enemies) { if (e.tagT > 0) e.tagT -= dt; if (e.rxCd > 0) e.rxCd -= dt; }
  if (S.vq) { for (const q of S.vq) { q.t -= dt; if (q.t <= 0 && !q.done) { q.done = true; q.f(); } } S.vq = S.vq.filter(q => !q.done); }
  if (S.traps) { for (const T of S.traps) { T.t -= dt; T.age = (T.age || 0) + dt;
      if (T.t <= 0 || (T.age > 0.4 && S.enemies.some(e => e.state !== 'spawn' && Math.hypot(e.x - T.x, e.y - T.y) < T.r + e.r))) { T.done = true; T.fire(); } }
    S.traps = S.traps.filter(T => !T.done); }
  const O = S.orbs; if (O) { O.t -= dt; O.a += dt * 4.2;
    for (let i = 0; i < 3; i++) { const a = O.a + i * 2.094, x = p.x + Math.cos(a) * 88, y = p.y + Math.sin(a) * 88;
      for (const e of S.enemies) if (e.state !== 'spawn' && O.n < 6 && Math.hypot(e.x - x, e.y - y) < e.r + 16 && !(O.cd.get(e) > S.t)) { O.cd.set(e, S.t + 0.6); O.n++; O.fire(e); } }
    if (O.t <= 0 || O.n >= 6) S.orbs = null; }
  const V = S.rip; if (V) { V.t -= dt; V.cd -= dt; if (V.cd <= 0) { const e = nearest(140 * areaShot()); if (e) { const a = Math.atan2(e.y - p.y, e.x - p.x); V.n--; V.cd = 0.45; SND.play('blade', { n: 1 }); V.fire(e, a); } } if (V.t <= 0 || V.n <= 0) S.rip = null; }
};

// ---------- 그리기(어둠 위) ----------
function drawVerbs(g) {
  const t = S.t, add = f => { const o = g.globalCompositeOperation; g.globalCompositeOperation = 'lighter'; f(); g.globalCompositeOperation = o; };
  add(() => {
    for (const T of S.traps || []) { const k = Math.min(1, (T.age || 0) / 0.3), pulse = 0.6 + 0.4 * Math.sin(t * 8), rr = T.r * k;
      g.globalAlpha = 0.85 * pulse; g.strokeStyle = T.col; g.lineWidth = 2; g.beginPath(); g.arc(T.x, T.y, rr, 0, 7); g.stroke(); g.beginPath(); g.arc(T.x, T.y, rr * 0.62, 0, 7); g.stroke();
      for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + t * 0.8; g.beginPath(); g.moveTo(T.x + Math.cos(a) * rr * 0.62, T.y + Math.sin(a) * rr * 0.62); g.lineTo(T.x + Math.cos(a + 2.1) * rr * 0.62, T.y + Math.sin(a + 2.1) * rr * 0.62); g.stroke(); }
      ART.fxBloom(g, T.x, T.y, rr * 1.4, T.col, 0.35 * pulse); g.globalAlpha = 1; }
    const O = S.orbs; if (O) for (let i = 0; i < 3; i++) { const a = O.a + i * 2.094, x = S.p.x + Math.cos(a) * 88, y = S.p.y + Math.sin(a) * 88;
      ART.fxBloom(g, x, y, 22, O.col, 0.9); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 3.5, 0, 7); g.fill();
      for (let j = 1; j < 5; j++) { const b = a - j * 0.12; ART.fxBloom(g, S.p.x + Math.cos(b) * 88, S.p.y + Math.sin(b) * 88, 12 - j * 2, O.col, 0.4 - j * 0.08); } }
    for (const q of S.vq || []) if (q.e && S.enemies.includes(q.e)) { const k = 1 - q.t / q.max; ART.fxBloom(g, q.e.x, q.e.y - q.e.r * 0.3, 10 + k * 18, '#ffd88a', 0.5 + 0.5 * Math.sin(t * (10 + k * 30))); }
    for (const e of S.enemies) if (e.tagT > 0 && e.tag && ELEMENTS[e.tag]) {   // 성질 표식: 적 머리 위 작은 빛 마름모
      const c = ELEMENTS[e.tag].color, x = e.x, y = e.y - e.r - 14, s = 4.5, al = Math.min(1, e.tagT);
      ART.fxBloom(g, x, y, 12, c, 0.5 * al); g.globalAlpha = al; g.fillStyle = c; g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s, y); g.lineTo(x, y + s); g.lineTo(x - s, y); g.closePath(); g.fill(); g.globalAlpha = 1; }
  });
}
