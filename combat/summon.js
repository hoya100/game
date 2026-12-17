// v8.5 소환사: 계약 칸 · 수호수 · 계약 소환수 · 네크로맨서(망자의 군주)
// - 수호수: 칸을 쓰지 않고 늘 곁에 있는 앞잡이. Lv1~4는 골렘, Lv5 전직하면 직업마다 바뀐다.
// - 계약 소환수: 스킬로 부르고 죽을 때까지 남는다. 칸(SUMMON.capByTier)만큼만. 칸이 차면 가장 오래된 것이 돌아간다.
// - 소환수는 소환사 곁의 적만 쫓고, 멀어지거나 벽에 막히면 소환사 곁으로 순간이동한다.
'use strict';
const sumPow = () => PROG.job === 'summoner' && subOf('summoner') ? 1.1 : 1, sumExtra = () => 0;
const isNecro = () => PROG.job === 'summoner' && (subOf('summoner') || {}).id === 'necro';
const guardKind = () => { const u = PROG.job === 'summoner' ? subOf('summoner') : null; return u ? SUMMON.guardOf[u.id] : 'golem'; };
const guardDef = () => SUMMON.guard[guardKind()];
const golemPow = () => T('summoner', 10, 'b') ? SUMMON.rockMul : 1;
const golemMaxHp = () => guardDef().hp * (T('summoner', 10, 'b') ? SUMMON.rockMul : 1) * tierMul('hp');   // 4·5단에 소환수도 함께 단단해진다
// 계약 칸: Lv1 1 / Lv5 2 / Lv10 3 / 별칭 4 / 진명 5 + 단련 군세(Lv10)·군세 Ⅱ(Lv15)
function summonCap() {
  if (PROG.job !== 'summoner') return 0;
  const lv = jobLv('summoner');
  let c = trueOn() ? 5 : aliasOn() ? 4 : lv >= 10 ? 3 : lv >= 5 ? 2 : 1;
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
// 멀어지면(또는 벽에 막혀 못 오면) 소환사 곁으로 순간이동. 소환수마다 쿨다운, 여럿이면 조금씩 엇갈리게
function summonLeash(s, dt) {
  const p = S.p, d = Math.hypot(p.x - s.x, p.y - s.y);
  s.tpCd = Math.max(0, (s.tpCd || 0) - dt);
  s.stuckT = (s.stuckT || 0) + dt; if (s.stuckT > 0.8) { s.stuck = d > SUMMON.stuckDist && (s.lastD || 0) - d < 12; s.lastD = d; s.stuckT = 0; }
  if (!(d > SUMMON.tpDist || s.stuck)) { s.tpWait = 0; return false; }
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
    for (const o of S.enemies) if (o.state !== 'spawn' && Math.hypot(o.x - e.x, o.y - e.y) < C.rootR + o.r) { o.slow = Math.max(o.slow || 0, C.rootT); }
    S.runes.push({ x: e.x, y: e.y, t: 0.3, max: 0.3, r: C.rootR * 0.7, dmg: C.rootDmg * mul, els: G.els, fist: true, root: true }); SND.play('erupt'); return true; }
  if (G.kind === 'fortress') { if (!forced && (d > C.rockRange || d < 70)) return false;   // 어깨의 돌을 던진다
    S.fx.push({ type: 'zap', x: G.x, y: G.y - 20, x2: e.x, y2: e.y, t: 0.18, max: 0.18 });
    S.runes.push({ x: e.x, y: e.y, t: 0.45, max: 0.45, r: C.rockR, dmg: C.rockDmg * mul, els: G.els, fist: true, rock: true }); SND.play('golemPunch'); return true; }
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
  else if (Math.hypot(p.x - G.x, p.y - G.y) > 70) { const a = Math.atan2(p.y - G.y, p.x - G.x); G.face = a; moveBody(G, Math.cos(a) * C.walk * dt, Math.sin(a) * C.walk * dt, R - 2); }
  summonTakeHits(G, R, S.golemTaunt > 0 ? 0.5 : 1);
  if (G.hp <= 0) { S.golem = null; S.golemRespawn = Math.max(1.5, C.respawn - (hasRelic('moss') ? 2 : 0));
    if (G.kind === 'wraith') { S.tomb = { x: G.x, y: G.y }; riseFx(G.x, G.y); }   // 망령기사는 묘비로 돌아가 다시 일어난다
    else S.fx.push({ type: 'nova', x: G.x, y: G.y, R: 40, color: '#888', t: 0.3, max: 0.3 }); }
}

// ---------- 계약 소환수 ----------
function addSummon(kind, els, mul, pos, extra) {
  const C = SUMMON.kinds[kind], cost = C.cost ?? 1, cap = summonCap();
  if (cost > cap) return null;
  while (capUsed() + cost > cap) { const i = S.summons.findIndex(s => (s.cost ?? 1) > 0); if (i < 0) break; const o = S.summons.splice(i, 1)[0]; S.fx.push({ type: 'nova', x: o.x, y: o.y, R: 24, color: '#c8a0c0', t: 0.25, max: 0.25 }); }
  const slot = [0, 1, 2, 3, 4, 5, 6, 7, 8].find(i => !S.summons.some(s => s.slot === i)) ?? 0, at = pos || summonSpot(slot + 1);
  const s = Object.assign({ kind, x: at.x, y: at.y, hp: C.hp * tierMul('hp'), maxHp: C.hp * tierMul('hp'), cd: 0, els, mul: mul * sumPow() * unitK() * bigPact(), slot, t: 1, cost, face: S.p.face, pl: FUSE, plN: 0 }, extra || {});
  S.summons.push(s); if (!extra || !extra.raised) summonPoof(s); return s;
}
// 스킬: 정령 부르기 / 짐승 정령 / 골렘 주먹(수호수 명령) — skills.js fireShape가 부른다
function castSummonSprite(els, mul) { if (isNecro()) { const s = addSummon('soul', els, mul); if (s) s.cd = 0; return; } const w = addSummon('wisp', els, mul); if (w) w.cd = 0; }
function castSummonCharge(els, mul, dmg, dir) {
  const p = S.p;
  if (isNecro()) {   // 해골 창병: 앞쪽 땅에서 일어나 바로 찌른다
    let x = p.x + Math.cos(dir) * 50, y = p.y + Math.sin(dir) * 50; if (hitsWall(x, y, 12)) { x = p.x; y = p.y; }
    const s = addSummon('skel', els, mul, { x, y }, { raised: true }); if (s) { s.raised = false; riseFx(x, y); }
    for (const e of S.enemies) if (e.state !== 'spawn' && Math.hypot(e.x - x, e.y - y) < 60 + e.r) applyHit(e, dmg * 0.6 * sumPow(), dir, els);
    return; }
  S.pshots.push({ x: p.x, y: p.y, vx: Math.cos(dir) * 600, vy: Math.sin(dir) * 600, r: 15, dmg: dmg * sumPow(), els, life: 0.4, pierce: true, hit: new Set(), dir, beast: true, summon: true, pl: FUSE, keepLook: true,
    onEnd: (x, y) => { addSummon('beast', els, mul, hitsWall(x, y, 12) ? null : { x, y }); } });
}
function castSummonFist(els, mul, dmg, dir, r) {
  if (!S.golem) { spawnGolem(); summonPoof(S.golem); S.golemRespawn = 0; }
  const G = S.golem, e = sumTarget() || nearestFrom(G.x, G.y, 500), m = sumPow() * golemPow() * skillDmgMul();
  G.hp = Math.min(G.maxHp, G.hp + G.maxHp * SUMMON.fistHeal); G.els = els;
  if (G.kind === 'wraith') { if (e) guardSpecial(G, e, m, true); return; }
  if (G.kind === 'stag' && e) { guardSpecial(G, e, m, true); for (const s of S.summons) if (s.kind === 'beast') s.haste = SUMMON.guard.stag.roarT; }
  if (G.kind === 'treant' && e) guardSpecial(G, e, m, true);
  if (G.kind === 'fortress' && e) { guardSpecial(G, e, m * 1.3, true); return; }
  const x = e ? e.x : G.x + Math.cos(dir) * 90, y = e ? e.y : G.y + Math.sin(dir) * 90;
  S.fx.push({ type: 'zap', x: G.x, y: G.y, x2: x, y2: y, t: 0.15, max: 0.15 });
  S.runes.push({ x, y, t: 0.35, max: 0.35, r, dmg: dmg * sumPow() * golemPow(), els, fist: true, pl: FUSE });
}
// 네크로맨서: 쓰러진 적이 해골로 일어난다(빈 칸이 있을 때, 처형한 적은 칸을 비워서라도)
const RAISE_OF = { shooter: 'skelArcher', brute: 'skelBrute' };
function necroRaise(e) {
  if (!isNecro() || !e || e.kind === 'boss' || e.kind === 'illusion' || e.kind === 'eye' || e.kind === 'furnace') return;
  const kind = RAISE_OF[e.kind] || 'skel', C = SUMMON.kinds[kind], forced = e.doomed > 0;
  if (capUsed() + (C.cost ?? 1) > summonCap()) { if (!forced) return; const i = S.summons.findIndex(s => s.raised); if (i >= 0) S.summons.splice(i, 1); }
  if (hitsWall(e.x, e.y, 10)) return;
  const s = addSummon(kind, [sub() ? sub().el : 'death'], skillDmgMul(), { x: e.x, y: e.y }, { raised: true, life: SUMMON.raiseLife });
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
    const e = sumTarget(), R = C.R, hs = s.haste > 0 ? 1.5 : 1;
    if (C.hover) {   // 정령·혼불: 소환사 곁을 맴돌며 쏜다
      s.a = (s.a ?? s.slot * 2) + dt * 1.6; const hx = p.x + Math.cos(s.a) * 46, hy = p.y - 20 + Math.sin(s.a) * 30;
      const dx = hx - s.x, dy = hy - s.y, dd = Math.hypot(dx, dy); if (dd > 2) moveBody(s, dx / dd * Math.min(dd, C.speed * dt), dy / dd * Math.min(dd, C.speed * dt), 6);
    } else if (C.range) {   // 해골 궁수: 소환사 뒤쪽에 서서 쏜다
      const b = (p.face || 0) + Math.PI + (s.slot % 2 ? 0.6 : -0.6), hx = p.x + Math.cos(b) * 60, hy = p.y + Math.sin(b) * 40, dd = Math.hypot(hx - s.x, hy - s.y);
      if (dd > 14) { const a = Math.atan2(hy - s.y, hx - s.x); s.face = a; moveBody(s, Math.cos(a) * C.speed * dt, Math.sin(a) * C.speed * dt, R - 2); }
    }
    if (C.range) { if (e && s.cd <= 0 && Math.hypot(e.x - s.x, e.y - s.y) < C.range) { const a = Math.atan2(e.y - s.y, e.x - s.x); s.face = a; SND.play(C.hover ? 'spiritShot' : 'launch', { el: 'none', n: 1 });
        S.pshots.push({ x: s.x, y: s.y - (C.hover ? 0 : 8), vx: Math.cos(a) * 480, vy: Math.sin(a) * 480, r: C.hover ? 5 : 4, dmg: C.dmg * s.mul, els: s.els, life: 0.9, pierce: false, hit: new Set(), dir: a, summon: true, pl: s.pl && s.plN < 3 ? (s.plN++, s.pl) : null }); s.cd = C.cd; } }
    else {   // 짐승 정령·해골: 달려가 문다/찌른다. 적이 없으면 곁으로
      if (e) { const d = Math.hypot(e.x - s.x, e.y - s.y), a = Math.atan2(e.y - s.y, e.x - s.x); s.face = a;
        if (d > e.r + R + (C.reach || 2)) moveBody(s, Math.cos(a) * C.speed * hs * dt, Math.sin(a) * C.speed * hs * dt, R - 2);
        else if (s.cd <= 0) { applyHit(e, C.dmg * s.mul * (marked(e) ? SUMMON.markMul : 1), a, s.els); plFire(s, e.x, e.y, a, e); s.cd = C.cd / hs; s.bite = 0.15; SND.play(s.kind === 'beast' ? 'bite' : 'swingLight'); } }
      else { const d = Math.hypot(p.x - s.x, p.y - s.y); if (d > 60) { const a = Math.atan2(p.y - s.y, p.x - s.x); s.face = a; moveBody(s, Math.cos(a) * C.speed * 0.8 * dt, Math.sin(a) * C.speed * 0.8 * dt, R - 2); } }
    }
    summonTakeHits(s, R);
    if (s.hp <= 0) { s.t = 0; if (s.raised || C.undead) crumble(s); else S.fx.push({ type: 'nova', x: s.x, y: s.y, R: 26, color: '#c8a0c0', t: 0.3, max: 0.3 }); }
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
