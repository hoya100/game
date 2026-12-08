// 전투 시제품 1단계: 동굴 방 1개, 이동, 회피(무적·스태미너), 저스트 회피(시간 느려짐), 적 2종, 궁극기 쿨다운.
'use strict';
const cv = document.getElementById('c'), g = cv.getContext('2d');
const W = ROOM_W * TILE, H = ROOM_H * TILE;
let scale = 1, ox = 0, oy = 0, vw = 0, vh = 0, dpr = 1;
function resize() {
  dpr = Math.min(2, devicePixelRatio || 1); vw = innerWidth; vh = innerHeight;
  cv.width = vw * dpr; cv.height = vh * dpr;
  scale = Math.min(vw / W, vh / H); ox = (vw - W * scale) / 2; oy = (vh - H * scale) / 2;
}
addEventListener('resize', resize); resize();

const solid = (tx, ty) => { const r = ROOM_MAP[ty]; if (!r) return true; const c = r[tx]; return c === undefined || c === '#' || c === 'T' || c === 'P'; };
const hitsWall = (x, y, hw) => solid(Math.floor((x - hw) / TILE), Math.floor((y - hw) / TILE)) || solid(Math.floor((x + hw) / TILE), Math.floor((y - hw) / TILE)) ||
  solid(Math.floor((x - hw) / TILE), Math.floor((y + hw) / TILE)) || solid(Math.floor((x + hw) / TILE), Math.floor((y + hw) / TILE));
function moveBody(o, dx, dy, hw) {   // 축별 이동, 벽에 막히면 그 축만 멈춤. 막혔는지 반환
  let blocked = false;
  if (!hitsWall(o.x + dx, o.y, hw)) o.x += dx; else blocked = true;
  if (!hitsWall(o.x, o.y + dy, hw)) o.y += dy; else blocked = true;
  return blocked;
}
const torches = [];
ROOM_MAP.forEach((row, y) => [...row].forEach((c, x) => { if (c === 'T') torches.push({ x: x * TILE + TILE / 2, y: y * TILE + TILE / 2 + 6 }); }));

// ---------------- 상태 ----------------
let S;
function reset() {
  const P = CFG.player;
  S = {
    t: 0, timeScale: 1, slowLeft: 0, wave: 0, dead: false, hitstop: 0, shake: 0, edge: null, ultPulse: 0,
    p: { x: W / 2, y: H - TILE * 2.5, size: P.size, hp: P.hp, face: -Math.PI / 2, stamina: CFG.dodge.staminaMax,
         dodgeCd: 0, dodging: 0, dodgeAge: 9, dodgeDir: 0, justUsed: false, invuln: 0, hurt: 0, atkCd: 0, empower: false, casting: 0 },
    ultCd: CFG.ult.cooldown,
    enemies: [], shots: [], fx: [], texts: [], trails: [],
    stats: { just: 0, dodges: 0, kills: 0, hits: 0, ults: 0 },
  };
  nextWave();
}
function nextWave() {
  const list = CFG.waves[Math.min(S.wave, CFG.waves.length - 1)]; S.wave++;
  list.forEach((kind, i) => {
    let x, y, n = 0;
    do { x = TILE * (2 + Math.random() * (ROOM_W - 4)); y = TILE * (2 + Math.random() * (ROOM_H - 4)); n++; }
    while ((hitsWall(x, y, 20) || Math.hypot(x - S.p.x, y - S.p.y) < 280) && n < 80);
    const c = CFG.enemies[kind];
    S.enemies.push({ kind, x, y, r: c.r, hp: c.hp, maxHp: c.hp, state: 'spawn', timer: 0.7 + i * 0.25, aim: 0, vx: 0, vy: 0, flash: 0, strafe: Math.random() < 0.5 ? 1 : -1, hitDone: false });
  });
}

// ---------------- 입력 ----------------
const keys = {}, stick = { id: null, sx: 0, sy: 0, dx: 0, dy: 0 };
addEventListener('keydown', e => {
  keys[e.code] = true;
  if (e.code === 'Space' || e.code === 'KeyK') press('dodge');
  if (e.code === 'KeyJ') press('attack');
  if (e.code === 'KeyL') press('ult');
  if (S.dead && e.code === 'Enter') reset();
});
addEventListener('keyup', e => { keys[e.code] = false; });
function buttons() {   // 화면 좌표(CSS px)
  const r = Math.max(34, Math.min(vw, vh) * 0.1);
  return [
    { id: 'attack', x: vw - r * 1.5, y: vh - r * 1.5, r: r * 1.1, label: '공격' },
    { id: 'dodge', x: vw - r * 4.0, y: vh - r * 1.2, r: r * 0.95, label: '회피' },
    { id: 'ult', x: vw - r * 1.6, y: vh - r * 4.1, r: r * 0.95, label: '궁극기' },
  ];
}
cv.addEventListener('pointerdown', e => {
  e.preventDefault();
  if (S.dead) { reset(); return; }
  const b = buttons().find(b => Math.hypot(e.clientX - b.x, e.clientY - b.y) < b.r * 1.15);
  if (b) { press(b.id); return; }
  if (e.clientX < vw * 0.5 && stick.id === null) { stick.id = e.pointerId; stick.sx = e.clientX; stick.sy = e.clientY; stick.dx = stick.dy = 0; }
});
cv.addEventListener('pointermove', e => {
  if (e.pointerId !== stick.id) return;
  let dx = e.clientX - stick.sx, dy = e.clientY - stick.sy; const m = Math.hypot(dx, dy), max = 50;
  if (m > max) { dx *= max / m; dy *= max / m; }
  stick.dx = dx / max; stick.dy = dy / max;
});
const endStick = e => { if (e.pointerId === stick.id) { stick.id = null; stick.dx = stick.dy = 0; } };
cv.addEventListener('pointerup', endStick); cv.addEventListener('pointercancel', endStick);
function moveInput() {
  let x = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
  let y = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
  if (!x && !y) { x = stick.dx; y = stick.dy; if (Math.hypot(x, y) < 0.2) x = y = 0; }
  const m = Math.hypot(x, y); return m > 1 ? { x: x / m, y: y / m } : { x, y };
}

// ---------------- 행동 ----------------
function press(id) {
  if (!S || S.dead) return;
  const p = S.p;
  if (id === 'dodge') {
    if (p.dodgeCd > 0 || p.stamina < 1 || p.casting > 0) return;
    const m = moveInput();
    p.dodgeDir = (m.x || m.y) ? Math.atan2(m.y, m.x) : p.face;
    p.stamina -= 1; p.dodgeCd = CFG.dodge.cooldown; p.dodging = CFG.dodge.time; p.invuln = CFG.dodge.iframe;
    p.dodgeAge = 0; p.justUsed = false; S.stats.dodges++;
    if (threatSoon(CFG.just.window)) justDodge();
  } else if (id === 'attack') {
    if (p.atkCd > 0 || p.casting > 0) return;
    p.atkCd = CFG.attack.cooldown;
    const tgt = nearest(CFG.attack.range + 60); if (tgt) p.face = Math.atan2(tgt.y - p.y, tgt.x - p.x);
    const power = p.empower; p.empower = false;
    const dmg = CFG.attack.damage * (power ? CFG.just.nextHit : 1);
    S.fx.push({ type: 'slash', x: p.x, y: p.y, dir: p.face, t: 0.15, max: 0.15, power });
    let hit = false;
    for (const e of S.enemies) {
      if (e.state === 'spawn') continue;
      const d = Math.hypot(e.x - p.x, e.y - p.y), a = Math.abs(angDiff(Math.atan2(e.y - p.y, e.x - p.x), p.face));
      if (d < CFG.attack.range + e.r && (a < CFG.attack.arc / 2 || d < e.r + p.size / 2 + 4)) { damage(e, dmg, p.face, power ? 1.8 : 1); hit = true; }
    }
    if (hit) { S.hitstop = CFG.feel.hitStop * (power ? 1.6 : 1); S.shake = Math.max(S.shake, CFG.feel.shakeHit * (power ? 1.8 : 1)); }
  } else if (id === 'ult') {
    if (S.ultCd > 0 || p.casting > 0) return;
    S.ultCd = CFG.ult.cooldown; p.casting = CFG.ult.cast; S.stats.ults++;
  }
}
function justDodge() {
  const p = S.p; if (p.justUsed) return;
  p.justUsed = true; S.stats.just++;
  S.slowLeft = CFG.just.slowTime; p.empower = true;
  S.ultCd = Math.max(0, S.ultCd - CFG.just.ultCut);
  p.invuln = Math.max(p.invuln, CFG.dodge.iframe + 0.1);
  // 글자 대신: 주인공에서 퍼지는 고리 + 화면 가장자리 금빛 + 궁극기 버튼 반짝임
  S.fx.push({ type: 'ring', x: p.x, y: p.y, t: 0.45, max: 0.45 });
  S.edge = { kind: 'just', t: 0.45, max: 0.45 }; S.ultPulse = 0.6;
}
// 회피를 누른 순간, win초 안에 맞을 공격이 있었나 (가만히 있었다고 가정하고 예측)
function threatSoon(win) {
  const p = S.p, rad = p.size / 2 + 6, step = 1 / 120;
  const hitPath = (x, y, vx, vy, r, delay) => {
    for (let t = delay; t <= win + 1e-6; t += step) if (Math.hypot(x + vx * (t - delay) - p.x, y + vy * (t - delay) - p.y) < r + rad) return true;
    return false;
  };
  for (const b of S.shots) if (hitPath(b.x, b.y, b.vx, b.vy, b.r, 0)) return true;
  for (const e of S.enemies) {
    const c = CFG.enemies[e.kind];
    if (e.kind === 'charger' && e.state === 'dash' && !e.hitDone && hitPath(e.x, e.y, e.vx, e.vy, e.r, 0)) return true;
    if (e.state === 'windup' && e.timer <= win) {
      const sp = e.kind === 'charger' ? c.dash : c.shot, r = e.kind === 'charger' ? e.r : 7;
      if (hitPath(e.x, e.y, Math.cos(e.aim) * sp, Math.sin(e.aim) * sp, r, e.timer)) return true;
    }
  }
  return false;
}
function nearest(maxD) {
  let best = null, bd = maxD;
  for (const e of S.enemies) { const d = Math.hypot(e.x - S.p.x, e.y - S.p.y); if (d < bd && e.state !== 'spawn') { bd = d; best = e; } }
  return best;
}
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
function damage(e, dmg, dir, kb = 1) {
  e.hp -= dmg; e.flash = 0.1;
  for (let i = 0, k = CFG.feel.knock * kb; i < 4; i++) moveBody(e, Math.cos(dir) * k / 4, Math.sin(dir) * k / 4, e.r * 0.7);
  if (e.state === 'windup' && kb > 1) { e.state = 'move'; e.timer = 0.6; }   // 강한 공격은 예고 끊기
  S.fx.push({ type: 'spark', x: e.x, y: e.y, dir, t: 0.2, max: 0.2 });
}
// 공격이 주인공에 닿았을 때. 반환 true = 공격이 소모됨
function hitPlayer(dmg, dir) {
  const p = S.p;
  if (p.invuln > 0) {
    if (p.dodging > 0 || p.dodgeAge < CFG.just.window + CFG.dodge.time) { if (p.dodgeAge <= CFG.just.window) justDodge(); }
    return false;
  }
  if (p.hurt > 0) return false;
  p.hp -= dmg; p.hurt = CFG.hurtInvuln; S.stats.hits++;
  moveBody(p, Math.cos(dir) * 24, Math.sin(dir) * 24, p.size / 2);
  S.edge = { kind: 'hurt', t: 0.4, max: 0.4 }; S.hitstop = CFG.feel.hurtStop; S.shake = CFG.feel.shakeHurt;
  if (p.hp <= 0) { p.hp = 0; S.dead = true; }
  return true;
}

// ---------------- 갱신 ----------------
function update(rdt) {
  S.t += rdt;
  S.shake = Math.max(0, S.shake - rdt * 45); S.ultPulse -= rdt;
  if (S.edge && (S.edge.t -= rdt) <= 0) S.edge = null;
  if (S.hitstop > 0) { S.hitstop -= rdt; return; }   // 타격 정지: 잠깐 멈춰서 묵직하게
  if (S.slowLeft > 0) { S.slowLeft -= rdt; S.timeScale = CFG.just.slow; } else S.timeScale = 1;
  const dt = rdt * S.timeScale, p = S.p;
  // 주인공
  p.stamina = Math.min(CFG.dodge.staminaMax, p.stamina + CFG.dodge.regen * dt);
  p.dodgeCd -= dt; p.atkCd -= dt; p.invuln -= dt; p.hurt -= dt; p.dodgeAge += dt;
  S.ultCd = Math.max(0, S.ultCd - dt);
  if (p.casting > 0) {
    p.casting -= dt;
    if (p.casting <= 0) {
      const U = CFG.ult;
      for (let i = 0; i < U.waves; i++) S.fx.push({ type: 'wave', x: p.x, y: p.y, r: 0, delay: i * U.waveGap, hit: new Set(), t: 9, max: 9 });
      S.hitstop = CFG.feel.ultStop; S.shake = CFG.feel.shakeUlt; S.edge = { kind: 'ult', t: 0.5, max: 0.5 };
      S.shots = [];   // 충격파가 날아오던 돌도 지움
    }
  } else if (p.dodging > 0) {
    p.dodging -= dt;
    S.trails.push({ x: p.x, y: p.y, a: 1 });
    moveBody(p, Math.cos(p.dodgeDir) * CFG.dodge.speed * dt, Math.sin(p.dodgeDir) * CFG.dodge.speed * dt, p.size / 2);
  } else {
    const m = moveInput();
    if (m.x || m.y) { p.face = Math.atan2(m.y, m.x); moveBody(p, m.x * CFG.player.speed * dt, m.y * CFG.player.speed * dt, p.size / 2); }
  }
  // 적
  for (const e of S.enemies) {
    const c = CFG.enemies[e.kind], dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy), toP = Math.atan2(dy, dx);
    e.flash -= dt; e.timer -= dt;
    if (e.state === 'spawn') { if (e.timer <= 0) { e.state = 'move'; e.timer = 0.5; } continue; }
    if (e.kind === 'charger') {
      if (e.state === 'move') {
        moveBody(e, Math.cos(toP) * c.speed * dt, Math.sin(toP) * c.speed * dt, e.r * 0.7);
        if (d < c.aggro && e.timer <= 0) { e.state = 'windup'; e.timer = c.windup; e.aim = toP; }
      } else if (e.state === 'windup') {
        if (e.timer > c.windup * 0.3) e.aim = toP;   // 마지막 30%는 방향 고정 → 읽고 피할 수 있게
        if (e.timer <= 0) { e.state = 'dash'; e.timer = c.dashTime; e.vx = Math.cos(e.aim) * c.dash; e.vy = Math.sin(e.aim) * c.dash; e.hitDone = false; }
      } else if (e.state === 'dash') {
        const blocked = moveBody(e, e.vx * dt, e.vy * dt, e.r * 0.7);
        if (!e.hitDone && d < e.r + p.size / 2) { if (hitPlayer(c.damage, e.aim)) e.hitDone = true; }
        if (e.timer <= 0 || blocked) { e.state = 'move'; e.timer = c.rest; }
      }
    } else {
      if (e.state === 'move') {
        let mv = d < c.keep - 40 ? toP + Math.PI : d > c.keep + 60 ? toP : toP + e.strafe * Math.PI / 2;
        if (moveBody(e, Math.cos(mv) * c.speed * dt, Math.sin(mv) * c.speed * dt, e.r * 0.7)) e.strafe *= -1;
        if (d < 520 && e.timer <= 0) { e.state = 'windup'; e.timer = c.windup; e.aim = toP; }
      } else if (e.state === 'windup') {
        if (e.timer > c.windup * 0.25) e.aim = toP;
        if (e.timer <= 0) {
          S.shots.push({ x: e.x, y: e.y, vx: Math.cos(e.aim) * c.shot, vy: Math.sin(e.aim) * c.shot, r: 7, dmg: c.damage, dir: e.aim });
          e.state = 'move'; e.timer = c.rest;
        }
      }
    }
  }
  // 적끼리 밀어내기
  for (let i = 0; i < S.enemies.length; i++) for (let j = i + 1; j < S.enemies.length; j++) {
    const a = S.enemies[i], b = S.enemies[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, o = a.r + b.r - d;
    if (o > 0 && a.state !== 'dash' && b.state !== 'dash') { moveBody(a, -dx / d * o / 2, -dy / d * o / 2, a.r * 0.7); moveBody(b, dx / d * o / 2, dy / d * o / 2, b.r * 0.7); }
  }
  // 탄환
  for (const b of S.shots) {
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (hitsWall(b.x, b.y, 2)) b.dead = true;
    else if (Math.hypot(b.x - p.x, b.y - p.y) < b.r + p.size / 2 && hitPlayer(b.dmg, b.dir)) b.dead = true;
  }
  S.shots = S.shots.filter(b => !b.dead);
  const before = S.enemies.length;
  S.enemies = S.enemies.filter(e => e.hp > 0); S.stats.kills += before - S.enemies.length;
  if (!S.enemies.length) nextWave();
  for (const f of S.fx) {
    if (f.type !== 'wave') { f.t -= dt; continue; }
    if (f.delay > 0) { f.delay -= dt; continue; }
    f.r += CFG.ult.waveSpeed * dt;
    for (const e of S.enemies) if (!f.hit.has(e) && Math.hypot(e.x - f.x, e.y - f.y) < f.r + e.r) {
      f.hit.add(e); damage(e, CFG.ult.waveDamage, Math.atan2(e.y - f.y, e.x - f.x), CFG.ult.knock / CFG.feel.knock);
      if (e.state !== 'spawn') { e.state = 'move'; e.timer = 1; }
    }
    if (f.r > CFG.ult.maxR) f.t = 0;
  }
  S.fx = S.fx.filter(f => f.t > 0);
  for (const f of S.texts) { f.t -= rdt; f.y -= 30 * rdt; } S.texts = S.texts.filter(f => f.t > 0);
  for (const f of S.trails) f.a -= rdt * 6; S.trails = S.trails.filter(f => f.a > 0);
}

// ---------------- 그리기 ----------------
function draw() {
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = '#07080c'; g.fillRect(0, 0, vw, vh);
  const sx = (Math.random() - 0.5) * 2 * S.shake, sy = (Math.random() - 0.5) * 2 * S.shake;
  g.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * (ox + sx), dpr * (oy + sy));
  ART.room(g, ROOM_MAP);
  for (const t of S.trails) ART.dodgeTrail(g, t);
  for (const e of S.enemies) { if (e.state === 'spawn') g.globalAlpha = 0.35; ART.enemy(g, e); g.globalAlpha = 1; }
  if (S.p.casting > 0) ART.charge(g, S.p, 1 - S.p.casting / CFG.ult.cast);
  ART.player(g, S.p);
  for (const b of S.shots) ART.shot(g, b);
  for (const f of S.fx) ART[f.type](g, f);
  const lights = torches.map(t => ({ x: t.x, y: t.y, r: 230, warm: true }));
  lights.push({ x: S.p.x, y: S.p.y, r: 170 });
  for (const e of S.enemies) lights.push({ x: e.x, y: e.y, r: 60 });
  for (const f of S.fx) if (f.type === 'wave' && f.delay <= 0) lights.push({ x: f.x, y: f.y, r: f.r + 80 });
  if (S.p.casting > 0) lights.push({ x: S.p.x, y: S.p.y, r: 170 + 120 * (1 - S.p.casting / CFG.ult.cast) });
  ART.darkness(g, lights, S.t);
  for (const t of torches) ART.torch(g, t.x, t.y, S.t);
  for (const e of S.enemies) if (e.state === 'windup') ART.telegraph(g, e, 1 - e.timer / CFG.enemies[e.kind].windup);   // 예고는 어둠 위에 (항상 보이게)
  for (const f of S.texts) ART.popText(g, f);
  if (S.timeScale < 1) { g.fillStyle = 'rgba(120,160,255,0.10)'; g.fillRect(0, 0, W, H); }
  drawHud();
}
function drawHud() {
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const p = S.p;
  if (S.edge) ART.edge(g, vw, vh, S.edge.kind, S.edge.t / S.edge.max);
  // 체력·스태미너
  g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(12, 12, 164, 14);
  g.fillStyle = '#d83a3a'; g.fillRect(14, 14, 160 * p.hp / CFG.player.hp, 10);
  for (let i = 0; i < CFG.dodge.staminaMax; i++) {
    const f = Math.max(0, Math.min(1, p.stamina - i));
    g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(12 + i * 30, 30, 26, 8);
    g.fillStyle = f >= 1 ? '#5fd38a' : '#2f6b48'; g.fillRect(13 + i * 30, 31, 24 * f, 6);
  }
  g.fillStyle = 'rgba(220,220,230,0.6)'; g.font = '12px sans-serif'; g.textAlign = 'right';
  g.fillText(`${S.wave}번째 무리 · 저스트 ${S.stats.just}`, vw - 12, 22);
  // 조이스틱
  if (stick.id !== null) {
    g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 2; g.beginPath(); g.arc(stick.sx, stick.sy, 50, 0, 7); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.3)'; g.beginPath(); g.arc(stick.sx + stick.dx * 50, stick.sy + stick.dy * 50, 20, 0, 7); g.fill();
  }
  // 버튼
  for (const b of buttons()) {
    let ready = true, frac = 0, txt = b.label;
    if (b.id === 'ult') { ready = S.ultCd <= 0; frac = S.ultCd / CFG.ult.cooldown; if (!ready) txt = Math.ceil(S.ultCd) + '초'; }
    if (b.id === 'dodge') ready = p.stamina >= 1 && p.dodgeCd <= 0;
    g.fillStyle = ready ? (b.id === 'ult' ? 'rgba(120,170,255,0.45)' : 'rgba(255,255,255,0.16)') : 'rgba(255,255,255,0.06)';
    g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.fill();
    if (frac > 0) { g.fillStyle = 'rgba(0,0,0,0.45)'; g.beginPath(); g.moveTo(b.x, b.y); g.arc(b.x, b.y, b.r, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2); g.fill(); }
    g.strokeStyle = ready ? 'rgba(255,255,255,0.6)' : 'rgba(255,255,255,0.2)'; g.lineWidth = 2; g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.stroke();
    g.fillStyle = ready ? '#fff' : 'rgba(255,255,255,0.55)'; g.font = `bold ${Math.round(b.r * 0.36)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(txt, b.x, b.y); g.textBaseline = 'alphabetic';
    if (b.id === 'ult' && S.ultPulse > 0) { g.strokeStyle = `rgba(255,211,106,${S.ultPulse / 0.6})`; g.lineWidth = 4; g.beginPath(); g.arc(b.x, b.y, b.r + 6 + (0.6 - S.ultPulse) * 20, 0, 7); g.stroke(); }
  }
  if (S.dead) {
    g.fillStyle = 'rgba(0,0,0,0.7)'; g.fillRect(0, 0, vw, vh); g.textAlign = 'center';
    g.fillStyle = '#e0464f'; g.font = 'bold 32px sans-serif'; g.fillText('쓰러졌다', vw / 2, vh / 2 - 10);
    g.fillStyle = '#bbb'; g.font = '14px sans-serif';
    g.fillText(`${S.wave}번째 무리 · 처치 ${S.stats.kills} · 저스트 회피 ${S.stats.just}  —  눌러서 다시`, vw / 2, vh / 2 + 22);
  }
}

let last = performance.now();
function frame(now) {
  const rdt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!S.dead) update(rdt);
  draw(); requestAnimationFrame(frame);
}
reset(); requestAnimationFrame(frame);
window.__proto = { get S() { return S; }, press, reset, update, threatSoon };
