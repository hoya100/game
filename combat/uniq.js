// v12 종결 무기: 진명(5단)이 된 섞인 직업마다 하나. 그 직업만 쥔다. 그림은 arms.js
'use strict';
const UNIQ = {
  심판관:     { n: '새벽의 선고', t: '대검', k: 'sword', c: '#ffe08a', u: [['might', 14], ['reach', 16], ['life', 30]], e: '기술이 맞으면 그 자리에 빛기둥이 떨어진다(0.7초마다). 빛기둥마다 체력 +3', d: '날이 밝을 때만 벨 수 있다던 검. 쥔 자가 곧 아침이다.' },
  '빛의 사수': { n: '꺼지지 않는 별', t: '활', k: 'bow', c: '#fff0b0', u: [['might', 14], ['edge', 20], ['giant', 14]], e: '공격할 때마다 꿰뚫는 빛 화살 세 발이 함께 날아간다', d: '시위가 없다. 겨누면 별이 먼저 떨어진다.' },
  사령기사:   { n: '무덤의 주인', t: '대검', k: 'sword', c: '#8affc0', u: [['might', 14], ['thirst', 5], ['cruel', 20]], e: '적을 쓰러뜨릴 때마다 위력 +5%(12초, 여덟 번까지 쌓인다)', d: '벤 자들의 이름이 날 안에서 줄을 선다.' },
  마검사:     { n: '벼락을 벼린 검', t: '마검', k: 'sword', c: '#a0c8ff', u: [['might', 15], ['haste', 10], ['edge', 16]], e: '세 번째 공격마다 벼락이 떨어져 둘레로 튄다', d: '식기 전에 벼락을 한 번 더 맞은 쇠. 아직도 울고 있다.' },
  혈마도사:   { n: '붉은 달', t: '큰 낫', k: 'scythe', c: '#ff5a5a', u: [['might', 14], ['reach', 15], ['stand', 20]], e: '준 피해의 4%만큼 체력을 되찾는다(1초에 14까지)', d: '달이 차오를수록 손잡이가 따뜻해진다. 누구의 피인지는 묻지 않는다.' },
  야만전사:   { n: '끊어진 사슬', t: '쌍날 도끼', k: 'axe', c: '#ffa050', u: [['might', 16], ['life', 40], ['cruel', 18]], e: '맞으면 5초 동안 위력 +40%, 받는 피해 -25%', d: '묶어 두려던 사슬이 그대로 자루가 되었다.' },
  거인기사:   { n: '성채의 마지막 탑', t: '큰 망치', k: 'axe', c: '#e8c890', u: [['might', 13], ['life', 60], ['ward', 10]], e: '맞으면 땅이 솟아 둘레를 친다(4초마다). 그 뒤 3초 동안 받는 피해 -40%', d: '무너진 성채에서 탑 하나만 걸어 나왔다.' },
  빙벽기사:   { n: '겨울의 맹세', t: '검과 방패', k: 'shield', c: '#a8ecff', u: [['might', 13], ['ward', 12], ['life', 40]], e: '7초마다 공격 하나를 완전히 막고, 막은 순간 둘레를 얼린다', d: '녹지 않겠다는 약속. 봄이 세 번 왔지만 아직 지켜지고 있다.' },
  연금술사:   { n: '업화의 솥', t: '불솥 지팡이', k: 'staff', c: '#ff9a3a', u: [['might', 14], ['haste', 10], ['reach', 15]], e: '불과 독으로 타는 피해 3배. 타던 적이 쓰러지면 불길이 터진다', d: '마지막으로 넣은 재료가 무엇이었는지, 솥은 알고 있다.' },
  서리살수:   { n: '멎은 숨', t: '쌍단검', k: 'dagger', c: '#c8f4ff', u: [['might', 14], ['edge', 22], ['step', 9]], e: '느려진 적에게 주는 피해 +45%. 공격이 적을 얼려 느리게 한다', d: '두 날 사이로 숨을 쉬면, 숨이 먼저 떨어진다.' },
  폭풍술사:   { n: '하늘을 꿰맨 창', t: '창', k: 'staff', c: '#9affe0', u: [['might', 14], ['haste', 12], ['reach', 14]], e: '기술을 쓸 때마다 가까운 적 셋에게 벼락이 내리꽂힌다', d: '찢어진 하늘을 꿰매던 바늘. 바람이 실처럼 따라온다.' },
  암흑신도:   { n: '심연의 기도서', t: '금서', k: 'book', c: '#c890ff', u: [['might', 13], ['ember', 25], ['haste', 10]], e: '궁극기 위력 +35%. 적을 쓰러뜨리면 궁극기 쿨타임 -2초', d: '읽는 것이 아니라 읽힌다. 마지막 장은 늘 비어 있다.' },
  역병의사:   { n: '마지막 처방', t: '부리 지팡이', k: 'staff', c: '#b8f05a', u: [['might', 14], ['reach', 16], ['thirst', 4]], e: '앓던 적이 쓰러지면 둘레의 적에게 역병이 옮아 터진다', d: '처방은 하나뿐이다. 듣지 않은 적은 없었다.' },
  정령검사:   { n: '숲의 분노', t: '나무검', k: 'sword', c: '#a0ff8a', u: [['might', 14], ['edge', 18], ['breath', 25]], e: '공격할 때마다 잎 칼날이 날아가고 기술 쿨타임 -0.3초. 공격 속도 +20%', d: '꺾인 가지에서 다시 잎이 났다. 숲은 벤 자를 기억한다.' } };
// ---------------- 힘 ----------------
const uqKey = () => PROG.job && trueOn() && mix() ? mix()[2] : null;   // 지금 진명의 직업
const uqOn = q => { const o = gearAt('main'); return !!(o && o.q && o.q === q); };
const uqMake = q => ({ id: ++PROG.gear.n, k: UNIQ[q].k, q, t: 10, r: 4, u: UNIQ[q].u.map(a => a.slice()), b: 0, nw: 1 });
const uqHas = q => PROG.gear.items.some(o => o.q === q);
// 왕(10단계)은 반드시, 별칭을 준 보스는 절반, 6단계부터의 다른 보스는 드물게
function uqDrop(stage) { const q = uqKey(); if (!q || uqHas(q)) return null; const c = stage === 10 ? 1 : mix()[5] === stage ? 0.5 : stage >= 6 ? 0.12 : 0; return Math.random() < c ? uqMake(q) : null; }
const uqS = () => S.uq || (S.uq = { n: 0, soul: 0, soulT: -9, hurtT: -9, quake: -9, wall: -9, ray: -9, leech: 0, leechT: 0 });
const uqPow = m => m * skillDmgMul();
const uqDmg = () => { const u = uqS(); return (uqOn('사령기사') && S.t - u.soulT < 12 ? 1 + 0.05 * u.soul : 1) * (uqOn('야만전사') && S.t - u.hurtT < 5 ? 1.4 : 1); };
const uqTaken = () => { const u = uqS(); return (uqOn('야만전사') && S.t - u.hurtT < 5 ? 0.75 : 1) * (uqOn('거인기사') && S.t - u.quake < 3 ? 0.6 : 1); };
const uqFoe = e => uqOn('서리살수') && e.slow > 0 ? 1.45 : 1;
const uqBurn = () => uqOn('연금술사') ? 3 : 1;
const uqAim = (n, R) => S.enemies.filter(e => e.state !== 'spawn' && e.hp > 0 && Math.hypot(e.x - S.p.x, e.y - S.p.y) < R).sort((a, b) => Math.hypot(a.x - S.p.x, a.y - S.p.y) - Math.hypot(b.x - S.p.x, b.y - S.p.y)).slice(0, n);
const uqBolt = (e, R, m, el, els = [el]) => { S.fx.push({ type: 'zap', x: e.x + 30, y: e.y - 260, x2: e.x, y2: e.y, t: 0.18, max: 0.18, el }); burst(e.x, e.y, R, uqPow(m), els); };
function uqSwing() {   // 기본 공격을 할 때마다
  const u = uqS(), p = S.p;
  if (uqOn('빛의 사수')) { const t = uqAim(1, 620)[0], a0 = t ? Math.atan2(t.y - p.y, t.x - p.x) : p.face; for (const i of [-1, 0, 1]) { const a = a0 + i * 0.16; S.pshots.push({ x: p.x, y: p.y, vx: Math.cos(a) * 760, vy: Math.sin(a) * 760, r: 9, dmg: uqPow(7), els: ['holy'], life: 0.85, pierce: true, hit: new Set(), dir: a }); } }
  if (uqOn('마검사') && ++u.n % 3 === 0) { const t = uqAim(1, 340)[0]; if (t) uqBolt(t, 80, 21, 'bolt'); }
  if (uqOn('정령검사')) { for (let i = 0; i < 3; i++) S.skillCd[i] -= 0.3; const t = uqAim(1, 480)[0], a = t ? Math.atan2(t.y - p.y, t.x - p.x) : p.face; S.pshots.push({ x: p.x, y: p.y, vx: Math.cos(a) * 620, vy: Math.sin(a) * 620, r: 10, dmg: uqPow(10), els: ['nature'], life: 0.8, pierce: true, hit: new Set(), dir: a }); }
  if (uqOn('서리살수')) for (const e of uqAim(6, 90)) e.slow = Math.max(e.slow || 0, 2.5);
}
function uqHit(e, chained) { const u = uqS(); if (!chained && uqOn('심판관') && S.t - u.ray > 0.7) { u.ray = S.t; burst(e.x, e.y, 75, uqPow(24), ['holy']); S.p.hp = Math.min(S.p.maxHp, S.p.hp + 3); } }   // 기술이 맞으면
function uqDealt(d) { if (!uqOn('혈마도사') || !(S.p.hp > 0)) return; const u = uqS(); if (S.t - u.leechT > 1) { u.leechT = S.t; u.leech = 0; } const h = Math.min(d * 0.04, 14 - u.leech); if (h > 0) { u.leech += h; S.p.hp = Math.min(S.p.maxHp, S.p.hp + h); } }
function uqKill(e) { if (!e || e.kind === 'boss') return; const u = uqS(), ill = e.burn > 0 || e.onFire > 0;
  if (uqOn('사령기사')) { u.soul = S.t - u.soulT < 12 ? Math.min(8, u.soul + 1) : 1; u.soulT = S.t; }
  if (uqOn('암흑신도')) S.ultCd = Math.max(0, S.ultCd - 2 * (e.weak ? 0.5 : 1));
  if (ill && uqOn('연금술사') && S.t - (u.pop || -9) > 0.15) { u.pop = S.t; burst(e.x, e.y, 70, uqPow(18), ['fire']); }
  if (ill && uqOn('역병의사') && S.t - (u.pop || -9) > 0.15) { u.pop = S.t; burst(e.x, e.y, 90, uqPow(14), ['plague']); } }
function uqBlock() { const u = uqS(), p = S.p; if (!uqOn('빙벽기사') || S.t - u.wall < 7) return false; u.wall = S.t; p.hurt = 0.3; SND.play('block'); burst(p.x, p.y, 95, uqPow(16), ['ice']); S.edge = { kind: 'just', t: 0.3, max: 0.3 }; return true; }
function uqHurt() { const u = uqS(), p = S.p; if (uqOn('야만전사')) u.hurtT = S.t; if (uqOn('거인기사') && S.t - u.quake > 4 && p.hp > 0) { u.quake = S.t; burst(p.x, p.y, 110, uqPow(30), ['earth']); S.shake = Math.max(S.shake, 9); } }
function uqCast() { if (uqOn('폭풍술사')) for (const e of uqAim(3, 460)) uqBolt(e, 50, 9, 'bolt', ['wind']); }   // 기술을 쓸 때마다
