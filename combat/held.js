// v12.5 낀 무기가 손에 보인다: 가방의 무기 그림을 캐릭터의 손·자세·앞뒤에 맞춰 그 자리에서 찍어, 던전 동작 한 벌을 새로 만든다.
// 몸을 그리는 코드는 tall.js(tools/fig에서 만듦). 다 만들 때까지는 앞서 쓰던 그림이 나온다.
'use strict';
const HELD = (() => {
  // 종류마다: as 쥐는 법, mi 좌우 뒤집기, g 쥐는 자리(120×120 그림 속), s 크기, r 돌림(없으면 as에 맞춤), ext 짧게 잘린 자루를 늘리는 길이, l 밝기
  const K = {
    sword: { as: 'sword', g: [23, 97], s: .45 }, axe: { as: 'axe', g: [46, 76], s: .6 }, dagger: { as: 'dagger', g: [25, 95], s: .34 }, claw: { as: 'dagger', g: [36, 84], s: .3 },
    shield: { as: 'shield', g: [62, 58], s: .5, r: 0 }, staff: { as: 'staff', g: [46, 76], s: .76 }, scythe: { as: 'scythe', g: [60, 84], s: .74 }, book: { as: 'book', g: [64, 66], s: .25, r: 0, l: 1.3 }, orb: { as: 'orb', g: [62, 102], s: .27, r: 0, l: 1.3 },
    bell: { as: 'dagger', g: [30, 90], s: .32 }, bow: { as: 'bow', g: [76, 62], s: .6, r: 2.356 }, xbow: { as: 'dagger', g: [42, 82], s: .42 } };
  const Q = { 심판관: { s: .5 }, '빛의 사수': { g: [82, 46], s: .62 }, 거인기사: { s: .62 }, 야만전사: { s: .62 }, 연금술사: { g: [22, 84], s: .74, ext: 22, mi: 1 }, 폭풍술사: { s: .78 }, 역병의사: { g: [18, 104], s: .5, ext: 34 }, 정령검사: { g: [42, 80], s: .5 }, 암흑신도: { s: .28 } };
  const band = (x0, y0, x1, y1, w, all) => { const l = Math.hypot(x1 - x0, y1 - y0); return (x, y) => Math.abs((x - x0) * (y1 - y0) - (y - y0) * (x1 - x0)) / l < (all || ((x - x0) * (x1 - x0) + (y - y0) * (y1 - y0)) / l < 42 ? w : w * .62); };
  const PX = new Map(); function px(o) { const k = gearKey(o); let p = PX.get(k); if (!p) { if (PX.size > 12) PX.clear(); const c = gearPic(o); p = { px: c.getContext('2d').getImageData(0, 0, c.width, c.height).data, n: c.width }; PX.set(k, p); } return p; }
  const spec = o => ({ ...K[o.k], ...(o.q ? Q[o.q] : 0), ...px(o) });
  // 지금 낀 것 → 두 손. 소환사는 지팡이를 늘 앞손에 든다(기술이 지팡이 끝에서 나간다)
  function now() {
    const m = PROG.job && gearAt('main'), s = PROG.job && gearAt('sub'); if (!m && !s) return null; const key = (m ? gearKey(m) : '') + '/' + (s ? gearKey(s) : ''); if (now.c && now.c.key === key) return now.c; const h = { key };
    if (m && m.q === '서리살수') { const p = spec(m); h.M = { ...p, g: [24, 94], s: .44, as: 'sword', cut: band(10, 108, 104, 16, 12, 1) }; h.O = { ...p, g: [94, 94], s: .44, as: 'sword', r: 2.356, cut: band(108, 108, 20, 16, 12) }; }
    else if (m && m.q === '빙벽기사') h.O = spec(m);   // 방패에 검이 꽂힌 그림: 방패는 팔에, 검은 직업의 얼음 검
    else if (PROG.job === 'summoner' && s && s.k === 'staff') { h.M = spec(s); if (m) h.O = spec(m); }
    else { if (m) h.M = spec(m); if (s) h.O = spec(s); }
    if (!h.O && m && m.k === 'book') h.O = { as: 'none' };   // 책을 두 권 들지 않게
    return now.c = h;
  }
  // ---- 던전 동작 한 벌 ----
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }, W = 1024; let cur = null, job = null;
  function build(id, held) {
    const J = { id, key: id + held.key, L: [], c: [], frames: {} }; for (const [k, n] of TALL.clips(id)) for (const b of ['', 'b']) for (let i = 0; i < n; i++) J.L.push([k, b, i]); job = J; let n = 0, x = 0, y = 0, rh = 0; let [cv, g] = mk(W, 1024); const D = FIGDATA.F[id];
    const step = () => { if (job !== J) return; const t0 = performance.now();
      while (n < J.L.length && performance.now() - t0 < 5) { const [k, b, i] = J.L[n++], q = TALL.cell(id, !!b, k, i, held); if (!q) continue; if (x + q.w + 1 > W) { x = 0; y += rh + 1; rh = 0; } if (y + q.h > cv.height) { const [c2, g2] = mk(W, cv.height + 512); g2.drawImage(cv, 0, 0); cv.width = 0; cv = c2; g = g2; }
        g.putImageData(new ImageData(q.d, q.W, q.d.length / q.W / 4), x - q.x0, y - q.y0, q.x0, q.y0, q.w, q.h); const F = D.frames[k + b], o = D.c[F[Math.min(i, F.length - 1)]]; (J.frames[k + b] = J.frames[k + b] || [])[i] = J.c.length; J.c.push([x, y, q.w, q.h, q.ox, q.oy, ...o.slice(6, 12), ...(q.tip || [null, null]), o[4], o[5]]); x += q.w + 1; rh = Math.max(rh, q.h); }
      if (n < J.L.length) return setTimeout(step, 9);
      const [c2, g2] = mk(W, y + rh + 1); g2.drawImage(cv, 0, 0); cv.width = 0; const f = { ok: true, id, key: J.key, raw: c2, d: { ...D, c: J.c, frames: J.frames }, clips: FIGDATA.T[D.clips] || {}, img: FIG.lit(c2, id), get glow() { const b = FIG.load(id); return b.glow; }, get hal() { return FIG.load(id).hal; } };
      cur = f; job = null; const q = S && S.p && FIG.of(S.p); if (q) q.f = null; if (S) S.drawnPaused = false; };
    setTimeout(step, 0);
  }
  function fig() { if (typeof TALL === 'undefined' || !PROG.job) return null; const id = FIG.heroId(), h = FIGDATA.F[id] && now(); if (!h) return null; const key = id + h.key; if (!(cur && cur.key === key) && !(job && job.key === key)) build(id, h); return cur && cur.id === id ? cur : null; }
  return { now, fig, get busy() { return !!job; } };
})();
