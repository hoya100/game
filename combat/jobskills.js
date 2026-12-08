// 직업 고유 동작 스킬 (기사·마법사·도적·소환사). 공방에서 고른 성질(els)이 붙는다.
'use strict';
const sumLife = () => (PROG.job === 'summoner' ? 1.3 : 1) * (T('summoner', 10, 'a') ? 2 : 1);
const sumPow = () => T('summoner', 5, 'b') ? 1.5 : 1, sumExtra = () => T('summoner', 5, 'a') ? 1 : 0;

// big = 궁극기 재료로 쓰였을 때의 큰 버전
function doAction(act, els, mul, big) {
  const p = S.p, dir = aimDir(), t = nearest(600), B = big ? 1 : 0;
  if (act === 'guard') p.guard = big ? { t: 3, age: 0, dir, omni: true, els, mul, cd: 0 } : { t: 0.6, age: 0, dir, omni: false, els, mul, cd: 0 };
  if (act === 'stance') p.guard = { t: big ? 6 : 4, age: 0, dir, omni: true, els, mul, cd: 0 };
  if (act === 'leap') {
    const tg = nearest(260), tx = tg ? tg.x : p.x + Math.cos(dir) * 160, ty = tg ? tg.y : p.y + Math.sin(dir) * 160;
    p.leap = { sx: p.x, sy: p.y, tx, ty, t: 0, max: 0.35, els, dmg: 35 * mul, R: big ? 170 : 90 }; p.invuln = Math.max(p.invuln, 0.45);
  }
  if (act === 'blink') {
    burst(p.x, p.y, big ? 160 : 70, 15 * mul, els);
    const m = moveInput(), a = (m.x || m.y) ? Math.atan2(m.y, m.x) : (t ? Math.atan2(p.y - t.y, p.x - t.x) : dir);
    for (let i = 0; i < 17; i++) moveBody(p, Math.cos(a) * 10, Math.sin(a) * 10, p.size / 2);
    p.invuln = Math.max(p.invuln, 0.15); S.trails.push({ x: p.x, y: p.y, a: 1 });
    if (big) burst(p.x, p.y, 160, 15 * mul, els);
  }
  if (act === 'rune' && big) for (let i = 0; i < 5; i++) { const a = i * 1.257; S.runes.push({ x: p.x + Math.cos(a) * 150, y: p.y + Math.sin(a) * 120, t: 0.8, max: 0.8, r: 120, dmg: 50 * mul, els }); }
  if (act === 'rune' && !big) { const x = t ? t.x : p.x + Math.cos(dir) * 150, y = t ? t.y : p.y + Math.sin(dir) * 150; S.runes.push({ x, y, t: 1, max: 1, r: 110, dmg: 50 * mul, els }); }
  if (act === 'meteor') {
    const ts = S.enemies.filter(e => e.state !== 'spawn').sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y)).slice(0, 3);
    for (let i = 0; i < 3 + B * 4; i++) { const e = ts[i % Math.max(1, ts.length)]; const x = e ? e.x : p.x + (Math.random() - 0.5) * 300, y = e ? e.y : p.y + (Math.random() - 0.5) * 200;
      S.runes.push({ x, y, t: 0.7 + i * 0.3, max: 0.7 + i * 0.3, r: 90, dmg: 45 * mul, els }); }
  }
  if (act === 'smoke') { if (big) burst(p.x, p.y, 130, 20 * mul, els); S.stealth = big ? 4.5 : 2.5; p.ambush = true; S.fx.push({ type: 'nova', x: p.x, y: p.y, R: 80, color: '#556', t: 0.4, max: 0.4 }); }
  if (act === 'knives') for (let i = 0; i < (big ? 16 : 3); i++) { const a = big ? dir + i * Math.PI / 8 : dir + (i - 1) * 0.07;
    S.pshots.push({ x: p.x, y: p.y, vx: Math.cos(a) * 720, vy: Math.sin(a) * 720, r: 6, dmg: 12 * mul, els, life: 0.8, pierce: true, hit: new Set(), dir: a }); }
  if (act === 'clone') S.clone = { x: p.x, y: p.y, t: big ? 9 : 5 };
  if (act === 'wolf') for (let i = 0; i <= sumExtra() + B * 2; i++) S.summons.push({ kind: 'wolf', x: p.x + i * 20, y: p.y, t: 10 * sumLife(), els, dmg: 8 * mul * sumPow(), cd: 0 });
  if (act === 'golem') S.summons.push({ kind: 'golem', x: p.x + Math.cos(dir) * 50, y: p.y + Math.sin(dir) * 50, t: 8 * sumLife(), els, dmg: 12 * mul * sumPow(), cd: 0.5, hp: 80 * (T('summoner', 10, 'b') ? 2 : 1) * (big ? 3 : 1), maxHp: 80 * (T('summoner', 10, 'b') ? 2 : 1) * (big ? 3 : 1) });
  if (act === 'elemental') for (let i = 0; i < 2 + sumExtra() + B * 2; i++) addSpirit(els, 1.6 * mul * sumPow(), 10 * sumLife());
}
function burst(x, y, R, dmg, els) {
  S.fx.push({ type: 'nova', x, y, R, color: ELEMENTS[els[0]].color, t: 0.3, max: 0.3 });
  for (const e of S.enemies) if (e.state !== 'spawn' && Math.hypot(e.x - x, e.y - y) < R + e.r) applyHit(e, dmg, Math.atan2(e.y - y, e.x - x), els);
}
// 막기: 막으면 true. 정면(또는 자세 중 전방위) 공격을 막고 반격
function tryGuard(dir) {
  const p = S.p, G = p.guard; if (!G || G.t <= 0) return false;
  if (!G.omni && Math.abs(angDiff(dir + Math.PI, G.dir)) > 1.3) return false;
  S.fx.push({ type: 'ring', x: p.x, y: p.y, t: 0.25, max: 0.25 });
  if ((G.omni && G.cd <= 0) || (!G.omni && G.age < 0.3)) {
    G.cd = 0.4; const R = 95;
    S.fx.push({ type: 'slash', x: p.x, y: p.y, dir: G.dir, t: 0.18, max: 0.18, power: true, range: R, arc: G.omni ? 6.28 : 2 });
    for (const e of S.enemies) if (e.state !== 'spawn' && Math.hypot(e.x - p.x, e.y - p.y) < R + e.r &&
      (G.omni || Math.abs(angDiff(Math.atan2(e.y - p.y, e.x - p.x), G.dir)) < 1.1)) applyHit(e, 30 * G.mul, Math.atan2(e.y - p.y, e.x - p.x), G.els);
    if (!G.omni) justDodge();
    S.hitstop = CFG.feel.hitStop * 1.5;
  }
  return true;
}
// 적이 노리는 대상: 은신 중이면 엉뚱한 곳, 골렘이 가까우면 골렘
function enemyTarget(e) {
  if (S.stealth > 0 && e.kind !== 'boss') { e.wander = e.wander ?? Math.random() * 6.28; return { x: e.x + Math.cos(e.wander) * 600, y: e.y + Math.sin(e.wander) * 600 }; }
  const gl = S.summons.find(s => s.kind === 'golem' && Math.hypot(s.x - e.x, s.y - e.y) < 350);
  return gl || S.p;
}
function updateJobSkills(dt) {
  const p = S.p;
  S.stealth = Math.max(0, (S.stealth || 0) - dt); if (S.stealth <= 0) p.ambush = false;
  if (p.guard) { const G = p.guard; G.t -= dt; G.age += dt; G.cd -= dt; if (!G.omni) { const t = nearest(300); if (t) G.dir = Math.atan2(t.y - p.y, t.x - p.x); } if (G.t <= 0) p.guard = null; }
  if (p.leap) {
    const L = p.leap; L.t += dt; const k = Math.min(1, L.t / L.max);
    const nx = L.sx + (L.tx - L.sx) * k, ny = L.sy + (L.ty - L.sy) * k; moveBody(p, nx - p.x, ny - p.y, p.size / 2);
    if (k >= 1) { burst(p.x, p.y, L.R, L.dmg, L.els); S.shake = Math.max(S.shake, 7); p.leap = null; }
  }
  for (const r of S.runes) { r.t -= dt; if (r.t <= 0) { burst(r.x, r.y, r.r, r.dmg, r.els); S.shake = Math.max(S.shake, 4); } }
  S.runes = S.runes.filter(r => r.t > 0);
  if (S.clone && (S.clone.t -= dt) <= 0) S.clone = null;
  for (const s of S.summons) {
    s.t -= dt; s.cd -= dt;
    const e = nearestFrom(s.x, s.y, 700);
    if (s.kind === 'wolf') {
      if (e) { const d = Math.hypot(e.x - s.x, e.y - s.y), a = Math.atan2(e.y - s.y, e.x - s.x);
        if (d > e.r + 12) moveBody(s, Math.cos(a) * 300 * dt, Math.sin(a) * 300 * dt, 8);
        else if (s.cd <= 0) { applyHit(e, s.dmg, a, s.els); s.cd = 0.6; } }
      else { const d = Math.hypot(p.x - s.x, p.y - s.y); if (d > 50) { const a = Math.atan2(p.y - s.y, p.x - s.x); moveBody(s, Math.cos(a) * 260 * dt, Math.sin(a) * 260 * dt, 8); } }
    } else {   // 골렘: 느리게 다가가 주먹, 적의 공격을 대신 맞음
      if (e) { const d = Math.hypot(e.x - s.x, e.y - s.y), a = Math.atan2(e.y - s.y, e.x - s.x);
        if (d > e.r + 22) moveBody(s, Math.cos(a) * 45 * dt, Math.sin(a) * 45 * dt, 16);
        else if (s.cd <= 0) { applyHit(e, s.dmg, a, s.els); s.cd = 1; } }
      for (const b of S.shots) if (!b.dead && Math.hypot(b.x - s.x, b.y - s.y) < 22 + b.r) { b.dead = true; s.hp -= b.dmg; }
      for (const en of S.enemies) if (en.state === 'dash' && en.golemHit !== en.timer && Math.hypot(en.x - s.x, en.y - s.y) < 22 + en.r) { en.golemHit = en.timer; s.hp -= 15; }
      for (const sl of S.slams) if (sl.t <= dt && Math.hypot(sl.x - s.x, sl.y - s.y) < sl.r + 20) s.hp -= 20;
      if (s.hp <= 0) s.t = 0;
    }
  }
  S.summons = S.summons.filter(s => s.t > 0);
}
// 분신: 내 근접 기본 공격을 분신 자리에서 똑같이
function cloneAttack(A, dmg) {
  const c = S.clone; if (!c) return;
  const t = nearestFrom(c.x, c.y, A.range + 80), dir = t ? Math.atan2(t.y - c.y, t.x - c.x) : S.p.face;
  S.fx.push({ type: 'slash', x: c.x, y: c.y, dir, t: 0.15, max: 0.15, range: A.range, arc: A.arc });
  for (const e of S.enemies) if (e.state !== 'spawn') { const d = Math.hypot(e.x - c.x, e.y - c.y);
    if (d < A.range + e.r && Math.abs(angDiff(Math.atan2(e.y - c.y, e.x - c.x), dir)) < A.arc / 2) damage(e, dmg * 0.7, dir); }
}
