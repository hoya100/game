// 3~10단계 던전·보스, 던전 선택창. 1·2단계는 data.js·game.js에 있다.
// 보스는 '시간표' 방식: 패턴 하나가 할 일을 시간 순서로 줄 세우고(q), 끝나면 쉬었다 다음 패턴.
'use strict';
// ---------------- 던전 정보 ----------------
const STAGE_INFO = {
  1: { name: '잿빛 통로', gim: '길을 지키는 갑옷', lv: 1 },
  2: { name: '잊혀진 지하묘지', gim: '독이 고인 늪, 다시 일어서는 시체', lv: 5 },
  3: { name: '고요한 저수지', gim: '발이 미끄러지는 물바닥', lv: 8, dark: 0.84 },
  4: { name: '부러진 성채', gim: '발밑부터 무너지는 바닥', lv: 10, dark: 0.82 },
  5: { name: '잠든 대성당', gim: '기둥 뒤의 기도, 불려 나오는 것들', lv: 13, dark: 0.84 },
  6: { name: '붉은 용광로', gim: '바닥을 뚫고 솟는 불길', lv: 15, dark: 0.78 },
  7: { name: '빛바랜 옥좌의 회랑', gim: '순찰하는 눈, 빛 밖에 숨은 것', lv: 17, dark: 0.9 },
  8: { name: '깨진 거울 회랑', gim: '자리를 바꾸는 판, 거짓 모습', lv: 19, dark: 0.86 },
  9: { name: '눈 먼 심연', gim: '빛이 먹힌다', lv: 21, dark: 0.95 },
  10: { name: '왕관의 방', gim: '지나온 모든 것', lv: 24, dark: 0.88 },
};
const stageOpen = n => n === 1 || PROG.frags.includes(n - 1);
const STAGE_HP = n => 1 + 0.34 * (n - 1);   // 단계마다 적 체력 배율
const STAGE_DMG = n => 1 + 0.1 * (n - 1);   // 단계마다 적 공격력 배율(10단계 ×1.9)
// 뒤 단계일수록 바닥 예고가 흐려진다(몸짓을 읽게). 1~3단계는 그대로
const tellAlpha = () => S && S.mode === 'dungeon' && S.stage > 5 ? Math.max(0.8, 1 - (S.stage - 5) * 0.05) : 1;   // v10 바닥 전조로 바뀌어 원래 은은하다. 더 흐리면 못 읽는다

// ---------------- 지도 만들기 (고정 맵) ----------------
// W 물바닥(미끄러움), S 독 늪, O 순간이동 판, P 기둥(막힘), R 무덤(막힘)
function mkMap(door, stamps) {
  const m = [(door ? '####T####GT#####T###' : '####T#####T#####T###').split('')];
  for (let y = 1; y < ROOM_H - 1; y++) m.push(('#' + '.'.repeat(ROOM_W - 2) + '#').split(''));
  m.push('#'.repeat(ROOM_W).split(''));
  for (const [ch, x1, y1, x2 = x1, y2 = y1] of stamps) for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) if (m[y] && m[y][x] === '.') m[y][x] = ch;
  return m.map(r => r.join(''));
}
const PILLARS = [['P', 5, 3], ['P', 14, 3], ['P', 5, 7], ['P', 14, 7]];
const rest = st => ({ map: mkMap(true, [['C', 9, 5], ...st]), rest: true });
Object.assign(DUNGEONS, {
  3: [ { map: mkMap(true, [['W', 3, 2, 8, 5], ['W', 11, 5, 16, 8]]), waves: [['charger', 'charger', 'shooter'], ['shooter', 'charger', 'shooter']] },
       { map: mkMap(true, [['W', 2, 2, 17, 3], ['W', 2, 7, 17, 8], ...PILLARS]), waves: [['charger', 'shield', 'charger'], ['shooter', 'brute', 'charger', 'charger']] },
       rest([['W', 2, 2, 5, 8], ['W', 14, 2, 17, 8]]),
       { map: mkMap(false, [['W', 3, 2, 16, 8]]), boss: true } ],
  4: [ { map: mkMap(true, [...PILLARS]), waves: [['charger', 'charger', 'charger'], ['charger', 'charger', 'shooter', 'charger']], collapse: true },
       { map: mkMap(true, []), waves: [['charger', 'shooter', 'shield', 'charger'], ['charger', 'brute', 'charger', 'shield']], collapse: true },
       rest([]),
       { map: mkMap(false, []), boss: true, collapse: true } ],
  5: [ { map: mkMap(true, [...PILLARS, ['P', 9, 5], ['P', 10, 5]]), waves: [['shooter', 'shooter', 'charger'], ['shooter', 'shooter', 'shooter', 'charger']] },
       { map: mkMap(true, [['P', 3, 3], ['P', 7, 3], ['P', 12, 3], ['P', 16, 3], ['P', 3, 7], ['P', 7, 7], ['P', 12, 7], ['P', 16, 7]]), waves: [['shooter', 'shield', 'shooter', 'charger'], ['shooter', 'brute', 'shooter', 'shooter']] },
       rest(PILLARS),
       { map: mkMap(false, PILLARS), boss: true } ],
  6: [ { map: mkMap(true, []), waves: [['charger', 'charger', 'shooter'], ['charger', 'shooter', 'charger', 'shooter']], fire: true },
       { map: mkMap(true, PILLARS), waves: [['charger', 'brute', 'charger', 'shooter'], ['shooter', 'shield', 'charger', 'brute']], fire: true },
       rest([]),
       { map: mkMap(false, []), boss: true, fire: true } ],
  7: [ { map: mkMap(true, PILLARS), waves: [['eye', 'eye', 'charger'], ['eye', 'charger', 'shooter', 'eye']] },
       { map: mkMap(true, [['P', 4, 4], ['P', 9, 4], ['P', 10, 4], ['P', 15, 4], ['P', 4, 7], ['P', 15, 7]]), waves: [['eye', 'eye', 'shield', 'charger'], ['eye', 'brute', 'charger', 'shooter']] },
       rest([]),
       { map: mkMap(false, []), boss: true } ],
  8: [ { map: mkMap(true, [['O', 2, 8], ['O', 17, 2]]), waves: [['shooter', 'shooter', 'charger'], ['charger', 'shooter', 'charger', 'shooter']] },
       { map: mkMap(true, [['O', 2, 2], ['O', 17, 8], ...PILLARS]), waves: [['charger', 'shield', 'shooter', 'shooter'], ['shooter', 'brute', 'shooter', 'charger']] },
       rest([]),
       { map: mkMap(false, [['O', 2, 5], ['O', 17, 5]]), boss: true } ],
  9: [ { map: mkMap(true, []), waves: [['corpse', 'charger', 'corpse'], ['charger', 'charger', 'shooter', 'corpse']], blind: true },
       { map: mkMap(true, PILLARS), waves: [['charger', 'shield', 'corpse', 'corpse'], ['shooter', 'brute', 'charger', 'corpse']], blind: true },
       rest([]),
       { map: mkMap(false, []), boss: true, blind: true } ],
  10: [ { map: mkMap(true, [['W', 3, 2, 7, 4], ['S', 12, 6, 16, 8], ['O', 2, 8], ['O', 17, 2]]), waves: [['eye', 'corpse', 'charger', 'shooter'], ['charger', 'charger', 'shooter', 'shooter']], fire: true },
        { map: mkMap(true, [['S', 3, 2, 6, 4], ['W', 12, 6, 16, 8], ...PILLARS]), waves: [['corpse', 'shield', 'eye', 'brute'], ['charger', 'shooter', 'shield', 'shooter', 'brute']], collapse: true },
        rest([]),
        { map: mkMap(false, [['W', 3, 2, 6, 3], ['S', 13, 7, 16, 8], ['O', 2, 5], ['O', 17, 5]]), boss: true, fire: true } ],
});
// 숨은 상자: 단계마다 두 번째 방 어두운 구석에 하나. 홀수 단계 = 약병 조각(회복약 +1, 영구), 짝수 단계 = 숙련 덩어리
for (const n in DUNGEONS) { const R = DUNGEONS[n][1], at = +n % 2 ? [1, 9] : [18, 9]; if (R.map[at[1]][at[0]] === '.') R.chest = at; }
// 새 적·물체(단계 기믹)
Object.assign(CFG.enemies, {
  eye: { hp: 40, r: 14, turn: 0.8, range: 230, half: 0.42, cd: 7 },        // 순찰하는 시선: 들키면 적이 몰려온다
  illusion: { hp: 1, r: 26, life: 9, fire: 2.2 },                            // 왕비의 환영: 한 대에 깨지지만 깨질 때 파동
  furnace: { hp: 90, r: 22 },                                                // 대장장이의 화로: 부수면 보스가 휘청인다
});
const STAGE_CFG = { swampTick: 0.5, collapse: { r0: 640, min: 250, speed: 3.6, tick: 0.5, dmg: 6 }, erupt: { every: 2.2, n: 6, r: 54, windup: 1.0, dmg: 22 },
  pad: { cd: 1.2 }, furnaceArmor: 0.4, blind: { drain: 0.025, min: 0.35, gain: 0.04 }, silence: 3, weak: 5, weakMul: 0.7 };

// ---------------- 보스 수치 ----------------
const BOSSN = {
  3: { hp: 1500, r: 30, speed: 40, keep: 140, idle: [1.2, 0.8], phases: [0.5], pats: [['bell', 'bellPlant', 'dive'], ['bell', 'bellPlant', 'dive', 'lunge']], beat: [0.62, 0.46] },
  4: { hp: 1600, r: 28, speed: 72, keep: 70, idle: [1.0, 0.7], phases: [0.5], pats: [['combo', 'leap', 'charge', 'spin', 'judge', 'parry'], ['combo', 'leap', 'charge', 'spin', 'judge', 'parry']] },
  5: { hp: 1450, r: 26, speed: 0, keep: 0, idle: [1.3, 0.9], phases: [0.5], pats: [['silence', 'weaken', 'summon', 'blink'], ['silence', 'weaken', 'summon', 'blink', 'silence']] },
  6: { hp: 1850, r: 34, speed: 50, keep: 90, idle: [1.2, 0.85], phases: [0.5], pats: [['form'], ['form']] },
  7: { hp: 1450, r: 26, speed: 88, keep: 80, idle: [1.0, 0.7], phases: [0.5], pats: [['behind', 'lunge', 'fan'], ['behind', 'behind', 'lunge', 'fan']] },
  8: { hp: 1350, r: 26, speed: 50, keep: 200, idle: [1.2, 0.85], phases: [0.5], pats: [['mirror', 'fan', 'blinkSlam'], ['mirror', 'fan', 'blinkSlam', 'mirror']] },
  9: { hp: 2000, r: 36, speed: 45, keep: 100, idle: [1.2, 0.8], phases: [0.5], pats: [['void', 'ring2', 'lunge', 'devour'], ['void', 'ring2', 'lunge', 'devour', 'void']] },
  10: { hp: 3200, r: 38, speed: 55, keep: 110, idle: [1.1, 0.85, 0.65], phases: [0.66, 0.33],
        pats: [['bell', 'combo', 'lunge', 'parry'], ['bell', 'combo', 'silence', 'form', 'behind'], ['bellPlant', 'mirror', 'void', 'devour', 'form', 'behind']] },
};
const LIGHTS7 = [[4, 6], [10, 3], [16, 6]].map(([x, y]) => ({ x: x * TILE, y: y * TILE, r: 105 }));

// ---------------- 방 들어갈 때 ----------------
function stageEnter(R) {
  S.tells = []; S.arena = R.collapse ? { x: W / 2, y: H / 2 + 10, r: STAGE_CFG.collapse.r0 } : null; S.arenaT = 0;
  S.eruptT = R.fire ? STAGE_CFG.erupt.every : null; S.padCd = 0;
  S.pads = []; MAP.forEach((row, y) => [...row].forEach((c, x) => { if (c === 'O') S.pads.push({ x: x * TILE + TILE / 2, y: y * TILE + TILE / 2 }); }));
  if (R.blind) S.lightK = S.lightK ?? 1; else S.lightK = 1;
  S.lights7 = S.stage === 7 && R.boss ? LIGHTS7 : null;
}
const onTile = (x, y, ch) => (MAP[Math.floor(y / TILE)] || '')[Math.floor(x / TILE)] === ch;
const solid2 = c => c !== '.' && c !== 'S' && c !== 'W' && c !== 'O';

// 물바닥: 미끄러진다(관성). game.js의 걷기에서 부른다
function slideMove(p, vx, vy, dt) {
  if (S.mode === 'dungeon' && onTile(p.x, p.y, 'W')) { const k = Math.min(1, 2.2 * dt); p.svx = (p.svx || 0) + (vx - (p.svx || 0)) * k; p.svy = (p.svy || 0) + (vy - (p.svy || 0)) * k; }
  else { p.svx = vx; p.svy = vy; }
  moveBody(p, p.svx * dt, p.svy * dt, p.size / 2);
}
const slideIdle = (p, dt) => { if (S.mode === 'dungeon' && onTile(p.x, p.y, 'W') && (Math.abs(p.svx || 0) + Math.abs(p.svy || 0)) > 5) slideMove(p, 0, 0, dt); else { p.svx = 0; p.svy = 0; } };

// ---------------- 매 프레임: 단계 기믹 ----------------
function updateStage(dt) {
  if (S.mode !== 'dungeon') return;
  if (S.fight && !S.finish && S.enemies.some(e => e.kind === 'boss' && e.state !== 'spawn')) S.fight.t += dt / (S.timeScale || 1);   // 기록 시간(느려진 동안도 실제 시간으로)
  const p = S.p, C = STAGE_CFG;
  p.silenced = (p.silenced || 0) - dt; p.weak = (p.weak || 0) - dt;
  for (const t of S.tells || []) t.t -= dt; if (S.tells) S.tells = S.tells.filter(t => t.t > 0);
  if (S.arena && !S.cleared) {   // 무너지는 바닥: 원 밖은 아프다
    S.arena.r = Math.max(C.collapse.min, S.arena.r - C.collapse.speed * dt);
    if (Math.hypot(p.x - S.arena.x, p.y - S.arena.y) > S.arena.r) { S.arenaT -= dt; if (S.arenaT <= 0) { S.arenaT = C.collapse.tick; p.hp = Math.max(1, p.hp - C.collapse.dmg); S.edge = S.edge || { kind: 'hurt', t: 0.2, max: 0.2 }; } }
  }
  if (S.eruptT != null && !S.cleared) {   // 솟는 불길: 바닥 몇 곳에 예고 → 터짐(하나는 늘 내 발밑)
    S.eruptT -= dt;
    if (S.eruptT <= 0) { S.eruptT = C.erupt.every;
      for (let i = 0; i < C.erupt.n; i++) { let x = p.x, y = p.y, k = 0;
        if (i) do { x = p.x + (Math.random() - 0.5) * TILE * 14; y = p.y + (Math.random() - 0.5) * TILE * 11; k++; } while (hitsWall(x, y, 10) && k < 30);   // 긴 동굴에선 내 주변에만
        S.slams.push({ x, y, r: C.erupt.r, t: C.erupt.windup, max: C.erupt.windup, dmg: C.erupt.dmg, fire: true }); } }
  }
  if (S.pads.length > 1) {   // 순간이동 판: 밟으면 다른 판으로
    S.padCd -= dt;
    const i = S.pads.findIndex(q => Math.hypot(q.x - p.x, q.y - p.y) < 20);
    if (i >= 0 && S.padCd <= 0) { const q = S.pads[(i + 1) % S.pads.length]; p.x = q.x; p.y = q.y; S.padCd = C.pad.cd; S.fx.push({ type: 'ring', x: p.x, y: p.y, t: 0.4, max: 0.4 }); }
  }
  if (DUNGEONS[S.stage][S.room].blind && !S.cleared) S.lightK = Math.max(C.blind.min, (S.lightK ?? 1) - C.blind.drain * dt);
}
// 적 탄·파동에 붙은 효과(침묵·약화)
function hitEffect(o) { const p = S.p; if (o.silence) p.silenced = STAGE_CFG.silence; if (o.weak) p.weak = STAGE_CFG.weak; }
const weakMul = () => S && S.p && S.p.weak > 0 ? STAGE_CFG.weakMul : 1;

// ---------------- 물체: 시선·환영·화로 ----------------
const PROP_AI = {
  eye(e, dt) { const c = CFG.enemies.eye, p = S.p;
    e.look = (e.look ?? Math.random() * 6.28) + c.turn * dt; e.cd = (e.cd || 0) - dt;
    const d = Math.hypot(p.x - e.x, p.y - e.y), a = Math.abs(angDiff(Math.atan2(p.y - e.y, p.x - e.x), e.look));
    if (d < c.range && a < c.half && e.cd <= 0 && S.stealth <= 0) { e.cd = c.cd; e.seen = 0.6;
      for (let i = 0; i < 2; i++) { let b = Math.random() * 6.28, k = 0; while (hitsWall(e.x + Math.cos(b) * 60, e.y + Math.sin(b) * 60, 20) && k++ < 12) b += 0.52; const ok = k < 12; spawnEnemy('charger', ok ? e.x + Math.cos(b) * 60 : e.x, ok ? e.y + Math.sin(b) * 60 : e.y, 0.7).noLoot = true; } }
    e.seen = (e.seen || 0) - dt; },
  illusion(e, dt) { const c = CFG.enemies.illusion, p = S.p; e.life = (e.life ?? c.life) - dt; e.fcd = (e.fcd ?? 1 + Math.random()) - dt;
    if (e.life <= 0) { e.hp = 0; e.quiet = true; return; }
    if (e.fcd <= 0) { e.fcd = c.fire; const a = Math.atan2(p.y - e.y, p.x - e.x); SND.play('throwShot'); for (let i = -1; i <= 1; i++) S.shots.push({ x: e.x, y: e.y, vx: Math.cos(a + i * 0.22) * 280, vy: Math.sin(a + i * 0.22) * 280, r: 7, dmg: 16, dir: a + i * 0.22 }); } },
  furnace() {},
};
// 물체가 쓰러질 때(game.js에서 부름). 환영은 파동, 화로는 보스를 휘청이게
function propDeath(e) {
  if (e.kind === 'illusion' && !e.quiet) S.rings.push({ x: e.x, y: e.y, r: e.r, speed: 320, band: 14, maxR: 380, damage: 18, hitDone: false });
  if (e.kind === 'furnace') { const b = S.enemies.find(o => o.kind === 'boss'); if (b) { b.groggy = 4; b.q = []; b.moveT = 0; b.state = 'act'; b.timer = 4; } }
}

// ---------------- 보스 공통 ----------------
function spawnBossN(n) {
  const B = BOSSN[n];
  const b = { kind: 'boss', stage: n, gen: true, x: W / 2, y: TILE * 3, r: B.r, hp: B.hp, maxHp: B.hp, phase: 1, state: 'spawn', timer: 1.4, aim: 0, vx: 0, vy: 0, flash: 0, invuln: 0, q: [], moveT: 0, last: '', form: 0 };
  S.enemies.push(b);
  if (n === 6) placeProps('furnace', 2);
  return b;
}
function placeProps(kind, n) {
  for (let i = 0; i < n; i++) { let x, y, k = 0;
    do { x = TILE * (2.5 + Math.random() * (ROOM_W - 5)); y = TILE * (2 + Math.random() * (ROOM_H - 4)); k++; } while ((hitsWall(x, y, 26) || Math.hypot(x - S.p.x, y - S.p.y) < 160) && k < 80);
    spawnEnemy(kind, x, y, 0.5 + i * 0.2); }
}
const at = (b, t, fn) => b.q.push({ t, fn });
const toPl = b => Math.atan2(S.p.y - b.y, S.p.x - b.x);
function freeSpot(minD = 150) { let x, y, k = 0; do { x = TILE * (2 + Math.random() * (ROOM_W - 4)); y = TILE * (2 + Math.random() * (ROOM_H - 4)); k++; } while ((hitsWall(x, y, 30) || Math.hypot(x - S.p.x, y - S.p.y) < minD) && k < 80); return { x, y }; }
// 돌진 하나: 예고선(w초) → 돌진
function dashAt(b, t0, w = 0.55, sp = 640, time = 0.4, dmg = 30) {
  if (S.stage >= 4 && Math.random() < 0.3) w += 0.4;   // 멈칫하는 박자(딜레이 공격): 뒤 단계에서만 가끔
  at(b, t0, b => { b.aim = toPl(b); S.tells.push({ k: 'line', x: b.x, y: b.y, aim: b.aim, len: sp * time, w: b.r * 2, sp, t: w, max: w, b }); });
  at(b, t0 + w, b => { b.vx = Math.cos(b.aim) * sp; b.vy = Math.sin(b.aim) * sp; b.moveT = time; SND.play('bDash'); b.hitDone = false; b.dashDmg = dmg; });
}
const slamAt = (x, y, r, w, dmg, extra) => S.slams.push(Object.assign({ x, y, r, t: w, max: w, dmg }, extra));
function ringFrom(b, t0, x, y, o = {}) {   // 예고(0.5초) 뒤 퍼지는 파동
  at(b, t0, () => S.tells.push({ k: 'ring', x, y, r: 26, t: 0.5, max: 0.5 }));
  at(b, t0 + 0.5, () => { S.rings.push(Object.assign({ x, y, r: 26, speed: 300, band: 16, maxR: 700, damage: 24, hitDone: false }, o)); if (o.bell) SND.play('bell'); else SND.play('wave'); });
}
function fanAt(b, t0, n, spread, sp, dmg, o = {}) {
  at(b, t0, b => { b.aim = toPl(b); S.tells.push({ k: 'fan', x: b.x, y: b.y, aim: b.aim, n, spread, t: 0.5, max: 0.5 }); });
  at(b, t0 + 0.5, b => { SND.play('throwShot'); for (let i = 0; i < n; i++) { const a = b.aim + (i - (n - 1) / 2) * spread; S.shots.push(Object.assign({ x: b.x, y: b.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 8, dmg, dir: a }, o)); } });
}
// 땅 가르기(4): 칼을 머리 위로 치켜들고 잠시 멈췄다가, 겨눈 쪽으로 방을 가로질러 땅이 갈라진다(2페이즈는 세 갈래)
function cleaveAt(b, t0) {
  at(b, t0, b => { b.clip = 'cleave'; const a = b.aim = toPl(b); SND.play('tell'); slamAt(b.x + Math.cos(a) * 70, b.y + Math.sin(a) * 70, 120, 0.8, 34, { kind: 'blade', st: 'axe', ang: a });
    for (const d of b.phase >= 2 ? [-0.45, 0, 0.45] : [0]) BFX.chain(b.x + Math.cos(a + d) * 50, b.y + Math.sin(a + d) * 50, a + d, 700, 120, 'blade', 10, 30, 0.8, 0.35); });
  at(b, t0 + 0.8, b => { S.shake = Math.max(S.shake || 0, 14); BFX.air(b.x + Math.cos(b.aim) * 70, b.y + Math.sin(b.aim) * 70, 220); });
}
const fastK = b => b.phase >= 2 ? 0.8 : 1;

// 패턴: 각자 시간표를 짜고, 걸리는 시간을 돌려준다
const PAT = {
  // 3 종지기: 종이 박자에 맞춰 세 번 울린다
  bell(b) { const B = BOSSN[b.stage], k = B.beat ? B.beat[b.phase - 1] || B.beat[1] : 0.5; for (let i = 0; i < 3; i++) ringFrom(b, i * k, b.x, b.y, { band: 15, bell: true }); return 3 * k + 0.6; },
  bellPlant(b) { const n = b.phase >= 2 ? 2 : 1, out = [];
    for (let j = 0; j < n; j++) { const s = freeSpot(120), rings = [0, 1, 2].map(i => 0.9 + i * 0.6 + j * 0.3); out.push(s);
      at(b, 0, () => S.tells.push({ k: 'bell', x: s.x, y: s.y, t: 2.4 + j * 0.3, max: 2.4 + j * 0.3, rings })); for (let i = 0; i < 3; i++) ringFrom(b, 0.4 + i * 0.6 + j * 0.3, s.x, s.y, { speed: 260, maxR: 520, bell: true }); }
    return 2.6; },
  dive(b) { const p = S.p; at(b, 0, b => { b.hidden = true; b.invuln = 1.05; b.tx = p.x; b.ty = p.y; slamAt(p.x, p.y, 110, 1.0, 34); });
    at(b, 1.0, b => { b.x = b.tx; b.y = b.ty; b.hidden = false; }); return 1.5; },
  lunge(b) { const n = b.phase >= 2 ? 3 : 2; for (let i = 0; i < n; i++) dashAt(b, i * 0.95 * fastK(b), 0.55 * fastK(b)); return n * 0.95 * fastK(b) + 0.3; },
  // 4 기사: 연속 베기, 받아치기 자세
  // v11.6 사용자 '더 압도하게, 패턴도 위압감 있게': 4단계 기사는 느리고 크게 벤 뒤 땅을 가르고, 뛰어올라 내려찍고, 칼비로 가둔다
  combo(b) { if (b.stage === 4) return PAT.oath(b); const n = b.phase >= 2 ? 4 : 3;
    for (let i = 0; i < n; i++) at(b, i * 0.5, b => { const a = toPl(b); moveBody(b, Math.cos(a) * 26, Math.sin(a) * 26, b.r * 0.7);
      const last = i === n - 1; slamAt(b.x, b.y, last ? 150 : 112, 0.45, last ? 32 : 26, { arc: last ? 0.28 : 1.05, a, col: '225,232,255' }); });
    return n * 0.5 + 0.65; },
  // 한 걸음씩 밀고 들어오며 크게 벤다. 마지막은 칼을 치켜들었다가 땅을 가른다
  oath(b) { const n = b.phase >= 2 ? 3 : 2, k = 0.66; for (let i = 0; i < n; i++) at(b, i * k, b => { const a = toPl(b); moveBody(b, Math.cos(a) * 60, Math.sin(a) * 60, b.r * 0.7); slamAt(b.x, b.y, 290, 0.58, 28, { arc: 1.4, a, col: '225,232,255' }); });
    cleaveAt(b, n * k + 0.05); return n * k + 1.9; },
  // 몸을 돌려 사방을 벤다: 바싹 붙거나 등 뒤로 돌아도 안전하지 않다(2페이즈는 두 번, 두 번째가 더 넓다)
  spin(b) { const n = b.phase >= 2 ? 2 : 1; for (let i = 0; i < n; i++) at(b, i * 0.85, b => slamAt(b.x, b.y, i ? 400 : 300, 0.85, 32, { kind: 'blade', st: 'axe', whirl: 1, col: '225,232,255' })); return n * 0.85 + 0.7; },
  // 멀리 내달려 스치고, 멈춘 자리에서 돌아서며 벤다
  charge(b) { const n = b.phase >= 2 ? 3 : 2, k = 1.45 * fastK(b); for (let i = 0; i < n; i++) { dashAt(b, i * k, 0.55 * fastK(b), 880, 0.5, 32); at(b, i * k + 0.55 * fastK(b) + 0.52, b => slamAt(b.x, b.y, 250, 0.38, 28, { arc: 1.4, a: toPl(b), col: '225,232,255' })); } return n * k + 0.5; },
  // 처형: 몸을 낮췄다가 높이 뛰어올라 내리꽂힌다. 떨어진 자리에서 땅이 사방으로 갈라진다
  leap(b) { const n = b.phase >= 2 ? 2 : 1, k = 1.75; for (let i = 0; i < n; i++) { at(b, i * k, b => { SND.play('bRoar'); BFX.air(b.x, b.y, 120); });
      at(b, i * k + 0.4, b => { const p = S.p, x = Math.max(TILE * 1.6, Math.min(W - TILE * 1.6, p.x)), y = Math.max(TILE * 2.2, Math.min(H - TILE * 1.6, p.y)); b.leap = { t: 0, d: 0.85, x0: b.x, y0: b.y, x, y }; SND.play('bDash'); slamAt(x, y, 200, 0.85, 36, { kind: 'blade', st: 'axe', ang: toPl(b) }); });
      at(b, i * k + 1.26, b => { S.shake = Math.max(S.shake || 0, 16); BFX.air(b.x, b.y, 330); const m = b.phase >= 2 ? 8 : 6, o = toPl(b) + Math.PI / m; for (let j = 0; j < m; j++) { const a = o + j / m * 6.283; BFX.chain(b.x + Math.cos(a) * 60, b.y + Math.sin(a) * 60, a, 420, 72, 'blade', 7, 26, 0.5, 0.4); } }); }
    return n * k + 0.9; },
  // 심판: 등의 칼들이 솟아 나를 둘러 박히고, 갇힌 자리로 땅을 가르는 일격이 온다
  judge(b) { const w = b.phase >= 2 ? 2 : 1; for (let i = 0; i < w; i++) at(b, i * 0.95, b => { const p = S.p, m = 12, R = i ? 105 : 180; if (!i) SND.play('bRoar'); for (let j = 0; j < m; j++) { const a = j / m * 6.283 + i * 0.26, x = p.x + Math.cos(a) * R, y = p.y + Math.sin(a) * R; if (x < TILE || y < TILE || x > W - TILE || y > H - TILE * 0.6) continue; slamAt(x, y, i ? 36 : 46, 0.85 + j * 0.035, 22, { kind: 'blade', st: 'axe', ang: 1.2, sword: 1 }); } });
    cleaveAt(b, w * 0.95 + 0.15); return w * 0.95 + 2.0; },
  parry(b) { at(b, 0, b => { b.parry = b.phase >= 2 ? 2.0 : 1.6; SND.play('parry'); S.fx.push({ type: 'ring', x: b.x, y: b.y, t: 0.35, max: 0.35 }); }); return b.phase >= 2 ? 2.2 : 1.8; },
  // 5 사제: 침묵 구슬, 약화 파동, 소환, 순간이동
  silence(b) { fanAt(b, 0, b.phase >= 2 ? 7 : 5, 0.28, 200, 14, { silence: true, big: true }); return 1.1; },
  weaken(b) { ringFrom(b, 0, b.x, b.y, { weak: true, speed: 240, damage: 14, col: '170,90,255' }); return 1.0; },
  summon(b) { const adds = S.enemies.filter(e => e.kind !== 'boss').length; if (adds >= 4) return 0.6;   // 바닥에 소환진이 먼저 그려지고, 다 차면 나온다
    const list = b.phase >= 2 ? ['shooter', 'shooter', 'charger'] : ['shooter', 'shooter'], spots = list.map(() => freeSpot(120));
    at(b, 0, () => { SND.play('summon'); spots.forEach(s => S.tells.push({ k: 'circle', x: s.x, y: s.y, t: 0.9, max: 0.9 })); });
    at(b, 0.9, () => list.forEach((k, i) => spawnEnemy(k, spots[i].x, spots[i].y, 0.3))); return 1.4; },
  blink(b) { const s = freeSpot(180); at(b, 0, () => { SND.play('enemyCircle', { d: 0.4 }); S.tells.push({ k: 'circle', x: s.x, y: s.y, t: 0.4, max: 0.4 }); });
    at(b, 0.4, b => { burstParts(b.x, b.y, b.r, 12, '#b070ff', 0.6); BFX.air(b.x, b.y, 60); b.x = s.x; b.y = s.y; BFX.air(b.x, b.y, 100); }); return 0.8; },
  // 6 대장장이: 검 → 망치 → 창으로 모습이 바뀐다
  form(b) { const f = ['sword', 'hammer', 'spear'][b.form++ % 3], w = 0.6; b.formNow = f; S.tells.push({ k: 'form', b, f, t: w + 0.3, max: w + 0.3 });   // 먼저 무기 모양이 달아오른다
    if (f === 'sword') { fanAt(b, w, 7, 0.2, 340, 22, { col: '#ff9a40' }); fanAt(b, w + 0.8, 7, 0.2, 340, 22, { col: '#ff9a40' }); return w + 1.8; }
    if (f === 'hammer') { const p = S.p; at(b, w, () => slamAt(p.x, p.y, 130, 0.9, 38, { col: '255,140,50' })); ringFrom(b, w + 0.9, b.x, b.y, { damage: 22, col: '255,140,50' }); return w + 1.9; }
    for (let i = 0; i < 3; i++) dashAt(b, w + i * 0.8, 0.5, 700, 0.38, 28); return w + 2.6; },
  // 7 그림자: 내 그림자를 밟고 등 뒤에서
  behind(b) { const p = S.p, sp = {};   // 내 그림자(등 뒤)에 검은 웅덩이가 고이고, 거기서 솟아 앞으로 벤다
    at(b, 0, () => { const a = p.face + Math.PI; sp.x = p.x + Math.cos(a) * 70; sp.y = p.y + Math.sin(a) * 70; if (hitsWall(sp.x, sp.y, b.r * 0.7)) { sp.x = p.x; sp.y = p.y - 70; }
      S.tells.push({ k: 'shade', x: sp.x, y: sp.y, t: 0.55, max: 0.55 }); SND.play('shadow'); b.hidden = true; b.invuln = 0.6; });
    at(b, 0.55, b => { b.x = sp.x; b.y = sp.y; b.hidden = false; burstParts(b.x, b.y, b.r, 14, '#2a2c3a', 0.7); const a = toPl(b); slamAt(b.x, b.y, 120, 0.35, 28, { arc: 0.9, a, col: '150,160,200' }); }); return 1.3; },
  fan(b) { fanAt(b, 0, b.phase >= 2 ? 7 : 5, 0.24, 320, 20); return 1.1; },
  // 8 왕비: 환영 셋과 섞인다. 진짜만 그림자가 있다
  mirror(b) { at(b, 0, b => { S.enemies.filter(e => e.kind === 'illusion').forEach(e => { e.hp = 0; e.quiet = true; });
      const n = b.phase >= 2 ? 4 : 3, pos = [b, ...Array.from({ length: n }, () => freeSpot(140))].map(o => ({ x: o.x, y: o.y })).sort(() => Math.random() - 0.5);
      b.x = pos[0].x; b.y = pos[0].y; for (let i = 1; i < pos.length; i++) { const e = spawnEnemy('illusion', pos[i].x, pos[i].y, 0); e.state = 'move'; e.r = b.r; e.mimic = b; } }); return 1.4; },
  blinkSlam(b) { const p = S.p; at(b, 0, b => { const s = freeSpot(90); b.x = s.x; b.y = s.y; slamAt(p.x, p.y, 100, 0.7, 30); }); return 1.1; },
  // 9 빛을 먹는 자: 어둠 속 내려찍기, 두 겹 파동, 끌어당겨 삼키기
  void(b) { const p = S.p, n = b.phase >= 2 ? 4 : 3; for (let i = 0; i < n; i++) at(b, i * 0.45, () => slamAt(p.x, p.y, 85, 0.7, 28, { col: '150,90,230' })); return n * 0.45 + 0.8; },
  ring2(b) { ringFrom(b, 0, b.x, b.y, { col: '150,90,230' }); ringFrom(b, 0.45, b.x, b.y, { col: '150,90,230' }); return 1.4; },
  devour(b) { at(b, 0, b => { b.pull = 1.5; slamAt(b.x, b.y, 125, 1.5, 40, { col: '150,90,230' }); }); return 2.0; },
};
function genPick(b) {
  const B = BOSSN[b.stage], list = B.pats[Math.min(b.phase, B.pats.length) - 1], opts = list.filter(x => x !== b.last);
  const k = opts[Math.floor(Math.random() * opts.length)] || list[0]; b.last = k; b.clip = null; return k;
}
function genPhase(b) {
  const B = BOSSN[b.stage], next = B.phases[b.phase - 1];
  if (next == null || b.hp > b.maxHp * next) return;
  b.phase++; SND.phase2(); b.invuln = 1.6; b.state = 'roar'; b.timer = 1.6; b.q = []; b.moveT = 0; b.parry = 0; b.leap = null; b.z = 0; b.clip = null; S.slams = []; S.tells = [];
  BFX.PHASE[b.stage](b);   // v11 페이즈가 넘어가면 보스마다 다른 큰 공격(같은 파동 대신)
  if (b.stage === 6 || (b.stage === 10 && b.phase === 2)) placeProps('furnace', 2);   // 화로를 다시 지핀다
}
// 보스가 맞을 때(game.js damage에서 부름). false = 막힘
function genOnHit(b, dmg, dir) {
  if (b.parry > 0) { b.parry = 0; SND.play('block'); slamAt(b.x, b.y, b.stage === 4 ? 290 : 125, b.stage === 4 ? 0.3 : 0.25, 30, { arc: b.stage === 4 ? 1.4 : 1.25, a: toPl(b), col: '225,232,255' }); S.fx.push({ type: 'spark', x: b.x, y: b.y, dir, t: 0.2, max: 0.2, dim: true }); return false; }   // 받아치기
  if (b.stage === 9) { S.lightK = Math.min(1, (S.lightK ?? 1) + STAGE_CFG.blind.gain); burstParts(b.x, b.y, b.r, 6, '#fff0b0', 0.8, toPl(b) + Math.PI); }   // 때리면 빛을 되찾는다(빛 조각이 튀어나온다)
  if (S.enemies.some(e => e.kind === 'illusion')) S.enemies.forEach(e => { if (e.kind === 'illusion') { e.hp = 0; e.quiet = true; burstParts(e.x, e.y, e.r, 10, '#c8d0ff', 0.7); } });   // 진짜를 치면 환영이 깨진다
  return true;
}
const slamHits = (s, x, y, rad) => Math.hypot(s.x - x, s.y - y) < s.r + rad && (!s.arc || Math.abs(angDiff(Math.atan2(y - s.y, x - s.x), s.a)) < s.arc + rad / Math.max(30, Math.hypot(s.x - x, s.y - y)));
const furnaceArmor = b => b.gen && S.enemies.some(e => e.kind === 'furnace' && e.state !== 'spawn');
// 7 그림자는 빛 밖에서 반쯤 비친다(다치지 않음), 8 환영은 가늘게 일렁인다
const bossAlpha = e => e.kind === 'boss' && e.stage === 7 && S.lights7 && !inLight(e) ? 0.4 : e.kind === 'illusion' ? 0.78 + Math.sin(S.t * 9 + e.x) * 0.16 : 1;
const inLight = b => !S.lights7 || S.lights7.some(l => Math.hypot(l.x - b.x, l.y - b.y) < l.r);
// v11.5 다가오기만 하지 않고 나를 노려보며 옆으로 돌아 위쪽에 선다(그러면 얼굴이 이쪽을 향한다)
function stalk(b, sp, keep, dt, d, toP) {
  const off = angDiff(-Math.PI / 2, toP + Math.PI), near = d < keep + 130, c = near && Math.abs(off) > 0.9 ? Math.sign(off) * 1.5 : 0, r = d > keep ? 1 : 0, vx = Math.cos(toP) * r - Math.sin(toP + Math.PI) * c, vy = Math.sin(toP) * r + Math.cos(toP + Math.PI) * c, L = Math.hypot(vx, vy);
  if (L > 0) moveBody(b, vx / L * sp * (c ? 1.6 : 1) * dt, vy / L * sp * (c ? 1.6 : 1) * dt, b.r * 0.7);
}
function updateBossN(b, dt, d, toP) {
  const B = BOSSN[b.stage], p = S.p;
  b.invuln -= dt; b.parry = (b.parry || 0) - dt;
  if (b.stage === 7 && !inLight(b)) b.invuln = Math.max(b.invuln, 0.05);   // 빛 밖에서는 다치지 않는다
  if (b.pull > 0) { b.pull -= dt; const a = Math.atan2(b.y - p.y, b.x - p.x);
    for (let i = 0; i < 3; i++) { const q = Math.random() * 6.28, R = 90 + Math.random() * 120; addPart(b.x + Math.cos(q) * R, b.y + Math.sin(q) * R, 10, -Math.cos(q) * R * 2.2, -Math.sin(q) * R * 2.2, 0, 0.4, i ? '#8a5ae0' : '#e0d0ff', 2.5, true); }   /* 빛이 빨려 든다 */ if (!(p.dodging > 0)) moveBody(p, Math.cos(a) * 130 * dt, Math.sin(a) * 130 * dt, p.size / 2); }
  if (b.groggy > 0) { b.groggy -= dt; if (b.groggy <= 0) { b.state = 'idle'; b.timer = 0.6; } return; }   // 화로가 꺼져 휘청인다
  if (b.state === 'roar') { if (b.timer <= 0) { b.state = 'idle'; b.timer = 0.4; } return; }
  for (const it of b.q) { it.t -= dt; if (it.t <= 0 && !it.done) { it.done = true; it.fn(b); } } b.q = b.q.filter(it => !it.done);
  if (b.leap) { const L = b.leap; L.t += dt; const k = Math.min(1, L.t / L.d), e = k * k * (3 - 2 * k); b.x = L.x0 + (L.x - L.x0) * e; b.y = L.y0 + (L.y - L.y0) * e; b.z = Math.sin(Math.PI * Math.pow(k, 0.8)) * 210; b.invuln = Math.max(b.invuln, 0.05); if (k >= 1) { b.leap = null; b.z = 0; freeBody(b, b.r * 0.7); } return; }   // 처형: 하늘로 뛰었다 떨어진다
  if (b.moveT > 0) { b.moveT -= dt; const blocked = moveBody(b, b.vx * dt, b.vy * dt, b.r * 0.7);
    if (!b.hitDone && Math.hypot(p.x - b.x, p.y - b.y) < b.r + p.size / 2 && hitPlayer(b.dashDmg || 30, Math.atan2(b.vy, b.vx))) b.hitDone = true;
    if (blocked) b.moveT = 0; return; }
  if (b.state === 'idle') {
    if (b.opening > 0) return;   // 틈: 숨을 고르며 서 있다
    if (B.speed && !b.hidden) stalk(b, B.speed, B.keep, dt, d, toP);
    if (b.timer <= 0) { b.state = 'act'; b.timer = PAT[genPick(b)](b); SND.play('tell'); }
  } else if (b.state === 'act' && b.timer <= 0 && !b.q.length) { bossRest(b, B.idle[Math.min(b.phase, B.idle.length) - 1]); }
}
function genThreat(b, win, hitPath) {
  if (b.moveT > 0 && !b.hitDone && hitPath(b.x, b.y, b.vx, b.vy, b.r, 0)) return true;
  for (const t of S.tells) if (t.k === 'line' && t.b === b && t.t <= win && hitPath(t.x, t.y, Math.cos(t.aim) * t.sp, Math.sin(t.aim) * t.sp, b.r, t.t)) return true;
  return false;
}

// ---------------- 그리기 ----------------
function drawStageFloor(g) {   // 바닥에 깔리는 것(무너지는 바닥·순간이동 판·빛 웅덩이·시선)
  if (S.mode !== 'dungeon') return;
  BFX.scars(g);
  if (S.arena) TELL.abyss(g, S.arena);
  for (const q of S.pads) BFX.pad(g, q);
  BFX.lightFloor(g);   // 빛 웅덩이: 여기서만 그림자를 벨 수 있다
  for (const e of S.enemies) if (e.kind === 'eye' && e.state !== 'spawn') BFX.eyeCone(g, e);
}
function drawStageTells(g) {   // 예고(어둠 위)
  if (S.mode !== 'dungeon') return;
  for (const t of S.tells || []) { const k = Math.min(1, 1 - t.t / t.max);
    if (t.k === 'line') ART.telegraph(g, t.x, t.y, t.aim, t.len, t.w, k);
    if (t.k === 'ring') ART.ringTell(g, { x: t.x, y: t.y, r: t.r }, k);
    if (t.k === 'fan') for (let i = 0; i < t.n; i++) ART.telegraph(g, t.x, t.y, t.aim + (i - (t.n - 1) / 2) * t.spread, 260, 5, k);
    if (t.k === 'bell') BFX.bell(g, t);   // 종: 남은 울림만큼 촛불
    if (t.k === 'circle') BFX.circle(g, t, k);
    if (t.k === 'shade') BFX.shade(g, t, k);
    if (t.k === 'form' && S.enemies.includes(t.b)) BFX.form(g, t.b, t.f, k); }
  BFX.lightUp(g);
  const boss = S.enemies.find(o => o.kind === 'boss' && !o.hidden && o.state !== 'spawn');
  if (boss) for (const e of S.enemies) if (e.state !== 'spawn') { if (e.kind === 'furnace') BFX.fireChain(g, e, boss); if (e.kind === 'tomb') BFX.soul(g, e, boss); }
  for (const b of S.enemies) if (b.kind === 'boss' && b.gen && !b.hidden) {
    if (b.parry > 0) BFX.parry(g, b);   // 받아치기 자세: 치면 반격
    if (furnaceArmor(b)) BFX.fireArmor(g, b);   // 불꽃 갑옷
    if (b.groggy > 0) BFX.groggy(g, b);
  }
}
// 진짜 보스 판별용: 환영은 그림자가 없다(art.js enemy에서 씀)
const castsShadow = e => e.kind !== 'illusion';

// ---------------- 던전 선택창 (다크소울의 화톳불 이동처럼: 왼쪽 목록, 오른쪽 설명) ----------------
let stPick = null;
function openStageSelect() {
  const open = Object.keys(STAGE_INFO).map(Number).filter(stageOpen);
  if (stPick == null || !stageOpen(stPick)) stPick = open[open.length - 1];
  const I = STAGE_INFO[stPick], done = PROG.frags.includes(stPick), my = PROG.job ? jobLv(PROG.job) : 1, lit = PROG.lit.includes(stPick);
  const st = PROG.stain && PROG.stain.stage === stPick ? PROG.stain : null;
  menuOpen('panel', `<div class="sm-panel"><div class="sm-top"><span class="sm-cap">심연</span><button class="sm-x" data-a="back">닫기</button></div>
    <div class="sm-split"><div class="sm-col sm-scroll">${Object.keys(STAGE_INFO).map(Number).map(n => { const on = stageOpen(n);
      return `<button class="sm-item${n === stPick ? ' on' : ''}" data-st="${n}" ${on ? '' : 'disabled'}><b>${on ? STAGE_INFO[n].name : '닫힌 문'}</b><small>${PROG.frags.includes(n) ? '<i class="sm-seal">◆</i>' : on ? 'Lv ' + STAGE_INFO[n].lv : ''}</small></button>`; }).join('')}</div>
    <div class="sm-body">
      <div class="sm-h">${I.name}</div><div class="sm-sub">지하 ${stPick}층</div><hr>
      <table class="sm-st"><tr><td>위협</td><td>${I.gim}</td></tr><tr><td>주인</td><td>${done ? '<s class="sm-gone">' + BOSSES[stPick].name + '</s> <span class="sm-dim">· 이름을 삼켰다</span>' : BOSSES[stPick].name}</td></tr>
        ${recRow(stPick)}<tr><td>권장</td><td>Lv ${I.lv} <span class="${my >= I.lv ? 'sm-dim' : 'sm-warn'}">· 나는 Lv ${my}</span></td></tr>
        ${st ? `<tr><td>두고 온 것</td><td>경험치 ${st.xp} <span class="sm-dim">· ${st.room + 1}번째 방</span></td></tr>` : ''}</table>
      ${done && typeof LORE !== 'undefined' && LORE[stPick] ? `<p class="sm-dim">${LORE[stPick].clue}</p>` : ''}
      <div class="sm-btns">${lit ? '<button class="sm-item" data-a="fire">화톳불에서</button>' : ''}<button class="sm-item t-go" data-a="go">입구에서</button></div>
    </div></div></div>`, M => {
    M.querySelector('[data-a=back]').onclick = menuClose;
    M.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { stPick = +b.dataset.st; openStageSelect(); });
    M.querySelector('[data-a=go]').onclick = () => { menuClose(); SND.play('door'); reset('dungeon', stPick); };
    const f = M.querySelector('[data-a=fire]'); if (f) f.onclick = () => { menuClose(); reset('dungeon', stPick, DUNGEONS[stPick].findIndex(r => r.rest)); };
  });
}
// 칭호: 누구를 쓰러뜨렸는가
const josa = w => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c % 28 ? '을' : '를'; };
const titles = () => PROG.frags.slice().sort((a, b) => a - b).map(n => BOSSES[n].name + '의 이름을 삼킨 자');
