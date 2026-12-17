// v8.2 1단계 보스 '녹슨 파수꾼'을 코드로 그린다(AI 그림 대신). 부위(다리·몸통·머리·팔·도끼·방패)를 네모 도트로 따로 그리고,
// 부위마다 각도를 부드럽게 옮겨 애니메이션처럼 움직인다. 전투 수치·판정은 건드리지 않고 그리기만 바꾼다.
// 되돌리기: 아래 BOSS_RIG_ON 을 false 로 (또는 주소 끝에 ?ai=1) → 예전 AI 그림(bossimg.js)으로 돌아간다.
const BOSS_RIG_ON = !/[?&]ai=1/.test(location.search);
(() => {
  if (!BOSS_RIG_ON) return;
  // 색: 흑철 갑옷 + 녹 + 푸른 눈
  const C = { o: '#0b0c0f', d: '#1d2026', m: '#2c3139', l: '#424953', h: '#66707c', r: '#6e3b20', r2: '#94552c', w: '#3e2a1b', w2: '#5b3f28',
    s: '#7c858e', s2: '#b9c3ca', eye: '#8fe0ff', eye2: '#f2fdff', crack: '#050506' };
  const mk = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const q = c.getContext('2d'); f(q); return c; };
  const px = (q, x, y, w, h, col) => { q.fillStyle = col; q.fillRect(x, y, w, h); };
  // 테두리 + 바탕 + 위·왼쪽 밝게 + 아래·오른쪽 어둡게
  function box(q, x, y, w, h, base = C.m, lit = C.l, dark = C.d) {
    px(q, x, y, w, h, C.o); px(q, x + 1, y + 1, w - 2, h - 2, base);
    px(q, x + 1, y + 1, w - 2, 1, lit); px(q, x + 1, y + 1, 1, h - 2, lit);
    px(q, x + 1, y + h - 2, w - 2, 1, dark); px(q, x + w - 2, y + 1, 1, h - 2, dark);
  }
  const darker = (src, a) => mk(src.width, src.height, q => { q.drawImage(src, 0, 0); q.globalCompositeOperation = 'source-atop'; q.fillStyle = `rgba(0,0,0,${a})`; q.fillRect(0, 0, src.width, src.height); });

  // ── 부위 그림 (모두 오른쪽을 본다) ──
  const THIGH = mk(7, 11, q => { box(q, 0, 0, 7, 11); px(q, 2, 2, 2, 6, C.h); px(q, 1, 8, 5, 1, C.r); });
  const SHIN = mk(9, 12, q => { box(q, 0, 0, 7, 10); px(q, 1, 0, 5, 2, C.l); px(q, 2, 3, 1, 5, C.h); px(q, 4, 6, 2, 1, C.r);
    box(q, 0, 9, 9, 3, C.m, C.l, C.d); });   // 쇠 장화(앞으로 길다)
  const TORSO = mk(20, 19, q => {
    box(q, 1, 0, 18, 15, C.m, C.l, C.d);
    px(q, 3, 2, 14, 2, C.l); px(q, 4, 2, 6, 1, C.h);            // 가슴판 윗선
    px(q, 10, 3, 1, 10, C.d); px(q, 11, 3, 1, 9, C.h);          // 가운데 능선
    px(q, 4, 6, 2, 2, C.r); px(q, 5, 7, 1, 2, C.r2); px(q, 14, 9, 3, 2, C.r); px(q, 15, 9, 1, 1, C.r2); px(q, 7, 11, 2, 1, C.r);   // 녹
    px(q, 0, 14, 20, 3, C.o); px(q, 1, 15, 18, 1, C.w2);        // 허리띠
    px(q, 9, 15, 2, 1, C.s);
    box(q, 2, 16, 7, 3, C.d, C.m, C.o); box(q, 10, 16, 7, 3, C.d, C.m, C.o);   // 허리 갑옷
  });
  const HEAD = mk(14, 15, q => {
    px(q, 6, 0, 3, 2, C.r);                                     // 녹슨 볏
    box(q, 1, 2, 12, 12, C.m, C.l, C.d);
    px(q, 2, 3, 9, 1, C.h); px(q, 2, 4, 1, 3, C.h);
    px(q, 4, 7, 9, 2, C.o);                                     // 면갑 틈(눈)
    px(q, 9, 7, 2, 1, C.eye); px(q, 12, 7, 1, 1, C.eye); px(q, 10, 7, 1, 1, C.eye2);
    for (let i = 0; i < 3; i++) px(q, 8 + i * 2, 10, 1, 2, C.o);   // 숨구멍
    px(q, 2, 11, 3, 1, C.r);
    px(q, 0, 12, 7, 2, C.o); px(q, 1, 12, 5, 1, C.d);           // 목 가리개
  });
  const PAUL = mk(12, 8, q => { box(q, 0, 2, 12, 6, C.m, C.l, C.d); box(q, 1, 0, 10, 4, C.m, C.h, C.d); px(q, 3, 5, 3, 1, C.r); });
  const ARM = mk(6, 15, q => { box(q, 0, 0, 6, 8); px(q, 1, 7, 4, 1, C.r); box(q, 0, 8, 6, 7, C.m, C.l, C.d); px(q, 0, 11, 6, 4, C.o); px(q, 1, 11, 4, 3, C.l); });
  // 양날 도끼: 위에 날, 아래 손잡이. 잡는 곳 = (8, 33)
  const AXE = mk(17, 40, q => {
    px(q, 7, 0, 3, 40, C.o); px(q, 8, 1, 1, 38, C.w2); px(q, 8, 22, 1, 6, C.w);
    for (let i = 0; i < 4; i++) px(q, 7, 28 + i * 3, 3, 1, C.o);   // 손잡이 감은 끈
    for (let i = 0; i < 13; i++) {                              // 날 두 개(가운데서 멀수록 넓다)
      const t = Math.sin(Math.PI * i / 12), w = Math.round(2 + 5 * (1 - Math.abs(i - 6) / 6) + 1.5 * t);
      px(q, 7 - w, 2 + i, w, 1, C.o); px(q, 10, 2 + i, w, 1, C.o);
      if (w > 1) { px(q, 8 - w, 2 + i, w - 1, 1, C.s); px(q, 10, 2 + i, w - 1, 1, C.s); px(q, 8 - w, 2 + i, 1, 1, C.s2); px(q, 9 + w - 1, 2 + i, 1, 1, C.s2); }
    }
    px(q, 3, 6, 2, 2, C.r); px(q, 12, 9, 2, 1, C.r);              // 날의 녹
    box(q, 6, 1, 5, 15, C.d, C.m, C.o);                          // 날 사이 쇠 머리
  });
  // 금 간 방패: 가운데 = (9, 11)
  const SHIELD = mk(18, 24, q => {
    for (let y = 0; y < 24; y++) { const inset = y < 15 ? 0 : Math.round((y - 15) * 0.95); px(q, inset, y, 18 - inset * 2, 1, C.o);
      if (y > 0 && y < 23 && 18 - inset * 2 > 2) { px(q, inset + 1, y, 16 - inset * 2, 1, y < 2 ? C.h : C.l); if (16 - inset * 2 > 4) px(q, inset + 2, y, 14 - inset * 2, 1, y % 5 ? C.m : C.d); } }
    px(q, 2, 2, 14, 1, C.h);
    box(q, 7, 9, 5, 5, C.l, C.h, C.d);                           // 방패 가운데 쇠
    px(q, 3, 16, 3, 2, C.r); px(q, 12, 4, 2, 3, C.r); px(q, 13, 5, 1, 1, C.r2);
    [[12, 1], [12, 2], [11, 3], [11, 4], [12, 5], [11, 6], [10, 7], [10, 8], [9, 14], [8, 15], [8, 16], [9, 17], [8, 18], [7, 19], [7, 20]].forEach(([x, y]) => { px(q, x, y, 1, 1, C.crack); px(q, x + 1, y, 1, 1, C.h); });   // 금
  });
  const THIGH_B = darker(THIGH, 0.35), SHIN_B = darker(SHIN, 0.35), ARM_B = darker(ARM, 0.3), PAUL_B = darker(PAUL, 0.3), AXE_B = darker(AXE, 0.12);

  // ── 인형 한 장(낮은 해상도) → 화면에 확대(도트가 또렷하게) ──
  const DW = 96, DH = 84, GY = 76, CX = 46, UNIT = 48;   // 땅 y=76, 서 있는 키 약 48칸
  const doll = mk(DW, DH, () => {}), dq = doll.getContext('2d'); dq.imageSmoothingEnabled = false;
  const white = mk(DW, DH, () => {}), wq = white.getContext('2d');
  function part(img, ox, oy, x, y, a) { dq.save(); dq.translate(x, y); dq.rotate(a); dq.drawImage(img, -ox, -oy); dq.restore(); }
  // 두 마디 다리: 엉덩이 H에서 발 F로(무릎은 앞으로 굽는다)
  function leg(hx, hy, fx, fy, back) {
    const L1 = 9, L2 = 10, dx = fx - hx, dy = fy - hy, d = Math.min(L1 + L2 - 0.01, Math.hypot(dx, dy)), base = Math.atan2(dy, dx);
    const k = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d))));
    const a1 = base - k, kx = hx + Math.cos(a1) * L1, ky = hy + Math.sin(a1) * L1, a2 = Math.atan2(fy - ky, fx - kx);
    part(back ? THIGH_B : THIGH, 3, 1, hx, hy, a1 - Math.PI / 2);
    part(back ? SHIN_B : SHIN, 3, 1, kx, ky, a2 - Math.PI / 2);
  }
  const R = v => Math.round(v);
  // 자세(목표값). arm: 0=아래로 늘어짐, +는 앞으로 / axe: 0=날이 위, +는 앞으로 / lean: +는 앞으로 숙임
  const POSE = {
    idle:   { lean: 0.02, head: 0, crouch: 0, armB: 0.35, axe: 0.55, armF: 0.55, shR: 0.05, shX: 0 },
    raise:  { lean: -0.2, head: -0.15, crouch: 1.5, armB: 2.75, axe: -0.75, armF: 0.15, shR: -0.1, shX: -1 },
    chop:   { lean: 0.28, head: 0.15, crouch: 4, armB: 1.05, axe: 2.2, armF: -0.25, shR: 0.2, shX: -1 },
    dash:   { lean: 0.3, head: 0.05, crouch: 3, armB: 1.3, axe: 1.45, armF: 1.1, shR: 0.1, shX: 2 },
    block:  { lean: 0.12, head: 0.1, crouch: 3.5, armB: -0.35, axe: -0.7, armF: 1.9, shR: -0.05, shX: 0 },
    broken: { lean: 0.32, head: 0.5, crouch: 5, armB: 0.15, axe: 2.85, armF: -0.1, shR: 0.55, shX: -1 },
    roar:   { lean: -0.28, head: -0.4, crouch: 1, armB: 2.3, axe: 0.25, armF: 1.9, shR: -0.3, shX: 0 },
  };
  const SPEED = { idle: 8, raise: 9, chop: 30, dash: 14, block: 16, broken: 7, roar: 10 };
  const lastT = new WeakMap();
  function poseOf(e) {
    if (e.state === 'roar') return 'roar';
    if (e._chop > 0) return 'chop';
    if (e.opening > 0 || e.groggy > 0) return 'broken';
    if (e.state === 'shield') return 'block';
    if (e.state === 'windup' || e.state === 'ringPrep' || e.state === 'slam') return 'raise';
    if (e.state === 'dash') return 'dash';
    return 'idle';
  }
  function step(e) {   // 한 프레임: 내려치는 순간 알아채기 + 자세를 부드럽게 옮기기 + 걷기
    const now = performance.now(), dt = Math.min(0.05, (now - (lastT.get(e) || now)) / 1000); lastT.set(e, now);
    // 내려치기: 발밑 표시가 터지는 순간 / 충격파를 내보내는 순간 / 방패로 밀쳐 내는 순간
    let hit = false;
    for (const s of S.slams || []) if (!s.src && s.t <= 0.06 && !s._rig) { s._rig = 1; hit = true; }
    if (e._ps === 'ringPrep' && e.state !== 'ringPrep') hit = true;
    e._ps = e.state; e._chop = hit ? 0.32 : Math.max(0, (e._chop || 0) - dt);
    const k = poseOf(e), T = POSE[k], a = 1 - Math.exp(-dt * SPEED[k]);
    const Q = e._rig || (e._rig = { ...POSE.idle });
    for (const n in T) Q[n] += (T[n] - Q[n]) * a;
    // 걷기
    const dx = e.x - (e._lx ?? e.x), dy = e.y - (e._ly ?? e.y), sp = Math.hypot(dx, dy); e._lx = e.x; e._ly = e.y;
    const moving = sp > 0.25 && sp < 30 && k !== 'broken' && k !== 'dash';
    e._wk = (e._wk || 0) + ((moving ? 1 : 0) - (e._wk || 0)) * (1 - Math.exp(-dt * 8));
    if (moving) { const ph0 = e._wp || 0; e._wp = ph0 + Math.min(0.35, 0.09 + sp * 0.05);
      if (Math.floor(ph0 / Math.PI) !== Math.floor(e._wp / Math.PI)) for (let i = 0; i < 4; i++) { try { addPart(e.x + (Math.random() - 0.5) * e.r, e.y + e.r * 0.3, 2, (Math.random() - 0.5) * 50, -10 - Math.random() * 20, 20 + Math.random() * 30, 0.6, '#3a3630', 4, false, true); } catch (x) {} } }
    return Q;
  }
  // 인형 그리기. fall: 0~1 쓰러짐(무릎 꿇기 → 앞으로 넘어짐), eyeK: 눈빛 세기
  function paint(Q, e, fall = 0) {
    dq.setTransform(1, 0, 0, 1, 0, 0); dq.clearRect(0, 0, DW, DH);
    const t = performance.now() / 1000, wk = e._wk || 0, ph = e._wp || 0;
    const breathe = Math.sin(t * 2.3) * (1 - wk) * (e.opening > 0 ? 1.6 : 1);   // 숨쉬기(틈엔 크게 헐떡인다)
    const kneel = Math.min(1, fall / 0.35), topple = Math.max(0, (fall - 0.3) / 0.5);
    const crouch = Q.crouch + kneel * 6 + Math.abs(Math.sin(ph)) * 1.2 * wk;
    // 넘어짐: 앞발 끝을 축으로 몸 전체가 앞으로 돈다(땅에 닿으면 멈춤)
    const tp = Math.min(1, topple), rot = (1 - Math.pow(1 - tp, 2)) * 1.42 + (tp >= 1 ? 0 : 0);
    if (rot) { dq.translate(CX + 10, GY); dq.rotate(rot); dq.translate(-(CX + 10), -GY); }
    const hx = CX, hy = GY - 20 + crouch, swing = Math.sin(ph) * 5 * wk, lift = (s) => Math.max(0, Math.sin(ph + s)) * 2.5 * wk;
    // 뒤쪽 팔·도끼
    const lean = Q.lean + kneel * 0.25 + Math.sin(ph * 2) * 0.03 * wk, cl = Math.cos(lean), sl = Math.sin(lean);
    const tor = (x, y) => [hx + x * cl - y * sl, hy + x * sl + y * cl + R(breathe * 0.5)];   // 몸통 좌표 → 인형 좌표
    const [sbx, sby] = tor(-5, -14), [sfx, sfy] = tor(5, -14);
    const armB = Q.armB * (1 - kneel * 0.8), axe = Q.axe + (2.9 - Q.axe) * kneel;
    const hbx = sbx + Math.sin(armB) * 12, hby = sby + Math.cos(armB) * 12;
    // 다리(뒤 → 앞)
    leg(hx - 2, hy, hx - 4 - swing - kneel * 5, GY - lift(Math.PI) - kneel * 1, true);
    part(AXE_B, 8, 33, R(hbx), R(hby), axe);
    part(ARM_B, 3, 1, R(sbx), R(sby), -armB);
    part(PAUL_B, 6, 3, R(sbx), R(sby), lean);
    leg(hx + 2, hy, hx + 4 + swing + kneel * 3, GY - lift(0), false);
    part(TORSO, 10, 15, R(hx), R(hy + breathe * 0.5), lean);
    // 머리: 숨 쉴 때 몸보다 반 박자 늦게
    const [nx, ny] = tor(1, -15);
    part(HEAD, 6, 13, R(nx), R(ny + Math.sin(t * 2.3 - 0.8) * 0.6 * (1 - wk)), lean + Q.head + kneel * 0.4);
    const eyeM = dq.getTransform().multiply(new DOMMatrix().translate(R(nx), R(ny)).rotate((lean + Q.head + kneel * 0.4) * 57.3)).transformPoint(new DOMPoint(5, -6));
    // 앞쪽 팔 + 방패
    const armF = Q.armF * (1 - kneel * 0.9);
    part(ARM, 3, 1, R(sfx), R(sfy), -armF);
    const hfx = sfx + Math.sin(armF) * 12, hfy = sfy + Math.cos(armF) * 12;
    part(SHIELD, 9, 11, R(hfx + Q.shX), R(hfy - 2), Q.shR + kneel * 0.7);
    part(PAUL, 6, 3, R(sfx), R(sfy), lean);
    dq.setTransform(1, 0, 0, 1, 0, 0);
    return { ex: eyeM.x, ey: eyeM.y };
  }
  const S_OF = e => e.r * 3.6 / UNIT;
  function blit(g, e, img, flip) {   // 인형 땅 = 발 아래 원보다 조금 아래(예전 그림과 같은 자리)
    const s = S_OF(e), o = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false;
    g.save(); g.translate(e.x, e.y + e.r * 1.55); if (flip) g.scale(-1, 1); g.drawImage(img, -CX * s, -GY * s, DW * s, DH * s); g.restore(); g.imageSmoothingEnabled = o;
  }
  function eyes(g, e, eye, flip, k) {   // 면갑 틈의 푸른 눈빛(어둠 위, 더하기 빛)
    const s = S_OF(e), x = e.x + (flip ? -1 : 1) * (eye.ex - CX) * s, y = e.y + e.r * 1.55 + (eye.ey - GY) * s;
    const p2 = e.phase === 2, rr = (p2 ? 16 : 10) * k * (0.85 + 0.15 * Math.sin(performance.now() / 160));
    if (rr <= 0.5) return;
    g.save(); g.globalCompositeOperation = 'lighter'; const gr = g.createRadialGradient(x, y, 0, x, y, rr);
    gr.addColorStop(0, `rgba(180,235,255,${0.9 * k})`); gr.addColorStop(0.35, `rgba(90,190,255,${0.45 * k})`); gr.addColorStop(1, 'rgba(40,120,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); g.restore();
  }
  // 걷는 것과 화면 기울기(game.js pose)가 인형을 납작하게 누르지 않게 되돌린다: 움직임은 인형이 직접 한다
  function unPose(g, e, P) { if (!P) return; if (P.sx !== 1 || P.sy !== 1) { g.translate(e.x, e.y); g.scale(1 / P.sx, 1 / P.sy); g.translate(-e.x, -e.y); } g.translate(0, e.r * P.sy + P.lift - e.r); }
  const has = e => e.kind === 'boss' && !e.gen && (e.stage || 1) === 1;
  const _enemy = ART.enemy, _rim = ART.rim;
  ART.enemy = function (g, e, P) {
    if (!has(e)) return _enemy(g, e, P);
    const Q = step(e), flip = S.p.x < e.x; e._flip = flip;
    g.save(); unPose(g, e, P);
    if (e.phase === 2) { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(255,60,40,0.10)'; g.beginPath(); g.ellipse(e.x, e.y + e.r * 0.2, e.r * 1.5, e.r * 1.9, 0, 0, 7); g.fill(); g.restore(); }
    e._eye = paint(Q, e); blit(g, e, doll, flip);
    if (e.flash > 0) { wq.clearRect(0, 0, DW, DH); wq.globalCompositeOperation = 'source-over'; wq.drawImage(doll, 0, 0); wq.globalCompositeOperation = 'source-in'; wq.fillStyle = '#fff'; wq.fillRect(0, 0, DW, DH);
      g.globalAlpha = Math.min(1, e.flash * 8) * 0.8; blit(g, e, white, flip); g.globalAlpha = 1; }
    g.restore();
  };
  ART.rim = function (g, e, P) {   // 어둠 위에 인형을 한 번 더(살짝) + 눈빛
    if (!has(e)) return _rim(g, e, P);
    g.save(); unPose(g, e, P); g.globalAlpha = 0.4; blit(g, e, doll, e._flip); g.globalAlpha = 1;
    if (P && (P.slump || P.glow > 0.2)) { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = P.slump ? 'rgba(150,190,255,0.08)' : `rgba(255,90,60,${0.05 + 0.12 * P.glow})`; g.beginPath(); g.ellipse(e.x, e.y, e.r * 1.4, e.r * 1.8, 0, 0, 7); g.fill(); g.restore(); }
    if (e._eye) eyes(g, e, e._eye, e._flip, e.opening > 0 ? 0.45 : 1);
    g.restore();
  };
  window.__rig = { paint, POSE, doll };   // 미리보기·시험용
  // 쓰러짐: 체력이 0이 된 뒤에도 잠깐 남아 무릎 꿇고 앞으로 넘어진다(game.js가 S.lastKill로 부른다)
  ART.bossCorpse = function (g, e, over) {
    if (!has(e)) return;
    e._ft = (e._ft || 0) + Math.min(0.05, (performance.now() - (e._fl || performance.now())) / 1000); e._fl = performance.now();
    const f = Math.min(1, e._ft / 1.3), Q = e._rig || { ...POSE.idle }; e._wk = 0;
    for (const n in POSE.broken) Q[n] += (POSE.broken[n] - Q[n]) * 0.08;
    const eye = paint(Q, e, f); blit(g, e, doll, e._flip);
    if (over) { g.globalAlpha = 0.45; blit(g, e, doll, e._flip); g.globalAlpha = 1; eyes(g, e, eye, e._flip, Math.max(0, 1 - e._ft / 1.1)); }
    if (!e._dust && f >= 0.8) { e._dust = 1; S.shake = Math.max(S.shake || 0, 5); for (let i = 0; i < 18; i++) { try { addPart(e.x + (e._flip ? -1 : 1) * (Math.random() * e.r * 2), e.y + e.r * 0.4, 2, (Math.random() - 0.5) * 120, -20 - Math.random() * 40, 20 + Math.random() * 40, 0.9, '#3a3630', 4, false, true); } catch (x) {} } }
  };
})();
