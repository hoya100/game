// v7.9 지닌 것 창: 상태 · 가방 · 약병을 한 창의 탭으로. 화면 오른쪽 위 주머니 단추(또는 B)로 바로 연다.
// 화톳불·일시정지의 "상태 / 가방 / 약병"도 이 창의 해당 탭을 연다. 저장 구조(PROG)는 그대로.
'use strict';
const INV = { tab: 'gear', sel: 0, back: null, flash: 0 };

// ---- 도트 숫자(HUD.num)를 창 안에 그림으로 ----
const DN_CACHE = new Map();
function dnum(str, s = 2, pal = 'white') {
  const k = str + '|' + s + '|' + pal; if (DN_CACHE.has(k)) return DN_CACHE.get(k);
  const c = document.createElement('canvas'); c.width = 400; c.height = 40; const g = c.getContext('2d');
  const w = HUD.num(g, String(str), 0, 20, s, pal, 'left'), h = 10 * s, o = document.createElement('canvas');
  o.width = Math.ceil(w); o.height = h; o.getContext('2d').drawImage(c, 0, Math.round(20 - h / 2 + s * 0.5), o.width, h, 0, 0, o.width, h);
  const html = `<img class="dn" src="${o.toDataURL()}" width="${o.width}" height="${h}" alt="${str}">`; DN_CACHE.set(k, html); return html;
}

// ---- 물건 분류: 가방 안을 묶음별로 나눠 보여 준다 ----
const INV_CATS = [['use', '쓰는 것'], ['mat', '돈'], ['rec', '기록'], ['relic', '유물']];
function invCat(o) {
  if (o.ic === 'flask' || o.name === '약병 조각') return 'use';
  if (o.ic === 'coin') return 'mat';
  if (/relic/.test(o.ic)) return 'relic';
  return 'rec';
}
function invItems() {
  const L = bagItems().map(o => Object.assign({ cat: invCat(o) }, o));
  PROG.frags.slice().sort((a, b) => a - b).forEach(k => { const f = L.find(o => o.ic === 'frag' && !o.mark && o.name.startsWith(BOSSES[k].name)); if (f) f.mark = k; });
  const order = INV_CATS.map(c => c[0]);
  return L.map((o, i) => [o, i]).sort((a, b) => order.indexOf(a[0].cat) - order.indexOf(b[0].cat) || a[1] - b[1]).map(a => a[0]);
}
const atFire = () => { const s = S && !S.dead && nearSpot(); return !!(s && s.id === 'fire'); };

// ---- 창 ----
function openInv(tab, back) {
  if (tab) INV.tab = tab; if (back !== undefined) INV.back = back;
  const tabs = [['gear', '장비'], ['status', '상태'], ['bag', '가방'], ['flask', '약병']];
  const body = INV.tab === 'gear' ? gearHtml() : INV.tab === 'status' ? `<div class="sm-body">${statusHtml()}</div>` : INV.tab === 'flask' ? invFlaskHtml() : invBagHtml();
  menuOpen('panel', `<div class="sm-panel inv"><div class="inv-top">${tabs.map(([k, t]) => `<button class="inv-tab${k === INV.tab ? ' on' : ''}" data-t="${k}">${t}</button>`).join('')}
    <button class="sm-x inv-x" data-a="back">닫기</button></div>${body}</div>`, M => {
    M.querySelector('[data-a=back]').onclick = () => { const b = INV.back; INV.back = null; b ? b() : menuClose(); };
    M.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { if (b.dataset.t !== INV.tab) openInv(b.dataset.t); });
    if (INV.tab === 'gear') gearBind(M); if (INV.tab === 'bag') invBagBind(M); if (INV.tab === 'flask') invFlaskBind(M);
  });
}

// ---- 가방: 왼쪽 묶음별 칸, 오른쪽 고른 물건(그림·이름·개수·설명·할 일) ----
function invBagHtml() {
  const L = invItems(); INV.sel = Math.max(0, Math.min(INV.sel, L.length - 1)); const it = L[INV.sel];
  let grid = '';
  for (const [c, t] of INV_CATS) { const g = L.map((o, i) => [o, i]).filter(a => a[0].cat === c); if (!g.length) continue;
    grid += `<div class="inv-gh">${t}</div>` + g.map(([o, i]) => `<button class="inv-c${i === INV.sel ? ' on' : ''}" data-i="${i}">${bagIc(o)}${o.mark ? `<i>${dnum(o.mark, 2, 'dim')}</i>` : ''}${o.n ? `<em>${dnum(o.n, 2, 'gold')}</em>` : ''}</button>`).join(''); }
  const cat = INV_CATS.find(c => c[0] === it.cat)[1], acts = invActs(it);
  return `<div class="inv-bag"><div class="inv-grid">${grid}</div>
    <div class="inv-d"><div class="inv-dh"><span class="inv-big">${bagIc(it)}</span><div><div class="sm-h">${it.name}</div><div class="sm-sub">${cat}${it.n ? ' · ' + dnum(it.n, 2, 'dim') : ''}</div></div></div>
      <div class="sm-rule"></div><p>${it.desc}</p>
      ${acts.length ? `<div class="inv-acts">${acts.map(([a, t]) => `<button class="sm-item t-go" data-act="${a}">${t}</button>`).join('')}</div>` : ''}</div></div>`;
}
function invActs(it) {   // 고른 물건으로 바로 할 수 있는 일
  if (it.cat === 'mat' && S.mode === 'town') return [['shop', '상점으로']];
  if (it.cat === 'use' || it.cat === 'mat') return [['flask', '약병을 데운다']];
  if ((it.ic === 'scroll' || it.ic === 'frag') && S.mode === 'town') return [['shrine', '사원으로']];
  return [];
}
function invBagBind(M) {
  M.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { INV.sel = +b.dataset.i; openInv(); });
  M.querySelectorAll('[data-act]').forEach(b => b.onclick = () => {
    if (b.dataset.act === 'flask') openInv('flask');
    if (b.dataset.act === 'shop') { INV.back = null; openShop(); }
    if (b.dataset.act === 'shrine') { INV.back = null; menuClose(); openShrine(); }
  });
  const on = M.querySelector('.inv-c.on'); if (on) on.scrollIntoView({ block: 'nearest' });
}

// ---- 약병: 왼쪽 약병 그림과 데운 정도, 오른쪽 재료·결과, 아래 큰 단추 한 번 ----
const FLASK_ART = ['....kkkk....', '....kddk....', '....kmmk....', '...kkmmkk...', '..kmmmmmmk..', '.kmllllllmk.', '.kloooooolk.', 'klooyyyyoolk', 'kloyyyyyyolk', 'kloyyyyyyolk', 'klooyyyyoolk', '.kloooooolk.', '..kllllllk..', '...kkkkkk...'];
function flaskImg(lv) {
  const heat = lv / FLASK_COST.length, k = 'fl' + lv; if (DN_CACHE.has(k)) return DN_CACHE.get(k);
  const P = { k: '#050405', d: '#3a2c18', m: '#6b5a38', l: '#8aa0b4', o: `hsl(${28 - heat * 10},90%,${40 + heat * 12}%)`, y: `hsl(${36 - heat * 8},100%,${58 + heat * 14}%)` };
  const c = document.createElement('canvas'); c.width = 12; c.height = 14; const g = c.getContext('2d');
  FLASK_ART.forEach((r, j) => [...r].forEach((v, i) => { if (v !== '.') { g.fillStyle = P[v]; g.fillRect(i, j, 1, 1); } }));
  const html = `<img class="inv-flask" src="${c.toDataURL()}" style="--glow:${0.25 + heat * 0.55}">`; DN_CACHE.set(k, html); return html;
}
function invFlaskHtml() {
  const lv = PROG.flaskLv || 0, cost = FLASK_COST[lv], have = coins(), maxed = cost == null, fire = atFire(), can = !maxed && fire && have >= cost;
  const pips = FLASK_COST.map((_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('');
  const label = maxed ? '더는 데워지지 않는다' : !fire ? '불이 없다' : have < cost ? '은화가 모자라다' : '데운다';
  return `<div class="inv-fl"><div class="inv-fl-l${INV.flash > 0 ? ' warm' : ''}">${flaskImg(lv)}<div class="inv-pips">${pips}</div><div class="sm-sub">${lv ? dnum('+' + lv, 2, 'gold') : '데우지 않음'}</div></div>
    <div class="inv-fl-r"><table class="inv-st">
      <tr><td>회복량</td><td>${dnum(potHeal(), 3)}${maxed ? '' : ` <span class="inv-arr">→</span> ${dnum(potHeal() + FLASK_STEP, 3, 'gold')}`}</td></tr>
      <tr><td>약병</td><td>${dnum(potMax(), 3)}${PROG.flask ? ` <span class="sm-dim">조각 ${dnum(PROG.flask, 2, 'dim')}</span>` : ''}</td></tr>
      <tr><td>은화</td><td>${dnum(have, 3, maxed || have >= cost ? 'white' : 'red')}${maxed ? '' : ` <span class="inv-arr">/</span> ${dnum(cost, 3, 'dim')}`}</td></tr></table>
      <p class="sm-dim">${maxed ? '약병은 더 뜨거워지지 않는다.' : fire ? '은화를 불에 녹여 약병을 감싼다. 데운 약병은 더 오래 따뜻하다.' : '은화는 화톳불 곁에서만 녹는다.'}</p>
      <button class="sm-item t-go inv-warm" data-a="warm" ${can ? '' : 'disabled'}>${label}</button></div></div>`;
}
function invFlaskBind(M) {
  const b = M.querySelector('[data-a=warm]'); if (!b) return;
  b.onclick = () => { const lv = PROG.flaskLv || 0, cost = FLASK_COST[lv];
    if (cost == null || !atFire() || coins() < cost) return;
    coinAdd(-cost); PROG.flaskLv = lv + 1; saveProg(); SND.play('fire'); INV.flash = 1; openInv(); INV.flash = 0; };
}

// ---- 설정: 한 번 눌러 고르는 칸(돌아가며 바꾸지 않게) ----
function openSettings(back) {
  const vol = PREF.sound ? (PREF.vol ?? 2) : 0, rows = [
    ['vol', '소리', ['끔', '작게', '보통', '크게'], vol],
    ['music', '음악', ['끔', '작게', '보통'], PREF.music ?? 2],
    ['btn', '버튼 크기', BTN_SIZES.map(b => b[1]), Math.max(0, BTN_SIZES.findIndex(b => b[0] === (PREF.btn || 0.9)))],
    ['low', '절전(30fps)', ['끔', '켬'], PREF.low ? 1 : 0]];
  menuOpen('panel', `<div class="sm-panel inv"><div class="inv-top"><span class="sm-cap">설정</span><button class="sm-x inv-x" data-a="back">닫기</button></div>
    <div class="sm-body inv-set">${rows.map(([k, t, opts, cur]) => `<div class="inv-row"><span>${t}</span><div class="inv-seg">${opts.map((o, i) => `<button class="${i === cur ? 'on' : ''}" data-k="${k}" data-v="${i}">${o}</button>`).join('')}</div></div>`).join('')}
      ${PC.on ? `<div class="inv-row inv-keys"><span>키보드</span><div class="sm-dim">왼손: 이동 WASD · 구르기 Space(또는 Shift) · 기술 Q E R · 궁극기 F · 회복약 C · 장비 Tab · 일시정지 Esc<br>오른손: 마우스 왼쪽 클릭 공격(문·화톳불 앞에선 들어가기, 적을 누르면 그 적을 노림) · 오른쪽 클릭 구르기</div></div>` : ''}
      <div class="inv-row"><span>버전</span><div class="sm-dim">v12.6 · 그림 ${FIG.stat.ok}장${FIG.stat.bad.length ? ' · 못 읽음 ' + FIG.stat.bad.length + '장' : ''} · 화질 ${Math.round(QUAL.k * 100)}%</div></div>
      <div class="inv-row inv-wipe"><span>기록</span><div class="inv-seg"><button data-a="wipe">처음부터 다시</button></div></div></div></div>`, M => {
    M.querySelector('[data-a=back]').onclick = () => back ? back() : menuClose();
    M.querySelector('[data-a=wipe]').onclick = () => openWipe(() => { mnKind = null; S.paused = false; openSettings(back); });
    M.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const k = b.dataset.k, v = +b.dataset.v;
      if (k === 'vol') { PREF.sound = v > 0; if (v) PREF.vol = v; SND.setVol(); if (!PREF.sound) SND.boss(false); }
      if (k === 'music') { PREF.music = v; MUS.setLevel(); }
      if (k === 'btn') PREF.btn = BTN_SIZES[v][0];
      if (k === 'low') PREF.low = !!v;
      savePref(); openSettings(back); });
  });
}

// ---- v8.3 처음부터 다시: 설정 맨 아래 → 한 번 더 묻는 창 → 저장을 모두 지우고 타이틀(직업 고르기)부터 ----
// 설정(소리·버튼 크기)은 남긴다. 게임 안의 '직업 초기화 티켓'(구상서 12절)과는 다른, 기록 전체 지우기다.
function wipeSave() {
  try { const ks = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('combat_') && k !== 'combat_pref_v1') ks.push(k); }
    ks.forEach(k => localStorage.removeItem(k)); } catch (e) {}
  try { location.reload(); } catch (e) {}
}
function openWipe(back) {
  menuOpen('panel', `<div class="sm-panel inv"><div class="inv-top"><span class="sm-cap">처음부터 다시</span></div>
    <div class="sm-body"><div class="sm-h">모든 기록을 지운다</div>
      <div class="sm-dim">직업·레벨·장비·기록·이름 조각·전직서·유물·기술 구성이 모두 사라진다. 되돌릴 수 없다.</div>
      <div class="sm-dim">소리와 버튼 크기 설정은 남는다. 지우면 직업 고르기부터 다시 시작한다.</div>
      <div class="inv-seg inv-wipe-q"><button data-a="no">그만둔다</button><button data-a="yes" class="inv-danger">지우고 다시 시작</button></div></div></div>`, M => {
    M.querySelector('[data-a=no]').onclick = () => back ? back() : menuClose();
    M.querySelector('[data-a=yes]').onclick = wipeSave;
  });
}

// ---- 기존 창 연결: 상태·가방·약병은 이 창의 탭으로, 일시정지는 짧게 ----
openBag = back => openInv('bag', back || null);
openFlask = back => openInv('flask', back || null);
openStatus = back => openInv('status', back || null);
togglePause = function () {
  if (!S || S.dead) return;
  if (mnKind === 'pause') return menuClose();
  if (S.paused) return;
  const again = () => { mnKind = null; S.paused = false; togglePause(); };
  const items = [['resume', '계속'], ['gear', '장비'], ['bag', '가방'], ['status', '상태'], ['set', '설정']];
  if (S.mode === 'dungeon') items.push(['leave', '야영지로']);
  menuOpen('pause', `<div class="sm-list"><div class="sm-cap">일시정지</div>${items.map(([a, t]) => `<button class="sm-item" data-a="${a}">${t}</button>`).join('')}</div>
    <div class="sm-side">${S.mode === 'dungeon' ? `<div class="sm-sub">${STAGE_INFO[S.stage].name} · ${S.room + 1}번째 방</div>` : '<div class="sm-sub">이름 없는 야영지</div>'}<div class="sm-dim">지닌 경험치 ${S.held || 0}${S.mode === 'dungeon' ? ' · 돌아가면 레벨로 바뀐다' : ''}</div></div>`, M => {
    M.querySelector('[data-a=resume]').onclick = menuClose;
    M.querySelector('[data-a=gear]').onclick = () => openInv('gear', again);
    M.querySelector('[data-a=bag]').onclick = () => openInv('bag', again);
    M.querySelector('[data-a=status]').onclick = () => openInv('status', again);
    M.querySelector('[data-a=set]').onclick = () => openSettings(again);
    const lv = M.querySelector('[data-a=leave]'); if (lv) lv.onclick = () => { bankXp(); SND.boss(false); menuClose(); reset('town'); };
  });
};

// v11.1 뒤에 읽힌 새 그림으로 창 뒤 배경을 다시 그린다(첫 화면이 옛 그림으로 남지 않게)
S.drawnPaused = false;
