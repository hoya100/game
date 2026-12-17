// v5.4 HUD: v5.2의 배치·양식(은 레일 막대, 매듭, 원형 문장)을 단순하게 줄여 바닥과 같은 도트(1도트 = 3px)로
'use strict';
const HUD = (() => {
  const U = 3;   // 도트 한 칸(CSS px) — 바닥 타일 16도트 × 3 = 48과 같다
  const BRZ = ['#140d07', '#33230f', '#5e421f', '#8c6a34', '#bf9a58', '#e6cd90'];
  const IRN = ['#070605', '#151311', '#24211d', '#38342e', '#57514a', '#7d766c'];
  const SLV = ['#08090b', '#1b1d22', '#30333a', '#4a4e56', '#6d727b', '#959aa3'];   // v5.5 더 어둡게
  const STN = ['#080707', '#0d0b0a', '#121010', '#181513', '#1f1b18'];
  const snap = v => Math.round(v / U) * U;
  const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const cache = new Map();
  const memo = (k, f) => { let c = cache.get(k); if (!c) { c = f(); cache.set(k, c); } return c; };
  const shade = c => memo(c, () => { const k = mk(c.width, c.height), q = k.getContext('2d'); q.drawImage(c, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#000'; q.fillRect(0, 0, c.width, c.height); return k; });
  const sblit = (g, c, x, y) => { const a = g.globalAlpha; g.globalAlpha = a * 0.6; blit(g, shade(c), x + U, y + U); g.globalAlpha = a; blit(g, c, x, y); };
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
        else if (d > R - 2.2) col = SLV[Math.max(1, Math.min(5, Math.round(3 + L * 1.8)))];
        else if (d > R - 3.2) col = gold ? BRZ[Math.max(1, Math.min(4, Math.round(3 + L * 1.3)))] : SLV[Math.max(0, Math.min(4, Math.round(2 + L * 1.3)))];
        else if (d > R - 4.2) col = L > -0.1 ? '#060505' : IRN[2];
        else col = STN[Math.max(0, Math.min(4, Math.round(2 - L * 1.2 + n * 1.3 + (d < R * 0.4 ? -0.3 : 0))))];
        x.fillStyle = col; x.fillRect(i, j, 1, 1);
      }
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 - Math.PI / 2, i = Math.round(cx + Math.cos(a) * (R - 2.2)), j = Math.round(cx + Math.sin(a) * (R - 2.2));
        x.fillStyle = SLV[5]; x.fillRect(i, j, 1, 1); x.fillStyle = SLV[1]; x.fillRect(i + 1, j + 1, 1, 1); }
      return c;
    });
  }
  const dOf = r => { const D = Math.round(r * 2 / U); return D % 2 ? D : D + 1; };
  function disc(g, x, y, r, ready, gold) {
    const sh = g.createRadialGradient(x + 3, y + 5, r * 0.6, x + 3, y + 5, r * 1.45); sh.addColorStop(0, 'rgba(0,0,0,0.55)'); sh.addColorStop(1, 'rgba(0,0,0,0)');   // 바닥에 번지는 그림자
    g.fillStyle = sh; g.beginPath(); g.arc(x + 3, y + 5, r * 1.45, 0, 7); g.fill();
    g.globalAlpha = (ready ? 0.95 : 0.7) * HUD_A; sblit(g, discSprite(dOf(r), gold), x, y); g.globalAlpha = HUD_A;
  }

  // ---------- 그림 아이콘(도트) ----------
  const ICON = {
    attack: (x, N) => { x.translate(N / 2, N / 2); x.rotate(-Math.PI / 4);
      x.fillStyle = '#a19c93'; x.beginPath(); x.moveTo(0, -N * 0.47); x.lineTo(N * 0.09, -N * 0.36); x.lineTo(N * 0.09, N * 0.14); x.lineTo(-N * 0.09, N * 0.14); x.lineTo(-N * 0.09, -N * 0.36); x.closePath(); x.fill();
      x.fillStyle = '#8f8a82'; x.fillRect(0, -N * 0.36, N * 0.09, N * 0.5);
      x.fillStyle = '#9a7c46'; x.fillRect(-N * 0.25, N * 0.13, N * 0.5, N * 0.09);
      x.fillStyle = '#5a3a20'; x.fillRect(-N * 0.06, N * 0.22, N * 0.12, N * 0.17);
      x.fillStyle = '#9a7c46'; x.fillRect(-N * 0.08, N * 0.38, N * 0.16, N * 0.09); },
    // v8.3 기본 공격 버튼도 직업을 따른다(마법사에게 칼 그림이 보여 검사처럼 느껴지던 것)
    attack_mage: (x, N) => { x.translate(N / 2, N / 2); x.rotate(Math.PI / 4);   // 지팡이 + 끝의 마력 구슬
      x.fillStyle = '#5a3a20'; x.fillRect(-N * 0.05, -N * 0.22, N * 0.1, N * 0.66);
      x.fillStyle = '#7a5030'; x.fillRect(-N * 0.05, -N * 0.22, N * 0.04, N * 0.66);
      x.fillStyle = '#9a7c46'; x.fillRect(-N * 0.12, -N * 0.26, N * 0.24, N * 0.07);
      x.fillStyle = '#6a5ad0'; x.beginPath(); x.arc(0, -N * 0.36, N * 0.13, 0, 7); x.fill();
      x.fillStyle = '#b8adff'; x.beginPath(); x.arc(-N * 0.04, -N * 0.4, N * 0.05, 0, 7); x.fill(); },
    attack_rogue: (x, N) => { x.translate(N / 2, N / 2); x.rotate(-Math.PI / 4);   // 짧은 단검
      x.fillStyle = '#a19c93'; x.beginPath(); x.moveTo(0, -N * 0.34); x.lineTo(N * 0.08, -N * 0.24); x.lineTo(N * 0.08, N * 0.08); x.lineTo(-N * 0.08, N * 0.08); x.lineTo(-N * 0.08, -N * 0.24); x.closePath(); x.fill();
      x.fillStyle = '#8f8a82'; x.fillRect(0, -N * 0.24, N * 0.08, N * 0.32);
      x.fillStyle = '#6e6a62'; x.fillRect(-N * 0.17, N * 0.07, N * 0.34, N * 0.07);
      x.fillStyle = '#3a2a20'; x.fillRect(-N * 0.05, N * 0.14, N * 0.1, N * 0.22); },
    attack_summoner: (x, N) => { const c = N / 2;   // 정령 화살: 빛나는 깃털 화살촉
      x.fillStyle = '#9a7c46'; x.fillRect(c - N * 0.36, c - N * 0.03, N * 0.5, N * 0.06);
      x.fillStyle = '#d070a8'; x.beginPath(); x.moveTo(c + N * 0.4, c); x.lineTo(c + N * 0.14, c - N * 0.14); x.lineTo(c + N * 0.14, c + N * 0.14); x.closePath(); x.fill();
      x.fillStyle = '#ffb0dc'; x.fillRect(c + N * 0.16, c - N * 0.03, N * 0.1, N * 0.06);
      x.fillStyle = '#8f8a82'; x.beginPath(); x.moveTo(c - N * 0.36, c); x.lineTo(c - N * 0.46, c - N * 0.14); x.lineTo(c - N * 0.28, c); x.lineTo(c - N * 0.46, c + N * 0.14); x.closePath(); x.fill(); },
    dodge: (x, N) => {   // 겹친 화살촉 두 개 + 꼬리 선: 빠르게 몸을 던진다
      const v = (ox, col) => { x.fillStyle = col; x.beginPath(); x.moveTo(ox, N * 0.2); x.lineTo(ox + N * 0.3, N * 0.5); x.lineTo(ox, N * 0.8); x.lineTo(ox - N * 0.14, N * 0.8); x.lineTo(ox + N * 0.15, N * 0.5); x.lineTo(ox - N * 0.14, N * 0.2); x.closePath(); x.fill(); };
      v(N * 0.36, '#8f8a82'); v(N * 0.6, '#aaa49a');
      x.fillStyle = '#6e6a62'; x.fillRect(N * 0.06, N * 0.42, N * 0.2, N * 0.08); x.fillRect(N * 0.12, N * 0.56, N * 0.16, N * 0.08); },
    potion: (x, N) => { const c = N / 2, body = () => { x.beginPath(); x.moveTo(c - N * 0.1, N * 0.24); x.lineTo(c + N * 0.1, N * 0.24); x.lineTo(c + N * 0.1, N * 0.38);
        x.quadraticCurveTo(c + N * 0.36, N * 0.45, c + N * 0.33, N * 0.66); x.quadraticCurveTo(c + N * 0.28, N * 0.88, c, N * 0.88); x.quadraticCurveTo(c - N * 0.28, N * 0.88, c - N * 0.33, N * 0.66);
        x.quadraticCurveTo(c - N * 0.36, N * 0.45, c - N * 0.1, N * 0.38); x.closePath(); };
      body(); x.fillStyle = '#3a3e46'; x.fill(); x.save(); body(); x.clip();
      x.fillStyle = '#c7741e'; x.fillRect(0, N * 0.52, N, N); x.fillStyle = '#c88a34'; x.fillRect(0, N * 0.52, N, N * 0.08); x.fillStyle = '#d8b06a'; x.fillRect(c - N * 0.2, N * 0.62, N * 0.07, N * 0.12); x.restore();
      x.fillStyle = '#7a5030'; x.fillRect(c - N * 0.12, N * 0.12, N * 0.24, N * 0.13); },
    ult: (x, N) => { const c = N / 2;
      x.fillStyle = '#9a7c46'; x.beginPath(); x.moveTo(c - N * 0.38, N * 0.72); x.lineTo(c - N * 0.42, N * 0.3); x.lineTo(c - N * 0.2, N * 0.5); x.lineTo(c, N * 0.18); x.lineTo(c + N * 0.2, N * 0.5); x.lineTo(c + N * 0.42, N * 0.3); x.lineTo(c + N * 0.38, N * 0.72); x.closePath(); x.fill();
      x.fillStyle = '#7a5a2a'; x.fillRect(c - N * 0.38, N * 0.64, N * 0.76, N * 0.08);
      x.fillStyle = '#b8262a'; x.fillRect(c - N * 0.05, N * 0.48, N * 0.1, N * 0.1);
      x.fillStyle = '#140d07'; x.fillRect(c + N * 0.12, N * 0.3, N * 0.05, N * 0.22); x.fillRect(c + N * 0.08, N * 0.5, N * 0.05, N * 0.14); },
  };
  const iconSprite = (id, N) => memo('ic' + id + N, () => pixelize(N, N, (x) => ICON[id](x, N)));
  function glyph(g, id, x, y, r, ready, extra) {
    if (id === 'attack' && typeof PROG !== 'undefined' && ICON['attack_' + PROG.job]) id = 'attack_' + PROG.job;
    if (!ICON[id]) return;
    const N = Math.max(11, Math.round(r * (id === 'potion' ? 1.35 : 1.05) / U)); g.globalAlpha = (ready ? 0.9 : 0.32) * HUD_A; sblit(g, iconSprite(id, N), x, y); g.globalAlpha = HUD_A;
    if (id === 'potion') num(g, String(extra), x + r * 0.55, y + r * 0.55, r >= 30 ? 3 : 2, ready ? 'gold' : 'dim');   // 회복약 개수: 도트 숫자
  }
  // 기술 룬(v7.3: 이전 모양·색 그대로, 조금 크게 + 사방 검은 외곽선 + 더 밝게). 성질 빛 번짐 + 위쪽 밝은 줄
  function runeSprite(shape, els, N) {
    return memo('rn' + shape + els.join() + N, () => {
      const k = shape.startsWith('J:') ? shape.slice(2) : shape, strokes = ART.RUNES[k] || ART.RUNES.rune;
      const magic = els[0] && els[0] !== 'none' && ELEMENTS[els[0]], col = magic ? ELEMENTS[els[0]].color : '#e4dccb';
      const c = mk(N, N), q = c.getContext('2d'), on = new Set(), C = (N - 1) / 2, R = (N - 1) * 0.36;
      const put = (x, y) => on.add(x + ',' + y);
      for (const st of strokes) for (let i = 1; i < st.length; i++) {   // 브레젠험 선
        let x0 = Math.round(C + st[i - 1][0] * R), y0 = Math.round(C + st[i - 1][1] * R); const x1 = Math.round(C + st[i][0] * R), y1 = Math.round(C + st[i][1] * R);
        const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
        for (;;) { put(x0, y0); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } } }
      const has = (i, j) => on.has(i + ',' + j), near = (i, j, r) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (has(i + dx, j + dy)) return true; return false; };
      if (magic) { q.fillStyle = col; q.globalAlpha = 0.3;   // 성질 빛 번짐(외곽선 바깥 한 칸)
        for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (!near(i, j, 1) && near(i, j, 2)) q.fillRect(i, j, 1, 1);
        q.globalAlpha = 1; }
      q.fillStyle = '#050405';   // 검은 외곽선(사방 한 칸)
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (!has(i, j) && near(i, j, 1)) q.fillRect(i, j, 1, 1);
      const hi = magic ? '#ffffff' : '#fffaf0';
      for (const p of on) { const [i, j] = p.split(',').map(Number); q.fillStyle = (!has(i, j - 1) && !has(i, j + 1) && !has(i - 1, j - 1) && has(i - 1, j) && has(i + 1, j)) ? hi : col; q.fillRect(i, j, 1, 1); }   // 가로획 위만 밝게
      return c; });
  }
  function skill(g, x, y, r, shape, els, ready) {
    const N = Math.max(11, Math.round(r * 1.25 / U)) | 1;
    g.globalAlpha = (ready ? 1 : 0.5) * HUD_A; blit(g, runeSprite(shape, els, N), x, y); g.globalAlpha = HUD_A;
    if (els.length > 1) els.forEach((k, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / els.length; g.fillStyle = ELEMENTS[k].color; g.fillRect(snap(x + Math.cos(a) * r * 0.62) - 1, snap(y + Math.sin(a) * r * 0.62) - 1, U, U); });
  }

  // v7.2 도트 숫자: 5×7 글자 + 사방 검은 외곽선 1칸 + 오른쪽 아래 그림자 1칸. 줄마다 밝기 3단(위 밝고 아래 어둡게)
  const DIG = { '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'], '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
    '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'], '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
    '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'], '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
    '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'], '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
    '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'], '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
    '.': ['00', '00', '00', '00', '00', '11', '11'], '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
    '+': ['000', '000', '010', '111', '010', '000', '000'], 'x': ['00000', '00000', '10001', '01010', '00100', '01010', '10001'], ' ': ['00', '00', '00', '00', '00', '00', '00'] };
  const NPAL = { white: ['#ffffff', '#ece6d8', '#b8b0a0'], gold: ['#fff4c8', '#f2c868', '#b07c2c'], dim: ['#c8c2b4', '#a49c8c', '#787062'], red: ['#ffd0c0', '#ff7a5a', '#b83a2a'] };
  const digitSprite = (str, pal = 'white') => memo('dg' + str + pal, () => {
    const gl = [...str].map(ch => DIG[ch] || DIG['0']), W = gl.reduce((a, d) => a + d[0].length + 1, -1), c = mk(W + 3, 7 + 3), q = c.getContext('2d'), P = NPAL[pal] || NPAL.white;
    const on = new Set(); let ox = 0; for (const d of gl) { d.forEach((row, j) => [...row].forEach((v, i) => { if (v === '1') on.add((ox + i + 1) + ',' + (j + 1)); })); ox += d[0].length + 1; }
    const has = (i, j) => on.has(i + ',' + j);
    for (let j = 0; j < 10; j++) for (let i = 0; i < W + 3; i++) { if (has(i, j)) continue;
      let n = false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (has(i + dx, j + dy)) n = true;
      if (n || has(i - 2, j - 1) || has(i - 1, j - 2)) { q.fillStyle = '#050405'; q.fillRect(i, j, 1, 1); } }
    for (const k of on) { const [i, j] = k.split(',').map(Number); q.fillStyle = j <= 2 ? P[0] : j >= 6 ? P[2] : P[1]; q.fillRect(i, j, 1, 1); }
    return c; });
  function digits(g, str, x, y, s) { blit(g, digitSprite(str), x, y + s * 0.5, s); }
  // 아무 데나 쓰는 도트 숫자: align 'left'|'center'|'right', y는 글자 가운데
  function num(g, str, x, y, s = 2, pal = 'white', align = 'center') {
    const c = digitSprite(String(str), pal), w = c.width * s, h = c.height * s, X = align === 'left' ? x : align === 'right' ? x - w : x - w / 2;
    const o = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; g.drawImage(c, Math.round(X), Math.round(y - h / 2 + s * 0.5), w, h); g.imageSmoothingEnabled = o; return w;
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
    digits(g, left < 1 ? left.toFixed(1) : String(Math.ceil(left)), x, y, 3);
  }
  function readyGlow(g, x, y, r, t) {   // 궁극기가 찼을 때: 테두리 바깥에 도는 금빛 도트
    const R = dOf(r) * U / 2 + U * 1.5, n = Math.round(R * 2 * Math.PI / (U * 3)), k = 0.5 + 0.5 * Math.sin(t * 2.4);
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + t * 0.6, w = 0.5 + 0.5 * Math.sin(a * 3 - t * 4);
      g.fillStyle = `rgba(230,180,90,${(0.15 + 0.5 * w) * (0.5 + 0.5 * k)})`; g.fillRect(snap(x + Math.cos(a) * R) - 1, snap(y + Math.sin(a) * R) - 1, U, U); }
    g.globalCompositeOperation = 'source-over';
  }

  // ---------- 막대 ----------
  // 글자 그림(한 글자 = 한 도트) → 스프라이트. 빈 곳 옆에는 검은 외곽선이 저절로 붙는다
  function art(rows, pal) {
    const h = rows.length, w = rows[0].length, c = mk(w + 2, h + 2), x = c.getContext('2d'), on = (i, j) => rows[j] && rows[j][i] && rows[j][i] !== '.';
    for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) {
      if (on(i, j)) { x.fillStyle = pal[rows[j][i]]; x.fillRect(i + 1, j + 1, 1, 1); }
      else if (on(i - 1, j) || on(i + 1, j) || on(i, j - 1) || on(i, j + 1)) { x.fillStyle = '#060608'; x.fillRect(i + 1, j + 1, 1, 1); } }
    return c;
  }
  const SP = { l: SLV[5], m: SLV[4], d: SLV[2], k: '#0b0c0f' };
  const KNOT = art(['.lm..', 'l.lm.', 'mk.dm', '.mkd.', 'mk.dm', 'm.dd.', '.dd..'], SP);   // 채움 끝 매듭: 엇갈린 은 고리
  const KNOT_S = art(['lm.', 'mdm', '.d.', 'mdm', 'dd.'], SP);
  const CAP = art(['l', 'm', 'm', 'm', 'd', 'd', 'd'], SP);
  // 은 레일(위·아래 한 줄) + 관 모양 채움(밝은 줄·가운데·어두운 줄) + 빈 곳 짙은 남색
  function bar(g, X, Y, w, h, parts, o = {}) {
    const r = (x, y, ww, hh, c) => { g.fillStyle = c; g.fillRect(X + x * U, Y + y * U, ww * U, hh * U); };
    g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(X, Y - U, (w + 3) * U, (h + 4) * U);   // 아래·오른쪽으로 떨어지는 그림자
    r(-1, -2, w + 2, h + 4, '#060608');
    r(0, -1, w, 1, SLV[4]); r(0, h, w, 1, SLV[2]);
    r(0, 0, w, h, '#10121f'); r(0, 0, w, 1, '#181b2e'); if (h > 2) r(0, h - 1, w, 1, '#08090f');
    let end = 0;
    for (const P of parts) { const fw = Math.round(w * Math.max(0, Math.min(1, P.f))); if (fw <= 0) continue; end = fw;
      r(0, 0, fw, h, P.c[1]); r(0, 0, fw, 1, P.c[0]); if (h > 2) r(0, h - 1, fw, 1, P.c[2]); }
    if (o.ticks) for (let i = 1; i < o.ticks; i++) r(Math.round(w * i / o.ticks), 0, 1, h, '#060608');
    blit(g, CAP, X + (w + 0.5) * U, Y + h * U / 2);
    if (o.knot !== false && end > 1) blit(g, h > 2 ? KNOT : KNOT_S, X + (end + 0.5) * U, Y + h * U / 2);
  }
  const HP = ['#a8443e', '#741820', '#38060a'], LAG = ['#a8905c', '#6e5630', '#3a2a14'], ST = ['#4f8a62', '#24603c', '#0f321e'], STT = ['#6a7450', '#3e462a', '#1e2414'];
  // 왼쪽 원형 문장: 은 고리 + 붉은 유리알 + 막대를 무는 짧은 은 팔 두 개
  const MED = [false, true].map(low => pixelize(17, 17, (q) => {
    q.fillStyle = SLV[4]; q.beginPath(); q.arc(8.5, 8.5, 7.6, 0, 7); q.fill();
    q.fillStyle = '#0b0c0f'; q.beginPath(); q.arc(8.5, 8.5, 5.6, 0, 7); q.fill();
    const gr = q.createRadialGradient(7, 7, 0.5, 8.5, 8.5, 5); gr.addColorStop(0, low ? '#ff6a50' : '#8a2a2a'); gr.addColorStop(0.6, low ? '#a81c1c' : '#4a0e12'); gr.addColorStop(1, '#1a0406');
    q.fillStyle = gr; q.beginPath(); q.arc(8.5, 8.5, 4.6, 0, 7); q.fill();
    q.fillStyle = '#f0c8c0'; q.fillRect(6, 6, 1, 1); }));
  function bars(g, p, stam, stamMax, held, dungeon) {
    const X = 66, low = p.hp / p.maxHp < 0.3, t = performance.now() / 1000;
    { const v = g.createRadialGradient(60, 30, 10, 60, 30, 260); v.addColorStop(0, 'rgba(0,0,0,0.55)'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(0, 0, 320, 160); }   // HUD 뒤를 어둡게 가라앉힘
    const hw = Math.round(Math.min(170, 90 + p.maxHp * 0.5) / U), sw = Math.round(Math.min(140, 36 + stamMax * 26) / U);
    bar(g, X, 24, hw, 3, [{ f: p.lag / p.maxHp, c: LAG }, { f: p.hp / p.maxHp, c: HP }]);
    if (low) { g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,50,30,${0.1 + 0.1 * Math.sin(t * 6)})`; g.fillRect(X, 24, Math.round(hw * Math.max(0, p.hp) / p.maxHp) * U, 3 * U); g.globalCompositeOperation = 'source-over'; }
    bar(g, X, 45, sw, 2, [{ f: Math.max(0, stam) / stamMax, c: p.winded > 0 ? STT : ST }], { ticks: stamMax });
    // 팔: 문장에서 두 막대 왼쪽 끝으로
    const arm = (y) => { g.fillStyle = '#060608'; g.fillRect(48, y - 3, 18, 9); g.fillStyle = SLV[4]; g.fillRect(48, y, 18, 3); };
    arm(27); arm(45);
    sblit(g, MED[low && Math.sin(t * 6) > 0 ? 1 : 0], 36, 37);
    if (dungeon) {   // 지닌 경험치(새기기 전)
      const c = memo('soul', () => art(['.l.', 'lml', '.d.'], SP));
      g.globalAlpha = held ? 1 : 0.45; blit(g, c, X + 6, 69); g.globalAlpha = 1;
      num(g, String(held), X + 16, 70, 2, held ? 'white' : 'dim', 'left'); }   // 지닌 숙련: 도트 숫자
    if (typeof summonCap === 'function' && PROG.job === 'summoner' && S) {   // v8.5 계약 칸: 찬 칸은 분홍(네크로는 푸른) 마름모, 빈 칸은 테두리만
      const cap = summonCap(), used = Math.min(cap, capUsed()), col = isNecro() ? '#7fe0d0' : '#ff9ad0', x0 = X + 62, y0 = 72;
      for (let i = 0; i < cap; i++) { const x = x0 + i * 13; g.fillStyle = '#060608'; g.fillRect(x - 1, y0 - 1, 10, 10);
        const fl = S.t - (S.capFlash ?? -9) < 0.7 && Math.sin((S.t - S.capFlash) * 30) > 0; g.fillStyle = fl ? '#ffb060' : i < used ? col : '#3a3440';   // v8.9 칸이 넘쳐 소환수가 돌아가면 주황으로 깜박인다
         g.fillRect(x + 3, y0, 2, 8); g.fillRect(x, y0 + 3, 8, 2); g.fillRect(x + 1, y0 + 1, 6, 6);
        if (i >= used) { g.fillStyle = '#060608'; g.fillRect(x + 2, y0 + 2, 4, 4); } }
      if (isNecro()) { const x = x0 + cap * 13 + 6;   // 망자 군단 수: 작은 두개골 + 숫자
        g.fillStyle = '#d8d4c4'; g.fillRect(x, y0, 8, 6); g.fillRect(x + 2, y0 + 6, 4, 2); g.fillStyle = '#060608'; g.fillRect(x + 1, y0 + 2, 2, 2); g.fillRect(x + 5, y0 + 2, 2, 2);
        num(g, legionN() + '/' + legionCap(), x + 12, y0, 2, legionN() ? 'white' : 'dim', 'left'); } }
  }
  function pause(g, b) {
    const c = memo('pause', () => art(['.mmmmm.', 'm.....d', 'm.l.l.d', 'm.l.l.d', 'm.l.l.d', 'm.....d', '.ddddd.'].map(r => r.replace(/\./g, (m, i) => 'k')).map((r, j) => (j === 0 || j === 6) ? r.replace(/^k|k$/g, '.') : r), SP));
    g.globalAlpha = 0.9; blit(g, c, b.x, b.y); g.globalAlpha = 1;
  }
  function bag(g, b) {   // v7.9 가방 단추: 은 도트 주머니(끈 매듭)
    const c = memo('bagbtn', () => art(['..mlm..', '...d...', '.mmlmm.', 'mllllmd', 'mlmmmdd', 'mmmmddd', '.ddddd.'], SP));
    g.fillStyle = 'rgba(5,4,4,0.45)'; g.beginPath(); g.arc(b.x, b.y, 17, 0, 7); g.fill();   // 누를 자리가 보이게 어두운 원판
    g.globalAlpha = 0.95; blit(g, c, b.x, b.y); g.globalAlpha = 1;
  }
  function place(g, x, y, text) {   // 장소 이름 + 아래 은 도트 선(오른쪽으로 갈수록 진함). 끝의 "n/m"은 도트 숫자
    const m = /^(.*) · (\d+\/\d+)$/.exec(text); if (m) { const w = num(g, m[2], x, y, 2, 'dim', 'right'); text = m[1] + ' ·'; x -= w + 5; }
    g.font = '12px ' + FONT; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillStyle = '#050404'; g.fillText(text, x + 1, y + 1); g.fillStyle = 'rgba(220,214,200,0.72)'; g.fillText(text, x, y); g.textBaseline = 'alphabetic';
    const w = g.measureText(text).width; for (let i = 0; i < w; i += U * 2) { g.fillStyle = `rgba(190,195,205,${0.6 * i / w})`; g.fillRect(snap(x - w + i), snap(y + 9), U, U); }
  }
  function boss(g, w, h, b) {   // 보스 체력: 같은 양식, 화면 한가운데, 양끝 매듭, 이름은 가운데 위
    const bw = Math.round(Math.max(200, Math.min(460, w - 2 * 275)) / U), L = snap((w - bw * U) / 2), y = 39;
    if (b.flash > 0) b.lagHold = 0.6; b.lagHold = (b.lagHold || 0) - 1 / 60; if (b.lagHold <= 0) b.lag = Math.max(b.hp, (b.lag ?? b.hp) - b.maxHp * 0.006); else b.lag = Math.max(b.lag ?? b.hp, b.hp);
    bar(g, L, y, bw, 2, [{ f: b.lag / b.maxHp, c: LAG }, { f: b.hp / b.maxHp, c: b.invuln > 0 ? ['#9a9a9a', '#5a5a5a', '#2a2a2a'] : HP }], { knot: false });
    blit(g, KNOT_S, L - U * 1.5, y + U); blit(g, KNOT_S, L + (bw + 2) * U, y + U);
    g.font = '14px ' + FONT; g.textAlign = 'center'; g.fillStyle = '#050404'; g.fillText(BOSSES[b.stage || 1].name, w / 2 + 1, y - 9);
    g.fillStyle = 'rgba(236,232,222,0.95)'; g.fillText(BOSSES[b.stage || 1].name, w / 2, y - 10);
  }
  return { num, bars, disc, glyph, skill, cool, readyGlow, pause, bag, place, boss, pixelize };
})();
