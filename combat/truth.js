// v13.4 진명의 힘: 5단에 오른 섞인 직업마다 하나씩, 그 직업이라서 가능한 일. 지금은 암흑신도(심연이 대답한다).
//  기도: 기술을 맞히고, 쓰러뜨리고, 아슬아슬하게 피하면 쌓인다. 가득 찬 채 궁극기를 쓰면 심연이 대답한다.
//  5단: 12초 동안 등 뒤에 눈이 떠서, 기술을 쓸 때마다 뼈손이 내려와 같은 기술을 한 번 더 친다. 끝나면 체력을 거둬 간다.
//  4단: 눈은 뜨지 않고 손이 한 번만 내려온다.
'use strict';
const TRUTH = { cast: 1.5, full: 100, hit: 1.5, hitGap: 0.12, kill: 6, just: 8, time: 12, cost: 0.15, delay: 0.16, fall: 0.3, dmg: 24, r: 62, echo: 0.6, one: 60 };
const POW = {};   // 암흑신도 말고 다른 직업의 힘(powers.js)이 여기에 제 몫을 적는다: 쌓이는 법(rate)·열림·흐름·그림·음악 이름
const TRUTH_OF = { 암흑신도: { name: '심연이 대답한다',
  4: '기술을 맞히고 쓰러뜨릴수록 기도가 쌓인다. 가득 찬 채 궁극기를 쓰면 심연에서 손 하나가 내려친다.',
  5: '기도가 가득 찬 채 궁극기를 쓰면 등 뒤에 심연의 눈이 뜬다. 12초 동안 기술을 쓸 때마다 손이 내려와 같은 기술을 한 번 더 친다. 눈이 감기면 체력 15%를 거둬 간다(죽지는 않는다).' },
  혈마도사: { name: '붉은 달이 찬다',
    4: '피를 흘릴수록 달이 찬다. 보름이 된 채 궁극기를 쓰면 적들의 피가 줄기로 뽑혀 내게 돌아오고, 무거운 핏방울이 떨어진다.',
    5: '피를 흘릴수록 달이 찬다. 보름이 된 채 궁극기를 쓰면 12초 동안 머리 위에 붉은 달이 뜬다. 기술을 쉬지 않고 쓸 수 있고, 칸마다 다른 피의 마법이 따라 나간다(떨어지는 달의 눈물, 빨아들이는 피 구슬, 피를 뽑는 핏줄). 대신 쓸 때마다 체력을 내고, 맞혀야 돌려받는다.' },
  거인기사: { name: '성채가 일어선다',
    4: '막고 맞을 때마다 돌이 쌓인다. 다 쌓인 채 궁극기를 쓰면 탑 하나가 솟아 적 위로 무너진다.',
    5: '막고 맞을 때마다 돌이 쌓인다. 다 쌓인 채 궁극기를 쓰면 12초 동안 성채를 짊어진 거인이 된다. 걸음마다 땅이 울려 적이 비틀거리고, 밀려나지 않으며, 기술을 쓰면 칸마다 탑이 무너지고, 성벽이 밀고 나가고, 바위가 쏟아진다. 대신 느리고, 구르는 대신 땅을 구른다.' },
  서리살수: { name: '숨이 멎은 순간',
    4: '아슬아슬하게 피하고 곧바로 벨수록 숨이 얼어붙는다. 가득 찬 채 궁극기를 쓰면 1.2초 동안 나만 움직인다.',
    5: '아슬아슬하게 피하고 곧바로 벨수록 숨이 얼어붙는다. 가득 찬 채 궁극기를 쓰면 5초 동안 나 말고 모두가 멎는다. 그동안 벤 자리는 서리로 남았다가, 숨을 내쉴 때 한꺼번에 터진다. 그 뒤 2초는 숨이 차서 구르지 못한다.' },
  심판관: { name: '새벽의 법정',
    4: '막고 맞고 벨수록 저울이 기운다. 가득 찬 채 궁극기를 쓰면 판결의 망치가 한 번 떨어진다.',
    5: '막고 맞고 벨수록 저울이 기운다. 가득 찬 채 궁극기를 쓰면 12초 동안 새벽의 법정이 열린다. 맞은 적에게 죄가 새겨지고, 여섯이 차면 망치가 떨어진다. 나를 때린 적은 죄가 더 무겁다. 기술을 쓰면 칸마다 망치, 쇠사슬, 새벽빛이 내린다. 대신 내가 맞은 만큼 내 죄도 쌓여, 법정이 닫힐 때 체력으로 치른다.' },
  마검사: { name: '벼락이 검을 찾는다',
    4: '쉬지 않고 벨수록 검에 벼락이 모인다. 오래 쉬면 흩어진다. 가득 찬 채 궁극기를 쓰면 벼락이 벼린 검이 한 번 내리꽂힌다.',
    5: '쉬지 않고 벨수록 검에 벼락이 모인다. 오래 쉬면 흩어진다. 가득 찬 채 궁극기를 쓰면 10초 동안 공격할 때마다 벼락이 앞을 가른다. 기술을 쓰면 칸마다 큰 검이 내리꽂히고, 벼락이 적 사이로 번지고, 검 셋이 날아간다. 끝나면 손이 저려 3초 동안 공격이 느리다.' },
  폭풍술사: { name: '하늘이 찢어진다',
    4: '움직이며 맞힐수록 바람이 빨리 모인다. 가득 찬 채 궁극기를 쓰면 회오리 하나가 적을 휩쓴다.',
    5: '움직이며 맞힐수록 바람이 빨리 모인다. 가득 찬 채 궁극기를 쓰면 12초 동안 하늘이 찢어지고 내가 폭풍의 눈이 된다. 둘레의 적은 끌려와 벼락을 맞는다. 기술을 쓰면 칸마다 회오리, 벼락비, 돌풍이 나간다. 대신 멈춰 서면 폭풍이 빨리 잦아든다.' },
  '빛의 사수': { name: '꺼진 별이 돌아본다',
    4: '이어 맞힐수록 별이 하나씩 켜진다. 일곱이 켜진 채 궁극기를 쓰면 별 하나가 떨어진다.',
    5: '이어 맞힐수록 별이 하나씩 켜진다. 일곱이 켜진 채 궁극기를 쓰면 10초 동안 머리 위에 별자리가 뜬다. 쏠 때마다 별이 적에게 떨어지고, 일곱째 별은 가장 크다. 기술을 쓰면 칸마다 빛 화살, 별자리 그물, 별비가 나간다. 대신 쏠 적이 없는데 쏘면 별이 꺼지고 시간이 준다.' } };
const truthDesc = (m, n) => { const q = m && TRUTH_OF[m[2]]; return q ? ` 진명의 힘 「${q.name}」: ${q[n]}` : ''; };
const truthKey = () => { const m = aliasOn() && mix(); return m && TRUTH_OF[m[2]] ? m[2] : null; };
// 구워 둔 그림(abyssdata.js)에서 한 칸씩 꺼낸다: 0~6 눈꺼풀, 7 눈알, 8~10 손
function ABYSS_ART() {
  const N = 240, im = new Image(), C = {}; im.src = ABYSS_SRC; const mk = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); return c; }, memo = (k, f) => C[k] || (C[k] = f());
  const ok = () => im.complete && im.naturalWidth > 0, draw = (g, i, x, y) => g.drawImage(im, i * N, 0, N, N, x, y, N, N);
  // 눈꺼풀 사이의 구멍(abyss_art.js의 open과 같은 모양)
  const hole = (g, f) => { const o = f / 6, u = 47 * o, w = 25 * o; g.beginPath(); [[-83, 9], [-62, 4 - u * .5], [-36, 2 - u * .9], [-10, 1 - u * 1.04], [20, 2 - u * .96], [50, 3 - u * .6], [72, 1 - u * .2], [87, -3], [66, 4 + w * .45], [38, 5 + w * .86], [8, 5 + w], [-26, 5 + w * .94], [-56, 7 + w * .55]].forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };
  const glow = () => memo('glow', () => mk(128, 128, g => { const q = g.createRadialGradient(64, 64, 4, 64, 64, 64); q.addColorStop(0, '#3c2a6c'); q.addColorStop(.5, '#1a1234'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }));
  // 연기: 결이 있는 어둠 덩어리
  const smoke = i => memo('s' + i, () => mk(96, 96, g => { const d = g.createImageData(96, 96), v = SMITH.vn; for (let y = 0; y < 96; y++) for (let x = 0; x < 96; x++) { const r = Math.hypot(x - 48, y - 48) / 48, n = v(x * .07 + i * 20, y * .07, 3) * .6 + v(x * .17, y * .17 + i * 9, 5) * .4, a = (1 - r) * 1.5 + (n - .5) * 1.9 - .25, k = (y * 96 + x) * 4; if (a < .12) continue; const s = n > .6 ? 2 : n > .46 ? 1 : 0, c = [[7, 5, 13], [20, 15, 34], [39, 30, 62]][s]; d.data[k] = c[0]; d.data[k + 1] = c[1]; d.data[k + 2] = c[2]; d.data[k + 3] = a > .7 ? 225 : a > .4 ? 150 : 80; } g.putImageData(d, 0, 0); }));
  const icon = f => memo('i' + f, () => mk(120, 120, g => { g.imageSmoothingQuality = 'high'; g.scale(.5, .5); if (f) { g.save(); g.translate(120, 118); hole(g, f); g.clip(); draw(g, 7, -120, -117); g.restore(); } draw(g, f, 0, 0); }));
  return { ok, draw, hole, glow, smoke, icon, ctx: cv.getContext('2d') };
}
const TR = (() => {
  const A = ABYSS_ART(), cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, tr = () => S.truth || (S.truth = { pray: 0, t: 0, open: 0, hands: [], marks: [], kind: truthKey(), max: TRUTH.time, gx: 0, gy: 0, ex: S.p.x, ey: S.p.y, hitT: -9, murT: 0, blink: 3, look: 0 });
  const P = u => u && POW[u.kind], rate = (w, d) => { const q = POW[truthKey()]; return q ? q.rate[w] || 0 : d; }, trim = (u, q) => q && q.chant || 'prayer';
  const gain = n => { if (!truthKey() || !(n > 0)) return; const u = tr(); if (u.t > 0) return; const was = u.pray; u.pray = Math.min(TRUTH.full, u.pray + n); if (was < TRUTH.full && u.pray >= TRUTH.full) { u.murT = 2.6; u.ready = 1; SND.play(trim(u, P(u)), { k: 0.9, n: 11 }); } };
  // ---- 언제 쌓이고 언제 열리는가 ----
  const _hit = uqHit; uqHit = function (e, ch) { _hit(e, ch); const u = S.truth || (truthKey() ? tr() : null); if (u && !ch && S.t - u.hitT > TRUTH.hitGap) { u.hitT = S.t; if (P(u) && P(u).hit) P(u).hit(u, e); gain(rate('hit', TRUTH.hit)); } };
  const _kill = uqKill; uqKill = function (e) { _kill(e); gain(rate('kill', TRUTH.kill) * (e && e.weak ? 0.4 : 1)); };
  const _just = justDodge; justDodge = function () { const was = S.p.justUsed; _just(); if (!was && S.p.justUsed) { const u = tr(); u.justT = S.t; gain(rate('just', TRUTH.just)); } };
  const _hurt = hitPlayer; hitPlayer = function (d, dir, un) { const u = S.truth, q = P(u), p = S.p, h = p.hp, x = p.x, y = p.y; if (q && u.t > 0 && q.hurtMul) d *= q.hurtMul; const r = _hurt(d, dir, un); if (!truthKey()) return r; if (p.hp < h) { if (q && u.t > 0 && q.hurt) q.hurt(u, (h - p.hp) / p.maxHp); gain(rate('hurt', 0) * (h - p.hp) / p.maxHp); if (q && u.t > 0 && q.firm) { p.x = x; p.y = y; } } return r; };
  const _grd = tryGuard; tryGuard = function (d) { const r = _grd(d); if (r && truthKey()) { const q = POW[truthKey()]; gain(rate('guard', 0)); if (q && q.guard) q.guard(tr()); } return r; };
  const _act = tryAct; tryAct = function (id) { const c = S.p.casting, q0 = P(S.truth); if (q0 && q0.act) { const z = q0.act(S.truth, id); if (z != null) return z; } const k0 = S.p.atkCd, r = _act(id); if (q0 && q0.acted && S.truth.t > 0 && id === 'attack' && S.p.atkCd > k0 + 0.05) q0.acted(S.truth); if (id === 'ult' && !(c > 0) && S.p.casting > 0 && truthKey() && tr().pray >= TRUTH.full) { const u = tr(); u.kind = truthKey(); u.call = 1; const q = P(u), ct = q && q.cast || TRUTH.cast; if (trueOn()) { S.p.casting = S.p.castMax = ct; S.p.invuln = Math.max(S.p.invuln, ct + 0.5); u.ex = S.p.x; u.ey = S.p.y; } SND.play(q && q.call || 'prayer', { k: 1.6, n: trueOn() ? 9 : 5 }); } return r; };   // 시전하는 동안 기도문을 왼다
  const _rel = releaseUlt; releaseUlt = function () { const u = S.truth; if (!u || !u.call || !trueOn()) _rel(); else vq(P(u) && P(u).wait || 0.75, () => { _rel(); S.ultT = 1.4; S.shake = CFG.feel.shakeUlt; });   // 눈이 먼저 뜨고, 그다음 궁극기가 나간다
    if (!u || !u.call) return; u.call = 0; u.pray = 0; u.ready = 0; const fs = foesBy(S.p), q = P(u); if (q) { if (q.init) q.init(u); u.mini = !trueOn(); if (u.mini) q.small(u, fs); else { u.t = u.max = q.time; vq(0.01, () => { S.edge = null; }); q.start(u, fs); } return; }
    if (!trueOn()) { const e = fs[0]; strike(e ? e.x : S.p.x + Math.cos(S.p.face) * 130, e ? e.y : S.p.y + Math.sin(S.p.face) * 130, { w: 0.5, z: 1.1, dmg: TRUTH.one, R: 90, palm: true }); return; }
    u.t = u.max = TRUTH.time; u.blink = 3.4; vq(0.01, () => { S.edge = null; }); SND.play('godEye'); kingSay(`${PROG.trueName[PROG.job]}, 네 기도를 들었다.`, 3);
    fs.slice(0, 3).forEach((e, i) => strike(e.x, e.y, { w: 1.5 + i * 0.22, z: 1.05, dmg: TRUTH.dmg * 1.4, R: 80, e, palm: i === 2 || i === fs.length - 1 })); };
  // ---- 손: 떨어질 자리를 정해 두고, 닿는 순간 친다 ----
  // 손은 두 가지: 손톱으로 할퀴는 손과 손바닥으로 치는 손이 번갈아 내려온다
  function strike(x, y, o) { const u = tr(); u.nth = (u.nth || 0) + 1; if (o.palm ?? (u.nth % 2 === 0)) o = Object.assign({}, o, { palm: true, z: (o.z || 0.86) * 1.3, dmg: (o.dmg || TRUTH.dmg) * 1.2, R: (o.R || TRUTH.r) * 1.35, rot: (Math.random() - 0.5) * 0.12 }); u.hands.push(Object.assign({ x, y, t: -(o.w || 0), z: 0.86, dmg: TRUTH.dmg, R: TRUTH.r, flip: Math.random() < 0.5 ? -1 : 1, palm: false, rot: (Math.random() - 0.5) * 0.24, done: false }, o)); }
  const _cast = castSkill; castSkill = function (i) { const was = S.skillCd[i], p = S.p, x = p.x, y = p.y; _cast(i); const u = S.truth; if (!u || !(u.t > 0) || was > 0 || !(S.skillCd[i] > 0)) return; if (P(u)) { if (P(u).skill) P(u).skill(u, i); return; }
    const s = LOADOUT.skills[i], e = nearest(620), dir = e ? Math.atan2(e.y - y, e.x - x) : p.face; strike(e ? e.x : x + Math.cos(dir) * 150, e ? e.y : y + Math.sin(dir) * 150, { w: TRUTH.delay, e, s, dir }); u.look = 0.5; };
  function land(h) { h.done = true; const n = S.fx.length, F = FUSE; FUSE = null; burst(h.x, h.y, h.R, h.dmg * skillDmgMul(), ['dark']);
    for (let j = S.fx.length - 1; j >= n; j--) if (S.fx[j].type === 'nova') S.fx.splice(j, 1);   // 흔한 터짐 대신 갈라진 바닥과 손톱자국
    SFX.crack(h.x, h.y, h.R * (h.palm ? 1.9 : 1.6), 'dark'); tr().marks.push({ x: h.x, y: h.y, t: 0, z: h.palm ? h.z : h.z * h.R / 62, f: h.flip, r: h.rot, palm: h.palm });
    if (h.s) { const el = h.s[1] === 'none' && sub() ? sub().el : h.s[1]; try { verbCast(h.s, el, skillDmgMul() * (slotMods(h.s).dmg || 1), slotMods(h.s))(h.x, h.y, h.dir, TRUTH.echo); } catch (e) { console.warn(e); } }
    FUSE = F; S.shake = Math.max(S.shake, h.palm ? 15 : 8 * h.z); S.hitstop = Math.max(S.hitstop || 0, h.palm ? 0.09 : 0.05); SND.play(h.palm ? 'godPalm' : 'godHand'); }
  const _upd = updateSkills; updateSkills = function (dt) { _upd(dt); if (S.mode === 'dungeon' && !S.warm && truthKey() && SND.ready) { S.warm = 1; const q = POW[truthKey()]; if (trueOn()) MUS.warm(q ? q.mus : 'hymn'); SND.warm(q ? q.warm.map(k => [k]) : [['prayer', { k: 1.6, n: trueOn() ? 9 : 5 }], ['godPalm'], ['ult'], ['ultCharge'], ...(trueOn() ? [['godEye'], ['godHand'], ['godShut'], ['burst', { el: 'dark', k: 0.5 }]] : [])]); } const u = S.truth; if (!u) return; const p = S.p, Q = P(u);
    for (const h of u.hands) { if (!h.done && h.e && h.e.hp > 0 && h.t < TRUTH.fall * 0.5) { h.x += (h.e.x - h.x) * Math.min(1, dt * 14); h.y += (h.e.y - h.y) * Math.min(1, dt * 14); } h.t += dt; if (!h.done && h.t >= TRUTH.fall) land(h); } u.hands = u.hands.filter(h => h.t < TRUTH.fall + 0.95);
    u.ex += (p.x - u.ex) * Math.min(1, dt * 3.2); u.ey += (p.y - u.ey) * Math.min(1, dt * 3.2); if (Math.hypot(p.x - u.ex, p.y - u.ey) > 300) { u.ex = p.x; u.ey = p.y; }
    if (Q) Q.upd(u, dt); u.look -= dt; u.blink -= dt; if (u.blink < -0.24) u.blink = 2.6 + Math.random() * 3;
    const e = nearest(700), a = e ? Math.atan2(e.y - (u.ey - 132), e.x - u.ex) : Math.sin(S.t * 0.7) * 2, r = e ? 1 : 0.5; u.gx += (Math.cos(a) * 15 * r - u.gx) * Math.min(1, dt * (u.look > 0 ? 16 : 5)); u.gy += (Math.sin(a) * 8 * r - u.gy) * Math.min(1, dt * (u.look > 0 ? 16 : 5));
    for (const m of u.marks) m.t += dt; u.marks = u.marks.filter(m => m.t < 2.4);
    if (u.call && p.casting > 0 && trueOn()) u.open = Math.min(0.34, u.open + dt * 0.3);   // 외는 동안 감긴 눈이 어둠에서 떠오른다
    else if (u.t > 0) { u.t -= dt; u.open = Math.min(1, u.open + dt * 1.5); if (u.t <= 0 && Q) { u.t = 0; Q.end(u); } else if (u.t <= 0) { u.t = 0; SND.play('godShut'); if (!S.over) { const c = Math.min(p.hp - 1, p.maxHp * TRUTH.cost); if (c > 0) p.hp -= c; S.edge = { kind: 'hurt', t: 0.35, max: 0.35 }; } } }
    else { u.open = Math.max(0, u.open - dt * 1.8); if (u.pray >= TRUTH.full && S.mode === 'dungeon' && (u.murT -= dt) <= 0) { u.murT = 4.2; SND.play(trim(u, Q), { k: 0.42, n: 12 }); } } };   // 가득 차면 낮게 중얼거린다
  // ---- 그리기 ----
  const lidF = u => { let o = u.open < 1 ? cl((u.open - 0.34) / 0.66) : 1; o = o * o * (3 - 2 * o); if (u.t > 0 && u.blink < 0) o *= 1 - 0.85 * Math.sin(Math.min(1, -u.blink / 0.24) * 3.1416); return Math.round(o * 6); };
  const PALM = [[2.86, 92], [2.3, 92], [1.72, 86], [1.16, 90], [0.5, 90]], MARK = [[-46, -14, -14, 26, 3.6], [-22, -30, -5, 32, 4.4], [6, -32, 6, 34, 4.6], [31, -24, 15, 28, 4], [50, -4, 22, 24, 3.2]];
  const _floor = drawStageFloor; drawStageFloor = function (g) { floorUnder(g); SFX.cracks(g); };   // 갈라진 바닥은 몸 아래, 어둠 위에
  const floorUnder = function (g) { _floor(g); const u = S.truth; if (!u) return; if (P(u)) { P(u).floor(g, u); return; }
    if (u.open > 0) { const p = S.p, k = u.open; g.globalAlpha = 0.42 * k; g.fillStyle = '#05030b'; g.fillRect(p.x - 1200, p.y - 1200, 2400, 2400); g.globalAlpha = 0.34 * k * (0.9 + 0.1 * Math.sin(S.t * 2.1)); g.globalCompositeOperation = 'lighter'; g.drawImage(A.glow(), p.x - 250, p.y - 250, 500, 500); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }   // 던전의 빛이 죽고 눈 아래만 보랏빛이 고인다
    for (const m of u.marks) { const k = 1 - m.t / 2.4, z = m.z; g.save(); g.translate(m.x, m.y); g.rotate(m.r); g.scale(m.f * z, z); if (m.palm) { g.globalAlpha = cl(k * 2) * 0.8; g.fillStyle = '#030206'; g.beginPath(); g.ellipse(0, 2, 46, 34, 0, 0, 7); g.fill(); for (const [a, l] of PALM) { const c = Math.cos(a), s = Math.sin(a) * 1.25; g.beginPath(); g.moveTo(c * 30 - s * 8, s * 30 + c * 8); g.lineTo(c * l, s * l); g.lineTo(c * 30 + s * 8, s * 30 - c * 8); g.fill(); } g.restore(); g.globalAlpha = 1; continue; }   // 손바닥 자국
      for (const [x0, y0, x1, y1, w] of MARK) { const L = cl(m.t * 9); g.globalAlpha = cl(k * 2) * 0.9; for (const [c, q, o] of [['#020104', w, 0], ['#5a3fa0', w * 0.34, 1]]) { if (o) g.globalAlpha = cl(k * 1.6 - 0.5) * 0.75; g.fillStyle = c; const X = x0 + (x1 - x0) * L, Y = y0 + (y1 - y0) * L, n = Math.hypot(X - x0, Y - y0) || 1, nx = -(Y - y0) / n * q, ny = (X - x0) / n * q, mx = (x0 + X) / 2, my = (y0 + Y) / 2; g.beginPath(); g.moveTo(x0, y0); g.lineTo(mx + nx, my + ny); g.lineTo(X, Y); g.lineTo(mx - nx * 0.7, my - ny * 0.7); g.fill(); } } g.restore(); g.globalAlpha = 1; }   // 손톱이 긁고 간 자국
    for (const h of u.hands) if (h.t < TRUTH.fall && h.t > -0.2) { const q = cl((h.t + 0.2) / (TRUTH.fall + 0.2)); g.globalAlpha = 0.15 + 0.6 * q * q; g.fillStyle = '#000'; g.beginPath(); g.ellipse(h.x, h.y, h.R * (0.35 + 0.5 * q), h.R * (0.3 + 0.42 * q), 0, 0, 7); g.fill(); g.globalAlpha = 1; } };
  const EYE = (() => { const c = document.createElement('canvas'); c.width = c.height = 240; return { c, g: c.getContext('2d'), key: '' }; })();
  function eye(g, u) { if (!A.ok()) return; const f = lidF(u), k = cl(u.open * 3.2), z = 0.84, by = Math.sin(S.t * 0.9) * 3, x = u.ex, sm = g.imageSmoothingEnabled, up = Math.min(166, (scrY(u.ey) - 4) / cam.z - 76), y = u.ey - up + by; standT(x, u.ey, 0);   // 머리 위로 띄우되 화면 밖으로는 나가지 않는다
    g.imageSmoothingEnabled = dpr * cam.z * z < 1.15;
    // 뒤에서 새는 어둠
    for (let i = 0; i < 9; i++) { const q = (S.t * 0.16 + i * 0.37) % 1, a = i * 2.4 + 0.5, d = (46 + q * 78) * z, s = (0.9 + q * 0.9) * 96 * z; g.globalAlpha = k * Math.sin(q * 3.1416) * 0.72; g.drawImage(A.smoke(i % 3), x + Math.cos(a) * d * 1.25 - s / 2, y + Math.sin(a) * d * 0.62 - q * 26 - s / 2, s, s); }
    // 눈알과 눈꺼풀은 시선이 바뀔 때만 합쳐 그려 두고, 매 장면에는 완성된 한 장만 쓴다
    const key = f + ',' + Math.round(u.gx) + ',' + Math.round(u.gy); if (EYE.key !== key) { EYE.key = key; const q = EYE.g; q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, 240, 240); q.translate(120, 118); for (const a of [1, 0.42]) { q.globalAlpha = a; q.globalCompositeOperation = a < 1 ? 'lighter' : 'source-over'; if (f > 0) { q.save(); A.hole(q, f); q.clip(); A.draw(q, 7, -120 + Math.round(u.gx), -117 + Math.round(u.gy)); q.restore(); } A.draw(q, f, -120, -118); } }
    g.globalAlpha = k; g.save(); g.translate(x, y); g.scale(z, z); g.drawImage(EYE.c, -120, -118);   // 던전 어둠 속에서도 또렷하게
    // 눈물: 아래 눈꺼풀에서 떨어진다
    for (let i = 0; i < 4; i++) { const q = (S.t * 0.55 + i * 0.27) % 1, X = [-50, -6, 24, 62][i], Y = [40, 62, 45, 48][i]; if (f < 2) break; g.globalAlpha = k * (1 - q); g.fillStyle = '#06040c'; g.fillRect(X, Y + q * q * 92, 3, 6 + q * 9); g.fillStyle = '#3c2c64'; g.fillRect(X, Y + q * q * 92, 1, 3 + q * 5); }
    g.restore(); g.globalAlpha = 1; g.imageSmoothingEnabled = sm; }
  function hand(g, h) { if (!A.ok() || h.t < -0.06) return; const B0 = h.palm ? 11 : 8, Y0 = h.palm ? -171 : -226, q = cl(h.t / TRUTH.fall), a = h.t - TRUTH.fall, z = h.z, sm = g.imageSmoothingEnabled; let up = (1 - q ** 2.4) * 420, al = cl((h.t + 0.06) * 9), f = 0; if (a > 0) { f = a < 0.1 ? 1 : 2; up = a < 0.06 ? -4 : a > 0.5 ? (a - 0.5) ** 2 * 520 : 0; al = 1 - cl((a - 0.5) / 0.42); }
    standT(h.x, h.y, 0); g.imageSmoothingEnabled = dpr * cam.z * z < 1.15; if (a > 0 && a < 0.5) for (let i = 0; i < 9; i++) { const k = a / 0.5, d = (1 - (1 - k) ** 3) * h.R * 1.15, c = i * 0.698 + h.rot, s = (30 + k * 46) * z; g.globalAlpha = (1 - k) * 0.85; g.drawImage(A.smoke(i % 3), h.x + Math.cos(c) * d - s / 2, h.y + Math.sin(c) * d * 0.5 - k * 14 - s / 2, s, s); }   // 바닥을 따라 밀려 나가는 어둠
    if (a > 0.4) for (let i = 0; i < 3; i++) { const k = cl((a - 0.4) / 0.5), s = 70 + k * 50; g.globalAlpha = Math.sin(k * 3.1416) * 0.7; g.drawImage(A.smoke(i), h.x - s / 2 + (i - 1) * 24, h.y - 70 - i * 26 - k * 40 - s / 2, s, s); }
    g.save(); g.translate(h.x, h.y + 10 - up); g.rotate(h.rot); g.scale(h.flip * z, z * (a > 0 && a < 0.07 ? (h.palm ? 0.86 : 0.93) : 1)); if (q < 1 && q > 0.3) for (let i = 2; i > 0; i--) { g.globalAlpha = al * 0.16 * (3 - i); A.draw(g, B0, -120, Y0 - i * 26); } g.globalAlpha = al; A.draw(g, B0 + f, -120, Y0); g.restore(); g.globalAlpha = 1; g.imageSmoothingEnabled = sm; }
  const backY = u => { for (let y = u.ey; y > u.ey - 400; y -= 20) if (hitsWall(u.ex, y, 2)) return Math.max(u.ey - 150, (Math.floor(y / TILE) + 1) * TILE - 0.4); return u.ey - 150; };   // 위쪽 벽 바로 앞: 벽에 눈이 잘리지 않고, 적은 가리지 않는다
  const _fallen = drawFallen; drawFallen = function (list) { _fallen(list); const u = S.truth; if (!u) return; if (P(u)) { P(u).list(list, u, ctxOf()); return; } if (u.open > 0) list.push({ y: backY(u), f: () => eye(ctxOf(), u) }); };
  const _fx = FX2.draw; FX2.draw = function (g) { const u = S.truth, q = P(u); if (q && q.wash) q.wash(g, u); _fx(g); if (q) q.over(g, u); else if (u) for (const h of u.hands.slice().sort((a, b) => a.y - b.y)) hand(g, h); };   // 손은 터지는 빛 위에
  const ctxOf = () => A.ctx;
  // 궁극기 단추: 테두리를 따라 기도가 차고, 위의 눈이 조금씩 뜬다
  const _glyph = HUD.glyph; HUD.glyph = function (g, id, x, y, r, ...o) { _glyph(g, id, x, y, r, ...o); if (id !== 'ult' || !truthKey() || S.mode === 'town') return; const u = tr(), q = POW[truthKey()], on = u.t > 0, k = on ? u.t / u.max : u.pray / TRUTH.full, full = on || k >= 1, ga = g.globalAlpha;
    g.lineWidth = 3; g.strokeStyle = 'rgba(8,5,14,.85)'; g.beginPath(); g.arc(x, y, r + 5, 0, 7); g.stroke(); g.strokeStyle = q ? q.ring[full ? 1 : 0] : full ? '#a48cdc' : '#5f489c'; g.beginPath(); g.arc(x, y, r + 5, -1.5708, -1.5708 + 6.2832 * k); g.stroke();
    if (q) { const w = r * 1.5; q.icon(g, x, y - r - w * 0.22 + (full ? Math.sin(S.t * 3) * 0.8 : 0), w, on ? 1 : k, on); } else if (A.ok()) { const w = r * 1.7, f = on ? 6 : Math.min(6, Math.floor(k * 6)), X = x - w / 2, Y = y - r - w * 0.6; g.drawImage(A.icon(f), X, Y + (full ? Math.sin(S.t * 3) * 0.8 : 0), w, w); } g.globalAlpha = ga; };
  return { gain, tr, A, P, backY };
})();
