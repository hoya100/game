// 공방 (전투 전). 첫 화면: 전투 스킬 3칸 + 궁극기 1개만 크게 보여 줌.
// 칸을 누르면 고르기 화면: 쓸 수 있는 스킬만 카드로 보여 주고, 성질은 두 개 이상 열렸을 때만 나옴.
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
  const j = PROG.job || 'knight', us = Object.keys(JOBS[j].skills).filter(l => !uniqueOpen(j + ':' + l)).map(l => `${JOBS[j].skills[l].name} Lv${l}`);
  const all = [...sh, ...us, ...el];
  return all.length ? `<div class="lo-hint">아직 닫혀 있다 · ${all.join(' · ')}</div>` : '';
}
function card(s, attrs, on, extra = '') {
  return `<button class="lo-card${on ? ' on' : ''}" ${attrs} style="--c:${ELEMENTS[s[1]].color}">
    <span data-ic="${slotIcon(s)},${s[1]},30"></span><span class="lo-ct"><b>${slotName(s)}</b><small>${slotDesc(s)}</small><small>쿨 ${slotCd(s).toFixed(1)}초${extra}</small></span></button>`;
}
// 직업 스킬 미리보기 그림: [①일 때 비슷한 길, ②일 때 비슷한 터짐]
const PREV_JOB = { guard: ['cleave', 'nova'], stance: ['spin', 'spin'], leap: ['fist', 'nova'], blink: ['nova', 'nova'], rune: ['fist', 'fist'], meteor: ['fist', 'fist'],
  smoke: ['nova', 'nova'], knives: ['fan', 'fan'], clone: ['cleave', 'cleave'], taunt: ['nova', 'nova'], golemUp: ['fist', 'fist'], king: ['fist', 'nova'] };
function linkCard(cur, k, on) {   // ② 후보: 합쳤을 때 어떻게 되는지 미리 보여 줌
  const t = [cur[0], cur[1], null, k], m = linkMove(t);
  return `<button class="lo-card${on ? ' on' : ''}" data-pick="${k}" style="--c:${ELEMENTS[cur[1]].color}"><span data-ic="${m[0]},${cur[1]},30"></span><span class="lo-ct"><b>+ ${SHAPES[m[0]].name}</b><small>${fuseDesc(t)}</small><small>쿨 ${slotCd(t).toFixed(1)}초</small></span></button>`;
}
function picker(cur, link) {   // 스킬 카드 + (열렸으면) 성질. link: 이어지는 스킬 고르기(없음 포함)
  const els = Object.keys(ELEMENTS).filter(k => partOpen('el', k)), now = link ? cur[3] || '' : choiceKey(cur);
  return `<div class="lo-grid">${link ? `<button class="lo-card${!now ? ' on' : ''}" data-pick="" style="--c:#666"><span class="lo-ct"><b>없음</b><small>첫 기술만 쓴다</small></span></button>` : ''}${skillChoices().filter(c => !link || c.k[0] === 's').map(c => { const s = [c.s[0], cur[1], c.s[2]].filter(x => x != null);
      return link ? linkCard(cur, c.k, now === c.k) : card(s, `data-pick="${c.k}"`, now === c.k); }).join('')}</div>
    ${els.length > 1 ? `<div class="lo-cap">성질 (색과 추가 효과)</div><div class="lo-line">${els.map(k =>
      `<button class="lo-opt${cur[1] === k ? ' on' : ''}" data-el="${k}" style="--c:${ELEMENTS[k].color}"><i></i>${ELEMENTS[k].name}<small>${ELEMENTS[k].desc}</small></button>`).join('')}</div>` : ''}
    ${lockedHint()}`;
}
function renderLoadout() {
  const sk = LOADOUT.skills, ul = LOADOUT.ult, u = ultParts(), title = `<b class="lo-title">공방 · ${jobTitle()}</b>`;
  let h;
  const ic = (m, el, z) => m ? `<span data-ic="${slotIcon(m)},${el},${z}"></span>` : `<span class="fz-empty sm">?</span>`;
  if (!loMode) { const F = loFocus, isU = F === 3, fs = isU ? null : sk[F];
    const row = (i, icons, name) => `<button class="ds-slot${F === i ? ' on' : ''}" data-focus="${i}"><span class="ds-ics">${icons}</span><span class="ds-nm">${name}</span></button>`;
    const info = isU
      ? `<div class="ds-h">${LOADOUT.ultName || '이름 없는 궁극기'}</div><div class="ds-sub">궁극기</div><hr><canvas class="ds-cv" data-ult="1"></canvas>
         <div class="ds-desc">${u.names.map((n, i) => '①②③'[i] + ' ' + n).join(' → ')} 순서로 크게 터진다.</div>
         <table class="ds-st"><tr><td>재료</td><td>${ul.map(slotName).join(' · ')}</td></tr><tr><td>위력</td><td>×${ultMulNow()}</td></tr><tr><td>쿨타임</td><td>길다 · 저스트 회피로 줄어듦</td></tr></table>`
      : `<div class="ds-h">${slotName(fs)}</div><div class="ds-sub">기술 ${F + 1}</div><hr><canvas class="ds-cv"></canvas>
         <div class="ds-desc">${fs[3] ? slotDesc(fs) : slotDesc(fs) + '<br><span class="ds-dim">② 칸을 채우면 합체된다.</span>'}</div>
         <table class="ds-st"><tr><td>①</td><td>${moveName(fs)}</td></tr><tr><td>②</td><td>${fs[3] ? moveName(linkMove(fs)) + ' → ' + verbOf(linkMove(fs)).name : '—'}</td></tr>
         ${fs[1] !== 'none' ? `<tr><td>성질</td><td>${ELEMENTS[fs[1]].name}</td></tr>` : ''}${rxHint(fs) ? `<tr><td>반응</td><td>${rxHint(fs)}</td></tr>` : ''}<tr><td>쿨타임</td><td>${slotCd(fs).toFixed(1)}초</td></tr></table>`;
    h = `<div class="ds">
      <div class="ds-left"><div class="ds-title">${jobTitle()} · 기술</div>
        ${sk.map((s, i) => row(i, ic(s, s[1], 30) + ic(linkMove(s), s[1], 30), slotName(s))).join('')}
        <div class="ds-sep"></div>${row(3, '<span data-ult></span>', LOADOUT.ultName || '이름 없는 궁극기')}
      </div>
      <div class="ds-right">${info}<div class="ds-btns"><button class="ds-btn" data-edit>바꾸기</button><button class="ds-btn lo-go">닫기</button></div></div>
    </div>`; }
  else if (loMode[0] === 'skills') { const s = sk[loMode[1]], L = linkMove(s), job = !!s[2], c = ELEMENTS[s[1]].color;
    const slotB = (i, m, lab) => `<button class="fz-slot${i === loPart ? ' on' : ''}" data-part="${i}" style="--c:${c}">
      <small>${lab}</small>${m ? `<span data-ic="${slotIcon(m)},${s[1]},40"></span><b>${moveName(m)}</b>` : `<span class="fz-empty">?</span><b class="lo-none">비어 있음</b>`}</button>`;
    const usedAt = k => sk.map((o, i) => i !== loMode[1] && (choiceKey(o) === k || o[3] === k) ? i + 1 : 0).filter(Boolean);   // v7.9 다른 칸에 이미 든 기술 표시
    const tile = (k, ic, name, on) => `<button class="fz-tile${on ? ' on' : ''}" data-pick="${k}" style="--c:${c}"><span data-ic="${ic},${s[1]},30"></span>${name}${usedAt(k).map(n => `<i class="fz-used">${n}</i>`).join('')}</button>`;
    const shapes = skillChoices().filter(x => x.k[0] === 's'), jobs = skillChoices().filter(x => x.k[0] === 'u');
    h = `
    <div class="lo-head"><button class="lo-back">← 뒤로</button><b class="lo-title">${loMode[1] + 1}번째 기술</b></div>
    <div class="fz-eq">${slotB(0, s, '① 기술')}<span class="fz-op">+</span>${slotB(1, L, '② 동사 · ①을 바꾼다')}<span class="fz-op">=</span>
      <div class="fz-res"><canvas class="fz-cv" width="220" height="90"></canvas><b>${slotName(s)}</b><small>${slotDesc(s)} · 쿨 ${slotCd(s).toFixed(1)}초</small></div></div>
    <div class="lo-cap">아래에서 골라 <b style="color:#fff">${loPart ? '②' : '①'}</b> 칸에 넣는다</div><div class="lo-cap">기본 스킬</div>
    <div class="fz-tiles">${shapes.map(x => tile(x.k, x.s[0], SHAPES[x.s[0]].name, loPart ? s[3] === x.k : choiceKey(s) === x.k)).join('')}${loPart ? `<button class="fz-tile" data-pick="">② 비운다</button>` : ''}</div>
    ${jobs.length ? `<div class="lo-cap">직업 스킬</div><div class="fz-tiles">${jobs.map(x => tile(x.k, slotIcon(x.s), uniqueDef(x.s[2]).name, loPart ? s[3] === x.k : choiceKey(s) === x.k)).join('')}</div>` : ''}
    ${(els => els.length > 1 ? `<div class="lo-cap">성질 (마법사만 · 두 재료에 함께 붙는다)</div><div class="lo-line">${els.map(k =>
      `<button class="lo-opt${s[1] === k ? ' on' : ''}" data-el="${k}" style="--c:${ELEMENTS[k].color}"><i></i>${ELEMENTS[k].name}<small>${ELEMENTS[k].desc}</small></button>`).join('')}</div>` : '')(Object.keys(ELEMENTS).filter(k => partOpen('el', k)))}
    <button class="lo-go">완료</button>`; }
  else h = `
    <div class="lo-head"><button class="lo-back">← 뒤로</button><b class="lo-title">궁극기</b></div>
    <div class="lo-rule">${u.names.map((n, i) => '①②③'[i] + ' ' + n).join(' → ')} 순서로 크게 터진다${u.els.some(k => k !== 'none') ? ', ' + u.els.filter(k => k !== 'none').map(k => `<em style="color:${ELEMENTS[k].color}">${ELEMENTS[k].name}</em>`).join(' + ') + ' 효과가 모두 붙는다' : ''} (위력 ×${ultMulNow()})</div>
    <canvas class="ds-cv" data-ult="1"></canvas>
    <div class="lo-row">${ul.map((s, i) => `<button class="lo-slot${i === loUlt ? ' on' : ''}" data-ui="${i}" style="--c:${ELEMENTS[s[1]].color}"><span class="lo-num">재료 ${i + 1}</span><span data-ic="${slotIcon(s)},${s[1]},22"></span><b>${slotName(s)}</b></button>`).join('')}</div>
    <div class="lo-cap">재료 ${loUlt + 1}에 넣을 것</div>
    ${picker(ul[loUlt])}
    <div class="lo-foot"><div class="lo-namerow"><input class="lo-in" maxlength="12" placeholder="궁극기 이름"><button class="lo-opt lo-rec">추천</button></div>
    <button class="lo-go">완료</button></div>`;
  LO.innerHTML = `<div class="lo-wrap${loMode && loMode[0] === 'ult' ? ' ult' : ''}">${h}</div>`;
  LO.querySelectorAll('[data-ic]').forEach(el => { const [sh, e, z] = el.dataset.ic.split(','); el.appendChild(iconCanvas(sh, [e], +z)); });
  const ui = LO.querySelector('[data-ult]'); if (ui) ui.appendChild(iconCanvas(u.icon, u.els, 34));
  const cur = !loMode ? null : loMode[0] === 'skills' ? sk[loMode[1]] : ul[loUlt];
  const inp = LO.querySelector('.lo-in');
  if (inp) { inp.value = LOADOUT.ultName || ''; inp.oninput = () => { LOADOUT.ultName = inp.value; };
    LO.querySelector('.lo-rec').onclick = () => { const s = ultSuggest(); inp.value = LOADOUT.ultName = s[loSug++ % s.length]; }; }
  const go = m => { if (inp) LOADOUT.ultName = inp.value.trim(); loMode = m; renderLoadout(); };
  LO.querySelectorAll('[data-slot]').forEach(b => b.onclick = () => { loPart = 0; go(['skills', +b.dataset.slot]); });
  LO.querySelectorAll('[data-part]').forEach(b => b.onclick = () => { loPart = +b.dataset.part; renderLoadout(); });
  const uo = LO.querySelector('[data-ultopen]'); if (uo) uo.onclick = () => { loUlt = 0; go(['ult']); };
  LO.querySelectorAll('[data-ui]').forEach(b => b.onclick = () => { loUlt = +b.dataset.ui; go(['ult']); });
  LO.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => { const k = b.dataset.pick;
    if (loMode[0] === 'skills' && loPart === 1) { if (k) cur[3] = k; else cur.length = Math.min(cur.length, 3); return renderLoadout(); }
    const [t, v] = k.split(/:(.*)/); if (t === 's') { cur[0] = v; cur[2] = null; } else { cur[0] = 'bolt'; cur[2] = v; }
    if (loMode[0] === 'skills') loPart = !cur[3] ? 1 : 0; renderLoadout(); });   // 첫 스킬을 고르면 바로 ② 고르기로
  LO.querySelectorAll('[data-el]').forEach(b => b.onclick = () => { cur[1] = b.dataset.el; renderLoadout(); });
  { const colOf = el => ELEMENTS[el].color === '#c9cfdc' ? '#9cc4ff' : ELEMENTS[el].color, pa = x => x[2] ? PREV_JOB[actOf(x)][0] : x[0], pb = x => x[2] ? PREV_JOB[actOf(x)][1] : x[0];
    LO.querySelectorAll('.ds-cv').forEach(cv => { const W = cv.clientWidth || 300, H = cv.clientHeight || 96; cv.width = W * 2; cv.height = H * 2; const g = cv.getContext('2d'), t0 = performance.now(), ult = cv.dataset.ult === '1', fs = ult ? null : sk[loFocus];
      const loop = () => { if (!cv.isConnected || LO.style.display === 'none') return; const t = (performance.now() - t0) / 1000; g.setTransform(2, 0, 0, 2, 0, 0);
        if (ult) { const U = ultParts(); ART.ultPreview(g, W, H, U.moves.map(pa), U.els.map(colOf), t); }
        else { const L = linkMove(fs); ART.fusePreview(g, W, H, pa(fs), L ? pb(L) : null, t, colOf(fs[1])); }
        requestAnimationFrame(loop); };
      loop(); }); }
  const cv = LO.querySelector('.fz-cv');
  if (cv) { cv.width = cv.clientWidth || 220; cv.height = cv.clientHeight || 64; const g = cv.getContext('2d'), L = linkMove(cur), a = cur[2] ? PREV_JOB[actOf(cur)][0] : cur[0], t0 = performance.now();
    const loop = () => { if (!cv.isConnected || LO.style.display === 'none') return;
      if (a) ART.fusePreview(g, cv.width, cv.height, a, L ? (L[2] ? PREV_JOB[actOf(L)][1] : L[0]) : null, (performance.now() - t0) / 1000, ELEMENTS[cur[1]].color === '#c9cfdc' ? '#9cc4ff' : ELEMENTS[cur[1]].color);
      else { g.fillStyle = '#0b0d14'; g.fillRect(0, 0, cv.width, cv.height); }
      requestAnimationFrame(loop); };
    loop(); }
  LO.querySelectorAll('[data-focus]').forEach(b => b.onclick = () => { const i = +b.dataset.focus; if (i === loFocus) return LO.querySelector('[data-edit]').onclick(); loFocus = i; renderLoadout(); });
  const ed = LO.querySelector('[data-edit]'); if (ed) ed.onclick = () => { if (loFocus === 3) { loUlt = 0; go(['ult']); } else { loPart = 0; go(['skills', loFocus]); } };
  const back = LO.querySelector('.lo-back'); if (back) back.onclick = () => go(null);
  LO.querySelector('.lo-go').onclick = () => { if (loMode) return go(null);
    saveLoadout(); LO.style.display = 'none'; S.paused = false; };
}
function openLoadout() { S.paused = true; loMode = null; sanitizeLoadout(); renderLoadout(); LO.style.display = 'flex'; }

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
  Object.keys(J.shapes).forEach(l => add('sh' + l, { icon: J.shapes[l], els: [el], lv: +l, title: SHAPES[J.shapes[l]].name, cap: '기초 기술', got: lv >= l, desc: SHAPES[J.shapes[l]].desc + '.', need: needLv(l) }));
  Object.keys(J.skills).forEach(l => { const k = J.skills[l]; add('sk' + l, { icon: 'J:' + k.act, els: [el], lv: +l, title: k.name, cap: `직업 기술 · 쿨 ${k.cd}초`, got: lv >= l, desc: k.desc + '.', need: needLv(l) }); });
  add('pa', { icon: 'passive', els: ['none'], title: '타고난 힘', cap: '패시브', got: true, desc: J.passive + '.' });
  [10, 15].forEach(l => { const opts = l === 10 ? J.train[10] : J.train[15] || TRAIN15, o = opts.find(x => x.id === tr[l]);
    add('tr' + l, { icon: 'train', els: ['none'], lv: l, title: o ? '단련: ' + o.name : '단련', cap: `Lv${l} 단련 · 언제든 고쳐 익힐 수 있다`, got: lv >= l && !!o, open: lv >= l && !o,
      desc: o ? o.desc + '.' : '둘 가운데 하나를 몸에 익힌다.', need: needLv(l), train: l, opts }); });
  // 전직(2단 → 3단 섞임 → 4단 별칭 → 5단 진명)
  const tier = !u ? '전직' : trueOn() ? '5단 · 진명' : aliasOn() ? '4단 · 별칭' : m ? '3단 · 섞인 직업' : '2단 · 전직';
  add('sub', { hex: true, title: u ? sub().name : '전직', cap: tier, got: !!u, open: !u && lv >= 5, color: u ? ELEMENTS[sub().el].color : '#8a7c5c',
    desc: u ? `${ELEMENTS[sub().el].name} 속성이 모든 기술에 깃든다.` : '네 갈래 길 가운데 하나를 걷는다. 고른 길은 되돌릴 수 없고, 그 길의 속성이 모든 기술에 깃든다.',
    need: needLv(5), pick: !u && lv >= 5 ? SUBS[j].map(o => ({ key: 'sub:' + o.id, name: o.name, sub: ELEMENTS[o.el].name, desc: o.desc })) : null });
  add('sp', { icon: 'passive', els: [u ? u.el : 'none'], title: u ? u.name + '의 힘' : '전직의 힘', cap: '전직 패시브', got: !!u, desc: u ? u.desc + '.' : '길을 고르면 그 길의 힘이 깃든다.', need: '먼저 전직해야 한다' });
  add('mx', { icon: 'mixn', els: [m ? m[3] : 'none'], title: '섞인 피', cap: '3단', got: !!m, desc: '두 직업의 힘을 모두 갖는다. 기술 위력 +15%. 섞은 직업의 기술도 쓸 수 있다.',
    need: u ? `Lv${MIX_CFG.lv}과 다른 길의 전직서가 필요하다. 전직서는 보스가 남긴다` : '먼저 전직해야 한다' });
  const B = m ? BOSSES[m[5]] : null;
  add('aw', { icon: 'awaken', els: [m ? m[3] : 'none'], title: m ? `별칭: ${m[4]}` : '별칭', cap: '4단 · 각성', got: aliasOn(), open: canAlias(),
    desc: (m ? `각성: ${AWAKEN[AWAKEN_OF[m[2]]].desc}. ` : '') + `몸이 진화한다. ${tierDesc(NAME_CFG.tier4)}.`,
    need: m ? `Lv${NAME_CFG.aliasLv}와 ${B.name}의 이름 조각이 필요하다` : '먼저 섞여야 한다', alias: canAlias() });
  add('tn', { icon: 'name', els: [m ? m[3] : 'none'], title: trueOn() ? '진명: ' + PROG.trueName[j] : '진명', cap: '5단', got: trueOn(), open: aliasOn() && !trueOn(),
    desc: `별칭 앞부분을 스스로 짓는다. 한 번 지으면 바꿀 수 없다. 다시 진화한다: ${tierDesc(NAME_CFG.tier5)}. 던전에서 한 번, 죽음을 버티고 일어선다.`,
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
    add('mk' + l, { icon: k ? 'J:' + k.act : 'unknown', els: [el], lv: l, title: k ? k.name : '섞은 직업의 기술', cap: k ? `${JOBS[pj].name}의 기술 · 쿨 ${k.cd}초` : '섞은 직업 기술', got: !!k && lv >= l,
      desc: k ? k.desc + '. 공방에서 칸에 넣어 쓴다.' : '섞은 직업의 기술을 내 레벨에 맞게 쓸 수 있다.', need: k ? needLv(l) : '먼저 섞여야 한다' }); });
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
  if (n && n.train && lv >= n.train) act = n.opts.map(o => `<button class="sh-opt${(PROG.train[j] || {})[n.train] === o.id ? ' on' : ''}" data-tr="${n.train},${o.id}"><b>${o.name}</b><small>${o.desc}</small></button>`).join('');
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
const tierDesc = t => PROG.job === 'summoner' ? `계약 칸 +1, 체력(소환수도) +${Math.round((t.hp - 1) * 100)}%, 궁극기 +${Math.round((t.ult - 1) * 100)}%, 쿨 -${Math.round((1 - t.cd) * 100)}%, 이동 +${Math.round((t.move - 1) * 100)}%` : `체력 +${Math.round((t.hp - 1) * 100)}%, 공격 +${Math.round((t.atk - 1) * 100)}%, 기술 +${Math.round((t.skill - 1) * 100)}%, 궁극기 +${Math.round((t.ult - 1) * 100)}%, 쿨 -${Math.round((1 - t.cd) * 100)}%, 이동 +${Math.round((t.move - 1) * 100)}%`;
const esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
function openShrine() { if (!PROG.job) return openCreate(); S.paused = true; shSel = null; shPend = null; renderShrine(); SH.style.display = 'flex'; }

// 가방: 지닌 물건. 왼쪽 칸 / 오른쪽 설명
let bagSel = 0;
const iga = w => (w.charCodeAt(w.length - 1) - 0xac00) % 28 ? '이' : '가';
function bagItems() {
  const L = [{ ic: 'flask', name: '회복약', n: potMax(), desc: '화톳불의 온기를 가둔 약병. 마시는 동안에는 걸음이 무겁다. 화톳불에서 쉬면 다시 채워진다.' }];
  if (PROG.flask) L.push({ ic: 'shard', name: '약병 조각', n: PROG.flask, desc: '어둠 속 상자에 숨겨져 있던 유리 조각. 약병이 하나 늘었다.' });
  const u = PROG.job ? subOf(PROG.job) : null;
  PROG.scrolls.forEach(s => { const x = u ? mixFor(u.id, s) : null;
    L.push({ ic: 'scroll', name: subName(s) + '의 전직서', desc: `다른 길을 걷던 자가 남긴 기록. 사원에서 Lv${MIX_CFG.lv}부터 쓸 수 있다.` + (x ? ` 지금 길과 섞으면 ${x[2]}${iga(x[2])} 된다.` : ' 지금 길과는 섞이지 않는다.') }); });
  PROG.frags.slice().sort((a, b) => a - b).forEach(k => L.push({ ic: 'frag', name: BOSSES[k].name + '의 이름 조각', desc: `${LORE[k] ? LORE[k].frag : BOSSES[k].name + iga(BOSSES[k].name) + ' 삼키고 있던 이름의 조각.'} 아직 따뜻하다. 별칭을 얻을 때 쓴다.` }));
  if (PROG.mats.iron) L.push({ ic: 'iron', name: '쇳조각', n: PROG.mats.iron, desc: '쓰러진 자들의 갑옷에서 떨어진 녹슨 쇠. 화톳불에 녹여 약병을 데운다.' });
  (PROG.relics || []).forEach(id => { const R = RELICS[id]; if (R) L.push({ ic: R.boss ? 'relic boss' : 'relic', name: R.name, desc: R.desc + ' (' + R.eff + (R.job ? ` · ${JOB_NAME[R.job]}만` : '') + ')' }); });
  if (PROG.frags.length) L.push({ ic: 'title', name: '칭호', desc: titles().join(' · ') });
  return L;
}
function openBag(back) {
  const L = bagItems(), it = L[Math.min(bagSel, L.length - 1)];
  menuOpen('panel', `<div class="sm-panel"><div class="sm-top"><span class="sm-cap">가방</span><button class="sm-x" data-a="back">닫기</button></div>
    <div class="bag"><div class="bag-grid">${L.map((o, i) => `<button class="bag-c${o === it ? ' on' : ''}" data-i="${i}"><span class="bag-ic ${o.ic}"></span>${o.n ? `<em>${o.n}</em>` : ''}</button>`).join('')}</div>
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
      <tr><td>회복약</td><td>${S.mode === 'dungeon' ? S.potions + ' / ' : ''}${potMax()}${PROG.flask ? ` (약병 조각 ${PROG.flask})` : ''}</td></tr>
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
  const town = S.mode === 'town', items = town ? [['go', '심연으로'], ['flask', '약병'], ['bag', '가방'], ['bye', '일어선다']]
    : [['forge', '기술'], ['flask', '약병'], ['bag', '가방'], ['home', '야영지로'], ['bye', '일어선다']];   // v7.9 상태는 가방 창의 탭으로
  menuOpen('pause', `<div class="sm-list"><div class="sm-cap">화톳불</div>${items.map(([a, t]) => `<button class="sm-item" data-a="${a}">${t}</button>`).join('')}</div>
    <div class="sm-side"><div class="sm-sub">${esc(PROG.name || '이름 없는 자')} · ${lvLine()}</div>${S.banked ? `<div class="sm-dim">몸에 새겼다 · 경험치 ${S.banked}</div>` : ''}<div class="sm-dim">불이 몸을 데운다. 상처가 아물고 약병이 다시 찼다</div></div>`, M => {
    const on = (a, f) => { const b = M.querySelector(`[data-a=${a}]`); if (b) b.onclick = f; };
    on('bye', menuClose); on('status', () => openStatus(() => { mnKind = null; S.paused = false; openBonfire(); })); on('bag', () => openBag(() => { mnKind = null; S.paused = false; openBonfire(); }));
    on('go', () => { menuClose(); openStageSelect(); }); on('flask', () => openFlask(() => { mnKind = null; S.paused = false; openBonfire(); }));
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
        <tr><td>기술</td><td>${Object.keys(J.skills).map(l => `Lv${l} ${J.skills[l].name}`).join(' · ')}</td></tr>
        <tr><td>전직</td><td>Lv5에 ${SUBS[crPick].map(o => o.name).join(' · ')} 중 하나</td></tr></table>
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
      saveProg(); useJobLoadout(); saveLoadout(); menuClose(); reset('town'); };
  });
}

// 모든 스크립트가 읽힌 뒤 게임 시작 (먼저 시작하면 다른 파일의 함수가 아직 없어서 검은 화면이 됨)
useJobLoadout();
reset(); requestAnimationFrame(frame);
openTitle();   // 타이틀 → (처음이면) 캐릭터 만들기 → 마을 화톳불 앞
