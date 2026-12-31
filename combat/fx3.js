// v7.1 이펙트 v4: 색 계단(팔레트) 도트 이펙트 — 타격 불꽃 / 저스트 회피 / 궁극기 시전 / 보스 처치(이름 삼키기)
// 생각(공개된 도트 이펙트 모음들의 일반 원리를 참고해 새로 짠 것):
// - 부드러운 그라데이션 대신 세기(0~1)를 "어두운색 → 밝은색" 4~5칸 색 계단으로 바꾸고, 경계는 4×4 격자 점묘(디더)로 섞는다.
// - 빛 층(더하기)과 그늘 층(보통)을 따로 찍는다. 그늘은 어둠·연기, 빛은 불꽃·고리.
// - 모양(번쩍임·고리)은 1/20초 단위로 끊어 도트 애니메이션처럼, 튀는 점은 매 장면 부드럽게.
// - 모든 무작위는 이펙트마다 씨앗에서 나와, 같은 시각이면 언제나 같은 그림(시간만으로 그린다).
// 화면 위 글자는 넣지 않는다. 전투 수치는 건드리지 않는다(그리기만).
'use strict';
const FX3 = (() => {
  const C = document.createElement('canvas'), Lc = document.createElement('canvas'), cx = C.getContext('2d'), lx = Lc.getContext('2d');
  let W = 0, H = 0, PX = 4, cimg = null, limg = null, cbuf = null, lbuf = null, lvl = null, clv = null;
  const list = [];
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
  const hexA = h => { const v = parseInt(h.slice(1), 16); return (255 << 24 | (v & 255) << 16 | (v >> 8 & 255) << 8 | v >> 16) >>> 0; };   // ABGR(리틀엔디언)
  const RAMP = {   // 어두운 → 밝은
    spark: ['#4a140a', '#a8401a', '#f08a34', '#ffd890', '#ffffff'].map(hexA),
    gold:  ['#3a2a0c', '#8a6418', '#e0b048', '#fff0b8', '#ffffff'].map(hexA),
    ult:   ['#0e1838', '#24448e', '#5a8cf0', '#b0ccff', '#ffffff'].map(hexA),
    name:  ['#2a0c24', '#7a2a4a', '#d0703a', '#ffc878', '#fff8e8'].map(hexA),
    night: ['#06040c', '#120a22', '#241640'].map(hexA),   // 그늘 층(보통 합성)
  };
  const rng = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = (t + Math.imul(t ^ t >>> 7, 61 | t)) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const step = (e, fps = 20) => Math.floor(e * fps) / fps;
  const ease = u => 1 - Math.pow(1 - Math.max(0, Math.min(1, u)), 3);
  let clock = () => performance.now() / 1000;

  // ---- 찍기 ----
  function lit(x, y, I, ramp) {   // 빛 층: 세기 → 색 계단(디더), 더 밝은 칸이 이긴다
    x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= H || I <= 0) return;
    const n = ramp.length, q = I * n + BAYER[(y & 3) * 4 + (x & 3)] - 0.5, i = Math.min(n - 1, Math.floor(q));
    if (i < 0) return; const o = y * W + x; if (lvl[o] > i + 1) return; lvl[o] = i + 1; lbuf[o] = ramp[i];
  }
  function shade(x, y, I, ramp = RAMP.night) {   // 그늘 층
    x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= H || I <= 0) return;
    if (I < BAYER[(y & 3) * 4 + (x & 3)]) return; const o = y * W + x, i = Math.min(ramp.length - 1, Math.floor((1 - I) * ramp.length));
    if (clv[o]) return; clv[o] = 1; cbuf[o] = ramp[i];
  }
  const field = (x0, y0, r, f) => { for (let y = Math.floor(y0 - r); y <= y0 + r; y++) for (let x = Math.floor(x0 - r); x <= x0 + r; x++) f(x, y, x - x0, y - y0); };
  const P = (wx, wy, lift = 0) => [scrX(wx) / PX, (scrY(wy) - cam.z * lift) / PX];   // 세상 → 작은 캔버스
  const sz = w => w * cam.z / PX;

  // ---- 1) 타격 불꽃: 맞은 방향으로 길쭉한 네 갈래 별 + 무게 있게 떨어지는 쇳가루 ----
  function hit(f, e) {
    const k = step(e, 30) / f.max, [x0, y0] = P(f.x, f.y, 14), L = sz(30) * (1 - k * 0.6), B = Math.max(1, sz(6)), c = Math.cos(f.dir), s = Math.sin(f.dir), fade = 1 - k;
    if (k < 0.7) field(x0, y0, L + 1, (x, y, dx, dy) => { const u = dx * c + dy * s, v = -dx * s + dy * c;
      const a = 1 - Math.abs(u) / L - Math.abs(v) / B, b = 1 - Math.abs(v) / (L * 0.55) - Math.abs(u) / B, core = 1 - Math.hypot(u, v) / (B * 1.8);
      lit(x, y, Math.max(a, b, core * 1.2) * 1.15 * fade, RAMP.spark); });
    const R = rng(f.seed);
    for (let i = 0; i < 7; i++) { const an = f.dir + (R() - 0.5) * 1.6, sp = sz(260 + R() * 260), life = 0.25 + R() * 0.2, t = e;
      if (t > life) continue; const gy = sz(900);
      for (let j = 0; j < 3; j++) { const tt = Math.max(0, t - j * 0.012), px = x0 + Math.cos(an) * sp * tt, py = y0 + Math.sin(an) * sp * tt * 0.8 + gy * tt * tt * 0.5; lit(px, py, (1 - t / life) * (1 - j * 0.3), RAMP.spark); } }
  }
  // ---- 2) 저스트 회피: 한 박자 얼어붙는 금빛 고리 + 차례로 반짝이는 별 4개 ----
  const GLINT = [[0], [0, 1], [0, 1, 2], [0, 1, 2, 3], [0, 1, 2], [0, 1], [0]];   // 별 크기(프레임마다 팔 길이)
  function just(f, e) {
    const k = e / f.max, [x0, y0] = P(f.x, f.y, 0), R = sz(110) * ease(step(e, 20) / (f.max * 0.6)), w = Math.max(1.2, sz(14) * (1 - k)), K = VIEW.K;
    // 얼어붙은 순간: 처음 0.08초는 고리 안을 어둡게(시간이 멈춘 느낌), 그다음 퍼진다
    if (e < 0.1) field(x0, y0, sz(70), (x, y, dx, dy) => { const d = Math.hypot(dx, dy / K) / sz(70); shade(x, y, (1 - d) * 0.8); });
    field(x0, y0, R + w + 1, (x, y, dx, dy) => { const d = Math.hypot(dx, dy / K); lit(x, y, (1 - Math.abs(d - R) / w) * (1 - k) * 1.2, RAMP.gold); });
    const Rn = rng(f.seed);
    for (let i = 0; i < 4; i++) { const an = Rn() * 6.283, rr = sz(40 + Rn() * 50), fr = Math.floor((e - i * 0.05) * 24);
      if (fr < 0 || fr >= GLINT.length) continue; const gx = x0 + Math.cos(an) * rr, gy = y0 + Math.sin(an) * rr * K - sz(20), arm = GLINT[fr].length - 1;
      lit(gx, gy, 1, RAMP.gold); for (let j = 1; j <= arm; j++) { const I = 0.95 - j * 0.2; lit(gx + j, gy, I, RAMP.gold); lit(gx - j, gy, I, RAMP.gold); lit(gx, gy + j, I, RAMP.gold); lit(gx, gy - j, I, RAMP.gold); } }
  }
  // ---- 3) 궁극기 시전: 발밑 고리가 시계처럼 차오르고, 빛 점들이 나선으로 빨려 들며 가운데 마름모가 자란다 ----
  function charge(p, k, now) {
    const [x0, y0] = P(p.x, p.y, 0), [cx0, cy0] = P(p.x, p.y, p.size / 2 || 12), R = sz(64), K = VIEW.K, ks = step(k * 0.8, 20) / 0.8, spin = step(now, 12) * 2.2;
    const segs = 24, on = Math.floor(ks * segs);   // 눈금 24칸 중 차오른 만큼 밝게
    for (let i = 0; i < segs; i++) { const an = -Math.PI / 2 + i / segs * 6.283 + spin * 0.15, bright = i < on ? 0.95 : 0.35;
      for (let j = 0; j < 3; j++) { const a2 = an + j * 0.06; lit(x0 + Math.cos(a2) * R, y0 + Math.sin(a2) * R * K, bright, RAMP.ult); } }
    field(x0, y0, R * 0.8, (x, y, dx, dy) => { const d = Math.hypot(dx, dy / K); if (Math.abs(d - R * 0.72) < 0.6) lit(x, y, 0.45 + 0.3 * Math.sin(Math.atan2(dy, dx) * 5 + spin), RAMP.ult); });
    const Rn = rng(77);
    for (let i = 0; i < 18; i++) { const per = 0.45 + Rn() * 0.3, ph = Rn(), a0 = Rn() * 6.283, u = ((now / per + ph) % 1), r = sz(130) * (1 - u) + sz(6);
      for (let j = 0; j < 4; j++) { const uu = u - j * 0.025, rr = sz(130) * (1 - uu) + sz(6), an = a0 + uu * 3.2; lit(cx0 + Math.cos(an) * rr, cy0 + Math.sin(an) * rr * K, (0.4 + 0.6 * u) * (1 - j * 0.25) * (0.5 + k * 0.6), RAMP.ult); }
      if (r < 0) continue; }
    const D = sz(8 + 18 * ks) * (1 + 0.15 * Math.sin(now * 30));
    field(cx0, cy0, D + 1, (x, y, dx, dy) => lit(x, y, (1 - (Math.abs(dx) + Math.abs(dy)) / D) * 1.3, RAMP.ult));
    if (k > 0.85) { const q = (k - 0.85) / 0.15; for (let y = 0; y < sz(150) * q; y++) for (let dx = -1; dx <= 1; dx++) lit(cx0 + dx, cy0 - y, (1 - y / sz(150)) * (dx ? 0.55 : 1), RAMP.ult); }
  }
  // ---- 4) 보스 처치: 밤빛 그늘 고리가 번지고, 이름 불씨가 흩어졌다가 떠올라 나에게 빨려 든다 ----
  function boss(f, e) {
    const [x0, y0] = P(f.x, f.y, 30), [fx, fy] = P(f.x, f.y, 0), [px, py] = P(S.p.x, S.p.y, (S.p.size || 24) / 2), K = VIEW.K;
    if (e < 0.9) { const r = sz(40 + 380 * ease(e / 0.9)), w = sz(46) * (1 - e / 0.9) + 1;   // 그늘 고리(밤이 새어 나옴)
      field(fx, fy, r + w, (x, y, dx, dy) => { const d = Math.hypot(dx, dy / K); if (d > r - w && d < r + w) { const I = 1 - Math.abs(d - r) / w; shade(x, y, I); if (I > 0.85) lit(x, y, 0.45, RAMP.name); } }); }
    if (e < 0.25) { const q = 1 - step(e, 20) / 0.25, L = sz(120) * q + 2, B = Math.max(1, sz(10) * q);   // 첫 번쩍: 세로로 긴 빛 기둥 + 가로 금
      field(x0, y0, L + 1, (x, y, dx, dy) => lit(x, y, Math.max(1 - Math.abs(dy) / L - Math.abs(dx) / B, 1 - Math.abs(dx) / (L * 0.6) - Math.abs(dy) / B) * 1.2, RAMP.name)); }
    const Rn = rng(f.seed), N = 46;
    for (let i = 0; i < N; i++) { const an = Rn() * 6.283, sp = 40 + Rn() * 110, rise = 40 + Rn() * 60, delay = 0.85 + Rn() * 0.45, flyT = 0.45 + Rn() * 0.2, wob = Rn() * 6;
      const pos = t => { const b = 1 - Math.exp(-t * 4.5), bx = x0 + Math.cos(an) * sz(sp) * b, by = y0 + Math.sin(an) * sz(sp) * b * K - sz(rise) * Math.min(1, t / 0.9) + Math.sin(t * 7 + wob) * 0.8;
        if (t < delay) return [bx, by]; const h = Math.min(1, (t - delay) / flyT), hh = h * h * h; return [bx + (px - bx) * hh, by + (py - by) * hh - Math.sin(h * Math.PI) * sz(30)]; };
      if (e > delay + flyT) continue;
      const tw = e < delay ? 0.65 + 0.35 * Math.sin(e * 20 + wob * 3) : 1;
      for (let j = 0; j < (e > delay ? 4 : 2); j++) { const [qx, qy] = pos(Math.max(0, e - j * 0.02)); lit(qx, qy, tw * (1 - j * 0.22), RAMP.name); }
      const [qx, qy] = pos(e), a2 = tw * 0.6; lit(qx + 1, qy, a2, RAMP.name); lit(qx - 1, qy, a2, RAMP.name); lit(qx, qy + 1, a2, RAMP.name); lit(qx, qy - 1, a2, RAMP.name); }
    const last = 0.85 + 0.45 + 0.65;   // 마지막 불씨가 닿을 무렵: 내 둘레가 한 번 밝아진다
    if (e > 1.35 && e < last + 0.3) { const q = Math.min(1, (e - 1.35) / 0.4), fade = e > last ? 1 - (e - last) / 0.3 : 1, r = sz(16 + 10 * q);
      field(px, py, r + 2, (x, y, dx, dy) => { const d = Math.hypot(dx, dy); lit(x, y, (1 - Math.abs(d - r) / 1.6) * fade * 0.9, RAMP.name); }); }
  }

  // ---- 연결: 기존 이펙트 자리를 이것으로 바꾼다 ----
  const _spark = ART.spark, _ring = ART.ring;
  ART.spark = (g, f) => { if (f.dim) return _spark(g, f); if (!f._p3) { f._p3 = 1; list.push({ k: 'hit', t0: clock(), max: 0.42, x: f.x, y: f.y, dir: f.dir, seed: (Math.random() * 1e9) | 0 }); } };
  ART.ring = (g, f) => { if (!f._p3) { f._p3 = 1; list.push({ k: 'just', t0: clock(), max: 0.55, x: f.x, y: f.y, seed: (Math.random() * 1e9) | 0 }); } };
  ART.charge = () => {};   // 시전 그림은 아래 draw에서
  let bossSeen = false;

  function draw(g) {
    if (S.winT > 0 && !bossSeen && S.lastKill && S.lastKill.kind === 'boss') { bossSeen = true; list.push({ k: 'boss', t0: clock(), max: 2.3, x: S.lastKill.x, y: S.lastKill.y, seed: 9173 + (S.stage | 0) }); }
    if (!(S.winT > 0)) bossSeen = false;
    const now = clock(), casting = typeof SFX === 'undefined' && S.p && S.p.casting > 0;   // 시전 그림은 skillfx.js
    for (let i = list.length - 1; i >= 0; i--) if (now - list[i].t0 > list[i].max) list.splice(i, 1);
    if (!list.length && !casting) return;
    PX = Math.max(3, Math.round(3 * cam.z * 0.85));
    const w = Math.ceil(vw / PX), h = Math.ceil(vh / PX);
    if (w !== W || h !== H) { W = C.width = Lc.width = w; H = C.height = Lc.height = h; cimg = cx.createImageData(W, H); limg = lx.createImageData(W, H);
      cbuf = new Uint32Array(cimg.data.buffer); lbuf = new Uint32Array(limg.data.buffer); lvl = new Uint8Array(W * H); clv = new Uint8Array(W * H); }
    cbuf.fill(0); lbuf.fill(0); lvl.fill(0); clv.fill(0);
    for (const f of list) { const e = now - f.t0; if (f.k === 'hit') hit(f, e); else if (f.k === 'just') just(f, e); else if (f.k === 'boss') boss(f, e); }
    if (casting) charge(S.p, 1 - S.p.casting / S.p.castMax, now);
    cx.putImageData(cimg, 0, 0); lx.putImageData(limg, 0, 0);
    const o = g.imageSmoothingEnabled, op = g.globalCompositeOperation; g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false;
    g.drawImage(C, 0, 0, W * PX * dpr, H * PX * dpr);
    g.globalCompositeOperation = 'lighter'; g.drawImage(Lc, 0, 0, W * PX * dpr, H * PX * dpr);
    g.globalCompositeOperation = op; g.imageSmoothingEnabled = o;
  }
  const _draw = FX2.draw; FX2.draw = g => { _draw(g); draw(g); };
  return { list, setClock: f => { clock = f; } };   // setClock: 시험용(시간을 멈춰 한 장면 찍기)
})();
