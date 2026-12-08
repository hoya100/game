// 스킬 고르기 화면 (전투 전). 칸마다 모양 1개 + 성질 1개 → 스킬 자동 생성, 세 스킬을 섞어 궁극기.
'use strict';
const LO = document.getElementById('loadout');
function iconCanvas(shape, els, size = 34) {
  const c = document.createElement('canvas'), d = Math.min(2, devicePixelRatio || 1);
  c.width = c.height = size * d; c.style.width = c.style.height = size + 'px';
  const g = c.getContext('2d'); g.scale(d, d); ART.skillIcon(g, size / 2, size / 2, size - 2, shape, els); return c;
}
function renderLoadout() {
  const sk = LOADOUT.skills, u = ultParts(), sug = ultSuggest();
  LO.innerHTML = `<div class="lo-left">${sk.map((s, i) => `
    <div class="lo-row"><div class="lo-slot" data-ic="${i}"></div>
      <div class="lo-opts">
        <div class="lo-line">${Object.keys(SHAPES).map(k => `<button class="lo-b${s[0] === k ? ' on' : ''}" data-i="${i}" data-shape="${k}">${SHAPES[k].name}</button>`).join('')}</div>
        <div class="lo-line">${Object.keys(ELEMENTS).map(k => `<button class="lo-b${s[1] === k ? ' on' : ''}" style="--c:${ELEMENTS[k].color}" data-i="${i}" data-el="${k}">${ELEMENTS[k].name}</button>`).join('')}</div>
      </div>
      <div class="lo-name">${skillName(s[0], s[1])}<small>${ELEMENTS[s[1]].desc} · ${SHAPES[s[0]].cd}초</small></div>
    </div>`).join('')}</div>
    <div class="lo-right">
      <div class="lo-ult"><div data-ic="ult"></div><div><b>궁극기</b><small>${SHAPES[u.shapes[0]].name} → ${SHAPES[u.shapes[1]].name} · ${u.els.map(k => ELEMENTS[k].name).join('+')} · 위력 ×${SKILL_CFG.ultMul}</small></div></div>
      <input class="lo-in" maxlength="12" placeholder="궁극기 이름 짓기" value="">
      <div class="lo-sug">${sug.map(n => `<button class="lo-b" data-sug="${n}">${n}</button>`).join('')}</div>
      <button class="lo-go">시작</button>
    </div>`;
  LO.querySelectorAll('[data-ic]').forEach(el => {
    const k = el.dataset.ic; el.appendChild(k === 'ult' ? iconCanvas(u.shapes[1], u.els, 46) : iconCanvas(sk[k][0], [sk[k][1]], 40));
  });
  const inp = LO.querySelector('.lo-in'); inp.value = LOADOUT.ultName || '';
  inp.oninput = () => { LOADOUT.ultName = inp.value; };
  LO.querySelectorAll('[data-shape]').forEach(b => b.onclick = () => { sk[b.dataset.i][0] = b.dataset.shape; renderLoadout(); });
  LO.querySelectorAll('[data-el]').forEach(b => b.onclick = () => { sk[b.dataset.i][1] = b.dataset.el; renderLoadout(); });
  LO.querySelectorAll('[data-sug]').forEach(b => b.onclick = () => { LOADOUT.ultName = b.dataset.sug; inp.value = b.dataset.sug; });
  LO.querySelector('.lo-go').onclick = () => { LOADOUT.ultName = inp.value.trim(); saveLoadout(); LO.style.display = 'none'; S.paused = false; };
}
function openLoadout() { S.paused = true; renderLoadout(); LO.style.display = 'flex'; }
openLoadout();
