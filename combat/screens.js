// 스킬 고르기 화면 (전투 전). 왼쪽: 장착 스킬 3개. 오른쪽: 궁극기 만들기(재료 3개, 장착 스킬과 별개).
// 어떤 칸이든 누르면 아래 고르기 판에서 모양·성질을 바꾼다.
'use strict';
const LO = document.getElementById('loadout');
let loSel = ['skills', 0], loSug = 0;
function iconCanvas(shape, els, size = 34) {
  const c = document.createElement('canvas'), d = Math.min(2, devicePixelRatio || 1);
  c.width = c.height = size * d; c.style.width = c.style.height = size + 'px';
  const g = c.getContext('2d'); g.scale(d, d); ART.skillIcon(g, size / 2, size / 2, size - 2, shape, els); return c;
}
function slotBtn(group, i, s, small) {
  const on = loSel[0] === group && loSel[1] === i;
  return `<button class="lo-slot${small ? ' sm' : ''}${on ? ' on' : ''}" data-g="${group}" data-i="${i}" style="--c:${ELEMENTS[s[1]].color}">
    <span class="lo-num">${group === 'ult' ? '재료 ' : ''}${i + 1}</span><span data-ic="${slotIcon(s)},${s[1]},${small ? 22 : 28}"></span><b>${slotName(s)}</b></button>`;
}
function lockBtn(kind, k) {   // 잠긴 부품: 어느 직업 몇 레벨에서 열리는지
  const name = (kind === 'shape' ? SHAPES : ELEMENTS)[k].name;
  return `<button class="lo-opt lock" disabled>${name}<small>${curJob().name} Lv${partLv(kind, k)}</small></button>`;
}
function renderLoadout() {
  const sk = LOADOUT.skills, ul = LOADOUT.ult, cur = LOADOUT[loSel[0]][loSel[1]], u = ultParts();
  const uniq = Object.keys(JOBS).flatMap(j => Object.keys(JOBS[j].skills).map(l => j + ':' + l)).filter(uniqueOpen);
  const editing = loSel[0] === 'ult' ? `궁극기 재료 ${loSel[1] + 1}` : `스킬 ${loSel[1] + 1}`;
  LO.innerHTML = `
  <div class="lo-left">
    <div class="lo-cap"><b class="lo-title">공방 · ${curJob().name}</b> 장착 스킬 (직업에 맞는 것만)</div>
    <div class="lo-slots">${sk.map((s, i) => slotBtn('skills', i, s)).join('')}</div>
    <div class="lo-pick">
      <div class="lo-edit">바꾸는 칸: <b>${editing}</b> · ${slotName(cur)} <span>(${cur[2] ? uniqueDef(cur[2]).desc + ' + ' + ELEMENTS[cur[1]].name : ELEMENTS[cur[1]].desc}, 쿨 ${slotCd(cur).toFixed(1)}초)</span></div>
      <div class="lo-lab">모양</div>
      <div class="lo-line">${jobShapes().map(k => partOpen('shape', k)
        ? `<button class="lo-opt${!cur[2] && cur[0] === k ? ' on' : ''}" data-shape="${k}" style="--c:${ELEMENTS[cur[1]].color}"><span data-ic="${k},${cur[1]},20"></span>${SHAPES[k].name}</button>`
        : lockBtn('shape', k)).join('')}</div>
      <div class="lo-lab">성질</div>
      <div class="lo-line">${Object.keys(ELEMENTS).map(k => partOpen('el', k)
        ? `<button class="lo-opt${cur[1] === k ? ' on' : ''}" data-el="${k}" style="--c:${ELEMENTS[k].color}"><i></i>${ELEMENTS[k].name}</button>`
        : lockBtn('el', k)).join('')}</div>
      ${`<div class="lo-lab">직업<br>스킬</div>
      <div class="lo-line lo-uniq">${uniq.length ? uniq.map(u => `<button class="lo-opt${cur[2] === u ? ' on' : ''}" data-uid="${u}" style="--c:${JOBS[u.split(':')[0]].color}"><span data-ic="J:${uniqueDef(u).name[0]},${cur[1]},20"></span>${uniqueDef(u).name}</button>`).join('')
        : '<span class="lo-cap">직업 숙련 Lv1·5·10에 생겨요</span>'}</div>`}
    </div>
  </div>
  <div class="lo-right">
    <div class="lo-cap">궁극기 만들기 · 재료 3개를 섞어요</div>
    <div class="lo-slots">${ul.map((s, i) => slotBtn('ult', i, s, true)).join('')}</div>
    <div class="lo-result"><span data-ult></span><div class="lo-rule">① ${u.names[0]} → ② ${u.names[1]} 순서로 크게 터지고<br>${u.els.map(k => `<em style="color:${ELEMENTS[k].color}">${ELEMENTS[k].name}</em>`).join(' + ')} 효과가 모두 붙어요 (×${SKILL_CFG.ultMul})</div></div>
    <div class="lo-namerow"><input class="lo-in" maxlength="12" placeholder="궁극기 이름"><button class="lo-opt lo-rec">추천</button></div>
    <button class="lo-go">저장하고 나가기</button>
  </div>`;
  LO.querySelectorAll('[data-ic]').forEach(el => { const [sh, e, z] = el.dataset.ic.split(','); el.appendChild(iconCanvas(sh, [e], +z)); });
  LO.querySelector('[data-ult]').appendChild(iconCanvas(u.icon, u.els, 38));
  const inp = LO.querySelector('.lo-in'); inp.value = LOADOUT.ultName || '';
  inp.oninput = () => { LOADOUT.ultName = inp.value; };
  LO.querySelector('.lo-rec').onclick = () => { const s = ultSuggest(); inp.value = LOADOUT.ultName = s[loSug++ % s.length]; };
  LO.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { loSel = [b.dataset.g, +b.dataset.i]; renderLoadout(); });
  LO.querySelectorAll('[data-shape]').forEach(b => b.onclick = () => { cur[0] = b.dataset.shape; cur.length = 2; renderLoadout(); });
  LO.querySelectorAll('[data-el]').forEach(b => b.onclick = () => { cur[1] = b.dataset.el; renderLoadout(); });
  LO.querySelectorAll('[data-uid]').forEach(b => b.onclick = () => { cur.splice(0, 3, 'bolt', cur[1], b.dataset.uid); renderLoadout(); });
  LO.querySelector('.lo-go').onclick = () => { LOADOUT.ultName = inp.value.trim(); saveLoadout(); LO.style.display = 'none'; S.paused = false; };
}
function openLoadout() { S.paused = true; sanitizeLoadout(); renderLoadout(); LO.style.display = 'flex'; }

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
