// v5.1 HUD: 배경과 같은 도트(1도트 = 화면 3px)로 그린다. 쇠·청동·돌 색은 pixel.js 쪽 톤에 맞춤
'use strict';
const HUD = (() => {
  const U = 3;   // 도트 한 칸(CSS px) — 바닥 타일 16도트 × 3 = 48과 같다
  const BRZ = ['#140d07', '#33230f', '#5e421f', '#8c6a34', '#bf9a58', '#e6cd90'];
  const IRN = ['#070605', '#151311', '#24211d', '#38342e', '#57514a', '#7d766c'];
  const STN = ['#0e0c0b', '#151210', '#1c1815', '#24201b', '#2d2822'];
  const snap = v => Math.round(v / U) * U;
  const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const cache = new Map();
  const memo = (k, f) => { let c = cache.get(k); if (!c) { c = f(); cache.set(k, c); } return c; };
  const blit = (g, c, x, y, s = U) => { const o = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; g.drawImage(c, snap(x - c.width * s / 2), snap(y - c.height * s / 2), c.width * s, c.height * s); g.imageSmoothingEnabled = o; };

  // 벡터로 그린 것을 도트로: 반투명은 버리고, 색은 몇 단계로 묶고, 왼쪽 위 빛·오른쪽 아래 그늘·검은 외곽선
  function pixelize(w, h, draw, o = {}) {
    const c = mk(w, h), x = c.getContext('2d'); draw(x, w, h);
    const im = x.getImageData(0, 0, w, h), d = im.data, on = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) on[i] = d[i * 4 + 3] >= (o.cut || 110) ? 1 : 0;
    const F = (i, j) => i >= 0 && j >= 0 && i < w && j < h && on[j * w + i];
    const out = new Uint8ClampedArray(d.length);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = j * w + i, p = k * 4;
      if (on[k]) { let m = 1; if (o.bevel !== false) { if (!F(i - 1, j) || !F(i, j - 1)) m = 1.3; else if (!F(i + 1, j) || !F(i, j + 1)) m = 0.62; }
        for (let q = 0; q < 3; q++) out[p + q] = Math.min(255, Math.round(d[p + q] * m / 20) * 20); out[p + 3] = 255; }
      else if (o.outline !== false && (F(i - 1, j) || F(i + 1, j) || F(i, j - 1) || F(i, j + 1))) { out[p] = 8; out[p + 1] = 6; out[p + 2] = 5; out[p + 3] = 235; } }
    x.putImageData(new ImageData(out, w, h), 0, 0); return c;
  }

  // ---------- 둥근 버튼: 청동 테두리 + 리벳 + 오목한 돌 바닥 ----------
  function discSprite(D, gold) {
    return memo('disc' + D + gold, () => {
      const c = mk(D, D), x = c.getContext('2d'), R = D / 2, cx = (D - 1) / 2;
      for (let j = 0; j < D; j++) for (let i = 0; i < D; i++) {
        const dx = i - cx, dy = j - cx, d = Math.hypot(dx, dy); if (d > R - 0.2) continue;
        const L = -(dx + dy) / (R * 1.414), n = hash(i, j) - 0.5; let col;
        if (d > R - 1.2) col = '#050404';
        else if (d > R - 2.2) col = BRZ[Math.max(1, Math.min(5, Math.round(3 + (gold ? 0.6 : 0) + L * 1.8)))];
        else if (d > R - 3.2) col = BRZ[Math.max(0, Math.min(4, Math.round(2 + (gold ? 0.4 : 0) + L * 1.3)))];
        else if (d > R - 4.2) col = L > -0.1 ? '#060505' : IRN[2];
        else col = STN[Math.max(0, Math.min(4, Math.round(2 - L * 1.2 + n * 1.3 + (d < R * 0.4 ? -0.3 : 0))))];
        x.fillStyle = col; x.fillRect(i, j, 1, 1);
      }
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 - Math.PI / 2, i = Math.round(cx + Math.cos(a) * (R - 2.2)), j = Math.round(cx + Math.sin(a) * (R - 2.2));
        x.fillStyle = BRZ[5]; x.fillRect(i, j, 1, 1); x.fillStyle = BRZ[1]; x.fillRect(i + 1, j + 1, 1, 1); }
      return c;
    });
  }
  const dOf = r => { const D = Math.round(r * 2 / U); return D % 2 ? D : D + 1; };
  function disc(g, x, y, r, ready, gold) {
    g.globalAlpha = ready ? 0.92 : 0.62; blit(g, discSprite(dOf(r), gold), x, y); g.globalAlpha = 1;
  }

  // ---------- 그림 아이콘(도트) ----------
  const ICON = {
    attack: (x, N) => { x.translate(N / 2, N / 2); x.rotate(-Math.PI / 4);
      x.fillStyle = '#cfcac0'; x.beginPath(); x.moveTo(0, -N * 0.47); x.lineTo(N * 0.09, -N * 0.36); x.lineTo(N * 0.09, N * 0.14); x.lineTo(-N * 0.09, N * 0.14); x.lineTo(-N * 0.09, -N * 0.36); x.closePath(); x.fill();
      x.fillStyle = '#8f8a82'; x.fillRect(0, -N * 0.36, N * 0.09, N * 0.5);
      x.fillStyle = '#c9a564'; x.fillRect(-N * 0.25, N * 0.13, N * 0.5, N * 0.09);
      x.fillStyle = '#5a3a20'; x.fillRect(-N * 0.06, N * 0.22, N * 0.12, N * 0.17);
      x.fillStyle = '#c9a564'; x.fillRect(-N * 0.08, N * 0.38, N * 0.16, N * 0.09); },
    dodge: (x, N) => {   // 겹친 화살촉 두 개 + 꼬리 선: 빠르게 몸을 던진다
      const v = (ox, col) => { x.fillStyle = col; x.beginPath(); x.moveTo(ox, N * 0.2); x.lineTo(ox + N * 0.3, N * 0.5); x.lineTo(ox, N * 0.8); x.lineTo(ox - N * 0.14, N * 0.8); x.lineTo(ox + N * 0.15, N * 0.5); x.lineTo(ox - N * 0.14, N * 0.2); x.closePath(); x.fill(); };
      v(N * 0.36, '#8f8a82'); v(N * 0.6, '#d8d2c6');
      x.fillStyle = '#6e6a62'; x.fillRect(N * 0.06, N * 0.42, N * 0.2, N * 0.08); x.fillRect(N * 0.12, N * 0.56, N * 0.16, N * 0.08); },
    potion: (x, N) => { const c = N / 2, body = () => { x.beginPath(); x.moveTo(c - N * 0.1, N * 0.24); x.lineTo(c + N * 0.1, N * 0.24); x.lineTo(c + N * 0.1, N * 0.38);
        x.quadraticCurveTo(c + N * 0.36, N * 0.45, c + N * 0.33, N * 0.66); x.quadraticCurveTo(c + N * 0.28, N * 0.88, c, N * 0.88); x.quadraticCurveTo(c - N * 0.28, N * 0.88, c - N * 0.33, N * 0.66);
        x.quadraticCurveTo(c - N * 0.36, N * 0.45, c - N * 0.1, N * 0.38); x.closePath(); };
      body(); x.fillStyle = '#3a3e46'; x.fill(); x.save(); body(); x.clip();
      x.fillStyle = '#c7741e'; x.fillRect(0, N * 0.52, N, N); x.fillStyle = '#f0b54a'; x.fillRect(0, N * 0.52, N, N * 0.08); x.fillStyle = '#ffe39a'; x.fillRect(c - N * 0.2, N * 0.62, N * 0.07, N * 0.12); x.restore();
      x.fillStyle = '#7a5030'; x.fillRect(c - N * 0.12, N * 0.12, N * 0.24, N * 0.13); },
    ult: (x, N) => { const c = N / 2;
      x.fillStyle = '#c9a564'; x.beginPath(); x.moveTo(c - N * 0.38, N * 0.72); x.lineTo(c - N * 0.42, N * 0.3); x.lineTo(c - N * 0.2, N * 0.5); x.lineTo(c, N * 0.18); x.lineTo(c + N * 0.2, N * 0.5); x.lineTo(c + N * 0.42, N * 0.3); x.lineTo(c + N * 0.38, N * 0.72); x.closePath(); x.fill();
      x.fillStyle = '#7a5a2a'; x.fillRect(c - N * 0.38, N * 0.64, N * 0.76, N * 0.08);
      x.fillStyle = '#b8262a'; x.fillRect(c - N * 0.05, N * 0.48, N * 0.1, N * 0.1);
      x.fillStyle = '#140d07'; x.fillRect(c + N * 0.12, N * 0.3, N * 0.05, N * 0.22); x.fillRect(c + N * 0.08, N * 0.5, N * 0.05, N * 0.14); },
  };
  const iconSprite = (id, N) => memo('ic' + id + N, () => pixelize(N, N, (x) => ICON[id](x, N)));
  function glyph(g, id, x, y, r, ready, extra) {
    if (!ICON[id]) return;
    const N = Math.max(11, Math.round(r * (id === 'potion' ? 1.35 : 1.05) / U)); g.globalAlpha = ready ? 1 : 0.38; blit(g, iconSprite(id, N), x, y); g.globalAlpha = 1;
    if (id === 'potion') { const s = String(extra); g.font = `${Math.round(r * 0.42)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#050404'; g.fillText(s, x + r * 0.5 + 1, y + r * 0.5 + 1); g.fillStyle = ready ? '#f0c878' : 'rgba(150,120,80,0.7)'; g.fillText(s, x + r * 0.5, y + r * 0.5); g.textBaseline = 'alphabetic'; }
  }
  // 기술 룬: 기존 룬 그림을 도트 크기로 줄여 다시 키운다(배경 도트와 같은 굵기)
  function skill(g, x, y, r, shape, els, ready) {
    const N = Math.max(11, Math.round(r * 1.45 / U)), key = 'sk' + shape + els.join() + N;
    const c = memo(key, () => pixelize(N, N, (q) => { q.imageSmoothingEnabled = true; const big = mk(N * 4, N * 4); ART.skillIcon(big.getContext('2d'), N * 2, N * 2, N * 4, shape, els); q.drawImage(big, 0, 0, N, N); }, { bevel: false, outline: false, cut: 90 }));
    g.globalAlpha = ready ? 1 : 0.38; blit(g, c, x, y); g.globalAlpha = 1;
  }

  // ---------- 쿨타임: 도트로 덮는 부채꼴 + 금빛 경계 + 남은 초 ----------
  const coolC = mk(64, 64), coolX = coolC.getContext('2d');
  function cool(g, x, y, r, frac, left) {
    const D = dOf(r) - 6, R = D / 2, cx = (D - 1) / 2, a1 = (1 - frac) * Math.PI * 2;
    coolC.width = D; coolC.height = D; const im = coolX.createImageData(D, D), d = im.data;
    for (let j = 0; j < D; j++) for (let i = 0; i < D; i++) { const dx = i - cx, dy = j - cx; if (Math.hypot(dx, dy) > R) continue;
      let a = Math.atan2(dy, dx) + Math.PI / 2; if (a < 0) a += Math.PI * 2; if (a < a1) continue;
      const p = (j * D + i) * 4, edge = a - a1 < 0.16 && Math.hypot(dx, dy) > 1;
      if (edge) { d[p] = 230; d[p + 1] = 196; d[p + 2] = 120; d[p + 3] = 230; } else { d[p + 3] = 165; } }
    coolX.putImageData(im, 0, 0); blit(g, coolC, x, y);
    g.font = `${Math.round(r * 0.5)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; const s = left < 1 ? left.toFixed(1) : String(Math.ceil(left));
    g.fillStyle = '#050404'; g.fillText(s, x + 1.5, y + 2.5); g.fillStyle = 'rgba(240,232,214,0.95)'; g.fillText(s, x, y + 1); g.textBaseline = 'alphabetic';
  }
  function readyGlow(g, x, y, r, t) {   // 궁극기가 찼을 때: 테두리 바깥에 도는 금빛 도트
    const R = dOf(r) * U / 2 + U * 1.5, n = Math.round(R * 2 * Math.PI / (U * 3)), k = 0.5 + 0.5 * Math.sin(t * 2.4);
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + t * 0.6, w = 0.5 + 0.5 * Math.sin(a * 3 - t * 4);
      g.fillStyle = `rgba(230,180,90,${(0.15 + 0.5 * w) * (0.5 + 0.5 * k)})`; g.fillRect(snap(x + Math.cos(a) * R) - 1, snap(y + Math.sin(a) * R) - 1, U, U); }
    g.globalCompositeOperation = 'source-over';
  }

  // ---------- 막대 ----------
  // 쇠 틀(위·왼쪽 밝게, 아래·오른쪽 어둡게) + 홈 + 채움(밝은 줄·가운데·어두운 줄)
  function bar(g, X, Y, w, h, parts, ticks, bronze) {
    const r = (x, y, ww, hh, c) => { g.fillStyle = c; g.fillRect(X + x * U, Y + y * U, ww * U, hh * U); };
    const E = bronze ? BRZ : IRN;
    r(-2, -2, w + 4, h + 4, '#050404');
    r(-1, -1, w + 2, 1, E[4]); r(-1, -1, 1, h + 2, E[3]); r(-1, h, w + 2, 1, E[1]); r(w, -1, 1, h + 2, E[1]);
    r(0, 0, w, h, IRN[0]);
    for (const P of parts) { const fw = Math.round(w * Math.max(0, Math.min(1, P.f))); if (fw <= 0) continue;
      r(0, 0, fw, h, P.c[1]); r(0, 0, fw, 1, P.c[0]); if (h > 2) r(0, h - 1, fw, 1, P.c[2]); r(fw - 1, 0, 1, h, P.c[0]); }
    if (ticks) for (let i = 1; i < ticks; i++) r(Math.round(w * i / ticks), 0, 1, h, '#050404');
  }
  const HP = ['#d8463c', '#9c1e22', '#560b0e'], LAG = ['#e8cf94', '#b08a4a', '#6b4c24'], ST = ['#7fd09a', '#3f9a62', '#1d5232'], STT = ['#8a9468', '#56603e', '#2c331f'];
  function crest(g, x, y, low, t) {   // 막대 왼쪽 문장: 청동 마름모 안 붉은 돌(체력이 낮으면 맥박)
    const c = memo('crest' + low, () => pixelize(13, 15, (q) => {
      q.fillStyle = BRZ[3]; q.beginPath(); q.moveTo(6.5, 0.5); q.lineTo(12.5, 7.5); q.lineTo(6.5, 14.5); q.lineTo(0.5, 7.5); q.closePath(); q.fill();
      q.fillStyle = BRZ[1]; q.beginPath(); q.moveTo(6.5, 3); q.lineTo(10, 7.5); q.lineTo(6.5, 12); q.lineTo(3, 7.5); q.closePath(); q.fill();
      q.fillStyle = low ? '#c42a28' : '#7a161a'; q.beginPath(); q.moveTo(6.5, 4.2); q.lineTo(9, 7.5); q.lineTo(6.5, 10.8); q.lineTo(4, 7.5); q.closePath(); q.fill();
      q.fillStyle = '#f0a090'; q.fillRect(5.6, 5.6, 1, 1); }));
    blit(g, c, x, y);
    if (low) { g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,60,40,${0.12 + 0.12 * Math.sin(t * 6)})`; g.fillRect(snap(x) - 6, snap(y) - 6, 12, 12); g.globalCompositeOperation = 'source-over'; }
  }
  function bars(g, p, stam, stamMax, held, dungeon) {
    const X = 39, low = p.hp / p.maxHp < 0.3, t = performance.now() / 1000;
    const hw = Math.round(Math.min(230, 120 + p.maxHp * 0.7) / U), sw = Math.round(Math.min(200, 40 + stamMax * 34) / U);
    bar(g, X, 15, hw, 3, [{ f: p.lag / p.maxHp, c: LAG }, { f: p.hp / p.maxHp, c: HP }]);
    if (low) { g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,50,30,${0.1 + 0.1 * Math.sin(t * 6)})`; g.fillRect(X, 15, hw * U * Math.max(0, p.hp) / p.maxHp, 3 * U); g.globalCompositeOperation = 'source-over'; }
    bar(g, X, 33, sw, 2, [{ f: Math.max(0, stam) / stamMax, c: p.winded > 0 ? STT : ST }], stamMax);
    crest(g, 21, 27, low, t);
    if (dungeon) {   // 지닌 경험치(새기기 전)
      const c = memo('soul', () => pixelize(7, 7, (q) => { q.fillStyle = '#e8d6a6'; q.beginPath(); q.moveTo(3.5, 0.5); q.lineTo(6.5, 3.5); q.lineTo(3.5, 6.5); q.lineTo(0.5, 3.5); q.closePath(); q.fill(); q.fillStyle = '#fff6dc'; q.fillRect(3, 2, 1, 1); }));
      g.globalAlpha = held ? 1 : 0.45; blit(g, c, X + 6, 55); g.globalAlpha = 1;
      g.font = '13px ' + FONT; g.textAlign = 'left'; g.textBaseline = 'middle';
      g.fillStyle = '#050404'; g.fillText(String(held), X + 20, 57); g.fillStyle = held ? '#e8d6a6' : 'rgba(170,160,140,0.55)'; g.fillText(String(held), X + 19, 56); g.textBaseline = 'alphabetic'; }
  }
  function pause(g, b) {
    const c = memo('pause', () => { const s = mk(9, 9), q = s.getContext('2d'), f = (x, y, w, h, col) => { q.fillStyle = col; q.fillRect(x, y, w, h); };
      f(0, 0, 9, 9, '#050404'); f(1, 1, 7, 1, IRN[4]); f(1, 1, 1, 7, IRN[3]); f(1, 7, 7, 1, IRN[1]); f(7, 1, 1, 7, IRN[1]); f(2, 2, 5, 5, STN[2]);
      f(3, 3, 1, 3, '#d8d0c0'); f(5, 3, 1, 3, '#d8d0c0'); return s; });
    g.globalAlpha = 0.9; blit(g, c, b.x, b.y); g.globalAlpha = 1;
  }
  function place(g, x, y, text) {   // 장소 이름 + 아래 도트 선(오른쪽으로 갈수록 진함)
    g.font = '12px ' + FONT; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillStyle = '#050404'; g.fillText(text, x + 1, y + 1); g.fillStyle = 'rgba(214,200,170,0.7)'; g.fillText(text, x, y); g.textBaseline = 'alphabetic';
    const w = g.measureText(text).width; for (let i = 0; i < w; i += U * 2) { g.fillStyle = `rgba(160,126,72,${0.7 * i / w})`; g.fillRect(snap(x - w + i), snap(y + 9), U, U); }
  }
  function boss(g, w, h, b) {   // 보스 체력: 청동 틀의 넓은 막대, 양끝 청동 마름모, 이름은 왼쪽 위
    const L = snap(Math.max(w * 0.34, 282)), bw = Math.round(Math.max(200, Math.min(480, w - L - 190)) / U), y = 30;
    if (b.flash > 0) b.lagHold = 0.6; b.lagHold = (b.lagHold || 0) - 1 / 60; if (b.lagHold <= 0) b.lag = Math.max(b.hp, (b.lag ?? b.hp) - b.maxHp * 0.006); else b.lag = Math.max(b.lag ?? b.hp, b.hp);
    bar(g, L, y, bw, 2, [{ f: b.lag / b.maxHp, c: LAG }, { f: b.hp / b.maxHp, c: b.invuln > 0 ? ['#9a9a9a', '#5a5a5a', '#2a2a2a'] : HP }], 0, true);
    const cap = memo('bcap', () => pixelize(7, 9, (q) => { q.fillStyle = BRZ[4]; q.beginPath(); q.moveTo(3.5, 0.5); q.lineTo(6.5, 4.5); q.lineTo(3.5, 8.5); q.lineTo(0.5, 4.5); q.closePath(); q.fill(); q.fillStyle = BRZ[1]; q.fillRect(3, 3, 1, 3); }));
    blit(g, cap, L - U * 4, y + U); blit(g, cap, L + (bw + 4) * U, y + U);
    g.font = '14px ' + FONT; g.textAlign = 'left'; g.fillStyle = '#050404'; g.fillText(BOSSES[b.stage || 1].name, L + 1, y - 9);
    g.fillStyle = 'rgba(232,222,200,0.95)'; g.fillText(BOSSES[b.stage || 1].name, L, y - 10);
  }
  return { bars, disc, glyph, skill, cool, readyGlow, pause, place, boss, pixelize };
})();
