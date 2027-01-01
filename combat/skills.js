// 스킬: 모양(움직임) × 성질(색·추가 효과) 부품을 조합해 자동으로 만든다.
// 궁극기 = 장착 스킬과 별개로, 재료 스킬 3개를 섞어 따로 만든다: 앞 두 재료의 모양이 순서대로 터지고, 세 재료의 성질이 모두 붙는다.
'use strict';
// ---------- 직업·숙련 ----------
function jobLv(id) { let xp = PROG.xp[id] || 0, lv = 1; while (lv < JOB_CFG.maxLv && xp >= JOB_CFG.xpPer(lv)) { xp -= JOB_CFG.xpPer(lv); lv++; } return lv; }
function jobXpFrac(id) { let xp = PROG.xp[id] || 0, lv = 1; while (lv < JOB_CFG.maxLv && xp >= JOB_CFG.xpPer(lv)) { xp -= JOB_CFG.xpPer(lv); lv++; } return lv >= JOB_CFG.maxLv ? 1 : xp / JOB_CFG.xpPer(lv); }
// 부품이 지금 직업에서 열리는 레벨 (그 직업 것이 아니면 null)
function partLv(kind, key) {
  if (kind === 'el') { const u = sub(); if (u) return key === u.el ? 1 : null; return PROG.job === 'mage' ? ELEM_LV[key] : key === 'none' ? 1 : null; }   // 1차 전직 뒤엔 그 속성 하나만, 그 전엔 마법사만 성질을 고른다
  const sh = curJob().shapes; for (const l in sh) if (sh[l] === key) return LVS.shape[l]; return null;
}
function partOpen(kind, key) { const l = partLv(kind, key); return l != null && curLv() >= l; }
const jobShapes = () => Object.values(curJob().shapes);
function useJobLoadout() {   // 직업마다 따로 저장한 구성으로 바꿈
  const j = PROG.job || 'knight', s1 = JOBS[j].shapes[1];
  if (!PROG.job) { LOADOUT = { skills: [[s1, 'none'], [s1, 'none'], [s1, 'none']], ult: [[s1, 'none'], [s1, 'none'], [s1, 'none']], ultName: '' }; return; }   // v8.3: 직업 고르기 전엔 임시 칸만(기사 구성을 저장해 두지 않는다)
  if (!LOADOUTS[j]) {   // 처음엔 쓸 수 있는 것을 서로 다르게 채움 (모양 Lv1, 직업 스킬 Lv1)
    const el = j === 'mage' ? 'fire' : 'none', d = [[s1, el], [s1, el, j + ':1'], [s1, el]];
    LOADOUTS[j] = { skills: d.map(x => x.slice()), ult: d.map(x => x.slice()), ultName: '' };
  }
  LOADOUT = LOADOUTS[j]; sanitizeLoadout();
  const k = LOADOUT.skills.map(x => x.join()); if (k[0] === k[1] && k[1] === k[2] && uniqueOpen(j + ':1')) LOADOUT.skills[1] = [JOBS[j].shapes[1], LOADOUT.skills[1][1], j + ':1'];
}
function sanitizeLoadout() {   // 잠겼거나 다른 직업 것은 그 직업 첫 모양으로
  const s1 = curJob().shapes[1];
  for (const list of [LOADOUT.skills, LOADOUT.ult]) for (const s of list) {
    if (s[2] && !uniqueOpen(s[2])) s[2] = null;
    if (s[3] && (list === LOADOUT.ult || (s[3][0] === 'u' ? !uniqueOpen(s[3].slice(2)) : !partOpen('shape', s[3].slice(2))))) s.length = 3;
    if (!partOpen('el', s[1])) s[1] = defEl();
    if (!s[2] && !partOpen('shape', s[0])) s[0] = s1;
  }
}
const curJob = () => JOBS[PROG.job || 'knight'], curLv = () => PROG.job ? jobLv(PROG.job) : 1;
// 단련: 지금 직업이 lv 갈림길에서 opt를 골랐고 그 레벨에 닿았는가
// 1차 전직: Lv5에 고른 하위 직업(지금 직업 것만). isSub('paladin') 처럼 확인
const subOf = j => { const id = (PROG.train[j] || {})[5]; return id && jobLv(j) >= LVS.sub ? (SUBS[j] || []).find(o => o.id === id) || null : null; };
// 섞인 직업(3단): 지금 2단 + 전직서 상대. isSub는 섞은 상대 직업의 효과도 참으로 본다
const mixOf = j => { const u = subOf(j), m = PROG.mix[j]; return u && m ? MIXES.find(x => (x[0] === u.id && x[1] === m) || (x[1] === u.id && x[0] === m)) || null : null; };
const mixFor = (subId, scroll) => MIXES.find(x => (x[0] === subId && x[1] === scroll) || (x[1] === subId && x[0] === scroll)) || null;
const mix = () => PROG.job ? mixOf(PROG.job) : null;
const aliasOn = () => { const m = mix(); return !!m && !!PROG.alias[PROG.job] && jobLv(PROG.job) >= NAME_CFG.aliasLv; };
const trueOn = () => aliasOn() && !!PROG.trueName[PROG.job];
const canAlias = () => { const m = mix(); return !!m && !PROG.alias[PROG.job] && jobLv(PROG.job) >= NAME_CFG.aliasLv && PROG.frags.includes(m[5]); };
const sub = () => { const u = PROG.job ? subOf(PROG.job) : null, m = mix(); if (!u || !m) return u;
  const name = trueOn() ? PROG.trueName[PROG.job] + ' ' + m[2] : aliasOn() ? m[4] + ' ' + m[2] : m[2]; return Object.assign({}, u, { name, el: m[3] }); };
// 진명 추천: 쓰러뜨린 보스에서 따온 말, 최대 3개(최근 보스 먼저)
const trueSuggest = () => { const m = mix(); return [...new Set(PROG.frags.slice().reverse().flatMap(n => (BOSSES[n] || { words: [] }).words))].filter(w => !m || w !== m[4]).slice(0, 3); };
const isSub = id => { const u = PROG.job ? subOf(PROG.job) : null; return !!u && (u.id === id || PROG.mix[PROG.job] === id && !!mix()); };
const jobTitle = () => (sub() || curJob()).name;
// 진화 배율: tierMul('hp') 처럼. 4단·5단이 겹쳐 곱해진다
const tierMul = k => PROG.job === 'summoner' && (k === 'atk' || k === 'skill') ? 1 : (aliasOn() ? NAME_CFG.tier4[k] : 1) * (trueOn() ? NAME_CFG.tier5[k] : 1);   // v8.5 소환사는 4·5단에 공격 배율 대신 계약 칸이 는다
const awaken = () => aliasOn() ? AWAKEN_OF[mix()[2]] : null, awk = k => awaken() === k;
// v11.7 기술 범위 배율. areaMul=터지는 범위, areaUlt=궁극기(이미 넓어서 조금만), areaShot=탄 굵기
const areaTier = () => trueOn() ? 4 : aliasOn() ? 3 : mix() ? 2 : sub() ? 1 : 0;
const areaMul = () => (AREA[PROG.job] || AREA.other)[areaTier()] * (1 + gearRune('reach') / 100 + (hasRelic('lens') ? 0.08 : 0));
const areaUlt = () => 1 + (areaMul() - 1) * 0.35, areaShot = () => 1 + (areaMul() - 1) * 0.5;
const ultMulNow = () => SKILL_CFG.ultMul * tierMul('ult') * (1 + gearRune('ember') / 100 + (hasRelic('flint') ? 0.08 : 0)) * (gearHas(10) ? 1.25 : 1) * (uqOn('암흑신도') ? 1.35 : 1);
const T = (job, lv, opt) => PROG.job === job && (PROG.train[job] || {})[lv] === opt && jobLv(job) >= LVS.train[lv];
const nextHitMul = () => CFG.just.nextHit, lvPow = () => 1 + JOB_CFG.powPer * (curLv() - 1), atkDmgMul = () => truMul('atk') * tierMul('atk') * lvPow() * gearPow();
const maxHp = () => Math.round(CFG.player.hp * (curJob().hpMul || 1) * tierMul('hp')) + (T('knight', 10, 'a') ? 30 : 0) + (T(PROG.job, 15, 'a') && PROG.job !== 'summoner' ? 40 : 0) + relicHp() + JOB_CFG.hpPer * (curLv() - 1) + gearRune('life'), ultCut = () => T('knight', 10, 'b') ? 30 : CFG.just.ultCut;
const truMul = k => S && S.truth && S.truth.t > 0 && POW[S.truth.kind] ? POW[S.truth.kind][k] || 1 : 1;   // 진명의 힘이 켜진 동안만
const rangedMul = () => 1, skillDmgMul = () => truMul('skillMul') * (PROG.job === 'mage' ? 1 : 1.2) * (mix() ? MIX_CFG.skillMul : 1) * tierMul('skill') * lvPow() * gearPow();   // 성질 없는 직업은 스킬 위력 +20%
const ultCast = () => T('mage', 10, 'a') ? 0.4 : CFG.ult.cast, rangedCount = () => T('mage', 10, 'b') ? 2 : 1;
const critChance = A => (A.crit || 0) + (isSub('blade') ? SUB_CFG.bladeCrit : 0) + gearRune('edge') / 100 + (hasRelic('nail') ? 0.04 : 0) + (hasRelic('string') ? 0.06 : 0), moveMul = () => truMul('move') * tierMul('move') * (1 + gearRune('step') / 100 + (hasRelic('candle') ? 0.04 : 0)) * (S && S.mode === 'dungeon' && !S.enemies.length ? 1.25 : 1);   // 적이 없으면 넓은 길을 조금 빨리 걷는다
const iframeMul = () => (T('rogue', 10, 'a') ? 1.5 : 1) * (awk('stam') ? AWAKEN.stam.iframe : 1), atkCdMul = () => (T('rogue', 10, 'b') ? 0.7 : 1) * (isSub('blade') ? SUB_CFG.bladeCd : 1) * (uqOn('정령검사') ? 0.83 : 1);
// 1차 전직 상시 효과: 광전사(잃은 체력만큼 위력), 암살자(회피 직후 위력), 수호기사(받는 피해 감소)
const subDmgMul = () => relicDmg() * weakMul() * (isSub('berserk') ? 1 + SUB_CFG.bloodMax * Math.max(0, 1 - S.p.hp / S.p.maxHp) : 1) * (isSub('assassin') && S.p.dodgeAge < SUB_CFG.shadowTime ? SUB_CFG.shadowMul : 1);
const takenMul = () => relicTaken() * (1 - gearRune('ward') / 100) * (gearHas(7) ? 0.9 : 1) * (isSub('guardian') ? SUB_CFG.earthTaken : 1) * (awk('lowArmor') && S.p.hp <= S.p.maxHp * AWAKEN.lowArmor.at ? AWAKEN.lowArmor.mul : 1);
// 직업 고유 스킬: 칸에는 [모양, 성질, 'job:lv'] 로 들어간다
const uniqueDef = uid => { const [j, l] = uid.split(':'); return JOBS[j].skills[l]; };
const slotIcon = s => s[2] ? 'J:' + uniqueDef(s[2]).act : s[0];   // 직업 스킬 아이콘은 동작마다 룬 문자
const moveCd = s => (s[2] ? uniqueDef(s[2]).cd : SHAPES[s[0]].cd * (slotMods(s).cd || 1)) * cdMul();
// 장착 칸 s[3] = 이어서 나가는 두 번째 스킬 ('s:모양' 또는 'u:직업:레벨')
const linkMove = s => !s[3] ? null : s[3][0] === 's' ? [s[3].slice(2), s[1]] : ['bolt', s[1], s[3].slice(2)];
const slotCd = s => moveCd(s) + (s[3] ? moveCd(linkMove(s)) * SKILL_CFG.linkCd : 0);
// 섞은 상대(3단)의 기초 직업: 섞으면 그 직업의 고유 스킬 3개도 내 레벨에 맞춰 쓸 수 있다
const partnerJob = () => { const m = mix(); if (!m) return null; const id = PROG.mix[PROG.job]; for (const j in SUBS) if (SUBS[j].some(o => o.id === id)) return j !== PROG.job ? j : null; return null; };
const uniqueOpen = uid => { const [j, l] = uid.split(':'); return (j === PROG.job || j === partnerJob()) && curLv() >= LVS.skill[l]; };   // 내 직업(+섞은 상대 직업)일 때만
let slotName = s => (s[2] ? uniqueDef(s[2]).name : skillName(s[0], s[1])) + (s[3] ? ' + ' + moveName(linkMove(s)) : '');
const slotMods = s => s[2] ? {} : {};
const justWin = () => CFG.just.window + (PROG.job === 'knight' ? 0.05 : 0) + (hasRelic('grip') ? 0.03 : 0) + (gearHas(8) ? 0.04 : 0) + (hasRelic('shard') ? 0.02 : 0);
const stamMax = () => CFG.dodge.staminaMax + (PROG.job === 'rogue' ? 1 : 0) + (awk('stam') ? 1 : 0);
const cdMul = () => (1 - gearRune('haste') / 100) * (gearHas(5) ? 0.9 : 1) * (hasRelic('tallow') ? 0.94 : 1) * (hasRelic('ink') ? 0.95 : 1) * (PROG.job === 'mage' ? 0.9 : 1) * (T(PROG.job, 15, 'b') && PROG.job !== 'summoner' ? 0.85 : 1) * tierMul('cd');
const killPay = () => S.lastKill && S.lastKill.weak ? HORDE.pay : 1;   // 잔챙이는 숙련·회복이 적다
function gainXp(kind) {
  uqKill(S.lastKill);
  if (awk('killHeal')) S.p.hp = Math.min(S.p.maxHp, S.p.hp + AWAKEN.killHeal.heal * killPay());
  if (awk('killBurst') && S.lastKill && !(S.t - S.killB < 0.09)) { S.killB = S.t; burst(S.lastKill.x, S.lastKill.y, AWAKEN.killBurst.r, AWAKEN.killBurst.dmg * skillDmgMul(), [sub().el]); }   // 연달아 번지되 한 순간에 몰리지 않는다
  if (PROG.job === 'summoner' && isSub('necro')) necroRaise(S.lastKill);   // v8.5 네크로맨서(소환사): 쓰러진 적이 해골로 일어난다
  else if (isSub('necro')) addSpirit(['death'], 1.2 * sumPow(), SUB_CFG.necroLife);   // 다른 직업이 섞은 네크로: 망령
  { const x = Math.round((JOB_CFG.killXp[kind] || 0) * JOB_CFG.stageXp(S.stage || 1) * killPay()); S.held += x; S.runXp += x; }   // 아직 새기지 않은 숙련: 화톳불·보스 처치·마을로 돌아갈 때 새긴다
  if (kind === 'boss') { dropScroll(); const n = S.stage || 1; if (!PROG.frags.includes(n)) { PROG.frags.push(n); got({ name: '이름 조각', rid: 'm_frag', c: '#f2e6c4', pri: 1 }); } }   // 그 단계 보스의 이름 조각
  saveProg();
}
// 지닌 숙련을 새긴다(레벨이 오르고 새 스킬이 열린다)
function bankXp() {
  if (!S.held || !PROG.job) return;
  const before = jobLv(PROG.job);
  PROG.xp[PROG.job] = (PROG.xp[PROG.job] || 0) + S.held; S.banked += S.held; S.held = 0;
  const after = jobLv(PROG.job);
  for (let lv = before + 1; lv <= after; lv++) {
    const J = curJob(); for (const l in J.shapes) if (LVS.shape[l] === lv) S.runNew.push(SHAPES[J.shapes[l]].name);
    if (PROG.job === 'mage') for (const k in ELEM_LV) if (ELEM_LV[k] === lv) S.runNew.push(ELEMENTS[k].name);
    for (const l in J.skills) if (LVS.skill[l] === lv) S.runNew.push(J.skills[l].name);
    if (lv === LVS.sub) S.runNew.push('사원에서 전직할 수 있다'); if (lv === LVS.train[10] || lv === LVS.train[15]) S.runNew.push('사원에서 단련할 수 있다');
  }
  if (after > before) { S.runLvUp = after; SND.play('level'); }
  saveProg();
}
// 보스가 전직서를 떨군다: 지금 2단 직업과 섞일 수 있는 것 중 아직 없는 것 하나
function dropScroll() {
  const u = PROG.job ? subOf(PROG.job) : null; if (!u || mix()) return;
  const c = MIXES.filter(x => x[0] === u.id || x[1] === u.id).map(x => x[0] === u.id ? x[1] : x[0]).filter(id => !PROG.scrolls.includes(id));
  if (!c.length) return; const id = c[Math.floor(Math.random() * c.length)];
  PROG.scrolls.push(id); got({ name: subName(id) + '의 전직서', rid: 'm_job', c: '#d8b888', pri: 2 });
}
// 정령: 주인공 곁을 돌며 가까운 적에게 작은 탄을 쏜다
function addSpirit(els, mul, life) { S.spirits.push({ els, mul, life, cd: 0.4, a: Math.random() * 6.28, pl: FUSE }); }
function updateSpirits(dt) {
  const p = S.p;
  S.spirits.forEach((s, i) => {
    s.life -= dt; s.cd -= dt; s.a += dt * 2.2;
    s.x = p.x + Math.cos(s.a + i * 2) * 36; s.y = p.y + Math.sin(s.a + i * 2) * 36;
    if (s.cd <= 0) { const t = summonTarget(s.x, s.y, 380); if (t) { const a = Math.atan2(t.y - s.y, t.x - s.x);
      SND.play('spiritShot'); S.pshots.push({ x: s.x, y: s.y, vx: Math.cos(a) * 480, vy: Math.sin(a) * 480, r: 5, dmg: 6 * s.mul, els: s.els, life: 0.9, pierce: false, hit: new Set(), dir: a, summon: true, pl: s.pl }); s.cd = 0.8; } }
  });
  S.spirits = S.spirits.filter(s => s.life > 0);
}
function nearestFrom(x, y, maxD, ex) { let best = null, bd = maxD; for (const e of S.enemies) { if (e === ex) continue; const d = Math.hypot(e.x - x, e.y - y); if (d < bd && e.state !== 'spawn') { bd = d; best = e; } } return best; }
function startRunJob() {   // 던전 시작 때 직업 패시브 적용
  S.p.stamina = stamMax();

}

const skillName = (shape, el) => (el === 'none' ? '' : ELEMENTS[el].name + ' ') + SHAPES[shape].name;
const defEl = () => sub() ? sub().el : PROG.job === 'mage' ? 'fire' : 'none';
const moveName = s => s[2] ? uniqueDef(s[2]).name : SHAPES[s[0]].name;
function ultParts() {   // 앞 두 재료의 동작(모양 또는 직업 스킬)이 차례로, 성질은 셋 다
  const s = LOADOUT.ult;
  // 마법사: 두 동작 + 세 성질. 다른 직업: 성질이 없으니 세 동작이 차례로.
  const m = PROG.job === 'mage' ? [s[0], s[1]] : [s[0], s[1], s[2]];
  return { moves: m, names: m.map(moveName), icon: slotIcon(s[1]), els: s.map(x => x[1]) };
}
function ultSuggest() {   // 추천 이름 (유저가 바꿀 수 있음)
  const u = ultParts(), e = [...new Set(u.els)].map(k => ELEMENTS[k].name).filter(Boolean); if (!e.length) e.push('거대한');
  return [e.join('') + ' ' + u.names[1], e[0] + '의 ' + u.names[0] + ' ' + u.names[1], '이름 없는 ' + u.names[1]];
}

function castSkill(i) {
  const p = S.p;
  if (S.skillCd[i] > 0 || p.casting > 0 || p.lunge || p.leap) return;
  const s = LOADOUT.skills[i], [shape, el] = s, mods = slotMods(s);
  S.skillCd[i] = slotCd(s);
  const L = linkMove(s);   // 합체: ①이 가는 길, ②가 닿은 곳에서 터지는 것 (기본·직업 스킬 모두)
  FUSE = L ? { shape: L[2] ? 'u:' + L[2] : L[0], els: [el], mul: skillDmgMul() * SKILL_CFG.fuseMul } : null;
  if (s[2]) doAction(uniqueDef(s[2]).act, [el], skillDmgMul()); else fireShape(shape, [el], (mods.dmg || 1) * skillDmgMul(), false, mods); FUSE = null;
}
function releaseUlt() {
  const u = ultParts();
  fireMove(u.moves[0], u.els);
  u.moves.slice(1).forEach((m, i) => S.ultQueue.push({ t: SKILL_CFG.ultGap * (i + 1), move: m, els: u.els }));
}
function fireMove(s, els, mul = ultMulNow(), big = true) {   // 궁극기 한 동작: 직업 스킬이면 큰 버전, 아니면 큰 모양
  if (s[2]) doAction(uniqueDef(s[2]).act, els, mul, big); else fireShape(s[0], els, mul, big);
  S.shake = Math.max(S.shake, CFG.feel.shakeUlt * 0.7);
}
function aimDir() { const p = S.p, t = nearest(600); return t ? Math.atan2(t.y - p.y, t.x - p.x) : p.face; }

// ---------- 합체 스킬 ----------
// ①(가는 길)이 만든 탄·돌진·범위·주먹이 닿은 곳에서 ②(터지는 것)가 작게 나온다.
let FUSE = null;
const PL_DESC = { bolt: '탄이 튀어 나간다', dagger: '단검 두 개가 튄다', fan: '세 갈래로 갈라진다', nova: '둥글게 터진다', spin: '회전베기가 일어난다',
  cleave: '부채꼴로 벤다', lance: '앞으로 검기가 뻗는다', charge: '짐승 정령이 뛰쳐나간다', fist: '골렘 주먹이 솟는다', sprite: '작은 정령이 생긴다' };
const PATH_DESC = { bolt: '탄이 맞은 곳에서', dagger: '단검이 꽂힌 곳에서', fan: '세 갈래 탄이 맞은 곳마다', nova: '파동에 맞은 적마다', spin: '회전베기에 맞은 적마다',
  cleave: '베기에 맞은 적마다', lance: '돌진하는 길을 따라', charge: '정령이 지나가며 맞힌 곳에서', fist: '주먹이 솟은 자리에서', sprite: '정령의 탄이 맞은 곳에서' };
const JOB_PATH = { guard: '막아 낸 적에게', stance: '반격한 적마다', leap: '내려찍은 자리에서', blink: '떠난 자리에서', rune: '마법진이 터진 자리에서', meteor: '유성이 떨어진 곳마다',
  smoke: '연막 속에서', knives: '표창이 맞은 곳에서', clone: '분신이 벤 적에게', taunt: '골렘 자리에서', golemUp: '커진 골렘이 친 적에게', king: '정령왕이 터뜨린 곳마다' };
const JOB_PL = { guard: '방패 충격파가 밀어낸다', stance: '반격 베기가 일어난다', leap: '작은 내려찍기가 일어난다', blink: '작은 폭발이 일어난다', rune: '마법진이 생겨 곧 터진다', meteor: '다음 적에게 유성이 떨어진다',
  smoke: '연막이 퍼져 적이 느려진다', knives: '표창 세 개가 튄다', clone: '그림자가 나와 한 번 벤다', taunt: '골렘이 뛰어와 도발한다', golemUp: '큰 골렘 주먹이 솟는다', king: '정령왕의 빛이 내리친다' };
const actOf = m => m[2] ? uniqueDef(m[2]).act : null;
function fuseDesc(s) { const L = linkMove(s); if (!L) return null; const a = s[2] ? JOB_PATH[actOf(s)] : PATH_DESC[s[0]], b = L[2] ? JOB_PL[actOf(L)] : PL_DESC[L[0]]; return `${a} ${b}`; }
function firePayload(P, x, y, dir, ex) {
  if ((P.n = (P.n || 0) + 1) > SKILL_CFG.fuseMax) return;   // 한 번 쓸 때 ②는 최대 fuseMax번
  const F = FUSE; FUSE = null; try { firePayload2(P, x, y, dir, ex); } finally { FUSE = F; }
}
function jobPayload(act, x, y, dir, ex, mul, els) {   // 직업 스킬이 ②일 때: 그 자리에서 작게
  const d = 25 * mul, t = nearestFrom(x, y, 400, ex), aim = t ? Math.atan2(t.y - y, t.x - x) : dir;
  if (act === 'guard') burst(x, y, 70, d * 0.6, [...els, 'wind']);
  if (act === 'stance') { S.fx.push({ type: 'slash', x, y, dir, t: 0.2, max: 0.2, power: true, range: 75 * areaMul(), arc: 6.3 }); burst(x, y, 75, d, els); }
  if (act === 'leap') { burst(x, y, 90, d * 1.2, els); S.shake = Math.max(S.shake, 5); }
  if (act === 'blink') burst(x, y, 60, d, els);
  if (act === 'rune') S.runes.push({ x, y, t: 0.8, max: 0.8, r: 90 * areaMul(), dmg: d * 1.6, els });
  if (act === 'meteor') S.runes.push({ x: t ? t.x : x, y: t ? t.y : y, t: 0.5, max: 0.5, r: 80 * areaMul(), dmg: d * 1.4, els, fall: true });
  if (act === 'smoke') { S.fx.push({ type: 'nova', x, y, R: 90, color: '#556', t: 0.4, max: 0.4 }); for (const e of S.enemies) if (Math.hypot(e.x - x, e.y - y) < 90 + e.r) e.slow = 2.5; }
  if (act === 'knives') for (let i = -1; i <= 1; i++) { const a = aim + i * 0.12; S.pshots.push({ x, y, vx: Math.cos(a) * 720, vy: Math.sin(a) * 720, r: 5, dmg: d * 0.5, els, life: 0.5, pierce: true, hit: new Set(ex ? [ex] : []), dir: a }); }
  if (act === 'clone') { const e = t && Math.hypot(t.x - x, t.y - y) < 140 ? t : ex; if (e) { S.fx.push({ type: 'slash', x: e.x, y: e.y, dir: aim, t: 0.15, max: 0.15, range: 50 * areaMul(), arc: 2 }); applyHit(e, d * 1.2, aim, els); } }
  if (act === 'taunt') { if (S.golem) { S.golem.x = x; S.golem.y = y; S.golemTaunt = Math.max(S.golemTaunt || 0, 1.5); } burst(x, y, 60, d * 0.6, els); }
  if (act === 'golemUp') S.runes.push({ x, y, t: 0.35, max: 0.35, r: 80 * areaMul(), dmg: d * 1.4 * sumPow(), els, fist: true });
  if (act === 'king') { S.fx.push({ type: 'zap', x: S.p.x, y: S.p.y - 40, x2: x, y2: y, t: 0.2, max: 0.2 }); burst(x, y, 100, d * 1.2 * sumPow(), els); }
}
function firePayload2(P, x, y, dir, ex) {
  if (P.shape.startsWith('u:')) return jobPayload(uniqueDef(P.shape.slice(2)).act, x, y, dir, ex, P.mul, P.els);
  const sh = SHAPES[P.shape], dmg = sh.dmg * P.mul, els = P.els, t = nearestFrom(x, y, 400, ex), aim = t ? Math.atan2(t.y - y, t.x - x) : dir;
  const shot = (a, o) => S.pshots.push(Object.assign({ x, y, vx: Math.cos(a) * 560, vy: Math.sin(a) * 560, r: 7, dmg, els, life: 0.6, pierce: false, hit: new Set(ex ? [ex] : []), dir: a }, o));
  const k = P.shape;
  if (k === 'bolt') shot(aim);
  if (k === 'dagger') { shot(aim - 0.06, { r: 5, life: 0.5 }); shot(aim + 0.06, { r: 5, life: 0.5 }); }
  if (k === 'fan') for (let i = -1; i <= 1; i++) shot(aim + i * 0.45, { r: 6, life: 0.4 });
  if (k === 'nova' || k === 'spin') { burst(x, y, (sh.r || 100) * 0.6, dmg, els); if (k === 'spin') S.fx.push({ type: 'slash', x, y, dir, t: 0.2, max: 0.2, power: true, range: 70 * areaMul(), arc: 6.3 }); }
  if (k === 'cleave') { S.fx.push({ type: 'slash', x, y, dir: aim, t: 0.2, max: 0.2, power: true, range: 90 * areaMul(), arc: 2.2 });
    for (const e of S.enemies) if (e.state !== 'spawn' && Math.hypot(e.x - x, e.y - y) < 90 * areaMul() + e.r && (e === ex || Math.abs(angDiff(Math.atan2(e.y - y, e.x - x), aim)) < 1.1)) applyHit(e, dmg, aim, els); }
  if (k === 'lance') shot(aim, { r: 12, vx: Math.cos(aim) * 900, vy: Math.sin(aim) * 900, life: 0.2, pierce: true });
  if (k === 'charge') shot(aim, { r: 12, vx: Math.cos(aim) * 600, vy: Math.sin(aim) * 600, life: 0.35, pierce: true, beast: true, summon: true, dmg: dmg * sumPow() });
  if (k === 'fist') S.runes.push({ x: t ? t.x : x, y: t ? t.y : y, t: 0.35, max: 0.35, r: 55 * areaMul(), dmg: dmg * sumPow(), els, fist: true });
  if (k === 'sprite') addSpirit(els, dmg / 6 * sumPow(), 1.7);
}

// 모양마다 시작 소리(끝 소리는 맞을 때·터질 때 따로)
function shapeSnd(shape, els, big, mods) {
  const el = els[0] || 'none', R = big ? 420 : (SHAPES[shape].r || 100) * (mods.r || 1) * areaMul();
  if (shape === 'bolt' || shape === 'fan') SND.play('launch', { el, n: big ? 8 : shape === 'fan' ? 3 : (mods.count || 1) });
  else if (shape === 'dagger') SND.play('blade', { n: big ? 4 : 2 });
  else if (shape === 'nova') SND.burst(el, R);
  else if (shape === 'cleave') SND.play('cleave', { el });
  else if (shape === 'spin') SND.play('spin');
  else if (shape === 'lance') SND.play('dash');
  else if (shape === 'sprite') SND.play('spirit');
  else if (shape === 'fist') SND.play('enemyCircle', { d: 0.3 });
  else if (shape === 'charge') SND.play('beast');
  else if (shape === 'totem') SND.play('totem');
}
function fireShape(shape, els, mul, big, mods = {}) {
  // mods.at = 다른 자리에서 시전(동사 합체), mods.dir = 방향 고정, mods.k = 위력 배율
  const P0 = S.p, p = mods.at ? { x: mods.at.x, y: mods.at.y } : P0, sh = SHAPES[shape], dmg = sh.dmg * mul * (mods.k || 1);
  const dir = mods.dir ?? (mods.at ? (t => t ? Math.atan2(t.y - p.y, t.x - p.x) : P0.face)(nearestFrom(p.x, p.y, 600)) : aimDir());
  if (!mods.at) P0.face = dir;
  shapeSnd(shape, els, big, mods);   // v7.8 모양별 소리
  if (shape === 'lance' && mods.at) { S.pshots.push({ x: p.x, y: p.y, vx: Math.cos(dir) * 900, vy: Math.sin(dir) * 900, r: 14 * areaShot(), dmg, els, life: 0.25, pierce: true, hit: new Set(), dir }); return; }
  const shot = (a, r, speed, life, pierce) => S.pshots.push({ x: p.x, y: p.y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r: r * areaShot(), dmg, els, life: life * (big ? 1 : 1 + (areaMul() - 1) * 0.2), pierce, hit: new Set(), dir: a, pl: FUSE });
  const n = mods.count, sz = mods.size || 1, PL = FUSE; let plN = 0;
  const onHit = e => { if (PL && plN < 3) { plN++; S.plQueue.push({ t: 0.08 * plN, pl: PL, x: e.x, y: e.y, dir, ex: e }); } };   // 범위 공격: 맞은 적마다 (최대 3)
  if (shape === 'bolt') { if (big) for (let i = 0; i < 8; i++) shot(dir + i * Math.PI / 4, 16, 600, 1.2, true); else { const c = n || 1; for (let i = 0; i < c; i++) shot(dir + (i - (c - 1) / 2) * 0.15, 9 * sz, 560, 0.9, !!mods.pierce); } }
  if (shape === 'fan') { if (big) for (let i = 0; i < 16; i++) shot(dir + i * Math.PI / 8, 12, 520, 1.2, true); else { const c = n || 3, sp = c > 3 ? 0.22 : 0.3; for (let i = 0; i < c; i++) shot(dir + (i - (c - 1) / 2) * sp, 8 * sz, 520, 0.5, !!mods.pierce); } }
  if (shape === 'nova') {
    const R = big ? 420 * areaUlt() : sh.r * (mods.r || 1) * areaMul();
    S.fx.push({ type: 'nova', x: p.x, y: p.y, R, color: ELEMENTS[els[0]].color, t: big ? 0.5 : 0.3, max: big ? 0.5 : 0.3 });
    for (const e of S.enemies) if (e.state !== 'spawn' && Math.hypot(e.x - p.x, e.y - p.y) < R + e.r) { applyHit(e, dmg, Math.atan2(e.y - p.y, e.x - p.x), els); onHit(e); }
  }
  if (shape === 'spirit' && false) { const c = big ? 4 : (n || 1), life = (big ? 8 : sh.life) * (T('summoner', 10, 'a') ? 2 : 1); for (let i = 0; i < c; i++) addSpirit(els, mul * sh.dmg / 6 * (T('summoner', 5, 'b') ? 1.5 : 1), life); }
  if (shape === 'cleave' || shape === 'spin') {   // 기사: 넓게 베기 / 제자리 회전
    const R = (shape === 'spin' ? (big ? 300 : sh.r) : (big ? 220 : sh.range)) * (big ? areaUlt() : areaMul()), arc = shape === 'spin' || big || mods.at ? 6.3 : 2.2;   // 다른 자리에서 터지는 베기는 한 바퀴
    S.fx.push({ type: 'slash', x: p.x, y: p.y, dir, t: 0.26, max: 0.26, power: true, range: R, arc, skill: true, color: els[0] && els[0] !== 'none' ? ELEMENTS[els[0]].color : null });
    for (const e of S.enemies) if (e.state !== 'spawn' && Math.hypot(e.x - p.x, e.y - p.y) < R + e.r && (arc > 6 || Math.abs(angDiff(Math.atan2(e.y - p.y, e.x - p.x), dir)) < arc / 2)) { applyHit(e, dmg, Math.atan2(e.y - p.y, e.x - p.x), els); onHit(e); }
  }
  if (shape === 'dagger') { if (big) for (let i = 0; i < 16; i++) shot(dir + i * Math.PI / 8, 7, 800, 0.9, true); else for (let i = 0; i < 2; i++) shot(dir + (i - 0.5) * 0.08, 6, 800, 0.7, false); }
  if (shape === 'sprite' && big) for (let i = 0; i < 5 + sumExtra(); i++) addSpirit(els, dmg / 6 * sumPow(), 5);   // 궁극기: 잠깐 정령 무리
  if (shape === 'sprite' && !big) {   // v8.4 정령 부르기: 계속 남는 정령 하나(멀리서 쏜다) / 네크로는 혼불
    if (PROG.job === 'summoner') castSummonSprite(els, mul);
    else addSpirit(els, dmg / 6 * sumPow(), 2.4); }
  if (shape === 'fist' && !big && PROG.job === 'summoner') {   // v8.5 수호수 명령(골렘 주먹·뿌리 일격·성채의 돌·짐승왕의 돌진·처형)
    castSummonFist(els, mul, dmg, dir, sh.r);
  } else if (shape === 'fist') {   // 골렘 주먹: 적 발밑에서 솟구침
    const ts = S.enemies.filter(e => e.state !== 'spawn').sort((a, b) => (marked(b) - marked(a)) || Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y)).slice(0, big ? 5 : 1);
    if (!ts.length) ts.push({ x: p.x + Math.cos(dir) * 120, y: p.y + Math.sin(dir) * 120 });
    for (const e of ts) S.runes.push({ x: e.x, y: e.y, t: 0.35, max: 0.35, r: (big ? 110 : sh.r) * areaMul(), dmg: dmg * sumPow(), els, fist: true, pl: FUSE });
  }
  if (shape === 'charge' && !big && PROG.job === 'summoner') {   // v8.5 짐승 정령 / 네크로는 해골 창병
    castSummonCharge(els, mul, dmg, dir);
  } else if (shape === 'charge') {   // 정령 돌진: 짐승 모양 정령이 꿰뚫고 달림
    const c = big ? 6 : 1; for (let i = 0; i < c; i++) { const a = big ? dir + i * Math.PI / 3 : dir;
      S.pshots.push({ x: p.x, y: p.y, vx: Math.cos(a) * 600, vy: Math.sin(a) * 600, r: (big ? 20 : 15) * areaShot(), dmg: dmg * sumPow(), els, life: 0.55, pierce: true, hit: new Set(), dir: a, beast: true, summon: true, pl: FUSE }); }
  }
  if (shape === 'flock' && false) { for (let i = 0; i < (big ? 14 : 5); i++) { const a = dir + (Math.random() - 0.5) * 2.4; S.pshots.push({ x: p.x, y: p.y, vx: Math.cos(a) * 360, vy: Math.sin(a) * 360, r: 5, dmg, els, life: 2, pierce: false, hit: new Set(), dir: a, homing: true }); } }
  if (shape === 'stomp' && false) {
    const ts = S.enemies.filter(e => e.state !== 'spawn').slice(0, big ? 4 : 1);
    if (!ts.length) ts.push({ x: p.x + Math.cos(dir) * 120, y: p.y + Math.sin(dir) * 120 });
    for (const e of ts) S.runes.push({ x: e.x, y: e.y, t: 0.4, max: 0.4, r: big ? 140 : sh.r, dmg, els, stomp: true });
  }
  if (shape === 'totem') {   // 토템: 세워 두면 0.5초마다 주변을 침
    const c = big ? 3 : 1;
    for (let i = 0; i < c; i++) { const a = dir + i * 2.09, off = big ? 110 : 0;
      S.totems.push({ x: p.x + Math.cos(a) * off, y: p.y + Math.sin(a) * off, t: (big ? 6 : sh.life) * (PROG.job === 'summoner' ? 1.3 : 1), r: (big ? 130 : sh.r) * areaMul(), dmg, els, cd: 0 }); }
  }
  if (shape === 'lance') {
    const dist = big ? 320 : sh.dist * (mods.dist || 1);
    p.lunge = { dir, left: dist, speed: big ? 1400 : 1000, dmg, els, hit: new Set(), width: (big ? 60 : 32 * (mods.width || 1)) * areaShot(), pl: FUSE, plD: 0, plN: 0 };
    if (big || mods.invuln) p.invuln = Math.max(p.invuln, dist / 1400 + 0.1);
  }
  if (big) S.shake = Math.max(S.shake, CFG.feel.shakeUlt * 0.7);
}

// 맞힌 적에게 성질 효과. 같은 성질이 겹치면 더 세짐
function applyHit(e, dmg, dir, els, chained) {
  const n = k => els.filter(x => x === k).length, C = SUB_CFG;
  if (n('fire') && !(e.onFire > 0)) SND.play('ignite'); if (n('ice') && !(e.slow > 0)) SND.play('freeze');   // v7.8 불붙음·얼어붙음은 그 성질일 때만
  dmg *= subDmgMul(); if (e.cursed > 0) dmg *= C.curseMul;
  uqHit(e, chained); damage(e, dmg, dir, 1 + n('wind') * (SKILL_CFG.windKnock - 1));
  if (n('holy')) S.p.hp = Math.min(S.p.maxHp, S.p.hp + C.holyHeal);
  if (n('curse')) e.cursed = C.curseTime;
  if (n('plague')) { e.burn = C.poisonTime; e.burnDmg = C.poisonDmg * 1.5 * n('plague'); e.burnT = e.burnT || SKILL_CFG.burnTick; }
  if (n('poison')) { e.burn = C.poisonTime; e.burnDmg = C.poisonDmg * n('poison'); e.burnT = e.burnT || SKILL_CFG.burnTick; }
  if (n('dark') && !chained) for (const o of S.enemies) if (o !== e && o.state !== 'spawn' && Math.hypot(o.x - e.x, o.y - e.y) < C.darkR * areaMul() + o.r) applyHit(o, dmg * C.darkMul, Math.atan2(o.y - e.y, o.x - e.x), els, true);
  if (n('fire')) { e.onFire = SKILL_CFG.burnTime; e.burn = SKILL_CFG.burnTime; e.burnDmg = SKILL_CFG.burnDmg * n('fire'); e.burnT = e.burnT || SKILL_CFG.burnTick; }
  if (n('ice')) e.slow = SKILL_CFG.slowTime * n('ice');
  if (n('bolt') && !chained) {
    let best = null, bd = SKILL_CFG.chainRange * areaMul();
    for (const o of S.enemies) { if (o === e || o.state === 'spawn') continue; const d = Math.hypot(o.x - e.x, o.y - e.y); if (d < bd) { bd = d; best = o; } }
    if (best) {
      S.fx.push({ type: 'zap', x: e.x, y: e.y, x2: best.x, y2: best.y, t: 0.15, max: 0.15 }); SND.play('zap');
      applyHit(best, dmg * SKILL_CFG.chainMul * n('bolt'), Math.atan2(best.y - e.y, best.x - e.x), els, true);
    }
  }
}
function tickBurn(e, dt) {
  if (!(e.burn > 0)) return;
  e.burn -= dt; e.burnT -= dt;
  if (e.burnT <= 0) { e.burnT = SKILL_CFG.burnTick; if (e.invuln > 0) return; e.hp -= e.burnDmg * uqBurn(); e.flash = 0.05; if (e.kind === 'boss') bossCheckPhase(e); }
}

function updateSkills(dt) {
  const p = S.p;
  for (let i = 0; i < 3; i++) S.skillCd[i] -= dt;
  updateSpirits(dt); updateJobSkills(dt);
  for (const t of S.totems) { t.t -= dt; t.cd -= dt; if (t.cd <= 0) { t.cd = 0.5; burst(t.x, t.y, t.r, t.dmg, t.els, true, true); SND.play('totemTick'); } }
  S.totems = S.totems.filter(t => t.t > 0);
  for (const q of S.ultQueue) { q.t -= dt; if (q.t <= 0) { fireMove(q.move, q.els, q.mul, q.big); q.done = true; } }
  S.ultQueue = S.ultQueue.filter(q => !q.done);
  for (const q of S.plQueue) { q.t -= dt; if (q.t <= 0) { firePayload(q.pl, q.x, q.y, q.dir, q.ex); q.done = true; } }
  S.plQueue = S.plQueue.filter(q => !q.done);
  if (p.lunge) {
    const L = p.lunge, step = Math.min(L.left, L.speed * dt);
    S.trails.push({ x: p.x, y: p.y, a: 1 });
    if (moveBody(p, Math.cos(L.dir) * step, Math.sin(L.dir) * step, p.size / 2)) L.left = 0; else L.left -= step;
    if (L.pl) { L.plD += step; if (L.plD >= 55 && L.plN < 3) { L.plD = 0; L.plN++; firePayload(L.pl, p.x, p.y, L.dir); } }   // 돌진: 지나가는 길에 계속
    for (const e of S.enemies) if (e.state !== 'spawn' && !L.hit.has(e) && Math.hypot(e.x - p.x, e.y - p.y) < e.r + L.width) { L.hit.add(e); applyHit(e, L.dmg, L.dir, L.els); }
    if (L.left <= 0) { p.lunge = null; if (L.onEnd) L.onEnd(); }
  }
  for (const b of S.pshots) {
    if (b.homing) { const t = nearestFrom(b.x, b.y, 500); if (t) { const a = Math.atan2(t.y - b.y, t.x - b.x), sp = Math.hypot(b.vx, b.vy), cur = Math.atan2(b.vy, b.vx), na = cur + Math.max(-6 * dt, Math.min(6 * dt, angDiff(a, cur))); b.vx = Math.cos(na) * sp; b.vy = Math.sin(na) * sp; b.dir = na; } }
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    if (b.life <= 0 || hitsWall(b.x, b.y, 2)) { b.dead = true; if (b.onEnd) b.onEnd(b.x - b.vx * dt, b.y - b.vy * dt, b.dir, null); if (b.pl && !b.plN) firePayload(b.pl, b.x - b.vx * dt, b.y - b.vy * dt, b.dir); continue; }
    for (const e of S.enemies) if (e.state !== 'spawn' && !b.hit.has(e) && Math.hypot(e.x - b.x, e.y - b.y) < e.r + b.r) {
      b.hit.add(e); applyHit(e, b.dmg * (b.summon && marked(e) ? SUMMON.markMul : 1), b.dir, b.els);
      if (b.mark) S.mark = { e, t: SUMMON.markTime };
      if (b.onEnd && !b.pierce) { b.onEnd(e.x, e.y, b.dir, e); b.onEnd = null; }
      if (b.pl && (b.plN || 0) < 2) { b.plN = (b.plN || 0) + 1; firePayload(b.pl, e.x, e.y, b.dir, e); }
      if (!b.pierce) { b.dead = true; break; }
    }
  }
  S.pshots = S.pshots.filter(b => !b.dead);
}
