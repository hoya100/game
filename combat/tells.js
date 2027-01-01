// v10 전조와 함정 연출: 붉은 사각형·원 대신 땅이 먼저 반응한다.
// - 돌진: 적 발밑에서 길을 따라 땅이 갈라지며 잔돌이 튄다 / 쏘기: 손끝에 빛이 모인다 / 내려찍기: 맞을 자리에 금이 번지고 가장자리에 잔돌이 떤다
// - 함정과 광역기는 단계마다 다르다: 돌 가시 / 독 거품 / 물기둥 / 성채 파편 / 보랏빛 촛불 / 불기둥 / 그림자 가시 / 거울 조각 / 심연 / 왕의 밤
// 판정(언제, 어디가 맞는지)은 그대로다. 그리기와 소리만 바꾼다. 모두 3px 도트.
'use strict';
const TELL = (() => {
  const U = 3;   // 도트 한 칸(세상 좌표)
  const rng = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = (t + Math.imul(t ^ t >>> 7, 61 | t)) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
  // crack: 금 속 빛(어두운 → 밝은), dirt: 번지는 바닥 색, rub: 가장자리 잔돌, col: 솟는 것(바깥 → 속), shape: plume(기둥) | spike(가시)
  const KIND = {
    stone:  { crack: ['#0a0908', '#8a7a60', '#e8d8b0'], dirt: '#0b0a09', rub: '#a89c84', col: ['#1c1a18', '#4a443c', '#857a68', '#c8bca0'], shape: 'spike', dust: '#8a8070' },
    poison: { crack: ['#0c1408', '#5a8a2a', '#c8f070'], dirt: '#142008', rub: '#8ab050', col: ['#16240a', '#3f6a1c', '#7ab03a', '#d8f890'], shape: 'plume', dust: '#7aa040' },
    water:  { crack: ['#0a1824', '#4a88b8', '#d0f0ff'], dirt: '#0a1c2c', rub: '#90c0dc', col: ['#143048', '#2f6a98', '#78b8e0', '#f0fcff'], shape: 'plume', dust: '#90c8e8', wave: true },
    candle: { crack: ['#140a20', '#7a4ac0', '#e8d0ff'], dirt: '#160c24', rub: '#a880d8', col: ['#2a1448', '#6a3ab0', '#b080f0', '#fff0ff'], shape: 'plume', dust: '#b090e0', sigil: true },
    fire:   { crack: ['#2a0a04', '#e05010', '#ffe080'], dirt: '#3a0e04', rub: '#c0501c', col: ['#5a1206', '#d04010', '#ff9a28', '#fff4b0'], shape: 'plume', dust: '#ff9040', glow: true },
    shadow: { crack: ['#020204', '#3a4060', '#a8b4d8'], dirt: '#04040a', rub: '#5a6484', col: ['#030308', '#14162a', '#343c60', '#98a4d0'], shape: 'spike', dust: '#4a5070', pool: true },
    glass:  { crack: ['#101820', '#88a0c0', '#ffffff'], dirt: '#0c1018', rub: '#c0d0e8', col: ['#24344c', '#6a88b0', '#b8d0ec', '#ffffff'], shape: 'spike', dust: '#d0e0f8' },
    void:   { crack: ['#050208', '#5a2a90', '#c898ff'], dirt: '#080410', rub: '#7a4ab0', col: ['#06020c', '#24103c', '#5a2a90', '#c090ff'], shape: 'spike', dust: '#7a48b8', pool: true },
    night:  { crack: ['#060410', '#8a6a28', '#ffe090'], dirt: '#0a0818', rub: '#a88848', col: ['#080614', '#241c48', '#6a5490', '#ffe0a0'], shape: 'spike', dust: '#b09050', pool: true },
    blade:  { crack: ['#181c24', '#8a94ac', '#ffffff'], dirt: '#0c0e14', rub: '#b8c4dc', col: ['#24282e', '#5a6474', '#a8b4c8', '#ffffff'], shape: 'spike', dust: '#c0c8d8' },
  };
  const BY_STAGE = [null, 'stone', 'poison', 'water', 'stone', 'candle', 'fire', 'shadow', 'glass', 'void', 'night'];
  const stageKind = () => S && S.mode === 'dungeon' ? BY_STAGE[S.stage] || 'stone' : 'stone';
  const kindOf = s => s.fire ? 'fire' : s.arc ? 'blade' : s.src ? 'stone' : stageKind();
  const FR = 8, cache = new Map();
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return [c, c.getContext('2d')]; };
  // ---- 바닥에 번지는 금(내려찍기·불길 자리). f = 0..7 진행 ----
  function decal(kind, r, arc, seed, f) {
    const R = Math.max(5, Math.round(r / U)), key = kind + R + '|' + (arc ? arc.toFixed(2) : '') + '|' + seed + '|' + f; if (cache.has(key)) return cache.get(key);
    if (cache.size > 500) cache.clear();
    const K = KIND[kind], n = R * 2 + 3, [c, d] = cv(n, n), o = R + 1, k = (f + 1) / FR, rn = rng(seed * 977 + R * 31 + 5), px = (x, y, col, a = 1) => { d.globalAlpha = a; d.fillStyle = col; d.fillRect(Math.round(x) + o, Math.round(y) + o, 1, 1); };
    const inA = (x, y) => !arc || Math.abs(Math.atan2(y, x)) <= arc;
    // 1) 바닥이 어둡게(또는 달아올라) 번진다
    for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const q = Math.hypot(x, y) / R; if (q > 1 || !inA(x, y)) continue; const b = BAY[(y & 3) * 4 + (x & 3)];
      const I = K.pool ? (q < k ? 0.95 : 0.25) : arc ? 0.2 + 0.25 * k : (1 - q * 0.75) * (0.35 + 0.65 * k); if (I > b) px(x, y, K.dirt, K.pool ? 0.8 : 0.62);
      if (K.glow && (1 - q) * k * 1.1 > b) px(x, y, q < 0.35 * k ? '#ff9a30' : '#a83008', 0.75);
      if (K.pool && q > k - 0.12 && q < k && b < 0.6) px(x, y, K.crack[1], 0.9); }
    // 2) 금: 가운데에서 뻗어 가장자리에 닿으면 터진다
    if (K.wave) { for (let i = 0; i < 4; i++) { const q = ((i / 4 + k * 0.9) % 1) * R; for (let a = 0; a < 6.283; a += 1 / Math.max(3, q)) if (rn() < 0.72) px(Math.cos(a) * q, Math.sin(a) * q, i % 2 ? K.crack[1] : K.crack[2], 0.35 + 0.5 * k); } }
    else { const N = arc ? Math.max(3, Math.round(arc * 7)) : 7 + Math.min(5, R >> 3);
      for (let i = 0; i < N; i++) { let a = arc ? -arc + (i + 0.5) / N * arc * 2 : i / N * 6.283 + rn() * 0.5, x = 0, y = 0; const L = (arc ? 1 : 0.8 + rn() * 0.25) * R * Math.min(1, k * 1.15), bend = arc ? 0.12 : 0.7;
        for (let s = 0; s < L; s++) { if (rn() < 0.3) a += (rn() - 0.5) * bend; x += Math.cos(a); y += Math.sin(a); if (Math.hypot(x, y) > R || !inA(x, y)) break; const e = s / R;
          if (!arc) { px(x + 1, y, K.crack[0], 0.9); px(x, y + 1, K.crack[0], 0.9); }
          px(x, y, e < k * 0.55 ? K.crack[2] : K.crack[1], arc ? 0.25 + 0.6 * k * e : 0.55 + 0.45 * k);
          if (!arc && rn() < 0.06 && s > 3) { let a2 = a + (rn() < 0.5 ? 0.9 : -0.9), bx = x, by = y; for (let j = 0; j < R * 0.3 * k; j++) { bx += Math.cos(a2); by += Math.sin(a2); if (Math.hypot(bx, by) > R) break; px(bx, by, K.crack[1], 0.7); } } } } }
    if (K.sigil) for (let i = 0; i < 16; i++) if (i / 16 < k) { const a = i / 16 * 6.283, x = Math.cos(a) * R * 0.86, y = Math.sin(a) * R * 0.86; for (let j = 0; j < 7; j++) px(x + (rn() * 4 - 2), y + (rn() * 4 - 2), K.crack[2], 0.9); }   // 둘레에 글자가 하나씩 켜진다
    // 3) 가장자리: 잔돌이 떤다(어디까지 맞는지 읽힌다)
    const per = Math.round(R * (arc ? arc * 2 : 6.283));
    for (let i = 0; i < per; i++) { if (rn() > 0.3 + 0.35 * k) continue; const a = arc ? -arc + i / per * arc * 2 : i / per * 6.283, q = R - rn() * 1.6; px(Math.cos(a) * q, Math.sin(a) * q, rn() < 0.3 ? K.crack[2] : K.rub, 0.55 + 0.45 * k); }
    if (arc) for (const s of [-1, 1]) for (let q = R * 0.25; q < R; q += 1) if (rn() < 0.35 * k + 0.1) px(Math.cos(arc * s) * q, Math.sin(arc * s) * q, K.rub, 0.5);
    d.globalAlpha = 1; cache.set(key, c); return c;
  }
  const seedOf = (x, y) => (Math.abs(Math.round(x * 7 + y * 13)) % 4) + 1;
  function drawDecal(g, kind, x, y, r, arc, a, k, al = 1) {
    const R = Math.max(5, Math.round(r / U)), c = decal(kind, r, arc, seedOf(x, y), Math.max(0, Math.min(FR - 1, Math.floor(k * FR)))), n = c.width * U, o = g.imageSmoothingEnabled, ga = g.globalAlpha;
    g.imageSmoothingEnabled = false; g.globalAlpha = ga * al;
    if (arc) { g.save(); g.translate(x, y); g.rotate(a); g.drawImage(c, -n / 2, -n / 2, n, n); g.restore(); } else g.drawImage(c, Math.round((x - n / 2) / U) * U, Math.round((y - n / 2) / U) * U, n, n);
    g.globalAlpha = ga; g.imageSmoothingEnabled = o;
  }
  // ---- 솟는 것: 기둥(불·물·독·빛) / 가시(돌·그림자·유리·밤). 8장짜리 도트 그림 ----
  function rise(kind, f, v) {
    const key = 'r' + kind + f + v; if (cache.has(key)) return cache.get(key);
    const K = KIND[kind], w = 17, h = 46, [c, d] = cv(w, h), rn = rng(v * 131 + 9), k = f / (FR - 1), cx = 8, px = (x, y, col) => { d.fillStyle = col; d.fillRect(x, y, 1, 1); };
    if (K.shape === 'plume') {
      const env = kind === 'fire' ? Math.sin(Math.min(1, k * 1.15 + 0.12) * Math.PI) : Math.sin(Math.min(1, k * 1.05 + 0.1) * Math.PI), H = (h - 4) * (0.75 + v * 0.08) * Math.max(0.08, env), base = kind === 'fire' ? 6.5 : 4.6;
      for (let y = 0; y < H; y++) { const q = y / H, wob = Math.sin(y * 0.42 + f * 1.9 + v * 2) * (0.6 + q * 2.1) * (kind === 'water' ? 0.25 : 1), wd = base * (kind === 'water' ? 0.95 + 0.75 * Math.pow(q, 3) - 0.35 * Math.sin(q * 3.1) : Math.pow(1 - q, 0.62)) + 0.5;
        for (let x = -8; x <= 8; x++) { const e = Math.abs(x - wob) / wd; if (e > 1) continue; const b = BAY[((y + f * 3) & 3) * 4 + (x + 8 & 3)], heat = (1 - e) * 1.25 + (1 - q) * 0.7 - k * 0.55, i = Math.floor(heat * 2.4 + b - 0.35); if (i < 0) continue; if (q > 0.72 && b > 1.25 - q) continue;
          px(cx + x, h - 2 - y, K.col[Math.min(3, i)]); } }
      for (let i = 0; i < 9; i++) { const y = H * (0.6 + rn() * 0.6) + k * 6, x = cx + (rn() - 0.5) * 14; if (y < h - 2) px(Math.round(x), Math.round(h - 2 - y), K.col[2 + (i & 1)]); }   // 튀는 불티·물방울
    } else {
      const up = k < 0.18 ? k / 0.18 : k > 0.62 ? 1 - (k - 0.62) / 0.38 : 1, L = [[0, 1, 4.2], [-5, 0.58, 2.8], [5, 0.66, 3], [-2, 0.4, 2], [3, 0.36, 2]];
      for (const [ox, hh, wd] of L) { const H = (h - 8) * hh * (0.72 + v * 0.1) * Math.max(0, up), lean = ox * 0.16 + (v - 1) * 0.5;
        for (let y = 0; y < H; y++) { const q = y / H, ww = wd * (1 - q), mx = cx + ox + lean * q * 3; for (let x = Math.ceil(mx - ww); x <= mx + ww; x++) { const s = (x - mx) / (ww || 1); px(x, h - 2 - y, s < -0.45 ? K.col[2] : s < 0.05 ? (q > 0.7 ? K.col[3] : K.col[2]) : s < 0.6 ? K.col[1] : K.col[0]); } if (q > 0.86) px(Math.round(mx), h - 2 - y, K.col[3]); } }
    }
    cache.set(key, c); return c;
  }
  // ---- 터지는 순간 ----
  // v11.4 적의 탄: 보스마다 다른 모양은 그대로 두고, 붉은 주황 꼬리와 거의 흰 심지를 둘러 어둠에 묻히지 않게(내 탄과 색이 겹치지 않는다)
  let shotGlow = null;
  function shotTrail(g, b) {
    if (!shotGlow) { shotGlow = document.createElement('canvas'); shotGlow.width = shotGlow.height = 64; const q = shotGlow.getContext('2d'), r = q.createRadialGradient(32, 32, 0, 32, 32, 32); [[0, 'rgba(255,150,80,.85)'], [.3, 'rgba(255,84,40,.5)'], [1, 'rgba(200,30,20,0)']].forEach(a => r.addColorStop(a[0], a[1])); q.fillStyle = r; q.fillRect(0, 0, 64, 64); }
    const a = Math.atan2(b.vy * VIEW.K, b.vx), r = b.r, far = Math.min(r * 9, Math.hypot(b.vx, b.vy) * .2); g.save(); g.translate(b.x, b.y); g.rotate(a); g.globalCompositeOperation = 'lighter'; g.drawImage(shotGlow, -r * 3.4, -r * 3.4, r * 6.8, r * 6.8);
    for (let i = 0; i < 4; i++) { const k = (4 - i) / 4, w = r * (.24 + i * .2), L = far * k; g.fillStyle = ['#8c2412', '#c03a18', '#ff6a2c', '#ffc890'][i]; g.globalAlpha = .55 + i * .12; const n = Math.ceil(L / 4), ww = r * 1.1 * k * .8; for (let j = 0; j < n; j++) { const u = 1 - j / n, hh = Math.max(1.4, Math.round(ww * u)); g.fillRect(-j * 4 - 4, -hh / 2 + Math.sin(S.t * 30 - j) * .5 * j / n, 4, hh); } }
    g.restore();
  }
  function shotCore(g, b) { if (b.r > 7 || b.col || b.silence) return; const r = b.r;   // 보스 탄은 제 모양에 이미 밝은 심지가 있다
     g.save(); g.translate(b.x, b.y); g.rotate(Math.atan2(b.vy * VIEW.K, b.vx)); g.fillStyle = '#ff9a50'; const h = r * .1; g.fillRect(h - r * 1.1, -r * .3, r * 2.5, r * .6); g.fillStyle = '#fff4e2'; g.fillRect(h - r * .7, -r * .16, r * 2.3, r * .32); g.restore(); }
  function impact(o) {   // {x,y,r,kind,arc,a}
    const L = S.impacts || (S.impacts = []); if (L.length > 40) L.shift();
    const rn = rng(Math.round(o.x * 3 + o.y * 7)), pts = [];
    if (!o.arc) { const n = Math.min(14, 1 + Math.round(o.r / 13)); for (let i = 0; i < n; i++) { const a = i * 2.4 + rn() * 0.6, q = i ? Math.sqrt(i / n) * o.r * 0.82 : 0; pts.push({ x: o.x + Math.cos(a) * q, y: o.y + Math.sin(a) * q, v: Math.floor(rn() * 3), dl: q / o.r * 0.1, s: 1.15 - q / o.r * 0.45 }); } pts.sort((a, b) => a.y - b.y); }
    L.push(Object.assign({ t: 0, max: 0.62, pts }, o));
    const K = KIND[o.kind], A = o.arc; for (let i = 0; i < 12; i++) { const a = A ? o.a + (Math.random() - 0.5) * 2 * A : Math.random() * 6.283, q = Math.random() * o.r; addPart(o.x + Math.cos(a) * q, o.y + Math.sin(a) * q, 4, Math.cos(a) * 90, Math.sin(a) * 90, 90 + Math.random() * 170, 0.45 + Math.random() * 0.4, i % 3 ? K.dust : K.crack[2], 2.4, i % 2 === 0); }
  }
  function drawImpactFloor(g) { if (typeof BFX !== 'undefined') return BFX.impFloor(g); for (const o of S.impacts || []) drawDecal(g, o.kind, o.x, o.y, o.r, o.arc, o.a, 0.99, Math.max(0, 1 - o.t / o.max) * (o.arc ? 0.5 : 0.9));
    for (const o of S.impacts || []) if (o.arc && o.t < 0.2) { const k = o.t / 0.2, e = o.a - o.arc + o.arc * 2 * Math.min(1, k * 1.6);   // 칼날이 지나간 흰 자국
      g.setLineDash([9, 3]); for (let i = 0; i < 4; i++) { g.strokeStyle = i ? `rgba(200,214,240,${(1 - k) * (0.7 - i * 0.15)})` : `rgba(255,255,255,${1 - k})`; g.lineWidth = 4; g.beginPath(); g.arc(o.x, o.y, Math.max(4, o.r - 4 - i * 9), Math.max(o.a - o.arc, e - 0.9 + i * 0.12), Math.max(o.a - o.arc, e)); g.stroke(); } g.setLineDash([]); } }
  function drawImpactUp(g) { if (typeof BFX !== 'undefined') { BFX.overSlams(g); return BFX.impUp(g); } const sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false;
    for (const o of S.impacts || []) for (const q of o.pts) { const t = o.t - q.dl; if (t < 0 || t > 0.52) continue; const c = rise(o.kind, Math.min(FR - 1, Math.floor(t / 0.52 * FR)), q.v), s = U * q.s; standT(q.x, q.y, 0); g.drawImage(c, q.x - c.width * s / 2, q.y - c.height * s + 4, c.width * s, c.height * s); }
    g.imageSmoothingEnabled = sm; }
  // ---- 돌진 길: 발밑에서 앞으로 땅이 갈라진다 ----
  const dot = (g, x, y, w, col, a) => { g.globalAlpha = a; g.fillStyle = col; g.fillRect(Math.round(x / U) * U, Math.round(y / U) * U, w, w); };
  ART.telegraph = function (g, x, y, aim, len, w, k) {
    const K = KIND[stageKind()], c = Math.cos(aim), s = Math.sin(aim), ga = g.globalAlpha;
    if (w <= 12) {   // 쏘기: 겨눈 쪽 손끝으로 빛 알갱이가 모인다
      const hx = x + c * 26, hy = y + s * 26, z = 3 + Math.round(k * 2) * 3;
      for (let i = 0; i < 7; i++) { const u = ((S.t * 1.7 + i / 7) % 1), q = (1 - u) * 34 + 3, a = i * 2.4 + S.t; dot(g, hx + Math.cos(a) * q, hy + Math.sin(a) * q, U, K.crack[1], ga * k * u); }
      for (let i = 1; i <= 4; i++) dot(g, hx + c * i * 13 * k, hy + s * i * 13 * k, U, K.crack[2], ga * k * (0.65 - i * 0.12));   // 겨눈 쪽으로 짧게 흘러나온다
      dot(g, hx - z / 2, hy - z / 2, z, '#ffffff', ga * (0.35 + 0.65 * k)); dot(g, hx - z / 2 - U, hy - 1, U, K.crack[2], ga * k); dot(g, hx + z / 2, hy - 1, U, K.crack[2], ga * k); dot(g, hx - 1, hy - z / 2 - U, U, K.crack[2], ga * k); dot(g, hx - 1, hy + z / 2, U, K.crack[2], ga * k);
      g.globalAlpha = ga; return; }
    const rn = rng(Math.round(x) * 31 + Math.round(y)), L = len * Math.min(1, k * 1.25), at = (u, v) => [x + c * u - s * v, y + s * u + c * v]; let v = 0;
    for (let u = 12; u < len; u += 6) { const r1 = rn(), r2 = rn(), r3 = rn(), r4 = rn(); v = Math.max(-w * 0.22, Math.min(w * 0.22, v + (r1 - 0.5) * 11)); if (u > L) continue; const near = 1 - u / len * 0.45, [px, py] = at(u, v);
      dot(g, px, py + U, U * 2, K.crack[0], ga * near); dot(g, px, py, U, u > L - 40 ? K.crack[2] : K.crack[1], ga * Math.min(1, (0.65 + 0.6 * k) * near)); if (r4 < 0.6) dot(g, px + (r1 - 0.5) * 8, py + (r2 - 0.5) * 8, U, K.crack[1], ga * 0.75 * near);
      if (r2 < 0.22) for (let j = 1; j < 4; j++) { const [bx, by] = at(u + j * 5, v + (r3 < 0.5 ? -1 : 1) * j * 5); dot(g, bx, by, U, K.crack[1], ga * 0.6 * near * k); }
      if (r3 < 0.7) { const j = Math.sin(S.t * 38 + u) * 1.6 * k, [ex, ey] = at(u, (r4 < 0.5 ? -1 : 1) * w * (0.44 + r1 * 0.08)); dot(g, ex, ey + j, U, K.rub, ga * (0.4 + 0.6 * k) * near); } }   // 길 가장자리 잔돌이 떤다
    g.globalAlpha = ga;
  };
  ART.slam = (g, s, k) => drawDecal(g, kindOf(s), s.x, s.y, s.r, s.arc, s.a || 0, Math.max(0, Math.min(0.99, k)));
  ART.ringTell = function (g, b, k) {   // 파동 전조: 먼지와 잔돌이 몸으로 끌려 든다
    const K = KIND[stageKind()], ga = g.globalAlpha; for (let i = 0; i < 34; i++) { const a = i * 2.399 + k * 1.2, u = ((k * 1.6 + i * 0.37) % 1), q = b.r + 6 + (1 - u) * 95; dot(g, b.x + Math.cos(a) * q, b.y + Math.sin(a) * q, i % 4 ? U : U * 2, i % 3 ? K.rub : K.crack[2], ga * (0.3 + 0.7 * u) * (0.4 + 0.6 * k)); }
    drawDecal(g, stageKind(), b.x, b.y, b.r + 22, 0, 0, Math.min(0.99, k), 0.9); g.globalAlpha = ga; };
  ART.hazRing = function (g, h) {   // 퍼지는 파동: 땅이 물결치듯 들린다(도트 겹줄)
    const K = KIND[h.col === '170,90,255' ? 'candle' : stageKind()], ga = g.globalAlpha, bell = h.bell, L = bell ? ['#5a4418', '#c89a40', '#ffe8a8'] : [K.col[0], K.crack[1], K.crack[2]], arc = r => { g.beginPath(); g.arc(h.x, h.y, Math.max(2, r), 0, 7); g.stroke(); };
    g.lineDashOffset = -h.r * 0.7; const a = h.soft ? 0.5 : 1;
    g.globalAlpha = ga * 0.55 * a; g.strokeStyle = L[0]; g.lineWidth = h.band * 2; arc(h.r);
    g.globalAlpha = ga * 0.85 * a; g.setLineDash([12, 6, 6, 3]); g.strokeStyle = L[1]; g.lineWidth = 6; arc(h.r - h.band * 0.3); g.setLineDash([6, 9]); arc(h.r - h.band * 0.8);
    g.globalAlpha = ga * a; g.setLineDash([15, 3]); g.strokeStyle = L[2]; g.lineWidth = 3; arc(h.r + h.band * 0.5); if (bell) arc(h.r - h.band * 0.2);
    g.setLineDash([]); g.globalAlpha = ga; };
  // ---- 눈빛: 덮치기 직전 머리 위에서 한 번 번쩍인다 ----
  function glint(g, e, k) { if (k < 0.5) return; const q = (k - 0.5) / 0.5, n = Math.round(Math.sin(Math.min(1, q * 1.2) * Math.PI) * 4); standT(e.x, e.y, e.r * 2); const x = e.x + e.r * 0.35, y = e.y - e.r * 0.5, C = '#ffffff', p = (a, b, al) => { g.globalAlpha = al; g.fillStyle = C; g.fillRect(x + a * U, y + b * U, U, U); };
    p(0, 0, 1); for (let i = 1; i <= n; i++) { const al = 1 - i / (n + 1) * 0.7; p(i, 0, al); p(-i, 0, al); p(0, i, al); p(0, -i, al); } g.globalAlpha = 1; }

  // ---- 연결: 갱신 ----
  const _haz = updateHazards;
  updateHazards = function (dt) {
    for (const s of S.slams) { const K = KIND[kindOf(s)]; if (s.t - dt <= 0) { if (typeof BFX !== 'undefined') { BFX.impact(s); if (s.sword) BFX.push('stuck', { x: s.x, y: s.y, t: 0, max: 5 }, 14); } else impact({ x: s.x, y: s.y, r: s.r, arc: s.arc, a: s.a, kind: kindOf(s) }); if (s.fire) SND.burst('fire', 40); }
      else if (Math.random() < dt * 22) { const a = s.arc ? s.a + (Math.random() - 0.5) * 2 * s.arc : Math.random() * 6.283, q = Math.sqrt(Math.random()) * s.r, k = 1 - s.t / s.max; addPart(s.x + Math.cos(a) * q, s.y + Math.sin(a) * q, 2, 0, 0, 30 + 90 * k, 0.45, Math.random() < 0.3 ? K.crack[2] : K.dust, 2, !!K.glow || Math.random() < 0.3); } }
    _haz(dt);
    for (const h of S.rings) if (!h.soft && Math.random() < dt * 60) { const K = KIND[stageKind()], a = Math.random() * 6.283; addPart(h.x + Math.cos(a) * h.r, h.y + Math.sin(a) * h.r, 3, Math.cos(a) * 40, Math.sin(a) * 40, 80 + Math.random() * 70, 0.4, h.bell ? '#ffe0a0' : K.dust, 2.4, h.bell); }
    for (const e of S.enemies) if ((e.state === 'windup' || e.state === 'dash') && Math.random() < dt * 26) { const K = KIND[stageKind()], b = (e.state === 'dash' ? Math.atan2(e.vy, e.vx) : e.aim) + Math.PI + (Math.random() - 0.5); addPart(e.x, e.y + e.r * 0.4, 2, Math.cos(b) * 110, Math.sin(b) * 110, 40, 0.4, K.dust, 3, false, true); }   // 뒷발이 땅을 긁는다
    for (const o of S.impacts || []) o.t += dt; if (S.impacts) S.impacts = S.impacts.filter(o => o.t < o.max);
    if (typeof BFX !== 'undefined') { BFX.tick(dt); if (S.stuck) { for (const o of S.stuck) o.t += dt; S.stuck = S.stuck.filter(o => o.t < o.max); } }
    ambient(dt);
  };
  // ---- 단계마다 떠도는 것: 늪 거품, 물결, 불티, 촛불, 거울빛, 새는 밤 ----
  const AIR = { 1: ['#8a8070', 6, 8], 2: ['#9ac85a', 14, 30], 3: ['#a8d8f0', 10, 24], 4: ['#b0a490', 10, -30], 5: ['#d8b0ff', 9, 22], 6: ['#ff9a40', 26, 55], 7: ['#c8a860', 7, 10], 8: ['#e8f0ff', 9, 6], 9: ['#6a40a0', 14, 18], 10: ['#d8b860', 14, 20] };
  function ambient(dt) {
    if (S.mode !== 'dungeon' || PREF.low || !AIR[S.stage]) return; const A = AIR[S.stage], hw = vw / 2 / cam.z, hh = vh / 2 / (cam.z * VIEW.K);
    if (Math.random() < dt * A[1]) { const x = cam.x + (Math.random() - 0.5) * 2 * hw, y = cam.y + (Math.random() - 0.5) * 2 * hh, tx = Math.floor(x / TILE), ty = Math.floor(y / TILE), c = (MAP[ty] || '')[tx];
      if (solid(tx, ty) || (S.stage === 2 && c !== 'S' && Math.random() < 0.8) || (S.stage === 3 && c !== 'W' && Math.random() < 0.8)) return;
      addPart(x, y, A[2] < 0 ? 120 : 2, (Math.random() - 0.5) * 16, 0, A[2] * (0.6 + Math.random()), 1.4 + Math.random(), A[0], 2, S.stage === 6 || S.stage === 5 || S.stage === 8, true); }
    const p = S.p, m = p.lx == null ? 0 : Math.hypot(p.x - p.lx, p.y - p.ly); p.lx = p.x; p.ly = p.y;
    if (m > 0.5) { p.wet = (p.wet || 0) + m; if (p.wet > 46) { p.wet = 0; if (onTile(p.x, p.y, 'W')) ripple(p.x, p.y, 'water'); else if (onTile(p.x, p.y, 'S')) ripple(p.x, p.y, 'poison'); } }
    for (const o of S.ripples || []) o.t += dt; if (S.ripples) S.ripples = S.ripples.filter(o => o.t < 0.7);
  }
  const ripple = (x, y, kind) => { (S.ripples || (S.ripples = [])).push({ x, y, kind, t: 0 }); };
  function drawRipples(g) { for (const o of S.ripples || []) { const k = o.t / 0.7, K = KIND[o.kind]; g.setLineDash([9, 6]); g.globalAlpha = (1 - k) * 0.8; g.strokeStyle = K.crack[2]; g.lineWidth = 3; g.beginPath(); g.arc(o.x, o.y, 8 + k * 30, 0, 7); g.stroke(); g.strokeStyle = K.crack[1]; g.beginPath(); g.arc(o.x, o.y, 4 + k * 18, 0, 7); g.stroke(); } g.setLineDash([]); g.globalAlpha = 1; }
  // 무너지는 바닥(4·10단계): 붉은 원 대신 끝이 부서진 낭떠러지
  function abyss(g, A) {
    if (typeof BFX !== 'undefined') return BFX.abyss(g, A);
    const n = 72, rn = rng(41), edge = i => A.r + ((i * 7919) % 13 - 6) * 1.6; g.save();
    const ring = off => { for (let i = 0; i <= n; i++) { const a = -(i % n) / n * 6.283, q = edge(i % n) + off; g.lineTo(Math.round((A.x + Math.cos(a) * q) / U) * U, Math.round((A.y + Math.sin(a) * q) / U) * U); } g.closePath(); };
    for (const [off, col] of [[0, '#4a4238'], [9, '#221e1a'], [21, '#0a090b']]) { g.fillStyle = col; g.beginPath(); g.rect(-300, -300, W + 600, H + 600); ring(off); g.fill('evenodd'); }
    for (let i = 0; i < 40; i++) { const a = rn() * 6.283, u = ((S.t * (0.25 + rn() * 0.3) + rn()) % 1), q = A.r + 4 + u * 60, z = U * (rn() < 0.3 ? 3 : 2) * (1 - u); g.globalAlpha = 1 - u; g.fillStyle = i % 3 ? '#6a6052' : '#9a8e78'; g.fillRect(A.x + Math.cos(a) * q, A.y + Math.sin(a) * q, z, z); }   // 떨어져 나가는 돌조각
    g.restore(); }
  // ---- 연결: 그리기 ----
  const _fl = drawStageFloor;
  drawStageFloor = function (g) { _fl(g); if (S.mode === 'dungeon') drawRipples(g); };
  const _tl = drawStageTells;
  drawStageTells = function (g) { const ga = g.globalAlpha; drawImpactFloor(g); g.globalAlpha = ga; _tl(g); };
  function drawOver(g) {   // game.js가 예고를 다 그린 뒤 부른다
    drawImpactUp(g);
    for (const e of S.enemies) { if (e.hidden || e.state === 'spawn') continue; const c = CFG.enemies[e.kind];
      if (e.kind !== 'boss') { if (e.state === 'windup' && c.windup) glint(g, e, 1 - e.timer / c.windup); }
      else if (e.gen) { const t = S.tells.find(q => q.b === e && q.k === 'line'); if (t) glint(g, e, 1 - t.t / t.max); }
      else if (e.state === 'windup') glint(g, e, 1 - e.timer / (e.phase === 2 ? CFG.boss.dash.windup2 : CFG.boss.dash.windup)); }
    floorT(); }
  return { shotTrail, shotCore, KIND, impact, drawOver, abyss, rise, decal };
})();
