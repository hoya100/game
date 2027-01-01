// 도트 타일·구조물: 그림 파일 없이 코드로 16×16 도트를 찍고(한 칸 = 16도트, 화면에선 3배), 흐림 없이 키워 그린다.
// 단계마다 바닥·벽·기둥 색과 장식이 다르다. 한 번 찍은 그림은 저장해 두고 다시 쓴다(폰 배터리).
'use strict';
const PIX = (() => {
  const PT = 16, SC = TILE / PT;   // 한 칸 16도트, 1도트 = 3px(세상 좌표)
  const rng = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = (t + Math.imul(t ^ t >>> 7, 61 | t)) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const hx = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const sh = (h, k) => { const c = hx(h).map(v => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))))); return '#' + c.map(v => v.toString(16).padStart(2, '0')).join(''); };
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const d = c.getContext('2d'); return [c, d]; };
  const pick = (r, a) => a[Math.floor(r() * a.length)];
  const isWall = c => c === '#' || c === 'T' || c === 'G' || c === 'Q';
  // 색 보정: 채도를 죽이고 어둡게, 그늘은 살짝 차갑게(유치한 원색 느낌을 없앤다)
  function grade(cv, sat = 0.42, dark = 0.84) {
    const d = cv.getContext('2d'), im = d.getImageData(0, 0, cv.width, cv.height), a = im.data;
    for (let i = 0; i < a.length; i += 4) { if (!a[i + 3]) continue; const L = 0.3 * a[i] + 0.59 * a[i + 1] + 0.11 * a[i + 2], k = L < 60 ? 1.06 : 1;
      a[i] = (a[i] + (L - a[i]) * sat) * dark; a[i + 1] = (a[i + 1] + (L - a[i + 1]) * sat) * dark; a[i + 2] = Math.min(255, (a[i + 2] + (L - a[i + 2]) * sat) * dark * k); }
    d.putImageData(im, 0, 0); return cv;
  }
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];   // 4×4 디더 순서(도트다운 명암 단계)
  function vnoise(seed, sc) {   // 부드러운 값 잡음(얼룩·습기·때의 큰 덩어리)
    const r = rng(seed), G = new Float32Array(64 * 64).map(() => r()), at = (x, y) => G[((y & 63) << 6) | (x & 63)];
    return (x, y) => { const fx = x / sc, fy = y / sc, ix = Math.floor(fx), iy = Math.floor(fy), u = fx - ix, v = fy - iy, su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v);
      return (at(ix, iy) * (1 - su) + at(ix + 1, iy) * su) * (1 - sv) + (at(ix, iy + 1) * (1 - su) + at(ix + 1, iy + 1) * su) * sv; };
  }
  function grime(d, w, h, seed, amt, tint) {   // 큰 얼룩 + 작은 때를 디더로 덧칠
    const n1 = vnoise(seed, 22), n2 = vnoise(seed + 9, 7);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const n = n1(x, y) * 0.7 + n2(x, y) * 0.3, lv = Math.max(0, (n - 0.38) * 2.2) * amt, th = (BAY[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
      const q = Math.min(3, Math.floor(lv * 3.2 + ((x * 7 + y * 13) % 5) * 0.06));   // 4단계로 끊은 명암(도트식 띠)
      if (q > 0) { d.fillStyle = `rgba(0,0,0,${q * 0.11})`; d.fillRect(x, y, 1, 1); }
      else if (tint && n < 0.3) { d.fillStyle = tint; d.fillRect(x, y, 1, 1); } }
  }
  function castShadow(d, x0, y0, w, h, len, a = 0.5) {   // 물체 그림자: 오른쪽 아래로 길게, 끝으로 갈수록 디더로 흐려짐
    const done = new Set();
    for (let k = 0; k < len; k++) { const f = 1 - k / len; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const px = x0 + x + k, py = y0 + y + Math.floor(k * 0.6), id = px * 4096 + py;
      if (!done.has(id)) { done.add(id); d.fillStyle = `rgba(0,0,0,${a * (f > 0.66 ? 1 : f > 0.33 ? 0.62 : 0.3)})`; d.fillRect(px, py, 1, 1); } } }
  }

  // ---------------- 단계별 색 ----------------
  // fl 판석 색, hi 밝은 모서리, lo 줄눈, mode 바닥 짜임, dec 바닥 장식, wb 벽돌 색, wd 벽 장식
  const TH = {
    town: { fl: ['#3a3532', '#37322f', '#3e3935'], hi: '#4c4540', lo: '#1e1b1a', mode: 'slab', dec: ['peb', 'ash', 'ash', 'bone', 'peb'], wb: ['#4a4440', '#453f3b', '#504945'], mo: '#221f1d', cap: '#1d1b1a', wd: 'chain' },
    1: { fl: ['#2e3038', '#2b2d35', '#32343c'], hi: '#3e414a', lo: '#16171c', mode: 'slab', dec: ['peb', 'peb', 'bone', 'ash', 'blood', 'peb', 'ash'], wb: ['#41424d', '#3c3d47', '#474854'], mo: '#1a1a20', cap: '#18181e', wd: 'chain' },
    2: { damp: 'rgba(40,60,35,0.25)', fl: ['#2b2f2c', '#282c29', '#2f3330'], hi: '#3a403b', lo: '#151916', mode: 'slab', dec: ['bone', 'moss', 'moss', 'peb', 'bone', 'skull', 'moss'], wb: ['#3a3f3b', '#363b37', '#40453f'], mo: '#181c19', cap: '#161a17', wd: 'niche' },
    3: { damp: 'rgba(30,50,70,0.3)', fl: ['#2a3238', '#283036', '#2e363d'], hi: '#3b4752', lo: '#13191e', mode: 'slab', dec: ['puddle', 'puddle', 'moss', 'peb'], wb: ['#36424a', '#323d45', '#3c4952'], mo: '#151b20', cap: '#141a1e', wd: 'moss' },
    4: { fl: ['#3a3630', '#36322c', '#3f3b34'], hi: '#4d4840', lo: '#191612', mode: 'big', dec: ['peb', 'peb', 'rubble', 'blood', 'rubble'], wb: ['#4d473e', '#48423a', '#534d43'], mo: '#1d1a16', cap: '#1b1915', wd: 'crack' },
    5: { fl: ['#2f2b36', '#3a3543'], hi: '#4b4556', lo: '#16141b', mode: 'tile', dec: ['wax', 'peb', 'peb'], wb: ['#3d3946', '#393542', '#433f4d'], mo: '#18161c', cap: '#17151b', wd: 'window' },
    6: { damp: 'rgba(90,30,10,0.2)', fl: ['#30221f', '#2c1f1c', '#36261f'], hi: '#47312a', lo: '#130b0a', mode: 'slab', dec: ['ember', 'ember', 'ash', 'peb'], wb: ['#4a2f28', '#442b25', '#51352c'], mo: '#1a0f0d', cap: '#170e0c', wd: 'ember' },
    7: { fl: ['#2b2a30', '#313037'], hi: '#43424b', lo: '#141318', mode: 'tile', dec: ['peb', 'blood'], wb: ['#3a3640', '#35323b', '#3f3b46'], mo: '#17151a', cap: '#151418', wd: 'banner', carpet: true },
    8: { fl: ['#3a2a1e', '#35261b', '#3f2e21'], hi: '#443224', lo: '#18100a', mode: 'plank', dec: ['peb', 'wax', 'peb', 'peb'], wb: ['#3a2c22', '#35281f', '#3f3026'], mo: '#150e09', cap: '#160f0a', wd: 'shelf' },
    9: { damp: 'rgba(50,30,80,0.25)', fl: ['#1e1d24', '#1c1b22', '#22202a'], hi: '#2d2b36', lo: '#0b0a0e', mode: 'slab', dec: ['vein', 'vein', 'peb'], wb: ['#2a2832', '#26242e', '#2e2c37'], mo: '#0e0d12', cap: '#0d0c10', wd: 'vein' },
    10: { fl: ['#2d2a26', '#36322d'], hi: '#4b453a', lo: '#2a2216', mode: 'tile', inlay: true, dec: ['peb', 'blood', 'peb'], wb: ['#443f37', '#3f3a33', '#4a443b'], mo: '#1a1713', cap: '#191612', wd: 'gold' },
  };
  const theme = () => (typeof S !== 'undefined' && S && S.mode === 'dungeon' && TH[S.stage]) ? TH[S.stage] : TH.town;
  const tkey = () => (typeof S !== 'undefined' && S && S.mode === 'dungeon') ? 's' + S.stage : 'town';

  // ---------------- 바닥 ----------------
  function slab(d, r, th, x, y, w, h, base) {
    const L = sh(base, 0.035), D = sh(base, -0.07);
    d.fillStyle = base; d.fillRect(x, y, w, h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = r(); if (k < 0.07) { d.fillStyle = L; d.fillRect(x + i, y + j, 1, 1); } else if (k < 0.15) { d.fillStyle = D; d.fillRect(x + i, y + j, 1, 1); } }
    if (r() < 0.12) { d.fillStyle = L; d.fillRect(x + 2 + Math.floor(r() * (w - 5)), y + 2 + Math.floor(r() * (h - 4)), 3, 2); }   // 닳은 자국
    d.fillStyle = sh(base, 0.07); d.fillRect(x, y, w - 1, 1); d.fillRect(x, y, 1, h - 1);   // 빛 받는 모서리
    d.fillStyle = th.lo; d.fillRect(x, y + h - 1, w, 1); d.fillRect(x + w - 1, y, 1, h);   // 줄눈
    d.fillStyle = sh(base, -0.16); if (w > 3) d.fillRect(x + 1, y + h - 2, w - 2, 1);
    for (const [cx, cy] of [[x, y], [x + w - 2, y], [x, y + h - 2], [x + w - 2, y + h - 2]]) if (r() < 0.35) { d.fillStyle = th.lo; d.fillRect(cx, cy, 1 + (r() < 0.4), 1); }   // 깨진 모서리
    if (w * h >= 96 && r() < 0.3) {   // 금
      let px = x + 2 + Math.floor(r() * (w - 4)), py = y + 2 + Math.floor(r() * (h - 4)); const dx = r() < 0.5 ? 1 : -1;
      for (let n = 0, len = 4 + Math.floor(r() * 7); n < len; n++) { d.fillStyle = th.lo; d.fillRect(px, py, 1, 1); d.fillStyle = sh(base, 0.05); if (r() < 0.35) d.fillRect(px + 1, py, 1, 1);
        if (r() < 0.6) px += dx; else py += 1; if (px <= x || px >= x + w - 1 || py >= y + h - 1) break; }
    }
  }
  function decal(d, r, th, kind, x, y) {
    const P = (c, a, b, w = 1, h = 1) => { d.fillStyle = c; d.fillRect(x + a, y + b, w, h); };
    if (kind === 'peb') for (let i = 0, n = 2 + Math.floor(r() * 3); i < n; i++) { const a = Math.floor(r() * 7), b = Math.floor(r() * 5); P(sh(th.fl[0], 0.1), a, b, 1 + (r() < 0.4), 1); P(th.lo, a, b + 1); }
    if (kind === 'rubble') { P(sh(th.fl[0], 0.15), 0, 1, 3, 2); P(sh(th.fl[0], 0.28), 0, 1, 3, 1); P(th.lo, 0, 3, 3, 1); P(sh(th.fl[0], 0.15), 4, 3, 2, 2); P(sh(th.fl[0], 0.3), 4, 3, 2, 1); P(th.lo, 4, 5, 2, 1); P(sh(th.fl[0], 0.2), 7, 0); }
    if (kind === 'bone') { const c = '#6e6a5e', s = '#3e3b34'; if (r() < 0.5) { P(c, 1, 1, 5, 1); P(c, 0, 0); P(c, 0, 2); P(c, 6, 0); P(c, 6, 2); P(s, 1, 2, 5, 1); } else { for (let i = 0; i < 4; i++) P(c, 1 + i, 1 + i); P(c, 0, 0, 2, 1); P(c, 5, 5, 2, 1); P(s, 2, 1); P(s, 3, 2); } }
    if (kind === 'skull') { const c = '#76705f', s = '#47433a'; P(c, 1, 0, 3, 1); P(c, 0, 1, 5, 2); P(c, 1, 3, 3, 1); P('#141210', 1, 1); P('#141210', 3, 1); P(s, 0, 3); P(s, 4, 3); P(s, 1, 4, 3, 1); }
    if (kind === 'blood') { const c = '#241012', e = '#2e1416'; P(c, 1, 1, 4, 2); P(c, 2, 0, 2, 1); P(c, 0, 2); P(e, 2, 1, 2, 1); P(c, 6, 0); P(c, 5, 4); if (r() < 0.5) P(c, 7, 2, 2, 1); }
    if (kind === 'moss') for (let i = 0; i < 10; i++) P(r() < 0.5 ? '#232e22' : '#2c3a28', Math.floor(r() * 6), Math.floor(r() * 4));
    if (kind === 'ash') for (let i = 0; i < 8; i++) P(r() < 0.5 ? sh(th.fl[0], 0.12) : '#45403c', Math.floor(r() * 7), Math.floor(r() * 4));
    if (kind === 'puddle') { P('#17222c', 1, 1, 6, 2); P('#17222c', 2, 0, 4, 1); P('#17222c', 2, 3, 4, 1); P('#2a3c4c', 2, 1, 2, 1); P('#6f93ad', 5, 1); }
    if (kind === 'ember') { let a = 0, b = 2; for (let i = 0; i < 7; i++) { P('#5a1d10', a, b); P(i % 3 === 1 ? '#ff9a40' : '#b8461c', a, b - 1 + (i % 2)); a++; if (r() < 0.4) b += r() < 0.5 ? 1 : -1; } }
    if (kind === 'wax') { P('#a89e7e', 1, 0, 2, 2); P('#7a7058', 1, 2, 2, 1); P('#a89e7e', 4, 2); P('#a99d7c', 4, 3); }
    if (kind === 'paper') { P('#7e7764', 0, 0, 4, 3); P('#5e5849', 1, 1, 2, 1); P('#5e584a', 0, 3, 4, 1); if (r() < 0.5) { P('#6e6856', 5, 2, 3, 2); P('#5e584a', 5, 4, 3, 1); } }
    if (kind === 'vein') { let a = 0, b = 1; for (let i = 0; i < 8; i++) { P('#33244a', a, b); if (i === 4) P('#8a68c0', a, b); a++; if (r() < 0.45) b += r() < 0.5 ? 1 : -1; } }
  }
  function liquid(d, map, tx, ty, ch, th) {   // 물·독 늪: 가장자리에 돌 테두리, 모서리는 둥글게
    const wet = (x, y) => (map[y] || '')[x] === ch;
    const T = !wet(tx, ty - 1), B = !wet(tx, ty + 1), Lf = !wet(tx - 1, ty), R = !wet(tx + 1, ty);
    const C = ch === 'W' ? { b: '#132130', w: '#22405a', s: '#6f9ab8', dp: '#0b1219' } : { b: '#172619', w: '#2c4a26', s: '#7aac46', dp: '#0d150e' };
    const h0 = (tx * 7 + ty * 13) % 8;
    for (let v = 0; v < PT; v++) for (let u = 0; u < PT; u++) {
      let e = 99; if (T) e = Math.min(e, v); if (B) e = Math.min(e, PT - 1 - v); if (Lf) e = Math.min(e, u); if (R) e = Math.min(e, PT - 1 - u);
      if ((T && Lf && u + v < 3) || (T && R && (PT - 1 - u) + v < 3) || (B && Lf && u + (PT - 1 - v) < 3) || (B && R && (PT - 1 - u) + (PT - 1 - v) < 3)) e = 0;
      let c = e < 1 ? th.hi : e < 2 ? th.fl[0] : e < 3 ? C.dp : C.b;
      if (e >= 3 && (v + h0) % 5 === 0 && (u + v * 3 + h0) % 9 < 3) c = C.w;
      if (e >= 4 && (u * 31 + v * 17 + h0) % 97 === 0) c = C.s;
      d.fillStyle = c; d.fillRect(tx * PT + u, ty * PT + v, 1, 1);
    }
    if (ch === 'S' && (tx + ty) % 2 === 0) { const x = tx * PT + 6, y = ty * PT + 7; d.fillStyle = C.s; d.fillRect(x, y, 2, 1); d.fillRect(x - 1, y + 1, 1, 1); d.fillRect(x + 2, y + 1, 1, 1); d.fillRect(x, y + 2, 2, 1); }
  }
  const floorCache = new Map();
  function floor(map) {
    const key = tkey(); let byMap = floorCache.get(map); if (!byMap) floorCache.set(map, byMap = new Map());
    if (byMap.has(key)) return byMap.get(key);
    const th = theme(), Wd = ROOM_W * PT, Hd = ROOM_H * PT, [cv, d] = mk(Wd, Hd), r = rng(key.length * 977 + map.join('').length * 31 + (S && S.room || 0) * 7919);
    d.fillStyle = '#0b0b10'; d.fillRect(0, 0, Wd, Hd);
    const ground = (x, y) => { const c = (map[y] || '')[x]; return c !== undefined && !isWall(c) && c !== 'W' && c !== 'S'; };
    // 판석 짜기(8도트 단위)
    const CW = 8, cols = Wd / CW, rows = Hd / CW, own = new Uint8Array(cols * rows);
    const free = (cx, cy) => cx < cols && cy < rows && !own[cy * cols + cx] && ground(cx >> 1, cy >> 1);
    if (th.mode === 'plank') {
      for (let y = 0; y < Hd; y += 4) { let x = -Math.floor(r() * 12); while (x < Wd) { const w = 12 + Math.floor(r() * 18), base = pick(r, th.fl);
        for (let i = Math.max(0, x); i < Math.min(Wd, x + w); i++) for (let j = y; j < y + 4; j++) if (ground(i >> 4, j >> 4)) { d.fillStyle = j === y ? th.hi : j === y + 3 ? th.lo : (r() < 0.12 ? sh(base, -0.12) : base); if (i === x + w - 1) d.fillStyle = th.lo; d.fillRect(i, j, 1, 1); }
        if (r() < 0.3) { const nx = x + 2 + Math.floor(r() * (w - 4)); if (ground(nx >> 4, (y + 1) >> 4)) { d.fillStyle = '#17100a'; d.fillRect(nx, y + 1, 1, 1); } }   // 못 자국
        x += w; } }
    } else if (th.mode === 'tile') {
      for (let cy = 0; cy < rows; cy += 2) for (let cx = 0; cx < cols; cx += 2) if (free(cx, cy)) slab(d, r, th, cx * CW, cy * CW, 16, 16, th.fl[((cx + cy) >> 1) % 2]);
      if (th.inlay) for (let y = PT; y < Hd; y += PT) for (let x = PT; x < Wd; x += PT) if (ground(x >> 4, y >> 4) && ground((x - 1) >> 4, (y - 1) >> 4)) {   // 왕관의 방: 판 모서리마다 금 박힘
        d.fillStyle = '#8a6e34'; d.fillRect(x - 2, y - 1, 3, 1); d.fillRect(x - 1, y - 2, 1, 3); d.fillStyle = '#d8b860'; d.fillRect(x - 1, y - 1, 1, 1); }
    } else {
      const sizes = th.mode === 'big' ? [[3, 3], [4, 2], [3, 2], [2, 2], [2, 3], [4, 3]] : [[2, 2], [3, 2], [2, 3], [2, 1], [1, 2], [4, 2], [1, 1], [3, 3], [2, 2]];
      for (let cy = 0; cy < rows; cy++) for (let cx = 0; cx < cols; cx++) {
        if (!free(cx, cy)) continue;
        let w = 1, h = 1; for (let tries = 0; tries < 6; tries++) { const [a, b] = pick(r, sizes); let ok = true; for (let j = 0; j < b && ok; j++) for (let i = 0; i < a; i++) if (!free(cx + i, cy + j)) { ok = false; break; } if (ok) { w = a; h = b; break; } }
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) own[(cy + j) * cols + cx + i] = 1;
        slab(d, r, th, cx * CW, cy * CW, w * CW, h * CW, pick(r, th.fl));
      }
    }
    if (th.carpet && !map.cave) {   // 회랑: 문까지 이어지는 붉은 융단
      const x0 = Math.round((ROOM_W / 2 - 1.5) * PT), x1 = x0 + 3 * PT;
      for (let y = PT; y < Hd - PT; y++) for (let x = x0; x < x1; x++) { const u = x - x0, v = y;
        let c = '#4a1619'; if (u < 2 || u >= x1 - x0 - 2) c = '#7a5a26'; else if (u === 2 || u === x1 - x0 - 3) c = '#2a0c0e';
        else { const m = Math.abs(((u - 24) % 12 + 12) % 12 - 6) + Math.abs((v % 12) - 6); if (m === 5) c = '#6a2a24'; }
        if (r() < 0.04) c = sh(c, -0.2); d.fillStyle = c; d.fillRect(x, y, 1, 1); }
    }
    for (let ty = 0; ty < ROOM_H; ty++) for (let tx = 0; tx < ROOM_W; tx++) {
      const ch = map[ty][tx], px = tx * PT, py = ty * PT;
      if (ch === 'W' || ch === 'S') { liquid(d, map, tx, ty, ch, th); continue; }
      if (isWall(ch)) continue;
      if (ch === '.' && r() < 0.16 && !(th.carpet && tx >= 8 && tx <= 11)) decal(d, r, th, pick(r, th.dec), px + 2 + Math.floor(r() * 6), py + 3 + Math.floor(r() * 6));
      if (ch === 'O') {   // 순간이동 판: 보랏빛 새김 원
        const cx = px + 8, cy = py + 8; for (let a = 0; a < 32; a++) { const t = a / 32 * 6.283; d.fillStyle = a % 4 ? '#3f3468' : '#7a68c0'; d.fillRect(Math.round(cx + Math.cos(t) * 6.5) - 0, Math.round(cy + Math.sin(t) * 6.5), 1, 1); }
        d.fillStyle = '#5a4a96'; d.fillRect(cx - 1, cy - 3, 2, 6); d.fillRect(cx - 3, cy - 1, 6, 2);
      }
      if (ch === 'C') {   // 화톳불 밑: 재와 그을음
        for (let v = -9; v <= 9; v++) for (let u = -9; u <= 9; u++) { const k = Math.hypot(u, v); if (k > 9.5) continue; const c = k < 5 ? '#0f0b09' : k < 7.5 ? (r() < 0.5 ? '#1c1714' : '#2a2420') : (r() < 0.3 ? '#3b3530' : null); if (c) { d.fillStyle = c; d.fillRect(px + 8 + u, py + 8 + v, 1, 1); } }
        d.fillStyle = '#c8501e'; for (let i = 0; i < 5; i++) d.fillRect(px + 8 + Math.floor(r() * 9) - 4, py + 8 + Math.floor(r() * 9) - 4, 1, 1);
      }
      if ('PRFHMx'.includes(ch)) { d.fillStyle = 'rgba(0,0,0,0.4)'; d.fillRect(px, py + 2, PT, PT - 1); }
      // 벽 옆 그늘(층 진 도트 음영)
      const shade = (x, y, w, h, a) => { d.fillStyle = `rgba(0,0,0,${a})`; d.fillRect(x, y, w, h); };
      if (isWall((map[ty] || '')[tx - 1])) { shade(px, py, 2, PT, 0.4); shade(px + 2, py, 2, PT, 0.18); }
      if (isWall((map[ty] || '')[tx + 1])) { shade(px + PT - 2, py, 2, PT, 0.4); shade(px + PT - 4, py, 2, PT, 0.18); }
      if (isWall((map[ty + 1] || '')[tx])) shade(px, py + PT - 2, PT, 2, 0.35);
      if (isWall((map[ty - 1] || '')[tx])) { shade(px, py, PT, 3, 0.5); shade(px, py + 3, PT, 4, 0.3); shade(px, py + 7, PT, 4, 0.14); }
    }
    grime(d, Wd, Hd, key.length * 131 + 7, 1, th.damp);
    // 물체 그림자(기둥·무덤·건물)
    for (let ty = 0; ty < ROOM_H; ty++) for (let tx = 0; tx < ROOM_W; tx++) { const ch = map[ty][tx], px = tx * PT, py = ty * PT;
      if (ch === 'P') castShadow(d, px + 3, py + 9, 10, 6, 22, 0.42);
      if (ch === 'R') castShadow(d, px + 4, py + 10, 8, 4, 10, 0.4);
      if ((ch === 'x' || ch === 'F' || ch === 'H' || ch === 'M' || ch === 'Y') && ((map[ty] || '')[tx + 1] === '.' || (map[ty + 1] || '')[tx] === '.')) castShadow(d, px + 8, py + 8, 8, 8, 18, 0.32); }
    for (let y = PT; y < PT * 2.2; y++) { const f = 1 - (y - PT) / (PT * 1.2); d.fillStyle = `rgba(0,0,0,${f > 0.7 ? 0.38 : f > 0.4 ? 0.24 : 0.1})`; d.fillRect(0, y, Wd, 1); }   // 위 벽이 드리운 그늘
    grade(cv); byMap.set(key, cv); return cv;
  }

  // ---------------- 벽 ----------------
  const faceCache = new Map();
  function faceSprite(v) {   // 벽 앞면 16×16, 변형 v(0~5): 4·5는 장식
    const k = tkey() + v; if (faceCache.has(k)) return faceCache.get(k);
    const th = theme(), [cv, d] = mk(PT, PT), r = rng(v * 131 + k.length * 17 + 5), P = (c, x, y, w = 1, h = 1) => { d.fillStyle = c; d.fillRect(x, y, w, h); };
    P(th.mo, 0, 0, PT, PT);
    if (th.wd === 'shelf' && v >= 2) {   // 깨진 거울 회랑: 벽마다 걸린 거울(금이 가거나 깨져 비었다)
      P('#2a1c12', 0, 0, PT, PT); P('#5a4a2c', 2, 1, 12, 13); P('#3a2c1a', 3, 2, 10, 11);
      const broken = r() < 0.35; P(broken ? '#0a0a10' : '#3c4454', 4, 3, 8, 9); if (!broken) { P('#5a6476', 4, 3, 8, 2); P('#6e788c', 5, 4, 2, 1); }
      let x = 5 + Math.floor(r() * 5), y = 3; for (let i = 0; i < 8; i++) { P(broken ? '#2a2a34' : '#a8b0c4', x, y); y++; if (r() < 0.5) x += r() < 0.5 ? 1 : -1; x = Math.max(4, Math.min(11, x)); }   // 금
      if (broken) { P('#8890a4', 4, 11, 2, 1); P('#8890a4', 9, 12, 1, 1); }
      P('rgba(0,0,0,0.5)', 0, PT - 2, PT, 2); grade(cv); faceCache.set(k, cv); return cv;
    }
    for (let row = 0; row < 4; row++) {   // 벽돌 줄 4개(높이 4)
      const y = row * 4; let x = row % 2 ? -4 : 0;
      while (x < PT) { const w = r() < 0.15 ? 4 : r() < 0.2 ? 12 : 8, base = pick(r, th.wb), x0 = Math.max(0, x), x1 = Math.min(PT, x + w - 1);
        if (x1 > x0) { const hole = v === 3 && row === 2 && x0 > 2 && x0 < 10 && w === 8;
          if (hole) { P('#08080b', x0, y, x1 - x0, 3); P(sh(base, -0.2), x0, y + 3, x1 - x0, 1); }
          else { P(base, x0, y, x1 - x0, 3); P(sh(base, 0.06), x0, y, x1 - x0, 1); P(sh(base, -0.18), x0, y + 2, x1 - x0, 1);
            for (let i = x0; i < x1; i++) if (r() < 0.12) P(sh(base, r() < 0.5 ? 0.08 : -0.12), i, y + 1); } }
        x += w; }
    }
    if (v === 3 && th.wd !== 'shelf') { let x = 4 + Math.floor(r() * 8), y = 1; for (let i = 0; i < 9; i++) { P(th.mo, x, y); if (r() < 0.5) P(sh(th.wb[0], 0.15), x + 1, y); y++; if (r() < 0.4) x += r() < 0.5 ? 1 : -1; } }   // 금
    const W = th.wd;
    if (v >= 4) {
      if (W === 'chain') { for (let y = 0; y < 12; y++) P(y % 3 === 1 ? '#22222a' : '#6a6a74', 7 + (y % 3 === 1), y, 1, 1); P('#8a8a94', 6, 12, 3, 2); P('#3a3a42', 6, 14, 3, 1); }
      if (W === 'niche') { P('#0a0a0c', 4, 4, 8, 9); P('#0a0a0c', 5, 3, 6, 1); P(th.wb[0], 3, 13, 10, 1); P('#c4bca6', 6, 9, 4, 3); P('#141210', 6, 10); P('#141210', 8, 10); P('#857d6a', 6, 12, 4, 1); }
      if (W === 'moss' || W === 'niche') for (let i = 0; i < 4; i++) { const x = Math.floor(r() * 15), l = 2 + Math.floor(r() * 5); for (let y = 0; y < l; y++) P(y === l - 1 ? '#5a8a3a' : '#2f4a2a', x, y); }
      if (W === 'crack') { P('#0a0a0c', 6, 2, 4, 12); P('#0a0a0c', 5, 5, 6, 6); P(sh(th.wb[0], 0.15), 4, 5, 1, 6); P('#2a2620', 7, 12, 3, 2); }
      if (W === 'window') { P('#141220', 5, 1, 6, 13); P('#141220', 6, 0, 4, 1); for (let y = 1; y < 13; y++) for (let x = 6; x < 10; x++) P((x + y) % 3 ? '#3a2a6a' : (y < 5 ? '#6a4a9a' : '#2a4a7a'), x, y); P('#8a6ab8', 7, 2, 2, 1); P(th.wb[0], 4, 14, 8, 1); }
      if (W === 'ember') { let x = 7, y = 0; for (let i = 0; i < 15; i++) { P('#3a1008', x, y); P(i % 4 === 2 ? '#ffb050' : '#c8501e', x + 1, y); y++; if (r() < 0.35) x += r() < 0.5 ? 1 : -1; } }
      if (W === 'banner') { P('#5a4a26', 3, 0, 10, 1); P('#6a1a1e', 4, 1, 8, 11); P('#8a2428', 5, 1, 1, 10); P('#c8a050', 4, 1, 1, 11); P('#c8a050', 11, 1, 1, 11); P('#c8a050', 7, 4, 2, 3); P('#6a1a1e', 4, 12, 3, 2); P('#6a1a1e', 9, 12, 3, 2); P('#6a1a1e', 6, 12, 4, 1); }
      if (W === 'vein') { let x = 2, y = 15; for (let i = 0; i < 14; i++) { P('#3a2a55', x, y); if (i % 5 === 2) P('#9a7ad0', x, y); y--; x += r() < 0.6 ? 1 : 0; } }
      if (W === 'gold') { P('#7a6230', 0, 7, PT, 1); P('#b8964a', 0, 7, PT, 1); for (let x = 1; x < PT; x += 4) P('#e0c070', x, 7); }
    }
    for (let i = 0; i < 3; i++) { const x = Math.floor(r() * PT), l = 4 + Math.floor(r() * 10); for (let y = 1; y < l; y++) if (r() < 0.75) P('rgba(0,0,0,0.3)', x, y); }   // 흘러내린 때
    for (let y = 9; y < PT; y++) P(`rgba(0,0,0,${y < 11 ? 0.1 : y < 13 ? 0.2 : 0.3})`, 0, y, PT, 1);   // 아래로 갈수록 어둡게
    P(sh(th.wb[0], 0.12), 0, 0, PT, 1);   // 위 턱
    P('rgba(0,0,0,0.35)', 0, PT - 3, PT, 1); P('rgba(0,0,0,0.55)', 0, PT - 2, PT, 2);   // 바닥 닿는 곳 그늘
    grade(cv); faceCache.set(k, cv); return cv;
  }
  const capCache = new Map();
  function capSprite(v) {   // 벽 윗면: 어두운 돌 덮개, 앞쪽 모서리 빛
    const k = tkey() + v; if (capCache.has(k)) return capCache.get(k);
    const th = theme(), [cv, d] = mk(PT, 11), r = rng(v * 71 + 3), P = (c, x, y, w = 1, h = 1) => { d.fillStyle = c; d.fillRect(x, y, w, h); };
    P(th.cap, 0, 0, PT, 11);
    const seam = sh(th.cap, -0.35), lit = sh(th.cap, 0.18);
    const sx = v % 2 ? 6 : 10; P(seam, sx, 0, 1, 11); P(seam, 0, 5, PT, 1); P(lit, 0, 6, PT, 1);
    for (let i = 0; i < 10; i++) P(r() < 0.5 ? lit : seam, Math.floor(r() * PT), Math.floor(r() * 10));
    P(sh(th.wb[0], 0.05), 0, 10, PT, 1);
    grade(cv); capCache.set(k, cv); return cv;
  }
  function drawFace(g, x0, y0, x1, y1, tx, ty, lip) {
    const v = (tx * 7 + ty * 3) % 11, s = faceSprite(v < 6 ? v % 3 : v < 9 ? 3 : v === 9 ? 4 : 5);   // 장식은 드물게
    g.imageSmoothingEnabled = false;
    if (lip) g.drawImage(s, 0, 0, PT, 6, x0, y0, x1 - x0, y1 - y0); else g.drawImage(s, x0, y0, x1 - x0, y1 - y0);
    g.imageSmoothingEnabled = true;
  }
  function drawCap(g, x0, y0, x1, y1, tx, ty, map) {
    const wl = (x, y) => { const c = (map[y] || '')[x]; return c === undefined || isWall(c); };
    if (map.cave) {   // v6.2 동굴: 벽 윗면은 칠흑 바위, 바닥에 닿은 가장자리만 거친 빛 선(길이 또렷하게 읽히게)
      const u = Math.max(1, (x1 - x0) / PT), th = theme(), ed = sh(th.cap, 0.35), ed2 = sh(th.cap, 0.05), j = n => ((tx * 7 + ty * 13 + n * 5) % 3) * u;
      g.fillStyle = '#060508'; g.fillRect(x0, y0, x1 - x0, y1 - y0);
      const E = (x, y, w, h, deep) => { g.fillStyle = ed2; g.fillRect(x, y, w, h); g.fillStyle = ed; g.fillRect(deep.x, deep.y, deep.w, deep.h); };
      if (!wl(tx, ty - 1)) E(x0, y0, x1 - x0, 3 * u + j(1), { x: x0, y: y0, w: x1 - x0, h: u });
      if (!wl(tx - 1, ty)) E(x0, y0, 2 * u + j(2), y1 - y0, { x: x0, y: y0, w: u, h: y1 - y0 });
      if (!wl(tx + 1, ty)) E(x1 - 2 * u - j(3), y0, 2 * u + j(3), y1 - y0, { x: x1 - u, y: y0, w: u, h: y1 - y0 });
      return; }
    g.imageSmoothingEnabled = false; g.drawImage(capSprite((tx + ty) % 4), x0, y0, x1 - x0, y1 - y0); g.imageSmoothingEnabled = true;
    const px = (x1 - x0) / PT, th = theme(), ed = sh(th.cap, 0.3);   // 바닥 쪽 옆 모서리에 빛 선(방이 닫혀 보이게)
    if (!isWall((map[ty] || '')[tx + 1]) && (map[ty] || '')[tx + 1] !== undefined) { g.fillStyle = ed; g.fillRect(x1 - px, y0, px, y1 - y0); }
    if (!isWall((map[ty] || '')[tx - 1]) && (map[ty] || '')[tx - 1] !== undefined) { g.fillStyle = ed; g.fillRect(x0, y0, px, y1 - y0); }
    if (ty > 0 && !isWall((map[ty - 1] || '')[tx]) && (map[ty - 1] || '')[tx] !== undefined) { g.fillStyle = ed; g.fillRect(x0, y0, x1 - x0, px); }   // 위쪽이 바닥이면 윗변에도 빛 선
  }

  // ---------------- 기둥·무덤 ----------------
  const pilCache = new Map();
  function pillar() {   // 14×31: 윗면 8 + 앞면 23
    const k = tkey(); if (pilCache.has(k)) return pilCache.get(k);
    const th = theme(), [cv, d] = mk(14, 31), r = rng(k.length * 37 + 11), P = (c, x, y, w = 1, h = 1) => { d.fillStyle = c; d.fillRect(x, y, w, h); };
    const b = th.wb[0], L = sh(b, 0.09), LL = sh(b, 0.16), D = sh(b, -0.28), DD = sh(b, -0.5);
    P(sh(b, 0.08), 0, 0, 14, 8); P(LL, 0, 0, 14, 1); P(D, 0, 7, 14, 1); P(sh(b, 0.15), 2, 2, 10, 4); P(D, 2, 5, 10, 1);   // 머리 윗면
    P(L, 0, 8, 14, 1); P(b, 0, 9, 14, 2); P(DD, 0, 11, 14, 1); P(D, 1, 12, 12, 1);   // 머리 장식
    for (let y = 13; y < 28; y++) { const row = Math.floor((y - 13) / 4), off = row % 2 ? 2 : 0;   // 기둥 몸
      for (let x = 2; x < 12; x++) { let c = x < 4 ? L : x > 9 ? D : b; if ((y - 13) % 4 === 3) c = DD; else if ((x + off) % 5 === 0 && x > 2 && x < 11) c = sh(c, -0.25); else if (r() < 0.08) c = sh(c, r() < 0.5 ? 0.1 : -0.1); P(c, x, y); } }
    P(LL, 2, 13, 1, 15);
    P(L, 1, 28, 12, 1); P(b, 0, 29, 14, 1); P(DD, 0, 30, 14, 1);   // 받침
    if (r() < 0.9) { let x = 7, y = 15; for (let i = 0; i < 7; i++) { P(DD, x, y); y++; if (r() < 0.4) x += r() < 0.5 ? 1 : -1; } }
    const W = th.wd;
    if (W === 'moss' || W === 'niche') for (let i = 0; i < 9; i++) P(r() < 0.5 ? '#2f4a2a' : '#4a7034', 1 + Math.floor(r() * 12), 26 + Math.floor(r() * 4));
    if (W === 'chain') { for (let y = 14; y < 26; y++) P(y % 3 ? '#6a6a74' : '#26262c', 5 + (y % 2), y); }
    if (W === 'ember') { for (let y = 16; y < 28; y++) if (y % 3) P(y % 6 === 2 ? '#ffb050' : '#b8461c', 8 + (y % 2), y); }
    if (W === 'gold' || W === 'banner') { P('#b8964a', 0, 9, 14, 1); P('#e0c070', 2, 9, 1, 1); P('#b8964a', 1, 28, 12, 1); }
    if (W === 'window') { P('#6a4a9a', 6, 18, 2, 4); P('#8a6ab8', 6, 18, 1, 1); }
    if (W === 'vein') for (let y = 13; y < 28; y += 2) P(y % 6 === 1 ? '#9a7ad0' : '#3a2a55', 6 + ((y >> 1) % 3), y);
    for (let y = 20; y < 31; y++) P(`rgba(0,0,0,${y < 24 ? 0.1 : y < 28 ? 0.2 : 0.3})`, 0, y, 14, 1);   // 밑동 때
    grade(cv); pilCache.set(k, cv); return cv;
  }
  let graveCv = null;
  function grave() {   // 10×15 둥근 묘비 + 새긴 십자 + 흙더미
    if (graveCv) return graveCv; const [cv, d] = mk(10, 15), P = (c, x, y, w = 1, h = 1) => { d.fillStyle = c; d.fillRect(x, y, w, h); };
    P('#4a4952', 2, 0, 6, 1); P('#4a4952', 1, 1, 8, 1); P('#44434c', 0, 2, 10, 10); P('#5a5964', 1, 1, 2, 1); P('#55545e', 0, 2, 1, 10); P('#33323a', 9, 2, 1, 10);
    P('#24232a', 4, 3, 2, 6); P('#24232a', 2, 5, 6, 2); P('#2f4a2a', 0, 9, 2, 2); P('#3e6034', 8, 10, 2, 1);
    P('#3a2e26', 0, 12, 10, 2); P('#2a221c', 0, 14, 10, 1); P('#4a3a2e', 1, 12, 3, 1);
    graveCv = grade(cv); return cv;
  }

  // ---------------- 마을 구조물(크게) ----------------
  let forgeCv = null, shrineCv = null;
  function forge() {   // 48×62: 돌 화덕 + 굴뚝 + 모루 + 무기 걸이
    if (forgeCv) return forgeCv; const [cv, d] = mk(48, 62), r = rng(404), P = (c, x, y, w = 1, h = 1) => { d.fillStyle = c; d.fillRect(x, y, w, h); };
    const brick = (x0, y0, w, h, cols, rh = 3) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { const row = Math.floor((y - y0) / rh), off = row % 2 ? 3 : 0; let c = cols[(row + Math.floor((x + off) / 6)) % cols.length];
      if ((y - y0) % rh === rh - 1 || (x + off) % 6 === 0) c = sh(cols[0], -0.45); else if (r() < 0.08) c = sh(c, -0.12); P(c, x, y); } };
    // 바닥 돌판(윗면 + 앞면)
    P('#3a3430', 0, 46, 48, 10); for (let i = 0; i < 40; i++) P(r() < 0.5 ? '#45403a' : '#2e2925', Math.floor(r() * 48), 46 + Math.floor(r() * 10)); P('#504840', 0, 46, 48, 1);
    brick(0, 56, 48, 6, ['#4a4038', '#443a33'], 3); P('#5a5048', 0, 56, 48, 1);
    // 굴뚝
    brick(19, 2, 10, 16, ['#544840', '#4c4139'], 3); P('#2a2420', 18, 0, 12, 3); P('#6a5c50', 18, 0, 12, 1); P('#0c0a09', 20, 1, 8, 1);
    P('#6a5c50', 19, 2, 1, 16); P('#2e2824', 28, 2, 1, 16);
    // 화덕 몸
    brick(12, 18, 24, 30, ['#5a4d43', '#52463d', '#5e5046'], 3);
    P('#6e6054', 11, 17, 26, 2); P('#3a3029', 11, 19, 26, 1); P('#6e6054', 12, 18, 1, 30); P('#2e2620', 35, 18, 1, 30);
    // 아궁이(아치)
    for (let y = 30; y < 46; y++) for (let x = 17; x < 31; x++) { const dx = x - 23.5, top = y - 34; if (top < 0 && dx * dx + (top * 1.6) ** 2 > 42) continue; P('#0e0806', x, y); }
    P('#7a6a5c', 16, 46, 16, 1); P('#3a2a20', 17, 44, 14, 2);
    // 숯 더미
    for (let i = 0; i < 14; i++) P(r() < 0.6 ? '#1a1210' : '#3a1a10', 32 + Math.floor(r() * 6), 47 + Math.floor(r() * 4));
    // 모루(그루터기 위)
    P('#4a3424', 4, 45, 9, 8); P('#5e4430', 4, 45, 9, 1); P('#3a281c', 12, 45, 1, 8); P('#2a1c12', 4, 52, 9, 1); P('#6a4c34', 5, 46, 1, 6);
    P('#5b5f6b', 2, 40, 14, 3); P('#7a7f8c', 2, 40, 14, 1); P('#3a3d46', 2, 42, 14, 1); P('#5b5f6b', 0, 40, 2, 1); P('#5b5f6b', 6, 43, 6, 2); P('#3a3d46', 6, 44, 6, 1);
    P('#2a1c12', 13, 38, 1, 2); P('#6a4c34', 12, 36, 3, 2);   // 망치
    // 무기 걸이
    P('#4a3424', 37, 26, 2, 26); P('#4a3424', 45, 26, 2, 26); P('#5e4430', 37, 28, 10, 2); P('#2a1c12', 37, 30, 10, 1); P('#5e4430', 37, 42, 10, 1);
    P('#9aa0ac', 40, 30, 1, 16); P('#c8ccd4', 40, 30, 1, 1); P('#b8964a', 39, 29, 3, 1); P('#5a3a24', 40, 27, 1, 2);   // 검
    P('#5a3a24', 43, 30, 1, 17); P('#7a7f8c', 42, 31, 3, 3); P('#5b5f6b', 41, 32, 1, 2); P('#a0a4ae', 44, 31, 1, 2);   // 도끼
    P('rgba(0,0,0,0.35)', 0, 53, 48, 3);
    forgeCv = grade(cv, 0.3, 0.86); return cv;
  }
  function shrine() {   // 48×70: 세 단 제단 + 둥근 비석 + 얼굴 없는 석상
    if (shrineCv) return shrineCv; const [cv, d] = mk(48, 70), r = rng(77), P = (c, x, y, w = 1, h = 1) => { d.fillStyle = c; d.fillRect(x, y, w, h); };
    const step = (x0, y0, w, top, fr) => { P('#3e3d48', x0, y0, w, top); P('#55545f', x0, y0, w, 1); for (let i = 0; i < w * top / 6; i++) P(r() < 0.5 ? '#46454f' : '#34333d', x0 + Math.floor(r() * w), y0 + 1 + Math.floor(r() * (top - 1)));
      for (let y = y0 + top; y < y0 + top + fr; y++) for (let x = x0; x < x0 + w; x++) { const row = Math.floor((y - y0 - top) / 3), off = row % 2 ? 4 : 0; P((y - y0 - top) % 3 === 2 || (x + off) % 8 === 0 ? '#1f1e25' : (r() < 0.1 ? '#2a2932' : '#302f38'), x, y); }
      P('#4a4955', x0, y0 + top, w, 1); };
    // 비석(뒤)
    for (let y = 0; y < 46; y++) for (let x = 13; x < 35; x++) { const dx = x - 23.5, dy = y - 11; if (y < 11 && dx * dx + dy * dy > 115) continue; P(x < 15 ? '#3c3b46' : x > 32 ? '#1e1d24' : (r() < 0.08 ? '#2a2932' : '#2f2e37'), x, y); }
    for (let y = 2; y < 11; y++) for (let x = 13; x < 35; x++) { const dx = x - 23.5, dy = y - 11, k = dx * dx + dy * dy; if (k <= 115 && k > 92) P('#44434e', x, y); }
    // 석상
    const st = ['#6a6874', '#5a5864', '#46444f', '#33323b'];
    for (let y = 8; y < 20; y++) { const hw = Math.min(6, 2 + (y - 8) * 0.6); for (let x = Math.round(23.5 - hw); x <= Math.round(23.5 + hw); x++) P(x < 22 ? st[0] : x > 25 ? st[2] : st[1], x, y); }   // 두건
    for (let y = 12; y < 19; y++) for (let x = 21; x < 27; x++) if ((x - 23.5) ** 2 / 7 + (y - 15.5) ** 2 / 10 < 1) P('#08080a', x, y);   // 얼굴 없는 어둠
    for (let y = 20; y < 46; y++) { const hw = 5 + (y - 20) * 0.22; for (let x = Math.round(23.5 - hw); x <= Math.round(23.5 + hw); x++) { let c = x < 21 ? st[0] : x > 26 ? st[2] : st[1]; if ((x === 21 || x === 26) && y > 30) c = st[3]; P(c, x, y); } }   // 망토
    P(st[0], 19, 24, 3, 3); P(st[0], 26, 24, 3, 3); P(st[1], 21, 26, 6, 3);   // 모은 손
    P('#7a7884', 23, 22, 2, 2); P('#8a8894', 20, 28, 8, 1); P('#3a3842', 20, 29, 8, 1);   // 칼자루·코등이
    P('#8a8894', 23, 30, 2, 15); P('#a8a6b2', 23, 30, 1, 15); P('#3a3842', 25, 30, 1, 15);   // 아래로 꽂은 칼
    // 계단 세 단
    step(10, 44, 28, 3, 3); step(5, 50, 38, 4, 4); step(0, 58, 48, 5, 7);
    // 제물: 작은 해골, 꽃잎 같은 천 조각
    P('#c4bca6', 8, 56, 3, 2); P('#141210', 8, 56); P('#141210', 10, 56); P('#6a1a1e', 36, 48, 3, 1);
    shrineCv = grade(cv, 0.35, 0.84); return cv;
  }
  const CANDLES = [[3, 56], [44, 56], [7, 48], [40, 48], [12, 42], [35, 42]];
  function drawBuilding(g, V, o, t) {   // o.ch F/H, 발자리 3칸×2줄(가운데 아래가 o)
    const big = o.ch === 'F' ? forge() : shrine(), x0 = V.sx((o.tx - 1) * TILE), x1 = V.sx((o.tx + 2) * TILE), s = (x1 - x0) / 48, yb = V.sy((o.ty + 1) * TILE), y0 = yb - big.height * s;
    g.imageSmoothingEnabled = false; g.drawImage(big, x0, y0, x1 - x0, big.height * s); g.imageSmoothingEnabled = true;
    const P = (c, x, y, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x0 + x * s, y0 + y * s, w * s, h * s); };
    if (o.ch === 'F') {   // 아궁이 불, 숯 깜빡임, 굴뚝 불티
      const f = 0.5 + 0.5 * Math.sin(t * 7) * Math.sin(t * 3.1);
      for (let y = 34; y < 46; y++) for (let x = 18; x < 30; x++) { const dx = Math.abs(x - 23.5), h = 46 - y, lim = 7 - dx * 0.9 + f * 2 + Math.sin(x * 1.7 + t * 9) * 1.2; if (h > lim) continue; P(h < lim * 0.35 ? '#ffd27a' : h < lim * 0.7 ? '#ff8a2a' : '#c8501e', x, y); }
      for (let i = 0; i < 4; i++) { const k = (t * 0.5 + i * 0.27) % 1; g.globalAlpha = 1 - k; P(i % 2 ? '#ffb050' : '#ff7a2a', 23 + Math.round(Math.sin(i * 5 + t * 2) * 2), Math.round(1 - k * 14)); }
      g.globalAlpha = 1; for (let i = 0; i < 5; i++) if (Math.sin(t * 4 + i * 2.1) > 0.3) P('#e2702a', 33 + (i * 3) % 5, 48 + (i % 3));
    } else {   // 비석의 룬이 숨 쉬듯 빛나고, 촛불이 일렁인다
      const a = 0.45 + 0.35 * Math.sin(t * 1.6); g.globalAlpha = a;
      for (const [x, y, w, h] of [[16, 14, 1, 6], [16, 22, 1, 4], [31, 16, 1, 5], [31, 24, 1, 6], [17, 34, 2, 1], [29, 36, 2, 1], [23, 4, 2, 1], [22, 6, 4, 1]]) P('#9ab4ff', x, y, w, h);
      g.globalAlpha = 1;
      for (const [x, y] of CANDLES) { P('#d4c8a2', x, y - 3, 1, 3); P('#8a7e60', x, y - 1, 1, 1); const fl = Math.sin(t * 11 + x) > 0; P(fl ? '#ffd27a' : '#ff9a40', x, y - 5, 1, 2); if (fl) P('#ff8a2a', x, y - 6); }
    }
    return { cx: (x0 + x1) / 2, top: y0 };
  }

  // ---------------- 횃불 ----------------
  function torch(g, x, y, z, t, seed) {   // 쇠 받침 + 3장면 불꽃 도트
    const s = SC * z, P = (c, a, b, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x + a * s, y + b * s, w * s, h * s); };
    P('#1a1a20', -1, 0, 2, 4); P('#4a4a54', -1, 0, 1, 4); P('#2a2a32', -2, -1, 4, 1); P('#5a5a64', -2, -1, 1, 1); P('#4a3020', -1, -2, 2, 1);
    const f = Math.floor(t * 10 + seed) % 3;
    const F = [[[-1, -5, 2, 3, '#ff8a2a'], [0, -6, 1, 1, '#ff8a2a'], [-1, -4, 2, 2, '#ffd27a']], [[-1, -6, 2, 4, '#ff8a2a'], [-1, -7, 1, 1, '#c8501e'], [0, -4, 1, 2, '#ffd27a']], [[-1, -5, 2, 3, '#ff8a2a'], [1, -6, 1, 2, '#c8501e'], [-1, -4, 1, 2, '#ffd27a']]][f];
    for (const [a, b, w, h, c] of F) P(c, a, b, w, h);
  }

  // ---------------- 창 꾸미기: 쇠 테두리·청동 리벳·돌 바탕을 도트로 찍어 CSS에 입힌다 ----------------
  function uiSkin() {
    const url = cv => cv.toDataURL();
    const frame = (n, gold) => {   // n=24(큰 틀) 또는 12(단추). 가장자리만 그리고 가운데는 비우거나 어두운 바탕
      const [cv, d] = mk(n, n), P = (c, x, y, w = 1, h = 1) => { d.fillStyle = c; d.fillRect(x, y, w, h); }, k = n / 3, big = n > 12;
      const iron = gold ? '#5a4a2c' : '#2c2822', hi = gold ? '#a08048' : '#4e463a', lo = gold ? '#2a2010' : '#14120e';
      if (!big) { P('#0f0d0a', 0, 0, n, n); for (let i = 0; i < 14; i++) P('#17140f', Math.floor(Math.random() * n), Math.floor(Math.random() * n)); }
      P('#050404', 0, 0, n, 1); P('#050404', 0, n - 1, n, 1); P('#050404', 0, 0, 1, n); P('#050404', n - 1, 0, 1, n);
      const t = big ? 3 : 1; P(iron, 1, 1, n - 2, t); P(iron, 1, n - 1 - t, n - 2, t); P(iron, 1, 1, t, n - 2); P(iron, n - 1 - t, 1, t, n - 2);
      P(hi, 1, 1, n - 2, 1); P(hi, 1, 1, 1, n - 2); P(lo, 1, n - 2, n - 2, 1); P(lo, n - 2, 1, 1, n - 2);
      if (big) { P('#050404', 4, 4, n - 8, 1); P('#050404', 4, n - 5, n - 8, 1); P('#050404', 4, 4, 1, n - 8); P('#050404', n - 5, 4, 1, n - 8);
        P('#3a2e1a', 5, 5, n - 10, 1); P('#3a2e1a', 5, 5, 1, n - 10); }
      const cs = big ? 7 : 3;   // 모서리 청동 장식
      for (const [x, y] of [[0, 0], [n - cs, 0], [0, n - cs], [n - cs, n - cs]]) {
        P('#050404', x, y, cs, cs); P(gold ? '#b8964a' : '#7a6236', x + 1, y + 1, cs - 2, cs - 2); P(gold ? '#e8c878' : '#a8884a', x + 1, y + 1, cs - 2, 1); P('#3a2a12', x + 1, y + cs - 2, cs - 2, 1);
        if (big) { P('#2a1e0c', x + 3, y + 3, 1, 1); P(gold ? '#fff0b0' : '#d8b870', x + 2, y + 2, 1, 1); } }
      return url(cv);
    };
    const [sc, sd] = mk(48, 48), r = rng(9);   // 돌 바탕
    sd.fillStyle = '#121110'; sd.fillRect(0, 0, 48, 48);
    for (const [x, y, w, h] of [[0, 0, 20, 14], [20, 0, 28, 14], [0, 14, 12, 18], [12, 14, 22, 18], [34, 14, 14, 18], [0, 32, 26, 16], [26, 32, 22, 16]]) {
      const b = pick(r, ['#171513', '#151412', '#191715']); sd.fillStyle = b; sd.fillRect(x, y, w - 1, h - 1);
      for (let i = 0; i < w * h / 7; i++) { sd.fillStyle = r() < 0.5 ? '#1d1b18' : '#100f0d'; sd.fillRect(x + Math.floor(r() * (w - 1)), y + Math.floor(r() * (h - 1)), 1, 1); }
      sd.fillStyle = '#201e1a'; sd.fillRect(x, y, w - 1, 1); sd.fillStyle = '#0a0908'; sd.fillRect(x, y + h - 1, w, 1); sd.fillRect(x + w - 1, y, 1, h); }
    // 차분한 틀: 가는 검은 선 + 어두운 청동 한 줄, 모서리만 작은 꺾쇠(리벳·두꺼운 쇠 없음)
    const thin = (gold) => { const n = 12, [cv, d] = mk(n, n), P = (c, x, y, w = 1, h = 1) => { d.fillStyle = c; d.fillRect(x, y, w, h); };
      P('#050404', 0, 0, n, n); P('#0b0a08', 1, 1, n - 2, n - 2);
      const ln = gold ? '#6a5530' : '#2e281e'; P(ln, 1, 1, n - 2, 1); P(ln, 1, n - 2, n - 2, 1); P(ln, 1, 1, 1, n - 2); P(ln, n - 2, 1, 1, n - 2);
      const cr = gold ? '#a8884a' : '#5a4a2c'; for (const [x, y, dx, dy] of [[1, 1, 1, 1], [n - 2, 1, -1, 1], [1, n - 2, 1, -1], [n - 2, n - 2, -1, -1]]) { P(cr, x, y); P(cr, x + dx, y); P(cr, x, y + dy); }
      P('#0b0a08', 3, 3, n - 6, n - 6); return url(cv); };
    const F = thin(false), FG = thin(true);
    for (let i = 0; i < 48 * 48 / 3; i++) { sd.fillStyle = 'rgba(0,0,0,0.25)'; sd.fillRect(Math.floor(r() * 48), Math.floor(r() * 48), 1, 1); }   // 돌 무늬를 더 가라앉힘
    const ST = url(sc);
    const css = `
      #menu.sm-panel, #shrine, #loadout { background: radial-gradient(ellipse at 50% 35%, rgba(0,0,0,0.45), rgba(0,0,0,0.88)), url(${ST}) repeat !important; background-size: auto, 144px !important; image-rendering: pixelated; }
      .sm-body, .sh-info, .ds-right { border: 8px solid transparent !important; border-image: url(${F}) 4 fill / 8px stretch !important; background: none !important; image-rendering: pixelated; box-shadow: 0 10px 30px rgba(0,0,0,0.6); }
      .sm-x, .sh-x, .sh-close, .lo-wrap .lo-back, .lo-wrap .lo-go, .lo-wrap .lo-rec, .ds-btn, .wk-btn { border: 6px solid transparent !important; border-image: url(${F}) 4 fill / 6px stretch !important; background: none !important; image-rendering: pixelated; }
      .sm-item.t-go, .sh-go { border: 6px solid transparent !important; border-image: url(${FG}) 4 fill / 6px stretch !important; background: none !important; color: #f2e6c4 !important; image-rendering: pixelated; }
      .sm-item:not(.t-go) { background: linear-gradient(90deg, rgba(30,26,20,0.55), rgba(0,0,0,0)) !important; border: 0 !important; border-left: 2px solid #1e1a14 !important; }
      .sm-item.on:not(.t-go), .sm-item:not(.t-go):active { color: #efe3c2 !important; border-left-color: #a8884a !important; background: linear-gradient(90deg, rgba(80,62,34,0.45), rgba(0,0,0,0)) !important; }
      .sm-cap { letter-spacing: 4px; color: #a8884a !important; text-shadow: 0 1px 0 #000; }
      .sm-h, .sh-info b, .ds-h { text-shadow: 0 2px 0 #000; }
      .sm-body hr, .sh-rule { height: 1px !important; background: linear-gradient(90deg, #6a5530, rgba(106,85,48,0.15) 70%, transparent) !important; }`;
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  }
  try { uiSkin(); } catch (e) {}
  return { PT, SC, theme, floor, drawFace, drawCap, pillar, grave, drawBuilding, torch };
})();
