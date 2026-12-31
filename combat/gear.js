// v10 장비: 검·단검·지팡이·마법북·활. 잡몹은 평범한 것을, 보스는 내 직업의 이름 있는 무기를 떨군다.
// 물건 하나 = { id, k 종류, t 단계(1~10), r 등급(0 낡은 것 ~ 3 보스의 것), b 보스 번호, u [[룬, 값]...] }. 그림은 종류·단계·보스로 코드가 찍는다(24×24 도트).
'use strict';
const GEAR_KIND = { sword: '검', dagger: '단검', staff: '지팡이', book: '마법북', bow: '활' };
const GEAR_JOB = { knight: ['sword', 'dagger'], mage: ['staff', 'book'], rogue: ['dagger', 'bow'], summoner: ['book', 'staff'] };   // [주 무기, 보조 무기]
const GEAR_SLOT = { main: '주 무기', sub: '보조 무기' };
const GEAR_RANK = [{ name: '낡은 것', c: '#a8a49a' }, { name: '벼린 것', c: '#7fb8e8' }, { name: '새긴 것', c: '#c79af0' }, { name: '이름 있는 것', c: '#f2c25a' }];
const GEAR_PRE = ['이름 없는', '녹슨', '무덤가의', '물에 잠긴', '성채의', '대성당의', '그을린', '빛바랜', '거울빛', '심연의', '왕가의'];
// 보스의 무기: 앞이름 + 종류, 고유한 힘 하나
const GEAR_BOSS = {
  1: { pre: '이름을 묻는', eff: '보스에게 주는 피해 +12%', desc: '파수꾼이 마지막까지 놓지 않은 쇠. 쥐면 누군가 내 이름을 묻는다.' },
  2: { pre: '묘비를 깎던', eff: '적을 쓰러뜨리면 체력 +4', desc: '날 끝에 돌가루가 남아 있다. 새기다 만 글자는 끝내 읽히지 않는다.' },
  3: { pre: '종소리를 삼킨', eff: '저스트 회피하면 둘레에 종소리가 퍼진다', desc: '휘두르면 물밑에서 종이 한 번 운다. 아이들을 부르던 소리다.' },
  4: { pre: '맹세가 지워진', eff: '구른 직후 1초 동안 주는 피해 +15%', desc: '손잡이에 맹세의 끝 구절만 남았다. 무릎 꿇던 자의 무게가 실린다.' },
  5: { pre: '침묵을 새긴', eff: '기술 쿨타임 -10%', desc: '기록관이 혀 대신 쥐었던 것. 말하지 않은 만큼 빨라진다.' },
  6: { pre: '불꽃을 삼킨', eff: '기본 공격이 적을 불태운다', desc: '아직 식지 않았다. 왕관을 벼린 불이 안쪽에서 숨 쉰다.' },
  7: { pre: '선왕의', eff: '받는 피해 -10%', desc: '아이들을 지키지 못한 손이 쥐던 것. 이번에는 놓지 않으려 한다.' },
  8: { pre: '숨은 이름의', eff: '저스트 회피 판정 +0.04초', desc: '비친 모습이 반 박자 늦다. 그 틈에 거짓이 보인다.' },
  9: { pre: '빛을 먹는', eff: '기본 공격이 맞으면 체력 +1', desc: '어두운 곳에서 더 배고파한다. 앞서 내려온 자들의 이름이 씹혀 있다.' },
  10: { pre: '밤을 이어받은', eff: '궁극기 위력 +25%', desc: '왕이 내려놓은 밤이 고여 있다. 쥐고 있으면 조용하다.' } };
// 룬: 이름, 글자(5×7 도트), 값 범위(단계 1 기준, 단계마다 +10%), 설명
const RUNE = {
  might:  { name: '힘',   g: '0010001110101010010000100001000010', v: [3, 5],  d: v => `모든 위력 +${v}%`, c: '#f0a070' },
  life:   { name: '생명', g: '1000110001101011110110011000110001', v: [8, 13], d: v => `최대 체력 +${v}`, c: '#e87070' },
  haste:  { name: '바람', g: '0010001100111000010000111001100010', v: [3, 5],  d: v => `기술 쿨타임 -${v}%`, c: '#9ae0c0' },
  breath: { name: '숨',   g: '1010110101011100010000100001000010', v: [6, 10], d: v => `스태미너 회복 +${v}%`, c: '#a0d8f0' },
  edge:   { name: '칼날', g: '1000101001001010001000101010010001', v: [4, 7],  d: v => `기본 공격 치명타 +${v}%`, c: '#f0f0ff' },
  ward:   { name: '지킴', g: '0010001010100011000101010001000010', v: [2, 4],  d: v => `받는 피해 -${v}%`, c: '#d8c080' },
  thirst: { name: '갈증', g: '1111100010001000111000010001001111', v: [1, 2],  d: v => `적을 쓰러뜨리면 체력 +${v}`, c: '#d05a8a' },
  ember:  { name: '불씨', g: '1000101010001000010001010100011111', v: [6, 10], d: v => `궁극기 위력 +${v}%`, c: '#ffb050' } };
// ---------------- 지닌 것 ----------------
PROG.gear = PROG.gear || { items: [], eq: {}, n: 0 };
const GEAR_MAX = 36;
const gearSlotOf = (k, job = PROG.job) => { const J = GEAR_JOB[job]; return !J ? null : J[0] === k ? 'main' : J[1] === k ? 'sub' : null; };
const gearAt = slot => { const id = PROG.gear.eq[slot]; return id ? PROG.gear.items.find(o => o.id === id) || null : null; };
const gearOn = () => ['main', 'sub'].map(gearAt).filter(Boolean);
const gearIsOn = o => PROG.gear.eq.main === o.id || PROG.gear.eq.sub === o.id;
const gearName = o => (o.b ? GEAR_BOSS[o.b].pre : o.t ? GEAR_PRE[o.t] : GEAR_PRE[0]) + ' ' + GEAR_KIND[o.k];
const gearVal = (o, slot = gearSlotOf(o.k) || 'main') => Math.round((slot === 'main' ? 6 + 3 * o.t : 3 + 1.6 * o.t) * [1, 1.12, 1.25, 1.4][o.r] * (o.t ? 1 : 0.6));   // 위력(%)
const gearPow = () => 1 + (gearOn().reduce((s, o) => s + gearVal(o), 0) + gearRune('might')) / 100;
const gearRune = k => gearOn().reduce((s, o) => s + (o.u || []).filter(q => q[0] === k).reduce((a, q) => a + q[1], 0), 0);
const gearHas = b => gearOn().some(o => o.b === b);
const gearScore = o => gearVal(o) + (o.u || []).length * 4 + (o.b ? 6 : 0);
function gearMake(k, t, r, runes, b) {
  const pool = Object.keys(RUNE), u = [];
  for (let i = 0; i < runes && pool.length; i++) { const q = pool.splice(Math.floor(Math.random() * pool.length), 1)[0], [lo, hi] = RUNE[q].v; u.push([q, Math.max(1, Math.round((lo + Math.random() * (hi - lo)) * (1 + 0.1 * (t - 1))))]); }
  return { id: ++PROG.gear.n, k, t, r, u, b: b || 0, nw: 1 };
}
// 잡몹: 평범한 것. 대부분 내 주 무기, 가끔 보조. 룬은 0~2개
function gearRoll(stage) { const J = GEAR_JOB[PROG.job], x = Math.random(), r = x < 0.62 ? 0 : x < 0.92 ? 1 : 2; return gearMake(J[Math.random() < 0.6 ? 0 : 1], stage, r, r); }
// 보스: 늘 내 직업의 이름 있는 무기. 잘 싸울수록(등급) 룬이 많다. 처음엔 주 무기, 다음부터는 섞여 나온다
function gearRollBoss(stage, grade) { const J = GEAR_JOB[PROG.job], has = PROG.gear.items.some(o => o.b === stage && o.k === J[0]); return gearMake(J[!has || Math.random() < 0.45 ? 0 : 1], stage, 3, { S: 3, A: 3, B: 2, C: 1 }[grade] || 1, stage); }
function gearAdd(o) {   // 자리가 없으면 끼지 않은 것 중 가장 약한 것을 쇳조각으로 녹인다
  PROG.gear.items.push(o); const slot = gearSlotOf(o.k); if (slot && !gearAt(slot)) PROG.gear.eq[slot] = o.id;
  while (PROG.gear.items.length > GEAR_MAX) { const w = PROG.gear.items.filter(q => !gearIsOn(q) && q !== o).sort((a, b) => gearScore(a) - gearScore(b))[0]; if (!w) break; gearMelt(w); }
  saveProg(); return o;
}
const meltVal = o => [1, 2, 3, 5][o.r];
function gearMelt(o) { if (gearIsOn(o)) return; PROG.gear.items = PROG.gear.items.filter(q => q !== o); PROG.mats.iron = (PROG.mats.iron || 0) + meltVal(o); }
function gearStart() { if (PROG.job && !PROG.gear.items.length) { const o = gearMake(GEAR_JOB[PROG.job][0], 0, 0, 0); o.nw = 0; gearAdd(o); } }   // 빈손으로 내려가지 않게
const gearWeak = () => PROG.gear.items.filter(o => { if (gearIsOn(o) || o.r === 3) return false; const s = gearSlotOf(o.k), e = s && gearAt(s); return !s || e && gearScore(o) < gearScore(e); });

// ---------------- 그림: 24×24 도트 ----------------
// 쇠 색(어두운 → 밝은) + 장식 색(어두운, 밝은) + 보석
const GEAR_PAL = {
  0: ['#2c2a28', '#5a5650', '#8a857a', '#b8b2a4', '#3a2a1c', '#6a4e34', '#8a8070'],
  1: ['#33201a', '#6a4432', '#9a7258', '#d0b098', '#4a2c18', '#8a5830', '#d87040'],
  2: ['#262c24', '#50604a', '#8a9a7c', '#ccd8b8', '#2c3820', '#5c7a3c', '#a0e060'],
  3: ['#1c2c3c', '#3c6484', '#74a8c8', '#d0f0ff', '#1c3c4c', '#3c8c9c', '#80f0ff'],
  4: ['#2c2c30', '#64646c', '#a4a4ac', '#ececf0', '#4c3c28', '#a08048', '#f0e0b0'],
  5: ['#28203c', '#5c4c84', '#9c88c8', '#e4d8ff', '#3c2450', '#8c50b0', '#e0a0ff'],
  6: ['#30140c', '#803010', '#d06820', '#ffd070', '#24100c', '#602414', '#ffe080'],
  7: ['#1c1c28', '#444860', '#8088a4', '#ccd4ec', '#4c4020', '#a08c48', '#f0dc90'],
  8: ['#2c3c50', '#7090b4', '#b4d0ec', '#ffffff', '#40485c', '#98a4c0', '#ffc0f0'],
  9: ['#140a20', '#3c1c60', '#7040a8', '#c8a0ff', '#201030', '#582c88', '#f0e0ff'],
  10: ['#181428', '#40386c', '#887cc0', '#e8e0ff', '#5c4410', '#c89c30', '#fff0a0'] };
const _gearArt = new Map();
function gearArt(k, t, b) {
  const key = k + t + '|' + b; if (_gearArt.has(key)) return _gearArt.get(key);
  const P = GEAR_PAL[b || t], N = 24, G = Array.from({ length: N }, () => Array(N).fill(null)), set = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (c != null && x > 0 && y > 0 && x < N - 1 && y < N - 1) G[y][x] = typeof c === 'number' ? P[c] : c; };
  const v = b ? 3 : t < 1 ? 0 : t % 3, line = (x1, y1, x2, y2, c, w = 1) => { const n = Math.ceil(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1))); for (let i = 0; i <= n; i++) for (let j = 0; j < w; j++) set(x1 + (x2 - x1) * i / n + (j % 2), y1 + (y2 - y1) * i / n + (j >> 1), c); };
  const blade = (x, y, len, wd, notch) => { for (let i = 0; i <= len; i++) { const tip = i > len - wd - 1 ? Math.max(0, len - i) : wd, u = x + i, q = y - i;   // 칼날: 왼쪽 위가 밝고 오른쪽 아래가 어둡다
      set(u, q, 2); set(u, q + 1, i % 2 ? 2 : 2); for (let j = 1; j <= tip; j++) { set(u - j, q, j === tip ? 3 : 2); set(u, q + j + 1, 1); if (j === tip && !(notch && i % notch === 2)) set(u, q + j + 1, 0); } if (i === len) set(u, q, 3); }
    for (let i = 1; i < len - 1; i++) set(x + i, y - i, b ? (i % 3 ? 6 : 3) : 1); };   // 날 가운데 홈(보스의 것은 룬이 빛난다)
  const gem = (x, y) => { set(x, y, 6); set(x + 1, y, 6); set(x, y + 1, 5); set(x + 1, y + 1, 5); set(x, y, '#ffffff'); };
  if (k === 'sword') { blade(7, 15, 14, v === 0 ? 1 : 2, v === 1 && !b ? 5 : 0);
    line(3, 12, 11, 20, 5, 2); line(4, 12, 11, 19, 4); if (v >= 2) { set(2, 11, 5); set(2, 12, 5); set(3, 11, 6); set(12, 21, 5); set(11, 21, 5); set(12, 20, 6); } if (b) { line(2, 13, 3, 10, 5); line(10, 21, 13, 20, 5); }
    line(5, 17, 2, 20, 4, 2); set(4, 18, 5); set(3, 20, 5); gem(1.6, 20.6); }
  if (k === 'dagger') { blade(10, 12, v === 0 ? 8 : 9, b ? 2 : 1, 0); if (v === 1) { set(15, 10, 3); set(17, 8, 3); } if (v === 2 || b) { set(12, 14, 1); set(13, 14, 0); set(14, 13, 1); }
    line(7, 10, 12, 15, 5, 2); if (v >= 2) { set(6, 9, 6); set(13, 17, 6); set(6, 10, 5); set(12, 17, 5); } line(8, 14, 4, 18, 4, 2); set(7, 15, 5); set(5, 17, 5); set(6, 16, 4); gem(3, 19); }
  if (k === 'staff') { for (let i = 0; i < 14; i++) { set(2 + i, 21 - i, i % 4 === 1 ? 5 : 4); set(3 + i, 21 - i, i % 4 === 1 ? 6 : 5); } const cx = 17, cy = 6;
    if (v === 0) { for (const [a, c] of [[0, 4], [1, 5], [2, 5]]) { set(cx - 2 + a, cy + 2 - a, c); set(cx - 3 + a, cy - 1 - a, c); set(cx + 1 + a, cy + 3 - a, c); } gem(cx, cy); }
    else { for (let a = 0; a < 40; a++) { const q = a / 40 * 6.283; if (v === 1 && q > 4.9 && q < 6) continue; set(cx + Math.cos(q) * (b ? 5.4 : 4.6), cy + Math.sin(q) * (b ? 5.4 : 4.6), q > 2.4 && q < 5.4 ? 3 : q < 1.6 ? 0 : 1); if (v === 2 || b) set(cx + Math.cos(q) * 3.9, cy + Math.sin(q) * 3.9, 4); }
      for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (Math.abs(x) + Math.abs(y) < 4 && (v !== 1 || Math.abs(x) + Math.abs(y) < 3)) set(cx + x, cy + y, x + y < -1 ? '#ffffff' : x + y < 1 ? 6 : 5);
      if (b) for (const [x, y] of [[22, 1], [11, 2], [22, 11]]) set(x, y, 6); } line(12, 10, 14, 13, 5); }
  if (k === 'book') { for (let y = 3; y < 21; y++) for (let x = 5; x < 20; x++) set(x, y, x < 7 ? 4 : x > 18 || y > 19 ? 0 : y < 4 ? 5 : (x * 3 + y * 5) % 11 === 0 ? 4 : 5);   // 표지
    for (let y = 4; y < 20; y++) { set(20, y, y % 2 ? '#d8ccb0' : '#a89878'); set(21, y + 1, '#8a7a5c'); } for (let x = 6; x < 21; x++) set(x, 21, x % 2 ? '#c8bc9c' : '#9a8a6a');   // 종이
    for (let y = 3; y < 21; y++) for (let x = 7; x < 19; x++) { const q = (x - 7) / 12 * 0.5 + (y - 3) / 18 * 0.5; if (q > 0.62 && (x + y) % 2) set(x, y, 4); }
    for (const [x, y, sx, sy] of [[7, 4, 1, 1], [18, 4, -1, 1], [7, 19, 1, -1], [18, 19, -1, -1]]) { set(x, y, 3); set(x + sx, y, 2); set(x, y + sy, 2); if (v >= 1) { set(x + 2 * sx, y, 1); set(x, y + 2 * sy, 1); set(x + sx, y + sy, 1); } }
    for (const y of [6, 12, 18]) { set(5, y, 2); set(6, y, 3); } const cx = 12.5, cy = 11.5;
    if (v === 0) { line(10, 11, 15, 11, 2); line(12, 8, 12, 15, 2); } else for (let a = 0; a < 36; a++) { const q = a / 36 * 6.283, R = v === 1 ? 3 : 4; set(cx + Math.cos(q) * R, cy + Math.sin(q) * R, q > 3 ? 3 : 1); }
    if (v >= 1) gem(12, 11); if (v >= 2) for (const [x, y] of [[12, 9], [13, 9], [12, 14], [13, 14], [10, 11], [15, 11]]) set(x, y, 6); if (b) { line(18, 11, 22, 11, 3, 2); set(21, 12, 6); } }
  if (k === 'bow') { const Q = q => { const a = 1 - q; return [a * a * 3 + 2 * a * q * (v === 0 ? 19 : 21) + q * q * 20, a * a * 4 + 2 * a * q * (v === 0 ? 5 : 3) + q * q * 21]; };
    line(3, 4, 20, 21, '#c8c4b4'); for (let i = 0; i <= 46; i++) { const q = i / 46, [x, y] = Q(q), m = Math.abs(q - 0.5); set(x, y, m < 0.1 ? 4 : 3); set(x + 1, y, m < 0.1 ? 5 : 2); if (v && m < 0.38) set(x, y + 1, m < 0.1 ? 4 : 1); if (b && i % 6 === 0) set(x, y, 6); }
    set(2, 3, 3); set(2, 4, 2); set(3, 3, 3); set(21, 21, 2); set(21, 22, 1); set(20, 22, 2); if (v >= 2) { set(1, 5, 5); set(2, 6, 5); set(18, 22, 5); set(17, 21, 5); set(5, 2, 5); set(22, 19, 5); } if (v >= 1) gem(13, 9);
    line(5, 19, 16, 8, '#8a7048'); set(17, 7, 3); set(18, 6, 3); set(17, 8, 2); set(16, 7, 2); set(4, 20, 6); set(4, 18, 6); set(6, 20, 6); }
  const c = document.createElement('canvas'); c.width = c.height = N; const d = c.getContext('2d');
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let col = G[y][x]; if (!col) { const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, e]) => (G[y + e] || [])[x + a]); if (nb) col = b ? P[0] : '#08070a'; } if (col) { d.fillStyle = col; d.fillRect(x, y, 1, 1); } }
  _gearArt.set(key, c); return c;
}
const _gearUrl = new Map();
const artUrl = (key, mk) => { if (!_gearUrl.has(key)) _gearUrl.set(key, mk().toDataURL()); return _gearUrl.get(key); };
const gearImg = (o, px, cls = '') => `<img class="gr-px ${cls}" width="${px}" height="${px}" alt="" src="${artUrl(o.k + o.t + '|' + (o.b || 0), () => gearArt(o.k, o.t, o.b))}">`;
function runeCv(id) { const R = RUNE[id], c = document.createElement('canvas'); c.width = 7; c.height = 9; const d = c.getContext('2d'); [...R.g].forEach((v, i) => { if (v === '1') { d.fillStyle = '#000'; d.fillRect(i % 5 + 2, (i / 5 | 0) + 2, 1, 1); } }); [...R.g].forEach((v, i) => { if (v === '1') { d.fillStyle = R.c; d.fillRect(i % 5 + 1, (i / 5 | 0) + 1, 1, 1); } }); return c; }
const runeImg = (id, s = 2) => `<img class="gr-px" width="${7 * s}" height="${9 * s}" alt="" src="${artUrl('rune' + id, () => runeCv(id))}">`;

// ---------------- 캐릭터 그림: 두건을 쓴 이름 없는 자(직업 색) + 든 무기 ----------------
function dollArt() {
  const key = 'doll' + PROG.job + '|' + gearOn().map(o => o.k + o.t + o.b).join(); if (_gearArt.has(key)) return _gearArt.get(key);
  const c = document.createElement('canvas'); c.width = 72; c.height = 76; const d = c.getContext('2d'), px = (x, y, w, h, col) => { d.fillStyle = col; d.fillRect(x, y, w, h); };
  const C = { knight: ['#141b30', '#24365e', '#3f5f9e', '#6d90d0', '#c89c48'], mage: ['#1a1230', '#33245c', '#5a429a', '#8a70d0', '#c8b0ff'], rogue: ['#0e1a18', '#1c3630', '#30594c', '#548a74', '#98e0b8'], summoner: ['#22121e', '#46243c', '#7a4066', '#b06a94', '#ffb8dc'] }[PROG.job] || ['#14141c', '#282838', '#484860', '#707090', '#b0b0c0'];
  const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16), cx = 36;
  const body = (y0, y1, f, lit) => { for (let y = y0; y <= y1; y++) { const w = f((y - y0) / (y1 - y0)); for (let x = Math.round(-w); x <= w; x++) { const s = 0.5 - x / w * 0.42 + lit((y - y0) / (y1 - y0), x) + (B[(y & 3) * 4 + (x + 40 & 3)] - 0.5) * 0.3; px(cx + x, y, 1, 1, Math.abs(x) >= w - 0.8 ? C[0] : C[Math.max(0, Math.min(3, Math.floor(s * 3.4)))]); } } };
  body(27, 72, q => 9 + 12 * Math.pow(q, 0.75) + (q > 0.93 ? Math.sin(q * 90) : 0), (q, x) => -q * 0.28 + (Math.abs((x + 60) % 7 - 3) < 1 ? -0.22 : 0.04));   // 망토(주름)
  for (let y = 32; y < 73; y++) { const w = Math.max(0, (y - 34) * 0.1); for (let x = -w; x <= w; x++) px(cx + Math.round(x), y, 1, 1, '#09080c'); }   // 앞자락 틈
  body(25, 34, q => 12 + 5 * Math.sin(q * 2.6), q => 0.18 - q * 0.3);   // 어깨 천
  body(6, 27, q => 3 + 8.6 * Math.sin(Math.min(1, q * 1.12) * 1.75), q => 0.12 - q * 0.12);   // 두건
  for (let y = 13; y <= 26; y++) { const q = (y - 13) / 13, w = 6.4 * Math.sin(0.5 + q * 2.35); for (let x = Math.round(-w); x <= w; x++) px(cx + x, y, 1, 1, '#060508'); }   // 얼굴은 어둠
  for (const x of [-4, 2]) { px(cx + x, 19, 2, 1, C[4]); px(cx + x, 20, 2, 1, '#ffffff'); }
  px(cx - 2, 30, 4, 3, C[4]); px(cx - 1, 31, 2, 1, '#ffffff'); for (let i = 3; i < 13; i++) { px(cx - i, 30 - (i > 8 ? 1 : 0), 1, 1, C[4]); px(cx + i - 1, 30 - (i > 8 ? 1 : 0), 1, 1, C[4]); }   // 목걸이 고리
  if (PROG.job === 'knight') for (const s of [-1, 1]) for (let y = 0; y < 7; y++) for (let x = 0; x < 8; x++) if (Math.hypot(x - 3.5, y - 4) < 4.4) px(cx + s * 14 - 4 + x, 26 + y, 1, 1, y < 2 ? '#dfe6f4' : x + y > 9 ? '#4a5264' : '#97a2ba');   // 어깨 갑옷
  const m = gearAt('main'), s = gearAt('sub'); d.imageSmoothingEnabled = false;
  const hand = (x, y) => { px(x - 2, y - 2, 5, 5, C[0]); px(x - 1, y - 1, 3, 3, '#c0a088'); px(x - 1, y - 1, 2, 1, '#e0c4ac'); };
  if (m) { const a = gearArt(m.k, m.t, m.b); if (m.k === 'book') { d.drawImage(a, 2, 34, 24, 24); hand(16, 56); } else { d.save(); d.translate(30, 0); d.scale(-1, 1); d.drawImage(a, 0, m.k === 'staff' ? 20 : 22, 30, 30); d.restore(); hand(m.k === 'dagger' ? 23 : 24, m.k === 'staff' ? 40 : 47); } }
  if (s) { const a = gearArt(s.k, s.t, s.b); if (s.k === 'book') { d.drawImage(a, 47, 34, 22, 22); hand(56, 55); } else { d.drawImage(a, 45, s.k === 'staff' ? 22 : 30, 26, 26); hand(49, s.k === 'staff' ? 42 : 50); } }
  _gearArt.set(key, c); return c;
}
// 발밑 마법진: 룬 여덟 글자가 도는 고리(천천히 돈다)
function circleArt() {
  if (_gearArt.has('circle')) return _gearArt.get('circle'); const n = 132, c = document.createElement('canvas'); c.width = c.height = n; const d = c.getContext('2d'), o = n / 2, ring = (R, col, dash) => { for (let i = 0; i < R * 6.3; i++) { if (dash && i % dash[0] >= dash[1]) continue; const a = i / R; d.fillStyle = col; d.fillRect(Math.round(o + Math.cos(a) * R), Math.round(o + Math.sin(a) * R), 1, 1); } };
  ring(63, '#8a6e38'); ring(61, '#4a3a20', [5, 3]); ring(46, '#8a6e38'); ring(44, '#5a4828', [3, 1]);
  for (const f of [0, 1]) for (let i = 0; i < 4; i++) { const a = f * 0.785 + i * 1.5708, b = a + 1.5708; for (let q = 0; q <= 62; q++) { const x = Math.cos(a) * 44 * (1 - q / 62) + Math.cos(b) * 44 * q / 62, y = Math.sin(a) * 44 * (1 - q / 62) + Math.sin(b) * 44 * q / 62; d.fillStyle = f ? '#4a3a20' : '#6a5630'; d.fillRect(Math.round(o + x), Math.round(o + y), 1, 1); } }
  Object.keys(RUNE).forEach((id, i) => { const a = i / 8 * 6.283, x = Math.round(o + Math.cos(a) * 54), y = Math.round(o + Math.sin(a) * 54); [...RUNE[id].g].forEach((v, j) => { if (v === '1') { d.fillStyle = '#e8c878'; d.fillRect(x - 2 + j % 5, y - 3 + (j / 5 | 0), 1, 1); } }); });
  _gearArt.set('circle', c); return c;
}

// ---------------- 캐릭터 창(지닌 것 창의 첫 탭) ----------------
const GV = { sel: null };
function gearHtml() {
  gearStart(); const L = PROG.gear.items.slice().sort((a, b) => (gearIsOn(b) - gearIsOn(a)) || gearScore(b) - gearScore(a)); let it = L.find(o => o.id === GV.sel) || L[0]; GV.sel = it ? it.id : null;
  const slot = s => { const o = gearAt(s); return `<button class="gr-slot ${s}${o && it === o ? ' on' : ''}" ${o ? `data-g="${o.id}" style="--rk:${GEAR_RANK[o.r].c}"` : ''}><span class="gr-fr">${o ? gearImg(o, 48) : '<i class="gr-none"></i>'}</span><small>${GEAR_SLOT[s]}</small></button>`; };
  const cells = L.map(o => `<button class="gr-c${o === it ? ' on' : ''}" data-g="${o.id}" style="--rk:${GEAR_RANK[o.r].c}">${gearImg(o, 48)}${gearIsOn(o) ? '<em>착용</em>' : o.nw ? '<em class="nw">새것</em>' : ''}<span>${(o.u || []).map(() => '<i></i>').join('')}</span></button>`).join('');
  let det = ''; if (it) { const s = gearSlotOf(it.k), e = s && gearAt(s), dv = gearVal(it) - (e ? gearVal(e) : 0), on = gearIsOn(it);
    det = `<div class="gr-dh" style="--rk:${GEAR_RANK[it.r].c}"><span class="gr-big">${gearImg(it, 72)}</span><div><b>${gearName(it)}</b><small>${GEAR_RANK[it.r].name} · ${s ? GEAR_SLOT[s] : '다른 길의 무기'}</small><div class="gr-v">위력 ${dnum('+' + gearVal(it), 2, 'gold')}<span class="sm-dim">%</span>${on || !s ? '' : ` <span class="${dv >= 0 ? 'up' : 'dn'}">${dv >= 0 ? '▲' : '▼'} ${Math.abs(dv)}</span>`}</div></div></div>
      ${it.b ? `<div class="gr-pw">${GEAR_BOSS[it.b].eff}</div>` : ''}${(it.u || []).map(([k, v]) => `<div class="gr-ru">${runeImg(k)}<b>${RUNE[k].name}</b><span>${RUNE[k].d(v)}</span></div>`).join('')}
      <p>${it.b ? GEAR_BOSS[it.b].desc : it.u && it.u.length ? '누군가 새겨 둔 룬이 아직 희미하게 빛난다.' : '새겨진 것이 없다. 그래도 빈손보다는 낫다.'}</p>
      <div class="inv-acts">${on ? '<button class="sm-item" disabled>쥐고 있다</button>' : `${s ? '<button class="sm-item t-go" data-ga="wear">쥔다</button>' : ''}<button class="sm-item" data-ga="melt">녹인다 <small>쇳조각 ${meltVal(it)}</small></button>`}</div>`; }
  const wk = gearWeak(), best = ['main', 'sub'].some(s => { const e = gearAt(s); return PROG.gear.items.some(o => gearSlotOf(o.k) === s && (!e || gearScore(o) > gearScore(e))); });
  return `<div class="gr"><div class="gr-l"><div class="gr-dolls"><img class="gr-px gr-cir" alt="" src="${artUrl('circle', circleArt)}"><img class="gr-px gr-doll" alt="" src="${dollArt().toDataURL()}">${slot('main')}${slot('sub')}</div>
      <div class="gr-nm"><b>${esc(PROG.name || '이름 없는 자')}</b><small>${lvLine()}</small></div>
      <div class="gr-st"><span>장비 위력</span>${dnum('+' + Math.round((gearPow() - 1) * 100), 2, 'gold')}<span>최대 체력</span>${dnum(maxHp(), 2)}</div></div>
    <div class="gr-m"><div class="gr-g">${cells}</div><div class="gr-b"><button class="sm-item" data-ga="best" ${best ? '' : 'disabled'}>좋은 것으로 쥔다</button><button class="sm-item" data-ga="weak" ${wk.length ? '' : 'disabled'}>약한 것 녹이기${wk.length ? ` <small>${wk.length}</small>` : ''}</button></div></div>
    <div class="gr-d">${det}</div></div>`;
}
function gearWear(o) { const s = gearSlotOf(o.k); if (!s) return; PROG.gear.eq[s] = o.id; o.nw = 0; }
function gearRefresh() { if (S && S.p) { const m = maxHp(); S.p.hp = Math.min(m, S.p.hp); S.p.maxHp = m; } saveProg(); }
function gearBind(M) {
  M.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { GV.sel = +b.dataset.g; const o = PROG.gear.items.find(q => q.id === GV.sel); if (o && o.nw) { o.nw = 0; saveProg(); } const y = M.querySelector('.gr-g').scrollTop; openInv(); const q = document.querySelector('.gr-g'); if (q) q.scrollTop = y; });
  M.querySelectorAll('[data-ga]').forEach(b => b.onclick = () => { const a = b.dataset.ga, it = PROG.gear.items.find(q => q.id === GV.sel);
    if (a === 'wear' && it) { gearWear(it); SND.play('level'); } if (a === 'melt' && it) { gearMelt(it); GV.sel = null; SND.play('fire'); }
    if (a === 'best') { for (const s of ['main', 'sub']) { const o = PROG.gear.items.filter(q => gearSlotOf(q.k) === s).sort((x, y) => gearScore(y) - gearScore(x))[0]; if (o) gearWear(o); } GV.sel = PROG.gear.eq.main; SND.play('level'); }
    if (a === 'weak') { gearWeak().forEach(gearMelt); SND.play('fire'); }
    gearRefresh(); openInv(); });
}
