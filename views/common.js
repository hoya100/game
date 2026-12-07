// 시점 시험판 공통: 게임 규칙(이동·적·불덩이)과 입력. 화면 그리기는 각 시험판이 따로 함.
// 좌표: 바닥 평면 x(가로) · z(세로/깊이), 높이 h. 단위 1 = 대략 사람 반 키.

export const ROOM = { w: 20, d: 12 };

// ---------- 게임 규칙 ----------
export function createWorld() {
  const w = {
    player: { x: ROOM.w / 2, z: ROOM.d / 2, vx: 0, vz: 0, face: 0, walk: 0, hurt: 0, cast: 0 },
    enemies: [], balls: [], sparks: [], booms: [],
    cd: 0, kills: 0, shake: 0, hitstop: 0, t: 0,
  };
  let nextId = 1;
  function spawn() {
    const side = Math.floor(Math.random() * 4);
    let x, z;
    if (side < 2) { x = side ? ROOM.w - 1 : 1; z = 1 + Math.random() * (ROOM.d - 2); }
    else { z = side === 2 ? 1 : ROOM.d - 1; x = 1 + Math.random() * (ROOM.w - 2); }
    w.enemies.push({ id: nextId++, x, z, hp: 3, flash: 0, kx: 0, kz: 0, spawn: 0.5, hop: Math.random() * 6, speed: 1.6 + Math.random() * 0.8 });
  }
  for (let i = 0; i < 5; i++) spawn();

  function nearest() {
    let best = null, bd = 1e9;
    for (const e of w.enemies) { if (e.spawn > 0) continue; const d = Math.hypot(e.x - w.player.x, e.z - w.player.z); if (d < bd) { bd = d; best = e; } }
    return best;
  }
  function spark(x, z, h, n, speed, colors, up = 0) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = speed * (0.3 + Math.random() * 0.7);
      w.sparks.push({ x, z, h, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vh: up + (Math.random() - 0.3) * speed,
        life: 0.35 + Math.random() * 0.35, max: 0.7, color: colors[i % colors.length], size: 0.08 + Math.random() * 0.1 });
    }
  }
  const FIRE = ['#fff3c4', '#ffd36b', '#ff9f43', '#ff6b3d'];

  w.cast = () => {
    if (w.cd > 0) return;
    w.cd = 0.45;
    const p = w.player, t = nearest();
    const a = t ? Math.atan2(t.z - p.z, t.x - p.x) : p.face;
    p.face = a; p.cast = 0.2;
    w.balls.push({ x: p.x + Math.cos(a) * 0.6, z: p.z + Math.sin(a) * 0.6, h: 1.1, vx: Math.cos(a) * 10, vz: Math.sin(a) * 10, life: 1.4 });
    spark(p.x, p.z, 1.1, 8, 3, FIRE);
    w.shake = Math.max(w.shake, 0.08);
  };

  function explode(x, z) {
    const R = 1.9;
    w.booms.push({ x, z, t: 0, max: 0.5, r: R });
    spark(x, z, 0.8, 34, 7, FIRE, 2);
    for (const e of w.enemies) {
      if (e.spawn > 0) continue;
      const d = Math.hypot(e.x - x, e.z - z);
      if (d < R + 0.4) {
        e.hp -= 1; e.flash = 0.12;
        const k = 9 * (1 - d / (R + 0.4)) + 3;
        e.kx += (e.x - x) / (d || 1) * k; e.kz += (e.z - z) / (d || 1) * k;
      }
    }
    w.shake = Math.max(w.shake, 0.35); w.hitstop = 0.05;
  }

  w.update = (dt, dir) => {
    w.t += dt;
    for (const s of w.sparks) { s.x += s.vx * dt; s.z += s.vz * dt; s.h = Math.max(0, s.h + s.vh * dt); s.vh -= 6 * dt; s.vx *= 0.93; s.vz *= 0.93; s.life -= dt; }
    w.sparks = w.sparks.filter(s => s.life > 0);
    for (const b of w.booms) b.t += dt;
    w.booms = w.booms.filter(b => b.t < b.max);
    w.shake = Math.max(0, w.shake - dt * 1.5);
    if (w.hitstop > 0) { w.hitstop -= dt; return; }

    const p = w.player;
    p.vx += (dir.x * 5.5 - p.vx) * Math.min(1, 14 * dt);
    p.vz += (dir.z * 5.5 - p.vz) * Math.min(1, 14 * dt);
    p.x = Math.min(ROOM.w - 0.6, Math.max(0.6, p.x + p.vx * dt));
    p.z = Math.min(ROOM.d - 0.6, Math.max(0.6, p.z + p.vz * dt));
    const moving = Math.hypot(p.vx, p.vz) > 0.5;
    p.walk = moving ? p.walk + dt * 11 : 0;
    if (moving && p.cast <= 0) p.face = Math.atan2(p.vz, p.vx);
    p.cast = Math.max(0, p.cast - dt);
    p.hurt = Math.max(0, p.hurt - dt);
    w.cd = Math.max(0, w.cd - dt);

    for (const b of w.balls) {
      b.x += b.vx * dt; b.z += b.vz * dt; b.life -= dt;
      if (Math.random() < 0.9) w.sparks.push({ x: b.x, z: b.z, h: b.h + (Math.random() - 0.5) * 0.3, vx: (Math.random() - 0.5), vz: (Math.random() - 0.5), vh: 1 + Math.random(), life: 0.3, max: 0.3, color: FIRE[Math.floor(Math.random() * 4)], size: 0.12 });
      let hit = b.life <= 0 || b.x < 0.3 || b.z < 0.3 || b.x > ROOM.w - 0.3 || b.z > ROOM.d - 0.3;
      for (const e of w.enemies) if (!hit && e.spawn <= 0 && Math.hypot(e.x - b.x, e.z - b.z) < 0.75) hit = true;
      if (hit) { explode(b.x, b.z); b.life = -1; }
    }
    w.balls = w.balls.filter(b => b.life > 0);

    for (const e of w.enemies) {
      e.flash = Math.max(0, e.flash - dt);
      if (e.spawn > 0) { e.spawn -= dt; continue; }
      e.hop += dt * 8;
      const dx = p.x - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz) || 1;
      e.x += (dx / d * e.speed + e.kx) * dt; e.z += (dz / d * e.speed + e.kz) * dt;
      e.kx *= 0.86; e.kz *= 0.86;
      e.x = Math.min(ROOM.w - 0.5, Math.max(0.5, e.x)); e.z = Math.min(ROOM.d - 0.5, Math.max(0.5, e.z));
      if (d < 0.9 && p.hurt <= 0) { p.hurt = 0.8; w.shake = Math.max(w.shake, 0.25); p.vx -= dx / d * 8; p.vz -= dz / d * 8; }
    }
    for (let i = 0; i < w.enemies.length; i++) for (let j = i + 1; j < w.enemies.length; j++) {
      const a = w.enemies[i], b = w.enemies[j], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1;
      if (d < 0.9) { const k = (0.9 - d) / 2; a.x -= dx / d * k; a.z -= dz / d * k; b.x += dx / d * k; b.z += dz / d * k; }
    }
    const before = w.enemies.length;
    for (const e of w.enemies) if (e.hp <= 0) spark(e.x, e.z, 0.6, 18, 5, ['#ff8a8a', '#e5484d', '#ffd36b'], 3);
    w.enemies = w.enemies.filter(e => e.hp > 0);
    const died = before - w.enemies.length;
    w.kills += died;
    for (let i = 0; i < died; i++) setTimeout(spawn, 900);
  };
  return w;
}

// ---------- 입력 (조이스틱·키보드·스킬 버튼) ----------
// screenToWorld: 화면 방향(sx: 오른쪽+, sy: 아래+) → 바닥 방향 {x, z}. 시점마다 다름.
export function createInput(onSkill, screenToWorld = (sx, sy) => ({ x: sx, z: sy })) {
  const keys = new Set();
  const stick = { on: false, id: null, cx: 0, cy: 0, dx: 0, dy: 0, max: 60 };
  const base = document.createElement('div'), knob = document.createElement('div');
  base.className = 'stick-base'; knob.className = 'stick-knob';
  document.body.append(base, knob);

  addEventListener('keydown', e => {
    const k = e.key.toLowerCase(); keys.add(k);
    if (k === ' ' || k === 'j' || k === '1') { e.preventDefault(); onSkill(); }
  });
  addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));

  const area = document.getElementById('touch');
  area.addEventListener('pointerdown', e => {
    if (e.clientX > innerWidth / 2 || stick.on) return;
    Object.assign(stick, { on: true, id: e.pointerId, cx: e.clientX, cy: e.clientY, dx: 0, dy: 0 });
    area.setPointerCapture(e.pointerId); show();
  });
  area.addEventListener('pointermove', e => {
    if (!stick.on || e.pointerId !== stick.id) return;
    let dx = e.clientX - stick.cx, dy = e.clientY - stick.cy; const l = Math.hypot(dx, dy);
    if (l > stick.max) { dx *= stick.max / l; dy *= stick.max / l; }
    stick.dx = dx; stick.dy = dy; show();
  });
  const end = e => { if (e.pointerId === stick.id) { stick.on = false; stick.id = null; stick.dx = stick.dy = 0; show(); } };
  area.addEventListener('pointerup', end); area.addEventListener('pointercancel', end);
  document.getElementById('skill').addEventListener('pointerdown', e => { e.preventDefault(); onSkill(); });

  function show() {
    base.style.display = knob.style.display = stick.on ? 'block' : 'none';
    base.style.left = stick.cx + 'px'; base.style.top = stick.cy + 'px';
    knob.style.left = (stick.cx + stick.dx) + 'px'; knob.style.top = (stick.cy + stick.dy) + 'px';
  }
  show();

  return {
    dir() {
      let sx = 0, sy = 0;
      if (keys.has('a') || keys.has('arrowleft')) sx -= 1;
      if (keys.has('d') || keys.has('arrowright')) sx += 1;
      if (keys.has('w') || keys.has('arrowup')) sy -= 1;
      if (keys.has('s') || keys.has('arrowdown')) sy += 1;
      if (stick.on) { sx += stick.dx / stick.max; sy += stick.dy / stick.max; }
      const l = Math.hypot(sx, sy);
      if (l < 0.05) return { x: 0, z: 0 };
      const m = Math.min(1, l);
      const v = screenToWorld(sx / l, sy / l), vl = Math.hypot(v.x, v.z) || 1;
      return { x: v.x / vl * m, z: v.z / vl * m };
    },
  };
}

// 회전 안내 + 폰에서 첫 터치 때 가로 고정 시도
export function landscapeHelpers() {
  const rot = document.getElementById('rotate');
  const check = () => { rot.style.display = innerHeight > innerWidth ? 'flex' : 'none'; };
  addEventListener('resize', check); check();
  let tried = false;
  addEventListener('pointerdown', async () => {
    if (tried || !matchMedia('(pointer: coarse)').matches) return;
    tried = true;
    try {
      if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
      if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape');
    } catch (_) { /* 지원 안 하면 넘어감 */ }
  }, { passive: true });
}
