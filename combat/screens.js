// 공방 (전투 전). v8.9 한 화면: 왼쪽 칸 목록, 오른쪽에서 바로 고친다.
'use strict';
const LO = document.getElementById('loadout');
let loFocus = 0, loMode = null, loUlt = 0, loPart = 0, loSug = 0;   // loPart: 장착 칸의 첫 스킬(0) / 이어지는 스킬(1)   // loMode: null(첫 화면) | ['skills', i] | ['ult']
function iconCanvas(shape, els, size = 34) {
  const c = document.createElement('canvas'), d = Math.min(2, devicePixelRatio || 1);
  c.width = c.height = size * d; c.style.width = c.style.height = size + 'px';
  const g = c.getContext('2d'); g.scale(d, d); ART.skillIcon(g, size / 2, size / 2, size - 2, shape, els); return c;
}
const slotDesc = s => fuseDesc(s) || (s[2] ? uniqueDef(s[2]).desc : SHAPES[s[0]].desc);
function skillChoices() {   // 지금 직업에서 쓸 수 있는 스킬: 기초 모양 + 직업 스킬
  const j = PROG.job || 'knight';
  return [...jobShapes().filter(k => partOpen('shape', k)).map(k => ({ k: 's:' + k, s: [k] })),
          ...[j, partnerJob()].filter(Boolean).flatMap(jj => Object.keys(JOBS[jj].skills).map(l => jj + ':' + l)).filter(uniqueOpen).map(u => ({ k: 'u:' + u, s: ['bolt', null, u] }))];
}
const choiceKey = s => s[2] ? 'u:' + s[2] : 's:' + s[0];
function lockedHint() {
  const sh = jobShapes().filter(k => !partOpen('shape', k)).map(k => `${SHAPES[k].name} Lv${partLv('shape', k)}`);
  const el = Object.keys(ELEMENTS).filter(k => partLv('el', k) != null && !partOpen('el', k)).map(k => `${ELEMENTS[k].name} Lv${partLv('el', k)}`);
  const j = PROG.job || 'knight', us = Object.keys(JOBS[j].skills).filter(l => !uniqueOpen(j + ':' + l)).map(l => `${JOBS[j].skills[l].name} Lv${LVS.skill[l]}`);
  const all = [...sh, ...us, ...el];
  return all.length ? `<div class="lo-hint">아직 닫혀 있다 · ${all.join(' · ')}</div>` : '';
}
// 직업 스킬 미리보기 그림: [①일 때 비슷한 길, ②일 때 비슷한 터짐]
const PREV_JOB = { guard: ['cleave', 'nova'], stance: ['spin', 'spin'], leap: ['fist', 'nova'], blink: ['nova', 'nova'], rune: ['fist', 'fist'], meteor: ['meteor', 'meteor'],
  smoke: ['nova', 'nova'], knives: ['fan', 'fan'], clone: ['cleave', 'cleave'], taunt: ['nova', 'nova'], golemUp: ['fist', 'fist'], king: ['fist', 'nova'] };
// ---------------------------------------------------------------------------
// v8.9 공방 한 화면: 왼쪽 = 기술 3칸 + 궁극기(쿨·위력·칸이 한눈에), 오른쪽 = 고른 칸을 바로 고친다.
// 칸을 누르면 오른쪽이 바로 그 칸이 된다(따로 "바꾸기"를 누르지 않는다). 아래 기술을 누르면 ① 또는 ②에 바로 들어간다.
// 소환사는 위에 계약 칸을 늘 보여 주고, 기술마다 몇 칸을 쓰는지·칸이 모자라면 무슨 일이 생기는지 적는다.
// ---------------------------------------------------------------------------
const sumJob = () => PROG.job === 'summoner';
function slotCost(s) {   // 이 기술이 계약 칸을 몇 개 쓰나(소환사만). 섞인 소환수 2, 정령·짐승 정령 1, 골렘 명령·직업 기술 0
  if (!sumJob() || !s) return 0;
  if (fusedOf(s)) return 2;
  return !s[2] && (s[0] === 'sprite' || s[0] === 'charge') ? 1 : 0;
}
const pips = (n, on, cls = '') => Array.from({ length: n }, (_, i) => `<i class="wk-pip${i < on ? ' on' : ''}${cls}"></i>`).join('');
const powerOf = s => s[2] || slotCost(s) || s[0] === 'fist' && sumJob() ? null : Math.round(SHAPES[s[0]].dmg * skillDmgMul());
const guardShort = () => SUMMON.guard[guardKind()].short;
function nextCapHint() { const lv = jobLv('summoner'); return lv < 10 ? 'Lv10에 2칸' : lv < 20 ? 'Lv20에 3칸' : !aliasOn() ? '별칭을 얻으면 4칸' : !trueOn() ? '진명을 지으면 5칸' : ''; }
function capNeed() { return LOADOUT.skills.reduce((n, s) => n + slotCost(s), 0); }
function summonBar() {   // 위쪽 띠: 계약 칸
  if (!sumJob()) return '';
  const cap = summonCap(), need = capNeed(), nx = nextCapHint();
  return `<div class="wk-cap-bar${need > cap ? ' warn' : ''}${isNecro() ? ' necro' : ''}"><span class="wk-capl">계약 칸</span><span class="wk-pips">${pips(cap, Math.min(cap, need))}</span>
    <span class="wk-capt">${need > cap ? `이 구성은 ${need}칸을 부른다. 칸이 ${cap}개라 새로 부르면 먼저 부른 것이 돌아간다.` : `소환수 1칸 · 섞인 소환수 2칸 · ${guardShort()}${vjosa(guardShort(), '은', '는').slice(guardShort().length)} 칸을 쓰지 않는다.${isNecro() ? ` 쓰러진 적은 칸 밖 해골로 일어난다(최대 ${legionCap()}).` : ''}`}${nx ? ` <em>${nx}</em>` : ''}</span></div>`;
}
function rowSub(s) {
  const c = slotCost(s), pw = powerOf(s), parts = [`쿨 ${slotCd(s).toFixed(1)}초`];
  if (pw) parts.push(`위력 ${pw}`);
  if (sumJob()) parts.push(c ? `<span class="wk-pips sm">${pips(c, c)}</span>${c}칸` : '칸 안 씀');
  return parts.join(' · ');
}
// 궁극기 설명(소환사는 합신 / 네크로는 장송 행진)
const VERB_SHORT = { throw: '①을 날린다', split: '①이 세 갈래로', echo: '①이 다시 울린다', rune: '①을 바닥에 새긴다', orbit: '①이 내 주위를 돈다', stick: '꽂힌 적에서 ①',
  seek: '①이 적을 쫓는다', erupt: '발밑에서 ①이 솟는다', dash: '달려간 끝에서 ①', pull: '① 뒤 적을 끌어모은다',
  ward: '막아 내고 ①', riposte: '다가오면 ①', pound: '뛰어내리며 ①', shift: '건너뛰며 두 번 ①', knock: '①을 세 번 두드린다', drop: '하늘에서 ①',
  hide: '숨었다 뒤에서 ①', volley: '①이 세 번 연달아', mirror: '그림자도 ①', entrust: '수호수가 ①', march: '①이 점점 크게', reign: '저절로 ① 네 번' };
const ULT_WORD = { beam: '빛줄기', dash: '돌진', slam: '내려찍기', roar: '포효' };
function ultDesc() {
  const u = ultParts(), ul = LOADOUT.ult;
  if (sumJob()) {
    if (isNecro()) return `곁의 망자가 모두 줄지어 ${SUMMON.marchT}초 행진하며 지나는 길을 벤다. 망자가 많을수록 세다.`;
    const atk = ul.map(m => ULT_WORD[ULT_ATK[m[2] ? uniqueDef(m[2]).act : m[0]] || 'slam']);
    return `곁의 소환수가 하나로 합쳐 ${SUMMON.hapsinT}초 싸운다. ${atk.join(' → ')} 순서로 친다. 소환수가 많을수록 세다.`;
  }
  const els = u.els.filter(k => k !== 'none');
  return `${u.names.map((n, i) => '①②③'[i] + ' ' + n).join(' → ')} 순서로 크게 터진다.${els.length ? ' ' + [...new Set(els)].map(k => `<em style="color:${ELEMENTS[k].color}">${ELEMENTS[k].name}</em>`).join(' + ') + ' 효과가 모두 붙는다.' : ''}`;
}
// 소환사 미리보기: 소환사·수호수·불러낸 소환수(머리 위에 칸 마름모)
function sumKinds(s) { const k = fusedOf(s); if (k) return [k]; if (s[2]) return []; return s[0] === 'sprite' ? [isNecro() ? 'soul' : 'wisp'] : s[0] === 'charge' ? [isNecro() ? 'skel' : 'beast'] : []; }
function sumPreview(g, W, H, s, t) {
  g.fillStyle = '#0a0806'; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(255,255,255,0.025)'; for (let x = 0; x < W; x += 24) g.fillRect(x, 0, 1, H); for (let y = 0; y < H; y += 16) g.fillRect(0, y, W, 1);
  const base = H * 0.72, el = s[1], pc = isNecro() ? '#7fe0d0' : '#ff9ad0';
  { const f = FIG.hero(FIG.heroId()); if (f.ok) FIG.body(g, f, FIG.cellOf(f, 'i', Math.floor(t * 2) % 6, false), 26, base, { s: 0.7 }); }   // 소환사
  const G = { kind: guardKind(), x: 66, y: base - 4, hp: 1, maxHp: 1, els: [el], face: 0, slot: 0, swing: s[0] === 'fist' && !s[2] && t % 1.6 < 0.3 ? 0.2 : 0 };
  try { ART.summon(g, G, s[2] && /taunt/.test(uniqueDef(s[2]).act)); } catch (e) {}
  const ks = sumKinds(s), ex = W - 40;
  [0.35, 0.65].forEach((k, i) => { g.fillStyle = '#7a2a26'; g.beginPath(); g.arc(ex - i * 18, H * k + 6, 8, 0, 7); g.fill(); });
  ks.forEach((kind, i) => {
    const x = W * 0.48 + i * 40, y = base - 2 + Math.sin(t * 3 + i) * 1.5, o = { kind, x, y, hp: 1, maxHp: 1, els: [el], face: 0, slot: i + 1 };
    try { ART.summon(g, o); } catch (e) {}
    const c = slotCost(s), top = y - (kind === 'bigwisp' || kind === 'griffin' ? 46 : 40);
    for (let j = 0; j < c; j++) { const px = x - (c * 10) / 2 + j * 10 + 1; g.fillStyle = pc; g.save(); g.translate(px + 4, top); g.rotate(Math.PI / 4); g.fillRect(-3, -3, 6, 6); g.restore(); }
    const k = (t * 1.3 + i * 0.4) % 1; if (kind !== 'ward') { g.fillStyle = ELEMENTS[el].color === '#c9cfdc' ? pc : ELEMENTS[el].color; g.globalAlpha = 1 - k; g.beginPath(); g.arc(x + 12 + (ex - x - 20) * k, y - 10 + (H * 0.5 - y + 14) * k, 3, 0, 7); g.fill(); g.globalAlpha = 1; } });
  if (!ks.length && s[0] === 'fist' && !s[2]) { const k = (t % 1.6) / 1.6; g.globalAlpha = 1 - k; g.strokeStyle = pc; g.lineWidth = 2; g.beginPath(); g.arc(ex, H * 0.5, 6 + k * 18, 0, 7); g.stroke(); g.globalAlpha = 1; }
}
function forgePreview(g, W, H, t) {
  const colOf = el => ELEMENTS[el].color === '#c9cfdc' ? '#9cc4ff' : ELEMENTS[el].color, pa = x => x[2] ? PREV_JOB[actOf(x)][0] : x[0], pb = x => x[2] ? PREV_JOB[actOf(x)][1] : x[0];
  if (loFocus === 3) { const U = ultParts(); return ART.ultPreview(g, W, H, U.moves.map(pa), U.els.map(colOf), t); }
  const fs = LOADOUT.skills[loFocus];
  if (sumJob() && (sumKinds(fs).length || (fs[0] === 'fist' && !fs[2] && !fs[3]))) return sumPreview(g, W, H, fs, t);
  const L = linkMove(fs); ART.fusePreview(g, W, H, pa(fs), L ? pb(L) : null, t, colOf(fs[1]));
}
function elRow(cur) {
  const els = Object.keys(ELEMENTS).filter(k => partOpen('el', k)); if (els.length < 2) return '';
  return `<div class="wk-cap">성질 · ①②에 함께 붙는다</div><div class="wk-els">${els.map(k =>
    `<button class="wk-el${cur[1] === k ? ' on' : ''}" data-el="${k}" style="--c:${ELEMENTS[k].color}"><i></i>${ELEMENTS[k].name}<small>${ELEMENTS[k].desc}</small></button>`).join('')}</div>`;
}
function renderLoadout() {
  const sk = LOADOUT.skills, ul = LOADOUT.ult, F = loFocus, isU = F === 3, j = PROG.job || 'knight';
  const ic = (m, el, z) => m ? `<span class="wk-ic" data-ic="${slotIcon(m)},${el},${z}"></span>` : `<span class="wk-ic wk-empty" style="width:${z}px;height:${z}px">?</span>`;
  // 왼쪽: 칸 목록
  const keyOf = i => PC.on ? ['Q', 'E', 'R', 'F'][i] : ['1', '2', '3', '궁'][i];
  const rows = sk.map((s, i) => `<button class="wk-row${F === i ? ' on' : ''}" data-focus="${i}"><span class="wk-key">${keyOf(i)}</span>
      <span class="wk-ics">${ic(s, s[1], 26)}<i class="wk-plus">+</i>${ic(linkMove(s), s[1], 26)}</span>
      <span class="wk-txt"><b>${slotName(s)}</b><small>${rowSub(s)}</small></span></button>`).join('')
    + `<button class="wk-row ult${isU ? ' on' : ''}" data-focus="3"><span class="wk-key">${keyOf(3)}</span><span class="wk-ics"><span class="wk-ic" data-ult></span></span>
      <span class="wk-txt"><b>${esc(LOADOUT.ultName || '이름 없는 궁극기')}</b><small>궁극기 · 위력 ×${ultMulNow()} · 쿨 길다</small></span></button>`;
  // 오른쪽: 고른 칸 고치기
  let ed;
  const usedAt = k => sk.map((o, i) => i !== F && (choiceKey(o) === k || o[3] === k) ? i + 1 : 0).filter(Boolean);
  if (!isU) {
    const s = sk[F], L = linkMove(s), c = ELEMENTS[s[1]].color, sumA = sumJob() && !s[2] && SUM_SHAPES.includes(s[0]);
    const sock = (i, m, lab) => `<button class="wk-sock${loPart === i ? ' on' : ''}" data-part="${i}" style="--c:${c}"><small>${lab}</small>
      <span class="wk-sk">${ic(m, s[1], 28)}<b>${m ? moveName(m) : '비어 있음'}</b></span></button>`;
    const tile = (k, icon, name, sub, on) => `<button class="wk-tile${on ? ' on' : ''}" data-pick="${k}" style="--c:${c}">${icon ? `<span class="wk-ic" data-ic="${icon},${s[1]},26"></span>` : '<span class="wk-ic wk-empty" style="width:26px;height:26px">–</span>'}
      <span class="wk-tt"><b>${name}${usedAt(k).map(n => `<i class="fz-used">${n}</i>`).join('')}</b><small>${sub}</small></span></button>`;
    const ch = skillChoices();
    const tiles = ch.map(x => {
      const isJob = x.k[0] === 'u', nm = isJob ? uniqueDef(x.s[2]).name : SHAPES[x.s[0]].name, icon = isJob ? slotIcon(x.s) : x.s[0];
      if (loPart === 0) { const t = isJob ? [s[0], s[1], x.s[2]] : [x.s[0], s[1], null], cst = slotCost(t);
        return tile(x.k, icon, nm, `쿨 ${moveCd(t).toFixed(1)}초${sumJob() ? cst ? ` · ${cst}칸` : ' · 칸 안 씀' : ''}`, choiceKey(s) === x.k); }
      const t = [s[0], s[1], s[2], x.k], fk = fusedOf(t);
      return tile(x.k, icon, nm, fk ? `→ ${fusedName(fk)} · 2칸` : `→ ${VERB_SHORT[verbOf(linkMove(t)).id] || verbOf(linkMove(t)).name}`, s[3] === x.k); }).join('')
      + (loPart === 1 ? tile('', null, '② 비우기', '①만 쓴다', !s[3]) : '');
    const fk = fusedOf(s), resSub = [`쿨 ${slotCd(s).toFixed(1)}초`, powerOf(s) ? `위력 ${powerOf(s)}` : '', sumJob() ? (slotCost(s) ? `${slotCost(s)}칸` : '칸 안 씀') : ''].filter(Boolean).join(' · ');
    ed = `<div class="wk-eq">${sock(0, s, '① 기술')}<i class="wk-op">+</i>${sock(1, L, sumA ? '② 섞을 소환' : '② ①을 바꾼다')}<i class="wk-op">=</i>
        <div class="wk-res"><small>${fk ? '섞인 소환수' : L ? '합체' : '결과'}</small><b>${slotName(s)}</b><span>${resSub}</span></div></div>
      <canvas class="wk-cv"></canvas>
      <div class="wk-desc">${slotDesc(s)}${!L ? `<span class="wk-dim"> ${sumA ? '②에 소환 기술을 넣으면 둘이 섞여 큰 소환수가 된다(2칸).' : '②를 채우면 ①이 바뀐다.'}</span>` : ''}${rxHint(s) ? `<span class="wk-dim"> 반응: ${rxHint(s)}</span>` : ''}</div>
      <div class="wk-cap">${loPart ? '② 칸에 넣을 것' : '① 칸에 넣을 것'}</div><div class="wk-tiles">${tiles}</div>${elRow(s)}${lockedHint()}`;
  } else {
    const cur = ul[loUlt], c = ELEMENTS[cur[1]].color;
    const tiles = skillChoices().map(x => { const isJob = x.k[0] === 'u', nm = isJob ? uniqueDef(x.s[2]).name : SHAPES[x.s[0]].name, icon = isJob ? slotIcon(x.s) : x.s[0];
      return `<button class="wk-tile${choiceKey(cur) === x.k ? ' on' : ''}" data-pick="${x.k}" style="--c:${c}"><span class="wk-ic" data-ic="${icon},${cur[1]},26"></span><span class="wk-tt"><b>${nm}</b><small>${isJob ? '직업 기술' : '기초 기술'}</small></span></button>`; }).join('');
    ed = `<div class="wk-eq">${ul.map((m, i) => `<button class="wk-sock${i === loUlt ? ' on' : ''}" data-ui="${i}" style="--c:${ELEMENTS[m[1]].color}"><small>재료 ${i + 1}</small><span class="wk-sk">${ic(m, m[1], 28)}<b>${moveName(m)}</b></span></button>`).join('<i class="wk-op">·</i>')}</div>
      <canvas class="wk-cv"></canvas>
      <div class="wk-desc">${ultDesc()}<span class="wk-dim"> 위력 ×${ultMulNow()}. 쿨이 길고, 저스트 회피로 줄어든다.</span></div>
      <div class="wk-name"><input class="lo-in" maxlength="12" placeholder="궁극기 이름"><button class="wk-btn lo-rec">추천</button></div>
      <div class="wk-cap">재료 ${loUlt + 1}에 넣을 것</div><div class="wk-tiles">${tiles}</div>${elRow(cur)}`;
  }
  LO.innerHTML = `<div class="wk${sumJob() && isNecro() ? ' necro' : ''}"><div class="wk-top">${S.mode === 'town' ? '<button class="inv-tab on">기술</button><button class="inv-tab wk-up">무기 강화</button>' : '<b class="wk-title">공방</b>'}<span class="wk-job">${jobTitle()} · Lv${curLv()}</span>${summonBar()}<button class="wk-btn wk-close">닫기</button></div>
    <div class="wk-body"><div class="wk-left">${rows}</div><div class="wk-right">${ed}</div></div></div>`;
  LO.querySelectorAll('[data-ic]').forEach(el => { const [sh, e, z] = el.dataset.ic.split(','); el.appendChild(iconCanvas(sh, [e], +z)); });
  LO.querySelectorAll('[data-ult]').forEach(el => { const u = ultParts(); el.appendChild(iconCanvas(u.icon, u.els, 26)); });
  const inp = LO.querySelector('.lo-in');
  if (inp) { inp.value = LOADOUT.ultName || ''; inp.oninput = () => { LOADOUT.ultName = inp.value; const r = LO.querySelector('.wk-row.ult b'); if (r) r.textContent = inp.value || '이름 없는 궁극기'; };
    LO.querySelector('.lo-rec').onclick = () => { const s = ultSuggest(); inp.value = LOADOUT.ultName = s[loSug++ % s.length]; inp.oninput(); }; }
  const re = () => { if (inp) LOADOUT.ultName = inp.value.trim(); renderLoadout(); };
  LO.querySelectorAll('[data-focus]').forEach(b => b.onclick = () => { loFocus = +b.dataset.focus; loPart = 0; loUlt = 0; re(); });
  LO.querySelectorAll('[data-part]').forEach(b => b.onclick = () => { loPart = +b.dataset.part; re(); });
  LO.querySelectorAll('[data-ui]').forEach(b => b.onclick = () => { loUlt = +b.dataset.ui; re(); });
  LO.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => { const k = b.dataset.pick, cur = isU ? ul[loUlt] : sk[F];
    if (!isU && loPart === 1) { if (k) cur[3] = k; else cur.length = Math.min(cur.length, 3); return re(); }
    const [t, v] = k.split(/:(.*)/); if (t === 's') { cur[0] = v; cur[2] = null; } else { cur[0] = 'bolt'; cur[2] = v; }
    if (!isU && !cur[3]) loPart = 1;   // ①을 고르면 바로 ② 차례
    else if (isU) loUlt = Math.min(2, loUlt + 1);
    re(); });
  LO.querySelectorAll('[data-el]').forEach(b => b.onclick = () => { (isU ? ul[loUlt] : sk[F])[1] = b.dataset.el; re(); });
  LO.querySelector('.wk-close').onclick = closeLoadout; const up = LO.querySelector('.wk-up'); if (up) up.onclick = () => { closeLoadout(); openForge(); };
  const cv = LO.querySelector('.wk-cv');
  if (cv) { const W = cv.clientWidth || 300, H = cv.clientHeight || 70; cv.width = W * 2; cv.height = H * 2; const g = cv.getContext('2d'), t0 = performance.now();
    const loop = () => { if (!cv.isConnected || LO.style.display === 'none') return; g.setTransform(2, 0, 0, 2, 0, 0); try { forgePreview(g, W, H, (performance.now() - t0) / 1000); } catch (e) {} requestAnimationFrame(loop); };
    loop(); }
}
function closeLoadout() { const inp = LO.querySelector('.lo-in'); if (inp) LOADOUT.ultName = inp.value.trim(); saveLoadout(); LO.style.display = 'none'; S.paused = false; }
function openLoadout() { S.paused = true; loMode = null; loPart = 0; loUlt = 0; sanitizeLoadout(); renderLoadout(); LO.style.display = 'flex'; }
// 키보드: 1~4(또는 Q E R F)로 칸 고르기, ←→로 ①② 바꾸기, Esc·Enter로 닫기
addEventListener('keydown', e => {
  if (LO.style.display !== 'flex' || (e.target && e.target.tagName === 'INPUT' && e.code !== 'Escape' && e.code !== 'Enter')) return;
  const n = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, KeyQ: 0, KeyE: 1, KeyR: 2, KeyF: 3 }[e.code];
  if (n != null) { loFocus = n; loPart = 0; loUlt = 0; renderLoadout(); }
  else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') { const d = e.code === 'ArrowLeft' ? -1 : 1; if (loFocus === 3) loUlt = (loUlt + d + 3) % 3; else loPart = loPart ? 0 : 1; renderLoadout(); }
  else if (e.code === 'ArrowUp' || e.code === 'ArrowDown') { loFocus = (loFocus + (e.code === 'ArrowUp' ? 3 : 1)) % 4; loPart = 0; loUlt = 0; renderLoadout(); }
  else if (e.code === 'Escape' || e.code === 'Enter') closeLoadout();
  else return;
  e.preventDefault(); e.stopImmediatePropagation();
}, true);

// 사원: 직업 트리. 맨 위 세 칸 = 기본 직업 / 전직(지금 단계) / 섞은 직업. 아래 룬을 누르면 오른쪽에 설명이 뜬다.
// 가진 전직서·이름 조각 목록은 여기 두지 않는다(가방에서 본다). 막힌 칸은 "무엇을 하려면 무엇이 필요하다"만.
const SH = document.getElementById('shrine');
let shSel = null, shPend = null;
const ga = n => [2, 4, 5, 9].includes(n % 10) && n % 10 !== 0 ? '가' : '이';   // Lv5가 / Lv10이
const needLv = l => `Lv${l}${ga(l)} 되어야 한다`;
function shrineNodes() {
  const j = PROG.job, J = JOBS[j], lv = jobLv(j), u = subOf(j), m = mixOf(j), pj = partnerJob(), tr = PROG.train[j] || {}, el = defEl();
  const N = {}, add = (id, o) => (N[id] = Object.assign({ id }, o));
  // 기본 직업
  add('job', { hex: true, title: J.name, cap: J.fam + ' 계열', got: true, color: J.color, desc: `기본 공격: ${J.atkDesc}.` });
  Object.keys(J.shapes).forEach(l => add('sh' + l, { icon: J.shapes[l], els: [el], lv: LVS.shape[l], title: SHAPES[J.shapes[l]].name, cap: '기초 기술', got: lv >= LVS.shape[l], desc: SHAPES[J.shapes[l]].desc + '.', need: needLv(LVS.shape[l]) }));
  Object.keys(J.skills).forEach(l => { const k = J.skills[l]; add('sk' + l, { icon: 'J:' + k.act, els: [el], lv: LVS.skill[l], title: k.name, cap: `직업 기술 · 쿨 ${k.cd}초`, got: lv >= LVS.skill[l], desc: k.desc + '.', need: needLv(LVS.skill[l]) }); });
  add('pa', { icon: 'passive', els: ['none'], title: '타고난 힘', cap: '패시브', got: true, desc: J.passive + '.' });
  [10, 15].forEach(l => { const opts = l === 10 ? J.train[10] : J.train[15] || TRAIN15, o = opts.find(x => x.id === tr[l]);
    add('tr' + l, { icon: 'train', els: ['none'], lv: LVS.train[l], title: o ? '단련: ' + o.name : '단련', cap: `Lv${LVS.train[l]} 단련 · 언제든 고쳐 익힐 수 있다`, got: lv >= LVS.train[l] && !!o, open: lv >= LVS.train[l] && !o,
      desc: o ? o.desc + '.' : '둘 가운데 하나를 몸에 익힌다.', need: needLv(LVS.train[l]), train: l, opts }); });
  // 전직(2단 → 3단 섞임 → 4단 별칭 → 5단 진명)
  const tier = !u ? '전직' : trueOn() ? '5단 · 진명' : aliasOn() ? '4단 · 별칭' : m ? '3단 · 섞인 직업' : '2단 · 전직';
  add('sub', { hex: true, title: u ? sub().name : '전직', cap: tier, got: !!u, open: !u && lv >= LVS.sub, color: u ? ELEMENTS[sub().el].color : '#8a7c5c',
    desc: u ? `${ELEMENTS[sub().el].name} 속성이 모든 기술에 깃든다. 기술 범위 ${areaPct(1)}.` + (aliasOn() ? truthDesc(m, trueOn() ? 5 : 4) : '') : '네 갈래 길 가운데 하나를 걷는다. 고른 길은 되돌릴 수 없고, 그 길의 속성이 모든 기술에 깃든다.',
    need: needLv(LVS.sub), pick: !u && lv >= LVS.sub ? SUBS[j].map(o => ({ key: 'sub:' + o.id, name: o.name, sub: ELEMENTS[o.el].name, desc: o.desc })) : null });
  add('sp', { icon: 'passive', els: [u ? u.el : 'none'], title: u ? u.name + '의 힘' : '전직의 힘', cap: '전직 패시브', got: !!u, desc: u ? u.desc + '.' : '길을 고르면 그 길의 힘이 깃든다.', need: '먼저 전직해야 한다' });
  add('mx', { icon: 'mixn', els: [m ? m[3] : 'none'], title: '섞인 피', cap: '3단', got: !!m, desc: '두 직업의 힘을 모두 갖는다. 기술 위력 +15%, 범위 ' + areaPct(2) + '. 섞은 직업의 기술도 쓸 수 있다.',
    need: u ? `Lv${MIX_CFG.lv}과 다른 길의 전직서가 필요하다. 전직서는 보스가 남긴다` : '먼저 전직해야 한다' });
  const B = m ? BOSSES[m[5]] : null;
  add('aw', { icon: 'awaken', els: [m ? m[3] : 'none'], title: m ? `별칭: ${m[4]}` : '별칭', cap: '4단 · 각성', got: aliasOn(), open: canAlias(),
    desc: (m ? `각성: ${AWAKEN[AWAKEN_OF[m[2]]].desc}. ` : '') + `몸이 진화한다. ${tierDesc(NAME_CFG.tier4)}, 기술 범위 ${areaPct(3)}.` + truthDesc(m, 4),
    need: m ? `Lv${NAME_CFG.aliasLv}와 ${B.name}의 이름 조각이 필요하다` : '먼저 섞여야 한다', alias: canAlias() });
  add('tn', { icon: 'name', els: [m ? m[3] : 'none'], title: trueOn() ? '진명: ' + PROG.trueName[j] : '진명', cap: '5단', got: trueOn(), open: aliasOn() && !trueOn(),
    desc: `별칭 앞부분을 스스로 짓는다. 한 번 지으면 바꿀 수 없다. 다시 진화한다: ${tierDesc(NAME_CFG.tier5)}, 기술 범위 ${areaPct(4)}. 던전에서 한 번, 죽음을 버티고 일어선다.` + truthDesc(m, 5) + (m && aliasOn() ? ` ${m[2]}만 쥐는 ${UNIQ[m[2]].t} '${UNIQ[m[2]].n}'${iga(UNIQ[m[2]].n)} ${BOSSES[10].name}에게 있다.` : ''),
    need: '먼저 별칭을 얻어야 한다', name: aliasOn() && !trueOn() });
  // 섞은 직업
  const opts = u && !m ? PROG.scrolls.map(s => [s, mixFor(u.id, s)]).filter(x => x[1]) : [];
  const ps = m ? SUBS[pj].find(o => o.id === PROG.mix[j]) : null;
  add('mate', { hex: true, title: ps ? ps.name : '섞기', cap: ps ? JOBS[pj].name + '의 길' : '섞은 직업', got: !!ps, open: opts.length > 0 && lv >= MIX_CFG.lv, color: ps ? JOBS[pj].color : '#8a7c5c',
    desc: ps ? `${ps.name}의 전직서로 피가 섞였다. 그 길의 힘과 기술이 이제 내 것이다.` : '다른 길의 전직서로 두 피를 섞는다. 섞인 피는 되돌릴 수 없다.',
    need: !u ? '먼저 전직해야 한다' : `Lv${MIX_CFG.lv}과 맞는 전직서가 필요하다. 전직서는 보스가 남긴다`,
    pick: opts.length && lv >= MIX_CFG.lv ? opts.map(([s, x]) => ({ key: 'mix:' + s, name: x[2], sub: ELEMENTS[x[3]].name, desc: `${u.name} + ${subName(s)}. 두 길의 힘을 모두 갖는다` })) : null });
  add('mp', { icon: 'passive', els: [ps ? ps.el : 'none'], title: ps ? ps.name + '의 힘' : '섞은 길의 힘', cap: '섞은 직업 패시브', got: !!ps, desc: ps ? ps.desc + '.' : '피가 섞이면 그 길의 힘도 함께 깃든다.', need: '먼저 섞여야 한다' });
  [1, 5, 10].forEach(l => { const k = pj ? JOBS[pj].skills[l] : null;
    add('mk' + l, { icon: k ? 'J:' + k.act : 'unknown', els: [el], lv: LVS.skill[l], title: k ? k.name : '섞은 직업의 기술', cap: k ? `${JOBS[pj].name}의 기술 · 쿨 ${k.cd}초` : '섞은 직업 기술', got: !!k && lv >= LVS.skill[l],
      desc: k ? k.desc + '. 공방에서 칸에 넣어 쓴다.' : '섞은 직업의 기술을 내 레벨에 맞게 쓸 수 있다.', need: k ? needLv(LVS.skill[l]) : '먼저 섞여야 한다' }); });
  return { N, cols: [['job', [['sh1', 'sh3', 'sh7'], ['sk1', 'sk5', 'sk10'], ['pa', 'tr10', 'tr15']]],
    ['sub', [['sp', 'mx'], ['aw', 'tn']]], ['mate', [['mp'], ['mk1', 'mk5', 'mk10']]]] };
}
function renderShrine() {
  const j = PROG.job, lv = jobLv(j), { N, cols } = shrineNodes(), n = N[shSel];
  const st = o => o.got ? 'got' : o.open ? 'open' : 'lock';
  const node = id => { const o = N[id]; return `<button class="sh-n ${st(o)}${id === shSel ? ' sel' : ''}" data-n="${id}"><span class="sh-ic" data-ic="${o.icon}|${o.els.join()}"></span>${o.lv ? `<small>Lv${o.lv}</small>` : ''}</button>`; };
  const hex = id => { const o = N[id]; return `<button class="sh-hex ${st(o)}${id === shSel ? ' sel' : ''}" data-n="${id}" style="--c:${o.color}"><b>${esc(o.title)}</b><small>${o.cap}</small></button>`; };
  let act = '';
  if (n && n.pick) act = n.pick.map(p => `<button class="sh-opt${shPend === p.key ? ' on' : ''}" data-p="${p.key}"><b>${p.name}</b> <i>${p.sub}</i><small>${p.desc}</small></button>`).join('')
    + (shPend && n.pick.some(p => p.key === shPend) ? `<button class="sh-go" data-go>${n.id === 'sub' ? '이 길을 걷는다' : '피를 섞는다'} · 되돌릴 수 없다</button>` : '');
  if (n && n.train && lv >= LVS.train[n.train]) act = n.opts.map(o => `<button class="sh-opt${(PROG.train[j] || {})[n.train] === o.id ? ' on' : ''}" data-tr="${n.train},${o.id}"><b>${o.name}</b><small>${o.desc}</small></button>`).join('');
  if (n && n.alias) act = `<button class="sh-go" data-alias>별칭을 얻는다</button>`;
  if (n && n.id === 'tn' && trueOn() && PROG.job === 'summoner') act = `<p class="sh-need" style="color:#d8c08a">이름을 나눠 줄 소환수: 칸을 쓰지 않고, 크고 강하며, 쓰러져도 물러났다가 돌아온다.</p>` + NAMED_OPTS().map(k => `<button class="sh-opt${namedKind() === k ? ' on' : ''}" data-nm="${k}"><b>${kindName(k)}</b></button>`).join('');
  if (n && n.name) act = `<div class="sh-sug">${trueSuggest().map(w => `<button class="sh-opt" data-sug="${esc(w)}"><b>${esc(w)}</b></button>`).join('')}</div>
    <div class="sh-in"><input class="sh-name-in" maxlength="${NAME_CFG.maxLen}" placeholder="직접 짓는다"><button class="sh-go" data-true>${mix()[2]} 앞에 새긴다</button></div>`;
  SH.innerHTML = `<div class="sh-head"><b class="sh-t">사원</b><span class="sh-lv">${esc(PROG.name || '이름 없는 자')} · ${jobTitle()} · Lv ${lv}</span>
      <span class="sh-xp"><i style="width:${Math.round(jobXpFrac(j) * 100)}%"></i></span><button class="sh-x">닫기</button></div>
    <div class="sh-main${n ? ' has-info' : ''}"><div class="sh-tree">${cols.map(([h, rows], ci) => `<div class="sh-col">${hex(h)}<div class="sh-stem"></div>${rows.map(r => `<div class="sh-row2">${r.map(node).join('')}</div>`).join('')}</div>${ci < 2 ? '<div class="sh-link"></div>' : ''}`).join('')}</div>
    ${n ? `<div class="sh-info${/^(mate|mp|mk)/.test(shSel) ? ' left' : ''}"><button class="sh-close">닫기</button><div class="sh-it"><span class="sh-ic big" data-ic="${n.hex ? '' : n.icon + '|' + n.els.join()}"></span><div><b>${esc(n.title)}</b><small>${n.cap}</small></div></div>
      <div class="sh-rule"></div><p>${n.desc}</p>${n.got || n.open ? '' : `<p class="sh-need">${n.need}</p>`}<div class="sh-act">${act}</div></div>` : '<div class="sh-hint">룬을 눌러 살핀다</div>'}</div>`;
  SH.querySelectorAll('[data-ic]').forEach(e => { const [ic, els] = e.dataset.ic.split('|'); if (ic) e.appendChild(iconCanvas(ic, els.split(","), e.classList.contains("big") ? 44 : 36)); });
  SH.querySelector('.sh-x').onclick = () => { SH.style.display = 'none'; S.paused = false; };
  const cl = SH.querySelector('.sh-close'); if (cl) cl.onclick = () => { shSel = null; shPend = null; renderShrine(); };
  SH.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { SND.play('ui'); shSel = shSel === b.dataset.n ? null : b.dataset.n; shPend = null; renderShrine(); });
  SH.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { SND.play('ui'); shPend = b.dataset.p; renderShrine(); });
  const go = SH.querySelector('[data-go]'); if (go) go.onclick = () => { const [k, id] = shPend.split(':');
    if (k === 'sub') { if (subOf(j)) return; (PROG.train[j] = PROG.train[j] || {})[5] = id; }
    if (k === 'mix') { if (mix()) return; PROG.mix[j] = id; }
    saveProg(); useJobLoadout(); saveLoadout(); SND.play('level'); shPend = null; shSel = k === 'sub' ? 'sub' : 'mate'; renderShrine(); };
  SH.querySelectorAll('[data-tr]').forEach(b => b.onclick = () => { const [l, o] = b.dataset.tr.split(','); (PROG.train[j] = PROG.train[j] || {})[l] = o; saveProg(); SND.play('ui'); renderShrine(); });
  SH.querySelectorAll('[data-nm]').forEach(b => b.onclick = () => { (PROG.named = PROG.named || {}).summoner = b.dataset.nm; saveProg(); SND.play('ui'); renderShrine(); });
  const al = SH.querySelector('[data-alias]'); if (al) al.onclick = () => { if (!canAlias()) return; PROG.alias[j] = true; saveProg(); SND.play('level'); renderShrine(); };
  const inp = SH.querySelector('.sh-name-in');
  if (inp) { SH.querySelectorAll('[data-sug]').forEach(b => b.onclick = () => { inp.value = b.dataset.sug; });
    SH.querySelector('[data-true]').onclick = () => { const v = inp.value.trim().slice(0, NAME_CFG.maxLen); if (!v || !aliasOn()) return; PROG.trueName[j] = v; saveProg(); SND.play('level'); renderShrine(); }; }
}
const areaPct = i => `+${Math.round(((AREA[PROG.job] || AREA.other)[i] - 1) * 100)}%`;   // 처음과 견준 범위
const tierDesc = t => PROG.job === 'summoner' ? `계약 칸 +1, 체력(소환수도) +${Math.round((t.hp - 1) * 100)}%, 궁극기 +${Math.round((t.ult - 1) * 100)}%, 쿨 -${Math.round((1 - t.cd) * 100)}%, 이동 +${Math.round((t.move - 1) * 100)}%` : `체력 +${Math.round((t.hp - 1) * 100)}%, 공격 +${Math.round((t.atk - 1) * 100)}%, 기술 +${Math.round((t.skill - 1) * 100)}%, 궁극기 +${Math.round((t.ult - 1) * 100)}%, 쿨 -${Math.round((1 - t.cd) * 100)}%, 이동 +${Math.round((t.move - 1) * 100)}%`;
const esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
function openShrine() { if (!PROG.job) return openCreate(); S.paused = true; shSel = null; shPend = null; renderShrine(); SH.style.display = 'flex'; }

// 가방: 지닌 물건. 왼쪽 칸 / 오른쪽 설명
let bagSel = 0;
const iga = w => (w.charCodeAt(w.length - 1) - 0xac00) % 28 ? '이' : '가';
function bagItems() {
  const L = [{ ic: 'flask', name: potion().n, n: potMax(), desc: `${potion().d} 한 병에 체력 ${potHeal()}. 마시는 동안에는 걸음이 무겁고, 화톳불에서 쉬면 다시 채워진다.` }];
  if (PROG.flask) L.push({ ic: 'shard', name: '약병 조각', n: PROG.flask, desc: '어둠 속 상자에 숨겨져 있던 유리 조각. 회복약을 하나 더 지닌다.' });
  const u = PROG.job ? subOf(PROG.job) : null;
  PROG.scrolls.forEach(s => { const x = u ? mixFor(u.id, s) : null;
    L.push({ ic: 'scroll', name: subName(s) + '의 전직서', desc: `다른 길을 걷던 자가 남긴 기록. 사원에서 Lv${MIX_CFG.lv}부터 쓸 수 있다.` + (x ? ` 지금 길과 섞으면 ${x[2]}${iga(x[2])} 된다.` : ' 지금 길과는 섞이지 않는다.') }); });
  PROG.frags.slice().sort((a, b) => a - b).forEach(k => L.push({ ic: 'frag', name: BOSSES[k].name + '의 이름 조각', desc: `${LORE[k] ? LORE[k].frag : BOSSES[k].name + iga(BOSSES[k].name) + ' 삼키고 있던 이름의 조각.'} 아직 따뜻하다. 별칭을 얻을 때 쓴다.` }));
  if (coins()) L.push({ ic: 'coin', name: COIN, n: coins(), desc: '왕의 얼굴이 닳아 지워진 은화. 누구의 이름도 남지 않았지만 상점에서는 아직 받아 준다.' });
  for (const k of ['up', 'king']) if (matN(k)) L.push({ mat: k, ic: 'mat', name: MATS[k].name, n: matN(k), desc: MATS[k].desc + ' ' + MATS[k].eff });
  (PROG.relics || []).forEach(id => { const R = RELICS[id]; if (R) L.push({ rid: id, ic: R.boss ? 'relic boss' : 'relic', name: R.name, desc: R.desc + ' (' + R.eff + (R.job ? ` · ${JOB_NAME[R.job]}만` : '') + ')' }); });
  if (PROG.frags.length) L.push({ ic: 'title', name: '칭호', desc: titles().join(' · ') });
  return L;
}
function openBag(back) {
  const L = bagItems(), it = L[Math.min(bagSel, L.length - 1)];
  menuOpen('panel', `<div class="sm-panel"><div class="sm-top"><span class="sm-cap">가방</span><button class="sm-x" data-a="back">닫기</button></div>
    <div class="bag"><div class="bag-grid">${L.map((o, i) => `<button class="bag-c${o === it ? ' on' : ''}" data-i="${i}">${bagIc(o)}${o.n ? `<em>${o.n}</em>` : ''}</button>`).join('')}</div>
    <div class="bag-d"><div class="sm-h">${it.name}</div><div class="sm-rule"></div><p>${it.desc}</p></div></div></div>`, M => {
    M.querySelector('[data-a=back]').onclick = () => back ? back() : menuClose();
    M.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { bagSel = +b.dataset.i; openBag(back); });
  });
}


// ---------------- 다크소울식 창: 타이틀·캐릭터 만들기·일시정지·화톳불·상태 ----------------
// 공통: 짙은 바탕, 가는 금빛 선, 왼쪽 목록 / 오른쪽 설명. 버튼은 엄지로 누르기 좋게 큼직하게.
const MN = document.getElementById('menu');
let mnKind = null;
function menuOpen(kind, html, bind) {
  S.paused = true; mnKind = kind; MN.className = 'sm-' + kind; MN.innerHTML = html; MN.style.display = 'flex';
  MN.querySelectorAll('button').forEach(b => b.addEventListener('click', () => SND.play('ui')));
  bind && bind(MN);
}
function menuClose() { MN.style.display = 'none'; MN.innerHTML = ''; mnKind = null; S.paused = false;
  if (!PROG.job) openCreate(); }   // v8.3: 직업을 고르기 전에는 어떤 창을 닫아도 다시 직업 고르기로(직업 없이 기사 기본값으로 움직이던 것)
const lvLine = () => PROG.job ? `${jobTitle()} · Lv ${jobLv(PROG.job)}` : '';
function statusHtml() {
  const id = PROG.job, p = S.p, st = PROG.stain;
  const xpBar = id ? `<div class="sm-bar"><i style="width:${Math.round(jobXpFrac(id) * 100)}%"></i></div>` : '';
  return `<div class="sm-h">${esc(PROG.name || '이름 없는 자')}</div><div class="sm-sub">${lvLine()}</div>${xpBar}
    <table class="sm-st">
      <tr><td>체력</td><td>${Math.ceil(p.hp)} / ${p.maxHp}</td></tr>
      <tr><td>스태미너</td><td>${stamMax()}칸 · 구르기 1칸, 공격 ${atkCost(curJob().attack).toFixed(2)}칸</td></tr>
      <tr><td>회복약</td><td>${S.mode === 'dungeon' ? S.potions + ' / ' : ''}${potMax()} <span class="sm-dim">· ${potion().n}, 체력 ${potHeal()}</span>${PROG.flask ? ` (약병 조각 ${PROG.flask})` : ''}</td></tr>
      <tr><td>지닌 경험치</td><td>${S.held || 0} <span class="sm-dim">· 화톳불에서 레벨로 바뀐다</span></td></tr>
      ${st ? `<tr><td>두고 온 것</td><td>경험치 ${st.xp} <span class="sm-dim">· ${STAGE_INFO[st.stage].name} ${st.room + 1}번째 방</span></td></tr>` : ''}
      ${PROG.frags.length ? `<tr><td>칭호</td><td>${titles().slice(-2).join(' · ')}</td></tr>` : ''}
    </table>`;
}
function openStatus(back) {
  menuOpen('panel', `<div class="sm-panel"><div class="sm-top"><span class="sm-cap">상태</span><button class="sm-x" data-a="back">닫기</button></div><div class="sm-body">${statusHtml()}</div></div>`,
    M => M.querySelector('[data-a=back]').onclick = () => back ? back() : menuClose());
}
function togglePause() {
  if (!S || S.dead) return;
  if (mnKind === 'pause') return menuClose();
  if (S.paused) return;   // 다른 창이 열려 있으면 그대로
  const items = [['resume', '계속'], ['status', '상태'], ['bag', '가방'], ['sound', '소리: ' + (PREF.sound ? ['끔', '작게', '보통', '크게'][PREF.vol ?? 2] || '보통' : '끔')], ['low', '절전(30fps): ' + (PREF.low ? '켬' : '끔')], ['btn', '버튼 크기: ' + (BTN_SIZES.find(b => b[0] === (PREF.btn || 0.9)) || BTN_SIZES[1])[1]]];
  if (S.mode === 'dungeon') items.push(['leave', '야영지로']);
  menuOpen('pause', `<div class="sm-list"><div class="sm-cap">일시정지</div>${items.map(([a, t]) => `<button class="sm-item" data-a="${a}">${t}</button>`).join('')}</div>
    <div class="sm-side">${S.mode === 'dungeon' ? `<div class="sm-sub">${STAGE_INFO[S.stage].name} · ${S.room + 1}번째 방</div>` : '<div class="sm-sub">이름 없는 야영지</div>'}<div class="sm-dim">지닌 경험치 ${S.held || 0}${S.mode === 'dungeon' ? ' · 돌아가면 레벨로 바뀐다' : ''}</div></div>`, M => {
    M.querySelector('[data-a=resume]').onclick = menuClose;
    M.querySelector('[data-a=status]').onclick = () => openStatus(() => { mnKind = null; S.paused = false; togglePause(); });
    M.querySelector('[data-a=bag]').onclick = () => openBag(() => { mnKind = null; S.paused = false; togglePause(); });
    M.querySelector('[data-a=sound]').onclick = () => { const v = PREF.sound ? (PREF.vol ?? 2) : 0, n = (v + 1) % 4; PREF.vol = n || 2; PREF.sound = n > 0; savePref(); SND.setVol(); if (!PREF.sound) SND.boss(false); mnKind = null; S.paused = false; togglePause(); };
    M.querySelector('[data-a=btn]').onclick = () => { const i = BTN_SIZES.findIndex(b => b[0] === (PREF.btn || 0.9)); PREF.btn = BTN_SIZES[(i + 1) % BTN_SIZES.length][0]; savePref(); mnKind = null; S.paused = false; togglePause(); };
    M.querySelector('[data-a=low]').onclick = () => { PREF.low = !PREF.low; savePref(); mnKind = null; S.paused = false; togglePause(); };
    const lv = M.querySelector('[data-a=leave]'); if (lv) lv.onclick = () => { bankXp(); SND.boss(false); menuClose(); reset('town'); };
  });
}
const BTN_SIZES = [[0.8, '작게'], [0.9, '보통'], [1, '크게'], [1.15, '아주 크게']];   // v7.3 버튼 크기(보통 = 예전보다 조금 작게)
// 화톳불: 앉으면 체력·회복약이 차고 지닌 숙련을 새긴다. 마을 화톳불에서는 던전으로 내려가고, 던전 화톳불에서는 기술을 바꿀 수 있다
function openBonfire() {
  const town = S.mode === 'town', items = town ? [['go', '심연으로'], ['bag', '가방'], ['bye', '일어선다']]
    : [['forge', '기술'], ['bag', '가방'], ['home', '야영지로'], ['bye', '일어선다']];   // v7.9 상태는 가방 창의 탭으로
  menuOpen('pause', `<div class="sm-list"><div class="sm-cap">화톳불</div>${items.map(([a, t]) => `<button class="sm-item" data-a="${a}">${t}</button>`).join('')}</div>
    <div class="sm-side"><div class="sm-sub">${esc(PROG.name || '이름 없는 자')} · ${lvLine()}</div>${S.banked ? `<div class="sm-dim">몸에 새겼다 · 경험치 ${S.banked}</div>` : ''}<div class="sm-dim">불이 몸을 데운다. 상처가 아물고 회복약이 다시 찼다</div></div>`, M => {
    const on = (a, f) => { const b = M.querySelector(`[data-a=${a}]`); if (b) b.onclick = f; };
    on('bye', menuClose); on('status', () => openStatus(() => { mnKind = null; S.paused = false; openBonfire(); })); on('bag', () => openBag(() => { mnKind = null; S.paused = false; openBonfire(); }));
    on('go', () => { menuClose(); openStageSelect(); });
    on('forge', () => { menuClose(); openLoadout(); });
    on('home', () => { SND.boss(false); menuClose(); reset('town'); });
  });
}
// 타이틀: 제목 + 이어서/시작. 처음이면 캐릭터 만들기(이름 + 직업)
function openTitle() {
  menuOpen('title', `<div class="sm-title"><div class="t-en">THE NAMELESS CROWN</div><div class="t-ko">이름을 삼키는 자</div>
    <button class="sm-item t-go" data-a="go">${PROG.job ? '이어서' : '눈을 뜬다'}</button>${PROG.job ? `<div class="sm-dim">${esc(PROG.name || '이름 없는 자')} · ${lvLine()}</div>` : ''}</div>`, M => {
    M.querySelector('[data-a=go]').onclick = () => { SND.unlock(); if (PROG.job) menuClose(); else openCreate(); };
  });
}
let crPick = null;   // v8.3: 처음엔 아무 직업도 골라 두지 않는다(기사가 기본으로 골라져 있어 잘못 시작하던 것)
const roJosa = w => { const c = w.charCodeAt(w.length - 1) - 0xAC00, b = c >= 0 && c < 11172 ? c % 28 : 0; return w + (b === 0 || b === 8 ? '로' : '으로'); };
function openCreate() {
  const J = crPick ? JOBS[crPick] : null;
  menuOpen('panel', `<div class="sm-panel sm-create"><div class="sm-top"><span class="sm-cap">이름 없는 자</span></div>
    <div class="sm-split"><div class="sm-col">
      <input class="sm-in" maxlength="10" placeholder="스스로 붙일 이름" value="${esc(PROG.name || '')}">
      ${Object.keys(JOBS).map(id => `<button class="sm-item${id === crPick ? ' on' : ''}" data-job="${id}" style="--c:${JOBS[id].color}"><b>${JOBS[id].name}</b><small>${JOBS[id].fam}</small></button>`).join('')}
    </div><div class="sm-body">${J ? `
      <div class="sm-h" style="color:${J.color}">${J.name}</div><div class="sm-sub">${J.fam} 계열</div>
      <table class="sm-st"><tr><td>공격</td><td>${J.atkDesc}</td></tr><tr><td>패시브</td><td>${J.passive}</td></tr>
        <tr><td>기술</td><td>${Object.keys(J.skills).map(l => `Lv${LVS.skill[l]} ${J.skills[l].name}`).join(' · ')}</td></tr>
        <tr><td>전직</td><td>Lv${LVS.sub}에 ${SUBS[crPick].map(o => o.name).join(' · ')} 중 하나</td></tr></table>
      <div class="sm-dim">한 번 고른 길은 되돌릴 수 없다. 전직으로만 나아간다.</div>
      <button class="sm-item t-go" data-a="start" style="--c:${J.color}">${roJosa(J.name)} 깨어난다</button>` : `
      <div class="sm-h">길을 고른다</div><div class="sm-sub">왼쪽에서 하나를 누른다</div>
      <div class="sm-dim">한 번 고른 길은 되돌릴 수 없다.</div>`}
    </div></div></div>`, M => {
    const inp = M.querySelector('.sm-in');
    M.querySelectorAll('[data-job]').forEach(b => b.onclick = () => { inp.blur(); PROG.name = inp.value.trim(); crPick = b.dataset.job; openCreate(); });
    const st = M.querySelector('[data-a=start]');
    if (st) st.onclick = () => {
      if (!crPick || !JOBS[crPick]) return;
      PROG.name = inp.value.trim().slice(0, 10) || '이름 없는 자'; PROG.job = crPick; if (PROG.xp[PROG.job] === undefined) PROG.xp[PROG.job] = 0;
      gearStart(); saveProg(); useJobLoadout(); saveLoadout(); menuClose(); reset('town'); };
  });
}

// 모든 스크립트가 읽힌 뒤 게임 시작 (먼저 시작하면 다른 파일의 함수가 아직 없어서 검은 화면이 됨)
useJobLoadout();
reset(); requestAnimationFrame(frame);
gearStart(); openTitle();   // 타이틀 → (처음이면) 캐릭터 만들기 → 마을 화톳불 앞
