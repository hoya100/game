// 스킬: 모양(움직임) × 성질(색·추가 효과) 부품을 조합해 자동으로 만든다.
// 궁극기 = 장착 스킬과 별개로, 재료 스킬 3개를 섞어 따로 만든다: 앞 두 재료의 모양이 순서대로 터지고, 세 재료의 성질이 모두 붙는다.
'use strict';
const skillName = (shape, el) => ELEMENTS[el].name + ' ' + SHAPES[shape].name;
function ultParts() {
  const s = LOADOUT.ult;
  return { shapes: [s[0][0], s[1][0]], els: s.map(x => x[1]) };
}
function ultSuggest() {   // 추천 이름 (유저가 바꿀 수 있음)
  const u = ultParts(), e = [...new Set(u.els)].map(k => ELEMENTS[k].name);
  return [e.join('') + ' ' + SHAPES[u.shapes[1]].name, e[0] + '의 ' + SHAPES[u.shapes[0]].name + SHAPES[u.shapes[1]].name, '이름 없는 ' + SHAPES[u.shapes[1]].name];
}

function castSkill(i) {
  const p = S.p;
  if (S.skillCd[i] > 0 || p.casting > 0 || p.lunge) return;
  const [shape, el] = LOADOUT.skills[i];
  S.skillCd[i] = SHAPES[shape].cd;
  fireShape(shape, [el], 1, false);
}
function releaseUlt() {
  const u = ultParts();
  fireShape(u.shapes[0], u.els, SKILL_CFG.ultMul, true);
  S.ultQueue.push({ t: SKILL_CFG.ultGap, shape: u.shapes[1], els: u.els });
}
function aimDir() { const p = S.p, t = nearest(600); return t ? Math.atan2(t.y - p.y, t.x - p.x) : p.face; }

function fireShape(shape, els, mul, big) {
  const p = S.p, sh = SHAPES[shape], dmg = sh.dmg * mul, dir = aimDir();
  p.face = dir;
  const shot = (a, r, speed, life, pierce) => S.pshots.push({ x: p.x, y: p.y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r, dmg, els, life, pierce, hit: new Set(), dir: a });
  if (shape === 'bolt') { if (big) for (let i = 0; i < 8; i++) shot(dir + i * Math.PI / 4, 16, 600, 1.2, true); else shot(dir, 9, 560, 0.9, false); }
  if (shape === 'fan') { if (big) for (let i = 0; i < 16; i++) shot(dir + i * Math.PI / 8, 12, 520, 1.2, true); else for (let i = -1; i <= 1; i++) shot(dir + i * 0.3, 8, 520, 0.5, false); }
  if (shape === 'nova') {
    const R = big ? 420 : sh.r;
    S.fx.push({ type: 'nova', x: p.x, y: p.y, R, color: ELEMENTS[els[0]].color, t: big ? 0.5 : 0.3, max: big ? 0.5 : 0.3 });
    for (const e of S.enemies) if (e.state !== 'spawn' && Math.hypot(e.x - p.x, e.y - p.y) < R + e.r) applyHit(e, dmg, Math.atan2(e.y - p.y, e.x - p.x), els);
  }
  if (shape === 'lance') {
    const dist = big ? 320 : sh.dist;
    p.lunge = { dir, left: dist, speed: big ? 1400 : 1000, dmg, els, hit: new Set(), width: big ? 60 : 32 };
    if (big) p.invuln = Math.max(p.invuln, dist / 1400 + 0.1);
  }
  if (big) S.shake = Math.max(S.shake, CFG.feel.shakeUlt * 0.7);
}

// 맞힌 적에게 성질 효과. 같은 성질이 겹치면 더 세짐
function applyHit(e, dmg, dir, els, chained) {
  const n = k => els.filter(x => x === k).length;
  damage(e, dmg, dir, 1 + n('wind') * (SKILL_CFG.windKnock - 1));
  if (n('fire')) { e.burn = SKILL_CFG.burnTime; e.burnDmg = SKILL_CFG.burnDmg * n('fire'); e.burnT = e.burnT || SKILL_CFG.burnTick; }
  if (n('ice')) e.slow = SKILL_CFG.slowTime * n('ice');
  if (n('bolt') && !chained) {
    let best = null, bd = SKILL_CFG.chainRange;
    for (const o of S.enemies) { if (o === e || o.state === 'spawn') continue; const d = Math.hypot(o.x - e.x, o.y - e.y); if (d < bd) { bd = d; best = o; } }
    if (best) {
      S.fx.push({ type: 'zap', x: e.x, y: e.y, x2: best.x, y2: best.y, t: 0.15, max: 0.15 });
      applyHit(best, dmg * SKILL_CFG.chainMul * n('bolt'), Math.atan2(best.y - e.y, best.x - e.x), els, true);
    }
  }
}
function tickBurn(e, dt) {
  if (!(e.burn > 0)) return;
  e.burn -= dt; e.burnT -= dt;
  if (e.burnT <= 0) { e.burnT = SKILL_CFG.burnTick; if (e.invuln > 0) return; e.hp -= e.burnDmg; e.flash = 0.05; if (e.kind === 'boss') bossCheckPhase(e); }
}

function updateSkills(dt) {
  const p = S.p;
  for (let i = 0; i < 3; i++) S.skillCd[i] -= dt;
  for (const q of S.ultQueue) { q.t -= dt; if (q.t <= 0) { fireShape(q.shape, q.els, SKILL_CFG.ultMul, true); q.done = true; } }
  S.ultQueue = S.ultQueue.filter(q => !q.done);
  if (p.lunge) {
    const L = p.lunge, step = Math.min(L.left, L.speed * dt);
    S.trails.push({ x: p.x, y: p.y, a: 1 });
    if (moveBody(p, Math.cos(L.dir) * step, Math.sin(L.dir) * step, p.size / 2)) L.left = 0; else L.left -= step;
    for (const e of S.enemies) if (e.state !== 'spawn' && !L.hit.has(e) && Math.hypot(e.x - p.x, e.y - p.y) < e.r + L.width) { L.hit.add(e); applyHit(e, L.dmg, L.dir, L.els); }
    if (L.left <= 0) p.lunge = null;
  }
  for (const b of S.pshots) {
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    if (b.life <= 0 || hitsWall(b.x, b.y, 2)) { b.dead = true; continue; }
    for (const e of S.enemies) if (e.state !== 'spawn' && !b.hit.has(e) && Math.hypot(e.x - b.x, e.y - b.y) < e.r + b.r) {
      b.hit.add(e); applyHit(e, b.dmg, b.dir, b.els);
      if (!b.pierce) { b.dead = true; break; }
    }
  }
  S.pshots = S.pshots.filter(b => !b.dead);
}
