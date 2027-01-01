// v12.7 상점: 빛바랜 은화로 더 좋은 회복약·장비·유물·약병 조각을 사고, 안 쓰는 장비를 판다.
// 물건은 던전에 다녀올 때마다 바뀐다(은화를 주고 바로 바꿀 수도 있다). 이름 있는 무기(보스의 것)는 팔지 않는다.
'use strict';
const SHOP = { tab: 'buy', sel: 0, flaskMax: 2 };
const shopTier = () => Math.max(1, Math.min(10, Math.max(0, ...PROG.frags)));   // 쓰러뜨린 가장 깊은 보스의 단계
const shopPrice = o => o.r === 2 ? 110 + 45 * o.t : 45 + 20 * o.t;
function shopStock() {
  const t = shopTier(), J = GEAR_JOB[PROG.job], ks = [gearPick(J[0]), gearPick(J[1]), gearPick(GEAR_ACC), gearPick(J[0]), gearPick(J[1]), gearPick(GEAR_ACC)];
  const L = ks.map((k, i) => { const r = i > 2 ? 2 : 1, o = gearMake(k, t, r, r + (GEAR_ACC.includes(k) ? 1 : 0)); return { g: o, p: shopPrice(o) }; });
  const own = PROG.relics || [], left = Object.keys(RELICS).filter(id => !own.includes(id) && !RELICS[id].boss && (!RELICS[id].job || RELICS[id].job === PROG.job)); if (left.length) L.push({ rel: gearPick(left), p: 180 + 30 * own.filter(id => RELICS[id] && !RELICS[id].boss).length });
  PROG.shop = { job: PROG.job, L, fl: (PROG.shop || {}).fl || 0 }; saveProg();
}
const shopReady = () => { if (!PROG.shop || PROG.shop.job !== PROG.job || !PROG.shop.L) shopStock(); };
const shopReroll = () => 15 + 5 * shopTier(), shopFlask = () => PROG.shop.fl < SHOP.flaskMax ? [300, 700][PROG.shop.fl] : null;
function shopItems() {   // 산다: 더 좋은 회복약 + 진열된 것 + 약병 조각
  shopReady(); const L = PROG.shop.L.filter(q => !q.rel || RELICS[q.rel]).map(q => q.rel && PROG.relics.includes(q.rel) ? Object.assign(q, { sold: 1 }) : q), f = shopFlask(), n = potionNext(); return [...(n ? [{ po: n, p: n.p }] : []), ...L, { fl: 1, p: f || 0, sold: f == null }]; }
const shopSell = () => PROG.gear.items.filter(o => !gearIsOn(o) && !o.q).sort((a, b) => gearScore(a) - gearScore(b));
const coinLine = (n, ok = true) => `<span class="bag-ic coin"></span>${dnum(n, 2, ok ? 'gold' : 'red')}`;
function shopGear(o) {   // 장비 설명: 지금 낀 것과 견준다
  const s = slotOf(o), e = s && gearAt(s), dv = gearVal(o) - (e ? gearVal(e) : 0), tr = GEAR_TRAIT[o.k] && gearTrait(o);
  return `<div class="gr-dh" style="--rk:${GEAR_RANK[o.r].c}"><span class="gr-big">${gearImg(o, 120)}</span><div><b>${gearName(o)}</b><small>${GEAR_RANK[o.r].name} · ${s ? GEAR_SLOT[s] : '다른 길의 무기'}</small><div class="gr-v">위력 ${dnum('+' + gearVal(o), 2, 'gold')}<span class="sm-dim">%</span>${s ? ` <span class="${dv >= 0 ? 'up' : 'dn'}">${dv >= 0 ? '▲' : '▼'} ${Math.abs(dv)}</span>` : ''}</div></div></div>
    ${o.b ? `<div class="gr-pw">${GEAR_BOSS[o.b].eff}</div>` : ''}${tr ? `<div class="gr-ru">${runeImg(tr[0])}<b>타고남</b><span>${RUNE[tr[0]].d(tr[1])}</span></div>` : ''}${(o.u || []).map(([k, v]) => `<div class="gr-ru">${runeImg(k)}<b>${RUNE[k].name}</b><span>${RUNE[k].d(v)}</span></div>`).join('')}`;
}
const shopHead = (ic, name, sub) => `<div class="inv-dh"><span class="inv-big">${ic}</span><div><div class="sm-h">${name}</div><div class="sm-sub">${sub}</div></div></div><div class="sm-rule"></div>`;
function openShop(tab) {
  if (tab) { if (tab !== SHOP.tab) SHOP.sel = 0; SHOP.tab = tab; } const buy = SHOP.tab === 'buy', L = buy ? shopItems() : shopSell(), have = coins(); SHOP.sel = Math.max(0, Math.min(SHOP.sel, L.length - 1)); const it = L[SHOP.sel];
  const cell = (q, i) => { const o = buy ? q.g : q, c = o ? GEAR_RANK[o.r].c : '#c9ab6b', p = buy ? q.p : meltVal(q); return `<button class="inv-c sp-c${i === SHOP.sel ? ' on' : ''}${q.sold && buy ? ' sold' : ''}" data-i="${i}" style="--rk:${c}">${o ? gearImg(o, 50) + upBadge(o) : q.po ? flaskImg(q.po) : q.rel ? bagIc({ rid: q.rel, ic: 'relic' }) : '<span class="bag-ic shard"></span>'}<small>${buy && q.sold ? '<span class="sm-dim">팔림</span>' : dnum(p, 2, !buy || have >= p ? 'gold' : 'red')}</small></button>`; };
  let det = `<p class="sm-dim">팔 것이 없다. 쥐고 있는 장비는 여기 나오지 않는다.</p>`;
  if (it) { const o = buy ? it.g : it, p = buy ? it.p : meltVal(it), ok = have >= p;
    det = (o ? shopGear(o) : it.po ? shopHead(flaskImg(it.po), it.po.n, '회복약') + `<p>${it.po.d}</p><table class="inv-st"><tr><td>회복량</td><td>${dnum(potHeal(), 3)} <span class="inv-arr">→</span> ${dnum(potHeal() + it.po.heal - potion().heal, 3, 'gold')}</td></tr></table><p class="sm-dim">지금 쓰는 ${potion().n}을 모두 이것으로 바꾼다.</p>` : it.rel ? shopHead(bagIc({ rid: it.rel, ic: 'relic' }), RELICS[it.rel].name, '유물') + `<p>${RELICS[it.rel].desc}</p><div class="gr-pw">${RELICS[it.rel].eff}</div>` : shopHead('<span class="bag-ic shard"></span>', '약병 조각', '쓰는 것') + `<p>깨진 약병의 유리 조각. 맞추면 회복약을 하나 더 지닐 수 있다. 장수에게는 ${SHOP.flaskMax - PROG.shop.fl}개 남았다.</p>`)
      + `<div class="inv-acts">${buy ? `<button class="sm-item t-go" data-a="buy" ${it.sold || !ok ? 'disabled' : ''}>${it.sold ? '팔렸다' : ok ? `산다 <small>은화 ${p}</small>` : `은화가 ${p - have}닢 모자라다`}</button>` : `<button class="sm-item t-go" data-a="sell">판다 <small>은화 ${p}</small></button>`}</div>`; }
  const wk = gearWeak(), wv = wk.reduce((s, o) => s + meltVal(o), 0), rr = shopReroll();
  const top = MN.querySelector('.sp-grid') ? MN.querySelector('.sp-grid').scrollTop : 0;
  menuOpen('panel', `<div class="sm-panel inv"><div class="inv-top">${[['buy', '산다'], ['sell', '판다']].map(([k, t]) => `<button class="inv-tab${k === SHOP.tab ? ' on' : ''}" data-t="${k}">${t}</button>`).join('')}<span class="sp-have">${coinLine(have)}</span><button class="sm-x inv-x" data-a="back">닫기</button></div>
    <div class="inv-bag"><div class="gr-m"><div class="inv-grid sp-grid" style="width:100%;flex:1">${L.map(cell).join('')}</div><div class="gr-b">${buy ? `<button class="sm-item" data-a="roll" ${have >= rr ? '' : 'disabled'}>다른 물건을 본다 <small>은화 ${rr}</small></button>` : `<button class="sm-item" data-a="weak" ${wk.length ? '' : 'disabled'}>약한 것 모두 팔기${wk.length ? ` <small>${wk.length}개 · 은화 ${wv}</small>` : ''}</button>`}</div></div>
      <div class="inv-d gr-d sp-d" style="width:auto">${det}</div></div></div>`, M => {
    const gd = M.querySelector('.sp-grid'); gd.scrollTop = top; M.querySelector('[data-a=back]').onclick = menuClose; M.querySelectorAll('[data-t]').forEach(b => b.onclick = () => openShop(b.dataset.t)); M.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { SHOP.sel = +b.dataset.i; openShop(); });
    const on = (a, f) => { const b = M.querySelector(`[data-a=${a}]`); if (b) b.onclick = () => { f(); gearRefresh(); openShop(); }; };
    on('buy', () => { if (it.sold || coins() < it.p) return; coinAdd(-it.p); if (it.g) { it.sold = 1; it.g.id = ++PROG.gear.n; gearAdd({ ...it.g }); } else if (it.po) { PROG.flaskLv = (PROG.flaskLv || 0) + 1; } else if (it.rel) { it.sold = 1; PROG.relics.push(it.rel); } else { PROG.shop.fl++; PROG.flask = (PROG.flask || 0) + 1; S.potions = potMax(); } saveProg(); SND.play('level'); });
    on('sell', () => { gearMelt(it); SND.play('pickup'); }); on('weak', () => { gearWeak().forEach(gearMelt); SND.play('pickup'); });
    on('roll', () => { if (coins() < rr) return; coinAdd(-rr); shopStock(); SHOP.sel = 0; SND.play('pickup'); });
  });
}
// 던전에 다녀오면 새 물건을 들여놓는다
const _shopReset = reset; reset = function (mode = 'town', ...a) { const was = S && S.mode === 'dungeon'; const r = _shopReset(mode, ...a); if (mode === 'town' && was && PROG.job) shopStock(); return r; };
