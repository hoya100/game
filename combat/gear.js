// v10 장비: 검·단검·지팡이·마법북·활. 잡몹은 평범한 것을, 보스는 내 직업의 이름 있는 무기를 떨군다.
// 물건 하나 = { id, k 종류, t 단계(1~10), r 등급(0 낡은 것 ~ 3 보스의 것), b 보스 번호, u [[룬, 값]...] }. 그림은 종류·단계·보스로 코드가 찍는다(24×24 도트).
'use strict';
const GEAR_KIND = { sword: '검', dagger: '단검', staff: '지팡이', book: '마법북', bow: '활', axe: '도끼', shield: '방패', scythe: '낫', orb: '수정구', claw: '갈고리', xbow: '석궁', bell: '방울', ring: '반지', amulet: '목걸이', charm: '부적' };
const GEAR_JOB = { knight: [['sword', 'axe'], ['dagger', 'shield']], mage: [['staff', 'scythe'], ['book', 'orb']], rogue: [['dagger', 'claw'], ['bow', 'xbow']], summoner: [['book', 'bell'], ['staff', 'orb']] };   // [주 무기들, 보조 무기들]
const GEAR_ACC = ['ring', 'amulet', 'charm'], GEAR_SLOTS = ['main', 'sub', 'acc'];   // v11.9 장신구는 누구나
// 종류마다 타고난 힘(룬과 같은 효과, 단계마다 커진다). 처음부터 있던 다섯은 없는 대신 위력이 조금 높다
const GEAR_TRAIT = { axe: ['cruel', 6], shield: ['ward', 3], scythe: ['reach', 5], orb: ['haste', 3], claw: ['edge', 5], xbow: ['giant', 4], bell: ['life', 10], ring: ['might', 2], amulet: ['life', 8], charm: ['breath', 8] };
const gearTrait = o => { const t = GEAR_TRAIT[o.k]; return t ? [t[0], Math.round(t[1] * (1 + 0.1 * Math.max(0, o.t - 1)))] : null; };
const GEAR_SLOT = { main: '주 무기', sub: '보조 무기', acc: '장신구' };
const GEAR_RANK = [{ name: '낡은 것', c: '#a8a49a' }, { name: '벼린 것', c: '#7fb8e8' }, { name: '새긴 것', c: '#c79af0' }, { name: '이름 있는 것', c: '#f2c25a' }, { name: '진명의 것', c: '#ff7a4a' }];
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
  reach:  { name: '울림', g: '01110100010010001110001001000101110', v: [5, 8], d: v => `기술 범위 +${v}%`, c: '#c8a0ff' },
  giant:  { name: '거인', g: '11111100011000111111100011000111011', v: [4, 7],  d: v => `보스에게 주는 피해 +${v}%`, c: '#e0904a' },
  cruel:  { name: '잔혹', g: '10001010100010011111001000101010001', v: [6, 10], d: v => `체력이 절반 아래인 적에게 피해 +${v}%`, c: '#e04848' },
  stand:  { name: '벼랑', g: '00001000110010101001111110000100001', v: [6, 10], d: v => `내 체력이 절반 아래일 때 피해 +${v}%`, c: '#ff9a9a' },
  step:   { name: '걸음', g: '00100010101000100100010101000100000', v: [2, 4],  d: v => `이동 속도 +${v}%`, c: '#a8e8a0' },
  luck:   { name: '탐색', g: '01110100011010110001011100010000100', v: [8, 14], d: v => `장비를 찾을 확률 +${v}%`, c: '#f0e080' },
  ember:  { name: '불씨', g: '1000101010001000010001010100011111', v: [6, 10], d: v => `궁극기 위력 +${v}%`, c: '#ffb050' } };
// ---------------- 지닌 것 ----------------
PROG.gear = PROG.gear || { items: [], eq: {}, n: 0 };
const GEAR_MAX = 48;
const gearSlotOf = (k, job = PROG.job) => { const J = GEAR_JOB[job]; return !J ? null : GEAR_ACC.includes(k) ? 'acc' : J[0].includes(k) ? 'main' : J[1].includes(k) ? 'sub' : null; };
const slotOf = o => o.q ? (uqKey() === o.q ? 'main' : null) : gearSlotOf(o.k);   // 종결 무기는 그 진명의 직업만
const gearAt = slot => { const id = PROG.gear.eq[slot], o = id ? PROG.gear.items.find(o => o.id === id) || null : null; return o && o.q && !slotOf(o) ? null : o; };
const gearOn = () => GEAR_SLOTS.map(gearAt).filter(Boolean);
const gearIsOn = o => GEAR_SLOTS.some(s => PROG.gear.eq[s] === o.id);
const gearName = o => o.q ? UNIQ[o.q].n : (o.b ? GEAR_BOSS[o.b].pre : o.t ? GEAR_PRE[o.t] : GEAR_PRE[0]) + ' ' + GEAR_KIND[o.k];
const gearVal = (o, slot = slotOf(o) || 'main') => o.q ? 80 : Math.round((slot === 'main' ? 6 + 3 * o.t : slot === 'acc' ? 1 + 0.6 * o.t : 3 + 1.6 * o.t) * (GEAR_TRAIT[o.k] && slot !== 'acc' ? 0.88 : 1) * [1, 1.12, 1.25, 1.4][o.r] * (o.t ? 1 : 0.6));   // 위력(%)
const gearPow = () => 1 + (gearOn().reduce((s, o) => s + gearVal(o), 0) + gearRune('might')) / 100;
const gearRune = k => gearOn().reduce((s, o) => s + (o.u || []).filter(q => q[0] === k).reduce((a, q) => a + q[1], 0) + (!o.q && GEAR_TRAIT[o.k] && GEAR_TRAIT[o.k][0] === k ? gearTrait(o)[1] : 0), 0);
const gearHas = b => gearOn().some(o => o.b === b);
const gearScore = o => gearVal(o) + (o.u || []).length * 4 + (o.b ? 6 : 0) + (!o.q && GEAR_TRAIT[o.k] ? 3 : 0) + (o.q ? 200 : 0);
function gearMake(k, t, r, runes, b) {
  const pool = Object.keys(RUNE), u = [];
  for (let i = 0; i < runes && pool.length; i++) { const q = pool.splice(Math.floor(Math.random() * pool.length), 1)[0], [lo, hi] = RUNE[q].v; u.push([q, Math.max(1, Math.round((lo + Math.random() * (hi - lo)) * (1 + 0.1 * (t - 1))))]); }
  return { id: ++PROG.gear.n, k, t, r, u, b: b || 0, nw: 1 };
}
// 잡몹: 평범한 것. 대부분 내 주 무기, 가끔 보조. 룬은 0~2개
const gearPick = L => L[Math.floor(Math.random() * L.length)];
function gearRoll(stage) { const J = GEAR_JOB[PROG.job], y = Math.random(), x = Math.random(), r = x < 0.62 ? 0 : x < 0.92 ? 1 : 2; return y < 0.24 ? gearMake(gearPick(GEAR_ACC), stage, r, r + 1) : gearMake(gearPick(J[y < 0.7 ? 0 : 1]), stage, r, r); }   // 장신구는 룬이 하나 더
// 보스: 늘 내 직업의 이름 있는 무기. 잘 싸울수록(등급) 룬이 많다. 처음엔 주 무기, 다음부터는 섞여 나온다
function gearRollBoss(stage, grade) { const J = GEAR_JOB[PROG.job], has = PROG.gear.items.some(o => o.b === stage && J[0].includes(o.k)), x = has ? Math.random() : 0; return gearMake(gearPick(x < 0.4 ? J[0] : x < 0.7 ? J[1] : GEAR_ACC), stage, 3, { S: 3, A: 3, B: 2, C: 1 }[grade] || 1, stage); }
function gearAdd(o) {   // 자리가 없으면 끼지 않은 것 중 가장 약한 것을 쇳조각으로 녹인다
  PROG.gear.items.push(o); const slot = slotOf(o); if (slot && !gearAt(slot)) PROG.gear.eq[slot] = o.id;
  while (PROG.gear.items.length > GEAR_MAX) { const w = PROG.gear.items.filter(q => !gearIsOn(q) && q !== o && !q.q).sort((a, b) => gearScore(a) - gearScore(b))[0]; if (!w) break; gearMelt(w); }
  saveProg(); return o;
}
const meltVal = o => [1, 2, 3, 5, 20][o.r];
function gearMelt(o) { if (gearIsOn(o)) return; PROG.gear.items = PROG.gear.items.filter(q => q !== o); PROG.mats.iron = (PROG.mats.iron || 0) + meltVal(o); }
function gearStart() { if (PROG.job && !PROG.gear.items.length) { const o = gearMake(GEAR_JOB[PROG.job][0][0], 0, 0, 0); o.nw = 0; gearAdd(o); } }   // 빈손으로 내려가지 않게
const gearWeak = () => PROG.gear.items.filter(o => { if (gearIsOn(o) || o.r >= 3) return false; const s = slotOf(o), e = s && gearAt(s); return !s || e && gearScore(o) < gearScore(e); });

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
  // v11.9 새 종류
  const disc = (cx, cy, R, f) => { for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const q = Math.hypot(x, y); if (q <= R + 0.3) f(cx + x, cy + y, q / R, (x + y) / R); } };
  const arc = (cx, cy, rx, ry, a0, a1, c) => { for (let i = 0; i <= 60; i++) { const a = a0 + (a1 - a0) * i / 60; set(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, typeof c === 'function' ? c(i / 60) : c); } };
  if (k === 'axe') { line(3, 21, 19, 5, 4, 2); line(4, 20, 19, 5, 5);   // 자루 + 안으로 휜 도끼날
    for (const f of v >= 2 ? [-1, 1] : [-1]) for (let r = 1; r <= 9; r += 0.5) { const w = 1.6 + Math.pow(r / (v >= 2 ? 6.6 : 8), 2) * 5.2, R = (v >= 2 ? 7.6 : 8.6); for (let q = -w; q <= w; q += 0.5) { const e = R - q * q * 0.07; if (r > e) continue; const x = 14.5 + (f * r + q) * 0.707, y = 9.5 + (f * r - q) * 0.707; set(x, y, r > e - 1 ? (f < 0 ? 3 : 2) : r > e - 2.4 ? 2 : f < 0 ? 1 : 0); } }
    if (b) for (let q = -2; q <= 2; q++) set(11 + q * 0.7, 6 - q * 0.7, 6); for (const q of [6, 9]) set(q, 24 - q, 3); gem(2, 21); }
  if (k === 'shield') { for (let y = 2; y < 22; y++) { const w = y < 12 ? 8 : 8 * Math.sqrt(Math.max(0, 1 - Math.pow((y - 12) / 10.5, 2))); for (let x = -8; x <= 8; x++) if (Math.abs(x) <= w) { const e = Math.abs(x) > w - 1.4 || y < 4, L = x + (y - 10) * 0.6; set(12 + x, y, e ? (L < -2 ? 3 : 1) : v === 1 && x === 0 ? 5 : L < -5 ? 2 : L > 5 ? 0 : 1); } }
    if (v !== 1) { line(12, 5, 12, 18, 5); line(7, 10, 17, 10, 5); } else { line(6, 6, 17, 15, 5); } if (v >= 2) for (const [x, y] of [[6, 6], [18, 6], [8, 16], [16, 16]]) set(x, y, 3); disc(12, 10, b ? 3 : 2, (x, y, q, l) => set(x, y, q > 0.8 ? 4 : l < 0 ? 6 : 5)); if (v === 1 && !b) { line(16, 3, 14, 7, 0); line(14, 7, 15, 9, 0); } }
  if (k === 'scythe') { line(9, 22, 18, 3, 4, 2); line(9, 22, 17, 4, 5);   // 긴 자루 끝에서 한쪽으로 길게 휜 날
    for (let i = 0; i <= 44; i++) { const q = i / 44, a = 1 - q, x = a * a * 18 + 2 * a * q * 5 + q * q * 2, y = a * a * 4 + 2 * a * q * -1 + q * q * 15, w = 0.5 + 4.2 * Math.sin(Math.PI * Math.min(1, 0.32 + a * 0.5)) * Math.pow(a, 0.55); for (let j = 0; j <= w; j += 0.5) set(x + j * 0.55 * q, y + j * (1 - q * 0.3), j > w - 1 ? 3 : j < 0.9 ? (b && i % 9 === 4 ? 6 : 0) : j < w * 0.55 ? 1 : 2); }
    gem(17, 3); set(12, 15, 2); set(13, 14, 3); if (v) { set(10, 19, 2); set(11, 18, 3); } if (v >= 2) { line(14, 11, 18, 13, 5); set(19, 13, 6); } }
  if (k === 'orb') { disc(12, 10, 7, (x, y, q, l) => set(x, y, q > 0.9 ? 0 : l < -0.7 ? '#ffffff' : l < -0.15 ? 6 : l < 0.5 ? 5 : 4)); arc(12, 10, 4, 4, 3.4, 4.6, 3); if (v) arc(12, 10, 7.6, 2.6, 0, 3.14, i => i < 0.5 ? 2 : 1); if (v >= 2) { set(12, 9, 3); line(10, 12, 15, 7, 6); }
    line(8, 18, 16, 18, 2); line(7, 19, 17, 19, 1); line(6, 21, 18, 21, 0); line(7, 20, 17, 20, 2); for (const x of [5, 18]) { line(x, 13, x + (x < 9 ? 2 : -2), 18, 5); set(x, 12, 3); } if (b) for (const [x, y] of [[3, 4], [20, 4], [12, 1]]) set(x, y, 6); }
  if (k === 'claw') { for (let f = 0; f < 3; f++) for (let i = 0; i <= 12; i++) { const q = i / 12, x = 8 + f * 3.2 + q * 7 - q * q * (1 + f), y = 14 + f * 2.4 - q * 11 - Math.sin(q * 3.1) * 1.5; set(x, y, 3); set(x + 1, y, q > 0.85 ? 3 : 2); if (q < 0.75) set(x + 1, y + 1, 0); if (b && i % 4 === 2) set(x, y, 6); }
    for (let i = 0; i < 11; i++) { set(5 + i, 13 + i * 0.8, 5); set(4 + i, 14 + i * 0.8, 4); set(3 + i, 15 + i * 0.8, 4); set(3 + i, 16 + i * 0.8, i % 3 ? 1 : 2); } if (v) { set(5, 15, 6); set(12, 20, 6); } if (v >= 2) line(2, 17, 9, 22, 5); }
  if (k === 'xbow') { line(4, 20, 17, 7, 4, 2); line(5, 20, 17, 8, 5); for (const f of [0, 1]) for (let i = 0; i <= 12; i++) { const q = i / 12, w = [13 - q * 9 + q * q * 2, 5 + q * 0.5 + q * q * 4 - q * 2], p = f ? [24 - w[1], 24 - w[0]] : w; set(p[0], p[1], 3); set(p[0] + (f ? 0 : 1), p[1] + 1, i < 3 ? 1 : 2); if (v && i < 8) set(p[0], p[1] + 1, 1); }
    line(6, 8, 10, 14, '#c8c4b4'); line(16, 18, 10, 14, '#c8c4b4'); line(10, 13, 19, 4, 2); set(20, 3, 3); set(20, 4, 3); set(19, 3, 3); set(8, 18, 2); set(9, 19, 1); if (v >= 2 || b) gem(13, 10); if (b) { set(4, 9, 6); set(15, 20, 6); } }
  if (k === 'bell') { line(3, 21, 9, 15, 4, 2); line(4, 20, 9, 15, 5); for (let i = 0; i < 9; i++) { const w = 2 + i * 0.55 + (i > 6 ? 1 : 0), cx = 10 + i * 0.75, cy = 14 - i * 0.75; for (let j = -w; j <= w; j += 0.5) set(cx + j * 0.72, cy + j * 0.72, i === 8 ? (j < 0 ? 3 : 2) : j < -w * 0.45 ? 3 : j > w * 0.4 ? 0 : i % 4 === 2 && v ? 5 : 2); } disc(18, 6, 1, (x, y) => set(x, y, 6)); set(8, 15, 6); if (v >= 2) { line(6, 17, 9, 21, 5); set(9, 22, 6); } if (b) for (const [x, y] of [[21, 2], [13, 9], [11, 2]]) set(x, y, 6); }
  if (k === 'ring') { arc(12, 14, 7, 7, 0, 6.283, i => i > 0.45 && i < 0.8 ? 3 : i < 0.3 ? 0 : 2); arc(12, 14, 6, 6, 0, 6.283, i => i > 0.5 && i < 0.9 ? 1 : 2); if (v) arc(12, 14, 5, 5, 0.4, 2.8, 5); disc(12, 6, v === 1 ? 2 : 3, (x, y, q, l) => set(x, y, q > 0.85 ? 5 : l < -0.4 ? '#ffffff' : l < 0.3 ? 6 : 5)); if (v >= 2) { set(7, 8, 3); set(17, 8, 3); } if (b) { set(8, 4, 6); set(16, 4, 6); set(12, 2, 6); } }
  if (k === 'amulet') { arc(12, 7, 8, 9, 0.25, 2.9, i => Math.floor(i * 20) % 2 ? 3 : 1); arc(12, 7, 8, 5, 3.3, 6.1, i => Math.floor(i * 20) % 2 ? 2 : 1); for (let y = -4; y <= 5; y++) for (let x = -4; x <= 4; x++) if (Math.abs(x) + Math.abs(y) * (v === 1 ? 1 : 0.8) < 4.4) { const e = Math.abs(x) + Math.abs(y) * 0.8 > 3; set(12 + x, 17 + y, e ? (x + y < 0 ? 3 : 1) : x + y < -1 ? '#ffffff' : x + y < 1 ? 6 : 5); } if (v >= 2 || b) { set(5, 13, 6); set(18, 13, 6); } if (b) { set(7, 17, 5); set(17, 17, 5); } }
  if (k === 'charm') { for (let y = 5; y < 21; y++) for (let x = 7; x < 18; x++) { if (v === 1 && y > 18 && x % 3 === 0) continue; set(x, y, x === 7 || y === 5 ? '#e0d2aa' : x === 17 || y === 20 ? '#7a6a48' : (x * 5 + y * 3) % 13 === 0 ? '#a8966a' : '#c8b888'); } line(12, 7, 12, 18, 5); line(9, 9, 15, 9, 5); line(10, 12, 15, 12, 4); line(9, 18, 12, 14, 5); line(15, 18, 13, 14, 5); if (v >= 2 || b) { set(9, 15, 6); set(15, 15, 6); } line(12, 1, 12, 5, 4); set(11, 4, 5); set(13, 4, 5); gem(12, 2); if (b) for (const [x, y] of [[8, 6], [16, 6], [8, 19], [16, 19]]) set(x, y, 6); }
  if (b) { const w = bossWeapon(G, b, k); _gearArt.set(key, w); return w; }   // 보스의 무기는 보스마다 다른 장식(uniq.js)
  const c = document.createElement('canvas'); c.width = c.height = N; const d = c.getContext('2d');
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let col = G[y][x]; if (!col) { const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, e]) => (G[y + e] || [])[x + a]); if (nb) col = b ? P[0] : '#08070a'; } if (col) { d.fillStyle = col; d.fillRect(x, y, 1, 1); } }
  _gearArt.set(key, c); return c;
}
const gearPic = o => o.q ? uniqArt(o.q) : gearArt(o.k, o.t, o.b);
const _gearUrl = new Map();
const artUrl = (key, mk) => { if (!_gearUrl.has(key)) _gearUrl.set(key, mk().toDataURL()); return _gearUrl.get(key); };
const gearImg = (o, px, cls = '') => `<img class="gr-px ${cls}" width="${px}" height="${px}" alt="" src="${artUrl(o.q ? 'uq' + o.q : o.k + o.t + '|' + (o.b || 0), () => gearPic(o))}">`;
function runeCv(id) { const R = RUNE[id], c = document.createElement('canvas'); c.width = 7; c.height = 9; const d = c.getContext('2d'); [...R.g].forEach((v, i) => { if (v === '1') { d.fillStyle = '#000'; d.fillRect(i % 5 + 2, (i / 5 | 0) + 2, 1, 1); } }); [...R.g].forEach((v, i) => { if (v === '1') { d.fillStyle = R.c; d.fillRect(i % 5 + 1, (i / 5 | 0) + 1, 1, 1); } }); return c; }
const runeImg = (id, s = 2) => `<img class="gr-px" width="${7 * s}" height="${9 * s}" alt="" src="${artUrl('rune' + id, () => runeCv(id))}">`;

// ---------------- 캐릭터 그림: 두건을 쓴 이름 없는 자(직업 색) + 든 무기 ----------------
// 발밑 마법진: 룬 여덟 글자가 도는 고리(천천히 돈다)
function circleArt() {
  if (_gearArt.has('circle')) return _gearArt.get('circle'); const n = 132, c = document.createElement('canvas'); c.width = c.height = n; const d = c.getContext('2d'), o = n / 2, ring = (R, col, dash) => { for (let i = 0; i < R * 6.3; i++) { if (dash && i % dash[0] >= dash[1]) continue; const a = i / R; d.fillStyle = col; d.fillRect(Math.round(o + Math.cos(a) * R), Math.round(o + Math.sin(a) * R), 1, 1); } };
  ring(63, '#8a6e38'); ring(61, '#4a3a20', [5, 3]); ring(46, '#8a6e38'); ring(44, '#5a4828', [3, 1]);
  for (const f of [0, 1]) for (let i = 0; i < 4; i++) { const a = f * 0.785 + i * 1.5708, b = a + 1.5708; for (let q = 0; q <= 62; q++) { const x = Math.cos(a) * 44 * (1 - q / 62) + Math.cos(b) * 44 * q / 62, y = Math.sin(a) * 44 * (1 - q / 62) + Math.sin(b) * 44 * q / 62; d.fillStyle = f ? '#4a3a20' : '#6a5630'; d.fillRect(Math.round(o + x), Math.round(o + y), 1, 1); } }
  Object.keys(RUNE).forEach((id, i) => { const a = i / Object.keys(RUNE).length * 6.283, x = Math.round(o + Math.cos(a) * 54), y = Math.round(o + Math.sin(a) * 54); [...RUNE[id].g].forEach((v, j) => { if (v === '1') { d.fillStyle = '#e8c878'; d.fillRect(x - 2 + j % 5, y - 3 + (j / 5 | 0), 1, 1); } }); });
  _gearArt.set('circle', c); return c;
}

// ---------------- 캐릭터 창(지닌 것 창의 첫 탭) ----------------
const GV = { sel: null };
function gearHtml() {
  gearStart(); const L = PROG.gear.items.slice().sort((a, b) => (gearIsOn(b) - gearIsOn(a)) || gearScore(b) - gearScore(a)); let it = L.find(o => o.id === GV.sel) || L[0]; GV.sel = it ? it.id : null;
  const slot = s => { const o = gearAt(s); return `<button class="gr-slot ${s}${o && it === o ? ' on' : ''}" ${o ? `data-g="${o.id}" style="--rk:${GEAR_RANK[o.r].c}"` : ''}><span class="gr-fr">${o ? gearImg(o, 48) : '<i class="gr-none"></i>'}</span><small>${GEAR_SLOT[s]}</small></button>`; };
  const cells = L.map(o => `<button class="gr-c${o === it ? ' on' : ''}" data-g="${o.id}" style="--rk:${GEAR_RANK[o.r].c}">${gearImg(o, 48)}${gearIsOn(o) ? '<em>착용</em>' : o.nw ? '<em class="nw">새것</em>' : ''}<span>${(o.u || []).map(() => '<i></i>').join('')}</span></button>`).join('');
  let det = ''; if (it) { const s = slotOf(it), e = s && gearAt(s), dv = gearVal(it) - (e ? gearVal(e) : 0), on = gearIsOn(it);
    det = `<div class="gr-dh" style="--rk:${GEAR_RANK[it.r].c}"><span class="gr-big">${gearImg(it, it.q || it.b ? 96 : 72)}</span><div><b>${gearName(it)}</b><small>${GEAR_RANK[it.r].name} · ${it.q ? `${UNIQ[it.q].t} · ${it.q} 전용` : s ? GEAR_SLOT[s] : '다른 길의 무기'}</small><div class="gr-v">위력 ${dnum('+' + gearVal(it), 2, 'gold')}<span class="sm-dim">%</span>${on || !s ? '' : ` <span class="${dv >= 0 ? 'up' : 'dn'}">${dv >= 0 ? '▲' : '▼'} ${Math.abs(dv)}</span>`}</div></div></div>
      ${it.b ? `<div class="gr-pw">${GEAR_BOSS[it.b].eff}</div>` : ''}${it.q ? `<div class="gr-pw uq">${UNIQ[it.q].e}</div>` : ''}${!it.q && GEAR_TRAIT[it.k] ? `<div class="gr-ru">${runeImg(gearTrait(it)[0])}<b>타고남</b><span>${RUNE[gearTrait(it)[0]].d(gearTrait(it)[1])}</span></div>` : ''}${(it.u || []).map(([k, v]) => `<div class="gr-ru">${runeImg(k)}<b>${RUNE[k].name}</b><span>${RUNE[k].d(v)}</span></div>`).join('')}
      <p>${it.q ? UNIQ[it.q].d : it.b ? GEAR_BOSS[it.b].desc : it.u && it.u.length ? '누군가 새겨 둔 룬이 아직 희미하게 빛난다.' : '새겨진 것이 없다. 그래도 빈손보다는 낫다.'}</p>
      <div class="inv-acts">${on ? '<button class="sm-item" disabled>쥐고 있다</button>' : `${s ? '<button class="sm-item t-go" data-ga="wear">쥔다</button>' : ''}${it.q ? '' : `<button class="sm-item" data-ga="melt">녹인다 <small>쇳조각 ${meltVal(it)}</small></button>`}`}</div>`; }
  const wk = gearWeak(), best = GEAR_SLOTS.some(s => { const e = gearAt(s); return PROG.gear.items.some(o => slotOf(o) === s && (!e || gearScore(o) > gearScore(e))); });
  return `<div class="gr"><div class="gr-l"><div class="gr-dolls"><img class="gr-px gr-cir" alt="" src="${artUrl('circle', circleArt)}"><canvas class="gr-doll" width="400" height="330"></canvas>${slot('main')}${slot('sub')}${slot('acc')}</div>
      <div class="gr-nm"><b>${esc(PROG.name || '이름 없는 자')}</b><small>${lvLine()}</small></div>
      <div class="gr-st"><span>장비 위력</span>${dnum('+' + Math.round((gearPow() - 1) * 100), 2, 'gold')}<span>최대 체력</span>${dnum(maxHp(), 2)}</div></div>
    <div class="gr-m"><div class="gr-g">${cells}</div><div class="gr-b"><button class="sm-item" data-ga="best" ${best ? '' : 'disabled'}>좋은 것으로 쥔다</button><button class="sm-item" data-ga="weak" ${wk.length ? '' : 'disabled'}>약한 것 녹이기${wk.length ? ` <small>${wk.length}</small>` : ''}</button></div></div>
    <div class="gr-d">${det}</div></div>`;
}
function gearWear(o) { const s = slotOf(o); if (!s) return; PROG.gear.eq[s] = o.id; o.nw = 0; }
function gearRefresh() { if (S && S.p) { const m = maxHp(); S.p.hp = Math.min(m, S.p.hp); S.p.maxHp = m; } saveProg(); }
function gearBind(M) {
  const dl = M.querySelector('.gr-doll'); if (dl) figPortrait(dl);   // 지금 직업·이명의 모습이 숨 쉬며 서 있다
  M.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { GV.sel = +b.dataset.g; const o = PROG.gear.items.find(q => q.id === GV.sel); if (o && o.nw) { o.nw = 0; saveProg(); } const y = M.querySelector('.gr-g').scrollTop; openInv(); const q = document.querySelector('.gr-g'); if (q) q.scrollTop = y; });
  M.querySelectorAll('[data-ga]').forEach(b => b.onclick = () => { const a = b.dataset.ga, it = PROG.gear.items.find(q => q.id === GV.sel);
    if (a === 'wear' && it) { gearWear(it); SND.play('level'); } if (a === 'melt' && it) { gearMelt(it); GV.sel = null; SND.play('fire'); }
    if (a === 'best') { for (const s of GEAR_SLOTS) { const o = PROG.gear.items.filter(q => slotOf(q) === s).sort((x, y) => gearScore(y) - gearScore(x))[0]; if (o) gearWear(o); } GV.sel = PROG.gear.eq.main; SND.play('level'); }
    if (a === 'weak') { gearWeak().forEach(gearMelt); SND.play('fire'); }
    gearRefresh(); openInv(); });
}
