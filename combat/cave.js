// v6.2 1단계 잿빛 통로를 긴 동굴로: 동굴 입구 → 길목 → 갈림길 → 화톳불 → 성문 앞 길 → 성문 앞(보스)
// 방은 넓은 고정 지도, 적은 무리(pack)로 길목마다 웅크리고 있다가 다가가면 일어난다. 살아 있는 적이 있으면 출구 창살이 내려간다.
// 몹은 재료(쇳조각: 화톳불에서 약병을 데운다)와 드물게 유물(작은 힘)을 떨군다.
'use strict';
const CAVE1_A = [
  '################################################',
  '####T##############################T####G#######',
  '###.....##########T##########.............######',
  '##.......#######.....#######...............#####',
  '#.........#####.......#####.....P....P......####',
  '#..........###.........###..................####',
  '#...........#...........#........#####......####',
  '##..........................P...######.......###',
  '###.......P..............................###.###',
  '####...................###........##.....#..P.##',
  '#####........##.......#####......####.........##',
  '######......####.....#######....######........##',
  '########...######...#########..########.....####',
  '################################################'
];
const CAVE1_B = [
  '########################################',
  '#####T#######################G##########',
  '####......###############..........#####',
  '###........####T########............####',
  '###....P....#.....#####......P.......###',
  '###.........#.......###..............###',
  '####.......##........##.....#####....###',
  '#####.....###...P.....#....#######..####',
  '######...####.........#...#########.####',
  '#######.#####..........#..##########.###',
  '#######.######...............######...##',
  '#######..#####.................####...##',
  '########..####.......P..........##....##',
  '#########......................P......##',
  '##########.......#####...............###',
  '###########.....#######.............####',
  '############...#########...........#####',
  '#############.##########...........#####',
  '#############..########............#####',
  '##############.........#............####',
  '########################...P....P...####',
  '########################............####',
  '########################################'
];
const CAVE1_REST = [
  '########################',
  '#####T#####G#####T######',
  '####...............#####',
  '###.................####',
  '##...................###',
  '##.........C.........###',
  '##...................###',
  '###..P...........P..####',
  '####...............#####',
  '#####.............######',
  '########################'
];
const CAVE1_C = [
  '##################################################',
  '######T#########T#########T#########T#######G#####',
  '#####......##.......####.......####..........#####',
  '####........#.......####...P...####.........######',
  '###...P.....................................######',
  '###....................P..........P.........######',
  '###.........P.......####.......####....P....######',
  '####........##......####.......####.........######',
  '#####......####....######.....######.......#######',
  '##################################################'
];
const CAVE1_BOSS = [
  '##########################',
  '####T####T#QQQ#T####T#####',
  '###....................###',
  '##......................##',
  '##....P............P....##',
  '##......................##',
  '##......................##',
  '##......................##',
  '##....P............P....##',
  '###....................###',
  '####..................####',
  '##########################'
];

[CAVE1_A, CAVE1_B, CAVE1_REST, CAVE1_C, CAVE1_BOSS].forEach(mp => { mp.cave = true; });
DUNGEONS[1] = [
  { name: '동굴 입구', map: CAVE1_A, start: [4, 7], waves: [],
    packs: [{ at: [20, 4], kinds: ['charger', 'charger'] }, { at: [30, 5], kinds: ['charger', 'shooter', 'charger'] },
            { at: [44, 10], kinds: ['shooter', 'charger'] }, { at: [40, 4], kinds: ['shield', 'charger'] }] },
  { name: '갈림길', map: CAVE1_B, start: [28, 20], waves: [], chest: [4, 3],
    packs: [{ at: [26, 13], kinds: ['charger', 'charger'] }, { at: [16, 13], kinds: ['charger', 'shooter', 'charger'] },
            { at: [7, 5], kinds: ['brute', 'shooter'] }, { at: [36, 10], kinds: ['shield', 'charger'] }, { at: [30, 4], kinds: ['shooter', 'shooter', 'charger'] }] },
  { name: '잿불 쉼터', map: CAVE1_REST, start: [11, 8], rest: true },
  { name: '성문 앞 길', map: CAVE1_C, start: [5, 6], waves: [],
    packs: [{ at: [14, 4], kinds: ['shield', 'charger'] }, { at: [27, 4], kinds: ['shooter', 'charger', 'shooter'] },
            { at: [40, 5], kinds: ['shield', 'shield', 'brute'] }] },
  { name: '성문 앞', map: CAVE1_BOSS, start: [13, 9], boss: true } ];
// ---------------- v6.4 2~10단계도 같은 긴 동굴 짜임으로 ----------------
// 1단계 동굴 네 구역을 바탕으로(짝수 단계는 좌우를 뒤집어) 단계 기믹 칸을 흩뿌린다. 보스방은 단계마다 원래 방 그대로.
function caveRng(seed) { let x = seed * 2654435761 >>> 0; return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296); }
function caveVariant(n, R, idx) {
  const flip = n % 2 === 0, w = R.map[0].length, fx = x => flip ? w - 1 - x : x, r = caveRng(n * 31 + idx * 7 + 3);
  const m = R.map.map(row => (flip ? [...row].reverse() : [...row]));
  const at = c => [fx(c[0]), c[1]], keep = [R.start, R.chest, ...(R.packs || []).map(k => k.at)].filter(Boolean).map(at);
  const far = (x, y, d) => keep.every(([a, b]) => Math.abs(a - x) + Math.abs(b - y) >= d) && !m.slice(Math.max(0, y - 2), y + 1).some(row => /[GTQ]/.test(row.slice(Math.max(0, x - 1), x + 2).join('')));
  const open8 = (x, y) => [-1, 0, 1].every(dy => [-1, 0, 1].every(dx => (m[y + dy] || [])[x + dx] === '.'));
  const floors = []; m.forEach((row, y) => row.forEach((c, x) => { if (c === '.') floors.push([x, y]); }));
  const pick = () => floors[Math.floor(r() * floors.length)];
  const blob = (ch, count, rad) => { for (let i = 0; i < count; i++) { let t = 0, c; do { c = pick(); t++; } while (!far(c[0], c[1], 4) && t < 60);
      for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad - 1; dx <= rad + 1; dx++) { const x = c[0] + dx, y = c[1] + dy;
        if ((m[y] || [])[x] === '.' && dx * dx / ((rad + 1.2) ** 2) + dy * dy / ((rad + 0.6) ** 2) <= 1 && far(x, y, 2)) m[y][x] = ch; } } };
  const solo = (ch, count) => { for (let i = 0, t = 0; i < count && t < 400; t++) { const c = pick(); if (open8(c[0], c[1]) && far(c[0], c[1], 3)) { m[c[1]][c[0]] = ch; i++; } } };
  const pads = () => { const L = floors.filter(([x, y]) => open8(x, y) && far(x, y, 4)); if (L.length < 2) return; L.sort((a, b) => a[0] - b[0]);
    const a = L[Math.floor(L.length * 0.15)], b = L[Math.floor(L.length * 0.85)]; m[a[1]][a[0]] = 'O'; m[b[1]][b[0]] = 'O'; };
  if (!R.rest) {
    if (n === 2) { blob('S', 4, 1); solo('R', 5); }
    if (n === 3) blob('W', 5, 2);
    if (n === 5) solo('P', 6);
    if (n === 8) pads();
    if (n === 10) { blob('S', 2, 1); blob('W', 2, 1); pads(); }
  } else if (n === 2) solo('R', 2);
  const map = m.map(row => row.join('')); map.cave = true;
  const out = { ...R, map, start: at(R.start) }; if (R.chest) out.chest = at(R.chest);
  if (R.packs) out.packs = R.packs.map(k => ({ ...k, at: at(k.at) }));
  return out;
}
const CAVE_NAMES = { 0: n => STAGE_INFO[n].name, 1: () => '갈림길', 2: () => '화톳불', 3: () => '안쪽 길' };
for (let n = 2; n <= 10; n++) {
  const old = DUNGEONS[n], fights = old.filter(R => R.waves).flatMap(R => R.waves), boss = old.find(R => R.boss), flags = old.find(R => R.waves) || {};
  const heavy = fights.find(l => l.includes('brute')) || fights[fights.length - 1];
  const rooms = DUNGEONS[1].slice(0, 4).map((R, i) => {
    const V = caveVariant(n, R, i); V.name = CAVE_NAMES[i](n);
    if (V.packs) V.packs = V.packs.map((k, j, all) => ({ at: k.at, kinds: (i === 3 && j === all.length - 1) ? heavy : fights[(i * 5 + j) % fights.length] }));
    if (!R.rest) { V.fire = !!flags.fire; V.blind = !!flags.blind; }
    return V; });
  DUNGEONS[n] = [...rooms, boss];
}
// ---------------- v6.5 2~4단계 고유 지도 (지하묘지: 묘실 회랑 / 저수지: 물길과 다리 / 성채: 무너진 성벽과 성탑) ----------------
const OWN_MAPS = {
  2: [
    { name: '잊혀진 지하묘지', start: [3, 7], waves: [], packs: [{ at: [19, 7], kinds: ['corpse', 'corpse'] }, { at: [27, 3], kinds: ['corpse', 'shooter'] }, { at: [33, 11], kinds: ['corpse', 'corpse', 'shield'] }, { at: [43, 7], kinds: ['shooter', 'corpse'] }],
      map: [
      '################################################',
      '#########T###########T#####T#####T#########G####',
      '#########.....###.....###.....###.....###.....##',
      '#########.R.R.###.R.R.###.R.R.###.R.R.###.....##',
      '###T#####.....###.....###.....###.....###.....##',
      '#......##T#.###T###.#T#####.#####T#.###T#..R..##',
      '#...................................SS........##',
      '#..............SSS..................SS........##',
      '#.............................................##',
      '#......#######..#####T#..#######..#######.....##',
      '############......###......###......############',
      '############.SSSS.###.SSSS.###.SSSS.############',
      '############.SSSS.###.SSSS.###.SSSS.############',
      '################################################',
      '################################################'] },
    { name: '납골당 갈림길', start: [19, 18], chest: [3, 4], waves: [], packs: [{ at: [19, 11], kinds: ['corpse', 'corpse', 'shooter'] }, { at: [19, 4], kinds: ['corpse', 'shield'] }, { at: [5, 5], kinds: ['brute', 'corpse'] }, { at: [30, 9], kinds: ['corpse', 'shooter'] }, { at: [34, 4], kinds: ['corpse', 'corpse', 'brute'] }],
      map: [
      '########################################',
      '##################################G#####',
      '###T#####T###########T##########.....###',
      '##........######........########.....###',
      '##...R.R..######.R....R.########.....###',
      '##........######..SSSS..########.SSS.###',
      '##.SSSS...######..SSSS..########.SSS.###',
      '##.SSSS...#####T###..T##########.....###',
      '##.SSSS...###..............T####.....###',
      '####..........R..R..R..R...........#####',
      '####...............................#####',
      '#############..R..R..R..R..#############',
      '#############..............#############',
      '##################....##################',
      '##################....##################',
      '##################....##################',
      '##################....##################',
      '##################....##################',
      '##################....##################',
      '##################....##################',
      '########################################'] },
    { name: '묘지기의 길', start: [2, 6], waves: [], packs: [{ at: [12, 5], kinds: ['corpse', 'shield'] }, { at: [24, 5], kinds: ['corpse', 'corpse', 'shooter'] }, { at: [38, 5], kinds: ['brute', 'shield', 'corpse'] }],
      map: [
      '##############################################',
      '#########################################G####',
      '###T#####T#####T#####T#####T#####T#####T....##',
      '#...........................................##',
      '#....R...R...R...R...R...R...R...R...R......##',
      '#.........SSSS........SSSS.....SSSS.........##',
      '#.........SSSS........SSSS.....SSSS.........##',
      '#......R...R...R...R...R...R...R...R...R....##',
      '#...........................................##',
      '##############################################',
      '##############################################'] },
  ],
  3: [
    { name: '고요한 저수지', start: [3, 10], waves: [], packs: [{ at: [16, 4], kinds: ['charger', 'shooter'] }, { at: [24, 7], kinds: ['charger', 'charger'] }, { at: [29, 10], kinds: ['shooter', 'shooter'] }, { at: [42, 5], kinds: ['shield', 'charger'] }],
      map: [
      '################################################',
      '###T#####T#####T#####T#####T#####T#####T###G####',
      '#....WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW......##',
      '#....WWWWWWWWW.....WWWWWWWWWWWWWWWWWWWWW......##',
      '#....WWWWWW##W.....WWT#WWWWWWWWWWW##WWWW......##',
      '#....WWWWWWWWW.....WWWWWWWWWWWWWWWWWWWWW......##',
      '#....WWWWWWWWWWW.WWWWWWWWWWWWWWWWWWWWWWW......##',
      '#....WWW......................................##',
      '#....WWWWWWWPWWWWWWWPWWWWWPW.WWWWWWWPWWW......##',
      '#........WWWWWWWWWWWWWWWWW......WWWWWWWWWWWWWW##',
      '#........WW##WWWWWWWWT#WWW......WW##WWWWWWWWWW##',
      '#........WWWWWWWWWWWWWWWWW......WWWWWWWWWWWWWW##',
      '#........WWWWWWWWWWWWWWWWW......WWWWWWWWWWWWWW##',
      '################################################',
      '################################################'] },
    { name: '수문 갈림길', start: [19, 18], chest: [3, 3], waves: [], packs: [{ at: [19, 13], kinds: ['charger', 'charger'] }, { at: [20, 10], kinds: ['shooter', 'brute'] }, { at: [4, 4], kinds: ['shield', 'shooter'] }, { at: [30, 8], kinds: ['charger', 'shooter'] }, { at: [33, 4], kinds: ['brute', 'charger', 'charger'] }],
      map: [
      '########################################',
      '###T#############################G######',
      '##WWWWWWW############T#########WW..WW###',
      '##W...WWW##########WWWW########WW..WW###',
      '##W...WWW##########W..W########WW..WW###',
      '##WW.WWWW##########W..W########WW..WW###',
      '##WW.WWWW##########W..W########WW..WW###',
      '##WW.WWWWT#####T###W..W####T###WW..WW###',
      '###.........WWWWWWWW..WWWWWW......######',
      '###.........WWWWWWWW..WWWWWW......######',
      '############WWWWW......WWWWW############',
      '############WWWWW......WWWWW############',
      '############WWWWWWWWWWWWWWWW############',
      '############W..............W############',
      '#################......#################',
      '#################......#################',
      '#################......#################',
      '#################......#################',
      '#################......#################',
      '#################......#################',
      '########################################'] },
    { name: '둑길', start: [2, 6], waves: [], packs: [{ at: [12, 3], kinds: ['charger', 'shooter'] }, { at: [26, 3], kinds: ['charger', 'charger', 'shooter'] }, { at: [38, 3], kinds: ['brute', 'shield', 'charger'] }],
      map: [
      '##############################################',
      '###T#####T#####T#####T#####T#####T#######G####',
      '#WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW....W#',
      '#...........................................W#',
      '#...........................................W#',
      '#...WW##WWWWW##WWWWW##WWWWW##WWWWW##WWWWWWWWW#',
      '#...WW##WWWWW##WWWWW##WWWWW##WWWWW##WWWWWWWWW#',
      '#...WW##WWWWW##WWWWW#TWWWWWT#WWWWW##WWWWWWWWW#',
      '#...WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW#',
      '##############################################',
      '##############################################'] },
  ],
  4: [
    { name: '부러진 성채', start: [2, 11], waves: [], packs: [{ at: [8, 6], kinds: ['charger', 'charger'] }, { at: [19, 6], kinds: ['charger', 'shooter', 'shield'] }, { at: [32, 8], kinds: ['brute', 'charger'] }, { at: [42, 6], kinds: ['shield', 'shooter'] }],
      map: [
      '################################################',
      '###T#####T#####T#####T#####T#####T#####T####G###',
      '#...........#.............#...........#.......##',
      '#...###.....#.............#....###....#.......##',
      '#...###.....#.......P.....#....##T....#....P..##',
      '#.........................#...........#.......##',
      '#.........................#...........#.......##',
      '#...........#.................................##',
      '#...........#.................................##',
      '#......P....#....###......#...........#..###..##',
      '#................###..P...........P......###..##',
      '#.............................................##',
      '#...........#.............#...........#.......##',
      '################################################',
      '################################################'] },
    { name: '안뜰 갈림길', start: [19, 18], chest: [5, 4], waves: [], packs: [{ at: [19, 14], kinds: ['charger', 'charger', 'shooter'] }, { at: [19, 6], kinds: ['shield', 'charger'] }, { at: [4, 8], kinds: ['brute', 'shooter'] }, { at: [28, 8], kinds: ['shield', 'shooter'] }, { at: [32, 3], kinds: ['brute', 'charger', 'charger'] }],
      map: [
      '########################################',
      '###T#####T#################T####G#######',
      '###..........##############..........###',
      '###..........##T#####T#####..........###',
      '###....####..#............#..######..###',
      '###....####......P....P......##..##..###',
      '###..######..................##..##..###',
      '###..####T#..#............#..##..T#..###',
      '###..........########T#####..........###',
      '###..........##T##....#####..........###',
      '#############...............############',
      '#############...............############',
      '###############..........###############',
      '###############..........###############',
      '###############..........###############',
      '###############..........###############',
      '###############..........###############',
      '###############..........###############',
      '###############..........###############',
      '###############..........###############',
      '########################################'] },
    { name: '성벽 위 길', start: [2, 5], waves: [], packs: [{ at: [13, 5], kinds: ['shield', 'charger'] }, { at: [25, 5], kinds: ['charger', 'shooter', 'charger'] }, { at: [38, 5], kinds: ['brute', 'shield', 'shield'] }],
      map: [
      '##############################################',
      '#########################################G####',
      '#########T#####T#######################T....##',
      '###T..###..###..###..T##..#T#..##T..###.....##',
      '#...........................................##',
      '#...........................................##',
      '#...........................................##',
      '#######...######...######...######...#########',
      '#######...######...######...######...#########',
      '##############################################',
      '##############################################'] },
  ],
};
for (const n in OWN_MAPS) {
  const [A, B, C] = OWN_MAPS[n].map(R => { R.map.cave = true; return R; }), rest = DUNGEONS[n][2];
  DUNGEONS[n] = [A, B, rest, C, DUNGEONS[n][4]];
}
const PACK_R = 300;   // 이만큼 다가가면 무리가 일어난다
// 첫 방 바닥 새김 글 자리(동굴 입구)
FLOOR_MSGS[0].x = TILE * 5.5; FLOOR_MSGS[0].y = TILE * 9.4;
FLOOR_MSGS[1].x = TILE * 9.5; FLOOR_MSGS[1].y = TILE * 10.4;
FLOOR_MSGS[2].x = TILE * 11.5; FLOOR_MSGS[2].y = TILE * 6.4;

// ---------------- 방 들어갈 때: 시작 자리·무리 ----------------
const _caveEnter = stageEnter;
stageEnter = function (R) {
  _caveEnter(R);
  S.loot = []; S.packs = (R.packs || []).map(k => ({ ...k, on: false }));
  if (R.start) { const p = S.p; p.x = R.start[0] * TILE + TILE / 2; p.y = R.start[1] * TILE + TILE / 2; if (S.golem) { S.golem.x = p.x + 40; S.golem.y = p.y; }
    cam.x = p.x; cam.y = p.y; }
  S.area = R.name ? { text: R.name, t: 3 } : null;
  const st = PROG.stain; if (st && st.stage === S.stage && st.room === S.room && hitsWall(st.x, st.y, 4) && R.start) { st.x = S.p.x + 30; st.y = S.p.y; saveProg(); }   // 예전 지도에 남긴 자리가 벽 속이면 입구로
};
function wakePack(k) {
  k.on = true;
  k.kinds.forEach((kind, i) => { let x, y, n = 0;
    do { const a = i / k.kinds.length * 6.283 + Math.random() * 0.6, d = 20 + Math.random() * 50; x = (k.at[0] + 0.5) * TILE + Math.cos(a) * d; y = (k.at[1] + 0.5) * TILE + Math.sin(a) * d; n++; }
    while (hitsWall(x, y, 22) && n < 40);
    if (n >= 40) { x = (k.at[0] + 0.5) * TILE; y = (k.at[1] + 0.5) * TILE; }
    spawnEnemy(kind, x, y, 0.35 + i * 0.2); });
}
// ---------------- 떨군 것 ----------------
const DROP = { iron: { charger: 0.35, shooter: 0.35, shield: 0.6, brute: 1, corpse: 0.3 }, relic: { charger: 0.02, shooter: 0.02, shield: 0.04, brute: 0.2 } };
function dropLoot(e) {
  if (S.mode !== 'dungeon' || S.bossSpawned || e.noLoot || (e.kind === 'corpse' && onSwamp(e.x, e.y) && !(e.onFire > 0)) || e.kind === 'boss' || e.kind === 'illusion' || e.kind === 'tomb' || e.kind === 'furnace') return;
  const own = new Set([...(PROG.relics || []), ...S.loot.filter(l => l.relic).map(l => l.relic)]), left = Object.keys(RELICS).filter(id => !own.has(id) && !RELICS[id].boss && (!RELICS[id].job || RELICS[id].job === PROG.job));
  if (left.length && Math.random() < (DROP.relic[e.kind] || 0)) { S.loot.push(lootSpot({ x: e.x, y: e.y, relic: left[Math.floor(Math.random() * left.length)], t: 0 })); return; }
  const n = e.kind === 'brute' ? 2 : Math.random() < (DROP.iron[e.kind] || 0) ? 1 : 0;
  for (let i = 0; i < n; i++) S.loot.push(lootSpot({ x: e.x + (i ? 14 : 0), y: e.y + (i ? 6 : 0), iron: 1, t: 0 }));
}
function lootSpot(o) { for (let i = 0; i < 6 && hitsWall(o.x, o.y, 10); i++) { o.x += (S.p.x - o.x) / 2; o.y += (S.p.y - o.y) / 2; } return o; }   // 벽·기둥 속에 떨어지면 내 쪽으로 끌어온다
const _cavePropDeath = propDeath;
propDeath = function (e) { _cavePropDeath(e); dropLoot(e); };
// ---------------- 매 프레임 ----------------
const _caveUpdate = updateStage;
updateStage = function (dt) {
  _caveUpdate(dt);
  if (S.area) { S.area.t -= dt; if (S.area.t <= 0) S.area = null; }
  if (S.mode !== 'dungeon' || S.dead) return;
  const p = S.p;
  if (MAP.cave) { if (hitsWall(p.x, p.y, 6)) { if (p.safe) { p.x = p.safe.x; p.y = p.safe.y; } } else p.safe = { x: p.x, y: p.y }; }   // 어떤 일이 있어도 벽 속으로는 못 들어간다
  for (const k of S.packs || []) if (!k.on && Math.hypot((k.at[0] + 0.5) * TILE - p.x, (k.at[1] + 0.5) * TILE - p.y) < PACK_R) wakePack(k);
  if (S.packs && S.packs.length && !S.bossSpawned) S.cleared = !S.enemies.length;   // 살아 있는 적이 있으면 출구가 닫힌다
  for (const l of S.loot || []) { l.t += dt;
    if (l.t > 0.4 && Math.hypot(l.x - p.x, l.y - p.y) < 30) { l.got = true; SND.play('pickup');
      if (l.iron) { PROG.mats.iron = (PROG.mats.iron || 0) + 1; S.runIron = (S.runIron || 0) + 1; }
      if (l.relic && !PROG.relics.includes(l.relic)) { PROG.relics.push(l.relic); S.runNew.push(RELICS[l.relic].name); p.maxHp = maxHp();
        S.fx.push({ type: 'nova', x: l.x, y: l.y, R: 60, color: '#ffd88a', t: 0.45, max: 0.45 }); S.relicNote = { text: RELICS[l.relic].name, t: 2.6 }; }
      saveProg(); } }
  if (S.loot) S.loot = S.loot.filter(l => !l.got);
  if (S.relicNote) { S.relicNote.t -= dt; if (S.relicNote.t <= 0) S.relicNote = null; }
};
// ---------------- 그리기: 떨군 것(어둠 위에서 반짝), 장소 이름(위쪽 한 줄) ----------------
const _caveTells = drawStageTells;
drawStageTells = function (g) {
  _caveTells(g);
  for (const l of S.loot || []) {
    const tw = 0.6 + 0.4 * Math.sin(S.t * 5 + l.x), up = Math.min(1, l.t * 4), s = l.relic ? 7 : 4.5, c = l.relic ? '#ffd88a' : '#c8ccd8';
    g.globalAlpha = 0.25 * up; g.fillStyle = c; g.beginPath(); g.arc(l.x, l.y, s * 3, 0, 7); g.fill();
    g.globalAlpha = up * tw; g.fillStyle = c; g.fillRect(l.x - s, l.y - 1, s * 2, 2); g.fillRect(l.x - 1, l.y - s * 1.4, 2, s * 2.8);
    g.globalAlpha = up; g.fillStyle = '#fff'; g.fillRect(l.x - 1.5, l.y - 1.5, 3, 3); g.globalAlpha = 1; }
  const note = S.relicNote || (S.area && !S.msg ? S.area : null);
  if (note) { screenT(); g.globalAlpha = Math.min(1, note.t * 1.5, (3 - note.t) * 3 + 0.2); ART.subtitle(g, vw, note.text); g.globalAlpha = 1; floorT(); }
};
// ---------------- 유물: 처치 회복, 저스트 회복, 보스 보상 ----------------
const _caveGain = gainXp;
gainXp = function (kind) {
  _caveGain(kind);
  if (kind !== 'boss' && hasRelic('tooth') && S.p.hp > 0) S.p.hp = Math.min(S.p.maxHp, S.p.hp + 3);
  if (kind === 'boss') for (const id in RELICS) if (RELICS[id].boss === S.stage && !PROG.relics.includes(id)) { PROG.relics.push(id); S.runNew.push(RELICS[id].name); saveProg(); }
};
const _caveJust = justDodge;
justDodge = function () { const fresh = !S.p.justUsed; _caveJust(); if (fresh && hasRelic('wick')) S.p.hp = Math.min(S.p.maxHp, S.p.hp + 4); };
// ---------------- 끝 화면: 주운 쇳조각 ----------------
const _caveEnd = endLines;
endLines = function () { const out = _caveEnd(); if (S.runIron) out.splice(Math.min(out.length, 2), 0, `쇳조각 +${S.runIron}`); return out; };
// ---------------- 화톳불: 약병 데우기(쇳조각) ----------------
function openFlask(back) {
  const lv = PROG.flaskLv || 0, cost = FLASK_COST[lv], have = PROG.mats.iron || 0, maxed = cost == null;
  menuOpen('panel', `<div class="sm-panel"><div class="sm-top"><span class="sm-cap">약병</span><button class="sm-x" data-a="back">닫기</button></div><div class="sm-body">
    <div class="sm-h">약병 데우기</div><div class="sm-sub">${lv ? '+' + lv : '데우지 않음'}</div><hr>
    <table class="sm-st"><tr><td>회복량</td><td>${potHeal()}${maxed ? '' : ` → ${potHeal() + FLASK_STEP}`}</td></tr>
      <tr><td>쇳조각</td><td>${have}${maxed ? '' : ` <span class="${have >= cost ? 'sm-dim' : 'sm-warn'}">· ${cost}개 든다</span>`}</td></tr></table>
    <p class="sm-dim">${maxed ? '더는 데워지지 않는다.' : '쇳조각을 불에 녹여 약병을 감싼다. 데운 약병은 더 오래 따뜻하다.'}</p>
    ${maxed ? '' : `<button class="sm-item" data-a="warm" ${have >= cost ? '' : 'disabled'}>데운다</button>`}</div></div>`, M => {
    M.querySelector('[data-a=back]').onclick = () => back ? back() : menuClose();
    const b = M.querySelector('[data-a=warm]'); if (b) b.onclick = () => { if ((PROG.mats.iron || 0) < cost) return;
      PROG.mats.iron -= cost; PROG.flaskLv = lv + 1; saveProg(); SND.play('fire'); openFlask(back); };
  });
}
