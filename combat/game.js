// 전투 시제품 1단계: 동굴 방 1개, 이동, 회피(무적·스태미너), 저스트 회피(시간 느려짐), 적 2종, 궁극기 쿨다운.
'use strict';
const cv = document.getElementById('c'), g = cv.getContext('2d');
const W = ROOM_W * TILE, H = ROOM_H * TILE;
let scale = 1, ox = 0, oy = 0, vw = 0, vh = 0, dpr = 1;
function resize() {
  dpr = Math.min(2, devicePixelRatio || 1); vw = innerWidth; vh = innerHeight;
  cv.width = vw * dpr; cv.height = vh * dpr;
  scale = Math.min(vw / W, vh / H); ox = (vw - W * scale) / 2; oy = (vh - H * scale) / 2;
}
addEventListener('resize', resize); resize();

let MAP = TOWN_MAP, torches = [], spots = [];
function setMap(m) {
  MAP = m; torches = []; spots = [];
  m.forEach((row, y) => [...row].forEach((c, x) => {
    if (c === 'T') torches.push({ x: x * TILE + TILE / 2, y: y * TILE + TILE / 2 + 6 });
    if (SPOTS[c]) spots.push({ ...SPOTS[c], x: x * TILE + TILE / 2, y: y * TILE + TILE / 2 });
  }));
}
const solid = (tx, ty) => { const r = MAP[ty]; if (!r) return true; const c = r[tx]; return c === undefined || (c !== '.' && c !== 'S' && c !== 'W' && c !== 'O'); };
const onSwamp = (x, y) => (MAP[Math.floor(y / TILE)] || '')[Math.floor(x / TILE)] === 'S' || (S.pools || []).some(q => Math.hypot(q.x - x, q.y - y) < q.r);
const hitsWall = (x, y, hw) => solid(Math.floor((x - hw) / TILE), Math.floor((y - hw) / TILE)) || solid(Math.floor((x + hw) / TILE), Math.floor((y - hw) / TILE)) ||
  solid(Math.floor((x - hw) / TILE), Math.floor((y + hw) / TILE)) || solid(Math.floor((x + hw) / TILE), Math.floor((y + hw) / TILE));
function moveBody(o, dx, dy, hw) {   // 축별 이동, 벽에 막히면 그 축만 멈춤. 막혔는지 반환
  let blocked = false;
  if (!hitsWall(o.x + dx, o.y, hw)) o.x += dx; else blocked = true;
  if (!hitsWall(o.x, o.y + dy, hw)) o.y += dy; else blocked = true;
  return blocked;
}

// ---------------- 상태 ----------------
let S;
function reset(mode = 'town', stage = 1) {
  const P = CFG.player;
  setMap(mode === 'town' ? TOWN_MAP : ROOM_MAP);
  S = {
    mode, stage, pools: [], swampT: 0, paused: false, spirits: [], summons: [], runes: [], golem: null, golemRespawn: 0, mark: null, storm: null, totems: [], clone: null, stealth: 0, runXp: 0, runNew: [], runLvUp: 0, skillCd: [0, 0, 0], pshots: [], ultQueue: [], plQueue: [],
    t: 0, timeScale: 1, slowLeft: 0, wave: 0, dead: false, over: null, endT: 0, slams: [], rings: [], hitstop: 0, shake: 0, edge: null, ultPulse: 0,
    p: { x: W / 2, y: H - TILE * 2.5, size: P.size, hp: maxHp(), maxHp: maxHp(),  face: -Math.PI / 2, stamina: CFG.dodge.staminaMax,
         dodgeCd: 0, dodging: 0, dodgeAge: 9, dodgeDir: 0, justUsed: false, invuln: 0, hurt: 0, atkCd: 0, empower: false, casting: 0 },
    ultCd: CFG.ult.cooldown,
    enemies: [], shots: [], fx: [], texts: [], trails: [],
    stats: { just: 0, dodges: 0, kills: 0, hits: 0, ults: 0 },
  };
  if (mode === 'dungeon') { sanitizeLoadout(); startRunJob(); S.potions = CFG.potion.max; S.checkpoint = null; enterRoom(0); }
}
function enterRoom(i) {   // 방 옮기기: 숙련·체력·쿨은 그대로, 방 안 것만 새로
  const R = DUNGEONS[S.stage][i]; S.room = i; setMap(R.map); spots.forEach(s => { if (s.id === 'gate') { s.name = '다음 방'; s.act = '나아가기'; } }); S.roomWaves = R.waves || []; S.wave = 0; S.bossSpawned = false; S.cleared = !!R.rest;
  Object.assign(S, { enemies: [], shots: [], pshots: [], runes: [], summons: [], spirits: [], plQueue: [], ultQueue: [], slams: [], rings: [], fx: [], trails: [], mark: null, clone: null, king: null, pools: [] });
  const p = S.p; p.x = W / 2; p.y = H - TILE * 2.5; p.lunge = null; p.leap = null; if (S.golem) { S.golem.x = p.x + 40; S.golem.y = p.y; }
  stageEnter(R);
  if (R.boss) { S.bossSpawned = true; if (S.stage >= 3) spawnBossN(S.stage); else if (S.stage === 2) spawnBoss2(); else spawnBoss(); } else if (!R.rest) nextWave();
}
function afterEnd() {   // 끝 화면 다음: 화톳불에서 쉬었으면 거기서 다시, 아니면 마을로
  if (S.over === 'dead' && S.checkpoint != null) { const p = S.p; Object.assign(S, { dead: false, over: null, endT: 0 }); p.hp = p.maxHp; p.hurt = 0; p.invuln = 1; S.potions = CFG.potion.max; enterRoom(S.checkpoint); }
  else reset('town');
}
function endLines() {   // 끝 화면에 숙련 결과
  const out = S.over === 'won' ? ['이름을 삼켰다'] : [];
  out.push(`${jobTitle()} 숙련 +${S.runXp}` + (S.runLvUp ? `  ·  Lv ${S.runLvUp}` : ''));
  if (S.runNew.length) out.push('새로 얻음: ' + S.runNew.join(', '));
  if (S.over === 'dead' && S.checkpoint != null) out.push('화톳불에서 다시 일어난다');
  return out;
}
function nearSpot() {
  if (S.mode !== 'town' && !S.cleared) return null;
  return spots.find(s => Math.hypot(s.x - S.p.x, s.y - S.p.y) < 85) || null;
}
function useSpot() {
  const s = nearSpot(); if (!s || s.locked || (S.mode === 'dungeon' && !S.cleared)) return;
  if (s.id === 'forge') { if (!PROG.job) openShrine(true); else openLoadout(); }
  if (s.id === 'shrine') openShrine();
  if (s.id === 'gate') { if (S.mode === 'town') openStageSelect(); else enterRoom(S.room + 1); }
  if (s.id === 'fire') { const p = S.p; p.hp = p.maxHp; S.potions = CFG.potion.max; S.checkpoint = S.room; S.fx.push({ type: 'nova', x: s.x, y: s.y, R: 120, color: '#ffb060', t: 0.6, max: 0.6 }); }
}
function nextWave() {
  if (S.bossSpawned) { S.over = 'won'; S.dead = true; return; }
  if (S.wave >= S.roomWaves.length) { S.cleared = true; return; }   // 방을 비움: 문이 열린다
  const list = S.roomWaves[S.wave]; S.wave++;
  list.forEach((kind, i) => {
    let x, y, n = 0;
    do { x = TILE * (2 + Math.random() * (ROOM_W - 4)); y = TILE * (2 + Math.random() * (ROOM_H - 4)); n++; }
    while ((hitsWall(x, y, 20) || Math.hypot(x - S.p.x, y - S.p.y) < 280) && n < 80);
    spawnEnemy(kind, x, y, 0.7 + i * 0.25);
  });
}
function spawnEnemy(kind, x, y, delay) {
  const c = CFG.enemies[kind], hp = Math.round(c.hp * STAGE_HP(S.stage || 1)), e = { kind, x, y, r: c.r, hp, maxHp: hp, state: 'spawn', timer: delay, aim: 0, vx: 0, vy: 0, flash: 0, strafe: Math.random() < 0.5 ? 1 : -1, hitDone: false };
  S.enemies.push(e); return e;
}
const isCh = e => e.kind === 'charger' || e.kind === 'corpse';   // 돌진형 움직임(시체는 짧게 덮침)
// 시체: 독 늪 위에서 쓰러지면(불에 타는 중이 아니면) 그 자리에서 다시 일어난다. 반환 true = 되살아남(숙련 없음)
function corpseRevive(e) {
  if (e.kind !== 'corpse' || e.onFire > 0 || !onSwamp(e.x, e.y)) return false;
  const n = spawnEnemy('corpse', e.x, e.y, CFG.enemies.corpse.revive); n.risen = true; return true;
}
// 묘비: 가만히 서서 몇 초마다 시체를 일으킨다
function updateTomb(t, dt) {
  const c = CFG.enemies.tomb; t.raiseT = (t.raiseT ?? c.raise * 0.5) - dt;
  if (t.raiseT <= 0) { t.raiseT = c.raise;
    if (S.enemies.filter(e => e.kind === 'corpse').length < c.maxCorpse) { const a = Math.random() * 6.28; spawnEnemy('corpse', t.x + Math.cos(a) * 40, t.y + 30, 0.9); } }
}

// ---------------- 입력 ----------------
const keys = {}, stick = { id: null, sx: 0, sy: 0, dx: 0, dy: 0 };
addEventListener('keydown', e => {
  keys[e.code] = true;
  if (e.code === 'Space' || e.code === 'KeyK') press('dodge');
  if (e.code === 'KeyJ') press('attack');
  if (e.code === 'KeyL') press('ult');
  if (e.code === 'KeyU') press('skill0'); if (e.code === 'KeyI') press('skill1'); if (e.code === 'KeyO') press('skill2');
  if (S.dead && S.endT > 2.4 && e.code === 'Enter') afterEnd();
});
addEventListener('keyup', e => { keys[e.code] = false; });
function buttons() {   // 화면 좌표(CSS px)
  const r = Math.max(34, Math.min(vw, vh) * 0.1);
  if (S && S.mode === 'town') {   // 마을: 회피 + 가까운 곳에 들어가기 버튼만
    const sp = nearSpot(), out = [{ id: 'dodge', x: vw - r * 4.0, y: vh - r * 1.2, r: r * 0.95, label: '회피' }];
    if (sp) out.push({ id: 'act', x: vw - r * 1.5, y: vh - r * 1.5, r: r * 1.1, label: sp.act, locked: sp.locked });
    return out;
  }
  const sp = S && S.mode === 'dungeon' && nearSpot();
  return [
    sp ? { id: 'act', x: vw - r * 1.5, y: vh - r * 1.5, r: r * 1.1, label: sp.act } :
    { id: 'attack', x: vw - r * 1.5, y: vh - r * 1.5, r: r * 1.1, label: '공격' },
    { id: 'dodge', x: vw - r * 4.0, y: vh - r * 1.2, r: r * 0.95, label: '회피' },
    { id: 'ult', x: vw - r * 1.3, y: vh - r * 5.6, r: r * 0.9, label: '궁극기' },
    { id: 'skill0', x: vw - r * 5.4, y: vh - r * 2.9, r: r * 0.75, slot: 0 },
    { id: 'skill1', x: vw - r * 3.9, y: vh - r * 3.6, r: r * 0.75, slot: 1 },
    { id: 'skill2', x: vw - r * 2.6, y: vh - r * 4.4, r: r * 0.75, slot: 2 },
    { id: 'potion', x: vw - r * 6.2, y: vh - r * 1.0, r: r * 0.6, label: '약 ' + (S ? S.potions : 0) },
  ];
}
cv.addEventListener('pointerdown', e => {
  e.preventDefault();
  if (S.paused) return;
  if (S.dead) { if (S.endT > 2.4) afterEnd(); return; }
  const b = buttons().find(b => Math.hypot(e.clientX - b.x, e.clientY - b.y) < b.r * 1.15);
  if (b) { press(b.id); return; }
  if (e.clientX < vw * 0.5 && stick.id === null) { stick.id = e.pointerId; stick.sx = e.clientX; stick.sy = e.clientY; stick.dx = stick.dy = 0; }
});
cv.addEventListener('pointermove', e => {
  if (e.pointerId !== stick.id) return;
  let dx = e.clientX - stick.sx, dy = e.clientY - stick.sy; const m = Math.hypot(dx, dy), max = 50;
  if (m > max) { dx *= max / m; dy *= max / m; }
  stick.dx = dx / max; stick.dy = dy / max;
});
const endStick = e => { if (e.pointerId === stick.id) { stick.id = null; stick.dx = stick.dy = 0; } };
cv.addEventListener('pointerup', endStick); cv.addEventListener('pointercancel', endStick);
function moveInput() {
  let x = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
  let y = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
  if (!x && !y) { x = stick.dx; y = stick.dy; if (Math.hypot(x, y) < 0.2) x = y = 0; }
  const m = Math.hypot(x, y); return m > 1 ? { x: x / m, y: y / m } : { x, y };
}

// ---------------- 행동 ----------------
function press(id) {
  if (!S || S.dead || S.paused) return;
  if (id === 'act' || (id === 'attack' && (S.mode === 'town' || nearSpot()))) { useSpot(); return; }
  if (id === 'potion') { const p = S.p; if (S.potions > 0 && !(p.drink > 0) && p.hp < p.maxHp) { S.potions--; p.drink = CFG.potion.time; } return; }
  if (S.mode === 'town' && id !== 'dodge') return;
  if (id.startsWith('skill')) { if (!(S.p.silenced > 0)) castSkill(+id.slice(5)); return; }   // 침묵 중엔 스킬 못 씀
  const p = S.p;
  if (id === 'dodge') {
    if (p.dodgeCd > 0 || p.stamina < 1 || p.casting > 0 || p.lunge) return;
    const m = moveInput();
    p.dodgeDir = (m.x || m.y) ? Math.atan2(m.y, m.x) : p.face;
    p.stamina -= 1; p.dodgeCd = CFG.dodge.cooldown; p.dodging = CFG.dodge.time; p.invuln = CFG.dodge.iframe * iframeMul();
    p.dodgeAge = 0; p.justUsed = false; S.stats.dodges++;
    if (threatSoon(justWin())) justDodge();
  } else if (id === 'attack') {
    if (p.atkCd > 0 || p.casting > 0) return;
    const A = curJob().attack;   // 직업마다 기본 공격이 다름
    p.atkCd = A.cd * atkCdMul();
    const tgt = nearest(A.kind === 'ranged' ? 600 : A.range + 60); if (tgt) p.face = Math.atan2(tgt.y - p.y, tgt.x - p.x);
    const power = p.empower; p.empower = false;
    let dmg = A.dmg * (power ? nextHitMul() : 1) * atkDmgMul() * subDmgMul();
    if (Math.random() < critChance(A)) dmg *= 2;
    if (p.ambush) { dmg *= 3; p.ambush = false; S.stealth = 0; }   // 은신 중 첫 공격
    if (A.kind === 'command') { commandShot(A, dmg); return; }
    if (A.kind === 'ranged') {
      const c = rangedCount(), sp = A.speed * rangedMul();
      for (let i = 0; i < c; i++) { const a = p.face + (i - (c - 1) / 2) * 0.12;
        S.pshots.push({ x: p.x, y: p.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: power ? 9 : 6, dmg, els: [], life: 1.1 * rangedMul(), pierce: false, hit: new Set(), dir: a }); }
      return;
    }
    S.fx.push({ type: 'slash', x: p.x, y: p.y, dir: p.face, t: 0.15, max: 0.15, power, range: A.range, arc: A.arc });
    cloneAttack(A, dmg);
    let hit = false;
    for (const e of S.enemies) {
      if (e.state === 'spawn') continue;
      const d = Math.hypot(e.x - p.x, e.y - p.y), a = Math.abs(angDiff(Math.atan2(e.y - p.y, e.x - p.x), p.face));
      if (d < A.range + e.r && (a < A.arc / 2 || d < e.r + p.size / 2 + 4)) { damage(e, dmg, p.face, power ? 1.8 : 1); hit = true; }
    }
    if (hit) { S.hitstop = CFG.feel.hitStop * (power ? 1.6 : 1); S.shake = Math.max(S.shake, CFG.feel.shakeHit * (power ? 1.8 : 1)); }
  } else if (id === 'ult') {
    if (S.ultCd > 0 || p.casting > 0) return;
    S.ultCd = CFG.ult.cooldown; p.casting = p.castMax = ultCast(); S.stats.ults++;
  }
}
function justDodge() {
  const p = S.p; if (p.justUsed) return;
  p.justUsed = true; S.stats.just++;
  S.slowLeft = CFG.just.slowTime; p.empower = true;
  S.ultCd = Math.max(0, S.ultCd - ultCut() - (awk('justUlt') ? AWAKEN.justUlt.cut : 0));
  if (awk('justHeal')) p.hp = Math.min(p.maxHp, p.hp + AWAKEN.justHeal.heal);
  if (awk('justBurst')) burst(p.x, p.y, AWAKEN.justBurst.r, AWAKEN.justBurst.dmg * skillDmgMul(), [sub().el]);
  p.invuln = Math.max(p.invuln, CFG.dodge.iframe + 0.1);
  // 글자 대신: 주인공에서 퍼지는 고리 + 화면 가장자리 금빛 + 궁극기 버튼 반짝임
  S.fx.push({ type: 'ring', x: p.x, y: p.y, t: 0.45, max: 0.45 });
  S.edge = { kind: 'just', t: 0.45, max: 0.45 }; S.ultPulse = 0.6;
}
// 회피를 누른 순간, win초 안에 맞을 공격이 있었나 (가만히 있었다고 가정하고 예측)
function threatSoon(win) {
  const p = S.p, rad = p.size / 2 + 6, step = 1 / 120;
  const hitPath = (x, y, vx, vy, r, delay) => {
    for (let t = delay; t <= win + 1e-6; t += step) if (Math.hypot(x + vx * (t - delay) - p.x, y + vy * (t - delay) - p.y) < r + rad) return true;
    return false;
  };
  for (const b of S.shots) if (hitPath(b.x, b.y, b.vx, b.vy, b.r, 0)) return true;
  for (const s of S.slams) if (s.t <= win && Math.hypot(s.x - p.x, s.y - p.y) < s.r + rad) return true;
  for (const h of S.rings) { const d = Math.hypot(h.x - p.x, h.y - p.y); for (let t = 0; t <= win; t += step) if (Math.abs(d - (h.r + h.speed * t)) < h.band + rad) return true; }
  for (const e of S.enemies) {
    if (e.kind === 'boss') { if (bossThreat(e, win, hitPath)) return true; continue; }
    const c = CFG.enemies[e.kind];
    if (e.kind === 'tomb' || PROP_AI[e.kind]) continue;
    if (isCh(e) && e.state === 'dash' && !e.hitDone && hitPath(e.x, e.y, e.vx, e.vy, e.r, 0)) return true;
    if (e.state === 'windup' && e.timer <= win) {
      const sp = isCh(e) ? c.dash : c.shot, r = isCh(e) ? e.r : 7;
      if (hitPath(e.x, e.y, Math.cos(e.aim) * sp, Math.sin(e.aim) * sp, r, e.timer)) return true;
    }
  }
  return false;
}
function nearest(maxD) {
  let best = null, bd = maxD;
  for (const e of S.enemies) { const d = Math.hypot(e.x - S.p.x, e.y - S.p.y); if (d < bd && e.state !== 'spawn') { bd = d; best = e; } }
  return best;
}
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
function damage(e, dmg, dir, kb = 1) {
  if (e.invuln > 0) { S.fx.push({ type: 'spark', x: e.x, y: e.y, dir, t: 0.12, max: 0.12, dim: true }); return; }
  if (e.gen && genOnHit(e, dmg, dir) === false) return;
  if (e.groggy > 0) dmg *= 2;   // 휘청일 때 두 배
  if (e.kind === 'boss' && e.state === 'shield') {   // 방패: 앞에서 온 공격은 막고 밀쳐 내기, 등 뒤는 더 아프다
    const B = CFG.boss.shield;
    if (Math.abs(angDiff(dir + Math.PI, e.aim)) < B.arc) { S.fx.push({ type: 'spark', x: e.x + Math.cos(e.aim) * e.r, y: e.y + Math.sin(e.aim) * e.r, dir, t: 0.15, max: 0.15, dim: true });
      if (!e.countered) { e.countered = true; S.slams.push({ x: e.x, y: e.y, r: B.counterR, t: B.counterT, max: B.counterT, dmg: B.damage }); } return; }
    dmg *= B.back;
  }
  e.hp -= dmg; e.flash = 0.1;
  if (e.kind === 'boss') { kb *= 0.12; bossCheckPhase(e); }
  for (let i = 0, k = CFG.feel.knock * kb; i < 4; i++) moveBody(e, Math.cos(dir) * k / 4, Math.sin(dir) * k / 4, e.r * 0.7);
  if (e.kind !== 'boss' && e.state === 'windup' && kb > 1) { e.state = 'move'; e.timer = 0.6; }   // 강한 공격은 예고 끊기
  S.fx.push({ type: 'spark', x: e.x, y: e.y, dir, t: 0.2, max: 0.2 });
}
// 공격이 주인공에 닿았을 때. 반환 true = 공격이 소모됨
function hitPlayer(dmg, dir, unblockable) {   // unblockable: 방어 깨기(내려찍기)는 막기로 못 막음
  const p = S.p;
  if (!unblockable && tryGuard(dir)) return true;   // 기사 막기·반격 자세
  if (p.invuln > 0) {
    if (p.dodging > 0 || p.dodgeAge < justWin() + CFG.dodge.time) { if (p.dodgeAge <= justWin()) justDodge(); }
    return false;
  }
  if (p.hurt > 0) return false;
  p.hp -= dmg * takenMul(); p.hurt = CFG.hurtInvuln; S.stats.hits++;
  moveBody(p, Math.cos(dir) * 24, Math.sin(dir) * 24, p.size / 2);
  S.edge = { kind: 'hurt', t: 0.4, max: 0.4 }; S.hitstop = CFG.feel.hurtStop; S.shake = CFG.feel.shakeHurt;
  if (p.hp <= 0 && trueOn() && !S.reborn) { S.reborn = true; p.hp = Math.round(p.maxHp * NAME_CFG.rebornHp); p.invuln = 1.2; S.fx.push({ type: 'ring', x: p.x, y: p.y, t: 0.6, max: 0.6 }); return true; }   // 5단: 이름을 지킨다(한 번)
  if (p.hp <= 0) { p.hp = 0; S.dead = true; S.over = 'dead'; S.shake = 0; S.hitstop = 0; S.edge = null; S.slowLeft = 0;
    try { navigator.vibrate && navigator.vibrate([90, 70, 260]); } catch (e) {} }   // 폰 진동(안드로이드 등 지원 기기만)
  return true;
}

// ---------------- 갱신 ----------------
function update(rdt) {
  S.t += rdt;
  S.shake = Math.max(0, S.shake - rdt * 45); S.ultPulse -= rdt;
  if (S.edge && (S.edge.t -= rdt) <= 0) S.edge = null;
  if (S.hitstop > 0) { S.hitstop -= rdt; return; }   // 타격 정지: 잠깐 멈춰서 묵직하게
  if (S.slowLeft > 0) { S.slowLeft -= rdt; S.timeScale = CFG.just.slow; } else S.timeScale = 1;
  const dt = rdt * S.timeScale, p = S.p;
  // 주인공
  p.stamina = Math.min(stamMax(), p.stamina + CFG.dodge.regen * dt);
  p.dodgeCd -= dt; p.atkCd -= dt; p.invuln -= dt; p.hurt -= dt; p.dodgeAge += dt;
  S.ultCd = Math.max(0, S.ultCd - dt);
  if (p.drink > 0) { const k = Math.min(p.drink, dt); p.drink -= dt; p.hp = Math.min(p.maxHp, p.hp + CFG.potion.heal * k / CFG.potion.time); }
  if (p.casting > 0) {
    p.casting -= dt;
    if (p.casting <= 0) {
      releaseUlt();
      S.hitstop = CFG.feel.ultStop; S.shake = CFG.feel.shakeUlt; S.edge = { kind: 'ult', t: 0.5, max: 0.5 };
      S.shots = [];   // 충격파가 날아오던 돌도 지움
    }
  } else if (p.dodging > 0) {
    p.dodging -= dt;
    S.trails.push({ x: p.x, y: p.y, a: 1 });
    moveBody(p, Math.cos(p.dodgeDir) * CFG.dodge.speed * dt, Math.sin(p.dodgeDir) * CFG.dodge.speed * dt, p.size / 2);
  } else if (!p.lunge && !p.leap) {
    const m = moveInput();
    if (m.x || m.y) { p.face = Math.atan2(m.y, m.x); { const sl = p.drink > 0 ? 0.35 : 1; slideMove(p, m.x * CFG.player.speed * moveMul() * sl, m.y * CFG.player.speed * moveMul() * sl, dt); } } else slideIdle(p, dt);
  }
  updateSkills(dt);
  // 적
  const dt0 = dt;
  for (const e of S.enemies) {
    const dt = dt0 * (e.slow > 0 ? SKILL_CFG.slowMul : 1);
    e.slow -= dt0; e.cursed -= dt0; e.onFire -= dt0; tickBurn(e, dt0);
    const tg = enemyTarget(e);   // 보통은 주인공, 은신·골렘이면 다른 곳
    const c = CFG.enemies[e.kind], dx = tg.x - e.x, dy = tg.y - e.y, d = Math.hypot(dx, dy), toP = Math.atan2(dy, dx);
    e.flash -= dt; e.timer -= dt;
    if (e.state === 'spawn') { if (e.timer <= 0) { e.state = e.kind === 'boss' ? 'idle' : 'move'; e.timer = 0.5; } continue; }
    if (e.kind === 'boss') { if (e.gen) updateBossN(e, dt, d, toP); else if (e.stage === 2) updateBoss2(e, dt, d, toP); else updateBoss(e, dt, d, toP); continue; }
    if (PROP_AI[e.kind]) { PROP_AI[e.kind](e, dt); continue; }
    if (e.kind === 'tomb') { updateTomb(e, dt); continue; }
    if (isCh(e)) {
      if (e.state === 'move') {
        moveBody(e, Math.cos(toP) * c.speed * dt, Math.sin(toP) * c.speed * dt, e.r * 0.7);
        if (d < c.aggro && e.timer <= 0) { e.state = 'windup'; e.timer = c.windup; e.aim = toP; }
      } else if (e.state === 'windup') {
        if (e.timer > c.windup * 0.3) e.aim = toP;   // 마지막 30%는 방향 고정 → 읽고 피할 수 있게
        if (e.timer <= 0) { e.state = 'dash'; e.timer = c.dashTime; e.vx = Math.cos(e.aim) * c.dash; e.vy = Math.sin(e.aim) * c.dash; e.hitDone = false; }
      } else if (e.state === 'dash') {
        const blocked = moveBody(e, e.vx * dt, e.vy * dt, e.r * 0.7);
        if (!e.hitDone && Math.hypot(p.x - e.x, p.y - e.y) < e.r + p.size / 2) { if (hitPlayer(c.damage, e.aim)) e.hitDone = true; }
        if (e.timer <= 0 || blocked) { e.state = 'move'; e.timer = c.rest; }
      }
    } else {
      if (e.state === 'move') {
        let mv = d < c.keep - 40 ? toP + Math.PI : d > c.keep + 60 ? toP : toP + e.strafe * Math.PI / 2;
        if (moveBody(e, Math.cos(mv) * c.speed * dt, Math.sin(mv) * c.speed * dt, e.r * 0.7)) e.strafe *= -1;
        if (d < 520 && e.timer <= 0) { e.state = 'windup'; e.timer = c.windup; e.aim = toP; }
      } else if (e.state === 'windup') {
        if (e.timer > c.windup * 0.25) e.aim = toP;
        if (e.timer <= 0) {
          S.shots.push({ x: e.x, y: e.y, vx: Math.cos(e.aim) * c.shot, vy: Math.sin(e.aim) * c.shot, r: 7, dmg: c.damage, dir: e.aim });
          e.state = 'move'; e.timer = c.rest;
        }
      }
    }
  }
  // 적끼리 밀어내기
  for (let i = 0; i < S.enemies.length; i++) for (let j = i + 1; j < S.enemies.length; j++) {
    const a = S.enemies[i], b = S.enemies[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, o = a.r + b.r - d;
    if (o > 0 && a.state !== 'dash' && b.state !== 'dash') { moveBody(a, -dx / d * o / 2, -dy / d * o / 2, a.r * 0.7); moveBody(b, dx / d * o / 2, dy / d * o / 2, b.r * 0.7); }
  }
  // 탄환
  for (const b of S.shots) {
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (hitsWall(b.x, b.y, 2)) b.dead = true;
    else if (Math.hypot(b.x - p.x, b.y - p.y) < b.r + p.size / 2 && hitPlayer(b.dmg, b.dir)) { b.dead = true; hitEffect(b); }
  }
  S.shots = S.shots.filter(b => !b.dead);
  updateHazards(dt); updateStage(dt);
  const before = S.enemies.length;
  for (const e of S.enemies) if (e.hp <= 0) { S.lastKill = e; propDeath(e); if (!corpseRevive(e)) gainXp(e.kind); }
  S.enemies = S.enemies.filter(e => e.hp > 0); S.stats.kills += before - S.enemies.length;
  if (S.mode === 'dungeon' && !S.enemies.length) nextWave();
  for (const f of S.fx) {
    if (f.type !== 'wave') { f.t -= dt; continue; }
    if (f.delay > 0) { f.delay -= dt; continue; }
    f.r += CFG.ult.waveSpeed * dt;
    for (const e of S.enemies) if (!f.hit.has(e) && Math.hypot(e.x - f.x, e.y - f.y) < f.r + e.r) {
      f.hit.add(e); damage(e, CFG.ult.waveDamage, Math.atan2(e.y - f.y, e.x - f.x), CFG.ult.knock / CFG.feel.knock);
      if (e.state !== 'spawn' && e.kind !== 'boss') { e.state = 'move'; e.timer = 1; }
    }
    if (f.r > CFG.ult.maxR) f.t = 0;
  }
  S.fx = S.fx.filter(f => f.t > 0);
  for (const f of S.texts) { f.t -= rdt; f.y -= 30 * rdt; } S.texts = S.texts.filter(f => f.t > 0);
  for (const f of S.trails) f.a -= rdt * 6; S.trails = S.trails.filter(f => f.a > 0);
}

// ---------------- 보스 ----------------
function spawnBoss() {
  const B = CFG.boss;
  S.enemies.push({ kind: 'boss', x: W / 2, y: TILE * 3, r: B.r, hp: B.hp, maxHp: B.hp, phase: 1, state: 'spawn', timer: 1.4,
    aim: 0, vx: 0, vy: 0, flash: 0, invuln: 0, count: 0, volley: 0, last: '', hitDone: false });
}
function bossCheckPhase(b) {
  if (b.gen) return genPhase(b);
  if (b.stage === 2) { if (b.phase === 1 && b.hp <= b.maxHp / 2) { b.phase = 2; b.invuln = CFG.boss2.phaseInvuln; b.state = 'roar'; b.timer = CFG.boss2.phaseInvuln; S.slams = []; placeTombs(CFG.boss2.tombs2); } return; }   // 묘비를 다시 세운다
  if (b.phase === 1 && b.hp <= b.maxHp / 2) {
    b.phase = 2; b.invuln = CFG.boss.phaseInvuln; b.state = 'roar'; b.timer = CFG.boss.phaseInvuln;
    S.shots = []; S.slams = [];
    S.rings.push({ x: b.x, y: b.y, r: b.r, speed: 420, band: 14, maxR: 260, damage: 10, hitDone: false, soft: true });   // 밀쳐내는 작은 파동
  }
}
function bossPick(b) {
  const list = b.phase === 1 ? ['dash', 'slam', 'shield'] : ['dash', 'slam', 'shield', 'ring'];
  const opts = list.filter(x => x !== b.last), k = opts[Math.floor(Math.random() * opts.length)];
  b.last = k; return k;
}
function updateBoss(b, dt, d, toP) {
  const B = CFG.boss, p = S.p, P2 = b.phase === 2;
  b.invuln -= dt;
  if (b.state === 'roar') { if (b.timer <= 0) { b.state = 'idle'; b.timer = 0.4; } return; }
  if (b.state === 'idle') {
    if (d > 90) moveBody(b, Math.cos(toP) * B.speed * dt, Math.sin(toP) * B.speed * dt, b.r * 0.7);
    if (b.timer <= 0) {
      const k = bossPick(b);
      if (k === 'dash') { b.state = 'windup'; b.count = B.dash.count; b.timer = P2 ? B.dash.windup2 : B.dash.windup; b.aim = toP; }
      if (k === 'slam') { b.state = 'slam'; b.count = P2 ? 1 + B.slam.extra2 : 1; b.timer = 0; }
      if (k === 'shield') { b.state = 'shield'; b.timer = P2 ? B.shield.time2 : B.shield.time; b.aim = toP; b.countered = false; }
      if (k === 'ring') { b.state = 'ringPrep'; b.timer = B.ring.windup; }
    }
  } else if (b.state === 'windup') {
    const w = P2 ? B.dash.windup2 : B.dash.windup;
    if (b.timer > w * 0.3) b.aim = toP;
    if (b.timer <= 0) { b.state = 'dash'; b.timer = B.dash.time; b.vx = Math.cos(b.aim) * B.dash.speed; b.vy = Math.sin(b.aim) * B.dash.speed; b.hitDone = false; }
  } else if (b.state === 'dash') {
    const blocked = moveBody(b, b.vx * dt, b.vy * dt, b.r * 0.7);
    if (!b.hitDone && Math.hypot(p.x - b.x, p.y - b.y) < b.r + p.size / 2 && hitPlayer(B.dash.damage, b.aim)) b.hitDone = true;
    if (b.timer <= 0 || blocked) {
      if (--b.count > 0) { b.state = 'windup'; b.timer = (P2 ? B.dash.windup2 : B.dash.windup) * 0.8; }
      else { b.state = 'idle'; b.timer = P2 ? B.idle2 : B.idle; }
    }
  } else if (b.state === 'slam') {   // 주인공 발밑에 차례로 표시
    if (b.timer <= 0) {
      if (b.count-- > 0) { S.slams.push({ x: p.x, y: p.y, r: B.slam.r, t: B.slam.time, max: B.slam.time }); b.timer = 0.45; }
      else { b.state = 'idle'; b.timer = (P2 ? B.idle2 : B.idle) + 0.4; }
    }
  } else if (b.state === 'fan') {
    if (b.timer > B.fan.windup * 0.3) b.aim = toP;
    if (b.timer <= 0) {
      const n = P2 ? B.fan.n2 : B.fan.n;
      for (let i = 0; i < n; i++) { const a = b.aim + (i - (n - 1) / 2) * B.fan.spread;
        S.shots.push({ x: b.x, y: b.y, vx: Math.cos(a) * B.fan.speed, vy: Math.sin(a) * B.fan.speed, r: 8, dmg: B.fan.damage, dir: a }); }
      if (--b.volley > 0) { b.timer = B.fan.windup * 0.7; } else { b.state = 'idle'; b.timer = P2 ? B.idle2 : B.idle; }
    }
  } else if (b.state === 'shield') {   // 방패를 들고 천천히 돈다(페이즈 2는 다가옴). 앞을 치면 막고 발밑을 밀쳐 냄
    b.aim += Math.max(-1.6 * dt, Math.min(1.6 * dt, angDiff(toP, b.aim)));
    if (P2 && d > 80) moveBody(b, Math.cos(b.aim) * B.speed * 0.6 * dt, Math.sin(b.aim) * B.speed * 0.6 * dt, b.r * 0.7);
    if (b.timer <= 0) { b.state = 'idle'; b.timer = P2 ? B.idle2 : B.idle; }
  } else if (b.state === 'ringPrep') {
    if (b.timer <= 0) {
      S.rings.push({ x: b.x, y: b.y, r: b.r, speed: B.ring.speed, band: B.ring.band, maxR: B.ring.maxR, damage: B.ring.damage, hitDone: false });
      b.state = 'idle'; b.timer = B.idle2 + 0.5;
    }
  }
}
function updateHazards(dt) {
  const p = S.p;
  // 독 늪·독 웅덩이: 밟고 있으면 독(죽지는 않음)
  for (const q of S.pools) q.t -= dt; S.pools = S.pools.filter(q => q.t > 0);
  if (S.mode === 'dungeon' && onSwamp(p.x, p.y)) { S.swampT -= dt; if (S.swampT <= 0) { S.swampT = CFG.swamp.tick; p.hp = Math.max(1, p.hp - CFG.swamp.dmg); S.edge = S.edge || { kind: 'poison', t: 0.25, max: 0.25 }; } } else S.swampT = 0;
  for (const s of S.slams) {
    s.t -= dt;
    if (s.t <= 0) { if (Math.hypot(s.x - p.x, s.y - p.y) < s.r + p.size / 2) hitPlayer(s.dmg || CFG.boss.slam.damage, Math.atan2(p.y - s.y, p.x - s.x), !s.dmg); S.shake = Math.max(S.shake, 5); }
  }
  S.slams = S.slams.filter(s => s.t > 0);
  for (const h of S.rings) {
    h.r += h.speed * dt;
    const d = Math.hypot(h.x - p.x, h.y - p.y);
    if (!h.hitDone && Math.abs(d - h.r) < h.band + p.size / 2 && hitPlayer(h.damage, Math.atan2(p.y - h.y, p.x - h.x))) { h.hitDone = true; hitEffect(h); }
  }
  S.rings = S.rings.filter(h => h.r < h.maxR);
}
function bossThreat(b, win, hitPath) {
  if (b.gen) return genThreat(b, win, hitPath);
  const B = CFG.boss;
  if (b.state === 'dash' && !b.hitDone && hitPath(b.x, b.y, b.vx, b.vy, b.r, 0)) return true;
  if (b.state === 'windup' && b.timer <= win && hitPath(b.x, b.y, Math.cos(b.aim) * B.dash.speed, Math.sin(b.aim) * B.dash.speed, b.r, b.timer)) return true;
  if (b.state === 'fan' && b.timer <= win) {
    const n = b.phase === 2 ? B.fan.n2 : B.fan.n;
    for (let i = 0; i < n; i++) { const a = b.aim + (i - (n - 1) / 2) * B.fan.spread;
      if (hitPath(b.x, b.y, Math.cos(a) * B.fan.speed, Math.sin(a) * B.fan.speed, 8, b.timer)) return true; }
  }
  return false;
}
// ---------------- 2단계 보스: 이름을 닦는 자 ----------------
function placeTombs(n) {
  for (let i = 0; i < n; i++) { let x, y, k = 0;
    do { x = TILE * (2.5 + Math.random() * (ROOM_W - 5)); y = TILE * (2 + Math.random() * (ROOM_H - 5)); k++; } while ((hitsWall(x, y, 24) || onSwamp(x, y) || Math.hypot(x - S.p.x, y - S.p.y) < 160) && k < 80);
    spawnEnemy('tomb', x, y, 0.6 + i * 0.2); }
}
function spawnBoss2() {
  const B = CFG.boss2;
  S.enemies.push({ kind: 'boss', stage: 2, x: W / 2, y: TILE * 3, r: B.r, hp: B.hp, maxHp: B.hp, phase: 1, state: 'spawn', timer: 1.4, aim: 0, vx: 0, vy: 0, flash: 0, invuln: 0, count: 0, last: '' });
  placeTombs(B.tombs);
}
const tombsUp = () => S.enemies.some(e => e.kind === 'tomb');
function updateBoss2(b, dt, d, toP) {
  const B = CFG.boss2, p = S.p, P2 = b.phase === 2;
  b.invuln -= dt; if (tombsUp()) b.invuln = Math.max(b.invuln, 0.05);   // 묘비가 서 있으면 다치지 않는다
  if (b.state === 'roar') { if (b.timer <= 0) { b.state = 'idle'; b.timer = 0.4; } return; }
  if (b.state === 'idle') {
    if (d > 110) moveBody(b, Math.cos(toP) * B.speed * dt, Math.sin(toP) * B.speed * dt, b.r * 0.7);
    if (b.timer <= 0) {
      const opts = ['scythe', 'pool', 'raise'].filter(x => x !== b.last), k = opts[Math.floor(Math.random() * opts.length)]; b.last = k;
      if (k === 'scythe') { b.state = 'scythe'; b.timer = B.scythe.windup; b.tx = p.x; b.ty = p.y; b.locked = false; }
      if (k === 'pool') { b.state = 'pool'; b.timer = B.pool.windup; b.count = B.pool.count + (P2 ? 1 : 0); }
      if (k === 'raise') { b.state = 'raise'; b.timer = 0.8; }
    }
  } else if (b.state === 'scythe') {   // 예고 원 앞부분 동안 나를 따라오다 멈춘다
    if (!b.locked) { b.tx = p.x; b.ty = p.y; if (b.timer <= B.scythe.windup * 0.35) { b.locked = true; S.slams.push({ x: b.tx, y: b.ty, r: B.scythe.r, t: b.timer, max: B.scythe.windup * 0.35, dmg: B.scythe.damage }); } }   // 자리가 고정되면 일반 예고 원으로
    if (b.timer <= 0) { b.state = 'idle'; b.timer = P2 ? B.idle2 : B.idle; }
  } else if (b.state === 'pool') {
    if (b.timer <= 0) { S.pools.push({ x: p.x + (Math.random() - 0.5) * 60, y: p.y + (Math.random() - 0.5) * 60, r: B.pool.r, t: B.pool.life, max: B.pool.life });
      if (--b.count > 0) b.timer = 0.45; else { b.state = 'idle'; b.timer = P2 ? B.idle2 : B.idle; } }
  } else if (b.state === 'raise') {
    if (b.timer <= 0) { const n = P2 ? B.raise.n2 : B.raise.n;
      for (let i = 0; i < n; i++) { const a = Math.random() * 6.28; spawnEnemy('corpse', b.x + Math.cos(a) * 70, b.y + Math.sin(a) * 70, 0.9); }
      b.state = 'idle'; b.timer = (P2 ? B.idle2 : B.idle) + 0.5; }
  }
}
function drawBoss2Tells(b) {
  const B = CFG.boss2;
  if (b.state === 'scythe' && !b.locked) ART.slam(g, { x: b.tx, y: b.ty, r: B.scythe.r }, 0.15);
  if (b.state === 'raise') ART.ringTell(g, b, 1 - b.timer / 0.8);
}
function drawBossTells(b) {
  const B = CFG.boss;
  if (b.state === 'windup') { const w = b.phase === 2 ? B.dash.windup2 : B.dash.windup; ART.telegraph(g, b.x, b.y, b.aim, B.dash.speed * B.dash.time, b.r * 2, Math.min(1, 1 - b.timer / w)); }
  if (b.state === 'fan') { const n = b.phase === 2 ? B.fan.n2 : B.fan.n, k = Math.min(1, 1 - b.timer / B.fan.windup);
    for (let i = 0; i < n; i++) ART.telegraph(g, b.x, b.y, b.aim + (i - (n - 1) / 2) * B.fan.spread, 300, 5, k); }
  if (b.state === 'ringPrep') ART.ringTell(g, b, 1 - b.timer / B.ring.windup);
}

// ---------------- 그리기 ----------------
function draw() {
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = '#07080c'; g.fillRect(0, 0, vw, vh);
  const sx = (Math.random() - 0.5) * 2 * S.shake, sy = (Math.random() - 0.5) * 2 * S.shake;
  g.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * (ox + sx), dpr * (oy + sy));
  ART.room(g, MAP);
  for (const t of S.trails) ART.dodgeTrail(g, t);
  for (const e of S.enemies) { if (e.hidden) continue; if (e.state === 'spawn') g.globalAlpha = 0.35; ART.enemy(g, e); if (e.state === 'shield') ART.bossShield(g, e); g.globalAlpha = 1; }
  if (S.p.casting > 0) ART.charge(g, S.p, 1 - S.p.casting / S.p.castMax);
  if (S.over === 'dead') ART.shatter(g, S.p, S.endT); else { if (S.stealth > 0) g.globalAlpha = 0.35; ART.player(g, S.p); g.globalAlpha = 1; }
  for (const s of S.spirits) if (s.x) ART.spirit(g, s);
  for (const s of S.summons) ART.summon(g, s);
  if (S.golem) ART.summon(g, S.golem, S.golemTaunt > 0);
  if (S.king) ART.king(g, S.king);
  if (S.mark && S.mark.t > 0 && S.enemies.includes(S.mark.e)) ART.mark(g, S.mark.e);
  if (S.clone) ART.clone(g, S.clone, S.p.size);
  if (S.p.guard) ART.guard(g, S.p, S.p.guard);
  for (const b of S.pshots) ART.pshot(g, b);
  for (const b of S.shots) ART.shot(g, b);
  for (const f of S.fx) ART[f.type](g, f);
  const LK = S.mode === 'dungeon' ? S.lightK ?? 1 : 1;   // 9단계: 빛을 먹혀 시야가 준다
  const lights = torches.map(t => ({ x: t.x, y: t.y, r: 230 * LK, warm: true }));
  lights.push({ x: S.p.x, y: S.p.y, r: 170 * LK });
  if (S.lights7) for (const l of S.lights7) lights.push({ x: l.x, y: l.y, r: l.r * 1.4, warm: true });
  for (const s of spots) lights.push({ x: s.x, y: s.y + (s.id === 'gate' ? 30 : 0), r: s.locked ? 70 : 140, warm: s.id === 'forge' || s.id === 'fire' });
  for (const e of S.enemies) lights.push({ x: e.x, y: e.y, r: 60 });
  for (const f of S.fx) if (f.type === 'wave' && f.delay <= 0) lights.push({ x: f.x, y: f.y, r: f.r + 80 });
  if (S.p.casting > 0) lights.push({ x: S.p.x, y: S.p.y, r: 170 + 120 * (1 - S.p.casting / S.p.castMax) });
  ART.darkness(g, lights, S.t, S.mode === 'town' ? 0.3 : (STAGE_INFO[S.stage].dark || (S.stage === 2 ? 0.86 : 0.82)));   // 마을은 밝게
  for (const t of torches) ART.torch(g, t.x, t.y, S.t);
  if (S.mode === 'town' || S.cleared) { const n = nearSpot(); for (const s of spots) ART.spotLabel(g, s, s === n); }
  // 예고는 어둠 위에 (항상 보이게)
  for (const e of S.enemies) if (e.kind !== 'boss' && e.state === 'windup') {
    const c = CFG.enemies[e.kind], ch = isCh(e);
    ART.telegraph(g, e.x, e.y, e.aim, ch ? c.dash * c.dashTime : 520, ch ? e.r * 2 : 6, 1 - e.timer / c.windup);
  }
  for (const e of S.enemies) if (e.kind === 'boss') { if (e.stage === 2) drawBoss2Tells(e); else drawBossTells(e); }
  drawStage(g);
  for (const q of S.pools) { g.globalAlpha = Math.min(1, q.t) * 0.55; g.fillStyle = '#4e7a2c'; g.beginPath(); g.arc(q.x, q.y, q.r, 0, 7); g.fill(); g.globalAlpha = 1; }   // 독 웅덩이
  for (const s of S.slams) ART.slam(g, s, 1 - s.t / s.max);
  for (const h of S.rings) ART.hazRing(g, h);
  for (const r of S.runes) ART.rune(g, r);
  for (const t of S.totems) ART.totem(g, t);
  for (const f of S.texts) ART.popText(g, f);
  if (S.timeScale < 1) { g.fillStyle = 'rgba(120,160,255,0.10)'; g.fillRect(0, 0, W, H); }
  drawHud();
}
function drawHud() {
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const p = S.p;
  if (S.edge) ART.edge(g, vw, vh, S.edge.kind, S.edge.t / S.edge.max);
  // 체력·스태미너
  g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(12, 12, 164, 14);
  g.fillStyle = '#d83a3a'; g.fillRect(14, 14, 160 * p.hp / p.maxHp, 10);
  for (let i = 0; i < stamMax(); i++) {
    const f = Math.max(0, Math.min(1, p.stamina - i));
    g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(12 + i * 30, 30, 26, 8);
    g.fillStyle = f >= 1 ? '#5fd38a' : '#2f6b48'; g.fillRect(13 + i * 30, 31, 24 * f, 6);
  }
  g.fillStyle = 'rgba(220,220,230,0.6)'; g.font = '12px ' + FONT; g.textAlign = 'right';
  if (S.mode === 'dungeon') g.fillText(`${S.room + 1} / ${DUNGEON.length}번째 방 · 저스트 ${S.stats.just}`, vw - 12, 22);
  // 조이스틱
  if (stick.id !== null) {
    g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 2; g.beginPath(); g.arc(stick.sx, stick.sy, 50, 0, 7); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.3)'; g.beginPath(); g.arc(stick.sx + stick.dx * 50, stick.sy + stick.dy * 50, 20, 0, 7); g.fill();
  }
  // 버튼
  for (const b of buttons()) {
    let ready = true, frac = 0, txt = b.label;
    if (b.id === 'ult') { ready = S.ultCd <= 0; frac = S.ultCd / CFG.ult.cooldown; }
    let icon = null, left = 0;
    if (b.id === 'ult') { left = S.ultCd; txt = ready ? b.label : ''; }
    if (b.slot !== undefined) { const sk = LOADOUT.skills[b.slot]; icon = [slotIcon(sk), [sk[1]]]; left = S.skillCd[b.slot]; ready = left <= 0; frac = Math.max(0, left) / slotCd(sk); txt = ''; }
    if (b.id === 'dodge') ready = p.stamina >= 1 && p.dodgeCd <= 0;
    if (b.locked) ready = false;
    g.fillStyle = ready ? (b.id === 'ult' ? 'rgba(120,170,255,0.45)' : 'rgba(255,255,255,0.16)') : 'rgba(255,255,255,0.06)';
    g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.fill();
    g.strokeStyle = ready ? 'rgba(255,255,255,0.6)' : 'rgba(255,255,255,0.2)'; g.lineWidth = 2; g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.stroke();
    if (icon) { g.globalAlpha = ready ? 1 : 0.3; ART.skillIcon(g, b.x, b.y, b.r * 1.3, icon[0], icon[1]); g.globalAlpha = 1; }
    if (frac > 0) ART.cooldown(g, b.x, b.y, b.r, frac, left);   // 쿨타임: 어두운 덮개 + 테두리 진행 막대 + 남은 초
    g.fillStyle = ready ? '#fff' : 'rgba(255,255,255,0.55)'; g.font = `bold ${Math.round(b.r * 0.36)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(txt, b.x, b.y); g.textBaseline = 'alphabetic';
    if (b.id === 'ult' && S.ultPulse > 0) { g.strokeStyle = `rgba(255,211,106,${S.ultPulse / 0.6})`; g.lineWidth = 4; g.beginPath(); g.arc(b.x, b.y, b.r + 6 + (0.6 - S.ultPulse) * 20, 0, 7); g.stroke(); }
  }
  const boss = S.enemies.find(e => e.kind === 'boss' && e.state !== 'spawn');
  if (boss && !S.dead) ART.bossBar(g, vw, vh, boss);
  if (S.over === 'dead' && S.endT < 0.6) {   // 죽는 순간: 붉은 번쩍임 + 멈춘 화면 (흔들림 없음)
    const k = S.endT / 0.6; ART.edge(g, vw, vh, 'hurt', 1.6 * (1 - k));
    if (S.endT < 0.18) { g.fillStyle = `rgba(150,0,0,${0.35 * (1 - S.endT / 0.18)})`; g.fillRect(0, 0, vw, vh); }
  }
  if (S.dead) ART.ending(g, vw, vh, S.over, S.over === 'dead' ? S.endT - 0.6 : S.endT, endLines());   // 흔들림 없이 천천히 어두워지는 끝 화면
}

let last = performance.now();
function frame(now) {
  const rdt = Math.min(0.05, (now - last) / 1000); last = now;
  if (S.paused) {} else if (!S.dead) update(rdt); else S.endT += rdt;
  draw(); requestAnimationFrame(frame);
}
// 시작은 screens.js 맨 끝에서 (모든 파일이 읽힌 뒤)
window.__proto = { get S() { return S; }, press, reset, update, threatSoon, startDungeon: () => reset('dungeon'), spawnBoss: () => { reset('dungeon'); enterRoom(DUNGEON.length - 1); }, enterRoom: i => enterRoom(i) };
