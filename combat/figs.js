// v11 새 캐릭터·소환수·몬스터·보스 그림. 도형 대신 구워 둔 도트 그림(fig/)을 상태에 맞는 동작으로 골라 그린다.
// 자리표는 figdata.js(tools/fig/ 에서 만듦). 그림이 아직 안 읽혔으면 옛 도형이 대신 나온다.
'use strict';
const FIG = (() => {
  const SC = 0.62;   // 그림 1도트 = 세상 0.62px (모든 인물이 같은 굵기의 도트)
  const M = new Map(), T = FIGDATA.T;
  // v11.1 그림 읽기: 게임 파일 안에 든 그림(window.FIGIN) → 따로 둔 파일 → 한 번 더 → 그래도 없으면 가까운 직업 그림.
  // 몸만 오면 바로 쓴다(빛은 나중에 와도 된다).
  const IN = window.FIGIN || null, stat = { ok: 0, bad: [] };
  function inline(name) {   // 파일 안에 글자로 넣어 둔 그림을 꺼낸다(91진법)
    const s = IN && IN[name]; if (!s) return ''; const n = s.length, o = new Uint8Array(Math.ceil(n * 7 / 8) + 2), D = inline.D || (inline.D = (() => { const d = new Uint8Array(128), A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!#$%&()*+,./:;-=>?@[]^_`{|}~ '; for (let i = 0; i < 91; i++) d[A.charCodeAt(i)] = i; return d; })());
    let v = -1, b = 0, q = 0, k = 0; for (let i = 0; i < n; i++) { const c = D[s.charCodeAt(i)]; if (v < 0) { v = c; continue; } v += c * 91; b |= v << q; q += (v & 8191) > 88 ? 13 : 14; do { o[k++] = b & 255; b >>= 8; q -= 8; } while (q > 7); v = -1; }
    if (v >= 0) o[k++] = (b | v << q) & 255; return URL.createObjectURL(new Blob([o.subarray(0, k)], { type: 'image/webp' }));
  }
  function fetchImg(name, ok, bad) {
    const im = new Image(), src = [inline(name), 'fig/' + name + '.webp', 'fig/' + name + '.webp?r=1'].filter(Boolean); let i = 0;
    const next = () => { if (i < src.length) im.src = src[i++]; else bad(); };
    im.onload = () => { const u = im.src, go = () => { if (u.startsWith('blob:')) URL.revokeObjectURL(u); ok(); }; im.decode ? im.decode().then(go, go) : go(); }; im.onerror = next; next(); return im;
  }
  // v11.4 어둠은 배경에만: 던전 어둠은 그대로 덮이므로, 인물 그림은 읽을 때 한 번 그늘을 들어 올리고
  // 달빛을 등진 것처럼 윤곽에 얇은 빛을 둘러 둔다(나·소환수 = 직업 색, 몬스터 = 탁한 붉은빛, 보스 = 대표색). 매 장면 드는 비용은 없다.
  const RIMC = { knight: '#ffd49a', mage: '#a9c4ff', rogue: '#c8f0dc', summoner: '#8ff0dc' }, SUMS = new Set(['golem', 'treant', 'fortress', 'stag', 'wraith', 'wisp', 'beast', 'skel', 'skelArcher', 'skelBrute', 'griffin', 'boar', 'king0']), BOSSC = [0, '#ffb27a', '#b8e07a', '#7cc8ff', '#dfe6ff', '#d6a4ff', '#ff9a4a', '#a9a6ff', '#ffe0ea', '#b48aff', '#ffd870'];
  function lit(im, id) {
    const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, [c, x] = mk(w, h), [t, y] = mk(w, h), [e, z] = mk(w, h), bn = /^b(\d+)$/.exec(id), mine = SUMS.has(id), hero = !bn && !mine && !FIG.ENEMY[id];
    x.drawImage(im, 0, 0); x.globalCompositeOperation = 'screen'; for (const k of bn ? [.9, .3] : hero ? [.9, .3] : [1, .55]) { x.globalAlpha = k; x.drawImage(im, 0, 0); } x.globalAlpha = 1;
    y.fillStyle = bn ? BOSSC[bn[1]] : mine ? RIMC.summoner : hero ? RIMC[bodyOf(id)] : '#ff7a5c';
    for (const [dx, dy] of [[0, 2], [2, 0], [-2, 0], [0, 1], [1, 0], [-1, 0]]) { y.globalCompositeOperation = 'source-over'; y.clearRect(0, 0, w, h); y.drawImage(im, 0, 0); y.globalCompositeOperation = 'source-in'; y.fillRect(0, 0, w, h); y.globalCompositeOperation = 'destination-out'; y.drawImage(im, dx, dy); z.globalAlpha = Math.abs(dx + dy) > 1 ? .4 : 1; z.drawImage(t, 0, 0); }
    x.globalCompositeOperation = 'source-atop'; x.globalAlpha = bn ? .8 : .95; x.drawImage(e, 0, 0); t.width = e.width = 0; return c;
  }
  function load(id) {
    let f = M.get(id); if (f) return f; const d = FIGDATA.F[id]; if (!d) { M.set(id, f = { ok: false }); return f; }
    f = { ok: false, glow: false, bad: false, d, id, clips: T[d.clips] || {} }; M.set(id, f);
    f.img = fetchImg(d.f, () => { try { f.raw = f.img; f.img = lit(f.img, id); } catch (e) {} f.ok = true; stat.ok++; if (S) S.drawnPaused = false; }, () => { f.bad = true; stat.bad.push(id); }); f.hal = fetchImg(d.f + '_h', () => { f.glow = true; }, () => {});
    return f;
  }
  // 이명·진명 그림이 아직 없으면 같은 직업의 앞 단계, 그것도 없으면 처음 직업
  function hero(id) { let f = load(id); if (f.ok) return f; const b = id.replace(/[45]$/, ''); if (b !== id && (f = load(b)).ok) return f; return (f = load(bodyOf(b))).ok ? f : load(id); }
  // 지금 안 쓰는 보스·직업 그림은 내려놓는다(폰 메모리)
  function drop(keep) { for (const id of [...M.keys()]) if (!keep.has(id) && (/^b\d+$/.test(id) || (HEROES.has(id)))) M.delete(id); }
  // ---- 지금 직업에 맞는 그림: 직업 → 전직 → 섞은 직업 → 이명 → 진명 ----
  function heroId() { const m = mix(); if (m) return m[2] + (trueOn() ? '5' : aliasOn() ? '4' : ''); const u = PROG.job && subOf(PROG.job); return u && FIGDATA.F[u.id] ? u.id : PROG.job || 'knight'; }
  const BASE_OF = { 심판관: 'knight', 사령기사: 'knight', 마검사: 'knight', 야만전사: 'knight', 거인기사: 'knight', 빙벽기사: 'knight', '빛의 사수': 'rogue', 서리살수: 'rogue', 정령검사: 'rogue', 혈마도사: 'mage', 연금술사: 'mage', 폭풍술사: 'mage', 암흑신도: 'mage', 역병의사: 'summoner' };
  const bodyOf = id => { for (const j in SUBS) if (j === id || SUBS[j].some(s => s.id === id)) return j; return BASE_OF[id.replace(/[45]$/, '')] || 'knight'; };
  // ---- 그리기 ----
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  const [tc, tg] = mk(560, 420), [ac, ag] = mk(280, 280);
  let noise = null;
  function mkNoise() {   // 아우라가 갈라지며 피어오르는 결(위아래로 이어지는 128×256 무늬)
    const [c, g] = mk(128, 256), im = g.createImageData(128, 256), G = Array.from({ length: 4096 }, (_, i) => { const v = Math.sin(i * 127.1 + 31.7) * 43758.5; return v - Math.floor(v); });
    const at = (x, y, w, h) => G[(((y % h + h) % h) * 64 + (x % w + w) % w) & 4095], sm = (x, y, w, h) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = at(i, j, w, h), b = at(i + 1, j, w, h), c = at(i, j + 1, w, h), d = at(i + 1, j + 1, w, h); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
    for (let y = 0; y < 256; y++) for (let x = 0; x < 128; x++) { const s = sm(x / 8, y / 16, 16, 16) * 0.66 + sm(x / 4, y / 8, 32, 32) * 0.34, q = Math.round(Math.max(0, Math.min(1, (s - 0.3) * 2.3)) * 6) / 6 * 255, i = (y * 128 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = q; im.data[i + 3] = 255; }
    g.putImageData(im, 0, 0); return c;
  }
  const cellOf = (f, clip, i, back) => { const F = f.d.frames, L = F[clip + (back ? 'b' : '')] || F.i; return f.d.c[L[Math.max(0, Math.min(L.length - 1, i))]]; };
  // 한 장 그리기. (x, y) = 발이 닿는 자리. o: flip, alpha, white(맞은 순간), s 크기, tint
  function body(g, f, c, x, y, o = {}) {
    const s = SC * (o.s || 1), [sx, sy, w, h, ox, oy] = c, ga = g.globalAlpha, tr = g.getTransform(), px = Math.abs(tr.a) * s; let img = (o.raw && f.raw) || f.img, ux = sx, uy = sy;
    if (o.white || o.tint) { tg.globalCompositeOperation = 'source-over'; tg.clearRect(0, 0, w + 1, h + 1); tg.drawImage(img, sx, sy, w, h, 0, 0, w, h); tg.globalCompositeOperation = 'source-atop'; tg.fillStyle = o.tint || 'rgba(255,240,222,0.78)'; tg.fillRect(0, 0, w, h); img = tc; ux = uy = 0; }
    g.save(); g.translate(x, y); if (o.flip) g.scale(-1, 1); if (o.sx) g.scale(o.sx, o.sy); g.imageSmoothingEnabled = px < 1.15; g.imageSmoothingQuality = 'high'; g.globalAlpha = ga * (o.alpha == null ? 1 : o.alpha);
    g.drawImage(img, ux, uy, w, h, ox * s, oy * s, w * s, h * s); g.restore();
  }
  // 번지는 빛 + 대표색 아우라(어둠 위에 더하기로)
  function halo(g, f, c, x, y, o = {}) {
    if (!f.glow) return; const s = SC * (o.s || 1), [, , , , x0, y0, bx, by, ax, ay, a, b] = c, ox = c[14] == null ? x0 : c[14], oy = c[15] == null ? y0 : c[15], [PX, PU] = f.d.pad, k = o.k == null ? 1 : o.k; if (k <= 0) return;
    g.save(); g.globalCompositeOperation = 'lighter'; g.translate(x, y); if (o.flip) g.scale(-1, 1); g.imageSmoothingEnabled = true;
    const X = (ox - PX) * s, Y = (oy - PU) * s, W = a * 4 * s, H = b * 4 * s; g.globalAlpha = Math.min(1, k * 0.9); g.drawImage(f.hal, bx + .7, by + .7, a - 1.4, b - 1.4, X, Y, W, H);
    if (!PREF.low && o.fine && QUAL.k > 0.6 && a * 2 <= 280 && b * 2 <= 280) {   // 결을 흘려 보내며 일렁이게
      if (!noise) noise = mkNoise(); const t = (S && S.t || 0) + (o.ph || 0), off = Math.floor(t * 26) % 256; ag.globalCompositeOperation = 'source-over'; ag.drawImage(f.hal, ax, ay, a, b, 0, 0, a * 2, b * 2); ag.globalCompositeOperation = 'multiply';
      for (let yy = -off; yy < b * 2; yy += 256) for (let xx = 0; xx < a * 2; xx += 128) ag.drawImage(noise, xx, yy);
      g.globalAlpha = Math.min(1, k * (0.9 + 0.1 * Math.sin(t * 1.9))); g.drawImage(ac, 1.4, 1.4, a * 2 - 2.8, b * 2 - 2.8, X, Y, W, H); if (k > 1) { g.globalAlpha = Math.min(1, k - 1); g.drawImage(ac, 1.4, 1.4, a * 2 - 2.8, b * 2 - 2.8, X, Y, W, H); }
    } else { g.globalAlpha = Math.min(1, k * 0.45); g.drawImage(f.hal, ax + .7, ay + .7, a - 1.4, b - 1.4, X, Y, W, H); }
    g.restore();
  }
  // ---- 상태 → 동작 ----
  const now = () => S.t, st = new WeakMap(), of = o => { let q = st.get(o); if (!q) st.set(o, q = { x: o.x, y: o.y, d: 0, mv: 0, back: false, flip: false, ph: Math.random() * 9 }); return q; };
  const side = (q, a) => { const c = Math.cos(a), s = Math.sin(a); if (Math.abs(c) > 0.12) q.flip = c < 0; if (s < -0.34) q.back = true; else if (s > -0.2) q.back = false; };
  function moved(q, o) {   // 지난번 그린 뒤 움직인 거리로 걸음을 잰다(미끄러지지 않게)
    const t = now(), dt = t - (q.t || 0); if (dt > 0) { const d = Math.hypot(o.x - q.x, o.y - q.y); q.vx = o.x - q.x; q.vy = o.y - q.y; if (d < 60) q.d += d; const v = d / Math.max(dt, 1e-3); if (d < 60) q.v = (q.v || 0) + (v - (q.v || 0)) * Math.min(1, dt * 8); q.mv += ((v > 14 ? 1 : 0) - q.mv) * Math.min(1, dt * 14); q.x = o.x; q.y = o.y; q.t = t; } return q.mv > 0.45; }
  const idle = (q, big = 1) => ['i', Math.floor((now() + q.ph) * 2 / Math.sqrt(big)) % 6], clipW = [[.34, 2], [.52, 3], [.8, 4], [1, 5]];
  // 걸음: 발이 닿는 장면(2·6번)에 오래 머물고 떼는 장면은 빨리 지난다. 빨리 움직여도 발을 더 자주 구르지 않고 보폭을 넓힌다(cap = 1초에 도는 걸음 수의 한도)
  function walk(q, stride, cap = 1.3) {
    const h = ((q.w || 0) * 2) % 2, u = h % 1, L = Math.max(stride, (q.v || 0) / cap), n = h >= 1 ? 1 : 0; q.w = (q.w || 0) + Math.max(0, q.d - (q.wd == null ? q.d : q.wd)) / L; q.wd = q.d;
    if (n !== q.foot) { q.foot = n; q.land = true; } q.bob = Math.sin(Math.max(0, (u - .24) / .76) * Math.PI) * 2.2; return ['w', (clipW.find(c => u < c[0]) || clipW[3])[1] + n * 4 & 7]; }
  // 한 번 치는 동작: 벼르기 끝 → 치는 순간 → 멈칫 → 거둠. hit = 치는 장면의 번호
  function strike(f, clip, t, dur) { const h = (f.clips[clip] || {}).hit || 1, k = t / dur; return [clip, k < 0.07 ? h : k < 0.2 ? h + 1 : k < 0.36 ? h + 2 : k < 0.62 ? h + 3 : k < 0.82 ? h + 4 : h + 5]; }
  const wind = (f, clip, k) => { const h = (f.clips[clip] || {}).hit || 1; return [clip, Math.min(h - 1, Math.floor(k * 1.15 * h))]; };
  const HEROES = new Set(Object.keys(FIGDATA.F).filter(id => { const b = id.replace(/[45]$/, ''); return JOBS[b] || BASE_OF[b] || Object.values(SUBS).some(L => L.some(s => s.id === b)); }));
  const HERO = {
    knight: { atk: '기본 공격', bolt: '기본 공격', cleave: '기본 공격', lance: '찌르기', spin: '회전베기', guard: '방패 막기', leap: '도약 내려찍기', stance: '반격 자세' },
    mage: { atk: '기본 공격', bolt: '기본 공격', fan: '부채', nova: '파동', spin: '파동', cleave: '부채', lance: '부채', blink: '순간이동', rune: '지연 폭발', meteor: '유성우', guard: '파동', stance: '파동', leap: '파동' },
    rogue: { atk: '기본 공격', dagger: '투척', lance: '찌르기', fan: '투척', bolt: '투척', smoke: '연막', knives: '표창', clone: '그림자 분신', cleave: '기본 공격', spin: '기본 공격', leap: '찌르기', guard: '그림자 분신', stance: '그림자 분신' },
    summoner: { atk: '기본 공격', sprite: '정령 부르기', fist: '골렘 주먹', charge: '짐승 정령', taunt: '골렘 도발', golemUp: '골렘 거대화', king: '정령왕' } };
  const DUR = { atk: 0.36, cleave: 0.44, lance: 0.42, spin: 0.55, knives: 0.4, dagger: 0.38, blink: 0.34, meteor: 0.75, king: 0.75 };
  // 발이 닿을 때: 소리 한 번과 발밑 먼지 조금
  function footfall(p) { S.footfall = true; for (let i = 0; i < 3; i++) addPart(p.x + (Math.random() - .5) * 12, p.y + p.size / 2 + 3, 1, (Math.random() - .5) * 34, (Math.random() - .5) * 14, 16 + Math.random() * 14, .36, '#5a5560', 2, false, true); }
  function heroPose(p, f) {
    const q = of(p), H = HERO[bodyOf(f.id)], t = now(), run = moved(q, p); let clip = null;
    if (q.cd == null) { q.cd = p.atkCd; q.sk = [...S.skillCd]; }
    const start = (k, dur) => { q.act = { c: H[k] || H.atk, t0: t, d: dur || DUR[k] || 0.5 }; side(q, S.mode === 'dungeon' ? aimDir() : p.face); };
    if (p.atkCd > q.cd + 0.05) { side(q, p.face); q.act = { c: H.atk, t0: t, d: Math.max(0.3, Math.min(0.42, p.atkCd * 1.15)) }; } q.cd = p.atkCd;
    S.skillCd.forEach((v, i) => { if (v > (q.sk[i] || 0) + 0.05) { const s = LOADOUT.skills[i]; if (s) start(s[2] ? uniqueDef(s[2]).act : s[0]); } q.sk[i] = v; });
    if (q.cast && !(p.casting > 0) && S.ultT > 1) q.act = { c: '궁극기', t0: t, d: 1.05 }; q.cast = p.casting > 0;
    if (q.leap && !p.leap) q.act = { c: H.leap || H.atk, t0: t, d: 0.5 }; q.leap = !!p.leap;
    if (q.act && t - q.act.t0 > q.act.d) q.act = null; if (q.act && run && t - q.act.t0 > q.act.d * 0.55) q.act = null;   // 움직이면 거두는 동작은 끊는다(조작이 먼저)
    if (!q.act && !(p.casting > 0) && !(p.guard && !p.guard.omni)) side(q, p.dodging > 0 ? p.dodgeDir : p.face); if (p.guard && !p.guard.omni) side(q, p.guard.dir);
    if (S.over === 'dead') clip = ['쓰러짐', S.endT < 0.12 ? 0 : S.endT < 0.42 ? 1 : S.endT < 0.85 ? 2 : S.endT < 1.05 ? 3 : 4];
    else if (S.finish) clip = idle(q);
    else if (p.dodging > 0 || (p.dodgeAge < 0.3 && p.dodgeCd > 0)) { q.act = null; clip = ['구르기', Math.min(5, Math.floor(p.dodgeAge / 0.3 * 6))]; }
    else if (p.casting > 0) clip = wind(f, '궁극기', 1 - p.casting / p.castMax);
    else if (p.leap) clip = wind(f, H.leap || H.atk, Math.min(1, p.leap.t / p.leap.max));
    else if (p.hurt > CFG.hurtInvuln - 0.24) clip = ['맞음', p.hurt > CFG.hurtInvuln - 0.1 ? 0 : 1];
    else if (q.act) clip = strike(f, q.act.c, t - q.act.t0, q.act.d);
    else if (p.guard) clip = [p.guard.omni ? H.stance || H.atk : H.guard || H.atk, 1];
    else if (run) { clip = walk(q, 104, p.drink > 0 ? 1 : 1.32); if (q.land) footfall(p); }
    else clip = idle(q);
    if (clip[0] !== 'w') q.bob = 0; q.land = false; q.f = cellOf(f, clip[0], clip[1], q.back); return q;
  }
  const ENEMY = { charger: '돌진', shooter: '석궁 쏘기', shield: '찌르기', brute: '내려찍기', corpse: '할퀴기', eye: '응시' };
  // 보스의 패턴마다 어느 동작을 쓰나(없으면 첫 동작)
  const BOSS = { 1: { a: '내려찍기', b: '방패 밀치기', dash: 'b', windup: 'b', shield: 'b', fan: 'a' }, 2: { a: '낫 휘두르기', b: '무덤 일으키기', pool: 'b', raise: 'b' }, 3: { a: '닻 내려찍기', b: '종 울리기', bell: 'b', bellPlant: 'b' }, 4: { a: '휩쓸기', b: '내려찍기', parry: 'b', lunge: 'b', charge: 'b', leap: 'b', judge: 'b', cleave: 'b' }, 5: { a: '속삭임', b: '기록 찢기', summon: 'b', blink: 'b' }, 6: { a: '망치 내려찍기', b: '불 토하기' }, 7: { a: '끌어 베기', b: '내려찍기', fan: 'b' }, 8: { a: '거울 조각', b: '비추기', mirror: 'b' }, 9: { a: '내려치기', b: '집어삼키기', devour: 'b' }, 10: { a: '밤의 파도', b: '홀 내려찍기', combo: 'b', lunge: 'b', dive: 'b', void: 'b', behind: 'b', blinkSlam: 'b' } };
  function bossClip(e) { const B = BOSS[e.stage || 1]; if (e.stage === 6 && e.last === 'form') return e.formNow === 'sword' ? B.b : B.a; return B[B[e.gen ? e.clip || e.last : e.state] || 'a']; }
  function nextHit(e) { const L = S.slams.filter(s => !s.src).map(s => s.t); if (L.length) return Math.min(...L); return Math.min(9, ...(e.q || []).filter(i => !i.done).map(i => i.t)); }
  // v11.5 보스는 얼굴을 보인다: 서 있거나 숨을 고르거나 도는 동안은 늘 앞모습. 위쪽의 나를 칠 때와 멀리 위로 걸어갈 때만 등이 보인다. 돌 때는 몸이 잠깐 접혔다 펴진다
  function bossSide(q, e, a, hot) {
    const t = now(), c = Math.cos(a), s = Math.sin(a), far = S.p && Math.hypot(S.p.x - e.x, S.p.y - e.y) > 210, fl = Math.abs(c) > .22 ? c < 0 : q.flip, bk = s < -.5 && (hot || (far && q.mv > .45 && q.vy < 0));
    if ((fl !== q.flip || bk !== q.back) && t - (q.tt == null ? -9 : q.tt) > (hot ? .12 : .4)) { q.flip = fl; q.back = bk; q.tt = t; } }
  const turnK = q => { const u = q.tt == null ? 1 : (now() - q.tt) / .2; return u >= 1 || u < 0 ? 1 : .32 + .68 * Math.sin(u * 1.571); };
  function bossPose(e, f, P) {
    const q = of(e), t = now(), run = moved(q, e); let c = null; const go = (cl, d = 0.6) => { q.act = { c: cl, t0: t, d }; };
    if (e.gen) { const nx = e.state === 'act' ? nextHit(e) : 9; if (q.nx != null && q.nx < 0.12 && nx > q.nx + 0.05) go(bossClip(e), Math.min(0.75, Math.max(0.35, nx < 5 ? nx * 0.9 : 0.75))); q.nx = nx; if (e.moveT > 0 && !(q.mt > 0)) go(bossClip(e), 0.6); q.mt = e.moveT; if (!q.act && nx < 0.6) c = wind(f, bossClip(e), 1 - nx / 0.6); }
    else { const pre = { windup: 1, ringPrep: 1, scythe: 1, raise: 1, slam: 1, fan: 1, pool: 1 }; if (e.state !== q.s && pre[q.s]) go(q.cl, 0.7); if (e.state !== q.s) { q.s = e.state; q.m = Math.max(0.05, e.timer); q.cl = bossClip(e); } if (e.state === 'shield') c = ['방패 밀치기', 1]; else if (pre[e.state]) c = wind(f, q.cl, 1 - e.timer / q.m); }
    if (q.act && t - q.act.t0 > q.act.d) q.act = null; if (e.moveT > 0 || e.state === 'dash') bossSide(q, e, Math.atan2(e.vy, e.vx), true); else if (e.state === 'windup' || e.state === 'shield') bossSide(q, e, e.aim, true); else if (e.state === 'act' && !(e.parry > 0)) { const L = S.slams.find(s => s.arc && !s.src); bossSide(q, e, L ? L.a : Math.atan2(S.p.y - e.y, S.p.x - e.x), !!(L || q.act || c)); } else if (!q.act) bossSide(q, e, Math.atan2(S.p.y - e.y, S.p.x - e.x), false);
    if (e.state === 'roar') c = wind(f, BOSS[e.stage || 1].b, 0.9); else if (e.groggy > 0) c = ['쓰러짐', 1]; else if (q.act) c = strike(f, q.act.c, t - q.act.t0, q.act.d); else if (!c && e.parry > 0) c = [BOSS[4].b, 1];
    if (!c && e.opening > 0) { const cl = q.cl || bossClip(e), h = (f.clips[cl] || {}).hit || 1; c = [cl, e.opening > 0.45 ? h + 3 : h + 5]; }   // 틈: 무기를 내린 채 숨을 고른다
    if (!c) c = run ? walk(q, 120, .9) : idle(q, 2); q.f = cellOf(f, c[0], c[1], q.back); return q;
  }
  function mobPose(e, f) {
    const q = of(e), t = now(), run = moved(q, e), cl = ENEMY[e.kind], C = CFG.enemies[e.kind] || {}; let c = null;
    if (e.state !== q.s) { if (q.s === 'windup' && e.state !== 'windup') q.act = { t0: t, d: e.kind === 'brute' ? 1 : e.kind === 'shooter' ? 0.55 : 0.7 }; q.s = e.state; }
    if (q.act && t - q.act.t0 > q.act.d) q.act = null;
    if (e.state === 'windup') { side(q, e.aim); c = wind(f, cl, 1 - e.timer / (C.windup || 1)); }
    else if (e.state === 'dash') { side(q, e.aim); const h = (f.clips[cl] || {}).hit || 1; c = [cl, h + 1 + (Math.floor(t * 10) & 1)]; }
    else if (q.act) c = strike(f, cl, t - q.act.t0, q.act.d);
    else { side(q, e.kind === 'eye' ? e.look || 0 : e.kind === 'shield' && e.aimF != null ? e.aimF : Math.atan2(S.p.y - e.y, S.p.x - e.x)); c = run ? e.kind === 'brute' ? walk(q, 72, .8) : walk(q, 66, 1.2) : idle(q); }
    q.f = cellOf(f, c[0], c[1], q.back); return q;
  }
  const SUM = { golem: ['golem', '내려찍기', 0.78], treant: ['treant', '뿌리 일격', 0.86], fortress: ['fortress', '내려찍기', 0.95], stag: ['stag', '돌진', 0.8], wraith: ['wraith', '처형', 0.82], wraith2: ['wraith', '처형', 0.7], wisp: ['wisp', '쏘기', 0.8], beast: ['beast', '물어뜯기', 0.85], skel: ['skel', '찌르기', 0.85], skelArcher: ['skelArcher', '쏘기', 0.85], skelBrute: ['skelBrute', '내려찍기', 0.85], bigwisp: ['king0', '땅 터뜨리기', 0.5], alpha: ['stag', '돌진', 0.62], griffin: ['griffin', '덮치기', 0.85], boar: ['boar', '돌진', 0.85], twin: ['golem', '내려찍기', 0.62], king: ['king0', '땅 터뜨리기', 0.7] };
  const NEC = { alpha: ['skelBrute', '내려찍기', 1.05], griffin: ['griffin', '덮치기', 0.85], boar: ['skelBrute', '내려찍기', 1.1], twin: ['wraith', '처형', 0.62] };
  const sumOf = s => (typeof isNecro === 'function' && PROG.job && isNecro() && NEC[s.kind]) || SUM[s.kind];
  function sumPose(s, f, D) {
    const q = of(s), run = S.p ? moved(q, s) : false, sw = Math.max(s.swing || 0, s.bite || 0), t = now(); let c; if (s.face != null) side(q, s.face);
    if (sw > (q.sw || 0) + 0.02 || (s.cd > (q.cd || 0) + 0.3 && D[0] !== 'golem')) q.act = { t0: t, d: 0.5 }; q.sw = sw; q.cd = s.cd; if (q.act && t - q.act.t0 > q.act.d) q.act = null;
    if (s.dash) { const h = (f.clips[D[1]] || {}).hit || 1; c = [D[1], h + 1]; } else if (q.act) c = strike(f, D[1], t - q.act.t0, q.act.d); else c = run ? walk(q, 72, /beast|stag|boar|griffin|alpha/.test(D[0]) ? 1.9 : D[2] >= .78 && s !== S.golem ? 1.4 : 1.1) : idle(q, D[2] > 0.8 && D[0].length > 5 ? 1.5 : 1);
    q.f = cellOf(f, c[0], c[1], q.back); return q;
  }
  return { SC, lit, load, hero, drop, stat, heroId, bodyOf, body, halo, cellOf, heroPose, bossPose, turnK, mobPose, sumPose, sumOf, of, ENEMY, SUM, M };
})();

// ---- 주인공 ----
const heroFig = () => { const h = typeof HELD !== 'undefined' && HELD.fig(); if (h) { FIG.lastHero = h; return h; } const f = FIG.hero(FIG.heroId()); if (f.ok) { FIG.lastHero = f; return f; } return FIG.lastHero || f; };   // 바뀌는 순간에는 앞 모습을 잠깐 더 쓴다
const _v11player = ART.player;
ART.player = function (g, p, K) {
  const f = p === S.p ? heroFig() : null; if (!f || !f.ok) return _v11player(g, p, K);
  const q = FIG.heroPose(p, f), y = p.y + p.size / 2 + 5 - (q.bob || 0), ga = g.globalAlpha; if (p.invuln > 0 && p.dodging > 0) g.globalAlpha = ga * 0.72;
  FIG.body(g, f, q.f, p.x, y, { s: bigK(), flip: q.flip, white: p.hurt > CFG.hurtInvuln - 0.09 }); g.globalAlpha = ga;
};
const _v11shatter = ART.shatter;
ART.shatter = function (g, p, t) { const f = heroFig(); if (!f.ok) return _v11shatter(g, p, t); const q = FIG.heroPose(p, f); FIG.body(g, f, q.f, p.x, p.y + p.size / 2 + 5, { flip: q.flip, white: t < 0.07 }); };
ART.clone = function (g, c, size) { const f = heroFig(), q = FIG.of(S.p); if (!f.ok || !q.f) return; g.globalAlpha *= 0.62; FIG.body(g, f, q.f, c.x, c.y + size / 2 + 5, { flip: q.flip, tint: 'rgba(24,18,46,0.82)' }); g.globalAlpha = 1; };

// ---- 적 ----
const BOSS_S = 1.5;   // v13.8 보스는 심연의 손에 밀리지 않게 크다
const figEnemy = e => e.kind === 'boss' ? FIG.load('b' + (e.stage || 1)) : e.kind === 'illusion' ? FIG.load('b' + ((e.mimic && e.mimic.stage) || 8)) : FIG.ENEMY[e.kind] ? FIG.load(e.kind) : null;
const _v11enemy = ART.enemy, figFoot = (e, P) => e.y + e.r * ((P && P.sy) || 1) + ((P && P.lift) || 0) * 0 + (e.kind === 'boss' || e.kind === 'illusion' ? 10 : 5);   // 발은 늘 그림자 위에
function hpBar(g, e, top, w) { if (e.hp < e.maxHp) { g.fillStyle = '#0a0809'; g.fillRect(e.x - w - 1, top - 1, w * 2 + 2, 5); g.fillStyle = '#9c2b2b'; g.fillRect(e.x - w, top, w * 2 * Math.max(0, e.hp) / e.maxHp, 3); g.fillStyle = 'rgba(255,190,160,0.35)'; g.fillRect(e.x - w, top, w * 2 * Math.max(0, e.hp) / e.maxHp, 1); } }
ART.enemy = function (g, e, P) {
  if (typeof BFX !== 'undefined') { if (e.kind === 'furnace') return BFX.furnaceSpr(g, e); if (e.kind === 'tomb') return BFX.tombSpr(g, { ...e, y: e.y - e.r }); }
  const f = figEnemy(e); if (!f || !f.ok) return _v11enemy(g, e, P);
  const boss = e.kind === 'boss' || e.kind === 'illusion', q = boss ? FIG.bossPose(e.kind === 'illusion' ? Object.assign(e, { stage: 8 }) : e, f, P) : FIG.mobPose(e, f), y = figFoot(e, P) - (e.hp > 0 && e.z || 0), s = boss ? BOSS_S : 1.05;
  const tint = e.kind === 'boss' && e.invuln > 0 && e.state !== 'roar' ? 'rgba(20,18,24,0.45)' : e.risen ? 'rgba(70,96,52,0.28)' : e.slow > 0 ? 'rgba(110,170,220,0.3)' : e.burn > 0 || e.onFire > 0 ? 'rgba(220,96,30,0.22)' : null;
  const tk = boss ? FIG.turnK(q) : 1; FIG.body(g, f, q.f, e.x, y, { flip: q.flip, s, white: e.flash > 0, tint, sx: tk < 1 ? tk : 0, sy: 1 });
  if (!boss) hpBar(g, e, y + q.f[5] * FIG.SC * s - 8, 16);
};
// ---- 소환수 ----
const _v11summon = ART.summon;
ART.summon = function (g, s, taunt) {
  const D = FIG.sumOf(s), f = D && FIG.load(D[0]); if (!f || !f.ok) return _v11summon(g, s, taunt);
  const q = FIG.sumPose(s, f, D), R = s.kind in SUMMON.kinds ? SUMMON.kinds[s.kind].R * (s.big || 1) + 1 : SUMMON.guard[s.kind] ? SUMMON.guard[s.kind].R : 16, y = s.y + R + 3, k = D[2] * (s.big || 1) * (s.giant > 0 ? 1.45 : 1), ga = g.globalAlpha, fl = SUMMON.kinds[s.kind] && SUMMON.kinds[s.kind].hover ? Math.sin((S && S.t || 0) * 3 + q.ph) * 3 - 6 : 0;
  if (taunt) { g.strokeStyle = 'rgba(255,200,120,0.5)'; g.lineWidth = 2; g.beginPath(); g.ellipse(s.x, y - 3, 34, 15, 0, 0, 7); g.stroke(); }
  if (s.life != null && s.life < 3) g.globalAlpha = ga * (0.45 + 0.55 * s.life / 3); FIG.body(g, f, q.f, s.x, y + fl, { flip: q.flip, s: k }); g.globalAlpha = ga; q.k = k; q.gy = y + fl   /* 그린 높이. q.y(걸음 재는 자리)와 섞으면 매 장면 걷는 줄 알고 떤다 */;
  if (s.hp < s.maxHp) { const w = SUMMON.guard[s.kind] ? 17 : 10, top = y + fl + q.f[5] * FIG.SC * k - 7; g.fillStyle = '#0a0809'; g.fillRect(s.x - w - 1, top - 1, w * 2 + 2, 5); g.fillStyle = '#7f9a8c'; g.fillRect(s.x - w, top, w * 2 * Math.max(0, s.hp) / s.maxHp, 3); }
  if (s.named && (PROG.trueName || {}).summoner) { g.font = '9px "Nanum Myeongjo", serif'; g.textAlign = 'center'; const ny = y + q.f[5] * FIG.SC * k - 12; g.fillStyle = '#000'; g.fillText(PROG.trueName.summoner, s.x + 1, ny + 1); g.fillStyle = '#d8c48a'; g.fillText(PROG.trueName.summoner, s.x, ny); }
};
const _v11king = ART.king;
ART.king = function (g, K) { const f = FIG.load('king0'); if (!f.ok) return _v11king(g, K); const q = FIG.of(K); q.f = FIG.cellOf(f, K.cd > 0.55 ? '땅 터뜨리기' : 'i', K.cd > 0.55 ? 4 : Math.floor(S.t * 2) % 6, false); g.globalAlpha = 0.85; FIG.body(g, f, q.f, K.x, K.y + 44, { s: 0.7 }); g.globalAlpha = 1; };

// ---- 어둠 위에 얹는 빛과 아우라 ----
const _v11rim = ART.rim;
ART.rim = function (g, e, P) {
  if (e.kind === 'furnace' || e.kind === 'tomb') return; const f = figEnemy(e); if (!f || !f.ok) return _v11rim(g, e, P); const q = FIG.of(e); if (!q.f) return; const boss = e.kind === 'boss' || e.kind === 'illusion';
  const k = (boss ? (e.phase >= 2 ? 1.25 : 0.95) : 0.75) * (P.slump ? 0.45 : 1) + (P.glow || 0) * (boss ? 0.7 : 0.9);   // 치기 직전에 기운이 솟고, 틈에는 사그라든다
  FIG.halo(g, f, q.f, e.x, figFoot(e, P) - (e.hp > 0 && e.z || 0), { flip: q.flip, s: boss ? BOSS_S : 1.05, fine: boss, k: k * (e.kind === 'boss' ? bossAlpha(e) : 1), ph: q.ph });
};
function figGlow(g) {   // 주인공·소환수·쓰러지는 적
  if (!S.finish && S.p && !(S.stealth > 0)) { const f = heroFig(), p = S.p, q = FIG.of(p); if (f.ok && q.f && !(S.over === 'dead' && S.endT > 0.6)) { const lift = p.leap ? 30 * Math.sin(Math.PI * Math.min(1, p.leap.t / p.leap.max || 0)) : q.bob || 0; standT(p.x, p.y, p.size / 2 + lift); FIG.halo(g, f, q.f, p.x, p.y + p.size / 2 + 5, { s: bigK(), flip: q.flip, fine: true, k: 0.85 + (p.casting > 0 ? 0.9 * (1 - p.casting / p.castMax) : 0) + (p.empower ? 0.4 : 0) }); } }
  if (!S.colossus && !S.march) for (const s of [S.golem, ...(S.summons || [])]) { if (!s) continue; const D = FIG.sumOf(s), f = D && FIG.load(D[0]), q = FIG.of(s); if (!f || !f.ok || !q.f || q.gy == null) continue; const R = s === S.golem ? guardR(s) : SUMMON.kinds[s.kind].R * (s.big || 1) + 1; standT(s.x, s.y, R); FIG.halo(g, f, q.f, s.x, q.gy, { flip: q.flip, s: q.k, k: 0.7, ph: q.ph }); }
}
// ---- 쓰러지는 몸: 무릎이 꺾이고 재가 되어 사라진다 ----
const _v11death = deathParts;
deathParts = function (e) { const f = figEnemy(e), q = FIG.of(e); if (f && f.ok && f.d.frames['쓰러짐']) (S.fallen = S.fallen || []).push({ x: e.x, y: e.y, t: 0, f, flip: q.flip, back: q.back, boss: e.kind === 'boss' }); _v11death(e); };
function drawFallen(list) {
  if (!S.fallen) return; const t = S.t; S.fallen = S.fallen.filter(o => { o.t0 = o.t0 == null ? t : o.t0; o.t = t - o.t0; return o.t < (o.boss ? 9 : 1.5) && t >= o.t0; });
  for (const o of S.fallen) list.push({ y: o.y - 1, f: () => { standT(o.x, o.y, 0); const d = o.boss ? 0.42 : 0.13, i = Math.min(4, Math.floor(o.t / d)), end = o.boss ? 7 : 0.8; g.globalAlpha = Math.max(0, Math.min(1, 1 - (o.t - end) / (o.boss ? 2 : 0.7))); FIG.body(g, o.f, FIG.cellOf(o.f, '쓰러짐', i, o.back), o.x, o.y + (o.boss ? 14 : 8), { flip: o.flip, s: o.boss ? BOSS_S : 1.05, white: o.t < 0.06 }); g.globalAlpha = 1; } });
}
// ---- 미리 읽기: 지금 직업, 이 단계의 몬스터와 보스 ----
// 마법은 지팡이(낫) 끝에서 나간다: 판정은 그대로 두고, 그림만 끝에서 출발해 제 길로 합쳐진다
function figTip(g, b) {
  if (b.tip === undefined) { const p = S.p, f = heroFig(), q = FIG.of(p), j = FIG.bodyOf(f.id || FIG.heroId()); b.tip = 0; if ((j === 'mage' || j === 'summoner') && f.ok && q.f && q.f[12] != null && Math.hypot(b.x - p.x, b.y - p.y) < 34) b.tip = [p.x + q.f[12] * FIG.SC * (q.flip ? -1 : 1) - b.x, q.f[13] * FIG.SC + p.size / 2 + 5 + (p.y - b.y) * VIEW.K, S.t]; }
  if (b.tip) { const k = 1 - (S.t - b.tip[2]) / 0.17; if (k > 0) g.translate(b.tip[0] * k * k, b.tip[1] * k * k); }
}
function figPreload() {
  if (!PROG.job) { for (const j in JOBS) FIG.load(j); return; }
  const me = FIG.heroId(); FIG.hero(me); FIG.drop(new Set([me, me.replace(/[45]$/, ''), FIG.bodyOf(me), 'b' + (S.mode === 'dungeon' ? S.stage : 0), FIG.lastHero && FIG.lastHero.id])); if (PROG.job === 'summoner') { for (const s of S.golem ? [S.golem] : []) FIG.load(FIG.sumOf(s)[0]); for (const k of isNecro() ? ['wraith', 'skel', 'skelArcher', 'skelBrute'] : ['wisp', 'beast', 'griffin', 'boar', 'king0', 'stag', 'golem']) FIG.load(k); }
  if (S.mode === 'dungeon' && S.stage) { for (const k in FIG.ENEMY) FIG.load(k); FIG.load('b' + S.stage); }
}
const _v11reset = reset; reset = function (...a) { const r = _v11reset(...a); S.fallen = []; for (const n of ['chains', 'scars', 'stuck', 'puffs', 'chunks', 'spouts', 'cuts', 'airs', 'winds']) S[n] = []; if (typeof DUN !== 'undefined') DUN.keep(); figPreload(); return r; };
const _v11room = enterRoom; enterRoom = function (i) { const r = _v11room(i); S.fallen = []; for (const n of ['chains', 'scars', 'stuck', 'puffs', 'chunks', 'spouts', 'cuts', 'airs', 'winds']) S[n] = []; if (typeof BFX !== 'undefined' && S.enemies.some(e => e.kind === 'boss')) BFX.prep(); figPreload(); return r; };

// ---- 장비 창·사원에 서 있는 내 모습: 직업·이명 그대로 숨 쉰다 ----
function figPortrait(cv, id) {
  let f = FIG.hero(id || FIG.heroId()); const g = cv.getContext('2d'); let n = 0, sc = [1, 1];   // sc: 긴 몸(tall.js)에 맞춰 아우라도 늘린다
  // 아우라는 검은 바탕에 더하는 그림이라, 밝기를 투명도로 바꿔 창 바탕 위에 얹는다
  const hc = document.createElement('canvas'), hg = hc.getContext('2d', { willReadFrequently: true }); hc.width = cv.width / 2; hc.height = cv.height / 2;
  const glow = (f, c, k, W, H) => { const w = hc.width, h = hc.height; hg.globalCompositeOperation = 'source-over'; hg.fillStyle = '#000'; hg.fillRect(0, 0, w, h); hg.save(); hg.scale(k / 2, k / 2); hg.translate(W / 2 / k, (H - 14) / k); hg.scale(sc[0], sc[1]); FIG.halo(hg, f, c, 0, 0, { k: 1.1, fine: true }); hg.restore(); const im = hg.getImageData(0, 0, w, h), d = im.data; for (let i = 0; i < d.length; i += 4) { const m = Math.max(d[i], d[i + 1], d[i + 2]); if (m) { const q = 255 / m; d[i] *= q; d[i + 1] *= q; d[i + 2] *= q; } d[i + 3] = m; } hg.putImageData(im, 0, 0); };
  const tick = () => { if (!cv.isConnected && n > 3) return; n++; if (!f.ok || n % 8 === 0) f = FIG.hero(id || FIG.heroId());
    if (f.ok) { const t = performance.now() / 1000, c = FIG.cellOf(f, 'i', Math.floor(t * 2) % 6, false), W = cv.width, H = cv.height; g.clearRect(0, 0, W, H); const k = Math.min(3, Math.max(1, Math.floor(Math.min(H / 160, W / 150)))) / FIG.SC, base = c; g.imageSmoothingEnabled = false;
      const q = typeof TALL !== 'undefined' && TALL(f.id || id || FIG.heroId(), Math.floor(t * 2) % 6, !id && typeof HELD !== 'undefined' ? HELD.now() : null), m = k * FIG.SC; sc = q ? [q.z, (q.y - q.top) / -base[5]] : [1, 1];
      const save = S.t; S.t = t; g.save(); g.scale(k, k); glow(f, base, k, W, H); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(hc, 0, 0, W, H); g.restore(); g.imageSmoothingEnabled = false; if (q) { g.setTransform(m, 0, 0, m, Math.round(W / 2), H - 14); g.drawImage(q.c, -q.x, -q.y); } else FIG.body(g, f, base, W / 2 / k, (H - 14) / k, { raw: true }); g.restore(); S.t = save; }
    setTimeout(() => requestAnimationFrame(tick), 90); };
  tick();
}

// ---- 합신·장송 행진·묘비·토템: 옛 네모 그림을 같은 몸으로 ----
ART.colossus = function (g, C) { const nec = isNecro(), f = FIG.load(nec ? 'wraith' : 'king0'), q = FIG.of(C); if (!f.ok) return; const c = FIG.cellOf(f, ...(C.swing > 0 ? [nec ? '처형' : '땅 터뜨리기', 3] : ['i', Math.floor(S.t * 3) % 6]), false), s = 1.25 + C.R / 60, flip = Math.cos(C.face || 0) < 0, a = Math.min(1, C.t * 2); ART.shadow(g, C.x, C.y + C.R * .7, C.R * 1.2); FIG.body(g, f, c, C.x, C.y + C.R + 6, { s, flip, alpha: .94 * a }); FIG.halo(g, f, c, C.x, C.y + C.R + 6, { s, flip, k: 1.5 * a }); g.fillStyle = '#0a0809'; g.fillRect(C.x - 26, C.y + C.R + 14, 52, 5); g.fillStyle = nec ? '#5fc8b8' : '#e8c070'; g.fillRect(C.x - 25, C.y + C.R + 15, 50 * Math.max(0, C.t) / SUMMON.hapsinT, 3); };
ART.marchRank = function (g, r) { const k = Math.min(1, r.t / .4), fs = ['skel', 'skelArcher', 'skelBrute'].map(n => FIG.load(n)), L = []; for (let i = 0; i < r.w; i++) { const o = (i - (r.w - 1) / 2) * 28; L.push([r.x + r.nx * o, r.y + r.ny * o, i]); } L.sort((a, b) => a[1] - b[1]); for (const [x, y, i] of L) { const f = fs[(i * 7 + (r.w | 0)) % 3]; if (!f.ok) continue; const c = FIG.cellOf(f, 'w', Math.floor(S.t * 14 + i * 3) % 8, Math.sin(r.a) < -.34), flip = Math.cos(r.a) < 0; FIG.body(g, f, c, x, y + 9, { flip, alpha: .88 * k }); FIG.halo(g, f, c, x, y + 9, { flip, k: 1.3 * k }); } };
ART.tomb = function (g, t, left) { const k = Math.max(0, Math.min(1, 1 - (left || 0) / 5)), c = DUN.grave(1), s = .72; ART.shadow(g, t.x, t.y + 10, 16); g.drawImage(c, t.x - 26 * s, t.y + 14 - 62 * s, 52 * s, 62 * s); g.globalAlpha = .4 + .6 * k; for (const x of [-15, 15]) DUN.drawFlame(g, t.x + x, t.y + 12, .24 + .16 * k, S.t, x + 20, 'green'); g.globalAlpha = 1; };
const totemS = (id, col) => DUN.memo('tt' + id, () => DUN.sculpt(34, 62, B => { const M = DUN.M; B.cap(17, 60, 17, 14, 4.6, 3.8, M.wood, 0).cap(17, 44, 17, 47, 5.6, 5.6, M.rust, 2).ell(17, 17, 9, 11, M.bone, 6, 7).ell(13, 16, 2.6, 3, M.black, 15, 1).ell(21, 16, 2.6, 3, M.black, 15, 1); for (const q of [-1, 1]) B.cap(17 + q * 7, 10, 17 + q * 14, 2, 2.4, .8, M.bone, 5).cap(17 + q * 4, 30, 17 + q * 9, 42, 1.4, .6, M.red, 5); for (const x of [13, 21]) for (let y = 15; y < 18; y++) B.glow(x, y, col); for (let y = 33; y < 56; y += 5) { B.glow(16, y, col); B.glow(18, y + 2, col); } }));
ART.totem = function (g, t) { const E = ELEMENTS[t.els[0]], c = totemS(t.els[0], E.color); g.globalAlpha = .4; g.strokeStyle = E.color; g.lineWidth = 1.5; g.setLineDash([3, 6, 9, 6]); g.lineDashOffset = -S.t * 14; g.save(); g.translate(t.x, t.y + 12); g.scale(1, VIEW.K); g.beginPath(); g.arc(0, 0, t.r, 0, 7); g.stroke(); g.restore(); g.setLineDash([]); g.globalAlpha = 1; ART.shadow(g, t.x, t.y + 12, 10); g.drawImage(c, t.x - 12.8, t.y + 14 - 46.5, 25.5, 46.5); };
ART.rise = function (g, r) { const k = 1 - r.t / r.max, h = Math.sin(Math.min(1, k * 1.5) * Math.PI) * 26; g.globalAlpha = 1 - k * .5; for (const [x, s, f] of [[-9, 1, 1], [7, .8, -1]]) { const c = DUN.memo('rh' + f, () => DUN.sculpt(26, 44, B => { const M = DUN.M; B.cap(13, 43, 13 + f, 20, 2.6, 2, M.bone, 0).cap(16, 43, 16 + f, 21, 1.6, 1.4, M.bone, 0).ell(14 + f, 17, 4.4, 4, M.bone, 2); for (const [a, b] of [[-7, 7], [-3, 3], [1, 1], [5, 4]]) B.cap(14 + f + a * .5, 15, 14 + f + a, 6 + b, 1.3, .9, M.bone, 3); })), hh = h * s; if (hh > 1) g.drawImage(c, 0, 0, 26, 44 * Math.min(1, hh / 30), r.x + x - 10, r.y - hh, 20, hh); } g.globalAlpha = 1; };
