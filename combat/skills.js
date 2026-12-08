// 스킬: 모양(움직임) × 성질(색·추가 효과) 부품을 조합해 자동으로 만든다.
// 궁극기 = 장착 스킬과 별개로, 재료 스킬 3개를 섞어 따로 만든다: 앞 두 재료의 모양이 순서대로 터지고, 세 재료의 성질이 모두 붙는다.
'use strict';
// ---------- 직업·숙련 ----------
function jobLv(id) { let xp = PROG.xp[id] || 0, lv = 1; while (lv < JOB_CFG.maxLv && xp >= JOB_CFG.xpPer(lv)) { xp -= JOB_CFG.xpPer(lv); lv++; } return lv; }
function jobXpFrac(id) { let xp = PROG.xp[id] || 0, lv = 1; while (lv < JOB_CFG.maxLv && xp >= JOB_CFG.xpPer(lv)) { xp -= JOB_CFG.xpPer(lv); lv++; } return lv >= JOB_CFG.maxLv ? 1 : xp / JOB_CFG.xpPer(lv); }
function partSource(kind, key) {   // 이 부품을 여는 직업·레벨 (처음부터 있으면 null)
  if (STARTER[kind].includes(key)) return null;
  for (const id in JOBS) for (const lv in JOBS[id].unlock) { const u = JOBS[id].unlock[lv]; if (u[0] === kind && u[1] === key) return { id, lv: +lv }; }
  return { id: null, lv: 99 };
}
function partOpen(kind, key) { const s = partSource(kind, key); return !s || (s.id && PROG.xp[s.id] !== undefined && jobLv(s.id) >= s.lv); }   // Lv1 부품은 그 직업을 골라 보면 열림
function sanitizeLoadout() {   // 잠긴 부품은 기본 부품으로
  for (const list of [LOADOUT.skills, LOADOUT.ult]) for (const s of list) { if (!partOpen('shape', s[0])) s[0] = 'bolt'; if (!partOpen('el', s[1])) s[1] = 'fire'; }
}
const curJob = () => JOBS[PROG.job], curLv = () => jobLv(PROG.job);
const justWin = () => CFG.just.window + (PROG.job === 'knight' ? (curLv() >= 10 ? 0.1 : 0.05) : 0);
const stamMax = () => CFG.dodge.staminaMax + (PROG.job === 'rogue' ? (curLv() >= 10 ? 2 : 1) : 0);
const cdMul = () => PROG.job === 'mage' ? (curLv() >= 10 ? 0.65 : 0.8) : 1;
function gainXp(kind) {
  const before = jobLv(PROG.job);
  PROG.xp[PROG.job] = (PROG.xp[PROG.job] || 0) + (JOB_CFG.killXp[kind] || 0); S.runXp += JOB_CFG.killXp[kind] || 0;
  const after = jobLv(PROG.job);
  for (let lv = before + 1; lv <= after; lv++) { const u = curJob().unlock[lv]; if (u) S.runNew.push((u[0] === 'shape' ? SHAPES : ELEMENTS)[u[1]].name); }
  if (after > before) S.runLvUp = after;
  saveProg();
}
// 정령: 주인공 곁을 돌며 가까운 적에게 작은 탄을 쏜다
function addSpirit(els, mul, life) { S.spirits.push({ els, mul, life, cd: 0.4, a: Math.random() * 6.28 }); }
function updateSpirits(dt) {
  const p = S.p;
  S.spirits.forEach((s, i) => {
    s.life -= dt; s.cd -= dt; s.a += dt * 2.2;
    s.x = p.x + Math.cos(s.a + i * 2) * 36; s.y = p.y + Math.sin(s.a + i * 2) * 36;
    if (s.cd <= 0) { const t = nearestFrom(s.x, s.y, 380); if (t) { const a = Math.atan2(t.y - s.y, t.x - s.x);
      S.pshots.push({ x: s.x, y: s.y, vx: Math.cos(a) * 480, vy: Math.sin(a) * 480, r: 5, dmg: 6 * s.mul, els: s.els, life: 0.9, pierce: false, hit: new Set(), dir: a }); s.cd = 0.8; } }
  });
  S.spirits = S.spirits.filter(s => s.life > 0);
}
function nearestFrom(x, y, maxD) { let best = null, bd = maxD; for (const e of S.enemies) { const d = Math.hypot(e.x - x, e.y - y); if (d < bd && e.state !== 'spawn') { bd = d; best = e; } } return best; }
function startRunJob() {   // 던전 시작 때 직업 패시브 적용
  S.p.stamina = stamMax();
  if (PROG.job === 'summoner') for (let i = 0; i < (curLv() >= 10 ? 2 : 1); i++) addSpirit([], curLv() >= 5 ? 1.5 : 1, Infinity);
}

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
  S.skillCd[i] = SHAPES[shape].cd * cdMul();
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
  if (shape === 'spirit') { const n = big ? 4 : 1; for (let i = 0; i < n; i++) addSpirit(els, (big ? SKILL_CFG.ultMul : 1) * sh.dmg / 6, big ? 8 : sh.life); }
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
  updateSpirits(dt);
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
