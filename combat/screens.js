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
  return `<div class="lo-grid">${link ? `<button class="lo-card${!now ? ' on' : ''}" data-pick="" style="--c:#666"><span class="lo-ct"><b>없음</b><small>첫 스킬만 쓴다</small></span></button>` : ''}${skillChoices().filter(c => !link || c.k[0] === 's').map(c => { const s = [c.s[0], cur[1], c.s[2]].filter(x => x != null);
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
      ? `<div class="ds-h">${LOADOUT.ultName || '이름 없는 궁극기'}</div><div class="ds-sub">궁극기</div><hr>
         <div class="ds-desc">${u.names.map((n, i) => '①②③'[i] + ' ' + n).join(' → ')} 순서로 크게 터진다.</div>
         <table class="ds-st"><tr><td>재료</td><td>${ul.map(slotName).join(' · ')}</td></tr><tr><td>위력</td><td>×${ultMulNow()}</td></tr><tr><td>쿨타임</td><td>길다 · 저스트 회피로 줄어듦</td></tr></table>`
      : `<div class="ds-h">${slotName(fs)}</div><div class="ds-sub">스킬 ${F + 1}</div><hr>
         <div class="ds-desc">${fs[3] ? slotDesc(fs) : slotDesc(fs) + '<br><span class="ds-dim">② 칸을 채우면 합체된다.</span>'}</div>
         <table class="ds-st"><tr><td>① 길</td><td>${moveName(fs)}</td></tr><tr><td>② 터짐</td><td>${fs[3] ? moveName(linkMove(fs)) : '—'}</td></tr>
         ${fs[1] !== 'none' ? `<tr><td>성질</td><td>${ELEMENTS[fs[1]].name}</td></tr>` : ''}<tr><td>쿨타임</td><td>${slotCd(fs).toFixed(1)}초</td></tr></table>`;
    h = `<div class="ds">
      <div class="ds-left"><div class="ds-title">${jobTitle()} · 기술</div>
        ${sk.map((s, i) => row(i, ic(s, s[1], 30) + ic(linkMove(s), s[1], 30), slotName(s))).join('')}
        <div class="ds-sep"></div>${row(3, '<span data-ult></span>', LOADOUT.ultName || '이름 없는 궁극기')}
      </div>
      <div class="ds-right">${info}<div class="ds-btns"><button class="ds-btn" data-edit>바꾸기</button><button class="ds-btn lo-go">나가기</button></div></div>
    </div>`; }
  else if (loMode[0] === 'skills') { const s = sk[loMode[1]], L = linkMove(s), job = !!s[2], c = ELEMENTS[s[1]].color;
    const slotB = (i, m, lab) => `<button class="fz-slot${i === loPart ? ' on' : ''}" data-part="${i}" style="--c:${c}">
      <small>${lab}</small>${m ? `<span data-ic="${slotIcon(m)},${s[1]},40"></span><b>${moveName(m)}</b>` : `<span class="fz-empty">?</span><b class="lo-none">비어 있음</b>`}</button>`;
    const tile = (k, ic, name, on) => `<button class="fz-tile${on ? ' on' : ''}" data-pick="${k}" style="--c:${c}"><span data-ic="${ic},${s[1]},30"></span>${name}</button>`;
    const shapes = skillChoices().filter(x => x.k[0] === 's'), jobs = skillChoices().filter(x => x.k[0] === 'u');
    h = `
    <div class="lo-head"><button class="lo-back">← 뒤로</button><b class="lo-title">스킬 ${loMode[1] + 1} 만들기</b></div>
    <div class="fz-eq">${slotB(0, s, '① 어디로')}<span class="fz-op">+</span>${slotB(1, L, '② 닿으면 터짐')}<span class="fz-op">=</span>
      <div class="fz-res"><canvas class="fz-cv" width="220" height="90"></canvas><b>${slotName(s)}</b><small>${slotDesc(s)} · 쿨 ${slotCd(s).toFixed(1)}초</small></div></div>
    <div class="lo-cap">아래에서 골라 <b style="color:#fff">${loPart ? '②' : '①'}</b> 칸에 넣는다</div><div class="lo-cap">기본 스킬</div>
    <div class="fz-tiles">${shapes.map(x => tile(x.k, x.s[0], SHAPES[x.s[0]].name, loPart ? s[3] === x.k : choiceKey(s) === x.k)).join('')}${loPart ? `<button class="fz-tile" data-pick="">② 비우기</button>` : ''}</div>
    ${jobs.length ? `<div class="lo-cap">직업 스킬</div><div class="fz-tiles">${jobs.map(x => tile(x.k, slotIcon(x.s), uniqueDef(x.s[2]).name, loPart ? s[3] === x.k : choiceKey(s) === x.k)).join('')}</div>` : ''}
    ${(els => els.length > 1 ? `<div class="lo-cap">성질 (마법사만 · 두 재료에 함께 붙는다)</div><div class="lo-line">${els.map(k =>
      `<button class="lo-opt${s[1] === k ? ' on' : ''}" data-el="${k}" style="--c:${ELEMENTS[k].color}"><i></i>${ELEMENTS[k].name}<small>${ELEMENTS[k].desc}</small></button>`).join('')}</div>` : '')(Object.keys(ELEMENTS).filter(k => partOpen('el', k)))}
    <button class="lo-go">완료</button>`; }
  else h = `
    <div class="lo-head"><button class="lo-back">← 뒤로</button><b class="lo-title">궁극기 만들기</b></div>
    <div class="lo-rule">${u.names.map((n, i) => '①②③'[i] + ' ' + n).join(' → ')} 순서로 크게 터진다${u.els.some(k => k !== 'none') ? ', ' + u.els.filter(k => k !== 'none').map(k => `<em style="color:${ELEMENTS[k].color}">${ELEMENTS[k].name}</em>`).join(' + ') + ' 효과가 모두 붙는다' : ''} (위력 ×${ultMulNow()})</div>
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
  LO.querySelectorAll('[data-focus]').forEach(b => b.onclick = () => { const i = +b.dataset.focus; if (i === loFocus) return LO.querySelector('[data-edit]').onclick(); loFocus = i; renderLoadout(); });
  const ed = LO.querySelector('[data-edit]'); if (ed) ed.onclick = () => { if (loFocus === 3) { loUlt = 0; go(['ult']); } else { loPart = 0; go(['skills', loFocus]); } };
  const back = LO.querySelector('.lo-back'); if (back) back.onclick = () => go(null);
  LO.querySelector('.lo-go').onclick = () => { if (loMode) return go(null);
    saveLoadout(); LO.style.display = 'none'; S.paused = false; };
}
function openLoadout() { S.paused = true; loMode = null; sanitizeLoadout(); renderLoadout(); LO.style.display = 'flex'; }

// 직업 사원: 직업 고르기, 숙련·고유 스킬 확인, Lv5·Lv10 단련 고르기. 처음 시작하면 여기서 직업부터 고른다.
const SH = document.getElementById('shrine');
let shFirst = false;
function renderShrine() {
  const head = shFirst ? '<b class="lo-title">직업을 고른다</b><span class="lo-cap">한 번 정한 직업은 바꿀 수 없다. 전직으로만 나아간다.</span>'
    : '<b class="lo-title">사원</b><span class="lo-cap">경험치는 적을 쓰러뜨리면 쌓이고, 화톳불에서 레벨이 된다. 전직서는 보스가 남긴다.</span><button class="lo-opt sh-x">나가기</button>';
  SH.innerHTML = `<div class="sh-head">${head}</div>
  <div class="sh-cards">${Object.keys(JOBS).filter(id => shFirst || id === PROG.job).map(id => { const J = JOBS[id], lv = jobLv(id), on = PROG.job === id, used = PROG.xp[id] !== undefined, tr = PROG.train[id] || {};
    return `<div class="sh-card${on ? ' on' : ''}" style="--c:${J.color}">
      <div class="sh-name"><b>${(sub() || J).name}</b><small>${J.fam}${sub() ? ' · ' + ELEMENTS[sub().el].name : ''}</small><span>Lv ${lv}</span></div>
      <div class="sh-bar"><i style="width:${Math.round(jobXpFrac(id) * 100)}%"></i></div>
      <div class="sh-row"><em>공격</em>${J.atkDesc}</div>
      <div class="sh-row"><em>패시브</em>${J.passive}</div>
      <div class="sh-row"><em>모양</em>${Object.keys(J.shapes).map(l => `<span class="${used && lv >= +l ? 'got' : 'no'}">Lv${l} ${SHAPES[J.shapes[l]].name}</span>`).join(' · ')}</div>
      <div class="sh-row"><em>스킬</em>${Object.keys(J.skills).map(l => `<span class="${used && lv >= +l ? 'got' : 'no'}">Lv${l} ${J.skills[l].name}</span>`).join(' · ')}</div>
      ${shFirst || !on ? '' : `<div class="sh-row"><em>Lv5</em>전직한다. 넷 중 하나, 한 번 고르면 바꿀 수 없다. 속성이 모든 스킬에 붙는다.</div>` + [5, 10, 15].map(l => `<div class="sh-tr"><em>Lv${l}</em>${(l === 5 ? SUBS[id].map(o => ({ id: o.id, name: o.name + ' · ' + ELEMENTS[o.el].name, desc: o.desc })) : J.train[l] || TRAIN15).map(o =>
        `<button class="lo-opt${tr[l] === o.id ? ' on' : ''}" data-tr="${id},${l},${o.id}" ${lv < l || !used || (l === 5 && tr[5] && tr[5] !== o.id) ? 'disabled' : ''}><b>${o.name}</b><small>${o.desc}</small></button>`).join('')}</div>`).join('')}
      ${shFirst || !on ? '' : mixRow(id, lv)}
      ${shFirst || !on || !PROG.frags.length ? '' : `<div class="sh-row"><em>칭호</em>${titles().join(' · ')}</div>`}
      ${shFirst ? `<button class="lo-opt sh-pick" data-job="${id}">이 직업으로</button>` : ''}
    </div>`; }).join('')}</div>`;
  const x = SH.querySelector('.sh-x'); if (x) x.onclick = () => { SH.style.display = 'none'; S.paused = false; };
  SH.querySelectorAll('[data-job]').forEach(b => b.onclick = () => {
    PROG.job = b.dataset.job; if (PROG.xp[PROG.job] === undefined) PROG.xp[PROG.job] = 0; saveProg(); useJobLoadout(); saveLoadout();
    if (shFirst) { shFirst = false; SH.style.display = 'none'; S.paused = false; } else renderShrine();
  });
  bindNames();
  SH.querySelectorAll('[data-mix]').forEach(b => b.onclick = () => { if (mix()) return; PROG.mix[PROG.job] = b.dataset.mix; saveProg(); useJobLoadout(); saveLoadout(); renderShrine(); });
  SH.querySelectorAll('[data-tr]').forEach(b => b.onclick = () => { const [j, l, o] = b.dataset.tr.split(','), t = PROG.train[j] = PROG.train[j] || {};
    if (l === '5' && t[5]) return;   // 전직은 한 번만
    t[l] = o; saveProg(); if (l === '5') { useJobLoadout(); saveLoadout(); } renderShrine(); });
}
// 전직서 줄: 2단 직업 + 가진 전직서 → 섞인 직업(Lv10부터, 한 번만)
function mixRow(id, lv) {
  const u = subOf(id), m = mixOf(id);
  if (m) return `<div class="sh-row"><em>섞임</em>${subName(m[0])} + ${subName(m[1])} = ${m[2]}(${ELEMENTS[m[3]].name}). 두 직업의 효과를 모두 갖고, 스킬 위력 +15%</div>` + nameRow(m, lv);
  const opts = u ? PROG.scrolls.map(s => [s, mixFor(u.id, s)]).filter(x => x[1]) : [];
  const head = `<div class="sh-row"><em>전직서</em>${PROG.scrolls.length ? PROG.scrolls.map(s => subName(s) + '의 전직서').join(', ') : '없다. 보스가 남긴다'}${u ? '' : ' · Lv5 전직 뒤에 쓸 수 있다'}</div>`;
  return head + (opts.length ? `<div class="sh-tr"><em>Lv${MIX_CFG.lv}</em>${opts.map(([s, x]) => `<button class="lo-opt" data-mix="${s}" ${lv < MIX_CFG.lv ? 'disabled' : ''}><b>섞는다: ${x[2]} · ${ELEMENTS[x[3]].name}</b><small>${u.name} + ${subName(s)}. 한 번 섞으면 되돌릴 수 없다</small></button>`).join('')}</div>` : '');
}
// 4단 별칭(Lv15 + 보스의 이름 조각) → 5단 진명(별칭 앞부분을 직접 짓는다)
const tierDesc = t => `체력 +${Math.round((t.hp - 1) * 100)}%, 공격 +${Math.round((t.atk - 1) * 100)}%, 스킬 +${Math.round((t.skill - 1) * 100)}%, 궁극기 +${Math.round((t.ult - 1) * 100)}%, 쿨 -${Math.round((1 - t.cd) * 100)}%, 이동 +${Math.round((t.move - 1) * 100)}%`;
const esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
function nameRow(m, lv) {
  const B = BOSSES[m[5]], has = PROG.frags.includes(m[5]);
  if (!PROG.alias[PROG.job]) return `<div class="sh-tr"><em>Lv${NAME_CFG.aliasLv}</em><button class="lo-opt" data-alias ${canAlias() ? '' : 'disabled'}><b>별칭: ${m[4]} ${m[2]}</b><small>${B.name}의 이름 조각${has ? '을 가졌다' : '이 필요하다'}. 진화: ${tierDesc(NAME_CFG.tier4)}. 각성: ${AWAKEN[AWAKEN_OF[m[2]]].desc}</small></button></div>`;
  const aw = `<div class="sh-row"><em>각성</em>${AWAKEN[AWAKEN_OF[m[2]]].desc}</div>`;
  if (PROG.trueName[PROG.job]) return aw + `<div class="sh-row"><em>진명</em>${esc(PROG.trueName[PROG.job])} ${m[2]}. 한 번 더 진화했다. 던전에서 한 번, 죽음을 버티고 일어선다</div>`;
  return `${aw}<div class="sh-row"><em>진명</em>별칭 앞부분을 새로 짓는다. 한 번 지으면 바꿀 수 없다. 진화: ${tierDesc(NAME_CFG.tier5)}, 던전에서 한 번 죽음을 버틴다</div>
    <div class="sh-tr">${trueSuggest().map(w => `<button class="lo-opt" data-sug="${esc(w)}"><b>${esc(w)}</b></button>`).join('')}</div>
    <div class="sh-tr"><input class="sh-name-in" maxlength="${NAME_CFG.maxLen}" placeholder="직접 쓴다"><button class="lo-opt" data-true><b>${m[2]} 앞에 붙인다</b></button></div>`;
}
function bindNames() {
  const a = SH.querySelector('[data-alias]'); if (a) a.onclick = () => { if (!canAlias()) return; PROG.alias[PROG.job] = true; saveProg(); renderShrine(); };
  const inp = SH.querySelector('.sh-name-in'); if (!inp) return;
  SH.querySelectorAll('[data-sug]').forEach(b => b.onclick = () => { inp.value = b.dataset.sug; });
  SH.querySelector('[data-true]').onclick = () => { const v = inp.value.trim().slice(0, NAME_CFG.maxLen); if (!v || !aliasOn()) return; PROG.trueName[PROG.job] = v; saveProg(); renderShrine(); };
}
function openShrine(first) { shFirst = !!first; S.paused = true; renderShrine(); SH.style.display = 'flex'; }


// ---------------- 다크소울식 창: 타이틀·캐릭터 만들기·일시정지·화톳불·상태 ----------------
// 공통: 짙은 바탕, 가는 금빛 선, 왼쪽 목록 / 오른쪽 설명. 버튼은 엄지로 누르기 좋게 큼직하게.
const MN = document.getElementById('menu');
let mnKind = null;
function menuOpen(kind, html, bind) {
  S.paused = true; mnKind = kind; MN.className = 'sm-' + kind; MN.innerHTML = html; MN.style.display = 'flex';
  MN.querySelectorAll('button').forEach(b => b.addEventListener('click', () => SND.play('ui')));
  bind && bind(MN);
}
function menuClose() { MN.style.display = 'none'; MN.innerHTML = ''; mnKind = null; S.paused = false; }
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
      ${st ? `<tr><td>떨어뜨린 경험치</td><td>${st.xp} <span class="sm-dim">· ${STAGE_INFO[st.stage].name} ${st.room + 1}번째 방</span></td></tr>` : ''}
      <tr><td>이름 조각</td><td>${PROG.frags.length ? PROG.frags.slice().sort((a, b) => a - b).map(n => BOSSES[n].name).join(', ') : '없다'}</td></tr>
      <tr><td>전직서</td><td>${PROG.scrolls.length ? PROG.scrolls.map(s => subName(s)).join(', ') : '없다'}</td></tr>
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
  const items = [['resume', '이어 한다'], ['status', '상태'], ['sound', '소리: ' + (PREF.sound ? '켬' : '끔')], ['low', '절전(30fps): ' + (PREF.low ? '켬' : '끔')]];
  if (S.mode === 'dungeon') items.push(['leave', '마을로 돌아간다']);
  menuOpen('pause', `<div class="sm-list"><div class="sm-cap">일시정지</div>${items.map(([a, t]) => `<button class="sm-item" data-a="${a}">${t}</button>`).join('')}</div>
    <div class="sm-side">${S.mode === 'dungeon' ? `<div class="sm-sub">${STAGE_INFO[S.stage].name} · ${S.room + 1}번째 방</div>` : '<div class="sm-sub">이름 없는 야영지</div>'}<div class="sm-dim">지닌 경험치 ${S.held || 0}${S.mode === 'dungeon' ? ' · 돌아가면 레벨로 바뀐다' : ''}</div></div>`, M => {
    M.querySelector('[data-a=resume]').onclick = menuClose;
    M.querySelector('[data-a=status]').onclick = () => openStatus(() => { mnKind = null; S.paused = false; togglePause(); });
    M.querySelector('[data-a=sound]').onclick = () => { PREF.sound = !PREF.sound; savePref(); if (!PREF.sound) SND.boss(false); mnKind = null; S.paused = false; togglePause(); };
    M.querySelector('[data-a=low]').onclick = () => { PREF.low = !PREF.low; savePref(); mnKind = null; S.paused = false; togglePause(); };
    const lv = M.querySelector('[data-a=leave]'); if (lv) lv.onclick = () => { bankXp(); SND.boss(false); menuClose(); reset('town'); };
  });
}
// 화톳불: 앉으면 체력·회복약이 차고 지닌 숙련을 새긴다. 마을 화톳불에서는 던전으로 내려가고, 던전 화톳불에서는 기술을 바꿀 수 있다
function openBonfire() {
  const town = S.mode === 'town', items = town ? [['go', '던전으로 내려간다'], ['status', '상태'], ['bye', '일어선다']]
    : [['forge', '기술을 바꾼다'], ['status', '상태'], ['home', '마을로 돌아간다'], ['bye', '일어선다']];
  menuOpen('pause', `<div class="sm-list"><div class="sm-cap">화톳불</div>${items.map(([a, t]) => `<button class="sm-item" data-a="${a}">${t}</button>`).join('')}</div>
    <div class="sm-side"><div class="sm-sub">${esc(PROG.name || '이름 없는 자')} · ${lvLine()}</div>${S.banked ? `<div class="sm-dim">경험치를 레벨로 바꿨다 (+${S.banked})</div>` : ''}<div class="sm-dim">체력과 회복약 ${potMax()}개가 찼다</div></div>`, M => {
    const on = (a, f) => { const b = M.querySelector(`[data-a=${a}]`); if (b) b.onclick = f; };
    on('bye', menuClose); on('status', () => openStatus(() => { mnKind = null; S.paused = false; openBonfire(); }));
    on('go', () => { menuClose(); openStageSelect(); });
    on('forge', () => { menuClose(); openLoadout(); });
    on('home', () => { SND.boss(false); menuClose(); reset('town'); });
  });
}
// 타이틀: 제목 + 이어서/시작. 처음이면 캐릭터 만들기(이름 + 직업)
function openTitle() {
  menuOpen('title', `<div class="sm-title"><div class="t-en">THE NAMELESS CROWN</div><div class="t-ko">이름을 삼키는 자</div>
    <button class="sm-item t-go" data-a="go">${PROG.job ? '이어서 한다' : '눈을 뜬다'}</button>${PROG.job ? `<div class="sm-dim">${esc(PROG.name || '이름 없는 자')} · ${lvLine()}</div>` : ''}</div>`, M => {
    M.querySelector('[data-a=go]').onclick = () => { SND.unlock(); if (PROG.job) menuClose(); else openCreate(); };
  });
}
let crPick = 'knight';
function openCreate() {
  const J = JOBS[crPick];
  menuOpen('panel', `<div class="sm-panel sm-create"><div class="sm-top"><span class="sm-cap">스스로 이름을 붙인다</span></div>
    <div class="sm-split"><div class="sm-col">
      <input class="sm-in" maxlength="10" placeholder="이름 없는 자" value="${esc(PROG.name || '')}">
      ${Object.keys(JOBS).map(id => `<button class="sm-item${id === crPick ? ' on' : ''}" data-job="${id}" style="--c:${JOBS[id].color}"><b>${JOBS[id].name}</b><small>${JOBS[id].fam}</small></button>`).join('')}
    </div><div class="sm-body">
      <div class="sm-h" style="color:${J.color}">${J.name}</div><div class="sm-sub">${J.fam} 계열</div>
      <table class="sm-st"><tr><td>공격</td><td>${J.atkDesc}</td></tr><tr><td>패시브</td><td>${J.passive}</td></tr>
        <tr><td>스킬</td><td>${Object.keys(J.skills).map(l => `Lv${l} ${J.skills[l].name}`).join(' · ')}</td></tr>
        <tr><td>전직</td><td>Lv5에 ${SUBS[crPick].map(o => o.name).join(' · ')} 중 하나</td></tr></table>
      <div class="sm-dim">한 번 정한 직업은 바꿀 수 없다. 전직으로만 나아간다.</div>
      <button class="sm-item t-go" data-a="start">이 모습으로 깨어난다</button>
    </div></div></div>`, M => {
    const inp = M.querySelector('.sm-in');
    M.querySelectorAll('[data-job]').forEach(b => b.onclick = () => { PROG.name = inp.value.trim(); crPick = b.dataset.job; openCreate(); });
    M.querySelector('[data-a=start]').onclick = () => {
      PROG.name = inp.value.trim().slice(0, 10) || '이름 없는 자'; PROG.job = crPick; if (PROG.xp[PROG.job] === undefined) PROG.xp[PROG.job] = 0;
      saveProg(); useJobLoadout(); saveLoadout(); menuClose(); reset('town'); };
  });
}

// 모든 스크립트가 읽힌 뒤 게임 시작 (먼저 시작하면 다른 파일의 함수가 아직 없어서 검은 화면이 됨)
useJobLoadout();
reset(); requestAnimationFrame(frame);
openTitle();   // 타이틀 → (처음이면) 캐릭터 만들기 → 마을 화톳불 앞
