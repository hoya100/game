// 직업 고유 동작 스킬 (기사·마법사·도적·소환사). 공방에서 고른 성질(els)이 붙는다.
'use strict';
const marked = e => S.mark && S.mark.e === e && S.mark.t > 0;
const summonTarget = (x, y, r) => (S.mark && S.mark.t > 0 && S.mark.e.hp > 0 && S.enemies.includes(S.mark.e)) ? S.mark.e : nearestFrom(x, y, r);
// 합체: 오래 가는 직업 스킬은 ②를 최대 max번까지만
function plFire(o, x, y, dir, ex, max = 3) { if (o && o.pl && (o.plN || 0) < max) { o.plN = (o.plN || 0) + 1; firePayload(o.pl, x, y, dir, ex); } }

// big = 궁극기 재료로 쓰였을 때의 큰 버전
function doAction(act, els, mul, big) {
  const p = S.p, dir = aimDir(), t = nearest(600), B = big ? 1 : 0;
  const AS = { guard: 'guardUp', stance: 'stance', leap: 'leapUp', blink: 'blink', meteor: 'meteor', smoke: 'smoke', clone: 'shadow', taunt: 'golemRoar', king: 'spiritKing', golemUp: 'golem', storm: 'storm' };   // v7.8 동작 소리
  if (AS[act]) SND.play(AS[act]); if (act === 'rune') SND.play('circle', { d: big ? 0.8 : 1 }); if (act === 'knives') SND.play('blade', { n: big ? 4 : 3 });
  if (act === 'guard') p.guard = big ? { t: 3, age: 0, dir, omni: true, els, mul, cd: 0 } : { t: 0.6, age: 0, dir, omni: false, els, mul, cd: 0, pl: FUSE };
  if (act === 'stance') p.guard = { t: big ? 6 : 4, age: 0, dir, omni: true, els, mul, cd: 0, pl: FUSE };
  if (act === 'leap') {
    const tg = nearest(260), tx = tg ? tg.x : p.x + Math.cos(dir) * 160, ty = tg ? tg.y : p.y + Math.sin(dir) * 160;
    p.leap = { sx: p.x, sy: p.y, tx, ty, t: 0, max: 0.35, els, dmg: 35 * mul, R: big ? 170 : 90, pl: FUSE }; p.invuln = Math.max(p.invuln, 0.45);
  }
  if (act === 'blink') {
    burst(p.x, p.y, big ? 160 : 70, 15 * mul, els); plFire({ pl: FUSE }, p.x, p.y, dir);
    const m = moveInput(), a = (m.x || m.y) ? Math.atan2(m.y, m.x) : (t ? Math.atan2(p.y - t.y, p.x - t.x) : dir);
    for (let i = 0; i < 17; i++) moveBody(p, Math.cos(a) * 10, Math.sin(a) * 10, p.size / 2);
    p.invuln = Math.max(p.invuln, 0.15); S.trails.push({ x: p.x, y: p.y, a: 1 });
    if (big) burst(p.x, p.y, 160, 15 * mul, els);
  }
  if (act === 'rune' && big) for (let i = 0; i < 5; i++) { const a = i * 1.257; S.runes.push({ x: p.x + Math.cos(a) * 150, y: p.y + Math.sin(a) * 120, t: 0.8, max: 0.8, r: 120 * areaMul(), dmg: 50 * mul, els }); }
  if (act === 'rune' && !big) { const x = t ? t.x : p.x + Math.cos(dir) * 150, y = t ? t.y : p.y + Math.sin(dir) * 150; S.runes.push({ x, y, t: 1, max: 1, r: 110 * areaMul(), dmg: 50 * mul, els, pl: FUSE }); }
  if (act === 'meteor') {
    const ts = S.enemies.filter(e => e.state !== 'spawn').sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y)).slice(0, 3);
    for (let i = 0; i < 3 + B * 4; i++) { const e = ts[i % Math.max(1, ts.length)]; const x = e ? e.x : p.x + (Math.random() - 0.5) * 300, y = e ? e.y : p.y + (Math.random() - 0.5) * 200;
      S.runes.push({ x, y, t: 0.7 + i * 0.3, max: 0.7 + i * 0.3, r: 90 * areaMul(), dmg: 36 * mul, els, pl: FUSE, fall: true }); }
  }
  if (act === 'smoke') { if (big) burst(p.x, p.y, 130, 20 * mul, els); S.stealth = big ? 4.5 : 2.5; p.ambush = true; S.fx.push({ type: 'nova', x: p.x, y: p.y, R: 80, color: '#556', t: 0.4, max: 0.4 }); plFire({ pl: FUSE }, p.x, p.y, dir); }
  if (act === 'knives') for (let i = 0; i < (big ? 16 : 3); i++) { const a = big ? dir + i * Math.PI / 8 : dir + (i - 1) * 0.07;
    S.pshots.push({ x: p.x, y: p.y, vx: Math.cos(a) * 720, vy: Math.sin(a) * 720, r: 6 * areaShot(), dmg: 12 * mul, els, life: 0.8, pierce: true, hit: new Set(), dir: a, pl: FUSE }); }
  if (act === 'clone') S.clone = { x: p.x, y: p.y, t: big ? 9 : 5, pl: FUSE };
  if (act === 'taunt') { if (!S.golem) spawnGolem(); S.golemTaunt = big ? 7 : 4; S.golem.els = els; S.fx.push({ type: 'nova', x: S.golem.x, y: S.golem.y, R: 160, color: '#bbb', t: 0.4, max: 0.4 }); plFire({ pl: FUSE }, S.golem.x, S.golem.y, dir); }
  if (act === 'king') S.king = { t: big ? 12 : 8, cd: 0.3, r: big ? 160 : 120, dmg: 16 * mul * sumPow(), els, pl: FUSE };
  if (act === 'golemUp') { if (!S.golem) spawnGolem(); const G = S.golem; G.hp = G.maxHp; G.giant = big ? 12 : 8; G.giantMul = big ? 3 : 2; G.els = els; G.pl = FUSE; G.plN = 0; S.golemRespawn = 0; }
  if (act === 'storm') S.storm = { t: big ? 7 : 4, cd: 0, r: big ? 130 : 90, dmg: 7 * mul * sumPow(), els };
}
function burst(x, y, R, dmg, els, quiet, raw) {   // raw: 이미 넓힌 반지름
  if (!raw) R *= areaMul();
  if (!quiet) SND.burst(els[0], R);
  S.fx.push({ type: 'nova', x, y, R, color: ELEMENTS[els[0]].color, t: 0.3, max: 0.3 });
  for (const e of S.enemies) if (e.state !== 'spawn' && Math.hypot(e.x - x, e.y - y) < R + e.r) applyHit(e, dmg, Math.atan2(e.y - y, e.x - x), els);
}
// 막기: 막으면 true. 정면(또는 자세 중 전방위) 공격을 막고 반격
function tryGuard(dir) {
  const p = S.p, G = p.guard; if (!G || G.t <= 0) return false;
  if (!G.omni && Math.abs(angDiff(dir + Math.PI, G.dir)) > 1.3) return false;
  S.fx.push({ type: 'ring', x: p.x, y: p.y, t: 0.25, max: 0.25 });
  if ((G.omni && G.cd <= 0) || (!G.omni && G.age < 0.3)) {
    G.cd = 0.4; const R = 95 * areaMul();
    S.fx.push({ type: 'slash', x: p.x, y: p.y, dir: G.dir, t: 0.18, max: 0.18, power: true, range: R, arc: G.omni ? 6.28 : 2 });
    for (const e of S.enemies) if (e.state !== 'spawn' && Math.hypot(e.x - p.x, e.y - p.y) < R + e.r &&
      (G.omni || Math.abs(angDiff(Math.atan2(e.y - p.y, e.x - p.x), G.dir)) < 1.1)) { applyHit(e, 30 * G.mul, Math.atan2(e.y - p.y, e.x - p.x), G.els); plFire(G, e.x, e.y, G.dir, e); }
    if (!G.omni) justDodge();
    S.hitstop = CFG.feel.hitStop * 1.5;
  }
  return true;
}
// 적이 노리는 대상: 은신 중이면 엉뚱한 곳, 골렘이 가까우면 골렘
function enemyTarget(e) {
  if (S.stealth > 0 && e.kind !== 'boss') { e.wander = e.wander ?? Math.random() * 6.28; return { x: e.x + Math.cos(e.wander) * 600, y: e.y + Math.sin(e.wander) * 600 }; }
  const G = S.golem;   // 골렘 도발: 보스는 안 넘어감
  if (G && e.kind !== 'boss' && Math.hypot(G.x - e.x, G.y - e.y) < (S.golemTaunt > 0 ? 700 : SUMMON.taunt * (G.giant > 0 ? 1.5 : 1))) return G;
  return S.p;
}
function updateJobSkills(dt) {
  const p = S.p;
  S.stealth = Math.max(0, (S.stealth || 0) - dt); if (S.stealth <= 0) p.ambush = false;
  if (p.guard) { const G = p.guard; G.t -= dt; G.age += dt; G.cd -= dt; if (!G.omni) { const t = nearest(300); if (t) G.dir = Math.atan2(t.y - p.y, t.x - p.x); } if (G.t <= 0) p.guard = null; }
  if (p.leap) {
    const L = p.leap; L.t += dt; const k = Math.min(1, L.t / L.max);
    const nx = L.sx + (L.tx - L.sx) * k, ny = L.sy + (L.ty - L.sy) * k; moveBody(p, nx - p.x, ny - p.y, p.size / 2);
    if (k >= 1) { burst(p.x, p.y, L.R, L.dmg, L.els); plFire(L, p.x, p.y, p.face); S.shake = Math.max(S.shake, 7); p.leap = null; if (L.onEnd) L.onEnd(); }
  }
  for (const r of S.runes) { r.t -= dt; if (r.t <= 0) { if (r.fist || r.stomp) SND.play('erupt'); burst(r.x, r.y, r.r, r.dmg, r.els, false, true); S.shake = Math.max(S.shake, 4); if (r.pl) firePayload(r.pl, r.x, r.y, S.p.face); } }
  S.runes = S.runes.filter(r => r.t > 0);
  if (S.clone && (S.clone.t -= dt) <= 0) S.clone = null;
  updateGolem(dt);
  if (S.mark) S.mark.t -= dt;
  S.golemTaunt = Math.max(0, (S.golemTaunt || 0) - dt);
  if (S.king) { const K = S.king; K.t -= dt; K.cd -= dt; K.x = p.x - 30; K.y = p.y - 46;   // 정령왕: 내 뒤에 떠서 표식(없으면 가까운) 적 자리를 터뜨림
    if (K.cd <= 0) { const e = summonTarget(K.x, K.y, 600); if (e) { burst(e.x, e.y, K.r, K.dmg * (marked(e) ? SUMMON.markMul : 1), K.els); plFire(K, e.x, e.y, p.face, e); S.fx.push({ type: 'zap', x: K.x, y: K.y, x2: e.x, y2: e.y, t: 0.2, max: 0.2 }); } K.cd = 0.8; }
    if (K.t <= 0) S.king = null; }
  updateSummons(dt);
}
// 분신: 내 근접 기본 공격을 분신 자리에서 똑같이
function cloneAttack(A, dmg) {
  const c = S.clone; if (!c) return;
  const t = nearestFrom(c.x, c.y, A.range + 80), dir = t ? Math.atan2(t.y - c.y, t.x - c.x) : S.p.face;
  S.fx.push({ type: 'slash', x: c.x, y: c.y, dir, t: 0.15, max: 0.15, range: A.range, arc: A.arc }); SND.play('swingLight');
  for (const e of S.enemies) if (e.state !== 'spawn') { const d = Math.hypot(e.x - c.x, e.y - c.y);
    if (d < A.range + e.r && Math.abs(angDiff(Math.atan2(e.y - c.y, e.x - c.x), dir)) < A.arc / 2) { damage(e, dmg * 0.7, dir); plFire(c, e.x, e.y, dir, e); } }
}

// 소환사 기본 공격: 약한 정령 화살 + 맞힌 적에 표식
function commandShot(A, dmg) {
  const p = S.p, t = nearest(600), a = t ? Math.atan2(t.y - p.y, t.x - p.x) : p.face;
  S.pshots.push({ x: p.x, y: p.y, vx: Math.cos(a) * A.speed, vy: Math.sin(a) * A.speed, r: 5, dmg, els: [], life: 1.2, pierce: false, hit: new Set(), dir: a, mark: true });
}
