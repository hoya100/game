// 심연의 눈과 뼈손 그림: 캐릭터·무기와 같은 벼림 도구(combat/smith.js)로 높이를 쌓아 만든다. 색은 암흑신도의 망토·뿔·뼈손에서 가져온다.
// node tools/fig/abyss.js 가 구워 combat/abyssdata.js 에 넣는다(게임 안에서 그리면 처음에 끊긴다).
'use strict';
const ABYSS = (() => {
  const NS = 240, G = smithOf(NS), { B, mat, cr, rag, vn, hash, rng, sdf, cl } = G, sin = Math.sin, cos = Math.cos, MT = G.MT;
  const M = {
    hide: mat('#040308 #120e1e #2a2140 #5c4c7c', { n: .2, p: .05 }),          // 망토와 같은 어두운 보랏빛 살
    lid: mat('#07050c #1e172c #42355a #8a769c', { m: .35, n: .16, p: .03 }),  // 눈꺼풀 가장자리: 젖어 있다
    bone: mat('#0b080e #352c3c #7d6f80 #c9bcc0', { n: .16, p: .06 }),         // 등 뒤 뼈손과 같은 뼈
    claw: mat('#050407 #16121c #3a3142 #8c8090', { m: .8, n: .08 }),
    ball: mat('#08060e #241d38 #574a72 #9a8cac', { m: .5, n: .1 }),
    iris: mat('#05030a #1e1440 #4c3886 #9a86c8', { m: .4, n: .1 }),
    pit: mat('#010102 #030205 #08060e #1a1426', { m: .6, n: .05 }),
    rag: mat('#030307 #0f0c18 #231c36 #4a3e64', { n: .24 }) };
  const memo = (() => { const C = new Map(); return (k, f) => { let v = C.get(k); if (!v) C.set(k, v = f()); return v; }; })();
  // ---- 뼈손가락: 마디 셋과 손톱. bend = 마디마다 더 꺾이는 각 ----
  function finger(b, x, y, a, L, r, bend, z = 10, claw = 1) { const P = [[x, y]], J = []; [.4, .3, .22].forEach((k, i) => { x += cos(a) * L * k; y += sin(a) * L * k; P.push([x, y]); J.push([x, y]); a += bend * (i ? 1.15 : 1); });
    for (let i = 0; i < 3; i++) { const A = P[i], C = P[i + 1], q = r * (1 - i * .14); b.tube([A, C], t => q * (.74 + .26 * Math.abs(t * 2 - 1) ** 2), M.bone, { z: z + i * .5, bump: (s, d) => (vn(s * .5, d * 3, 5) - .5) * .8, tex: (s, d, t) => -.1 * sin(t * 3.14) }); }
    J.slice(0, 2).forEach(([X, Y], i) => b.ball(X, Y, r * (.98 - i * .14), M.bone, { z: z + .2 + i * .5, h: r * .95, tex: () => -.05 }));
    if (claw) { const l = L * .36 * claw, X = [x, y]; b.tube([X, [x + cos(a) * l * .55, y + sin(a) * l * .55], [x + cos(a + bend * .7) * l, y + sin(a + bend * .7) * l]], t => r * .78 * (1 - t) ** .8 + .25, M.claw, { z: z + 2 }); } return [x, y]; }
  // ---- 눈: 안쪽 공(따로 그려 시선을 옮긴다) ----
  const ball = () => memo('ball', () => { const b = new B().use(120, 120), r = rng(77); b.ball(0, 0, 100, M.ball, { h: 30, ry: 64, tex: (u, v, q) => .05 - q * .34 });
    for (let i = 0; i < 26; i++) { let a = i / 26 * 6.283 + r() * .2, d = 58 + 30 * Math.abs(cos(i / 26 * 6.283)), P = []; while (d > 30 + r() * 12) { P.push([cos(a) * d, sin(a) * d]); d -= 4; a += (r() - .5) * .2; } if (P.length > 1) { b.carve(P, t => 1.5 * (1 - t) + .5, -1.1, -.13); if (i % 3 === 0) b.glow(P, '#4a1838', t => .9 * (1 - t) + .2, .55); } }
    b.ball(0, 0, 31, M.pit, { z: 27, h: 2 }); b.ball(0, 0, 28.5, M.iris, { z: 28, h: 4, tex: (u, v, q) => { const a = Math.atan2(v, u), f = vn(a * 9 + 40, q * 1.6, 3), g = vn(a * 21 + 90, q * 3, 8); return (f - .5) * .5 + (g - .5) * .36 - (q > .74 ? (q - .74) * 1.7 : 0) + (q < .34 ? .1 : 0) - v * .004; } });
    for (let i = 0; i < 34; i++) { const a = i / 34 * 6.283 + r() * .12, d0 = 10 + r() * 5, d1 = 17 + r() * 9; b.glow([[cos(a) * d0 * 1.3, sin(a) * d0 * .8], [cos(a + .05) * d1, sin(a + .05) * d1]], i % 4 ? '#4e3a84' : '#8a78b0', .55, .4 + r() * .3); }
    // 염소의 눈동자: 가로로 누운 찢어진 구멍
    b.poly(rag(cr([[-19, -1], [-15, -6.5], [-4, -5.4], [7, -6.8], [17, -5], [20, 1], [15, 6], [3, 5.2], [-8, 6.8], [-16, 5]], 4, 1), 2.5, 1.5, 9), M.pit, { z: 42, b: 2, h: -1, tex: () => -.5 });
    b.lamp(-13, -15, 3.1, '#cfc4e4', .8); b.lamp(-8, -18, 1.4, '#efe9f8', .9); b.lamp(14, 15, 1.5, '#8a78b4', .5); return b.draw({ rim: '#2c1f48', dark: .2, bloom: .7 }); });
  // ---- 눈을 감싼 살과 그것을 벌리는 뼈손들. o = 0(감김) ~ 1(다 뜸) ----
  const OF = 7, open = o => { const u = 47 * o, w = 25 * o; return { up: [[-83, 9], [-62, 4 - u * .5], [-36, 2 - u * .9], [-10, 1 - u * 1.04], [20, 2 - u * .96], [50, 3 - u * .6], [72, 1 - u * .2], [87, -3]], lo: [[87, -3], [66, 4 + w * .45], [38, 5 + w * .86], [8, 5 + w], [-26, 5 + w * .94], [-56, 7 + w * .55], [-83, 9]] }; };
  const socket = f => memo('sock' + f, () => { const o = f / (OF - 1), b = new B().use(120, 118), r = rng(31), L = open(Math.max(.03, o)), U = cr(L.up, 5), D = cr(L.lo, 5), E = U.concat(D.slice(1, -1));
    // 어둠에서 불거진 살: 바깥으로 갈수록 찢어져 사라진다
    const out = rag(cr([[-112, 10], [-98, -26], [-70, -58], [-34, -80], [6, -88], [44, -78], [80, -54], [106, -20], [113, 4], [96, 30], [66, 52], [24, 66], [-20, 66], [-62, 54], [-94, 34]], 5, 1), 5, 7, 4);
    b.poly(out, M.hide, { z: -6, b: 34, h: 20, round: 1, bump: (u, v) => { const q = Math.max(0, -sdf(E, u, v)), w = vn(u * .05, v * .05, 3); return sin(q * .46 + w * 9) * 2.3 * Math.exp(-q / 34) + (vn(u * .14, v * .14, 6) - .5) * 4 + Math.exp(-q / 9) * 3; }, tex: (u, v) => { const q = Math.max(0, -sdf(E, u, v)); return sin(q * .46 + vn(u * .05, v * .05, 3) * 9) * .07 - q * .0021; } });
    for (let i = 0; i < 15; i++) { const a = r() * 6.283, x = cos(a) * 92, y = sin(a) * 56 - 8, P = [[x, y]]; let X = x, Y = y; for (let k = 0; k < 6; k++) { X -= cos(a) * 6 + (r() - .5) * 7; Y -= sin(a) * 4 + (r() - .5) * 6; if (sdf(E, X, Y) > -9) break; P.push([X, Y]); } if (P.length > 2) b.carve(P, t => 1.9 * (1 - t) + .5, -3, -.16); }
    b.poly(E, M.pit, { z: 30, b: 1, h: 0 });   // 구멍 자리(뒤에서 지운다)
    // 눈꺼풀 가장자리, 겹
    b.tube(cr(L.up.map(([u, v], i) => [u * 1.05, v - 11 - sin(i / 7 * 3.14) * 6]), 5), t => 2 + 4.6 * sin(t * 3.14), M.hide, { z: 22, bump: (s, d) => (vn(s * .2, d * 2, 2) - .5) * 2 });
    b.tube(U, t => 2.2 + 3.6 * sin(t * 3.14), M.lid, { z: 29, bump: (s, d) => (vn(s * .25, d * 2, 7) - .5) * 1.8, tex: (s, d) => d > .3 ? .1 : -.04 }); b.tube(D, t => 2 + 2.6 * sin(t * 3.14), M.lid, { z: 28, bump: (s, d) => (vn(s * .25, d * 2, 8) - .5) * 1.6, tex: () => .02 });
    // 가시 속눈썹: 뿔처럼 굽고 길이가 제각각
    for (let i = 0; i < 9; i++) { const t = .13 + i * .092 + (r() - .5) * .03, [x, y] = U[Math.round(t * (U.length - 1))], l = 11 + r() * 12 - Math.abs(i - 4) * .9, a = -1.57 + (t - .5) * 1.7; if (i === 2 || i === 6) continue; b.tube([[x, y - 2], [x + cos(a) * l * .55, y + sin(a) * l * .55], [x + cos(a + .35 * Math.sign(t - .5)) * l, y + sin(a + .35 * Math.sign(t - .5)) * l]], k => 2.5 * (1 - k) + .35, M.claw, { z: 33 }); }
    // 눈을 벌리는 뼈손 넷: 팔은 어둠 속에서 나오고, 손끝은 눈꺼풀 안쪽에 걸린다
    const grab = (t, top, a, s, n = 4) => { const C = top ? U : D, K = C[Math.round(t * (C.length - 1))], R = 34 * s, px = K[0] + cos(a) * R, py = K[1] + sin(a) * R * .9, ax = px + cos(a) * 42 * s, ay = py + sin(a) * 42 * s, nx = -sin(a), ny = cos(a);
      for (const q of [-1, 1]) b.tube([[px + nx * 3 * q * s, py + ny * 3 * q * s], [(px + ax) / 2 + nx * 5 * q * s, (py + ay) / 2 + ny * 5 * q * s], [ax + nx * 3 * q * s, ay + ny * 3 * q * s]], k => (2.9 - k * .5) * s, M.bone, { z: 30, tex: (d, e, k) => -.1 - k * .42 });
      b.ball(px, py, 8 * s, M.bone, { z: 31, ry: 7 * s, h: 5, tex: () => -.1 }); for (let i = 0; i < 4; i++) b.ball(px + nx * (i - 1.5) * 3.6 * s + cos(a) * 2, py + ny * (i - 1.5) * 3.6 * s + sin(a) * 2, 2.6 * s, M.bone, { z: 34, h: 2.4 });
      for (let i = 0; i < n; i++) { const e = (i - (n - 1) / 2), bx = px + nx * e * 4.6 * s - cos(a) * 5 * s, by = py + ny * e * 4.6 * s - sin(a) * 5 * s, d = Math.round(cl(t + (top ? -1 : 1) * e * .055 * (nx > 0 ? -1 : 1) * (top ? 1 : 1), .03, .97) * (C.length - 1)), tx = C[d][0] + e * 1.2, ty = C[d][1] + (top ? 4.5 : -3.5), m = [(bx + tx) / 2 + cos(a) * 5 * s + nx * e * 2, (by + ty) / 2 + sin(a) * 6 * s], fr = (3.1 - Math.abs(e) * .22) * s;
        b.tube([[bx, by], m], k => fr * (.66 + .4 * Math.abs(k * 2 - 1) ** 2.2), M.bone, { z: 34, tex: (q, w, k) => -.08 * sin(k * 3.14) }); b.ball(m[0], m[1], fr * 1.08, M.bone, { z: 35.5, h: fr }); const e2 = [m[0] + (tx - m[0]) * .66, m[1] + (ty - m[1]) * .66]; b.tube([m, e2], k => fr * (.86 - k * .16), M.bone, { z: 35, tex: () => -.03 }); b.tube([e2, [tx, ty]], k => fr * .74 * (1 - k) ** .7 + .4, M.claw, { z: 37 }); } };
    grab(.25, 1, -2.25, 1.02); grab(.7, 1, -.98, 1.14); grab(.3, 0, .86, .9); grab(.76, 0, 2.3, .98, 3);
    // 검은 눈물
    for (const [t, l] of [[.2, 20], [.47, 34], [.62, 13], [.86, 22]]) { const [x, y] = D[Math.round(t * (D.length - 1))], q = l * (.35 + .65 * o); b.tube([[x, y + 1], [x + .8, y + q * .5], [x - .4, y + q]], k => 1.5 + (k > .8 ? 1.1 : 0) - k * .5, M.pit, { z: 38, tex: () => .04 }); }
    const c = b.draw({ rim: '#4a3878', dark: .34, bloom: .6 }), g = c.getContext('2d'), im = g.getImageData(0, 0, NS, NS), d = im.data;
    for (let y = 0; y < NS; y++) for (let x = 0; x < NS; x++) { const i = (y * NS + x) * 4, u = x - 120, v = y - 118, n = vn(x * .07, y * .07, 12) * .65 + vn(x * .21, y * .21, 13) * .35;
      if (b.M[y * NS + x] === M.pit && b.Z[y * NS + x] < 32) { const e = sdf(U.concat([[87, -200], [-83, -200]]), u, v), s = cl(1 + e / (15 * (.4 + o))); d[i] = 4; d[i + 1] = 2; d[i + 2] = 8; d[i + 3] = Math.round((.1 + .82 * s) * 6) / 6 * 255; continue; }   // 눈꺼풀이 눈알에 드리운 그늘
      if (!d[i + 3]) continue; const q = Math.hypot(u / 124, (v + 8) / 88), an = Math.atan2(v, u), fade = cl((.98 - q) * 2.6 + (n - .5) * 3.2 + (vn(an * 2.6 + 20, q * 2.5, 17) - .5) * 2 * cl(q * 2 - .7)); if (fade < .05) d[i + 3] = 0; else if (fade < .75) { d[i + 3] *= [0, .3, .55, .8][Math.min(3, Math.floor(fade * 4 + hash(x >> 1, y >> 1, 3) * .5))]; } }
    g.putImageData(im, 0, 0); return c; });
  // ---- 내려치는 손. p = 0 펼쳐 내려온다, 1 찍는 순간, 2 움켜쥔다 ----
  const hand = p => memo('hand' + p, () => { const b = new B().use(120, 150), cu = [.05, .3, .62][p], sp = [1.15, 1.02, .8][p], r = rng(9);
    // 팔: 뼈 둘과 걸레가 된 소매
    for (const [q, w] of [[-8, 5.4], [8, 6]]) b.tube(cr([[q * .8, -40], [q * 1.25, -76], [q * 1.1 + 3, -112], [q + 8, -146]], 5), t => w * (.8 + .34 * Math.abs(t * 2 - .9) ** 2), M.bone, { z: 2, bump: (s, d) => (vn(s * .2, d * 2, q + 9) - .5) * 2, tex: (s, d, t) => -.04 - t * .2 });
    for (let i = 0; i < 9; i++) { const x = -26 + i * 6.5, l = 26 + r() * 34, y = -118 + r() * 8; b.poly(rag(cr([[x - 5, -148], [x + 6, -148], [x + 7, y], [x + 3 + r() * 6, y + l * .7], [x + r() * 4, y + l], [x - 4, y + l * .55]], 3, 1), 4, 2, i + 2), M.rag, { z: 7 + (i % 3) * 2, b: 5, h: 5, round: 1, bump: (u, v) => sin(u * .7 + vn(v * .05, i, 2) * 6) * 1 }); }
    // 손등: 손목뼈와 손허리뼈
    b.ball(0, -34, 15, M.bone, { z: 4, ry: 9, h: 9, tex: () => -.12 }); for (let i = 0; i < 7; i++) b.ball(-12 + (i % 4) * 8, -36 + (i > 3 ? 8 : 0) + (i % 2) * 2, 5, M.bone, { z: 9, ry: 4.3, h: 4 });
    const F = [[-21, -2, 2.14, 46, 5.2], [-8, 5, 1.76, 56, 5.5], [6, 5, 1.46, 54, 5.4], [18, 0, 1.13, 46, 4.9]];
    for (const [x, y, a, L, w] of F) { const mx = x * .46, my = -30; b.tube([[mx, my], [x, y]], t => w * (.66 + .46 * Math.abs(t * 2 - 1) ** 2), M.bone, { z: 9, bump: (s, d) => (vn(s * .4, d * 2, x + 30) - .5) * 1.2, tex: (s, d, t) => -.1 * sin(t * 3.14) }); b.ball(x, y, w * 1.06, M.bone, { z: 10.4, h: w, tex: () => -.03 }); finger(b, x, y, 1.57 + (a - 1.57) * sp, L * (1 - cu * .34), w, (a > 1.57 ? -1 : 1) * cu * .5 * (Math.abs(a - 1.57) + .5), 12 + p, 1.15); }
    b.tube([[-9, -30], [-27, -18]], t => 5.4 - t, M.bone, { z: 8 }); b.ball(-27, -18, 5.6, M.bone, { z: 10, h: 5 }); finger(b, -27, -18, 2.5 - cu * .5, 38, 5, -.28 - cu * .4, 12, 1.1);
    for (let i = 0; i < 7; i++) { const x = -18 + r() * 36, y = -28 + r() * 26; b.carve([[x, y], [x + (r() - .5) * 9, y + 5 + r() * 7]], .8, -1.6, -.2); }
    b.glow(cr([[-3, -44], [1, -34], [-2, -22], [3, -10]], 4), '#6a48b8', t => .9 * sin(t * 3.14) + .2, .55); const c = b.draw({ rim: '#54408a', dark: .12, bloom: .8 }), g = c.getContext('2d'), im = g.getImageData(0, 0, NS, NS), d = im.data;
    for (let y = 0; y < 100; y++) for (let x = 0; x < NS; x++) { const i = (y * NS + x) * 4; if (!d[i + 3]) continue; const n = vn(x * .1, y * .07, 21) * .7 + vn(x * .3, y * .2, 22) * .3, f = cl((y - 16) / 64 + (n - .5) * 1.3 * cl(y / 30)); d[i + 3] *= f > .85 ? 1 : f < .12 ? 0 : [.25, .5, .75][Math.min(2, Math.floor(f * 3 + hash(x >> 1, y >> 1, 4) * .5))]; }
    g.putImageData(im, 0, 0); return c; });
  // ---- 손바닥: 위에서 본 편 손. 바닥에 닿는 자리는 (0, 26). p = 0 손가락을 젖히고 떨어진다, 1 납작하게 친다, 2 손끝이 파고든다 ----
  const palm = p => memo('palm' + p, () => { const b = new B().use(120, 134), r = rng(23), fl = [0, 1, .9][p], CY = [20, 27, 26][p];
    for (const [q, w] of [[-10, 7], [10, 7.8]]) b.tube(cr([[q * .7, 4], [q * 1.2, -34], [q * 1.15 + 2, -84], [q + 6, -146]], 5), t => w * (.8 + .36 * Math.abs(t * 2 - .9) ** 2), M.bone, { z: 4, bump: (s, d) => (vn(s * .2, d * 2, q + 9) - .5) * 2, tex: (s, d, t) => -.03 - t * .2 });
    for (let i = 0; i < 10; i++) { const x = -31 + i * 6.8, l = 30 + r() * 42, y = -92 + r() * 10; b.poly(rag(cr([[x - 6, -148], [x + 7, -148], [x + 8, y], [x + 3 + r() * 6, y + l * .7], [x + r() * 4, y + l], [x - 4, y + l * .55]], 3, 1), 4, 2, i + 2), M.rag, { z: 9 + (i % 3) * 2, b: 5, h: 5, round: 1, bump: (u, v) => sin(u * .7 + vn(v * .05, i, 2) * 6) * 1 }); }
    // 말라붙은 살: 뼈 사이를 메운 손등
    b.poly(rag(cr([[-17, -6], [-38, 6], [-50, 20], [-40, 36 + fl * 3], [-16, 45 + fl * 4], [12, 46 + fl * 4], [38, 37 + fl * 3], [50, 19], [36, 4], [16, -7]], 5, 1), 3, 2, 5), M.hide, { z: 1, b: 16, h: 12, round: 1, bump: (u, v) => (vn(u * .1, v * .14, 6) - .5) * 4 + sin(u * .5 + vn(u * .05, v * .05, 3) * 7) * 1.1 });
    b.ball(0, 0, 18, M.bone, { z: 8, ry: 10, h: 9, tex: () => -.1 }); for (let i = 0; i < 7; i++) b.ball(-14 + (i % 4) * 9, -2 + (i > 3 ? 7 : 0) + (i % 2) * 2, 5.8, M.bone, { z: 12, ry: 4.6, h: 4 });
    const F = [[2.86, 56, 6.6], [2.3, 58, 7], [1.72, 54, 7.2], [1.16, 57, 7], [.5, 55, 6.4]];
    F.forEach(([a0, L, w], i) => { const up = (1 - fl) * (i - 1.9) * -.17, a = a0 + up, kx = cos(a0) * 41, ky = CY - 9 + sin(a0) * 22, mx = cos(a0) * 11, my = 4 + sin(a0) * 4, fl2 = Math.hypot(cos(a), sin(a) * .74) * L, an = Math.atan2(sin(a) * .8, cos(a)), cur = p === 0 ? (cos(a0) < 0 ? .16 : -.16) * (1 + Math.abs(cos(a0))) : p === 1 ? (cos(a0) < 0 ? -.05 : .05) : (cos(a0) < 0 ? -.17 : .17);
      b.tube([[mx, my], [(mx + kx) / 2, (my + ky) / 2 - 3], [kx, ky]], t => w * (.62 + .44 * Math.abs(t * 2 - 1) ** 2), M.bone, { z: 13, bump: (s, d) => (vn(s * .4, d * 2, i * 7 + 30) - .5) * 1.3, tex: (s, d, t) => -.09 * sin(t * 3.14) }); b.ball(kx, ky, w * 1.16, M.bone, { z: 15, h: w, tex: () => .02 });
      finger(b, kx, ky, an, fl2 * (p ? 1 : .88), w, cur, 15 - p, 1.2); });
    for (let i = 0; i < 9; i++) { const x = -30 + r() * 60, y = 4 + r() * 28; b.carve([[x, y], [x + (r() - .5) * 10, y + 4 + r() * 6]], .9, -1.6, -.2); }
    b.glow(cr([[-4, -16], [1, -4], [-3, 8], [4, 22]], 4), '#6a48b8', t => .9 * sin(t * 3.14) + .2, .55); const c = b.draw({ rim: '#54408a', dark: .12, bloom: .8 }), g = c.getContext('2d'), im = g.getImageData(0, 0, NS, NS), d = im.data;
    for (let y = 0; y < 100; y++) for (let x = 0; x < NS; x++) { const i = (y * NS + x) * 4; if (!d[i + 3]) continue; const n = vn(x * .1, y * .07, 21) * .7 + vn(x * .3, y * .2, 22) * .3, f = cl((y - 16) / 64 + (n - .5) * 1.3 * cl(y / 30)); d[i + 3] *= f > .85 ? 1 : f < .12 ? 0 : [.25, .5, .75][Math.min(2, Math.floor(f * 3 + hash(x >> 1, y >> 1, 4) * .5))]; }
    g.putImageData(im, 0, 0); return c; });
  return { ball, socket, hand, palm, OF, NS };
})();
