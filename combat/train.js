// v14.1 연습장: 마을 오른쪽 아래에서 들어간다. 진짜 기술과 궁극기를 허수아비에게 써 보고 피해를 숫자로 본다
// 던전 방(0단계)처럼 돌지만 적·경험치·떨구는 것은 없다. 죽지 않고, 가방과 상점 물건도 그대로다
const TRAIN = { sway: 0.5, rest: 4, ultCd: 3, pray: 8, heal: 0.12, hp: 1e8 };   // 흔들림 사이 최소 시간, 합계를 새로 세기까지, 궁극기 대기, 진명의 힘이 차는 시간(초), 초당 회복
(() => {
  const MAP0 = ['####T####G#####T####', '#..................#', '#..................#', '#..P............P..#', '#..................#', '#..................#', '#..................#', '#..................#', '#..................#', '#..P............P..#', '#..................#', '#..................#', '####################'];
  const hide = (o, v) => Object.defineProperty(o, 0, { value: v, enumerable: false });   // 던전 고르는 창에는 나오지 않는다
  hide(STAGE_INFO, { name: '연습장', dark: 0.04 }); hide(DUNGEONS, [{ map: MAP0, rest: true }]);
  CFG.enemies.dummy = { hp: TRAIN.hp, r: 20, speed: 0, damage: 0 };
  PROP_AI.dummy = () => {};
  const on = () => S && S.train;
  const _stage = stageEnter; stageEnter = function (R) { _stage(R); S.train = S.stage === 0; if (!S.train) return;
    const e = spawnEnemy('dummy', W / 2, H / 2 + 6, 0); e.hp = e.maxHp = TRAIN.hp; e.state = 'move'; e.noLoot = true; e.hx = e.x; e.hy = e.y; S.dummy = e;
    S.dmg = { clock: 0, sum: 0, top: 0, from: 0, last: -99, n: 0, list: [], hit: 0, sw: -99, side: 1 };
    for (const s of spots) if (s.id === 'gate') { s.name = '야영지로'; s.act = '나가기'; s.fog = false; } };
  const _reset = reset; reset = function (mode, ...a) { const was = on(), r = _reset(mode, ...a);
    if (was && S.mode === 'town') { const q = spots.find(s => s.id === 'yard'); if (q) { S.p.x = q.x; S.p.y = q.y + TILE * 1.1; S.p.face = Math.PI / 2; updateCam(0); } } return r; };
  const _use = useSpot; useSpot = function () { const s = nearSpot(); if (!s) return;
    if (s.id === 'yard') { if (!PROG.job) return openCreate(); SND.play('door'); return reset('dungeon', 0); }
    if (on() && s.id === 'gate') { SND.play('door'); return reset('town'); } _use(); };
  // ---- 맞기: 넉백 없이 제자리, 피해만 센다 ----
  const _dmg = damage; damage = function (e, dmg, dir, kb) { if (e.kind !== 'dummy') return _dmg(e, dmg, dir, kb); const h = e.hp; _dmg(e, dmg, dir, 0); e.x = e.hx; e.y = e.hy; const q = h - e.hp, D = S.dmg; if (q > 0) { D.hit += q; bump(dir); } };
  function bump(dir) { const D = S.dmg; if (D.clock - D.sw < TRAIN.sway) return; D.sw = D.clock; const c = Math.cos(dir || 0); D.side = Math.abs(c) < 0.15 ? -D.side : Math.sign(c); }   // 연달아 맞아도 0.5초에 한 번만
  const _upd = update; update = function (dt) { _upd(dt); if (!on() || S.paused || S.dead) return; const D = S.dmg, e = S.dummy, p = S.p; D.clock += dt; e.x = e.hx; e.y = e.hy; e.vx = e.vy = 0;
    const all = e.maxHp - e.hp, dot = all - D.hit; if (all > 0) { if (D.clock - D.last > TRAIN.rest) { D.sum = D.top = 0; D.from = D.clock; }
      D.sum += all; D.last = D.clock; if (D.hit > 0) { D.top = Math.max(D.top, D.hit); note(D.hit, false); } if (dot > 0.05) { note(dot, true); bump(D.side); } }
    e.hp = e.maxHp; D.hit = 0; for (const q of D.list) q.t += dt; D.list = D.list.filter(q => q.t < 0.9);
    if (S.ultCd > TRAIN.ultCd) S.ultCd = TRAIN.ultCd; p.hp = Math.min(p.maxHp, p.hp + p.maxHp * TRAIN.heal * dt);
    if (truthKey()) { const u = S.truth; if (u && !(u.t > 0) && u.pray < TRUTH.full) { u.hitT = Math.max(u.hitT || 0, S.t - 1); u.pray = Math.min(TRUTH.full, u.pray + TRUTH.full / TRAIN.pray * dt); } } };
  function note(v, dot) { const D = S.dmg; D.n++; if (D.list.length > 22) D.list.shift(); D.list.push({ v: Math.max(1, Math.round(v)), dot, t: 0, x: [0, -30, 30, -15, 15][D.n % 5], big: !dot && v >= D.top * 0.9 }); }
  // ---- 그리기 ----
  const swing = () => { const D = S.dmg, t = D.clock - D.sw; return t > 0.5 || t < 0 ? 0 : D.side * 0.38 * Math.sin(t * 20) * Math.exp(-t * 5.5); };   // 툭 밀렸다가 되돌아오며 금세 선다
  const _en = ART.enemy; ART.enemy = function (g, e, P) { if (e.kind !== 'dummy') return _en(g, e, P); PIX.drawDummy(g, e.x, e.y + e.r, swing(), e.flash > 0); };
  const _grade = ART.grade; ART.grade = function (g, w, h, col) { if (!on()) return _grade(g, w, h, col); g.globalCompositeOperation = 'multiply'; g.fillStyle = '#fbf2e2'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; };   // 연습장은 낮처럼 밝다: 가장자리도 어둡게 하지 않는다
  function digits(g, s, x, y, z, pal) { s = String(s); x -= (s.length * 6 - 1) * z / 2 + z; for (const c of s) { HUD.num(g, c, x, y, z, pal, 'left'); x += 6 * z; } }   // 숫자 하나씩(수마다 그림을 만들지 않게)
  const _hud = drawHud; drawHud = function () { if (!on()) return _hud(); const D = S.dmg, e = S.dummy, X = scrX(e.x), Y = Math.max(96, scrY(e.y) - 100 * cam.z); screenT();
    for (const q of D.list) { const k = q.t / 0.9, up = 36 * (1 - (1 - k) ** 2); g.globalAlpha = k > 0.6 ? (1 - k) / 0.4 : 1; if (q.dot) digits(g, q.v, X + q.x * 0.6 + 44, Y + 34 - up * 0.6, 2, 'dim'); else digits(g, q.v, X + q.x, Y - up, q.big ? 4 : 3, q.big ? 'gold' : 'white'); } g.globalAlpha = 1;
    { const b = pauseBtn(); g.fillStyle = 'rgba(8,7,8,0.5)'; g.fillRect(b.x - 72, b.y - 11, 52, 24); }   // 밝은 바닥 위에서도 글자가 읽히게
    _hud(); screenT(); const sec = Math.max(1, Math.min(D.clock, D.last) - D.from), cols = [['합계', D.sum], ['초당', D.sum / sec], ['가장 센 한 번', D.top]], w = 88, x0 = vw / 2 - w * 1.5 + 30;
    g.fillStyle = 'rgba(8,7,8,0.5)'; g.fillRect(x0 - 2, 6, w * 3 + 4, 42); g.textAlign = 'center'; g.textBaseline = 'middle'; cols.forEach(([t, v], i) => { const x = x0 + w * (i + 0.5); g.font = '12px ' + FONT; g.fillStyle = '#050404'; g.fillText(t, x + 1, 17); g.fillStyle = 'rgba(220,214,200,0.78)'; g.fillText(t, x, 16); digits(g, Math.round(v), x, 35, 2, i === 1 ? 'gold' : 'white'); }); g.textBaseline = 'alphabetic'; };
})();
