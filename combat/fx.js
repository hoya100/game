// 기술 이펙트 v2: 빛이 번지는 겹(더하기 합성) + 날카로운 속 심 + 튀는 불티.
// art.js의 같은 이름 그림을 덮어쓴다(그리는 자리·순서는 그대로). 빛 그림은 색마다 한 번 만들어 재사용한다.
'use strict';
(() => {
  const glowCache = new Map();
  function glow(col) {   // 색 하나짜리 둥근 빛(가운데 진하고 바깥으로 사라짐)
    let c = glowCache.get(col); if (c) return c;
    c = document.createElement('canvas'); c.width = c.height = 64; const d = c.getContext('2d'), gr = d.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, col); gr.addColorStop(0.25, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
    d.fillStyle = gr; d.globalAlpha = 1; d.fillRect(0, 0, 64, 64); glowCache.set(col, c); return c;
  }
  const rgb = h => { if (h[0] !== '#') return h; const n = parseInt(h.slice(1), 16); return `${n >> 16 & 255},${n >> 8 & 255},${n & 255}`; };
  const add = (g, fn) => { const o = g.globalCompositeOperation; g.globalCompositeOperation = 'lighter'; fn(); g.globalCompositeOperation = o; };
  const bloom = (g, x, y, r, col, a) => { g.globalAlpha = Math.max(0, Math.min(1, a)); g.drawImage(glow(col), x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; };
  const part = (...a) => { try { addPart(...a); } catch (e) {} };
  const once = (f, fn) => { if (!f._fx) { f._fx = 1; fn(); } };

  // 베기: 끝이 가늘어지는 초승달 칼날. 바깥 빛 → 색 → 흰 심 세 겹, 칼끝에서 불티
  function slash(g, s) {
    const a = s.t / s.max, k = 1 - a, R = s.range || CFG.attack.range, A = s.arc || CFG.attack.arc;
    const col = s.color || (s.power ? '#ffcf6a' : '#cfe0ff'), c = rgb(col), SK = s.skill ? 1.5 : 1;
    const end = s.dir - A / 2 + A * Math.min(1, k * 2.4), start = Math.max(s.dir - A / 2, end - A * 0.85), N = 18;
    const blade = (th, al, fill) => { g.beginPath();
      for (let i = 0; i <= N; i++) { const u = i / N, an = start + (end - start) * u, w = th * Math.sin(Math.PI * Math.pow(u, 0.7)); g.lineTo(s.x + Math.cos(an) * (R + w * 0.3), s.y + Math.sin(an) * (R + w * 0.3)); }
      for (let i = N; i >= 0; i--) { const u = i / N, an = start + (end - start) * u, w = th * Math.sin(Math.PI * Math.pow(u, 0.7)); g.lineTo(s.x + Math.cos(an) * (R - w), s.y + Math.sin(an) * (R - w)); }
      g.closePath(); g.fillStyle = fill; g.globalAlpha = al; g.fill(); g.globalAlpha = 1; };
    add(g, () => { if (s.skill) { g.save(); g.translate(s.x, s.y); g.rotate(-0.18); g.translate(-s.x, -s.y); blade(26, a * 0.3, `rgba(${c},1)`); g.restore();   // 뒤따르는 잔상 칼날
        if (k < 0.5) { g.globalAlpha = (0.5 - k) * 1.6; g.strokeStyle = `rgba(${c},1)`; g.lineWidth = 3; g.beginPath(); g.arc(s.x, s.y, R * (0.4 + k * 1.4), s.dir - A / 2, s.dir + A / 2); g.stroke(); g.globalAlpha = 1; } }
      blade((s.power ? 34 : 24) * SK, a * 0.4, `rgba(${c},1)`); blade((s.power ? 18 : 13) * SK, a * 0.85, `rgba(${c},1)`); blade(5 * SK, a, '#ffffff');
      const tx = s.x + Math.cos(end) * R, ty = s.y + Math.sin(end) * R; bloom(g, tx, ty, (s.power ? 40 : 26) * SK, col, a * 0.9); if (s.skill && k < 0.25) bloom(g, s.x + Math.cos(s.dir) * R * 0.6, s.y + Math.sin(s.dir) * R * 0.6, R * 0.9, col, (0.25 - k) * 2.4); });
    once(s, () => { if (s.skill) S.shake = Math.max(S.shake || 0, 3); for (let i = 0; i < (s.skill ? 22 : s.power ? 10 : 5); i++) { const an = s.dir + (Math.random() - 0.5) * A, sp = 120 + Math.random() * 220;
      part(s.x + Math.cos(an) * R, s.y + Math.sin(an) * R, 8, Math.cos(an) * sp, Math.sin(an) * sp, 60 + Math.random() * 80, 0.25 + Math.random() * 0.25, i % 2 ? '#fff4d8' : col, 3, true); } });
  }
  // 플레이어 탄: 빛나는 머리 + 가늘어지는 꼬리
  function pshot(g, b) {
    const col = b.els && b.els.length ? ELEMENTS[b.els[0]].color : '#cfd8ff', sp = Math.hypot(b.vx || 0, b.vy || 0) || 1, ux = (b.vx || 0) / sp, uy = (b.vy || 0) / sp, L = b.r * (b.beast ? 9 : 8);
    add(g, () => {
      const gr = g.createLinearGradient(b.x, b.y, b.x - ux * L, b.y - uy * L); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.beginPath(); g.moveTo(b.x + -uy * b.r, b.y + ux * b.r); g.lineTo(b.x - ux * L, b.y - uy * L); g.lineTo(b.x - -uy * b.r, b.y - ux * b.r); g.closePath(); g.fill();
      bloom(g, b.x, b.y, b.r * 6, col, 0.85); bloom(g, b.x - ux * L * 0.4, b.y - uy * L * 0.4, b.r * 3.5, col, 0.35);
      const tt = performance.now() / 70; for (let i = 0; i < 2; i++) { const an = tt + i * Math.PI; g.fillStyle = '#ffffff'; g.fillRect(b.x + Math.cos(an) * b.r * 1.6 - 1, b.y + Math.sin(an) * b.r * 1.6 - 1, 2.5, 2.5); }
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(b.x, b.y, b.r * 0.55, 0, 7); g.fill();
    });
    if (Math.random() < 0.6) part(b.x, b.y, 14, -ux * 40 + (Math.random() - 0.5) * 40, -uy * 40 + (Math.random() - 0.5) * 40, 20 + Math.random() * 30, 0.3, col, 2, true);
  }
  // 터짐: 번쩍임 → 두 겹 충격파 → 파편
  function nova(g, f) {
    const k = 1 - f.t / f.max, r = f.R * (1 - Math.pow(1 - Math.min(1, k * 1.6), 3)), col = f.color || '#ffd88a', c = rgb(col);
    add(g, () => {
      if (k < 0.35) { bloom(g, f.x, f.y, f.R * 1.25, col, (0.35 - k) * 3.4); bloom(g, f.x, f.y, f.R * 0.45, '#ffffff', (0.35 - k) * 2.2); }
      if (k < 0.6) { g.strokeStyle = `rgba(${c},1)`; g.lineCap = 'round'; for (let i = 0; i < 12; i++) { const an = i / 12 * 6.283 + (f.x % 7); g.globalAlpha = (0.6 - k) * 1.4; g.lineWidth = 3; g.beginPath(); g.moveTo(f.x + Math.cos(an) * r * 0.35, f.y + Math.sin(an) * r * 0.35); g.lineTo(f.x + Math.cos(an) * r * 1.08, f.y + Math.sin(an) * r * 1.08); g.stroke(); } g.lineCap = 'butt'; }
      g.globalAlpha = (1 - k) * 0.9; g.strokeStyle = `rgba(${c},1)`; g.lineWidth = 22 * (1 - k) + 3; g.beginPath(); g.arc(f.x, f.y, r, 0, 7); g.stroke();
      g.globalAlpha = (1 - k); g.strokeStyle = '#ffffff'; g.lineWidth = 2.5 * (1 - k) + 0.5; g.beginPath(); g.arc(f.x, f.y, r, 0, 7); g.stroke();
      g.globalAlpha = (1 - k) * 0.5; g.strokeStyle = `rgba(${c},1)`; g.lineWidth = 4; g.beginPath(); g.arc(f.x, f.y, r * 0.62, 0, 7); g.stroke();
      const gr = g.createRadialGradient(f.x, f.y, 0, f.x, f.y, Math.max(1, r)); gr.addColorStop(0, `rgba(${c},0)`); gr.addColorStop(0.8, `rgba(${c},${0.18 * (1 - k)})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.globalAlpha = 1; g.fillStyle = gr; g.beginPath(); g.arc(f.x, f.y, r, 0, 7); g.fill();
    });
    once(f, () => { S.shake = Math.max(S.shake || 0, Math.min(7, 2 + f.R / 50)); const n = Math.min(40, 10 + f.R / 6); for (let i = 0; i < n; i++) { const an = Math.random() * 6.283, sp = f.R * (1.2 + Math.random() * 1.6);
      part(f.x, f.y, 6, Math.cos(an) * sp, Math.sin(an) * sp, 80 + Math.random() * 160, 0.35 + Math.random() * 0.35, i % 3 ? col : '#ffffff', 2 + Math.random() * 2, true); }
      for (let i = 0; i < 6; i++) { const an = Math.random() * 6.283; part(f.x, f.y, 2, Math.cos(an) * 60, Math.sin(an) * 60, 30, 0.7, '#3a3630', 6, false, true); } });
  }
  // 번개: 매 장면 새로 꺾이는 줄기 + 가지 + 빛
  function zap(g, f) {
    const a = f.t / f.max, col = '#ffe45a';
    const bolt = (x1, y1, x2, y2, n, jit) => { const pts = [[x1, y1]]; for (let i = 1; i < n; i++) { const u = i / n; pts.push([x1 + (x2 - x1) * u + (Math.random() - 0.5) * jit, y1 + (y2 - y1) * u + (Math.random() - 0.5) * jit]); } pts.push([x2, y2]); return pts; };
    const line = (pts, w, c, al) => { g.globalAlpha = al; g.strokeStyle = c; g.lineWidth = w; g.lineJoin = 'miter'; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); g.globalAlpha = 1; };
    const P = bolt(f.x, f.y, f.x2, f.y2, 7, 26);
    add(g, () => { line(P, 16, col, a * 0.25); line(P, 6, col, a * 0.85); line(P, 2.2, '#ffffff', a); bloom(g, f.x, f.y, 26, col, a * 0.6);
      { const m2 = P[5], b2 = bolt(m2[0], m2[1], m2[0] + (Math.random() - 0.5) * 80, m2[1] + (Math.random() - 0.5) * 80, 4, 18); line(b2, 2, col, a * 0.6); }
      const m = P[3], br = bolt(m[0], m[1], m[0] + (Math.random() - 0.5) * 70, m[1] + (Math.random() - 0.5) * 70, 4, 16); line(br, 2, col, a * 0.7);
      bloom(g, f.x2, f.y2, 46, col, a * 0.9); });
  }
  // 저스트 회피: 금빛 고리 + 바깥으로 뻗는 빛줄기 + 번쩍임
  function ring(g, f) {
    const k = 1 - f.t / f.max, r = 20 + (1 - Math.pow(1 - k, 2)) * 80, col = '#ffd36a';
    add(g, () => {
      if (k < 0.25) bloom(g, f.x, f.y, 90, col, (0.25 - k) * 3);
      g.globalAlpha = 1 - k; g.strokeStyle = col; g.lineWidth = 6 * (1 - k) + 1; g.beginPath(); g.arc(f.x, f.y, r, 0, 7); g.stroke();
      g.strokeStyle = '#fff'; g.lineWidth = 1.2; g.beginPath(); g.arc(f.x, f.y, r, 0, 7); g.stroke();
      for (let i = 0; i < 12; i++) { const an = i / 12 * 6.283 + 0.26; g.beginPath(); g.moveTo(f.x + Math.cos(an) * r * 0.9, f.y + Math.sin(an) * r * 0.9); g.lineTo(f.x + Math.cos(an) * (r + 18 * (1 - k)), f.y + Math.sin(an) * (r + 18 * (1 - k))); g.stroke(); }
      g.globalAlpha = 1;
    });
  }
  // 타격: 짧은 번쩍임 + 날아가는 불티 줄기
  function spark(g, f) {
    const k = 1 - f.t / f.max, col = f.dim ? '#9a9aa8' : '#fff0d0';
    add(g, () => {
      bloom(g, f.x, f.y, f.dim ? 16 : 44 * (1 - k) + 12, f.dim ? '#80808c' : '#ffd890', (1 - k) * (f.dim ? 0.5 : 1));
      g.strokeStyle = col; g.lineCap = 'round';
      for (let i = -3; i <= 3; i++) { const an = f.dir + i * 0.32 + (i % 2) * 0.1, d0 = 6 + k * 28, d1 = d0 + 16 * (1 - k) + 5;
        g.globalAlpha = 1 - k; g.lineWidth = 2.5 * (1 - k) + 0.5; g.beginPath(); g.moveTo(f.x + Math.cos(an) * d0, f.y + Math.sin(an) * d0); g.lineTo(f.x + Math.cos(an) * d1, f.y + Math.sin(an) * d1); g.stroke(); }
      g.globalAlpha = 1; g.lineCap = 'butt';
    });
  }
  // 궁극기 충격파: 두꺼운 빛 테 + 안쪽 물결 + 바깥 불티
  function wave(g, w) {
    if (w.delay > 0) return;
    const a = Math.max(0, 1 - w.r / CFG.ult.maxR), col = w.color || '#a8c8ff', c = rgb(col);
    add(g, () => {
      const gr = g.createRadialGradient(w.x, w.y, w.r * 0.6, w.x, w.y, w.r); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(${c},${0.35 * a})`);
      g.fillStyle = gr; g.beginPath(); g.arc(w.x, w.y, w.r, 0, 7); g.fill();
      g.globalAlpha = a; g.strokeStyle = `rgba(${c},1)`; g.lineWidth = 22 * a + 3; g.beginPath(); g.arc(w.x, w.y, w.r, 0, 7); g.stroke();
      g.strokeStyle = '#ffffff'; g.lineWidth = 3 * a + 1; g.beginPath(); g.arc(w.x, w.y, w.r, 0, 7); g.stroke();
      g.globalAlpha = a * 0.5; g.lineWidth = 3; g.strokeStyle = `rgba(${c},1)`; g.beginPath(); g.arc(w.x, w.y, w.r * 0.82, 0, 7); g.stroke(); g.globalAlpha = 1;
    });
    if (Math.random() < 0.6) { const an = Math.random() * 6.283; part(w.x + Math.cos(an) * w.r, w.y + Math.sin(an) * w.r, 4, Math.cos(an) * 90, Math.sin(an) * 90, 90, 0.5, Math.random() < 0.5 ? '#ffffff' : col, 3, true); }
  }
  // 궁극기 시전: 빛줄기가 빨려 들고, 발밑에 룬 고리가 돈다
  function charge(g, p, k) {
    const col = '#b8d0ff', r = 90 * (1 - k) + 16, t = performance.now() / 1000;
    add(g, () => {
      bloom(g, p.x, p.y, 30 + k * 50, col, 0.3 + k * 0.6);
      g.strokeStyle = col; g.globalAlpha = 0.35 + k * 0.5; g.lineWidth = 2; g.beginPath(); g.arc(p.x, p.y, 54, 0, 7); g.stroke();
      for (let i = 0; i < 8; i++) { const an = i / 8 * 6.283 + t * 1.5; g.save(); g.translate(p.x + Math.cos(an) * 54, p.y + Math.sin(an) * 54); g.rotate(an); g.fillStyle = col; g.fillRect(-3, -1, 6, 2); g.fillRect(-1, -4, 2, 8); g.restore(); }
      for (let i = 0; i < 10; i++) { const an = i / 10 * 6.283 + t * 3, r0 = r + (i % 3) * 14; g.globalAlpha = 0.4 + k * 0.5; g.lineWidth = 2;
        g.beginPath(); g.moveTo(p.x + Math.cos(an) * r0, p.y + Math.sin(an) * r0); g.lineTo(p.x + Math.cos(an) * (r0 - 16), p.y + Math.sin(an) * (r0 - 16)); g.stroke(); }
      g.globalAlpha = 1;
    });
  }
  // 마법진·골렘 주먹: 도는 두 겹 고리와 룬 눈금, 끝에 솟는 빛 / 갈라진 땅에서 솟는 돌기둥
  function rune(g, r) {
    const k = 1 - r.t / r.max, col = ELEMENTS[r.els[0]] ? (r.els[0] === 'none' ? '#cfd8ff' : ELEMENTS[r.els[0]].color) : '#cfd8ff', c = rgb(col), t = performance.now() / 1000;
    if (r.fist) {
      add(g, () => { g.fillStyle = col; const L = r.r * 0.7 * Math.min(1, k * 2);   // v7.2 갈라진 땅: 도트로 찍은 금 6갈래(끝으로 갈수록 성기게)
        for (let i = 0; i < 6; i++) { const an = i / 6 * 6.283 + 0.4; for (let d = 6; d < L; d += 3) { g.globalAlpha = (1 - d / (L + 1)) * (1 - k * 0.4); if (d > L * 0.6 && (d / 3 | 0) % 2) continue;
          g.fillRect(Math.round((r.x + Math.cos(an) * d) / 3) * 3, Math.round((r.y + Math.sin(an) * d * 0.5) / 3) * 3, 3, 3); } } g.globalAlpha = 1; });
      // v7.2 도트 돌기둥: 3단위 칸으로 쌓고, 칸마다 꼭대기 높이가 달라 들쭉날쭉. 왼쪽 밝게·오른쪽 어둡게, 검은 외곽선, 금 사이로 성질 빛
      const u = 3, H = Math.round(44 * Math.pow(k, 0.6) / u) * u, NC = 10, TOP = [2, 4, 6, 7, 8, 8, 6, 5, 3, 1], x0 = Math.round(r.x / u) * u - NC / 2 * u, yb = Math.round(r.y / u) * u;
      g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(x0 - u * 2, yb - u, (NC + 4) * u, u * 2);
      for (let i = 0; i < NC; i++) { const h = Math.max(u, H - (8 - TOP[i]) * u * 0.9 * Math.min(1, H / 30)); g.fillStyle = '#0e0d12'; g.fillRect(x0 + i * u - u, yb - h - u, u * 3, h + u); }
      for (let i = 0; i < NC; i++) { const h = Math.max(u, H - (8 - TOP[i]) * u * 0.9 * Math.min(1, H / 30)), hy = Math.round((yb - h) / u) * u;
        g.fillStyle = i < 3 ? '#7c7886' : i < 7 ? '#55515e' : '#36333d'; g.fillRect(x0 + i * u, hy, u, yb - hy);
        g.fillStyle = i < 3 ? '#a29eac' : i < 7 ? '#77737f' : '#4a4652'; g.fillRect(x0 + i * u, hy, u, u);   // 꼭대기 빛
        for (let j = 1; j * u * 4 < yb - hy; j++) if ((i + j) % 3 === 0) { g.fillStyle = '#2a2830'; g.fillRect(x0 + i * u, hy + j * u * 4, u, u); } }   // 돌 결
      add(g, () => { g.fillStyle = col; const L = Math.floor(H / u * 0.8); for (let j = 0; j < L; j++) { const cxp = x0 + (4 + ((j >> 1) % 2)) * u; g.globalAlpha = 0.9 - j / L * 0.5; g.fillRect(cxp, yb - (j + 1) * u, u, u); } g.globalAlpha = 1; });
      once(r, () => { for (let i = 0; i < 10; i++) { const an = Math.PI + Math.random() * Math.PI; part(r.x, r.y, 4, Math.cos(an) * 120, Math.sin(an) * 160, 140, 0.5, i % 2 ? '#5a5660' : col, 3, i % 2 === 0); } });
      return;
    }
    add(g, () => {
      const R = r.r, pulse = 0.6 + 0.4 * Math.sin(t * 14);
      const gr = g.createRadialGradient(r.x, r.y, 0, r.x, r.y, R); gr.addColorStop(0, `rgba(${c},${0.35 * k})`); gr.addColorStop(1, `rgba(${c},${0.08})`);
      g.fillStyle = gr; g.beginPath(); g.arc(r.x, r.y, R * Math.min(1, 0.3 + k), 0, 7); g.fill();
      g.strokeStyle = `rgba(${c},0.9)`; g.lineWidth = 2; g.beginPath(); g.arc(r.x, r.y, R, 0, 7); g.stroke(); g.beginPath(); g.arc(r.x, r.y, R * 0.72, 0, 7); g.stroke();
      for (let i = 0; i < 16; i++) { const an = i / 16 * 6.283 + t * 1.2; g.beginPath(); g.moveTo(r.x + Math.cos(an) * R * 0.74, r.y + Math.sin(an) * R * 0.74); g.lineTo(r.x + Math.cos(an) * R * (i % 2 ? 0.86 : 0.95), r.y + Math.sin(an) * R * (i % 2 ? 0.86 : 0.95)); g.stroke(); }
      g.beginPath(); for (let i = 0; i <= 5; i++) { const an = i * 2 * 6.283 / 5 - t * 0.8; const x = r.x + Math.cos(an) * R * 0.7, y = r.y + Math.sin(an) * R * 0.7; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.globalAlpha = 0.6; g.stroke(); g.globalAlpha = 1;
      g.strokeStyle = '#ffffff'; g.lineWidth = 1; g.globalAlpha = pulse * 0.7; g.beginPath(); g.arc(r.x, r.y, R, -1.2 + t * 3, 0.2 + t * 3); g.stroke(); g.globalAlpha = 1;
      bloom(g, r.x, r.y, R * 1.2, col, 0.25 + k * 0.4);
      if (k > 0.75) { const q = (k - 0.75) * 4; g.globalAlpha = q; const lg = g.createLinearGradient(r.x, r.y, r.x, r.y - 160); lg.addColorStop(0, col); lg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = lg; g.fillRect(r.x - R * 0.5 * q, r.y - 160, R * q, 160); g.globalAlpha = 1; }
    });
  }
  Object.assign(ART, { rune, slash, pshot, nova, zap, ring, spark, wave, charge, fxGlow: glow, fxBloom: bloom });
})();
