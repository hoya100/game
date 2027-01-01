// v5.8 이펙트 v3: 도트로 찍는 이펙트 층 + 기술 모양마다 고유 이펙트 + 다크소울풍 성질(불=재·검은 연기, 어둠=검은 핵) + 합체 섞기
// - 모든 빛 이펙트는 화면의 1/PX 크기 캔버스에 그린 뒤 가장 가까운 점으로 키운다 → 바닥 도트와 같은 굵기
// - 검은 연기·그을음은 따로(보통 합성), 빛은 더하기 합성
'use strict';
const FX2 = (() => {
  const A = document.createElement('canvas'), N = document.createElement('canvas'), a = A.getContext('2d', { willReadFrequently: true }), n = N.getContext('2d', { willReadFrequently: true });
  let PX = 4;
  // ---------- 성질 양식 ----------
  // c: 바깥 빛, core: 속 심, smoke: 연기색(null이면 없음), mote: 튀는 것, dark: 속이 검은 성질
  const ES = {
    none:   { c: '#9aa6c0', core: '#eef2f8', smoke: '#14161c', mote: '#cfd6e4' },
    fire:   { c: '#ff6a1a', core: '#ffd890', smoke: '#1a0c06', mote: '#ffb050' },
    ice:    { c: '#6cc8f0', core: '#ffffff', smoke: null, mote: '#e8f8ff' },
    bolt:   { c: '#ffd84a', core: '#ffffff', smoke: null, mote: '#fff4b0' },
    wind:   { c: '#9ae0c0', core: '#f0fff8', smoke: null, mote: '#d0f4e4' },
    dark:   { c: '#8a4cf0', core: '#0a0410', smoke: '#0c0614', mote: '#c8a0ff', dark: true },
    holy:   { c: '#ffd890', core: '#fffaf0', smoke: null, mote: '#fff0c8' },
    blood:  { c: '#c0242c', core: '#ff9a90', smoke: '#1a0406', mote: '#ff6a6a' },
    poison: { c: '#7ac83a', core: '#e0ffb0', smoke: '#0c1406', mote: '#b0f070' },
    plague: { c: '#8aa83a', core: '#e8f0b0', smoke: '#10140a', mote: '#c0d070' },
    curse:  { c: '#a03ab0', core: '#200826', smoke: '#100414', mote: '#e090f0', dark: true },
    death:  { c: '#6a8a9a', core: '#10161a', smoke: '#0a0e10', mote: '#b0c8d0', dark: true },
    earth:  { c: '#c89a5a', core: '#fff0d0', smoke: '#14100a', mote: '#e0c090' },
    nature: { c: '#6ad070', core: '#f0fff0', smoke: null, mote: '#b0f0b0' },
  };
  const es = el => ES[el] || (ELEMENTS[el] ? { c: ELEMENTS[el].color, core: '#ffffff', smoke: null, mote: ELEMENTS[el].color } : ES.none);
  const rgb = h => { const v = parseInt(h.slice(1), 16); return `${v >> 16 & 255},${v >> 8 & 255},${v & 255}`; };
  const glowC = new Map();
  const glow = col => { let c = glowC.get(col); if (c) return c; c = document.createElement('canvas'); c.width = c.height = 32; const q = c.getContext('2d'), gr = q.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, col); gr.addColorStop(0.3, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = gr; q.fillRect(0, 0, 32, 32); glowC.set(col, c); return c; };
  const bloom = (g, x, y, r, col, al) => { if (al <= 0) return; g.globalAlpha = Math.min(1, al); g.drawImage(glow(col), x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; };
  const part = (...q) => { try { addPart(...q); } catch (e) {} };
  const V = () => S.vfx || (S.vfx = []), SM = () => S.vsmoke || (S.vsmoke = []);
  function smoke(x, y, r, col, n = 4, spread = 1) { if (!col) return; { let c = 0; for (const s of SM()) if (Math.abs(s.x - x) < 110 && Math.abs(s.y - y) < 90) c++; if (c > 7) return; }   // 여럿이 한 번에 쓰러져도 연기가 하얗게 뭉치지 않게
    for (let i = 0; i < n; i++) { const an = Math.random() * 6.283, sp = (20 + Math.random() * 50) * spread;
    SM().push({ x: x + Math.cos(an) * r * 0.4, y: y + Math.sin(an) * r * 0.4, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp - 10, r: r * (0.35 + Math.random() * 0.4), t: 0, max: 0.7 + Math.random() * 0.6, col }); } }
  function motes(x, y, st, n, sp = 1, up = 1) { for (let i = 0; i < n; i++) { const an = Math.random() * 6.283, v = (60 + Math.random() * 180) * sp;
    part(x, y, 6, Math.cos(an) * v, Math.sin(an) * v, (60 + Math.random() * 140) * up, 0.35 + Math.random() * 0.5, i % 3 ? st.mote : st.core, 2 + Math.random() * 1.5, true); } }

  // ---------- 기술이 나갈 때: 모양마다 고유 표식을 붙인다 ----------
  const _fire = fireShape;
  fireShape = function (shape, els, mul, big, mods = {}) {
    const n0 = S.pshots.length, f0 = S.fx.length, r0 = S.runes.length, P = mods.at || S.p, el = els[0] || 'none';
    _fire(shape, els, mul, big, mods);
    for (let i = n0; i < S.pshots.length; i++) if (!S.pshots[i].look) S.pshots[i].look = shape;
    for (let i = f0; i < S.fx.length; i++) if (!S.fx[i].look) { S.fx[i].look = shape; S.fx[i].el = el; }
    for (let i = r0; i < S.runes.length; i++) if (!S.runes[i].look) S.runes[i].look = shape;
    const dir = mods.dir ?? S.p.face, st = es(el), k = big ? 1.6 : 1;
    if (shape === 'nova') { V().push({ kind: 'crater', seed: Math.random() * 6, x: P.x, y: P.y, R: (SHAPES.nova.r || 110) * (mods.r || 1) * k, el, t: 0, max: 0.9 }); smoke(P.x, P.y, 70 * k, st.smoke, 8, 1.6); }
    if (shape === 'cleave' || shape === 'spin') { smoke(P.x + Math.cos(dir) * 50, P.y + Math.sin(dir) * 50, 40, st.smoke, 4); if (shape === 'spin') V().push({ kind: 'whirl', x: P.x, y: P.y, R: (SHAPES.spin.r || 90) * k, el, t: 0, max: 0.45 }); }
    if (shape === 'lance' && !mods.at) V().push({ kind: 'thrust', x: P.x, y: P.y, dir, L: (SHAPES.lance.dist || 180) * (mods.dist || 1) * k, el, t: 0, max: 0.35 });
    if (shape === 'bolt' || shape === 'fan' || shape === 'dagger') V().push({ kind: 'muzzle', x: P.x, y: P.y, dir, el, look: shape, t: 0, max: 0.18 });
  };
  // 합체: ②가 만든 운반체(verbs.js)는 ②의 모양으로 보이고, 안에 ①의 작은 표식을 품는다
  const _cast = castSkill;
  castSkill = function (i) {
    const n0 = S.pshots.length; _cast(i);
    const s = LOADOUT.skills[i], L = linkMove(s); if (!L) return;
    const look = L[2] ? (PREV_JOB[actOf(L)] || [])[1] || 'bolt' : L[0], inner = s[2] ? 'job' : s[0];
    for (let j = n0; j < S.pshots.length; j++) { const b = S.pshots[j]; if (b.onEnd && !b.keepLook) { b.look = look === 'charge' ? 'charge' : look === 'dagger' ? 'dagger' : look === 'sprite' ? 'wisp' : 'orb'; b.inner = inner; } }
  };

  // ---------- 매 장면 ----------
  const _upd = updateSkills;
  updateSkills = function (dt) {
    _upd(dt);
    if (S.vfx) { for (const v of S.vfx) v.t += dt; S.vfx = S.vfx.filter(v => v.t < v.max); }
    if (S.vsmoke) { for (const q of S.vsmoke) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 0.94; q.vy *= 0.94; } S.vsmoke = S.vsmoke.filter(q => q.t < q.max); if (S.vsmoke.length > 160) S.vsmoke.splice(0, S.vsmoke.length - 160); }
    for (const b of S.pshots) if (b.look && Math.random() < 0.5) { const st = es((b.els || [])[0] || 'none'); if (st.smoke && b.look === 'bolt') SM().push({ x: b.x, y: b.y, vx: 0, vy: -8, r: b.r * 0.9, t: 0, max: 0.45, col: st.smoke }); }
  };

  // ---------- 그리기 ----------
  // 바닥 좌표(floor) / 선 것(stand) 변환을 작은 캔버스 기준으로
  const fT = g => { const z = cam.z; g.setTransform(z / PX, 0, 0, z * VIEW.K / PX, scrX(0) / PX, scrY(0) / PX); };
  const sT = (g, x, y, lift) => { const z = cam.z; g.setTransform(z / PX, 0, 0, z / PX, (scrX(x) - z * x) / PX, (scrY(y) - z * (y + lift)) / PX); };
  const add = (g, f) => { const o = g.globalCompositeOperation; g.globalCompositeOperation = 'lighter'; f(); g.globalCompositeOperation = o; };

  // 탄 모양별
  function shot(g, b) {
    const el = (b.els || [])[0] || 'none', st = es(el), sp = Math.hypot(b.vx || 0, b.vy || 0) || 1, ux = (b.vx || 0) / sp, uy = (b.vy || 0) / sp, r = b.r, t = performance.now() / 1000;
    const look = b.look || 'bolt', px = -uy, py = ux;
    const tail = (L, w, col, al) => { const gr = g.createLinearGradient(b.x, b.y, b.x - ux * L, b.y - uy * L); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = al; g.fillStyle = gr;
      g.beginPath(); g.moveTo(b.x + px * w, b.y + py * w); g.lineTo(b.x - ux * L, b.y - uy * L); g.lineTo(b.x - px * w, b.y - py * w); g.closePath(); g.fill(); g.globalAlpha = 1; };
    const head = (len, w, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(b.x + ux * len, b.y + uy * len); g.lineTo(b.x + px * w, b.y + py * w); g.lineTo(b.x - ux * len * 0.6, b.y - uy * len * 0.6); g.lineTo(b.x - px * w, b.y - py * w); g.closePath(); g.fill(); };
    add(g, () => {
      if (look === 'bolt' || look === 'lance') {   // 영혼의 화살: 길쭉한 마름모 촉 + 나선 불티 + 긴 꼬리
        tail(r * 10, r * 0.9, st.c, 0.75); bloom(g, b.x, b.y, r * 5, st.c, 0.7); head(r * 2.2, r * 0.8, st.c); head(r * 1.5, r * 0.4, st.core);
        for (let i = 0; i < 3; i++) { const ph = t * 18 + i * 2.1, d = r * 3 + i * r * 2.5, w = Math.sin(ph) * r * 1.1; g.fillStyle = st.mote; g.fillRect(b.x - ux * d + px * w - 1, b.y - uy * d + py * w - 1, 2.5, 2.5); }
      } else if (look === 'fan') {   // 부채: 도는 수정 조각
        tail(r * 6, r * 0.5, st.c, 0.5); bloom(g, b.x, b.y, r * 3.5, st.c, 0.55);
        const an = t * 20; g.save(); g.translate(b.x, b.y); g.rotate(an); g.fillStyle = st.c; g.beginPath(); g.moveTo(0, -r * 1.6); g.lineTo(r * 0.7, 0); g.lineTo(0, r * 1.6); g.lineTo(-r * 0.7, 0); g.closePath(); g.fill();
        g.fillStyle = st.core; g.fillRect(-r * 0.2, -r * 0.9, r * 0.4, r * 1.8); g.restore();
      } else if (look === 'dagger') {   // 단검: 가는 은빛 날 + 잔상 둘
        for (let i = 2; i >= 0; i--) { const o = i * r * 3.5; g.globalAlpha = i ? 0.3 / i : 1; g.strokeStyle = i ? st.c : '#e8ecf4'; g.lineWidth = i ? 2 : 2.5;
          g.beginPath(); g.moveTo(b.x - ux * o + ux * r * 2, b.y - uy * o + uy * r * 2); g.lineTo(b.x - ux * o - ux * r * 2.5, b.y - uy * o - uy * r * 2.5); g.stroke(); }
        g.globalAlpha = 1; bloom(g, b.x, b.y, r * 3, st.c, 0.5);
      } else if (look === 'charge') {   // 짐승 정령: 머리 모양 빛 + 갈기 불꽃
        tail(r * 5, r * 1.1, st.c, 0.6); bloom(g, b.x, b.y, r * 3.5, st.c, 0.6);
        g.save(); g.translate(b.x, b.y); g.rotate(Math.atan2(uy, ux)); g.fillStyle = st.c;
        g.beginPath(); g.moveTo(r * 1.4, 0); g.lineTo(r * 0.2, -r * 0.8); g.lineTo(-r * 0.4, -r * 1.4); g.lineTo(-r * 0.3, -r * 0.5); g.lineTo(-r * 1.2, 0); g.lineTo(-r * 0.3, r * 0.5); g.lineTo(-r * 0.4, r * 1.4); g.lineTo(r * 0.2, r * 0.8); g.closePath(); g.fill();
        g.fillStyle = st.core; g.fillRect(r * 0.5, -r * 0.35, r * 0.3, r * 0.2); g.fillRect(r * 0.5, r * 0.15, r * 0.3, r * 0.2); g.restore();
      } else if (look === 'wisp') {   // 정령불: 흔들리는 꼬리
        for (let i = 0; i < 5; i++) { const d = i * r * 1.4, w = Math.sin(t * 14 + i) * r * 0.6; bloom(g, b.x - ux * d + px * w, b.y - uy * d + py * w, r * (2.4 - i * 0.35), st.c, 0.6 - i * 0.1); }
        g.fillStyle = st.core; g.fillRect(b.x - 2, b.y - 2, 4, 4);
      } else {   // 합체 운반체(orb): 성질 빛 구슬
        tail(r * 7, r, st.c, 0.6); bloom(g, b.x, b.y, r * 4.5, st.c, 0.8); g.fillStyle = st.core; g.beginPath(); g.arc(b.x, b.y, r * 0.6, 0, 7); g.fill();
      }
      if (b.inner) inner(g, b.x, b.y, r * 1.5, b.inner, st, t);   // 품고 있는 ①
    });
    if (st.dark) { g.fillStyle = st.core; g.beginPath(); g.arc(b.x, b.y, r * 0.5, 0, 7); g.fill(); }   // 어둠: 빛 속 검은 심
  }
  function inner(g, x, y, R, k, st, t) {   // 합체 운반체 속 ①의 작은 표식
    g.strokeStyle = '#ffffff'; g.fillStyle = '#ffffff'; g.lineWidth = 1.5; g.globalAlpha = 0.9;
    if (k === 'cleave' || k === 'spin') { g.beginPath(); g.arc(x, y, R, t * 12, t * 12 + 2.2); g.stroke(); }
    else if (k === 'nova') { g.beginPath(); g.arc(x, y, R * (0.6 + 0.4 * Math.sin(t * 16)), 0, 7); g.stroke(); }
    else if (k === 'fist') { g.fillRect(x - 2, y - R, 4, R * 1.4); }
    else if (k === 'fan') { for (let i = 0; i < 3; i++) { const an = t * 10 + i * 2.09; g.fillRect(x + Math.cos(an) * R - 1, y + Math.sin(an) * R - 1, 3, 3); } }
    else { g.beginPath(); g.moveTo(x - R, y); g.lineTo(x + R, y); g.moveTo(x, y - R); g.lineTo(x, y + R); g.stroke(); }
    g.globalAlpha = 1;
  }
  // 바닥 이펙트(vfx)
  function vfx(g, v) {
    const k = v.t / v.max, st = es(v.el), c = rgb(st.c);
    add(g, () => {
      if (v.kind === 'crater') {   // 파동: 짧고 굵은 균열(가운데 굵고 끝이 가늘게) 속에서 빛이 새고, 흙먼지 고리가 퍼진다
        const grow = Math.min(1, k * 4), fade = 1 - Math.max(0, (k - 0.35) / 0.65), R = v.R * 0.55 * grow;
        for (let i = 0; i < 6; i++) { const an = i / 6 * 6.283 + (v.seed || 0), L = R * (0.7 + ((i * 37) % 10) / 20), bend = (((i * 53) % 10) - 5) / 30;
          const pt = (u, off) => { const aa = an + bend * u * 3; return [v.x + Math.cos(aa) * L * u + Math.cos(aa + 1.57) * off, v.y + Math.sin(aa) * L * u + Math.sin(aa + 1.57) * off]; };
          const poly = (w, col, al) => { g.globalAlpha = al * fade; g.fillStyle = col; g.beginPath(); for (let j = 0; j <= 6; j++) { const u = j / 6, [x, y] = pt(u, w * (1 - u)); j ? g.lineTo(x, y) : g.moveTo(x, y); }
            for (let j = 6; j >= 0; j--) { const u = j / 6, [x, y] = pt(u, -w * (1 - u)); g.lineTo(x, y); } g.closePath(); g.fill(); };
          poly(9, st.c, 0.35); poly(4, st.c, 0.9); poly(1.5, st.core, 1); }
        bloom(g, v.x, v.y, v.R * 0.5, st.c, 0.7 * fade);
        const dr = v.R * (0.3 + k * 1.1); g.globalAlpha = 0.5 * (1 - k); g.strokeStyle = st.mote; g.lineWidth = 3 * (1 - k) + 1; g.setLineDash([4, 6]); g.beginPath(); g.arc(v.x, v.y, dr, 0, 7); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
      }
      if (v.kind === 'whirl') {   // 회전 베기: 두 겹 도는 칼바람
        for (let j = 0; j < 2; j++) { const a0 = k * 9 + j * Math.PI, R = v.R * (0.75 + j * 0.25); g.lineWidth = 6 * (1 - k) + 1; g.strokeStyle = j ? st.c : st.core; g.globalAlpha = 1 - k;
          g.beginPath(); g.arc(v.x, v.y, R, a0, a0 + 2.4); g.stroke(); } g.globalAlpha = 1;
      }
      if (v.kind === 'thrust') {   // 찌르기: 앞으로 뻗는 빛 창날 + 끝 충격
        const L = v.L * Math.min(1, k * 3), ex = v.x + Math.cos(v.dir) * L, ey = v.y + Math.sin(v.dir) * L, px = -Math.sin(v.dir), py = Math.cos(v.dir), w = 9 * (1 - k);
        g.fillStyle = `rgba(${c},${0.7 * (1 - k)})`; g.beginPath(); g.moveTo(v.x + px * w, v.y + py * w); g.lineTo(ex, ey); g.lineTo(v.x - px * w, v.y - py * w); g.closePath(); g.fill();
        g.strokeStyle = st.core; g.globalAlpha = 1 - k; g.lineWidth = 1.5; g.beginPath(); g.moveTo(v.x, v.y); g.lineTo(ex, ey); g.stroke(); g.globalAlpha = 1; bloom(g, ex, ey, 30, st.c, 1 - k);
      }
      if (v.kind === 'muzzle') { bloom(g, v.x + Math.cos(v.dir) * 16, v.y + Math.sin(v.dir) * 16, 26, st.c, 1 - k); }
      if (v.kind === 'react') {   // 반응: 두 성질 색이 엇갈려 도는 고리 + 번쩍
        const s2 = es(v.el2), R = 30 + k * v.R; g.lineWidth = 5 * (1 - k) + 1;
        for (let j = 0; j < 6; j++) { g.strokeStyle = j % 2 ? st.c : s2.c; g.globalAlpha = 1 - k; const a0 = j * 1.047 + k * 5; g.beginPath(); g.arc(v.x, v.y, R, a0, a0 + 0.8); g.stroke(); }
        g.globalAlpha = 1; if (k < 0.3) bloom(g, v.x, v.y, Math.min(70, v.R * 0.8), st.c, (0.3 - k) * 2.2);   // 범위가 커져도 흰 원판이 되지 않게
      }
    });
  }
  // 마법진: 가는 두 겹 고리 사이에 룬 글자가 돌고, 가운데는 차오르는 빛. 다 차면 솟는다
  const RK = ['bolt', 'nova', 'fan', 'cleave', 'spin', 'dagger', 'fist', 'charge'];
  function circle(g, r) {
    const k = 1 - r.t / r.max, el = (r.els || [])[0] || 'none', st = es(el), t = performance.now() / 1000, R = r.r;
    add(g, () => {
      const gr = g.createRadialGradient(r.x, r.y, 0, r.x, r.y, R); gr.addColorStop(0, `rgba(${rgb(st.c)},${0.05 + 0.22 * k})`); gr.addColorStop(1, `rgba(${rgb(st.c)},0.02)`);
      g.fillStyle = gr; g.beginPath(); g.arc(r.x, r.y, R * k, 0, 7); g.fill();
      g.strokeStyle = st.c; g.globalAlpha = 1; g.lineWidth = 3; g.beginPath(); g.arc(r.x, r.y, R, 0, 7); g.stroke(); g.globalAlpha = 0.7; g.lineWidth = 2; g.beginPath(); g.arc(r.x, r.y, R * 0.74, 0, 7); g.stroke();
      const n = 8, sz = R * 0.09;   // 고리 사이 룬 글자(ART.RUNES 획)
      g.globalAlpha = 1; g.lineWidth = 2.2; g.strokeStyle = st.core;
      for (let i = 0; i < n; i++) { const an = i / n * 6.283 + t * 0.7, cx = r.x + Math.cos(an) * R * 0.87, cy = r.y + Math.sin(an) * R * 0.87, sk = ART.RUNES[RK[i]] || [];
        g.beginPath(); for (const s2 of sk) s2.forEach(([x, y], j) => { const X = cx + x * sz, Y = cy + y * sz; j ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.stroke(); }
      g.globalAlpha = 1; bloom(g, r.x, r.y, R * 0.6, st.c, 0.1 + k * 0.3);
      if (k > 0.8) pillar(g, r, (k - 0.8) * 5, st, t);
    });
  }
  // v7.2 솟는 빛기둥: 도트 줄기 여러 가닥(가운데 높고 밝게) + 위로 올라가는 밝은 띠 + 꼭대기에서 부서져 튀는 조각. 시간은 1/15초씩 끊는다
  function pillar(g, r, q, st, t) {
    const ts = Math.floor(t * 15) / 15, R = r.r, u = 3, H = 230 * Math.min(1, q * 1.6), cols = Math.max(3, Math.round(R * 0.3 / u)), seed = (r.x * 7 + r.y * 13) | 0;
    const hsh = n => { n = Math.imul(n ^ (n >>> 15), 2246822519); n = Math.imul(n ^ (n >>> 13), 3266489917); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
    for (let i = -cols; i <= cols; i++) { const e = Math.abs(i) / cols, h = H * (1 - e * e * 0.7) * (0.85 + 0.15 * hsh(seed + i * 31 + Math.floor(ts * 15)));
      const x = r.x + i * u - u / 2;
      g.globalAlpha = e < 0.25 ? 0.75 : 0.25 + 0.4 * (1 - e); g.fillStyle = e < 0.25 ? st.core : st.c; g.fillRect(x, r.y - h, u, h);
      for (let b = 0; b < 4; b++) { const yy = ((ts * 220 + b * 45 + (i & 1) * 9) % h); g.globalAlpha = 0.45 * (1 - e); g.fillStyle = st.core; g.fillRect(x, r.y - yy - u * 2, u, u * 2); }   // 오르는 띠
      if (hsh(seed + i * 17) > 0.45) { const fy = ((ts * 160 + hsh(seed + i) * 80) % 60); g.globalAlpha = 1 - fy / 60; g.fillStyle = st.mote; g.fillRect(x, r.y - h - fy - u, u, u); } }   // 꼭대기 조각
    g.globalAlpha = 0.8; g.fillStyle = st.c; g.fillRect(r.x - (cols + 2) * u, r.y - u, (cols * 2 + 4) * u, u * 2);   // 밑동 빛
    g.globalAlpha = 1;
  }
  // 그을음·연기(보통 합성): 검고 둥근 덩어리가 퍼지며 옅어진다
  function smokeDraw(g) {
    for (const q of S.vsmoke || []) { const k = q.t / q.max; g.globalAlpha = 0.55 * (1 - k) * Math.min(1, k * 6); g.fillStyle = q.col; g.beginPath(); g.arc(q.x, q.y, q.r * (1 + k * 1.2), 0, 7); g.fill(); }
    g.globalAlpha = 1;
  }
  // 기존 베기·터짐을 성질 양식으로 덧칠: 불은 재와 연기, 어둠은 검은 핵
  function overlay(g, f) {
    if (!f.look || f._ov) return; f._ov = 1; const st = es(f.el || 'none');
    if (f.type === 'slash') { motes(f.x + Math.cos(f.dir) * (f.range || 80) * 0.8, f.y + Math.sin(f.dir) * (f.range || 80) * 0.8, st, 8, 0.8); }
    if (f.type === 'nova') { motes(f.x, f.y, st, 14, 1.2, 1.4); }
  }

  // 빛 층: 밝기(가장 센 채널)를 5칸 계단으로, 색조는 그대로 두고 어두운 칸은 짙게·밝은 칸은 흰빛으로 기운다
  // 그늘 층: 짙기를 점 섞기로 켜고 끄며 2단(옅은 그늘·짙은 그늘)
  const BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
  const LV = [0, 0.36, 0.64, 0.88, 1], WH = [0, 0, 0.04, 0.22, 0.62];
  let dirty = false;
  function quantize(a, n, W, H) {
    if (!dirty) return;
    const im = a.getImageData(0, 0, W, H), d = im.data;
    for (let y = 0, o = 0; y < H; y++) for (let x = 0; x < W; x++, o += 4) {
      const al = d[o + 3] / 255; if (!al) continue; const r = d[o] * al, gg = d[o + 1] * al, b = d[o + 2] * al, m = r > gg ? (r > b ? r : b) : (gg > b ? gg : b); if (m < 6) { d[o + 3] = 0; continue; }   // 투명도를 곱해 실제 밝기로
      const I = m / 255 * 1.35, q = Math.floor(I * 4.4 + BY[(y & 3) * 4 + (x & 3)] - 0.85), i = q < 0 ? 0 : q > 4 ? 4 : q;
      if (!i) { d[o] = d[o + 1] = d[o + 2] = d[o + 3] = 0; continue; }
      const k = LV[i] * 255 / m, w = WH[i];
      d[o] = r * k + (255 - r * k) * w; d[o + 1] = gg * k + (255 - gg * k) * w; d[o + 2] = b * k + (255 - b * k) * w; d[o + 3] = 255; }
    a.putImageData(im, 0, 0);
    const sm = n.getImageData(0, 0, W, H), e = sm.data;
    for (let y = 0, o = 0; y < H; y++) for (let x = 0; x < W; x++, o += 4) { const al = e[o + 3] / 255; if (!al) continue;
      if (al * 1.25 < BY[(y & 3) * 4 + (x & 3)]) { e[o + 3] = 0; continue; }
      const deep = al > 0.55, f = deep ? 0.55 : 1; e[o] *= f; e[o + 1] *= f; e[o + 2] *= f; e[o + 3] = deep ? 235 : 170; }
    n.putImageData(sm, 0, 0);
  }

  function draw(g) {
    dirty = true;   // 그린 게 없으면 빈 캔버스라 금방 끝난다
    PX = Math.max(3, Math.round(3 * cam.z * 0.85));
    const W = Math.ceil(vw / PX), H = Math.ceil(vh / PX);
    if (A.width !== W || A.height !== H) { A.width = N.width = W; A.height = N.height = H; }
    a.setTransform(1, 0, 0, 1, 0, 0); a.clearRect(0, 0, W, H); n.setTransform(1, 0, 0, 1, 0, 0); n.clearRect(0, 0, W, H);
    fT(n);
    for (const v of S.vfx || []) if (v.kind === 'crater') { const k = v.t / v.max, gr = n.createRadialGradient(v.x, v.y, 0, v.x, v.y, v.R * 0.7); gr.addColorStop(0, `rgba(0,0,0,${0.55 * (1 - k)})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); n.fillStyle = gr; n.beginPath(); n.arc(v.x, v.y, v.R * 0.7, 0, 7); n.fill(); }
    smokeDraw(n);
    for (const f of S.fx) if (f.type !== 'spark' && f.el && es(f.el).dark && f.type === 'nova') { const k = 1 - f.t / f.max; n.globalAlpha = 0.7 * (1 - k); n.fillStyle = es(f.el).core; n.beginPath(); n.arc(f.x, f.y, f.R * 0.35 * Math.min(1, k * 3), 0, 7); n.fill(); n.globalAlpha = 1; }
    fT(a);
    for (const r of S.runes) if (!r.fist) circle(a, r);
    for (const v of S.vfx || []) vfx(a, v);
    for (const f of S.fx) if (f.type !== 'spark') { ART[f.type](a, f); overlay(a, f); }
    if (typeof drawVerbs === 'function') drawVerbs(a);
    for (const b of S.pshots) { sT(a, b.x, b.y, 14); if (typeof figTip === 'function') figTip(a, b); if (b.look) shot(a, b); else ART.pshot(a, b); }
    for (const f of S.fx) if (f.type === 'spark') { sT(a, f.x, f.y, 14); ART.spark(a, f); }
    // v7.2 빛나는 입자(불티·재)도 이 층에서 같은 굵기로
    a.setTransform(1, 0, 0, 1, 0, 0); a.globalCompositeOperation = 'lighter';
    for (const q of S.parts || []) { if (!q.glow) continue; const k = q.life / q.max, s = Math.max(1, Math.round(q.size * cam.z / PX));
      a.globalAlpha = Math.min(1, k * 1.5); a.fillStyle = q.color; a.fillRect(Math.round(scrX(q.x) / PX - s / 2), Math.round((scrY(q.y) - q.z * cam.z) / PX - s / 2), s, s); }
    a.globalAlpha = 1; a.globalCompositeOperation = 'source-over';
    // v7.2 색 계단: 부드럽게 그린 빛·그늘을 fx3처럼 끊긴 색 단계 + 4×4 점 섞기로 바꾼다
    quantize(a, n, W, H);
    // 작은 캔버스 → 화면(가장 가까운 점으로 키움)
    const o = g.imageSmoothingEnabled; g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false;
    g.drawImage(N, 0, 0, W * PX * dpr, H * PX * dpr);
    const op = g.globalCompositeOperation; g.globalCompositeOperation = 'lighter'; g.drawImage(A, 0, 0, W * PX * dpr, H * PX * dpr); g.globalCompositeOperation = op;
    g.imageSmoothingEnabled = o;
  }
  return { draw, es, smoke, motes, V };
})();
