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
const gearName = o => (o.e ? `+${o.e} ` : '') + gearBase(o), gearBase = o => o.q ? UNIQ[o.q].n : (o.b ? GEAR_BOSS[o.b].pre : o.t ? GEAR_PRE[o.t] : GEAR_PRE[0]) + ' ' + GEAR_KIND[o.k];
// v12.8 강화(공방): 한 번에 위력 +8%씩(적어도 2), +10까지. 값은 단계·등급·강화 수치가 높을수록 비싸다
const UP_MAX = 10, canUp = o => ['main', 'sub'].includes(slotOf(o));
const upCost = (o, e = o.e || 0) => Math.round((12 + 4 * (o.q ? 12 : o.t || 0)) * (e + 1) * [1, 1.1, 1.25, 1.5, 1.8][o.r]), upSpent = o => { let s = 0; for (let i = 0; i < (o.e || 0); i++) s += upCost(o, i); return s; };
const upBadge = o => o.e ? `<u class="up-n">${dnum('+' + o.e, 2, 'gold')}</u>` : '';
const gearVal = (o, slot) => { const v = gearVal0(o, slot), e = o.e || 0; return v + Math.max(2 * e, Math.round(v * 0.08 * e)); };
const gearVal0 = (o, slot = slotOf(o) || 'main') => o.q ? 80 : Math.round((slot === 'main' ? 6 + 3 * o.t : slot === 'acc' ? 1 + 0.6 * o.t : 3 + 1.6 * o.t) * (GEAR_TRAIT[o.k] && slot !== 'acc' ? 0.88 : 1) * [1, 1.12, 1.25, 1.4][o.r] * (o.t ? 1 : 0.6));   // 위력(%)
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
function gearAdd(o) {   // 자리가 없으면 끼지 않은 것 중 가장 약한 것을 상점 값에 판다
  PROG.gear.items.push(o); const slot = slotOf(o); if (slot && !gearAt(slot)) PROG.gear.eq[slot] = o.id;
  while (PROG.gear.items.length > GEAR_MAX) { const w = PROG.gear.items.filter(q => !gearIsOn(q) && q !== o && !q.q && !q.e).sort((a, b) => gearScore(a) - gearScore(b))[0]; if (!w) break; gearMelt(w); }
  saveProg(); return o;
}
const meltVal = o => Math.round([6, 12, 24, 50, 150][o.r] * (1 + 0.1 * (o.t || 0)) + upSpent(o) / 2);   // 파는 값(은화). 강화에 쓴 은화는 절반 돌려받는다
function gearMelt(o) { if (gearIsOn(o)) return; PROG.gear.items = PROG.gear.items.filter(q => q !== o); coinAdd(meltVal(o)); }
function gearStart() { if (PROG.job && !PROG.gear.items.length) { const o = gearMake(GEAR_JOB[PROG.job][0][0], 0, 0, 0); o.nw = 0; gearAdd(o); } }   // 빈손으로 내려가지 않게
const gearWeak = () => PROG.gear.items.filter(o => { if (gearIsOn(o) || o.r >= 3 || o.e) return false; const s = slotOf(o), e = s && gearAt(s); return !s || e && gearScore(o) < gearScore(e); });

// ---------------- 그림: smith.js가 벼린 120×120 도트(종결 무기 arms.js, 나머지 arms2.js) ----------------
const _gearArt = new Map(), _gearUrl = new Map();
const gearKey = o => o.q ? 'uq' + o.q : o.k + o.t + '|' + (o.b || 0);
function gearPic(o) { const k = gearKey(o); if (!_gearArt.has(k)) _gearArt.set(k, o.q ? ARMS[o.q]() : ARMORY(o.k, o.t, o.b || 0)); return _gearArt.get(k); }
function gearSm(o, n) { const k = gearKey(o) + '@' + n; if (!_gearArt.has(k)) { let c = gearPic(o); while (c.width > n) { const w = Math.max(n, c.width >> 1), q = document.createElement('canvas'), d = (q.width = q.height = w, q.getContext('2d')); d.imageSmoothingQuality = 'high'; d.drawImage(c, 0, 0, w, w); c = q; } _gearArt.set(k, c); } return _gearArt.get(k); }   // 던전에서 작게 그릴 때
const artUrl = (key, mk) => { if (!_gearUrl.has(key)) _gearUrl.set(key, mk().toDataURL()); return _gearUrl.get(key); };
// 처음 보는 그림은 한 장씩 벼려 끼운다(창이 멈칫하지 않게)
const _gearQ = [], GEAR_BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
function gearForge() { const o = _gearQ.shift(); if (!o) return; const u = artUrl(o.k, o.mk); document.querySelectorAll('img[data-ak]').forEach(e => { if (e.dataset.ak === o.k) { e.src = u; e.removeAttribute('data-ak'); } }); if (_gearQ.length) setTimeout(gearForge, 0); }
function artImg(k, mk, px, cls = '') { const has = _gearUrl.has(k); if (!has && !_gearQ.some(q => q.k === k)) { _gearQ.push({ k, mk }); if (_gearQ.length === 1) setTimeout(gearForge, 0); } return `<img class="gr-px ${px < 120 ? 'fine' : ''} ${cls}" width="${px}" height="${px}" alt="" ${has ? '' : `data-ak="${k}"`} src="${has ? _gearUrl.get(k) : GEAR_BLANK}">`; }
const gearImg = (o, px, cls) => artImg(gearKey(o), () => gearPic(o), px, cls);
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
  const slot = s => { const o = gearAt(s); return `<button class="gr-slot ${s}${o && it === o ? ' on' : ''}" ${o ? `data-g="${o.id}" style="--rk:${GEAR_RANK[o.r].c}"` : ''}><span class="gr-fr">${o ? gearImg(o, 50) + upBadge(o) : '<i class="gr-none"></i>'}</span><small>${GEAR_SLOT[s]}</small></button>`; };
  const cells = L.map(o => `<button class="gr-c${o === it ? ' on' : ''}" data-g="${o.id}" style="--rk:${GEAR_RANK[o.r].c}">${gearImg(o, 56)}${upBadge(o)}${gearIsOn(o) ? '<em>착용</em>' : o.nw ? '<em class="nw">new</em>' : ''}<span>${(o.u || []).map(() => '<i></i>').join('')}</span></button>`).join('');
  let det = ''; if (it) { const s = slotOf(it), e = s && gearAt(s), dv = gearVal(it) - (e ? gearVal(e) : 0), on = gearIsOn(it);
    det = `<div class="gr-dh" style="--rk:${GEAR_RANK[it.r].c}"><span class="gr-big">${gearImg(it, 120)}</span><div><b>${gearName(it)}</b><small>${GEAR_RANK[it.r].name} · ${it.q ? `${UNIQ[it.q].t} · ${it.q} 전용` : s ? GEAR_SLOT[s] : '다른 길의 무기'}</small><div class="gr-v">위력 ${dnum('+' + gearVal(it), 2, 'gold')}<span class="sm-dim">%</span>${on || !s ? '' : ` <span class="${dv >= 0 ? 'up' : 'dn'}">${dv >= 0 ? '▲' : '▼'} ${Math.abs(dv)}</span>`}</div></div></div>
      ${it.b ? `<div class="gr-pw">${GEAR_BOSS[it.b].eff}</div>` : ''}${it.q ? `<div class="gr-pw uq">${UNIQ[it.q].e}</div>` : ''}${!it.q && GEAR_TRAIT[it.k] ? `<div class="gr-ru">${runeImg(gearTrait(it)[0])}<b>타고남</b><span>${RUNE[gearTrait(it)[0]].d(gearTrait(it)[1])}</span></div>` : ''}${(it.u || []).map(([k, v]) => `<div class="gr-ru">${runeImg(k)}<b>${RUNE[k].name}</b><span>${RUNE[k].d(v)}</span></div>`).join('')}
      <p>${it.q ? UNIQ[it.q].d : it.b ? GEAR_BOSS[it.b].desc : it.u && it.u.length ? '누군가 새겨 둔 룬이 아직 희미하게 빛난다.' : '새겨진 것이 없다. 그래도 빈손보다는 낫다.'}</p>
      <div class="inv-acts">${on ? '<button class="sm-item" disabled>쥐고 있다</button>' : `${s ? '<button class="sm-item t-go" data-ga="wear">쥔다</button>' : ''}${it.q ? '' : `<button class="sm-item" data-ga="melt">판다 <small>은화 ${meltVal(it)}</small></button>`}`}</div>`; }
  const wk = gearWeak(), best = GEAR_SLOTS.some(s => { const e = gearAt(s); return PROG.gear.items.some(o => slotOf(o) === s && (!e || gearScore(o) > gearScore(e))); });
  return `<div class="gr"><div class="gr-l"><div class="gr-dolls"><img class="gr-px gr-cir" alt="" src="${artUrl('circle', circleArt)}"><canvas class="gr-doll" width="400" height="330"></canvas>${slot('main')}${slot('sub')}${slot('acc')}</div>
      <div class="gr-nm"><b>${esc(PROG.name || '이름 없는 자')}</b><small>${lvLine()}</small></div>
      <div class="gr-st"><span>장비 위력</span>${dnum('+' + Math.round((gearPow() - 1) * 100), 2, 'gold')}<span>최대 체력</span>${dnum(maxHp(), 2)}</div></div>
    <div class="gr-m"><div class="gr-g">${cells}</div><div class="gr-b"><button class="sm-item" data-ga="best" ${best ? '' : 'disabled'}>좋은 것으로 쥔다</button><button class="sm-item" data-ga="weak" ${wk.length ? '' : 'disabled'}>약한 것 팔기${wk.length ? ` <small>${wk.length}</small>` : ''}</button></div></div>
    <div class="gr-d">${det}</div></div>`;
}
function gearWear(o) { const s = slotOf(o); if (!s) return; PROG.gear.eq[s] = o.id; o.nw = 0; }
function gearRefresh() { if (S && S.p) { const m = maxHp(); S.p.hp = Math.min(m, S.p.hp); S.p.maxHp = m; } saveProg(); }
function gearBind(M) {
  const dl = M.querySelector('.gr-doll'); if (dl) figPortrait(dl);   // 지금 직업·이명의 모습이 숨 쉬며 서 있다
  M.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { GV.sel = +b.dataset.g; const o = PROG.gear.items.find(q => q.id === GV.sel); if (o && o.nw) { o.nw = 0; saveProg(); } const y = M.querySelector('.gr-g').scrollTop; openInv(); const q = document.querySelector('.gr-g'); if (q) q.scrollTop = y; });
  M.querySelectorAll('[data-ga]').forEach(b => b.onclick = () => { const a = b.dataset.ga, it = PROG.gear.items.find(q => q.id === GV.sel);
    if (a === 'wear' && it) { gearWear(it); SND.play('level'); } if (a === 'melt' && it) { gearMelt(it); GV.sel = null; SND.play('pickup'); }
    if (a === 'best') { for (const s of GEAR_SLOTS) { const o = PROG.gear.items.filter(q => slotOf(q) === s).sort((x, y) => gearScore(y) - gearScore(x))[0]; if (o) gearWear(o); } GV.sel = PROG.gear.eq.main; SND.play('level'); }
    if (a === 'weak') { gearWeak().forEach(gearMelt); SND.play('pickup'); }
    gearRefresh(); openInv(); });
}
