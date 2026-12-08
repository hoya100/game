// 스킬 고르기 화면 (전투 전). 칸을 누르고 → 아래에서 모양·성질을 고른다. 오른쪽은 궁극기 공식.
'use strict';
const LO = document.getElementById('loadout');
let loSel = 0, loSug = 0;
function iconCanvas(shape, els, size = 34) {
  const c = document.createElement('canvas'), d = Math.min(2, devicePixelRatio || 1);
  c.width = c.height = size * d; c.style.width = c.style.height = size + 'px';
  const g = c.getContext('2d'); g.scale(d, d); ART.skillIcon(g, size / 2, size / 2, size - 2, shape, els); return c;
}
function renderLoadout() {
  const sk = LOADOUT.skills, cur = sk[loSel], u = ultParts();
  LO.innerHTML = `
  <div class="lo-left">
    <div class="lo-cap">스킬 칸을 누르고, 아래에서 바꿔요</div>
    <div class="lo-slots">${sk.map((s, i) => `
      <button class="lo-slot${i === loSel ? ' on' : ''}" data-slot="${i}" style="--c:${ELEMENTS[s[1]].color}">
        <span class="lo-num">${i + 1}</span><span data-ic="${i}"></span>
        <b>${skillName(s[0], s[1])}</b></button>`).join('')}</div>
    <div class="lo-pick">
      <div class="lo-lab">모양</div>
      <div class="lo-line">${Object.keys(SHAPES).map(k => `<button class="lo-opt${cur[0] === k ? ' on' : ''}" data-shape="${k}" style="--c:${ELEMENTS[cur[1]].color}"><span data-sh="${k}"></span>${SHAPES[k].name}</button>`).join('')}</div>
      <div class="lo-lab">성질</div>
      <div class="lo-line">${Object.keys(ELEMENTS).map(k => `<button class="lo-opt${cur[1] === k ? ' on' : ''}" data-el="${k}" style="--c:${ELEMENTS[k].color}"><i></i>${ELEMENTS[k].name}<small>${ELEMENTS[k].desc}</small></button>`).join('')}</div>
    </div>
  </div>
  <div class="lo-right">
    <div class="lo-cap">궁극기 = 세 스킬 섞기</div>
    <div class="lo-formula"><span data-ic="0"></span>+<span data-ic="1"></span>+<span data-ic="2"></span>=<span data-ic="ult"></span></div>
    <div class="lo-rule">① ${SHAPES[u.shapes[0]].name} → ② ${SHAPES[u.shapes[1]].name} 순서로 크게 터지고<br>${u.els.map(k => `<em style="color:${ELEMENTS[k].color}">${ELEMENTS[k].name}</em>`).join(' + ')} 효과가 모두 붙어요 (위력 ×${SKILL_CFG.ultMul})</div>
    <div class="lo-namerow"><input class="lo-in" maxlength="12" placeholder="궁극기 이름"><button class="lo-opt lo-rec">추천</button></div>
    <button class="lo-go">시작</button>
  </div>`;
  LO.querySelectorAll('[data-ic]').forEach(el => {
    const k = el.dataset.ic, big = el.closest('.lo-formula');
    el.appendChild(k === 'ult' ? iconCanvas(u.shapes[1], u.els, 50) : iconCanvas(sk[k][0], [sk[k][1]], big ? 34 : 40));
  });
  LO.querySelectorAll('[data-sh]').forEach(el => el.appendChild(iconCanvas(el.dataset.sh, [cur[1]], 26)));
  const inp = LO.querySelector('.lo-in'); inp.value = LOADOUT.ultName || '';
  inp.oninput = () => { LOADOUT.ultName = inp.value; };
  LO.querySelector('.lo-rec').onclick = () => { const s = ultSuggest(); inp.value = LOADOUT.ultName = s[loSug++ % s.length]; };
  LO.querySelectorAll('[data-slot]').forEach(b => b.onclick = () => { loSel = +b.dataset.slot; renderLoadout(); });
  LO.querySelectorAll('[data-shape]').forEach(b => b.onclick = () => { cur[0] = b.dataset.shape; renderLoadout(); });
  LO.querySelectorAll('[data-el]').forEach(b => b.onclick = () => { cur[1] = b.dataset.el; renderLoadout(); });
  LO.querySelector('.lo-go').onclick = () => { LOADOUT.ultName = inp.value.trim(); saveLoadout(); LO.style.display = 'none'; S.paused = false; };
}
function openLoadout() { S.paused = true; renderLoadout(); LO.style.display = 'flex'; }
openLoadout();
