// v8.5 소환사: 계약 칸 · 수호수 · 계약 소환수 · 네크로맨서(망자의 군주)
// - 수호수: 칸을 쓰지 않고 늘 곁에 있는 앞잡이. Lv1~4는 골렘, Lv5 전직하면 직업마다 바뀐다.
// - 계약 소환수: 스킬로 부르고 죽을 때까지 남는다. 칸(SUMMON.capByTier)만큼만. 칸이 차면 가장 오래된 것이 돌아간다.
// - 소환수는 소환사 곁의 적만 쫓고, 멀어지거나 벽에 막히면 소환사 곁으로 순간이동한다.
'use strict';
const sumPow = () => (PROG.job === 'summoner' && subOf('summoner') ? 1.1 : 1) * (hasRelic('collar') ? 1.1 : 1), sumExtra = () => 0;
const isNecro = () => PROG.job === 'summoner' && (subOf('summoner') || {}).id === 'necro';
const guardKind = () => { const u = PROG.job === 'summoner' ? subOf('summoner') : null; return u ? SUMMON.guardOf[u.id] : 'golem'; };
const guardDef = () => SUMMON.guard[guardKind()];
const golemPow = () => T('summoner', 10, 'b') ? SUMMON.rockMul : 1;
const golemMaxHp = () => guardDef().hp * (T('summoner', 10, 'b') ? SUMMON.rockMul : 1) * tierMul('hp');   // 4·5단에 소환수도 함께 단단해진다
// 계약 칸: Lv1 1 / Lv5 2 / Lv10 3 / 별칭 4 / 진명 5 + 단련 군세(Lv10)·군세 Ⅱ(Lv15)
function summonCap() {
  if (PROG.job !== 'summoner') return 0;
  const lv = jobLv('summoner');
  let c = trueOn() ? 5 : aliasOn() ? 4 : lv >= 20 ? 3 : lv >= 10 ? 2 : 1;
  return c + (T('summoner', 10, 'a') ? 1 : 0) + (T('summoner', 15, 'a') ? 1 : 0);
}
const capUsed = () => S.summons.reduce((n, s) => n + (s.cost ?? 1), 0);
// 칸이 많아질수록 하나하나는 조금 약하게(전체 화력은 다른 직업의 단계 상승폭과 비슷하게)
const unitK = () => { const c = summonCap(); return c >= 5 ? 0.78 : c >= 3 ? 0.88 : 1; };
const bigPact = () => T('summoner', 15, 'b') ? SUMMON.bigPact : 1;

// 이름: 수호수와 네크로맨서에 맞춰 스킬 이름·설명이 바뀐다(사원·공방에도 그대로 보임)
(function () {
  const def = (o, k, f) => Object.defineProperty(o, k, { get: f, configurable: true });
  const base = { sprite: [SHAPES.sprite.name, SHAPES.sprite.desc], charge: [SHAPES.charge.name, SHAPES.charge.desc], fist: [SHAPES.fist.name, SHAPES.fist.desc] };
  def(SHAPES.sprite, 'name', () => isNecro() ? '혼불' : base.sprite[0]);
  def(SHAPES.sprite, 'desc', () => isNecro() ? '떠도는 혼 하나를 붙든다. 곁을 맴돌며 저주를 쏜다(죽을 때까지 남음)' : base.sprite[1]);
  def(SHAPES.charge, 'name', () => isNecro() ? '해골 창병' : base.charge[0]);
  def(SHAPES.charge, 'desc', () => isNecro() ? '땅을 가르고 해골 창병이 일어난다. 길게 찌른다(죽을 때까지 남음)' : base.charge[1]);
  def(SHAPES.fist, 'name', () => SUMMON.guard[guardKind()].fist);
  def(SHAPES.fist, 'desc', () => SUMMON.guard[guardKind()].fistDesc);
  const sk = JOBS.summoner.skills;
  def(sk[1], 'name', () => SUMMON.guard[guardKind()].short + ' 도발');
  def(sk[1], 'desc', () => `4초 동안 주변 적이 ${SUMMON.guard[guardKind()].short}만 노린다. 받는 피해 절반`);
  def(sk[5], 'name', () => SUMMON.guard[guardKind()].short + ' 거대화');
  def(sk[5], 'desc', () => `${SUMMON.guard[guardKind()].short}를 살리고 8초 동안 키운다. 위력 2배`);
  def(sk[10], 'name', () => isNecro() ? '망자의 왕' : '정령왕');
  def(sk[10], 'desc', () => isNecro() ? '8초 동안 망자의 왕이 뒤에 떠서 표식 붙은 적 자리를 푸른 불로 터뜨린다' : '8초 동안 정령왕이 나와 표식 붙은 적 자리를 크게 터뜨린다');
})();

// ---------- 등장·순간이동 ----------
function summonPoof(s, from) {   // 분홍 빛(네크로는 푸른 혼불)
  const c = isNecro() ? '#7fe0d0' : '#ff9ad0';
  if (from) { S.fx.push({ type: 'nova', x: from.x, y: from.y, R: 18, color: c, t: 0.25, max: 0.25 }); S.trails.push({ x: from.x, y: from.y, a: 0.8 }); }
  S.fx.push({ type: 'nova', x: s.x, y: s.y, R: 22, color: c, t: 0.3, max: 0.3 });
}
function riseFx(x, y) {   // 땅에서 손이 뻗어 오르는 듯한 흙·혼불
  S.fx.push({ type: 'nova', x, y, R: 30, color: '#5fc8b8', t: 0.4, max: 0.4 });
  S.rises = S.rises || []; S.rises.push({ x, y, t: 0.6, max: 0.6 });
  SND.play('erupt');
}
function sumTarget() { const p = S.p, m = S.mark;   // 표식(소환사에게서 너무 멀지 않으면) → 소환사 곁의 가장 가까운 적
  if (m && m.t > 0 && m.e.hp > 0 && S.enemies.includes(m.e) && Math.hypot(m.e.x - p.x, m.e.y - p.y) < SUMMON.tpDist - 60) return m.e;
  return nearestFrom(p.x, p.y, SUMMON.engage); }
function summonSpot(i) {   // 소환사 곁 빈자리(벽 피함)
  const p = S.p;
  for (let k = 0; k < 12; k++) { const a = (i || 0) * 1.9 + k * 0.52 + Math.PI * 0.75, r = 34 + (k > 5 ? 20 : 0), x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r * 0.8;
    if (!hitsWall(x, y, 12)) return { x, y }; }
  return { x: p.x, y: p.y };
}
// v8.7 화면 밖으로 나가야 순간이동(사용자: 조금만 떨어져도 번쩍인다). 화면 크기를 모를 땐 거리로
function offView(s) { if (!(vw > 0) || typeof scrX !== 'function') return Math.hypot(S.p.x - s.x, S.p.y - s.y) > SUMMON.tpDist;
  const x = scrX(s.x), y = scrY(s.y), m = SUMMON.tpMargin; return x < -m || x > vw + m || y < -m || y > vh + m; }
// 멀어지면(또는 벽에 막혀 못 오면) 소환사 곁으로 순간이동. 소환수마다 쿨다운, 여럿이면 조금씩 엇갈리게
function summonLeash(s, dt) {
  const p = S.p, d = Math.hypot(p.x - s.x, p.y - s.y);
  s.tpCd = Math.max(0, (s.tpCd || 0) - dt);
  s.stuckT = (s.stuckT || 0) + dt; if (s.stuckT > 0.8) { s.stuck = d > SUMMON.stuckDist && (s.lastD || 0) - d < 12 && !sumTarget(); s.lastD = d; s.stuckT = 0; }   // 싸우는 중엔 '막힘'으로 치지 않는다
  if (!(offView(s) || s.stuck)) { s.tpWait = 0; return false; }
  if (s.tpCd > 0) return false;
  if (s.tpWait == null || s.tpWait <= 0) { s.tpWait = 0.05 + ((s.slot || 0) % 6) * 0.07; }   // 한꺼번에 번쩍이지 않게
  s.tpWait -= dt; if (s.tpWait > 0) return false;
  const from = { x: s.x, y: s.y }, at = summonSpot((s.slot || 0) + 1); s.x = at.x; s.y = at.y; s.tpCd = SUMMON.tpCd; s.stuck = false; s.lastD = 0; s.cd = Math.max(s.cd || 0, 0.25); s.tpWait = 0;
  summonPoof(s, from); SND.play('blink'); S.stats.tps = (S.stats.tps || 0) + 1; return true;
}
function summonTakeHits(s, R, k = 1) {   // 적 탄·돌진·내려찍기
  if (S.bossSpawned) k *= SUMMON.bossTaken;
  for (const b of S.shots) if (!b.dead && Math.hypot(b.x - s.x, b.y - s.y) < R + b.r) { b.dead = true; s.hp -= b.dmg * k; }
  s.bumpCd = Math.max(0, (s.bumpCd || 0) - S.dtNow);
  if (s.bumpCd <= 0) for (const en of S.enemies) if (en.state === 'dash' && Math.hypot(en.x - s.x, en.y - s.y) < R + en.r) { s.hp -= 15 * k; s.bumpCd = 0.6; break; }
  for (const sl of S.slams) if (sl.t <= S.dtNow && Math.hypot(sl.x - s.x, sl.y - s.y) < sl.r + R) s.hp -= 20 * k;
}

// ---------- 수호수 ----------
function spawnGolem(at) {
  const C = guardDef(), p = S.p, pos = at || summonSpot(0);
  S.golem = { kind: guardKind(), x: pos.x, y: pos.y, hp: golemMaxHp(), maxHp: golemMaxHp(), cd: 0.5, sp: 1.5, roar: 3, giant: 0, els: [LOADOUT.skills[0][1]], face: p.face };
  S.tomb = null;
}
const guardR = G => (G.giant > 0 ? 1.45 : 1) * SUMMON.guard[G.kind].R;
// 수호수의 특기(골렘 주먹 명령으로도 바로 쓴다)
function guardSpecial(G, e, mul, forced) {
  const C = SUMMON.guard[G.kind]; if (!e) return false;
  const d = Math.hypot(e.x - G.x, e.y - G.y), a = Math.atan2(e.y - G.y, e.x - G.x);
  if (G.kind === 'treant') {   // 뿌리: 표적 둘레 적을 묶는다(크게 느려짐)
    for (const o of S.enemies) if (o.state !== 'spawn' && Math.hypot(o.x - e.x, o.y - e.y) < C.rootR * areaMul() + o.r) { o.slow = Math.max(o.slow || 0, C.rootT); }
    S.runes.push({ x: e.x, y: e.y, t: 0.3, max: 0.3, r: C.rootR * 0.7 * areaMul(), dmg: C.rootDmg * mul, els: G.els, fist: true, root: true }); SND.play('erupt'); return true; }
  if (G.kind === 'fortress') { if (!forced && (d > C.rockRange || d < 70)) return false;   // 어깨의 돌을 던진다
    S.fx.push({ type: 'zap', x: G.x, y: G.y - 20, x2: e.x, y2: e.y, t: 0.18, max: 0.18 });
    S.runes.push({ x: e.x, y: e.y, t: 0.45, max: 0.45, r: C.rockR * areaMul(), dmg: C.rockDmg * mul, els: G.els, fist: true, rock: true }); SND.play('golemPunch'); return true; }
  if (G.kind === 'stag') { if (!forced && d < 90) return false;   // 뿔 돌진: 지나가는 적을 넘어뜨린다
    G.dash = { a, t: C.dashT, hit: new Set() }; SND.play('beast'); return true; }
  if (G.kind === 'wraith') {   // 처형: 표적 곁으로 건너가 대검을 내려친다. 2초 안에 쓰러지면 반드시 일어난다
    if (!forced) return false;
    const from = { x: G.x, y: G.y }, b = a + Math.PI; let tx = e.x + Math.cos(b) * (e.r + 22), ty = e.y + Math.sin(b) * (e.r + 22); if (hitsWall(tx, ty, 14)) { tx = from.x; ty = from.y; }
    G.x = tx; G.y = ty; summonPoof(G, from); G.face = a; G.swing = 0.3;
    S.fx.push({ type: 'slash', x: G.x, y: G.y, dir: a, t: 0.25, max: 0.25, power: true, range: 70, arc: 1.6, color: '#7fe0d0' });
    applyHit(e, C.execDmg * mul, a, G.els); e.doomed = 2; S.shake = Math.max(S.shake, 6); SND.play('cleave', { el: 'none' }); return true; }
  return false;
}
// 곁에 다 오면 서서히 느려져 선다(경계에서 갔다 섰다 떨지 않게)
const nearV = (max, gap) => gap <= 1 ? 0 : Math.min(max, gap * 6);
function updateGolem(dt) {
  S.dtNow = dt;
  if (PROG.job !== 'summoner') { S.golem = null; S.tomb = null; return; }
  const p = S.p;
  if (!S.golem) { S.golemRespawn = (S.golemRespawn || 0) - dt;
    if (S.golemRespawn <= 0) { const T0 = S.tomb; spawnGolem(T0 && Math.hypot(T0.x - p.x, T0.y - p.y) < SUMMON.tpDist ? T0 : null); if (T0) riseFx(S.golem.x, S.golem.y); else summonPoof(S.golem); } return; }
  const G = S.golem, C = SUMMON.guard[G.kind]; if (G.kind !== guardKind()) { const k = G.hp / G.maxHp; spawnGolem({ x: G.x, y: G.y }); S.golem.hp = S.golem.maxHp * k; summonPoof(S.golem); return; }   // 전직 직후 바뀜
  G.cd -= dt; G.giant -= dt; G.sp -= dt; G.roar -= dt; G.swing = Math.max(0, (G.swing || 0) - dt);
  const R = guardR(G), mul = (G.giant > 0 ? G.giantMul : 1) * sumPow() * golemPow() * skillDmgMul();
  // 고목 정령: 곁의 소환수·자신이 천천히 아문다
  if (G.kind === 'treant') { for (const s of S.summons) if (Math.hypot(s.x - G.x, s.y - G.y) < C.healR) s.hp = Math.min(s.maxHp, s.hp + C.heal * dt); G.hp = Math.min(G.maxHp, G.hp + C.heal * 0.5 * dt); }
  // 짐승왕: 포효 → 짐승 정령이 빨라짐
  if (G.kind === 'stag' && G.roar <= 0 && S.enemies.length) { G.roar = C.roarCd; let n = 0; for (const s of S.summons) if (s.kind === 'beast') { s.haste = C.roarT; n++; }
    S.fx.push({ type: 'nova', x: G.x, y: G.y, R: 70, color: '#e8c070', t: 0.35, max: 0.35 }); if (n) SND.play('beast'); }
  if (G.dash) { const D = G.dash; D.t -= dt; moveBody(G, Math.cos(D.a) * C.dashSpeed * dt, Math.sin(D.a) * C.dashSpeed * dt, R - 2);
    for (const e of S.enemies) if (e.state !== 'spawn' && !D.hit.has(e) && Math.hypot(e.x - G.x, e.y - G.y) < R + e.r) { D.hit.add(e); applyHit(e, C.dashDmg * mul, D.a, G.els); if (e.kind !== 'boss') e.slow = Math.max(e.slow || 0, 1); }
    if (D.t <= 0) G.dash = null; summonTakeHits(G, R, 0.5); return; }
  if (summonLeash(G, dt)) return;
  const e = sumTarget();
  if (e && G.sp <= 0 && guardSpecial(G, e, mul, false)) G.sp = C.spCd;
  if (e) { const d = Math.hypot(e.x - G.x, e.y - G.y), a = Math.atan2(e.y - G.y, e.x - G.x); G.face = a;
    if (d > e.r + R + (C.reach || 4)) moveBody(G, Math.cos(a) * C.speed * dt, Math.sin(a) * C.speed * dt, R - 2);
    else if (G.cd <= 0) { G.cd = C.cd; G.swing = 0.2;
      if (C.arc) { SND.play('cleave', { el: 'none' }); S.fx.push({ type: 'slash', x: G.x, y: G.y, dir: a, t: 0.2, max: 0.2, range: R + C.reach + 20, arc: C.arc, color: '#7fe0d0' });   // 망령기사: 앞을 넓게 벤다
        for (const o of S.enemies) if (o.state !== 'spawn' && Math.hypot(o.x - G.x, o.y - G.y) < R + C.reach + o.r + 6 && Math.abs(angDiff(Math.atan2(o.y - G.y, o.x - G.x), a)) < C.arc / 2) applyHit(o, C.dmg * mul * (marked(o) ? SUMMON.markMul : 1), a, G.els); }
      else { SND.play('golemPunch'); applyHit(e, C.dmg * mul * (marked(e) ? SUMMON.markMul : 1), a, G.els); }
      if (G.giant > 0) plFire(G, e.x, e.y, a, e); } }
  else { const v = nearV(C.walk, Math.hypot(p.x - G.x, p.y - G.y) - 66); if (v > 0) { const a = Math.atan2(p.y - G.y, p.x - G.x); G.face = a; moveBody(G, Math.cos(a) * v * dt, Math.sin(a) * v * dt, R - 2); } }
  summonTakeHits(G, R, S.golemTaunt > 0 ? 0.5 : 1);
  if (G.hp <= 0) { S.golem = null; S.golemRespawn = Math.max(1.5, C.respawn - (hasRelic('moss') ? 2 : 0));
    if (G.kind === 'wraith') { S.tomb = { x: G.x, y: G.y }; riseFx(G.x, G.y); }   // 망령기사는 묘비로 돌아가 다시 일어난다
    else S.fx.push({ type: 'nova', x: G.x, y: G.y, R: 40, color: '#888', t: 0.3, max: 0.3 }); }
}

// ---------- 계약 소환수 ----------
function addSummon(kind, els, mul, pos, extra) {
  const C = SUMMON.kinds[kind], cap = summonCap(); let cost = extra && extra.cost != null ? extra.cost : C.cost ?? 1;
  if (cost > cap) cost = cap;   // v8.7b 칸이 모자라면(Lv1~4의 섞인 소환수) 칸을 전부 차지하고 나온다
  while (capUsed() + cost > cap) { const i = S.summons.findIndex(s => (s.cost ?? 1) > 0); if (i < 0) break; const o = S.summons.splice(i, 1)[0]; S.fx.push({ type: 'nova', x: o.x, y: o.y, R: 24, color: '#c8a0c0', t: 0.25, max: 0.25 }); S.capFlash = S.t; }   // v8.9 칸이 넘쳐 돌아갔다: HUD 칸이 번쩍인다
  const slot = [0, 1, 2, 3, 4, 5, 6, 7, 8].find(i => !S.summons.some(s => s.slot === i)) ?? 0, at = pos || summonSpot(slot + 1);
  const s = Object.assign({ kind, x: at.x, y: at.y, hp: C.hp * tierMul('hp'), maxHp: C.hp * tierMul('hp'), cd: 0, els, mul: mul * sumPow() * unitK() * ((C.cost ?? 1) >= 2 ? bigPact() : 1), slot, t: 1, cost, face: S.p.face, pl: FUSE, plN: 0 }, extra || {});
  S.summons.push(s); if (!extra || !extra.raised) summonPoof(s); return s;
}
// 스킬: 정령 부르기 / 짐승 정령 / 골렘 주먹(수호수 명령) — skills.js fireShape가 부른다
// v8.7 정령 부르기: 칸이 차 있으면 같은 정령을 새로 다지고(체력 채움), 부를 때마다 모든 정령이 곧바로 세 발씩 쏜다(누른 게 보이게)
function castSummonSprite(els, mul) {
  const kind = isNecro() ? 'soul' : 'wisp', mine = S.summons.filter(o => o.kind === kind && !o.named);
  let s = null;
  if (capUsed() + 1 > summonCap() && mine.length) { s = mine[0]; Object.assign(s, { hp: s.maxHp, els, mul: mul * sumPow() * unitK() }); S.summons.push(S.summons.splice(S.summons.indexOf(s), 1)[0]); summonPoof(s); }
  else s = addSummon(kind, els, mul);
  if (!s) return;
  const C = SUMMON.kinds[kind], e = sumTarget() || nearest(600), base = e ? null : aimDir();
  for (const o of S.summons.filter(o => o.kind === kind)) { const a0 = e ? Math.atan2(e.y - o.y, e.x - o.x) : base;
    [-0.18, 0, 0.18].forEach((da, i) => vq(i * 0.09, () => { const a = a0 + da; S.pshots.push({ x: o.x, y: o.y, vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, r: 5, dmg: C.dmg * o.mul * SUMMON.volley, els: o.els, life: 0.9, pierce: false, hit: new Set(), dir: a, summon: true }); }));
    o.cd = C.cd; o.face = a0; }
  SND.play('spiritShot', { el: els[0] || 'none', n: 3 });
}
function castSummonCharge(els, mul, dmg, dir) {
  const p = S.p;
  if (isNecro()) {   // 해골 창병: 앞쪽 땅에서 일어나 바로 찌른다
    let x = p.x + Math.cos(dir) * 50, y = p.y + Math.sin(dir) * 50; if (hitsWall(x, y, 12)) { x = p.x; y = p.y; }
    const s = addSummon('skel', els, mul, { x, y }, { raised: true }); if (s) { s.raised = false; riseFx(x, y); }
    for (const e of S.enemies) if (e.state !== 'spawn' && Math.hypot(e.x - x, e.y - y) < 60 * areaMul() + e.r) applyHit(e, dmg * 0.6 * sumPow(), dir, els);
    return; }
  S.pshots.push({ x: p.x, y: p.y, vx: Math.cos(dir) * 600, vy: Math.sin(dir) * 600, r: 15, dmg: dmg * sumPow(), els, life: 0.4, pierce: true, hit: new Set(), dir, beast: true, summon: true, pl: FUSE, keepLook: true,
    onEnd: (x, y) => { addSummon('beast', els, mul, hitsWall(x, y, 12) ? null : { x, y }); } });
}
function castSummonFist(els, mul, dmg, dir, r) {
  if (!S.golem) { spawnGolem(); summonPoof(S.golem); S.golemRespawn = 0; }
  const G = S.golem, e = sumTarget() || nearestFrom(G.x, G.y, 500), m = sumPow() * golemPow() * skillDmgMul();
  G.hp = Math.min(G.maxHp, G.hp + G.maxHp * SUMMON.fistHeal); G.els = els; if (!e) summonPoof(G);   // 노릴 적이 없어도 누른 게 보이게
  if (G.kind === 'wraith') { if (e) guardSpecial(G, e, m, true); return; }
  if (G.kind === 'stag' && e) { guardSpecial(G, e, m, true); for (const s of S.summons) if (s.kind === 'beast') s.haste = SUMMON.guard.stag.roarT; }
  if (G.kind === 'treant' && e) guardSpecial(G, e, m, true);
  if (G.kind === 'fortress' && e) { guardSpecial(G, e, m * 1.3, true); return; }
  const x = e ? e.x : G.x + Math.cos(dir) * 90, y = e ? e.y : G.y + Math.sin(dir) * 90;
  S.fx.push({ type: 'zap', x: G.x, y: G.y, x2: x, y2: y, t: 0.15, max: 0.15 });
  S.runes.push({ x, y, t: 0.35, max: 0.35, r: r * areaMul(), dmg: dmg * sumPow() * golemPow(), els, fist: true, pl: FUSE });
}
// 네크로맨서: 쓰러진 적이 해골로 일어난다(빈 칸이 있을 때, 처형한 적은 칸을 비워서라도)
const RAISE_OF = { shooter: 'skelArcher', brute: 'skelBrute' };
function necroRaise(e) {
  if (!isNecro() || !e || e.kind === 'boss' || e.kind === 'illusion' || e.kind === 'eye' || e.kind === 'furnace') return;
  const kind = RAISE_OF[e.kind] || 'skel', C = SUMMON.kinds[kind], forced = e.doomed > 0;
  if (capUsed() + (C.cost ?? 1) > summonCap()) { if (!forced) return; const i = S.summons.findIndex(s => s.raised); if (i >= 0) S.summons.splice(i, 1); }
  if (hitsWall(e.x, e.y, 10)) return;
  const s = addSummon(kind, [sub() ? sub().el : 'death'], skillDmgMul(), { x: e.x, y: e.y }, { raised: true, life: SUMMON.raiseLife, cost: 0 });
  if (s) { riseFx(e.x, e.y); s.cd = 0.6; }
}
function updateSummons(dt) {
  const p = S.p; S.dtNow = dt;
  if (PROG.job !== 'summoner') { S.summons = []; return; }
  for (const r of S.rises || []) r.t -= dt; if (S.rises) S.rises = S.rises.filter(r => r.t > 0);
  for (const s of S.summons) {
    const C = SUMMON.kinds[s.kind]; s.cd -= dt; s.haste = Math.max(0, (s.haste || 0) - dt); s.bite = Math.max(0, (s.bite || 0) - dt);
    if (s.life != null) { s.life -= dt; if (s.life <= 0) { s.t = 0; crumble(s); continue; } }
    if (summonLeash(s, dt)) continue;
    const e = sumTarget(), R = C.R, hs = s.haste > 0 ? 1.35 : 1;
    if (FUSED_NAME[s.kind] && fusedTick(s, C, e, dt)) { summonTakeHits(s, R); if (s.hp <= 0) s.t = 0; continue; }
    if (C.hover) {   // 정령·혼불: 소환사 곁을 맴돌며 쏜다
      s.a = (s.a ?? s.slot * 2) + dt * 1.6; const hx = p.x + Math.cos(s.a) * 46, hy = p.y - 20 + Math.sin(s.a) * 30;
      const dx = hx - s.x, dy = hy - s.y, dd = Math.hypot(dx, dy); if (dd > 0.05) moveBody(s, dx / dd * Math.min(dd, C.speed * dt), dy / dd * Math.min(dd, C.speed * dt), 6);
    } else if (C.range) {   // 해골 궁수: 소환사 뒤쪽에 서서 쏜다
      const b = (p.face || 0) + Math.PI + (s.slot % 2 ? 0.6 : -0.6), hx = p.x + Math.cos(b) * 60, hy = p.y + Math.sin(b) * 40, dd = Math.hypot(hx - s.x, hy - s.y);
      const v = nearV(C.speed, dd - 12); if (v > 0) { const a = Math.atan2(hy - s.y, hx - s.x); if (dd > 24) s.face = a; moveBody(s, Math.cos(a) * v * dt, Math.sin(a) * v * dt, R - 2); }
    }
    if (C.range) { if (e && s.cd <= 0 && Math.hypot(e.x - s.x, e.y - s.y) < C.range) { const a = Math.atan2(e.y - s.y, e.x - s.x); s.face = a; SND.play(C.hover ? 'spiritShot' : 'launch', { el: 'none', n: 1 });
        S.pshots.push({ x: s.x, y: s.y - (C.hover ? 0 : 8), vx: Math.cos(a) * (C.beam ? 900 : 480), vy: Math.sin(a) * (C.beam ? 900 : 480), r: C.beam ? 8 : C.hover ? 5 : 4, dmg: C.dmg * s.mul, els: s.els, life: C.beam ? 0.5 : 0.9, pierce: !!C.beam, hit: new Set(), dir: a, summon: true, pl: s.pl && s.plN < 3 ? (s.plN++, s.pl) : null }); s.cd = C.cd; } }
    else {   // 짐승 정령·해골: 달려가 문다/찌른다. 적이 없으면 곁으로
      if (e) { const d = Math.hypot(e.x - s.x, e.y - s.y), a = Math.atan2(e.y - s.y, e.x - s.x); s.face = a;
        if (d > e.r + R + (C.reach || 2)) moveBody(s, Math.cos(a) * C.speed * hs * dt, Math.sin(a) * C.speed * hs * dt, R - 2);
        else if (s.cd <= 0) { applyHit(e, C.dmg * s.mul * (marked(e) ? SUMMON.markMul : 1), a, s.els); plFire(s, e.x, e.y, a, e); s.cd = C.cd / hs; s.bite = 0.15; SND.play(s.kind === 'beast' ? 'bite' : 'swingLight'); } }
      else { const d = Math.hypot(p.x - s.x, p.y - s.y); const v = nearV(C.speed * 0.8, d - 56); if (v > 0) { const a = Math.atan2(p.y - s.y, p.x - s.x); s.face = a; moveBody(s, Math.cos(a) * v * dt, Math.sin(a) * v * dt, R - 2); } }
    }
    summonTakeHits(s, R);
    if (s.hp <= 0) { s.t = 0; if (s.named) { summonPoof(s); S.namedAt = S.t; } else if (s.raised || C.undead) crumble(s); else S.fx.push({ type: 'nova', x: s.x, y: s.y, R: 26, color: '#c8a0c0', t: 0.3, max: 0.3 }); }
  }
  S.summons = S.summons.filter(s => s.t > 0);
}
function crumble(s) {   // 해골이 부서짐. 역병의사는 그 자리에 역병이 퍼진다
  S.fx.push({ type: 'nova', x: s.x, y: s.y, R: 24, color: '#9fb8b0', t: 0.3, max: 0.3 });
  if (mix() && mix()[2] === '역병의사') burst(s.x, s.y, 80, 14 * skillDmgMul(), [sub().el]);
}
// 사령기사(네크로+흑기사): 망령기사가 하나 더(칸 안 씀)
function wraithTwin() {
  if (!isNecro() || !mix() || mix()[2] !== '사령기사') { S.summons = S.summons.filter(s => s.kind !== 'wraith2'); return; }
  if (S.summons.some(s => s.kind === 'wraith2')) { S.twinAt = S.t; return; }
  if (S.t - (S.twinAt ?? -99) > SUMMON.twinBack) { const s = addSummon('wraith2', [sub().el], skillDmgMul(), null, { raised: true }); if (s) riseFx(s.x, s.y); }
}
const _updSum = updateSummons;
updateSummons = function (dt) { if (PROG.job === 'summoner' && S.mode === 'dungeon') wraithTwin(); _updSum(dt); };

// =====================================================================
// v8.6 소환수 섞기 · 망자 군단 · 궁극기 합신/장송 행진 · 진명 이름 붙인 소환수
// =====================================================================
// ---------- 소환수 섞기: 공방에서 ①②에 소환 기술 둘을 이으면 섞인 소환수(2칸)를 부른다 ----------
const SUM_SHAPES = ['sprite', 'charge', 'fist'];
const FUSED = { 'sprite+sprite': 'bigwisp', 'charge+charge': 'alpha', 'charge+sprite': 'griffin', 'fist+sprite': 'ward', 'charge+fist': 'boar', 'fist+fist': 'twin' };
const FUSED_NAME = { bigwisp: ['큰 정령', '큰 혼불'], alpha: ['무리 우두머리', '해골 백부장'], griffin: ['날개 짐승', '뼈 날개'], ward: ['수호석', '묘비 수호석'], boar: ['바위 멧돼지', '뼈 멧돼지'], twin: ['쌍둥이 골렘', '망령 방패병'] };
const FUSED_DESC = { bigwisp: '꿰뚫는 빛줄기를 멀리 쏜다. 느리지만 줄지어 선 적을 한꺼번에 뚫는다', alpha: '앞장서 물어뜯고, 곁의 짐승·해골을 빠르게 한다',
  griffin: '날아다니며 쏘다가, 틈틈이 내리꽂혀 문다', ward: '소환사 곁을 떠다니며 날아오는 적 탄을 부순다', boar: '들이받아 적을 넘어뜨리고, 틈틈이 길게 돌진한다', twin: '골렘 하나가 더 곁에 선다. 막고 친다' };
const fusedOf = s => { if (PROG.job !== 'summoner' || !s || s[2] || !s[3] || s[3][0] !== 's') return null; const a = s[0], b = s[3].slice(2);
  if (!SUM_SHAPES.includes(a) || !SUM_SHAPES.includes(b)) return null; return FUSED[[a, b].sort().join('+')] || null; };
const fusedName = k => FUSED_NAME[k][isNecro() ? 1 : 0];
const _slotName = slotName; slotName = s => { const k = fusedOf(s); return k ? fusedName(k) : _slotName(s); };
const _fuseDesc = fuseDesc; fuseDesc = function (s) { const k = fusedOf(s); if (!k) return _fuseDesc(s); const n = fusedName(k); return `섞인 소환수 「${n}」${vjosa(n, '을', '를').slice(n.length)} 부른다(2칸). ${FUSED_DESC[k]}`; };
const _castSkill = castSkill;
castSkill = function (i) {
  const p = S.p, s = LOADOUT.skills[i], k = fusedOf(s);
  if (!k) return _castSkill(i);
  if (S.skillCd[i] > 0 || p.casting > 0 || p.lunge || p.leap || S.colossus || S.march) return;
  S.skillCd[i] = slotCd(s); FUSE = null;
  const n = addSummon(k, [s[1]], skillDmgMul()); if (n) { n.cd = 0; SND.play('summon'); }
};
function fusedTick(s, C, e, dt) {   // 섞인 소환수만의 특기. true면 평소 행동을 건너뛴다
  const p = S.p;
  if (s.kind === 'alpha') { for (const o of S.summons) if (o !== s && (o.kind === 'beast' || o.kind === 'skel' || o.raised) && Math.hypot(o.x - s.x, o.y - s.y) < 150) o.haste = Math.max(o.haste || 0, 0.3); }
  if (s.kind === 'ward') {   // 수호석: 소환사 곁을 돌며 날아오는 탄을 부순다
    s.a = (s.a ?? 0) + dt * 2.4; const hx = p.x + Math.cos(s.a) * 34, hy = p.y - 16 + Math.sin(s.a) * 22; s.x += (hx - s.x) * Math.min(1, dt * 8); s.y += (hy - s.y) * Math.min(1, dt * 8);
    if (s.cd <= 0) for (const b of S.shots) if (!b.dead && Math.hypot(b.x - p.x, b.y - p.y) < 80) { b.dead = true; s.cd = C.cd; S.fx.push({ type: 'nova', x: b.x, y: b.y, R: 22, color: '#d8d0ff', t: 0.2, max: 0.2 }); SND.play('block'); break; }
    return true; }
  if ((s.kind === 'boar' || s.kind === 'griffin') && e) { s.sp = (s.sp ?? 2) - dt;   // 멧돼지 돌진 / 날개 짐승 내리꽂기
    if (s.dash) { const D = s.dash; D.t -= dt; moveBody(s, Math.cos(D.a) * 520 * dt, Math.sin(D.a) * 520 * dt, C.R - 2);
      for (const o of S.enemies) if (o.state !== 'spawn' && !D.hit.has(o) && Math.hypot(o.x - s.x, o.y - s.y) < C.R + o.r) { D.hit.add(o); applyHit(o, C.dashDmg * s.mul, D.a, s.els); if (o.kind !== 'boss') o.slow = Math.max(o.slow || 0, 1.2); }
      if (D.t <= 0) s.dash = null; return true; }
    if (s.sp <= 0 && Math.hypot(e.x - s.x, e.y - s.y) > 60) { s.sp = C.spCd; s.dash = { a: Math.atan2(e.y - s.y, e.x - s.x), t: 0.3, hit: new Set() }; SND.play('beast'); return true; } }
  return false;
}

// ---------- 망자 군단: 일어난 해골은 계약 칸과 따로 센다(군단 칸 = 2 + 계약 칸×2), 60초, 방을 옮겨도 따라온다 ----------
const legionCap = () => isNecro() ? 2 + summonCap() * 2 : 0;
const legionN = () => S.summons.filter(s => s.raised && s.kind !== 'wraith2' && !s.named).length;
necroRaise = function (e) {
  if (!isNecro() || !e || e.kind === 'boss' || e.kind === 'illusion' || e.kind === 'eye' || e.kind === 'furnace') return;
  const kind = RAISE_OF[e.kind] || 'skel', forced = e.doomed > 0;
  if (legionN() >= legionCap()) { if (!forced) return; const i = S.summons.findIndex(s => s.raised && s.kind !== 'wraith2' && !s.named); if (i >= 0) { crumble(S.summons[i]); S.summons.splice(i, 1); } }
  if (hitsWall(e.x, e.y, 10)) return;
  const s = addSummon(kind, [sub() ? sub().el : 'death'], skillDmgMul() * SUMMON.legionMul, { x: e.x, y: e.y }, { raised: true, life: SUMMON.raiseLife, cost: 0 });
  if (s) { riseFx(e.x, e.y); s.cd = 0.6; }
};

// ---------- 진명: 이름 붙인 소환수(칸 안 씀, 크고 강함, 쓰러지면 물러났다가 돌아온다) ----------
const NAMED_OPTS = () => isNecro() ? ['soul', 'skel', 'bigwisp', 'alpha', 'griffin', 'ward', 'boar', 'twin'] : ['wisp', 'beast', 'bigwisp', 'alpha', 'griffin', 'ward', 'boar', 'twin'];
const kindName = k => FUSED_NAME[k] ? fusedName(k) : { wisp: '정령', beast: '짐승 정령', soul: '혼불', skel: '해골 창병' }[k] || k;
const namedKind = () => { const k = (PROG.named || {}).summoner; return NAMED_OPTS().includes(k) ? k : NAMED_OPTS()[1]; };
function namedTick() {
  const want = PROG.job === 'summoner' && trueOn() && S.mode === 'dungeon';
  const cur = S.summons.find(s => s.named);
  if (!want || (cur && cur.kind !== namedKind())) { if (cur) S.summons.splice(S.summons.indexOf(cur), 1); if (!want) return; }
  if (S.summons.some(s => s.named)) { S.namedAt = S.t; return; }
  if (S.t - (S.namedAt ?? -99) > SUMMON.namedBack) { const s = addSummon(namedKind(), [sub().el], skillDmgMul() * SUMMON.namedMul, null, { named: true, cost: 0, big: 1.3 }); if (s) { s.hp = s.maxHp = s.maxHp * 2; } }
}

// ---------- 궁극기: 합신(곁의 소환수가 하나로 합쳐 10초 수호령) / 네크로는 장송 행진 ----------
const ULT_ATK = { sprite: 'beam', charge: 'dash', fist: 'slam', taunt: 'roar', golemUp: 'slam', king: 'beam' };
const _releaseUlt = releaseUlt;
releaseUlt = function () {
  if (PROG.job !== 'summoner') return _releaseUlt();
  const p = S.p, n = S.summons.length + (S.golem ? 1 : 0), pow = ultMulNow() * (1 + SUMMON.hapsinPer * n) * (isSub('necro') ? 1 : 1);
  const atks = LOADOUT.ult.map(m => ULT_ATK[m[2] ? uniqueDef(m[2]).act : m[0]] || 'slam'), els = LOADOUT.ult.map(m => m[1]);
  S.stash = { n }; for (const s of S.summons) summonPoof(s); if (S.golem) summonPoof(S.golem);
  if (isNecro()) { S.march = { t: SUMMON.marchT, cd: 0, dir: aimDir(), n: Math.max(3, n), pow, els, ranks: [] }; SND.play('bell'); return; }
  const d0 = aimDir(); let at = { x: p.x + Math.cos(d0) * 70, y: p.y + Math.sin(d0) * 50 }; if (hitsWall(at.x, at.y, 20)) at = summonSpot(0);
  S.colossus = { x: at.x, y: at.y, t: SUMMON.hapsinT, cd: 0.4, i: 0, n, R: 24 + Math.min(16, n * 2.5), pow, atks, els, face: p.face };
  S.shake = Math.max(S.shake, 8); S.fx.push({ type: 'nova', x: at.x, y: at.y, R: 120, color: '#ff9ad0', t: 0.5, max: 0.5 });
};
const ultHit = (e, d, a, els) => applyHit(e, d * (e.kind === 'boss' ? 0.5 : 1), a, els);   // 궁극기는 보스에게 절반
function updateColossus(dt) {
  const C = S.colossus, p = S.p; if (!C) return;
  C.t -= dt; C.cd -= dt;
  if (C.dash) { const D = C.dash; D.t -= dt; moveBody(C, Math.cos(D.a) * 620 * dt, Math.sin(D.a) * 620 * dt, C.R - 4);
    for (const e of S.enemies) if (e.state !== 'spawn' && !D.hit.has(e) && Math.hypot(e.x - C.x, e.y - C.y) < C.R + e.r) { D.hit.add(e); ultHit(e, 11 * C.pow, D.a, C.els); }
    if (D.t <= 0) C.dash = null; }
  else { const d = Math.hypot(p.x - C.x, p.y - C.y); if (d > 120) { const a = Math.atan2(p.y - C.y, p.x - C.x); moveBody(C, Math.cos(a) * 200 * dt, Math.sin(a) * 200 * dt, C.R - 4); } if (d > SUMMON.tpDist) Object.assign(C, summonSpot(0)); }
  const e = sumTarget() || nearestFrom(C.x, C.y, 420);
  if (e && C.cd <= 0 && !C.dash) { const a = Math.atan2(e.y - C.y, e.x - C.x), k = C.atks[C.i++ % C.atks.length]; C.face = a; C.cd = 1.1; C.swing = 0.3;
    if (k === 'slam') { S.runes.push({ x: e.x, y: e.y, t: 0.4, max: 0.4, r: 110, dmg: 0, els: C.els, fist: true }); vq(0.4, () => { for (const o of S.enemies) if (o.state !== 'spawn' && Math.hypot(o.x - e.x, o.y - e.y) < 110 + o.r) ultHit(o, 14 * C.pow, a, C.els); S.shake = Math.max(S.shake, 9); SND.play('erupt'); }); }
    if (k === 'dash') { C.dash = { a, t: 0.4, hit: new Set() }; SND.play('beast'); }
    if (k === 'beam') { SND.play('launch', { el: 'none', n: 3 }); for (const o of [-0.12, 0, 0.12]) S.pshots.push({ x: C.x, y: C.y - C.R, vx: Math.cos(a + o) * 900, vy: Math.sin(a + o) * 900, r: 12, dmg: 6 * C.pow * (e.kind === 'boss' ? 0.5 : 1), els: C.els, life: 0.6, pierce: true, hit: new Set(), dir: a + o, summon: true }); }
    if (k === 'roar') { S.golemTaunt = Math.max(S.golemTaunt || 0, 2); S.fx.push({ type: 'nova', x: C.x, y: C.y, R: 170, color: '#ffd0a0', t: 0.4, max: 0.4 }); for (const o of S.enemies) if (o.state !== 'spawn' && Math.hypot(o.x - C.x, o.y - C.y) < 170 + o.r) ultHit(o, 8 * C.pow, a, C.els); SND.play('golemRoar'); } }
  C.swing = Math.max(0, (C.swing || 0) - dt);
  if (C.t <= 0) endFusion();
}
function updateMarch(dt) {   // 장송 행진: 망자들이 줄지어 앞으로 나아가며 지나는 길을 벤다
  const M = S.march, p = S.p; if (!M) return;
  M.t -= dt; M.cd -= dt;
  if (M.cd <= 0 && M.t > 1) { M.cd = 0.55; const w = Math.min(7, M.n), a = M.dir, nx = -Math.sin(a), ny = Math.cos(a);
    const t = sumTarget(); if (t) M.dir = Math.atan2(t.y - p.y, t.x - p.x);
    M.ranks.push({ x: p.x - Math.cos(a) * 40, y: p.y - Math.sin(a) * 40, a, w, nx, ny, t: 1.5, hit: new Set() }); SND.play('swingHeavy'); }
  for (const r of M.ranks) { r.t -= dt; r.x += Math.cos(r.a) * 360 * dt; r.y += Math.sin(r.a) * 360 * dt;
    for (const e of S.enemies) if (e.state !== 'spawn' && !r.hit.has(e)) { const dx = e.x - r.x, dy = e.y - r.y, along = dx * Math.cos(r.a) + dy * Math.sin(r.a), side = dx * r.nx + dy * r.ny;
      if (Math.abs(along) < 18 + e.r && Math.abs(side) < r.w * 14 + e.r) { r.hit.add(e); ultHit(e, 12 * M.pow, r.a, M.els); } } }
  M.ranks = M.ranks.filter(r => r.t > 0);
  if (M.t <= 0) endFusion();
}
function endFusion() {   // 합신·행진이 끝나면 소환수가 체력 가득 돌아온다
  S.colossus = null; S.march = null; S.stash = null;
  for (const s of S.summons) { s.hp = s.maxHp; Object.assign(s, summonSpot((s.slot || 0) + 1)); summonPoof(s); }
  if (S.golem) { S.golem.hp = S.golem.maxHp; Object.assign(S.golem, summonSpot(0)); summonPoof(S.golem); }
}

// 업데이트 순서: 합신·행진 중에는 소환수가 그 안에 들어가 있다(움직이지도 맞지도 않음)
const _updGolem = updateGolem;
updateGolem = function (dt) { if (S.colossus || S.march) { S.dtNow = dt; updateColossus(dt); updateMarch(dt); return; } _updGolem(dt); };
const _updSum2 = updateSummons;
updateSummons = function (dt) {
  if (S.colossus || S.march) return;
  if (PROG.job === 'summoner') namedTick();
  _updSum2(dt);
};
