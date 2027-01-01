// v10 넓은 던전: 고정 지도의 생김새(길·갈림길·기믹 자리)는 그대로 두고 칸을 늘려 길과 방을 넓힌다.
// 벽·바닥·늪·물은 가로 SX배, 세로 SY배. 기둥·횃불·문·판처럼 하나짜리는 하나로 두어 사이가 벌어진다.
'use strict';
const WIDE = { cave: [1.6, 2], boss: [1.5, 1.5], boss1: [1.3, 1.4], extra: 1 };   // extra: 무리마다 하나씩 더(넓어진 만큼)
function widen(R, SX, SY) {
  const m = R.map, h = m.length, w = Math.max(...m.map(r => r.length)), W2 = Math.round(w * SX), H2 = Math.round(h * SY), LOOSE = 'PRO', WALLISH = 'TGQ';
  const at = (x, y) => (m[y] || '')[x] || '#', x0 = x => Math.ceil(x * W2 / w - 1e-9), y0 = y => Math.ceil(y * H2 / h - 1e-9);
  const ground = (x, y) => { for (const [a, b] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) { const c = at(x + a, y + b); if (c === '.' || c === 'W' || c === 'S') return c; } return '.'; };
  const out = Array.from({ length: H2 }, (_, Y) => Array.from({ length: W2 }, (_, X) => { const x = Math.min(w - 1, Math.floor(X * w / W2)), y = Math.min(h - 1, Math.floor(Y * h / H2)), c = at(x, y);
    return LOOSE.includes(c) ? ground(x, y) : WALLISH.includes(c) ? '#' : c; }));
  const midX = x => Math.floor((x0(x) + x0(x + 1) - 1) / 2), midY = y => Math.floor((y0(y) + y0(y + 1) - 1) / 2);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = at(x, y);
    if (LOOSE.includes(c)) out[midY(y)][midX(x)] = c;
    if (c === 'T' || c === 'G') out[y0(y + 1) - 1][midX(x)] = c;
    if (c === 'Q' && at(x - 1, y) !== 'Q') { let n = 1; while (at(x + n, y) === 'Q') n++; const s = Math.round((x0(x) + x0(x + n)) / 2 - n / 2); for (let i = 0; i < n; i++) out[y0(y + 1) - 1][s + i] = 'Q'; } }
  out.forEach((r, y) => r.forEach((c, x) => { if (c === 'G') for (let j = 1; j <= 2; j++) for (let i = -1; i <= 1; i++) if (x + i > 0 && x + i < r.length - 1 && y + j < out.length - 1 && out[y + j][x + i] === '#') out[y + j][x + i] = '.'; }));   // 커진 문 앞은 세 칸을 비운다
  const map = out.map(r => r.join('')); if (m.cave) map.cave = true;
  const pt = p => [midX(p[0]), midY(p[1])];
  R.map = map; if (R.start) R.start = pt(R.start); if (R.chest) R.chest = pt(R.chest);
  if (R.packs) R.packs = R.packs.map(k => { const kinds = k.kinds.slice(), add = kinds.find(q => q !== 'brute' && q !== 'eye'); for (let i = 0; i < WIDE.extra && add; i++) kinds.push(add); return { ...k, at: pt(k.at), kinds }; });
  return R;
}
for (const n in DUNGEONS) DUNGEONS[n] = DUNGEONS[n].map(R => R.rest ? R : widen({ ...R }, ...(R.boss ? (R.map.cave ? WIDE.boss1 : WIDE.boss) : WIDE.cave)));
// v11.8 몬스터 수: 무리마다 잔챙이(core 뒤 번호, 체력·보상이 적다)를 더하고, 빈 길목에 떠도는 무리를 둔다
const HORDE = { add: n => n === 1 ? 2 : n < 5 ? 3 : 4, roam: n => n === 1 ? 2 : 3, size: n => n < 4 ? 4 : 5, gap: 7.5, hp: 0.5, pay: 0.35, turn: n => n < 5 ? 3 : 4 };   // turn: 한꺼번에 달려드는 수
function horde(R, n) {
  const m = R.map, N = HORDE, melee = n === 2 || n === 9 ? 'corpse' : 'charger', open = (x, y) => '.W'.includes((m[y] || '#')[x] || '#'), near = (a, x, y) => Math.hypot(a[0] - x, a[1] - y);
  R.packs = R.packs.map(k => ({ ...k, core: k.kinds.length, kinds: [...k.kinds, ...Array(N.add(n)).fill(melee)] }));
  const seen = new Set([R.start + '']), q = [R.start], spot = [];   // 걸어서 닿는 바닥만
  for (let i = 0; i < q.length; i++) { const [x, y] = q[i]; let ok = m[y][x] === '.'; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (!open(x + a, y + b)) ok = false; if (ok) spot.push([x, y]);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const t = [x + a, y + b]; if ('.SWO'.includes((m[t[1]] || '#')[t[0]] || '#') && !seen.has(t + '')) { seen.add(t + ''); q.push(t); } } }
  for (let i = 0; i < N.roam(n); i++) { let best = null, bd = N.gap;   // 다른 무리에서 가장 먼 빈 자리
    for (const [x, y] of spot) { if (near(R.start, x, y) < 12 || (R.chest && near(R.chest, x, y) < 5)) continue; const d = Math.min(...R.packs.map(k => near(k.at, x, y))); if (d > bd) { bd = d; best = [x, y]; } }
    if (!best) break; R.packs.push({ at: best, core: 1, kinds: [i % 2 ? 'shooter' : melee, ...Array(N.size(n) - 1).fill(melee)] }); }
}
for (const n in DUNGEONS) for (const R of DUNGEONS[n]) if (R.packs && R.packs.length) horde(R, +n);
// 방 크기에 맞춰 같이 벌어지는 것들
for (const l of LIGHTS7) { l.x *= WIDE.boss[0]; l.y *= WIDE.boss[1]; l.r = 150; }
FLOOR_MSGS.forEach(q => { q.x *= WIDE.cave[0]; q.y *= WIDE.cave[1]; });
CFG.boss.speed = 78; CFG.boss2.speed = 64; for (const n in BOSSN) BOSSN[n].speed = Math.round(BOSSN[n].speed * 1.35);   // 방이 넓어진 만큼 보스도 성큼 다가온다
CFG.boss.hp = 1450; CFG.boss2.hp = 720; for (const n in BOSSN) BOSSN[n].hp = Math.round(BOSSN[n].hp * (1.1 + 0.04 * n));   // 장비와 레벨 위력이 더해진 만큼
for (const k of ['charger', 'corpse', 'shield', 'brute', 'shooter']) CFG.enemies[k].speed = Math.round(CFG.enemies[k].speed * 1.25);
