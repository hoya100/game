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
  for (const list of [LOADOUT.skills, LOADOUT.ult]) for (const s of list) {
    if (s[2] && (!JOBS[s[2].split(':')[0]] || !uniqueOpen(s[2]))) s.length = 2;
    if (s[2]) { if (!partOpen('el', s[1])) s[1] = 'fire'; continue; }
    if (!SHAPES[s[0]]) s[0] = 'bolt';
    if (!partOpen('shape', s[0])) s[0] = 'bolt'; if (!partOpen('el', s[1])) s[1] = 'fire';
  }
}
const curJob = () => JOBS[PROG.job || 'knight'], curLv = () => PROG.job ? jobLv(PROG.job) : 1;
// 단련: 지금 직업이 lv 갈림길에서 opt를 골랐고 그 레벨에 닿았는가
const T = (job, lv, opt) => PROG.job === job && (PROG.train[job] || {})[lv] === opt && jobLv(job) >= lv;
const nextHitMul = () => T('knight', 5, 'a') ? 2 : CFG.just.nextHit, atkDmgMul = () => T('knight', 5, 'b') ? 1.3 : 1;
const maxHp = () => CFG.player.hp + (T('knight', 10, 'a') ? 30 : 0), ultCut = () => T('knight', 10, 'b') ? 30 : CFG.just.ultCut;
const rangedMul = () => T('mage', 5, 'a') ? 1.4 : 1, skillDmgMul = () => T('mage', 5, 'b') ? 1.25 : 1;
const ultCast = () => T('mage', 10, 'a') ? 0.4 : CFG.ult.cast, rangedCount = () => T('mage', 10, 'b') ? 2 : 1;
const critChance = A => T('rogue', 5, 'a') ? 0.4 : (A.crit || 0), moveMul = () => T('rogue', 5, 'b') ? 1.2 : 1;
const iframeMul = () => T('rogue', 10, 'a') ? 1.5 : 1, atkCdMul = () => T('rogue', 10, 'b') ? 0.7 : 1;
// 직업 고유 스킬: 칸에는 [모양, 성질, 'job:lv'] 로 들어간다
const uniqueDef = uid => { const [j, l] = uid.split(':'); return JOBS[j].skills[l]; };
const slotIcon = s => s[2] ? 'J:' + uniqueDef(s[2]).name[0] : s[0];   // 직업 스킬 아이콘은 이름 첫 글자
const slotCd = s => (s[2] ? uniqueDef(s[2]).cd : SHAPES[s[0]].cd * (slotMods(s).cd || 1)) * cdMul();
const uniqueOpen = uid => { const [j, l] = uid.split(':'); return PROG.xp[j] !== undefined && jobLv(j) >= +l; };
const slotName = s => s[2] ? uniqueDef(s[2]).name : skillName(s[0], s[1]);
const slotMods = s => s[2] ? {} : {};
const justWin = () => CFG.just.window + (PROG.job === 'knight' ? 0.05 : 0);
const stamMax = () => CFG.dodge.staminaMax + (PROG.job === 'rogue' ? 1 : 0);
const cdMul = () => PROG.job === 'mage' ? 0.8 : 1;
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

}

const skillName = (shape, el) => ELEMENTS[el].name + ' ' + SHAPES[shape].name;
const moveName = s => s[2] ? uniqueDef(s[2]).name : SHAPES[s[0]].name;
function ultParts() {   // 앞 두 재료의 동작(모양 또는 직업 스킬)이 차례로, 성질은 셋 다
  const s = LOADOUT.ult;
  return { moves: [s[0], s[1]], names: [moveName(s[0]), moveName(s[1])], icon: slotIcon(s[1]), els: s.map(x => x[1]) };
}
function ultSuggest() {   // 추천 이름 (유저가 바꿀 수 있음)
  const u = ultParts(), e = [...new Set(u.els)].map(k => ELEMENTS[k].name);
  return [e.join('') + ' ' + u.names[1], e[0] + '의 ' + u.names[0] + ' ' + u.names[1], '이름 없는 ' + u.names[1]];
}

function castSkill(i) {
  const p = S.p;
  if (S.skillCd[i] > 0 || p.casting > 0 || p.lunge || p.leap) return;
  const s = LOADOUT.skills[i], [shape, el] = s, mods = slotMods(s);
  if (s[2]) { S.skillCd[i] = slotCd(s); doAction(uniqueDef(s[2]).act, [el], skillDmgMul()); return; }
  S.skillCd[i] = SHAPES[shape].cd * (mods.cd || 1) * cdMul();
  fireShape(shape, [el], (mods.dmg || 1) * skillDmgMul(), false, mods);
}
function releaseUlt() {
  const u = ultParts();
  fireMove(u.moves[0], u.els);
  S.ultQueue.push({ t: SKILL_CFG.ultGap, move: u.moves[1], els: u.els });
}
function fireMove(s, els) {   // 궁극기 한 동작: 직업 스킬이면 큰 버전, 아니면 큰 모양
  if (s[2]) doAction(uniqueDef(s[2]).act, els, SKILL_CFG.ultMul, true); else fireShape(s[0], els, SKILL_CFG.ultMul, true);
  S.shake = Math.max(S.shake, CFG.feel.shakeUlt * 0.7);
}
function aimDir() { const p = S.p, t = nearest(600); return t ? Math.atan2(t.y - p.y, t.x - p.x) : p.face; }

function fireShape(shape, els, mul, big, mods = {}) {
  const p = S.p, sh = SHAPES[shape], dmg = sh.dmg * mul, dir = aimDir();
  p.face = dir;
  const shot = (a, r, speed, life, pierce) => S.pshots.push({ x: p.x, y: p.y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r, dmg, els, life, pierce, hit: new Set(), dir: a });
  const n = mods.count, sz = mods.size || 1;
  if (shape === 'bolt') { if (big) for (let i = 0; i < 8; i++) shot(dir + i * Math.PI / 4, 16, 600, 1.2, true); else { const c = n || 1; for (let i = 0; i < c; i++) shot(dir + (i - (c - 1) / 2) * 0.15, 9 * sz, 560, 0.9, !!mods.pierce); } }
  if (shape === 'fan') { if (big) for (let i = 0; i < 16; i++) shot(dir + i * Math.PI / 8, 12, 520, 1.2, true); else { const c = n || 3, sp = c > 3 ? 0.22 : 0.3; for (let i = 0; i < c; i++) shot(dir + (i - (c - 1) / 2) * sp, 8 * sz, 520, 0.5, !!mods.pierce); } }
  if (shape === 'nova') {
    const R = big ? 420 : sh.r * (mods.r || 1);
    S.fx.push({ type: 'nova', x: p.x, y: p.y, R, color: ELEMENTS[els[0]].color, t: big ? 0.5 : 0.3, max: big ? 0.5 : 0.3 });
    for (const e of S.enemies) if (e.state !== 'spawn' && Math.hypot(e.x - p.x, e.y - p.y) < R + e.r) applyHit(e, dmg, Math.atan2(e.y - p.y, e.x - p.x), els);
  }
  if (shape === 'spirit' && false) { const c = big ? 4 : (n || 1), life = (big ? 8 : sh.life) * (T('summoner', 10, 'a') ? 2 : 1); for (let i = 0; i < c; i++) addSpirit(els, mul * sh.dmg / 6 * (T('summoner', 5, 'b') ? 1.5 : 1), life); }
  if (shape === 'totem') {   // 토템: 세워 두면 0.5초마다 주변을 침
    const c = big ? 3 : 1;
    for (let i = 0; i < c; i++) { const a = dir + i * 2.09, off = big ? 110 : 0;
      S.totems.push({ x: p.x + Math.cos(a) * off, y: p.y + Math.sin(a) * off, t: (big ? 6 : sh.life) * (PROG.job === 'summoner' ? 1.3 : 1), r: big ? 130 : sh.r, dmg, els, cd: 0 }); }
  }
  if (shape === 'lance') {
    const dist = big ? 320 : sh.dist * (mods.dist || 1);
    p.lunge = { dir, left: dist, speed: big ? 1400 : 1000, dmg, els, hit: new Set(), width: big ? 60 : 32 * (mods.width || 1) };
    if (big || mods.invuln) p.invuln = Math.max(p.invuln, dist / 1400 + 0.1);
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
  updateSpirits(dt); updateJobSkills(dt);
  for (const t of S.totems) { t.t -= dt; t.cd -= dt; if (t.cd <= 0) { t.cd = 0.5; burst(t.x, t.y, t.r, t.dmg, t.els); } }
  S.totems = S.totems.filter(t => t.t > 0);
  for (const q of S.ultQueue) { q.t -= dt; if (q.t <= 0) { fireMove(q.move, q.els); q.done = true; } }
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
