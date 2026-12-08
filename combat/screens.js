// 공방 (전투 전). 첫 화면: 전투 스킬 3칸 + 궁극기 1개만 크게 보여 줌.
// 칸을 누르면 고르기 화면: 쓸 수 있는 스킬만 카드로 보여 주고, 성질은 두 개 이상 열렸을 때만 나옴.
'use strict';
const LO = document.getElementById('loadout');
let loMode = null, loUlt = 0, loPart = 0, loSug = 0;   // loPart: 장착 칸의 첫 스킬(0) / 이어지는 스킬(1)   // loMode: null(첫 화면) | ['skills', i] | ['ult']
function iconCanvas(shape, els, size = 34) {
  const c = document.createElement('canvas'), d = Math.min(2, devicePixelRatio || 1);
  c.width = c.height = size * d; c.style.width = c.style.height = size + 'px';
  const g = c.getContext('2d'); g.scale(d, d); ART.skillIcon(g, size / 2, size / 2, size - 2, shape, els); return c;
}
const slotDesc = s => fuseDesc(s) || (s[2] ? uniqueDef(s[2]).desc : SHAPES[s[0]].desc);
function skillChoices() {   // 지금 직업에서 쓸 수 있는 스킬: 기초 모양 + 직업 스킬
  const j = PROG.job || 'knight';
  return [...jobShapes().filter(k => partOpen('shape', k)).map(k => ({ k: 's:' + k, s: [k] })),
          ...Object.keys(JOBS[j].skills).map(l => j + ':' + l).filter(uniqueOpen).map(u => ({ k: 'u:' + u, s: ['bolt', null, u] }))];
}
const choiceKey = s => s[2] ? 'u:' + s[2] : 's:' + s[0];
function lockedHint() {
  const sh = jobShapes().filter(k => !partOpen('shape', k)).map(k => `${SHAPES[k].name} Lv${partLv('shape', k)}`);
  const el = Object.keys(ELEMENTS).filter(k => partLv('el', k) != null && !partOpen('el', k)).map(k => `${ELEMENTS[k].name} Lv${partLv('el', k)}`);
  const j = PROG.job || 'knight', us = Object.keys(JOBS[j].skills).filter(l => !uniqueOpen(j + ':' + l)).map(l => `${JOBS[j].skills[l].name} Lv${l}`);
  const all = [...sh, ...us, ...el];
  return all.length ? `<div class="lo-hint">앞으로 열림: ${all.join(' · ')}</div>` : '';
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
  return `<div class="lo-grid">${link ? `<button class="lo-card${!now ? ' on' : ''}" data-pick="" style="--c:#666"><span class="lo-ct"><b>없음</b><small>첫 스킬만 써요</small></span></button>` : ''}${skillChoices().filter(c => !link || c.k[0] === 's').map(c => { const s = [c.s[0], cur[1], c.s[2]].filter(x => x != null);
      return link ? linkCard(cur, c.k, now === c.k) : card(s, `data-pick="${c.k}"`, now === c.k); }).join('')}</div>
    ${els.length > 1 ? `<div class="lo-cap">성질 (색과 추가 효과)</div><div class="lo-line">${els.map(k =>
      `<button class="lo-opt${cur[1] === k ? ' on' : ''}" data-el="${k}" style="--c:${ELEMENTS[k].color}"><i></i>${ELEMENTS[k].name}<small>${ELEMENTS[k].desc}</small></button>`).join('')}</div>` : ''}
    ${lockedHint()}`;
}
function renderLoadout() {
  const sk = LOADOUT.skills, ul = LOADOUT.ult, u = ultParts(), title = `<b class="lo-title">공방 · ${curJob().name}</b>`;
  let h;
  const ic = (m, el, z) => m ? `<span data-ic="${slotIcon(m)},${el},${z}"></span>` : `<span class="fz-empty sm">?</span>`;
  if (!loMode) h = `
    <div class="lo-head">${title}<span class="lo-cap">스킬은 재료 두 개를 합쳐 만들어요. 바꿀 칸을 누르세요.</span></div>
    <div class="mn-sec">전투 스킬 <small>전투 중 스킬 버튼 1·2·3</small></div>
    <div class="lo-row">${sk.map((s, i) => `<button class="mn-card" data-slot="${i}" style="--c:${ELEMENTS[s[1]].color}">
      <span class="mn-tag">버튼 ${i + 1}</span>
      <span class="mn-ics">${ic(s, s[1], 30)}<i>+</i>${ic(linkMove(s), s[1], 30)}</span>
      <b>${slotName(s)}</b><small>${s[3] ? slotDesc(s) : '② 칸이 비어 있어요. 합치면 더 강해져요'}</small>
      <span class="mn-foot">쿨 ${slotCd(s).toFixed(1)}초 <em>바꾸기 ›</em></span></button>`).join('')}</div>
    <div class="mn-sec">궁극기 <small>재료 3개로 따로 만들어요 · 쿨이 길고 저스트 회피로 줄어요</small></div>
    <button class="mn-card mn-ult" data-ultopen style="--c:${ELEMENTS[u.els[0]].color}">
      <span class="mn-ics">${ul.map(m => ic(m, m[1], 26)).join('<i>+</i>')}<i>=</i><span data-ult></span></span>
      <span class="lo-ct"><b>${LOADOUT.ultName || '이름 없는 궁극기'}</b><small>${ul.map(slotName).join(' + ')}</small></span>
      <span class="mn-foot"><em>바꾸기 ›</em></span></button>
    <button class="lo-go">저장하고 나가기</button>`;
  else if (loMode[0] === 'skills') { const s = sk[loMode[1]], L = linkMove(s), job = !!s[2], c = ELEMENTS[s[1]].color;
    const slotB = (i, m, lab) => `<button class="fz-slot${i === loPart ? ' on' : ''}" data-part="${i}" style="--c:${c}">
      <small>${lab}</small>${m ? `<span data-ic="${slotIcon(m)},${s[1]},40"></span><b>${moveName(m)}</b>` : `<span class="fz-empty">?</span><b class="lo-none">비어 있음</b>`}</button>`;
    const tile = (k, ic, name, on) => `<button class="fz-tile${on ? ' on' : ''}" data-pick="${k}" style="--c:${c}"><span data-ic="${ic},${s[1]},30"></span>${name}</button>`;
    const shapes = skillChoices().filter(x => x.k[0] === 's'), jobs = skillChoices().filter(x => x.k[0] === 'u');
    h = `
    <div class="lo-head"><button class="lo-back">← 뒤로</button><b class="lo-title">스킬 ${loMode[1] + 1} 만들기</b></div>
    <div class="fz-eq">${slotB(0, s, '① 어디로')}<span class="fz-op">+</span>${slotB(1, L, '② 닿으면 터짐')}<span class="fz-op">=</span>
      <div class="fz-res"><canvas class="fz-cv" width="220" height="90"></canvas><b>${slotName(s)}</b><small>${slotDesc(s)} · 쿨 ${slotCd(s).toFixed(1)}초</small></div></div>
    <div class="lo-cap">아래에서 골라 <b style="color:#fff">${loPart ? '②' : '①'}</b> 칸에 넣어요</div><div class="lo-cap">기본 스킬</div>
    <div class="fz-tiles">${shapes.map(x => tile(x.k, x.s[0], SHAPES[x.s[0]].name, loPart ? s[3] === x.k : choiceKey(s) === x.k)).join('')}${loPart ? `<button class="fz-tile" data-pick="">② 비우기</button>` : ''}</div>
    ${jobs.length ? `<div class="lo-cap">직업 스킬</div><div class="fz-tiles">${jobs.map(x => tile(x.k, slotIcon(x.s), uniqueDef(x.s[2]).name, loPart ? s[3] === x.k : choiceKey(s) === x.k)).join('')}</div>` : ''}
    ${(els => els.length > 1 ? `<div class="lo-cap">성질 (마법사만 · 두 재료에 함께 붙어요)</div><div class="lo-line">${els.map(k =>
      `<button class="lo-opt${s[1] === k ? ' on' : ''}" data-el="${k}" style="--c:${ELEMENTS[k].color}"><i></i>${ELEMENTS[k].name}<small>${ELEMENTS[k].desc}</small></button>`).join('')}</div>` : '')(Object.keys(ELEMENTS).filter(k => partOpen('el', k)))}
    <button class="lo-go">완료</button>`; }
  else h = `
    <div class="lo-head"><button class="lo-back">← 뒤로</button><b class="lo-title">궁극기 만들기</b></div>
    <div class="lo-rule">${u.names.map((n, i) => '①②③'[i] + ' ' + n).join(' → ')} 순서로 크게 터져요${u.els.some(k => k !== 'none') ? ', ' + u.els.filter(k => k !== 'none').map(k => `<em style="color:${ELEMENTS[k].color}">${ELEMENTS[k].name}</em>`).join(' + ') + ' 효과가 모두 붙어요' : ''} (위력 ×${SKILL_CFG.ultMul})</div>
    <div class="lo-row">${ul.map((s, i) => `<button class="lo-slot${i === loUlt ? ' on' : ''}" data-ui="${i}" style="--c:${ELEMENTS[s[1]].color}"><span class="lo-num">재료 ${i + 1}</span><span data-ic="${slotIcon(s)},${s[1]},22"></span><b>${slotName(s)}</b></button>`).join('')}</div>
    <div class="lo-cap">재료 ${loUlt + 1}에 넣을 것</div>
    ${picker(ul[loUlt])}
    <div class="lo-namerow"><input class="lo-in" maxlength="12" placeholder="궁극기 이름"><button class="lo-opt lo-rec">추천</button></div>
    <button class="lo-go">완료</button>`;
  LO.innerHTML = `<div class="lo-wrap">${h}</div>`;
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
  const cv = LO.querySelector('.fz-cv');
  if (cv) { cv.width = cv.clientWidth || 220; cv.height = cv.clientHeight || 64; const g = cv.getContext('2d'), L = linkMove(cur), a = cur[2] ? PREV_JOB[actOf(cur)][0] : cur[0], t0 = performance.now();
    const loop = () => { if (!cv.isConnected || LO.style.display === 'none') return;
      if (a) ART.fusePreview(g, cv.width, cv.height, a, L ? (L[2] ? PREV_JOB[actOf(L)][1] : L[0]) : null, (performance.now() - t0) / 1000, ELEMENTS[cur[1]].color === '#c9cfdc' ? '#9cc4ff' : ELEMENTS[cur[1]].color);
      else { g.fillStyle = '#0b0d14'; g.fillRect(0, 0, cv.width, cv.height); }
      requestAnimationFrame(loop); };
    loop(); }
  const back = LO.querySelector('.lo-back'); if (back) back.onclick = () => go(null);
  LO.querySelector('.lo-go').onclick = () => { if (loMode) return go(null);
    saveLoadout(); LO.style.display = 'none'; S.paused = false; };
}
function openLoadout() { S.paused = true; loMode = null; sanitizeLoadout(); renderLoadout(); LO.style.display = 'flex'; }

// 직업 사원: 직업 고르기, 숙련·고유 스킬 확인, Lv5·Lv10 단련 고르기. 처음 시작하면 여기서 직업부터 고른다.
const SH = document.getElementById('shrine');
let shFirst = false;
function renderShrine() {
  const head = shFirst ? '<b class="lo-title">직업을 고르세요</b><span class="lo-cap">나중에 직업 사원에서 바꿀 수 있어요. 직업마다 쓸 수 있는 모양·스킬이 달라요.</span>'
    : '<b class="lo-title">직업 사원</b><span class="lo-cap">직업마다 쓸 수 있는 모양·스킬이 달라요. 숙련은 그 직업으로 적을 쓰러뜨리면 올라요.</span><button class="lo-opt sh-x">나가기</button>';
  SH.innerHTML = `<div class="sh-head">${head}</div>
  <div class="sh-cards">${Object.keys(JOBS).map(id => { const J = JOBS[id], lv = jobLv(id), on = PROG.job === id, used = PROG.xp[id] !== undefined, tr = PROG.train[id] || {};
    return `<div class="sh-card${on ? ' on' : ''}" style="--c:${J.color}">
      <div class="sh-name"><b>${J.name}</b><small>${J.fam}</small><span>Lv ${lv}</span></div>
      <div class="sh-bar"><i style="width:${Math.round(jobXpFrac(id) * 100)}%"></i></div>
      <div class="sh-row"><em>공격</em>${J.atkDesc}</div>
      <div class="sh-row"><em>패시브</em>${J.passive}</div>
      <div class="sh-row"><em>모양</em>${Object.keys(J.shapes).map(l => `<span class="${used && lv >= +l ? 'got' : 'no'}">Lv${l} ${SHAPES[J.shapes[l]].name}</span>`).join(' · ')}</div>
      <div class="sh-row"><em>스킬</em>${Object.keys(J.skills).map(l => `<span class="${used && lv >= +l ? 'got' : 'no'}">Lv${l} ${J.skills[l].name}</span>`).join(' · ')}</div>
      ${shFirst ? '' : [5, 10].map(l => `<div class="sh-tr"><em>Lv${l} 단련</em>${J.train[l].map(o =>
        `<button class="lo-opt${tr[l] === o.id ? ' on' : ''}" data-tr="${id},${l},${o.id}" ${lv < l || !used ? 'disabled' : ''}><b>${o.name}</b><small>${o.desc}</small></button>`).join('')}</div>`).join('')}
      <button class="lo-opt sh-pick${on ? ' on' : ''}" data-job="${id}" ${on ? 'disabled' : ''}>${on ? '사용 중' : '이 직업으로'}</button>
    </div>`; }).join('')}</div>`;
  const x = SH.querySelector('.sh-x'); if (x) x.onclick = () => { SH.style.display = 'none'; S.paused = false; };
  SH.querySelectorAll('[data-job]').forEach(b => b.onclick = () => {
    PROG.job = b.dataset.job; if (PROG.xp[PROG.job] === undefined) PROG.xp[PROG.job] = 0; saveProg(); useJobLoadout(); saveLoadout();
    if (shFirst) { shFirst = false; SH.style.display = 'none'; S.paused = false; } else renderShrine();
  });
  SH.querySelectorAll('[data-tr]').forEach(b => b.onclick = () => { const [j, l, o] = b.dataset.tr.split(','); (PROG.train[j] = PROG.train[j] || {})[l] = o; saveProg(); renderShrine(); });
}
function openShrine(first) { shFirst = !!first; S.paused = true; renderShrine(); SH.style.display = 'flex'; }

// 모든 스크립트가 읽힌 뒤 게임 시작 (먼저 시작하면 다른 파일의 함수가 아직 없어서 검은 화면이 됨)
useJobLoadout();
reset(); requestAnimationFrame(frame);
if (!PROG.job) openShrine(true);   // 처음 시작: 직업부터
