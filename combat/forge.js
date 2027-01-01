// v12.8 공방의 무기 강화: 은화를 내고 +1씩, +10까지. 실패는 없고 값만 오르며, +5부터는 강화서가 든다(loot.js upNeed). 물건에는 e(강화 수치)로 적는다. 장신구는 벼릴 수 없다.
// 값·위력 계산(upCost, upSpent, gearVal의 e)은 gear.js에 있다.
'use strict';
const FORGE = { sel: null, hit: 0 };
const forgeList = () => PROG.gear.items.filter(canUp).sort((a, b) => (gearIsOn(b) - gearIsOn(a)) || gearScore(b) - gearScore(a));
function openForge() {
  gearStart(); const L = forgeList(), have = coins(), it = L.find(o => o.id === FORGE.sel) || L[0]; FORGE.sel = it ? it.id : null;
  const cells = L.map(o => `<button class="gr-c${o === it ? ' on' : ''}" data-g="${o.id}" style="--rk:${GEAR_RANK[o.r].c}">${gearImg(o, 56)}${gearIsOn(o) ? '<em>착용</em>' : ''}${upBadge(o)}</button>`).join('');
  let det = '<p>벼릴 무기가 없다.</p>'; const nd = it && (it.e || 0) < UP_MAX ? upNeed(it) : null, lack = nd ? nd[1] - matN(nd[0]) : 0;
  if (it) { const e = it.e || 0, max = e >= UP_MAX, c = max ? 0 : upCost(it), ok = have >= c && lack <= 0, v = gearVal(it), w = max ? v : gearVal({ ...it, e: e + 1 });
    det = `<div class="gr-dh" style="--rk:${GEAR_RANK[it.r].c}"><span class="gr-big${FORGE.hit ? ' hit' : ''}">${gearImg(it, 84)}</span><div><b>${gearName(it)}</b><small>${GEAR_RANK[it.r].name} · ${GEAR_SLOT[slotOf(it)]}</small></div></div>
      <div class="up-pips">${Array.from({ length: UP_MAX }, (_, i) => `<i class="${i < e ? 'on' : ''}"></i>`).join('')}</div>
      <table class="inv-st">${nd ? '' : `<tr><td>강화</td><td>${dnum('+' + e, 3)}${max ? '' : ` <span class="inv-arr">→</span> ${dnum('+' + (e + 1), 3, 'gold')}`}</td></tr>`}
        <tr><td>위력</td><td>${dnum(v, 3)}${max ? '' : ` <span class="inv-arr">→</span> ${dnum(w, 3, 'gold')}`}<span class="sm-dim"> %</span></td></tr>${nd ? `<tr><td>재료</td><td class="up-nd">${matIc(nd[0])}<span>${MATS[nd[0]].name}</span>${dnum(matN(nd[0]), 2, lack > 0 ? 'red' : 'gold')}<span class="inv-arr">/</span>${dnum(nd[1], 2, 'dim')}</td></tr>` : ''}</table>
      <p>${max ? '더 두드리면 부러진다. 이 쇠가 견딜 수 있는 끝이다.' : nd ? nd[0] === 'king' ? '왕의 강화서는 보스만 떨군다.' : '강화서는 몬스터와 보스가 떨군다.' : '+5부터는 강화서가 든다. 팔면 쓴 은화의 절반을 돌려받는다.'}</p>
      <div class="inv-acts"><button class="sm-item t-go" data-a="up" ${max || !ok ? 'disabled' : ''}>${max ? '끝까지 벼렸다' : ok ? `+${e + 1}${[3, 6, 10].includes(e + 1) ? '으로' : '로'} 벼린다 <small>은화 ${c}</small>` : lack > 0 ? `${MATS[nd[0]].name}가 ${lack}장 모자라다` : `은화가 ${c - have}닢 모자라다`}</button></div>`; }
  const g0 = MN.querySelector('.up-g'), top = g0 ? g0.scrollTop : 0;
  menuOpen('panel', `<div class="sm-panel inv"><div class="inv-top"><button class="inv-tab" data-a="skill">기술</button><button class="inv-tab on">무기 강화</button><span class="sp-have">${['up', 'king'].filter(matN).map(k => matIc(k, 24) + dnum(matN(k), 2)).join('')}${coinLine(have)}</span><button class="sm-x inv-x" data-a="back">닫기</button></div>
    <div class="inv-bag"><div class="gr-m"><div class="gr-g up-g">${cells}</div></div><div class="inv-d gr-d sp-d" style="width:auto">${det}</div></div></div>`, M => {
    M.querySelector('.up-g').scrollTop = top; M.querySelector('[data-a=back]').onclick = menuClose; M.querySelector('[data-a=skill]').onclick = () => { menuClose(); openLoadout(); };
    M.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { FORGE.sel = +b.dataset.g; openForge(); });
    const b = M.querySelector('[data-a=up]'); if (b) b.onclick = () => { const c = upCost(it); if ((it.e || 0) >= UP_MAX || coins() < c || lack > 0) return; coinAdd(-c); if (nd) PROG.mats[nd[0]] -= nd[1]; it.e = (it.e || 0) + 1; gearRefresh(); SND.play('hitMetal'); if (it.e === UP_MAX) SND.play('level'); FORGE.hit = 1; openForge(); FORGE.hit = 0; };
  });
}
