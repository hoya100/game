// 전투 시제품 1단계: 동굴 방 1개, 이동, 회피(무적·스태미너), 저스트 회피(시간 느려짐), 적 2종, 궁극기 쿨다운.
'use strict';
const cv = document.getElementById('c'), g = cv.getContext('2d');
let W = ROOM_W * TILE, H = ROOM_H * TILE;
const BASE_W = 20 * TILE, BASE_H = 11 * TILE;   // 화면 배율은 기본 방 크기 기준(긴 동굴에서도 확대 그대로, 카메라가 따라간다)
let scale = 1, vw = 0, vh = 0, dpr = 1;
// 카메라: 살짝 비스듬히 내려다보는 3/4 시점. 바닥은 세로로 눌러(K) 그리고, 서 있는 것(사람·기둥·벽)은 눌리지 않게 세워 그린다.
const cam = { x: W / 2, y: H / 2, z: 1, shx: 0, shy: 0 };
// v9.1 화면 크기 고정(사용자: 줌되거나 밀리지 않게). 처음 정한 크기를 계속 쓰고, 가로·세로가 바뀌거나 15% 넘게 달라질 때만 다시 정한다.
// 주소창·상태바·키보드 때문에 생기는 작은 크기 변화는 무시한다. 캔버스는 그 크기 그대로 왼쪽 위에 붙는다.
// v11.1 화질 자동 조절: 느린 폰이면 도트 밀도를 한 단계씩 낮춰 부드럽게 한다(2 → 1.5 → 1.2 → 1). 낮춰도 안 빨라지면 되돌리고 그만둔다.
const QUAL = { k: 1, steps: [1, 0.75, 0.6, 0.5], i: 0, n: 0, sum: 0, was: 0, off: false };
function sizeCv() { dpr = Math.max(1, Math.min(2, devicePixelRatio || 1) * QUAL.k); cv.style.width = vw + 'px'; cv.style.height = vh + 'px'; cv.width = Math.ceil(vw * dpr); cv.height = Math.ceil(vh * dpr); }
function autoQual(ms) {
  if (QUAL.off || PREF.low || ms > 180) return; if (QUAL.skip > 0) { QUAL.skip--; return; }
  QUAL.sum += ms; if (++QUAL.n < 90) return; const avg = QUAL.sum / QUAL.n; QUAL.n = QUAL.sum = 0; const set = i => { QUAL.i = i; QUAL.k = QUAL.steps[i]; sizeCv(); QUAL.skip = 20; };
  if (QUAL.was) { if (avg > QUAL.was * 0.93) { set(QUAL.i - 1); QUAL.off = true; return; } QUAL.was = 0; }   // 효과 없음 → 그림 탓이 아니다
  if (avg > 21.5 && QUAL.i < QUAL.steps.length - 1) { const d = dpr; QUAL.was = avg; set(QUAL.i + 1); if (dpr === d) { QUAL.was = 0; QUAL.off = true; } }
}
function resize() {
  const iw = innerWidth, ih = innerHeight, land = iw >= ih;
  const big = !resize.w || land !== resize.land || Math.abs(iw - resize.w) > resize.w * 0.15 || Math.abs(ih - resize.h) > resize.h * 0.15;
  if (!big && resize.w) return;
  resize.w = iw; resize.h = ih; resize.land = land;
  vw = iw; vh = ih; sizeCv();
  scale = Math.min(vw / BASE_W, vh / (BASE_H * VIEW.K + VIEW.wallH)) * VIEW.zoom; cam.z = scale;
}
// 확대·축소 막기: 두 손가락 벌리기, 두 번 눌러 확대, Ctrl+휠
document.addEventListener('touchstart', e => { if (e.touches.length > 1 && e.target !== cv) e.preventDefault(); }, { passive: false });
for (const t of ['gesturestart', 'gesturechange', 'dblclick']) document.addEventListener(t, e => e.preventDefault(), { passive: false });
addEventListener('wheel', e => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });
const scrX = x => vw / 2 + (x - cam.x) * cam.z + cam.shx, scrY = y => vh / 2 + (y - cam.y) * cam.z * VIEW.K + cam.shy;
const V = { sx: scrX, sy: scrY, get z() { return cam.z; }, K: VIEW.K };
function floorT() { const z = cam.z; g.setTransform(dpr * z, 0, 0, dpr * z * VIEW.K, dpr * scrX(0), dpr * scrY(0)); }
// 서 있는 것: 발(x, y)이 바닥 위 제자리에 오고, 몸은 lift만큼 떠서 그려진다(원래 그림 함수는 (x, y)를 몸 가운데로 그림)
function standT(x, y, lift) { const z = cam.z; g.setTransform(dpr * z, 0, 0, dpr * z, dpr * (scrX(x) - z * x), dpr * (scrY(y) - z * (y + lift))); }
function screenT() { g.setTransform(dpr, 0, 0, dpr, 0, 0); }
const bigK = () => (S.truth && S.truth.big) || 1;   // 거인기사가 몸을 키운 만큼
function updateCam(dt) {
  const boss = S.enemies.find(e => e.kind === 'boss' && !e.hidden), k0 = dt > 0 ? Math.min(1, dt * 3) : 1;
  cam.zm = (cam.zm || 1) + ((S.finish && S.finish.t > 0.3 ? 1.12 : S.mode !== 'dungeon' ? VIEW.town : boss ? VIEW.boss : VIEW.dungeon) - (cam.zm || 1)) * k0; cam.z = scale * cam.zm;   // 보스방은 조금 물러나 둘 다 보이게
  const z = cam.z, visW = vw / z, visH = vh / (z * VIEW.K), top = -(boss ? 190 : S.mode === 'town' ? 175 : 135) / VIEW.K, bot = H + 6;   // 동굴 보스방 성문은 벽보다 높다
  let tx = S.p.x, ty = S.p.y;
  if (S.truth && S.truth.open > 0) ty -= (POW[S.truth.kind] ? POW[S.truth.kind].lift : 50) * S.truth.open;   // 등 뒤의 눈이 다 보이게
  if (S.mode === 'town') ty -= 62;   // 건물이 높아 위쪽을 더 보여 준다
  if (boss) { tx += (boss.x - tx) * 0.45; ty += (boss.y - 85 - ty) * 0.5; }   // 다크소울 락온 카메라처럼 나와 보스 사이
  tx = visW >= W ? W / 2 : Math.max(visW / 2, Math.min(W - visW / 2, tx));
  ty = visH >= bot - top ? (top + bot) / 2 : Math.max(top + visH / 2, Math.min(bot - visH / 2, ty));
  const k = dt > 0 ? Math.min(1, dt * 6) : 1; cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k;
}
addEventListener('resize', resize); if (window.visualViewport) visualViewport.addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 200)); resize();

let MAP = TOWN_MAP, torches = [], spots = [];
function setMap(m) {
  MAP = m; torches = []; spots = []; ROOM_W = m[0].length; ROOM_H = m.length; W = ROOM_W * TILE; H = ROOM_H * TILE;
  m.forEach((row, y) => [...row].forEach((c, x) => {
    if (c === 'T') torches.push({ x: x * TILE + TILE / 2, y: y * TILE + TILE / 2 + 6 });
    if (SPOTS[c]) spots.push({ ...SPOTS[c], x: x * TILE + TILE / 2, y: y * TILE + TILE / 2 });
  }));
}
const solid = (tx, ty) => { const r = MAP[ty]; if (!r) return true; const c = r[tx]; return c === undefined || (c !== '.' && c !== 'S' && c !== 'W' && c !== 'O'); };
const onSwamp = (x, y) => (MAP[Math.floor(y / TILE)] || '')[Math.floor(x / TILE)] === 'S' || (S.pools || []).some(q => Math.hypot(q.x - x, q.y - y) < q.r);
// v8.3 벽 판정: 몸이 한 칸(48)보다 넓어도 가운데가 빠지지 않게 가장자리를 한 칸보다 촘촘히 살핀다(작은 몸은 예전처럼 네 귀퉁이)
function hitsWall(x, y, hw) {
  const n = Math.max(1, Math.ceil(hw * 2 / (TILE - 2)));
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
    if (i && i < n && j && j < n) continue;   // 가장자리만
    if (solid(Math.floor((x - hw + hw * 2 * i / n) / TILE), Math.floor((y - hw + hw * 2 * j / n) / TILE))) return true;
  }
  return false;
}
// 축별 이동, 벽에 막히면 그 축만 멈춤. 막혔는지 반환.
// v8.3: 한 번에 크게 움직여도(도약·당기기·넉백·느린 프레임) 얇은 벽을 건너뛰지 않게 몸 크기보다 잘게 나눠 움직인다
// v11.4: 벽이나 문에 몸이 걸쳐 있으면(보스가 문 앞에서 나타날 때 등) 어느 쪽으로도 못 움직인다 → 가장 가까운 빈자리로 빼낸다
function freeBody(o, hw) {
  if (!hitsWall(o.x, o.y, hw)) return false;
  for (let d = 4; d <= TILE * 5; d += 4) { let best = null; for (let i = 0; i < 24; i++) { const a = i / 24 * 6.2832, x = o.x + Math.cos(a) * d, y = o.y + Math.sin(a) * d; if (!hitsWall(x, y, hw)) { best = { x, y }; if (Math.sin(a) > 0.5) break; } } if (best) { o.x = best.x; o.y = best.y; return true; } }
  return false;
}
function moveBody(o, dx, dy, hw) {
  freeBody(o, hw);
  const step = Math.max(2, Math.min(hw, TILE / 2 - 1)), n = Math.min(80, Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / step)));
  const sx = dx / n, sy = dy / n; let bx = !sx, by = !sy, blocked = false;
  for (let i = 0; i < n && !(bx && by); i++) {
    if (!bx) { if (!hitsWall(o.x + sx, o.y, hw)) o.x += sx; else { bx = true; blocked = true; } }
    if (!by) { if (!hitsWall(o.x, o.y + sy, hw)) o.y += sy; else { by = true; blocked = true; } }
  }
  return blocked;
}

// ---------------- 상태 ----------------
let S;
function reset(mode = 'town', stage = 1, startRoom = 0) {
  const P = CFG.player;
  setMap(mode === 'town' ? TOWN_MAP : ROOM_MAP);
  const prevPaused = S && S.paused;
  S = {
    mode, stage, pools: [], swampT: 0, paused: false, spirits: [], summons: [], runes: [], golem: null, golemRespawn: 0, mark: null, storm: null, totems: [], clone: null, stealth: 0, runXp: 0, runNew: [], runLvUp: 0, skillCd: [0, 0, 0], pshots: [], ultQueue: [], plQueue: [],
    t: 0, timeScale: 1, slowLeft: 0, wave: 0, dead: false, over: null, endT: 0, slams: [], rings: [], hitstop: 0, shake: 0, edge: null, ultPulse: 0,
    p: { x: W / 2, y: H - TILE * 2.5, size: P.size, hp: maxHp(), maxHp: maxHp(),  face: -Math.PI / 2, stamina: CFG.dodge.staminaMax,
         dodgeCd: 0, dodging: 0, dodgeAge: 9, dodgeDir: 0, justUsed: false, invuln: 0, hurt: 0, atkCd: 0, empower: false, casting: 0 },
    ultCd: CFG.ult.cooldown,
    enemies: [], shots: [], fx: [], texts: [], trails: [],
    stats: { just: 0, dodges: 0, kills: 0, hits: 0, ults: 0 },
    held: 0, banked: 0, lock: null, buf: null, ultT: 0, winT: 0, msg: null,
  };
  S.paused = !!prevPaused;
  if (mode === 'town') { const f = spots.find(s => s.id === 'fire'); if (f) { S.p.x = f.x; S.p.y = f.y + TILE * 1.1; S.p.face = -Math.PI / 2; } }   // 마을: 화톳불 앞에서 눈을 뜬다
  if (mode === 'dungeon') { sanitizeLoadout(); startRunJob(); S.potions = potMax(); S.checkpoint = null; enterRoom(startRoom || 0); if (startRoom) S.checkpoint = startRoom; }
  cam.x = S.p.x; cam.y = S.p.y; updateCam(0);
}
function enterRoom(i) {   // 방 옮기기: 숙련·체력·쿨은 그대로, 방 안 것만 새로
  const R = DUNGEONS[S.stage][i]; S.room = i; setMap(R.map); const fog = !!(DUNGEONS[S.stage][i + 1] || {}).boss;
  spots.forEach(s => { if (s.id === 'gate') { s.name = fog ? '안개 문' : '다음 방'; s.act = fog ? '안개 속으로' : '나아가기'; s.fog = fog; } });
  S.chest = R.chest && !PROG.chests.includes(S.stage) ? { x: R.chest[0] * TILE + TILE / 2, y: R.chest[1] * TILE + TILE / 2 } : null;
  S.msgs = S.stage === 1 && i === 0 && !PROG.frags.length ? FLOOR_MSGS : []; S.fadeIn = 0.6; S.parts = []; S.roomWaves = R.waves || []; S.wave = 0; S.bossSpawned = false; S.cleared = !!R.rest;
  const keepSum = S.summons || [];   // v8.4 계약 소환수는 방을 옮겨도 따라온다
  Object.assign(S, { enemies: [], shots: [], pshots: [], runes: [], summons: [], spirits: [], plQueue: [], ultQueue: [], slams: [], rings: [], fx: [], trails: [], mark: null, clone: null, king: null, pools: [], lock: null, buf: null, winT: 0, traps: [], orbs: null, rip: null, vq: [] });
  const p = S.p; p.x = W / 2; p.y = H - TILE * 2.5; p.lunge = null; p.leap = null; if (S.golem) { S.golem.x = p.x + 40; S.golem.y = p.y; }
  stageEnter(R);
  S.summons = keepSum; keepSum.forEach(s => { const at = summonSpot(s.slot + 1); Object.assign(s, at, { tpCd: 0, lastD: 0, stuck: false }); });
  if (S.golem) Object.assign(S.golem, summonSpot(0), { tpCd: 0, lastD: 0, stuck: false });
  if (R.boss) { S.bossSpawned = true; if (S.stage >= 3) spawnBossN(S.stage); else if (S.stage === 2) spawnBoss2(); else spawnBoss(); S.lock = S.enemies.find(e => e.kind === 'boss'); if (S.lock) { S.lock.hp = S.lock.maxHp = Math.round(S.lock.maxHp * BOSS_GROW[areaTier()]); S.lock.r *= 1.2; } bossFightStart(); SND.boss(true); SND.play('fog'); S.roarT = 1.5; }
  else { SND.boss(false); if (!R.rest) nextWave(); }
}
// 첫 방 바닥의 희미한 새김 글(밟고 서면 화면 위쪽에 한 줄). 첫 보스를 쓰러뜨리면 사라진다
const FLOOR_MSGS = [
  { x: TILE * 6, y: TILE * 8.6, text: '구르는 몸에는 칼이 닿지 않는다' },
  { x: TILE * 14, y: TILE * 8.6, text: '칼끝이 닿기 직전에 굴러라. 시간이 늦춰지고 궁극기가 차오른다' },
  { x: TILE * 10, y: TILE * 6.2, text: '함부로 휘두르면 숨이 끊긴다. 적이 숨을 고를 때를 노려라' } ];
// 쓰러지면 아직 새기지 않은 숙련을 그 자리에 남긴다(다크소울의 소울). 다시 가서 닿으면 되찾고, 그 전에 또 쓰러지면 잃는다
function dropStain() {
  PROG.stain = S.held > 0 ? { stage: S.stage, room: S.room, x: Math.round(S.p.x), y: Math.round(S.p.y), xp: S.held } : null;
  S.lostXp = S.held; S.held = 0; saveProg();
}
let townDark = () => 0.42, HUD_A = 1;   // HUD_A: 버튼 투명도(적이 뒤에 있으면 흐리게)   // 마을 어둠(lore.js가 이야기에 따라 바꾼다)
function afterEnd() {   // 끝 화면 다음: 화톳불에서 쉬었으면 거기서 다시, 아니면 마을로
  if (S.over === 'dead' && S.checkpoint != null) { const p = S.p; Object.assign(S, { dead: false, over: null, endT: 0 }); p.hp = p.maxHp; p.hurt = 0; p.invuln = 1; S.potions = potMax(); S.summons = []; enterRoom(S.checkpoint); }
  else reset('town');
}
function endLines() {   // 끝 화면: 숙련 결과 (큰 글씨는 '이름을 삼켰다' / '쓰러졌다')
  const out = [];
  if (S.over === 'won') out.push(`${BOSSES[S.stage].name}의 이름`);
  if (S.banked) out.push(`경험치 +${S.banked}` + (S.runLvUp ? `  ·  Lv ${S.runLvUp}` : ''));
  if (S.runNew.length) out.push('열린 것 · ' + S.runNew.join(', '));
  if (S.over === 'dead' && S.got) out.push('얻은 것 · ' + gotWords());   // 이겼을 때는 그림으로 한 줄(loot.js)
  if (S.over === 'dead' && S.lostXp) out.push(`경험치 ${S.lostXp} · 죽은 자리에 두고 왔다. 또 죽기 전에 되찾아라`);
  if (S.over === 'dead' && S.checkpoint != null) out.push('화톳불에서 다시 일어난다');
  return out;
}
function nearSpot() {
  if (S.mode !== 'town' && !S.cleared) return null;
  return spots.find(s => Math.hypot(Math.max(0, Math.abs(s.x - S.p.x) - (s.id === 'gate' ? 52 : 0)), s.y - S.p.y) < 85) || null;
}
function useSpot() {
  const s = nearSpot(); if (!s || s.locked || (S.mode === 'dungeon' && !S.cleared)) return;
  if (s.id === 'forge') { if (!PROG.job) openCreate(); else openLoadout(); }
  if (s.id === 'shrine') openShrine();
  if (s.id === 'shop') { if (!PROG.job) openCreate(); else openShop('buy'); }
  if (s.id === 'gate') { if (S.mode === 'town') openStageSelect(); else { SND.play('door'); enterRoom(S.room + 1); } }
  if (s.id === 'fire') { restAtFire(s); openBonfire(); }
}
// 화톳불에 앉기: 체력·회복약을 채우고, 지닌 숙련을 새기고(레벨이 오름), 던전이면 여기서 다시 일어난다
function restAtFire(s) {
  const p = S.p; bankXp(); p.maxHp = maxHp(); p.hp = p.maxHp; S.potions = potMax(); p.stamina = stamMax();
  if (S.mode === 'dungeon') { S.checkpoint = S.room; if (!PROG.lit.includes(S.stage)) { PROG.lit.push(S.stage); saveProg(); } }
  S.fx.push({ type: 'nova', x: s.x, y: s.y, R: 120, color: '#ffb060', t: 0.6, max: 0.6 }); SND.play('fire');
}
function nextWave() {
  if (S.bossSpawned) return;   // 보스방은 보스가 쓰러질 때 끝(update에서)
  if (S.wave >= S.roomWaves.length) { S.cleared = true; return; }   // 방을 비움: 문이 열린다
  const list = S.roomWaves[S.wave]; S.wave++;
  list.forEach((kind, i) => {
    let x, y, n = 0;
    do { x = TILE * (2 + Math.random() * (ROOM_W - 4)); y = TILE * (2 + Math.random() * (ROOM_H - 4)); n++; }
    while ((hitsWall(x, y, 20) || Math.hypot(x - S.p.x, y - S.p.y) < 280) && n < 80);
    spawnEnemy(kind, x, y, 0.7 + i * 0.25);
  });
}
function spawnEnemy(kind, x, y, delay) {
  const c = CFG.enemies[kind], hp = Math.round(c.hp * STAGE_HP(S.stage || 1)), e = { kind, x, y, r: c.r, hp, maxHp: hp, state: 'spawn', timer: delay, aim: 0, vx: 0, vy: 0, flash: 0, strafe: Math.random() < 0.5 ? 1 : -1, hitDone: false };
  S.enemies.push(e); return e;
}
const isCh = e => e.kind === 'charger' || e.kind === 'corpse' || e.kind === 'shield';   // 돌진형 움직임(시체는 짧게 덮침)
// 시체: 독 늪 위에서 쓰러지면(불에 타는 중이 아니면) 그 자리에서 다시 일어난다. 반환 true = 되살아남(숙련 없음)
function corpseRevive(e) {
  if (e.kind !== 'corpse' || e.onFire > 0 || !onSwamp(e.x, e.y)) return false;
  const n = spawnEnemy('corpse', e.x, e.y, CFG.enemies.corpse.revive); n.risen = true; if (e.weak) { n.weak = true; n.hp = n.maxHp = e.maxHp; } return true;
}
// 거구: 오래 들어 올렸다가 앞을 넓게 내려찍고, 그 뒤 크게 쉰다(틈)
function updateBrute(e, c, dt, d, toP) {
  if (e.state === 'move') { if (d > c.reach) moveBody(e, Math.cos(toP) * c.speed * dt, Math.sin(toP) * c.speed * dt, e.r * 0.7);
    if (d < c.aggro && e.timer <= 0) { e.state = 'windup'; e.timer = c.windup; e.aim = toP;
      S.slams.push({ x: e.x + Math.cos(toP) * c.reach, y: e.y + Math.sin(toP) * c.reach, r: c.slamR, t: c.windup, max: c.windup, dmg: c.damage, src: e }); } }
  else if (e.state === 'windup') { if (e.timer <= 0) { e.state = 'rest'; e.timer = c.rest; S.shake = Math.max(S.shake, 6); } }
  else if (e.state === 'rest' && e.timer <= 0) { e.state = 'move'; e.timer = 0.4; }
}
// ---------------- 입자(불꽃·먼지·재): 타격감과 표현 ----------------
// z = 바닥에서 높이. 화면에서는 위로 올라가 보인다. glow = 어둠 위에 밝게(더하기)
function addPart(x, y, z, vx, vy, vz, life, color, size, glow, dust) {
  if (!S.parts) S.parts = []; if (S.parts.length > (PREF.low ? 160 : 360)) return;
  S.parts.push({ x, y, z, vx, vy, vz, life, max: life, color, size, glow, dust });
}
function burstParts(x, y, r, n, color, sp = 1, dir) {
  for (let i = 0; i < n; i++) { const a = dir != null ? dir + (Math.random() - 0.5) * 1.8 : Math.random() * 6.28, v = (90 + Math.random() * 220) * sp;
    addPart(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, r * 0.9, Math.cos(a) * v, Math.sin(a) * v, 60 + Math.random() * 160, 0.25 + Math.random() * 0.3, color, 1.3 + Math.random() * 1.5, true); }
}
function deathParts(e) {   // 쓰러지면 재가 되어 흩어진다(보스는 오래, 많이)
  const boss = e.kind === 'boss', n = boss ? 90 : 22, col = boss ? (BOSS_COLOR[e.stage] || '#8e1b22') : '#a85a50';
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, rr = Math.random() * e.r;
    addPart(e.x + Math.cos(a) * rr, e.y + Math.sin(a) * rr * 0.6, e.r * (0.4 + Math.random()), Math.cos(a) * 30, Math.sin(a) * 20, 30 + Math.random() * 70, (boss ? 1.6 : 0.8) + Math.random() * 0.8, i % 3 ? col : '#ffd0a0', 2 + Math.random() * 3, i % 3 === 0); }
}
function updateParts(dt) {
  if (!S.parts) return;
  for (const q of S.parts) { q.life -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
    if (q.dust) { q.vx *= 0.9; q.vy *= 0.9; q.vz -= 30 * dt; } else { q.vx *= 0.96; q.vy *= 0.96; q.vz -= (q.glow ? 380 : 120) * dt; }
    if (q.z < 0) { q.z = 0; q.vz *= -0.3; q.vx *= 0.6; q.vy *= 0.6; } }
  S.parts = S.parts.filter(q => q.life > 0);
}
function drawParts(glow) {
  if (!S.parts) return; screenT(); if (glow) g.globalCompositeOperation = 'lighter';
  for (const q of S.parts) { if (!!q.glow !== glow) continue; const k = q.life / q.max, z = cam.z, sz = q.size * z * (q.dust ? 1 + (1 - k) * 2 : 1);
    const u = 3 * z, s2 = Math.max(u, Math.round(sz / u) * u);   // v7.2 도트 격자에 맞추고 투명도는 3단
    g.globalAlpha = Math.ceil((q.dust ? k * 0.35 : Math.min(1, k * 1.5)) * 3) / 3; g.fillStyle = q.color; g.fillRect(Math.round((scrX(q.x) - s2 / 2) / u) * u, Math.round((scrY(q.y) - q.z * z - s2 / 2) / u) * u, s2, s2); }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}
// 보스가 패턴을 끝내면 숨을 고르는 틈이 생긴다(이때 치면 ×1.3)
function bossRest(b, idle) { const o = b.phase >= 2 ? CFG.bossOpen.time2 : CFG.bossOpen.time; b.state = 'idle'; b.opening = o; b.timer = idle + o; }
// 짧은 진동(지원 기기만)
function buzz(ms) { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} }
// 묘비: 가만히 서서 몇 초마다 시체를 일으킨다
function updateTomb(t, dt) {
  const c = CFG.enemies.tomb; t.raiseT = (t.raiseT ?? c.raise * 0.5) - dt;
  if (t.raiseT <= 0) { t.raiseT = c.raise;
    if (S.enemies.filter(e => e.kind === 'corpse').length < c.maxCorpse) { const a = Math.random() * 6.28; spawnEnemy('corpse', t.x + Math.cos(a) * 40, t.y + 30, 0.9); } }
}

// ---------------- 입력 ----------------
document.addEventListener('touchmove', e => { if (!(e.target.closest && e.target.closest('#loadout, #shrine, #menu'))) e.preventDefault(); }, { passive: false });   // v9.0 창 밖에서 끌면 페이지가 밀리지 않게
const keys = {}, stick = { id: null, sx: 0, sy: 0, dx: 0, dy: 0 };
addEventListener('keydown', e => {
  if (e.target && e.target.tagName === 'INPUT') return;   // 이름 쓰는 중에는 조작하지 않는다
  keys[e.code] = true;
  if (e.code === 'Space' || e.code === 'KeyK') press('dodge');
  if (e.code === 'KeyJ') press('attack');
  if (e.code === 'KeyL') press('ult');
  if (e.code === 'KeyU') press('skill0'); if (e.code === 'KeyI') press('skill1'); if (e.code === 'KeyO') press('skill2');
  if (e.code === 'Escape' || e.code === 'KeyP') togglePause();
  if (e.code === 'KeyB' && S && !S.paused && !S.dead) openInv('gear');
  // v8.3 컴퓨터 배치: 왼손은 WASD 주변(Q·E·R 기술, F 궁극기, C 회복약, Shift도 구르기, Tab 가방), 오른손은 마우스(왼쪽 클릭 공격, 오른쪽 클릭 구르기)
  if (!e.repeat && S && !S.paused && !S.dead) {
    const K = { KeyQ: 'skill0', KeyE: 'skill1', KeyR: 'skill2', KeyF: 'ult', KeyC: 'potion', ShiftLeft: 'dodge', ShiftRight: 'dodge' }[e.code];
    if (K === 'potion') { if (S.mode === 'dungeon') press('potion'); } else if (K) press(K);
  }
  if (e.code === 'Tab') { e.preventDefault(); if (S && !S.paused && !S.dead) openInv('gear'); }
  if (!PC.on && /^(Key|Digit|Arrow|Space|Shift)/.test(e.code)) PC.on = true;   // 키보드를 쓰면 버튼에 키 이름을 붙인다
  if (S.dead && S.endT > 2.4 && e.code === 'Enter') afterEnd();
});
addEventListener('keyup', e => { keys[e.code] = false; });
// v8.3 컴퓨터에서 하기: 마우스가 있는 화면이면(또는 키보드를 쓰면) 버튼 옆에 키 이름을 작게 보여 준다
const PC = { on: matchMedia('(hover: hover) and (pointer: fine)').matches,
  key: { attack: '클릭', act: '클릭', dodge: 'Space', skill0: 'Q', skill1: 'E', skill2: 'R', ult: 'F', potion: 'C' } };
const pauseBtn = () => ({ id: 'pause', x: vw - 22, y: 22, r: 16 });
const bagBtn = () => ({ id: 'bag', x: vw - 22, y: 70, r: 16 });   // v7.9 가방 바로 열기(일시정지 아래)
function buttons() {   // 화면 좌표(CSS px). 오른손 엄지 한 덩어리: 큰 공격 + 왼쪽 회피 + 위쪽 부채꼴 스킬·궁극기
  const r = Math.max(34, Math.min(vw, vh) * 0.1) * (PREF.btn || 0.9);   // v7.3 버튼 크기(일시정지 창에서 조절, 기본 0.9)
  if (S && S.mode === 'town') {   // 마을: 회피 + 가까운 곳에 들어가기 버튼만
    const sp = nearSpot(), out = [{ id: 'dodge', x: vw - r * 4.0, y: vh - r * 1.2, r: r * 0.95, label: '구르기' }];
    if (sp) out.push({ id: 'act', x: vw - r * 1.5, y: vh - r * 1.5, r: r * 1.1, label: sp.act, locked: sp.locked });
    return out;
  }
  const sp = S && S.mode === 'dungeon' && nearSpot();
  return [
    sp ? { id: 'act', x: vw - r * 1.5, y: vh - r * 1.5, r: r * 1.1, label: sp.act } :
    { id: 'attack', x: vw - r * 1.5, y: vh - r * 1.5, r: r * 1.1, label: '공격' },
    { id: 'dodge', x: vw - r * 4.0, y: vh - r * 1.2, r: r * 0.95, label: '구르기' },
    { id: 'ult', x: vw - r * 1.3, y: vh - r * 5.6, r: r * 0.9, label: '궁극기' },
    { id: 'skill0', x: vw - r * 5.4, y: vh - r * 2.9, r: r * 0.75, slot: 0 },
    { id: 'skill1', x: vw - r * 3.9, y: vh - r * 3.6, r: r * 0.75, slot: 1 },
    { id: 'skill2', x: vw - r * 2.6, y: vh - r * 4.4, r: r * 0.75, slot: 2 },
    { id: 'potion', x: vw - r * 6.2, y: vh - r * 1.0, r: r * 0.6, label: '약 ' + (S ? S.potions : 0) },
  ];
}
// v13.1 누르는 순간 창이 열리면, 손을 떼며 생기는 클릭이 그 자리에 새로 뜬 단추에 닿는다(던전 문을 누르자마자 '입구에서'가 눌리던 것). 게임 화면에서 시작한 누름은 창의 단추를 누르지 못한다.
let downAt = null;
addEventListener('pointerdown', e => { downAt = e.target; }, true);
addEventListener('click', e => { if (e.isTrusted && e.detail && downAt === cv && e.target !== cv) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); SND.unlock();
  if (S.paused) return;
  if (S.dead) { if (S.endT > 2.4) afterEnd(); return; }
  const pb = pauseBtn(); if (Math.hypot(e.clientX - pb.x, e.clientY - pb.y) < 26) { togglePause(); return; }
  const bb = bagBtn(); if (Math.hypot(e.clientX - bb.x, e.clientY - bb.y) < 28) { openInv('gear'); return; }
  const b = buttons().find(b => Math.hypot(e.clientX - b.x, e.clientY - b.y) < b.r * 1.15);
  if (b) { press(b.id); return; }
  if (e.pointerType === 'mouse') {   // v8.3 컴퓨터: 왼쪽 클릭 = 공격(적을 누르면 그 적을 노림), 오른쪽 클릭 = 구르기. 이동은 키보드
    PC.on = true;
    if (e.button === 2) { press('dodge'); return; }
    const t = S.mode === 'dungeon' && S.enemies.find(o => !o.hidden && o.state !== 'spawn' && Math.hypot(e.clientX - scrX(o.x), e.clientY - (scrY(o.y) - o.r * cam.z)) < Math.max(30, o.r * cam.z * 1.3));
    if (t) S.lock = t; press('attack'); return;
  }
  // 노릴 적 고르기: 적을 누르면 고정, 오른쪽 빈 곳을 누르면 풀기(락온 버튼 대신)
  const tap = S.mode === 'dungeon' && S.enemies.filter(o => !o.hidden && o.state !== 'spawn')
    .map(o => ({ o, d: Math.hypot(e.clientX - scrX(o.x), e.clientY - (scrY(o.y) - o.r * cam.z)) })).filter(q => q.d < Math.max(30, q.o.r * cam.z * 1.3)).sort((a, b) => a.d - b.d)[0];
  if (tap) { S.lock = tap.o; SND.play('lock'); } else if (e.clientX >= vw * 0.5) S.lock = null;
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
// 누른 입력은 바로 못 하면 0.15초 동안 저장했다가, 동작이 끝나자마자 실행한다(폰 터치 지연 보정)
function press(id) {
  if (!S || S.dead || S.paused) return;
  if (id === 'pause') return togglePause();
  if (!tryAct(id) && /^(dodge|attack|skill\d|ult)$/.test(id) && S.mode === 'dungeon') S.buf = { id, t: CFG.input.buffer };
}
const useStam = n => { const p = S.p; p.stamina -= n; p.stamDelay = CFG.stamina.delay; if (p.stamina < 0.5) p.winded = 1.2; };
const atkCost = A => CFG.stamina.atk * Math.max(0.6, Math.min(1.3, A.cd / 0.32));
function tryAct(id) {
  if (id === 'act' || (id === 'attack' && (S.mode === 'town' || nearSpot()))) { useSpot(); return true; }
  if (id === 'potion') { const p = S.p; if (S.potions > 0 && !(p.drink > 0) && p.hp < p.maxHp) { S.potions--; p.drink = CFG.potion.time; SND.play('potion'); } return true; }
  if (S.mode === 'town' && id !== 'dodge') return true;
  const p = S.p;
  if (id.startsWith('skill')) {   // 침묵 중엔 스킬 못 씀. 스킬도 스태미너를 쓴다
    const i = +id.slice(5); if (p.silenced > 0) return true;
    if (S.skillCd[i] > 0) return true;
    if (p.casting > 0 || p.lunge || p.leap || p.dodging > 0 || p.recover > 0 || p.stamina < CFG.stamina.skill) return false;
    castSkill(i); if (S.skillCd[i] > 0) { uqCast(); useStam(CFG.stamina.skill); p.recover = CFG.recover; } return true;
  }
  if (id === 'dodge') {
    if (p.casting > 0 || p.lunge || p.dodging > 0 || p.recover > 0) return false;   // 휘두르는 중: 저장했다가 끝나면 구른다
    if (p.dodgeCd > 0) return false;
    if (p.stamina < 1) return true;
    const m = moveInput();
    p.dodgeDir = (m.x || m.y) ? Math.atan2(m.y, m.x) : p.face;
    useStam(1); p.dodgeCd = CFG.dodge.cooldown; p.dodging = CFG.dodge.time; p.invuln = CFG.dodge.iframe * iframeMul();
    p.dodgeAge = 0; p.justUsed = false; S.stats.dodges++; SND.play('dodge');
    if (threatSoon(justWin())) justDodge();
    return true;
  } else if (id === 'attack') {
    const A = curJob().attack;   // 직업마다 기본 공격이 다름
    if (p.atkCd > 0 || p.casting > 0 || p.dodging > 0 || p.lunge || p.leap) return false;
    if (p.stamina < atkCost(A) * 0.5) return false;   // 숨이 차면 못 휘두른다
    p.atkCd = A.cd * atkCdMul(); useStam(atkCost(A)); p.recover = CFG.recover * Math.min(1, A.cd / 0.32);
    const tgt = nearest(A.kind === 'ranged' ? 600 : A.range + 60); if (tgt) p.face = Math.atan2(tgt.y - p.y, tgt.x - p.x);
    const power = p.empower; p.empower = false;
    let dmg = A.dmg * (power ? nextHitMul() : 1) * atkDmgMul() * subDmgMul();
    if (Math.random() < critChance(A)) dmg *= 2;
    if (p.ambush) { dmg *= 3; p.ambush = false; S.stealth = 0; }   // 은신 중 첫 공격
    SND.play(A.kind === 'command' ? 'command' : A.kind === 'ranged' ? 'cast' : PROG.job === 'rogue' ? 'swingLight' : 'swingHeavy');
    uqSwing();
    if (A.kind === 'command') { commandShot(A, dmg); return true; }
    if (A.kind === 'ranged') {
      const c = rangedCount(), sp = A.speed * rangedMul();
      for (let i = 0; i < c; i++) { const a = p.face + (i - (c - 1) / 2) * 0.12;
        S.pshots.push({ x: p.x, y: p.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: power ? 9 : 6, dmg, els: basicEls(), life: 1.1 * rangedMul(), pierce: false, hit: new Set(), dir: a }); }
      return true;
    }
    S.fx.push({ type: 'slash', x: p.x, y: p.y, dir: p.face, t: 0.15, max: 0.15, power, range: A.range, arc: A.arc });
    cloneAttack(A, dmg);
    let hit = false;
    for (const e of S.enemies) {
      if (e.state === 'spawn') continue;
      const d = Math.hypot(e.x - p.x, e.y - p.y), a = Math.abs(angDiff(Math.atan2(e.y - p.y, e.x - p.x), p.face));
      if (d < A.range + e.r && (a < A.arc / 2 || d < e.r + p.size / 2 + 4)) { damage(e, dmg, p.face, power ? 1.8 : 1); if (basicEls().length) basicMark(e); hit = true; }
    }
    if (hit) { S.hitstop = CFG.feel.hitStop * (power ? 1.6 : 1); S.shake = Math.max(S.shake, CFG.feel.shakeHit * (power ? 1.8 : 1)); }
    return true;
  } else if (id === 'ult') {
    if (S.ultCd > 0) return true;
    if (p.casting > 0 || p.dodging > 0 || p.lunge || p.leap) return false;
    S.ultCd = CFG.ult.cooldown; p.casting = p.castMax = ultCast(); S.stats.ults++; SND.play('ultCharge');
    return true;
  }
  return true;
}
// 보스 무기의 힘: 불꽃을 삼킨 것은 기본 공격이 태우고, 빛을 먹는 것은 맞힐 때마다 체력 1
const basicEls = () => [...(gearHas(6) ? ['fire'] : []), ...(gearHas(9) ? ['holy'] : [])];
function basicMark(e) { if (gearHas(6)) { e.onFire = e.burn = SKILL_CFG.burnTime; e.burnDmg = SKILL_CFG.burnDmg; e.burnT = e.burnT || SKILL_CFG.burnTick; } if (gearHas(9)) S.p.hp = Math.min(S.p.maxHp, S.p.hp + 1); }
function justDodge() {
  const p = S.p; if (p.justUsed) return;
  p.justUsed = true; S.stats.just++;
  S.slowLeft = CFG.just.slowTime; p.empower = true;
  const cutK = S.enemies.some(e => e.kind === 'boss') ? CFG.bossUlt.cutMul : 1;   // 보스방에서는 덜 줄어든다
  S.ultCd = Math.max(0, S.ultCd - (ultCut() + (awk('justUlt') ? AWAKEN.justUlt.cut : 0)) * cutK);
  SND.play('just'); buzz(12);
  if (awk('justHeal')) p.hp = Math.min(p.maxHp, p.hp + AWAKEN.justHeal.heal);
  if (awk('justBurst')) burst(p.x, p.y, AWAKEN.justBurst.r, AWAKEN.justBurst.dmg * skillDmgMul(), [sub().el]);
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
  for (const s of S.slams) if (s.t <= win && slamHits(s, p.x, p.y, rad)) return true;
  for (const h of S.rings) { const d = Math.hypot(h.x - p.x, h.y - p.y); for (let t = 0; t <= win; t += step) if (Math.abs(d - (h.r + h.speed * t)) < h.band + rad) return true; }
  for (const e of S.enemies) {
    if (e.kind === 'boss') { if (bossThreat(e, win, hitPath)) return true; continue; }
    const c = CFG.enemies[e.kind];
    if (e.kind === 'tomb' || PROP_AI[e.kind]) continue;
    if (isCh(e) && e.state === 'dash' && !e.hitDone && hitPath(e.x, e.y, e.vx, e.vy, e.r, 0)) return true;
    if (e.state === 'windup' && e.timer <= win) {
      const sp = isCh(e) ? c.dash : c.shot, r = isCh(e) ? e.r : 7;
      if (hitPath(e.x, e.y, Math.cos(e.aim) * sp, Math.sin(e.aim) * sp, r, e.timer)) return true;
    }
  }
  return false;
}
function nearest(maxD) {
  const L = S.lock;   // 고정한 적이 있으면 그쪽을 먼저(조금 멀어도)
  if (L && L.hp > 0 && !L.hidden && L.state !== 'spawn' && S.enemies.includes(L) && Math.hypot(L.x - S.p.x, L.y - S.p.y) < maxD * 1.6) return L;
  let best = null, bd = maxD;
  for (const e of S.enemies) { const d = Math.hypot(e.x - S.p.x, e.y - S.p.y); if (d < bd && e.state !== 'spawn') { bd = d; best = e; } }
  return best;
}
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
function damage(e, dmg, dir, kb = 1) {
  if (e.invuln > 0) { S.fx.push({ type: 'spark', x: e.x, y: e.y, dir, t: 0.12, max: 0.12, dim: true }); return; }
  if (e.gen && genOnHit(e, dmg, dir) === false) return;
  if (e.groggy > 0) dmg *= 2;   // 휘청일 때 두 배
  if (e.kind === 'boss' && furnaceArmor(e)) { dmg *= STAGE_CFG.furnaceArmor; S.fx.push({ type: 'spark', x: e.x, y: e.y, dir, t: 0.12, max: 0.12, dim: true }); }   // 화로가 타는 동안 불꽃 갑옷
  if (e.kind === 'boss' && gearHas(1)) dmg *= 1.12;
  dmg *= foeMul(e);
  if (e.opening > 0) dmg *= CFG.bossOpen.mul;   // 보스가 숨 고르는 틈
  if (e.kind === 'boss' && S.ultT > 0) dmg *= CFG.bossUlt.mul;   // 궁극기는 보스에게 절반
  if (e.kind === 'shield' && e.state !== 'rest' && e.state !== 'dash' && Math.abs(angDiff(dir + Math.PI, e.aimF ?? 0)) < CFG.enemies.shield.arc / 2) {   // 방패병: 앞은 막힌다
    S.fx.push({ type: 'spark', x: e.x + Math.cos(e.aimF) * e.r, y: e.y + Math.sin(e.aimF) * e.r, dir, t: 0.15, max: 0.15, dim: true }); SND.play('block'); return; }
  if (e.kind === 'boss' && e.state === 'shield') {   // 방패: 앞에서 온 공격은 막고 밀쳐 내기, 등 뒤는 더 아프다
    const B = CFG.boss.shield;
    if (Math.abs(angDiff(dir + Math.PI, e.aim)) < B.arc) { S.fx.push({ type: 'spark', x: e.x + Math.cos(e.aim) * e.r, y: e.y + Math.sin(e.aim) * e.r, dir, t: 0.15, max: 0.15, dim: true });
      SND.play('block'); if (!e.countered) { e.countered = true; S.slams.push({ x: e.x, y: e.y, r: B.counterR, t: B.counterT, max: B.counterT, dmg: B.damage }); } return; }
    dmg *= B.back;
  }
  // 등 뒤 치기(다크소울의 백스탭): 공격 준비·돌진·쉬는 중인 적의 등을 치면 ×1.6(보스 ×1.3)
  const face = (e.state === 'windup' || e.state === 'dash' || e.state === 'rest' || e.opening > 0) ? (e.aimF ?? e.aim) : null, back = face != null && Math.abs(angDiff(dir, face)) < 0.9;
  if (back) { dmg *= e.kind === 'boss' ? 1.3 : 1.6; burstParts(e.x, e.y, e.r, 14, '#ffd88a', 1.4, dir); SND.play('kill'); }
  if (S.truth && S.truth.stop > 0 && POW[S.truth.kind].line(S.truth, e, dmg, dir)) return;   // 멎은 동안의 상처는 숨을 내쉴 때 터진다
  uqDealt(Math.min(dmg, Math.max(0, e.hp))); e.hp -= dmg; if (S.t - (e.flT ?? -9) > 0.35) { e.flash = 0.1; e.flT = S.t; } SND.hit(e);
  burstParts(e.x, e.y, e.r, 7 + Math.min(10, dmg / 4), e.kind === 'boss' ? '#ffb07a' : '#ffe2c0', 1, dir);   // 타격 불꽃
  if (e.hp <= 0) deathParts(e);
  if (e.kind === 'boss') { kb *= 0.12; bossCheckPhase(e); }
  for (let i = 0, k = CFG.feel.knock * kb; i < 4; i++) moveBody(e, Math.cos(dir) * k / 4, Math.sin(dir) * k / 4, e.r * 0.7);
  if (e.kind !== 'boss' && e.state === 'windup' && kb > 1) { e.state = 'move'; e.timer = 0.6; }   // 강한 공격은 예고 끊기
  S.fx.push({ type: 'spark', x: e.x, y: e.y, dir, t: 0.2, max: 0.2 });
}
// 공격이 주인공에 닿았을 때. 반환 true = 공격이 소모됨
function hitPlayer(dmg, dir, unblockable) {   // unblockable: 방어 깨기(내려찍기)는 막기로 못 막음
  const p = S.p;
  if (!unblockable && tryGuard(dir)) return true;   // 기사 막기·반격 자세
  if (p.invuln > 0) {
    if (p.dodging > 0 || p.dodgeAge < justWin() + CFG.dodge.time) { if (p.dodgeAge <= justWin()) justDodge(); }
    return false;
  }
  if (p.hurt > 0) return false;
  if (uqBlock()) return true;   // 겨울의 맹세
  p.hp -= dmg * takenMul() * (S.mode === 'dungeon' ? STAGE_DMG(S.stage) : 1); p.hurt = CFG.hurtInvuln; S.stats.hits++; SND.play('hurt'); buzz(18); uqHurt();
  burstParts(p.x, p.y, p.size / 2, 12, '#d8323c', 1.1, dir);
  moveBody(p, Math.cos(dir) * 24, Math.sin(dir) * 24, p.size / 2);
  S.edge = { kind: 'hurt', t: 0.4, max: 0.4 }; S.hitstop = CFG.feel.hurtStop; S.shake = CFG.feel.shakeHurt;
  if (p.hp <= 0 && trueOn() && !S.reborn) { S.reborn = true; p.hp = Math.round(p.maxHp * NAME_CFG.rebornHp); p.invuln = 1.2; S.fx.push({ type: 'ring', x: p.x, y: p.y, t: 0.6, max: 0.6 }); return true; }   // 5단: 이름을 지킨다(한 번)
  if (p.hp <= 0) { p.hp = 0; S.dead = true; S.over = 'dead'; S.shake = 0; S.hitstop = 0; S.edge = null; S.slowLeft = 0; S.buf = null;
    dropStain(); SND.boss(false); SND.play('death'); buzz([90, 70, 260]); }   // 폰 진동(안드로이드 등 지원 기기만)
  return true;
}

// ---------------- 갱신 ----------------
function update(rdt) {
  S.t += rdt; SND.tick(rdt); MUS.update();
  // v13.5 흔들림: 마구 떨지 않고 한 번 출렁이고 가라앉는다. 잇따라 흔들리면 점점 덜 흔들린다
  if (S.shake > (cam.was || 0) + 0.5) cam.tired = Math.min(40, (cam.tired || 0) + S.shake - (cam.was || 0));
  cam.tired = (cam.tired || 0) * Math.exp(-rdt * 0.9); S.shake = Math.max(0, S.shake - rdt * 45); cam.was = S.shake; S.ultPulse -= rdt;
  if (S.edge && (S.edge.t -= rdt) <= 0) S.edge = null;
  if (S.hitstop > 0 && S.hitstop < 0.1 && !(cam.stop > 0) && S.t - (cam.stopT ?? -9) < 0.45) S.hitstop = 0;   // 잇따른 타격마다 멈추면 화면이 뚝뚝 끊긴다
  if (S.hitstop > 0) { S.hitstop -= rdt; cam.stop = S.hitstop; cam.stopT = S.t; return; } cam.stop = 0;   // 타격 정지: 잠깐 멈춰서 묵직하게
  if (S.slowLeft > 0) { S.slowLeft -= rdt; S.timeScale = CFG.just.slow; } else S.timeScale = 1;
  const dt = rdt * S.timeScale, p = S.p;
  // 주인공: 스태미너는 쓰고 나서 잠깐 쉬었다가 찬다
  p.stamDelay = (p.stamDelay || 0) - dt; if (p.stamDelay <= 0) p.stamina = Math.min(stamMax(), p.stamina + CFG.dodge.regen * relicRegen() * dt);
  p.winded = (p.winded || 0) - dt; p.recover = (p.recover || 0) - dt; S.ultT -= dt;
  p.dodgeCd -= dt; p.atkCd -= dt; p.invuln -= dt; p.hurt -= dt; p.dodgeAge += dt;
  if (S.buf) { S.buf.t -= rdt; if (S.buf.t <= 0) S.buf = null; else if (tryAct(S.buf.id)) S.buf = null; }   // 저장해 둔 입력
  S.ultCd = Math.max(0, S.ultCd - dt);
  if (p.drink > 0) { const k = Math.min(p.drink, dt); p.drink -= dt; p.hp = Math.min(p.maxHp, p.hp + potHeal() * k / CFG.potion.time); }
  if (p.casting > 0) {
    p.casting -= dt;
    if (p.casting <= 0) {
      releaseUlt(); S.ultT = 1.4; SND.play('ult');
      S.hitstop = CFG.feel.ultStop; S.shake = CFG.feel.shakeUlt; S.edge = { kind: 'ult', t: 0.5, max: 0.5 };
      S.shots = [];   // 충격파가 날아오던 돌도 지움
    }
  } else if (p.dodging > 0) {
    p.dodging -= dt;
    S.trails.push({ x: p.x, y: p.y, a: 1 }); if (Math.random() < 0.5) addPart(p.x, p.y, 2, (Math.random() - 0.5) * 40, (Math.random() - 0.5) * 40, 20, 0.45, '#6a6470', 3, false, true);   // 구를 때 흙먼지
    moveBody(p, Math.cos(p.dodgeDir) * CFG.dodge.speed * dt, Math.sin(p.dodgeDir) * CFG.dodge.speed * dt, p.size / 2);
  } else if (!p.lunge && !p.leap) {
    const m = moveInput();
    if (m.x || m.y) { p.face = Math.atan2(m.y, m.x); { const sl = p.drink > 0 ? 0.35 : 1; slideMove(p, m.x * CFG.player.speed * moveMul() * sl, m.y * CFG.player.speed * moveMul() * sl, dt); } } else slideIdle(p, dt);
  }
  updateSkills(dt); updateParts(rdt * (S.timeScale < 1 ? 0.5 : 1));
  if (S.fadeIn > 0) S.fadeIn -= rdt;
  // 화톳불·횃불 불티
  for (const s of spots) if (s.id === 'fire' && Math.random() < rdt * 14) addPart(s.x + (Math.random() - 0.5) * 16, s.y + 6, 18, (Math.random() - 0.5) * 20, -6, 50 + Math.random() * 40, 1.2 + Math.random(), Math.random() < 0.5 ? '#ffb060' : '#ffd890', 2, true, true);
  // 적
  const still = S.truth && S.truth.stop > 0;   // 서리살수: 숨이 멎은 동안 나만 움직인다
  const dt0 = dt, small = e => e.kind !== 'boss' && !PROP_AI[e.kind] && e.kind !== 'tomb';
  let turn = HORDE.turn(S.stage || 1); for (const e of S.enemies) if (small(e) && (e.state === 'windup' || e.state === 'dash')) turn--;   // 한꺼번에 달려드는 수를 막는다
  if (!still) for (const e of S.enemies) {
    const dt = dt0 * (e.slow > 0 ? SKILL_CFG.slowMul : 1);
    e.slow -= dt0; e.cursed -= dt0; e.onFire -= dt0; tickBurn(e, dt0);
    const tg = enemyTarget(e);   // 보통은 주인공, 은신·골렘이면 다른 곳
    const c = CFG.enemies[e.kind], dx = tg.x - e.x, dy = tg.y - e.y, d = Math.hypot(dx, dy), toP = Math.atan2(dy, dx);
    e.flash -= dt; e.timer -= dt;
    if (e.state === 'spawn') { if (e.timer <= 0) { e.state = e.kind === 'boss' ? 'idle' : 'move'; e.timer = 0.5; } continue; }
    if (e.kind === 'boss') { e.opening = (e.opening || 0) - dt; if (e.gen) updateBossN(e, dt, d, toP); else if (e.stage === 2) updateBoss2(e, dt, d, toP); else updateBoss(e, dt, d, toP); continue; }
    if (PROP_AI[e.kind]) { PROP_AI[e.kind](e, dt); continue; }
    if (e.kind === 'tomb') { updateTomb(e, dt); continue; }
    if (e.state === 'move' && e.timer <= 0 && small(e)) { if (turn <= 0) e.timer = 0.12 + Math.random() * 0.2; else if (d < (c.keep ? 520 : c.aggro)) turn--; e.wait = turn <= 0; }   // 차례를 기다린다
    if (e.kind === 'brute') { updateBrute(e, c, dt, d, toP); continue; }
    if (e.kind === 'shield') e.aimF = e.state === 'dash' ? e.aim : (e.aimF ?? toP) + Math.max(-2.2 * dt, Math.min(2.2 * dt, angDiff(toP, e.aimF ?? toP)));   // 방패는 천천히 나를 향해 돈다
    if (isCh(e)) {
      if (e.state === 'move') {
        const near = d < 130 && e.wait, mv = near ? toP + e.strafe * 1.8 : toP, sp = c.speed * (near ? 0.6 : 1);   // 차례가 아니면 둘레를 돈다
        if (moveBody(e, Math.cos(mv) * sp * dt, Math.sin(mv) * sp * dt, e.r * 0.7) && near) e.strafe *= -1;
        if (d < c.aggro && e.timer <= 0) { e.state = 'windup'; e.timer = c.windup; e.aim = toP; }
      } else if (e.state === 'windup') {
        if (e.timer > c.windup * 0.3) e.aim = toP;   // 마지막 30%는 방향 고정 → 읽고 피할 수 있게
        if (e.timer <= 0) { e.state = 'dash'; e.timer = c.dashTime; e.vx = Math.cos(e.aim) * c.dash; e.vy = Math.sin(e.aim) * c.dash; e.hitDone = false; }
      } else if (e.state === 'dash') {
        const blocked = moveBody(e, e.vx * dt, e.vy * dt, e.r * 0.7);
        if (!e.hitDone && Math.hypot(p.x - e.x, p.y - e.y) < e.r + p.size / 2) { if (hitPlayer(c.damage, e.aim)) e.hitDone = true; }
        if (e.timer <= 0 || blocked) { e.state = e.kind === 'shield' ? 'rest' : 'move'; e.timer = c.rest; }
      } else if (e.state === 'rest' && e.timer <= 0) { e.state = 'move'; e.timer = 0.3; }
    } else {
      if (e.state === 'move') {
        let mv = d < c.keep - 40 ? toP + Math.PI : d > c.keep + 60 ? toP : toP + e.strafe * Math.PI / 2;
        if (moveBody(e, Math.cos(mv) * c.speed * dt, Math.sin(mv) * c.speed * dt, e.r * 0.7)) e.strafe *= -1;
        if (d < 520 && e.timer <= 0) { e.state = 'windup'; e.timer = c.windup; e.aim = toP; }
      } else if (e.state === 'windup') {
        if (e.timer > c.windup * 0.25) e.aim = toP;
        if (e.timer <= 0) {
          S.shots.push({ x: e.x, y: e.y, vx: Math.cos(e.aim) * c.shot, vy: Math.sin(e.aim) * c.shot, r: 7, dmg: c.damage, dir: e.aim }); SND.play('throwShot');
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
  if (!still) for (const b of S.shots) {
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (hitsWall(b.x, b.y, 2)) b.dead = true;
    else if (Math.hypot(b.x - p.x, b.y - p.y) < b.r + p.size / 2 && hitPlayer(b.dmg, b.dir)) { b.dead = true; hitEffect(b); }
  }
  S.shots = S.shots.filter(b => !b.dead);
  if (!still) { updateHazards(dt); updateStage(dt); }
  const before = S.enemies.length;
  for (const e of S.enemies) if (e.hp <= 0) { S.lastKill = e; propDeath(e); if (!corpseRevive(e)) gainXp(e.kind); if (e.kind !== 'illusion') SND.play(e.kind === 'boss' ? 'bossDie' : 'kill'); }
  S.enemies = S.enemies.filter(e => e.hp > 0); S.stats.kills += before - S.enemies.length;
  if (S.lock && !S.enemies.includes(S.lock)) S.lock = null;
  if (S.mode === 'dungeon' && S.bossSpawned && !S.winT && !S.enemies.some(e => e.kind === 'boss')) {   // 보스가 쓰러짐: 남은 것은 사라지고, 잠깐 느려진 정적 뒤 끝
    S.enemies = []; S.shots = []; S.slams = []; S.rings = []; S.tells = []; S.pools = []; S.p.dodging = 0; SND.boss(false); bossFinish(); }
  if (S.winT > 0) { S.winT -= rdt; if (S.winT <= 0) { bankXp(); S.over = 'won'; S.dead = true; SND.play('victory'); } }
  if (S.mode === 'dungeon' && !S.enemies.length && !S.bossSpawned) nextWave();
  // 남긴 숙련 되찾기
  const st = PROG.stain; if (S.mode === 'dungeon' && !S.dead && st && st.stage === S.stage && st.room === S.room && Math.hypot(st.x - p.x, st.y - p.y) < 28) {
    S.held += st.xp; PROG.stain = null; saveProg(); S.fx.push({ type: 'ring', x: p.x, y: p.y, t: 0.6, max: 0.6 }); SND.play('pickup'); }
  // 숨은 상자: 닿으면 열린다
  if (S.chest && !S.dead && Math.hypot(S.chest.x - p.x, S.chest.y - p.y) < 34) { PROG.chests.push(S.stage);
    if (S.stage % 2) { PROG.flask++; S.potions++; got({ key: 'shard', name: '약병 조각', rid: 'vial', c: '#9cc4e8', pri: 4 }); } else { S.held += 60 * S.stage; got({ key: 'xp', name: '경험치 덩어리', rid: 'm_xp', c: '#f0a060', pri: 4 }); }
    saveProg(); S.fx.push({ type: 'nova', x: S.chest.x, y: S.chest.y, R: 70, color: '#ffd88a', t: 0.5, max: 0.5 }); S.chestOpen = { ...S.chest, t: 2 }; S.chest = null; SND.play('pickup'); }
  S.msg = (S.msgs || []).find(m => Math.hypot(m.x - p.x, m.y - p.y) < 40) || null;
  for (const f of S.fx) {
    if (f.type !== 'wave') { f.t -= dt; continue; }
    if (f.delay > 0) { f.delay -= dt; continue; }
    f.r += CFG.ult.waveSpeed * dt;
    for (const e of S.enemies) if (!f.hit.has(e) && Math.hypot(e.x - f.x, e.y - f.y) < f.r + e.r) {
      f.hit.add(e); damage(e, CFG.ult.waveDamage, Math.atan2(e.y - f.y, e.x - f.x), CFG.ult.knock / CFG.feel.knock);
      if (e.state !== 'spawn' && e.kind !== 'boss') { e.state = 'move'; e.timer = 1; }
    }
    if (f.r > CFG.ult.maxR) f.t = 0;
  }
  S.fx = S.fx.filter(f => f.t > 0);
  for (const f of S.texts) { f.t -= rdt; f.y -= 30 * rdt; } S.texts = S.texts.filter(f => f.t > 0);
  for (const f of S.trails) f.a -= rdt * 6; S.trails = S.trails.filter(f => f.a > 0);
}

// ---------------- 보스 ----------------
function spawnBoss() {
  const B = CFG.boss;
  S.enemies.push({ kind: 'boss', x: W / 2, y: TILE * 3, r: B.r, hp: B.hp, maxHp: B.hp, phase: 1, state: 'spawn', timer: 1.4,
    aim: 0, vx: 0, vy: 0, flash: 0, invuln: 0, count: 0, volley: 0, last: '', hitDone: false });
  freeBody(S.enemies[S.enemies.length - 1], B.r + 6);   // 문과 겹치지 않는 자리에서 나온다
}
function bossCheckPhase(b) {
  if (b.gen) return genPhase(b);
  if (b.stage === 2) { if (b.phase === 1 && b.hp <= b.maxHp / 2) { b.phase = 2; SND.phase2(); b.invuln = CFG.boss2.phaseInvuln; b.state = 'roar'; b.timer = CFG.boss2.phaseInvuln; S.slams = []; placeTombs(CFG.boss2.tombs2); BFX.PHASE[2](b); } return; }   // 묘비를 다시 세운다
  if (b.phase === 1 && b.hp <= b.maxHp / 2) {
    b.phase = 2; SND.phase2(); b.invuln = CFG.boss.phaseInvuln; b.state = 'roar'; b.timer = CFG.boss.phaseInvuln;
    S.shots = []; S.slams = [];
    BFX.PHASE[1](b);   // v11 도끼로 땅을 세 갈래로 가른다
  }
}
function bossPick(b) {
  const list = b.phase === 1 ? ['dash', 'slam', 'shield'] : ['dash', 'slam', 'shield', 'ring'];
  const opts = list.filter(x => x !== b.last), k = opts[Math.floor(Math.random() * opts.length)];
  b.last = k; return k;
}
function updateBoss(b, dt, d, toP) {
  const B = CFG.boss, p = S.p, P2 = b.phase === 2;
  b.invuln -= dt;
  if (b.state === 'roar') { if (b.timer <= 0) { b.state = 'idle'; b.timer = 0.4; } return; }
  if (b.state === 'idle') {
    if (!(b.opening > 0)) stalk(b, B.speed, 90, dt, d, toP);
    if (b.timer <= 0) {
      const k = bossPick(b); SND.play('tell');
      if (k === 'dash') { b.state = 'windup'; b.count = B.dash.count; b.timer = P2 ? B.dash.windup2 : B.dash.windup; b.aim = toP; }
      if (k === 'slam') { b.state = 'slam'; b.count = P2 ? 1 + B.slam.extra2 : 1; b.timer = 0; }
      if (k === 'shield') { b.state = 'shield'; b.timer = P2 ? B.shield.time2 : B.shield.time; b.aim = toP; b.countered = false; }
      if (k === 'ring') { b.state = 'ringPrep'; b.timer = B.ring.windup; }
    }
  } else if (b.state === 'windup') {
    const w = P2 ? B.dash.windup2 : B.dash.windup;
    if (b.timer > w * 0.3) b.aim = toP;
    if (b.timer <= 0) { b.state = 'dash'; SND.play('bDash'); b.timer = B.dash.time; b.vx = Math.cos(b.aim) * B.dash.speed; b.vy = Math.sin(b.aim) * B.dash.speed; b.hitDone = false; }
  } else if (b.state === 'dash') {
    const blocked = moveBody(b, b.vx * dt, b.vy * dt, b.r * 0.7);
    if (!b.hitDone && Math.hypot(p.x - b.x, p.y - b.y) < b.r + p.size / 2 && hitPlayer(B.dash.damage, b.aim)) b.hitDone = true;
    if (b.timer <= 0 || blocked) {
      if (--b.count > 0) { b.state = 'windup'; b.timer = (P2 ? B.dash.windup2 : B.dash.windup) * 0.8; }
      else bossRest(b, P2 ? B.idle2 : B.idle);
    }
  } else if (b.state === 'slam') {   // 주인공 발밑에 차례로 표시
    if (b.timer <= 0) {
      if (b.count-- > 0) { S.slams.push({ x: p.x, y: p.y, r: B.slam.r, t: B.slam.time, max: B.slam.time }); b.timer = 0.45; }
      else bossRest(b, (P2 ? B.idle2 : B.idle) + 0.4);
    }
  } else if (b.state === 'fan') {
    if (b.timer > B.fan.windup * 0.3) b.aim = toP;
    if (b.timer <= 0) {
      const n = P2 ? B.fan.n2 : B.fan.n;
      for (let i = 0; i < n; i++) { const a = b.aim + (i - (n - 1) / 2) * B.fan.spread;
        S.shots.push({ x: b.x, y: b.y, vx: Math.cos(a) * B.fan.speed, vy: Math.sin(a) * B.fan.speed, r: 8, dmg: B.fan.damage, dir: a }); SND.play('throwShot'); }
      if (--b.volley > 0) { b.timer = B.fan.windup * 0.7; } else { b.state = 'idle'; b.timer = P2 ? B.idle2 : B.idle; }
    }
  } else if (b.state === 'shield') {   // 방패를 들고 천천히 돈다(페이즈 2는 다가옴). 앞을 치면 막고 발밑을 밀쳐 냄
    b.aim += Math.max(-1.6 * dt, Math.min(1.6 * dt, angDiff(toP, b.aim)));
    if (P2 && d > 80) moveBody(b, Math.cos(b.aim) * B.speed * 0.6 * dt, Math.sin(b.aim) * B.speed * 0.6 * dt, b.r * 0.7);
    if (b.timer <= 0) { b.state = 'idle'; b.timer = P2 ? B.idle2 : B.idle; }
  } else if (b.state === 'ringPrep') {
    if (b.timer <= 0) {
      S.rings.push({ x: b.x, y: b.y, r: b.r, speed: B.ring.speed, band: B.ring.band, maxR: B.ring.maxR, damage: B.ring.damage, hitDone: false }); SND.play('wave');
      bossRest(b, B.idle2 + 0.5);
    }
  }
}
function updateHazards(dt) {
  const p = S.p;
  // 독 늪·독 웅덩이: 밟고 있으면 독(죽지는 않음)
  for (const q of S.pools) q.t -= dt; S.pools = S.pools.filter(q => q.t > 0);
  if (S.mode === 'dungeon' && onSwamp(p.x, p.y)) { S.swampT -= dt; if (S.swampT <= 0) { S.swampT = CFG.swamp.tick; p.hp = Math.max(1, p.hp - CFG.swamp.dmg); S.edge = S.edge || { kind: 'poison', t: 0.25, max: 0.25 }; } } else S.swampT = 0;
  if (S.roarT > 0 && (S.roarT -= dt) <= 0) SND.play('bRoar');   // 첫 등장
  for (const s of S.slams) {
    s.t -= dt;
    if (s.t <= 0) { if (s.col) burstParts(s.x + (s.arc ? Math.cos(s.a) * s.r * 0.5 : 0), s.y + (s.arc ? Math.sin(s.a) * s.r * 0.5 : 0), s.r * 0.5, 10, 'rgb(' + s.col + ')', 0.8);
      if (slamHits(s, p.x, p.y, p.size / 2)) hitPlayer(s.dmg || CFG.boss.slam.damage, Math.atan2(p.y - s.y, p.x - s.x), !s.dmg); S.shake = Math.max(S.shake, 5); }
  }
  S.slams = S.slams.filter(s => s.t > 0);
  for (const h of S.rings) {
    h.r += h.speed * dt;
    const d = Math.hypot(h.x - p.x, h.y - p.y);
    if (!h.hitDone && Math.abs(d - h.r) < h.band + p.size / 2 && hitPlayer(h.damage, Math.atan2(p.y - h.y, p.x - h.x))) { h.hitDone = true; hitEffect(h); }
  }
  S.rings = S.rings.filter(h => h.r < h.maxR);
}
function bossThreat(b, win, hitPath) {
  if (b.gen) return genThreat(b, win, hitPath);
  const B = CFG.boss;
  if (b.state === 'dash' && !b.hitDone && hitPath(b.x, b.y, b.vx, b.vy, b.r, 0)) return true;
  if (b.state === 'windup' && b.timer <= win && hitPath(b.x, b.y, Math.cos(b.aim) * B.dash.speed, Math.sin(b.aim) * B.dash.speed, b.r, b.timer)) return true;
  if (b.state === 'fan' && b.timer <= win) {
    const n = b.phase === 2 ? B.fan.n2 : B.fan.n;
    for (let i = 0; i < n; i++) { const a = b.aim + (i - (n - 1) / 2) * B.fan.spread;
      if (hitPath(b.x, b.y, Math.cos(a) * B.fan.speed, Math.sin(a) * B.fan.speed, 8, b.timer)) return true; }
  }
  return false;
}
// ---------------- 2단계 보스: 이름을 닦는 자 ----------------
function placeTombs(n) {
  for (let i = 0; i < n; i++) { let x, y, k = 0;
    do { x = TILE * (2.5 + Math.random() * (ROOM_W - 5)); y = TILE * (2 + Math.random() * (ROOM_H - 5)); k++; } while ((hitsWall(x, y, 24) || onSwamp(x, y) || Math.hypot(x - S.p.x, y - S.p.y) < 160) && k < 80);
    spawnEnemy('tomb', x, y, 0.6 + i * 0.2); }
}
function spawnBoss2() {
  const B = CFG.boss2;
  S.enemies.push({ kind: 'boss', stage: 2, x: W / 2, y: TILE * 3, r: B.r, hp: B.hp, maxHp: B.hp, phase: 1, state: 'spawn', timer: 1.4, aim: 0, vx: 0, vy: 0, flash: 0, invuln: 0, count: 0, last: '' });
  placeTombs(B.tombs);
}
const tombsUp = () => S.enemies.some(e => e.kind === 'tomb');
function updateBoss2(b, dt, d, toP) {
  const B = CFG.boss2, p = S.p, P2 = b.phase === 2;
  b.invuln -= dt; if (tombsUp()) b.invuln = Math.max(b.invuln, 0.05);   // 묘비가 서 있으면 다치지 않는다
  if (b.state === 'roar') { if (b.timer <= 0) { b.state = 'idle'; b.timer = 0.4; } return; }
  if (b.state === 'idle') {
    if (!(b.opening > 0)) stalk(b, B.speed, 110, dt, d, toP);
    if (b.timer <= 0) {
      const opts = ['scythe', 'pool', 'raise'].filter(x => x !== b.last), k = opts[Math.floor(Math.random() * opts.length)]; b.last = k; SND.play('tell');
      if (k === 'scythe') { b.state = 'scythe'; b.timer = B.scythe.windup; b.tx = p.x; b.ty = p.y; b.locked = false; }
      if (k === 'pool') { b.state = 'pool'; b.timer = B.pool.windup; b.count = B.pool.count + (P2 ? 1 : 0); }
      if (k === 'raise') { b.state = 'raise'; b.timer = 0.8; }
    }
  } else if (b.state === 'scythe') {   // 예고 원 앞부분 동안 나를 따라오다 멈춘다
    if (!b.locked) { b.tx = p.x; b.ty = p.y; if (b.timer <= B.scythe.windup * 0.35) { b.locked = true; S.slams.push({ x: b.tx, y: b.ty, r: B.scythe.r, t: b.timer, max: B.scythe.windup * 0.35, dmg: B.scythe.damage }); } }   // 자리가 고정되면 일반 예고 원으로
    if (b.timer <= 0) bossRest(b, P2 ? B.idle2 : B.idle);
  } else if (b.state === 'pool') {
    if (b.timer <= 0) { SND.play('pool'); S.pools.push({ x: p.x + (Math.random() - 0.5) * 60, y: p.y + (Math.random() - 0.5) * 60, r: B.pool.r, t: B.pool.life, max: B.pool.life });
      if (--b.count > 0) b.timer = 0.45; else bossRest(b, P2 ? B.idle2 : B.idle); }
  } else if (b.state === 'raise') {
    if (b.timer <= 0) { const n = Math.min(P2 ? B.raise.n2 : B.raise.n, Math.max(0, 4 - S.enemies.filter(e => e.kind === 'corpse').length));   // 시체가 끝없이 쌓여 보스를 가리지 않게
      for (let i = 0; i < n; i++) { const a = Math.random() * 6.28; spawnEnemy('corpse', b.x + Math.cos(a) * 70, b.y + Math.sin(a) * 70, 0.9); }
      bossRest(b, (P2 ? B.idle2 : B.idle) + 0.5); }
  }
}
function drawBoss2Tells(b) {
  const B = CFG.boss2;
  if (b.state === 'scythe' && !b.locked) ART.slam(g, { x: b.tx, y: b.ty, r: B.scythe.r }, 0.15);
  if (b.state === 'raise') ART.ringTell(g, b, 1 - b.timer / 0.8);
}
function drawBossTells(b) {
  const B = CFG.boss;
  if (b.state === 'windup') { const w = b.phase === 2 ? B.dash.windup2 : B.dash.windup; ART.telegraph(g, b.x, b.y, b.aim, B.dash.speed * B.dash.time, b.r * 2, Math.min(1, 1 - b.timer / w)); }
  if (b.state === 'fan') { const n = b.phase === 2 ? B.fan.n2 : B.fan.n, k = Math.min(1, 1 - b.timer / B.fan.windup);
    for (let i = 0; i < n; i++) ART.telegraph(g, b.x, b.y, b.aim + (i - (n - 1) / 2) * B.fan.spread, 300, 5, k); }
  if (b.state === 'ringPrep') ART.ringTell(g, b, 1 - b.timer / B.ring.windup);
}

// ---------------- 그리기 ----------------
// 지금 화면에 보이는 세계 범위(어둠은 이만큼만 그린다: 긴 동굴에서도 폰 부담 그대로)
function viewRect() { const z = cam.z, hw = vw / 2 / z + 90, hh = vh / 2 / (z * VIEW.K) + 90; return { x0: cam.x - hw, x1: cam.x + hw, y0: cam.y - hh - VIEW.wallH / VIEW.K, y1: cam.y + hh + 40 }; }
function draw() {
  screenT();
  g.fillStyle = '#050508'; g.fillRect(0, 0, vw, vh);
  const SH = Math.min(8, S.shake * 0.5) / (1 + (cam.tired || 0) * 0.07); cam.shx = SH * 0.45 * Math.sin(S.t * 31); cam.shy = SH * Math.sin(S.t * 39 + 0.8);
  const TA = tellAlpha();
  // 1) 바닥(세로로 눌린 면): 타일, 발자국, 그림자, 바닥 표시
  floorT(); ART.floor(g, MAP);
  for (const t of S.trails) ART.dodgeTrail(g, t);
  for (const m of S.msgs || []) ART.floorMsg(g, m, S.t, m === S.msg);
  { const gt = spots.find(q => q.id === 'gate'); if (gt && (gt.fog || S.mode === 'town')) ART.fogSpill(g, gt.x, gt.y + TILE / 2, S.t, gt.fog ? 1 : 0.4); }
  const st = PROG.stain; if (S.mode === 'dungeon' && st && st.stage === S.stage && st.room === S.room) ART.stain(g, st, S.t);
  if (typeof BFX !== 'undefined') for (const q of S.pools) BFX.poison(g, q);   // 독 웅덩이
  drawStageFloor(g);
  // 마법진은 FX2 도트 층에서 그린다(v5.9)
  for (const e of S.enemies) if (!e.hidden && castsShadow(e)) ART.shadow(g, e.x, e.y + (e.kind === 'boss' ? 8 : 4), e.r * (e.kind === 'tomb' ? 0.9 : e.kind === 'boss' ? 1.35 : 1.1));
  if (!(S.over === 'dead')) ART.shadow(g, S.p.x, S.p.y + 5, S.p.size * 0.62 * bigK());
  if (S.golem && !S.colossus && !S.march) ART.shadow(g, S.golem.x, S.golem.y, guardR(S.golem));
  for (const b of S.shots) ART.shadow(g, b.x, b.y, b.r * 0.8, 0.25);
  for (const b of S.pshots) ART.shadow(g, b.x, b.y, b.r * 0.8, 0.2);
  if (S.p.guard) ART.guard(g, S.p, S.p.guard);
  for (const e of S.enemies) if (e.state === 'shield' && e.kind === 'boss') ART.bossShield(g, e);
  if (S.mark && S.mark.t > 0 && S.enemies.includes(S.mark.e)) ART.mark(g, S.mark.e);
  if (S.lock && S.enemies.includes(S.lock)) ART.lockRing(g, S.lock, S.t);
  if (S.p.casting > 0) ART.charge(g, S.p, 1 - S.p.casting / S.p.castMax);
  // 2) 뒤쪽 벽(위 벽의 앞면 + 윗면)
  // 3) 서 있는 것: 발 위치(y) 순서로 겹치게 (뒤에 있는 것이 먼저). v6.2: 벽도 줄마다 끼워 넣는다(동굴 안쪽 벽 앞뒤로 지나가게)
  const list = [];
  for (let ty = 0; ty < MAP.length - 1; ty++) list.push({ y: (ty + 1) * TILE - 0.5, f: () => { screenT(); ART.walls(g, MAP, V, ty, S.t); } });
  ART.propList(MAP).forEach(o => list.push({ y: o.y, f: () => { screenT(); ART.prop(g, o, V, S.t, S.p); } }));
  const VR = viewRect(), inV = e => e.kind === 'boss' || (e.x > VR.x0 && e.x < VR.x1 && e.y > VR.y0 && e.y < VR.y1 + 60);   // 화면 밖 적은 그리지 않는다
  for (const e of S.enemies) if (!e.hidden && inV(e)) list.push({ y: e.y, f: () => drawEnemyUp(e) });
  if (S.chest) list.push({ y: S.chest.y, f: () => { screenT(); ART.chest(g, V, S.chest, S.t, Math.hypot(S.chest.x - S.p.x, S.chest.y - S.p.y)); } });
  for (const r of S.runes) if (r.fist) list.push({ y: r.y, f: () => { standT(r.x, r.y, 0); ART.rune(g, r); } });
  list.push({ y: S.p.y, f: () => { const p = S.p; standT(p.x, p.y, p.size / 2 + (p.leap ? 30 * Math.sin(Math.PI * Math.min(1, p.leap.t / p.leap.max || 0)) : 0));
    if (S.over === 'dead') ART.shatter(g, p, S.endT); else { if (S.stealth > 0) g.globalAlpha = 0.35; ART.player(g, p, VIEW.K); g.globalAlpha = 1; } } });
  if (S.colossus) { const C = S.colossus; list.push({ y: C.y, f: () => { standT(C.x, C.y, 0); ART.colossus(g, C); } }); }
  if (S.march) for (const r of S.march.ranks) list.push({ y: r.y, f: () => { standT(r.x, r.y, 0); ART.marchRank(g, r); } });
  if (S.golem && !S.colossus && !S.march) list.push({ y: S.golem.y, f: () => { standT(S.golem.x, S.golem.y, guardR(S.golem)); ART.summon(g, S.golem, S.golemTaunt > 0); } });
  if (S.tomb && !S.golem) list.push({ y: S.tomb.y, f: () => { standT(S.tomb.x, S.tomb.y, 14); ART.tomb(g, S.tomb, S.golemRespawn); } });
  for (const r of S.rises || []) list.push({ y: r.y - 1, f: () => { standT(r.x, r.y, 0); ART.rise(g, r); } });
  if (!S.colossus && !S.march) for (const s of S.summons) list.push({ y: s.y, f: () => { standT(s.x, s.y, SUMMON.kinds[s.kind].R * (s.big || 1) + 1); ART.summon(g, s); } });
  if (S.clone) list.push({ y: S.clone.y, f: () => { standT(S.clone.x, S.clone.y, S.p.size / 2); ART.clone(g, S.clone, S.p.size); } });
  for (const t of S.totems) list.push({ y: t.y, f: () => { standT(t.x, t.y, 4); ART.totem(g, t); } });
  if (typeof drawFallen === 'function') drawFallen(list);   // v11 쓰러지는 몸
  list.sort((a, b) => a.y - b.y).forEach(o => o.f());
  // 4) 떠 있는 것: 탄·정령
  for (const s of S.spirits) if (s.x) { standT(s.x, s.y, 26); ART.spirit(g, s); }
  if (S.king) { standT(S.king.x, S.king.y, 40); ART.king(g, S.king); }
  // 5) 앞쪽 벽(아래 낮은 턱)
  screenT(); ART.walls(g, MAP, V, 'front', S.t);
  if (!S.dead && MAP.cave) { const p = S.p; standT(p.x, p.y, p.size / 2); g.globalAlpha = 0.3; ART.player(g, p, VIEW.K); g.globalAlpha = 1; }   // 벽 뒤에 가려져도 내 몸은 흐릿하게 보인다
  // 6) 어둠: 횃불·주인공·화톳불 주변만 밝다
  const LK = S.mode === 'dungeon' ? S.lightK ?? 1 : 1;   // 9단계: 빛을 먹혀 시야가 준다
  const lights = torches.map(t => ({ x: t.x, y: t.y + 4, r: 390 * LK, warm: true }));
  lights.push({ x: S.p.x, y: S.p.y - 10, r: 350 * LK });
  if (S.lights7) for (const l of S.lights7) lights.push({ x: l.x, y: l.y, r: l.r * 1.4, warm: true });
  for (const s of spots) lights.push({ x: s.x, y: s.y + (s.id === 'gate' ? 40 : 0), r: s.locked ? 70 : s.id === 'fire' ? 230 : s.id === 'gate' ? 150 : 215, warm: s.id === 'forge' || s.id === 'fire' || s.id === 'shop' || s.id === 'yard' });
  for (const e of S.enemies) if (!e.hidden) lights.push({ x: e.x, y: e.y - (e.kind === 'boss' ? 70 : 24), r: e.kind === 'boss' ? 260 : 125 });
  if (typeof DUN !== 'undefined') for (const c of DUN.candles()) lights.push({ x: c.x, y: c.y - 20, r: 130 * LK });
  for (const f of S.fx) if (f.type === 'wave' && f.delay <= 0) lights.push({ x: f.x, y: f.y, r: f.r + 80 });
  if (S.p.casting > 0) lights.push({ x: S.p.x, y: S.p.y, r: 170 + 120 * (1 - S.p.casting / S.p.castMax) });
  if (st && S.mode === 'dungeon' && st.stage === S.stage && st.room === S.room) lights.push({ x: st.x, y: st.y, r: 70 });
  const SL = S.mode === 'dungeon' ? STAGE_LIGHT[S.stage] || {} : {};
  screenT(); ART.grade(g, vw, vh, SL.grade);   // 화면 전체: 차갑게 가라앉힌 색 + 가장자리 어둠(횃불 빛은 그 위에 따뜻하게)
  floorT(); ART.darkness(g, lights, S.t, S.mode === 'town' ? townDark() : (STAGE_INFO[S.stage].dark || (S.stage === 2 ? 0.86 : 0.82)) * 0.8 * (SL.darkK || 1), PREF.low, viewRect(), SL.c ? SL : null);   // v4.5: 더 다크하게(사용자 요청)
  drawParts(false);   // v7.2: 빛나는 입자는 FX2 도트 층에서(색 계단)
  // 빛나는 이펙트는 어둠 위에 그린다(어둠에 묻히지 않게)
  FX2.draw(g);   // v5.8: 이펙트는 도트 층에서(고유 모양·성질 양식·합체 섞기)
  screenT(); for (const t of torches) ART.torch(g, V, t.x, S.t, t.y + 18); if (typeof DUN !== 'undefined') DUN.air(g, V, S.t);
  // 7) 어둠 위: 적 윤곽(어둠에 묻히지 않게), 공격 예고, 적 탄
  for (const e of S.enemies) if (!e.hidden && e.state !== 'spawn' && inV(e)) { const P = pose(e); standT(e.x + P.dx, e.y + P.dy, e.r * P.sy + P.lift); ART.rim(g, e, P); }
  if (typeof figGlow === 'function') figGlow(g);   // v11 주인공·소환수의 은은한 빛
  floorT(); g.globalAlpha = TA;
  for (const e of S.enemies) if (e.kind !== 'boss' && e.state === 'windup' && e.kind !== 'brute') {
    const c = CFG.enemies[e.kind], ch = isCh(e);
    ART.telegraph(g, e.x, e.y, e.aim, ch ? c.dash * c.dashTime : 520, ch ? e.r * 2 : 6, 1 - e.timer / c.windup);
  }
  for (const e of S.enemies) if (e.kind === 'boss') { if (e.gen) {} else if (e.stage === 2) drawBoss2Tells(e); else drawBossTells(e); }
  drawStageTells(g);
  for (const s of S.slams) ART.slam(g, s, 1 - s.t / s.max);
  for (const h of S.rings) ART.hazRing(g, h);
  g.globalAlpha = 1; if (typeof TELL !== 'undefined') TELL.drawOver(g);   // 뒤 파일이 아직 안 읽혔을 때도 화면은 돈다
  for (const b of S.shots) { standT(b.x, b.y, 14); if (typeof TELL !== 'undefined') TELL.shotTrail(g, b); ART.shot(g, b); if (typeof TELL !== 'undefined') TELL.shotCore(g, b); }
  if (S.timeScale < 1) { screenT(); g.fillStyle = 'rgba(120,160,255,0.10)'; g.fillRect(0, 0, vw, vh); }
  if (S.fadeIn > 0) { screenT(); g.fillStyle = `rgba(0,0,0,${Math.min(1, S.fadeIn / 0.6)})`; g.fillRect(0, 0, vw, vh); }   // 방에 들어설 때 어둠에서 서서히
  screenT();
  if (S.mode === 'town' || S.cleared) { const n = nearSpot(); if (n) ART.spotLabel(g, V, n); }
  if (!S.dead && S.finish) FINISH.draw(g); else drawHud();   // 결정타 뒤에는 조작 버튼도 체력바도 사라진다
}
// 몸짓 예고: 공격 직전에 뒤로 젖히고(부풀고), 돌진 땐 늘어나고, 틈에는 주저앉는다. 그림이 생기면 이 값으로 동작을 고른다
function pose(e) {
  const P = { dx: 0, dy: 0, sx: 1, sy: 1, lift: 0, glow: 0, slump: 0 };
  const back = (a, k, n = 10) => { P.dx -= Math.cos(a) * n * k; P.dy -= Math.sin(a) * n * k; P.sx = P.sy = 1 + 0.14 * k; P.glow = k; };
  const c = CFG.enemies[e.kind] || {};
  if (e.kind !== 'boss') {
    if (e.state === 'windup' && c.windup) { const k = Math.max(0, Math.min(1, 1 - e.timer / c.windup)); if (e.kind === 'brute') { P.lift = 16 * k; P.sx = P.sy = 1 + 0.12 * k; P.glow = k; } else back(e.aim, k, 6); }
    if (e.state === 'dash') { P.sx = 1.12; P.sy = 0.9; }
    if (e.state === 'rest' && e.kind === 'brute') { P.sy = 0.86; P.sx = 1.08; P.slump = 1; }
    return P;
  }
  if (e.state === 'roar') { P.dx = (Math.random() - 0.5) * 6; P.sx = P.sy = 1.1; P.glow = 1; return P; }
  if (e.opening > 0) { P.sy = 0.88; P.sx = 1.06; P.slump = 1; return P; }
  if (e.groggy > 0) { P.sy = 0.85; P.sx = 1.08; P.slump = 1; return P; }
  if (!e.gen) {
    const B = e.stage === 2 ? CFG.boss2 : CFG.boss, P2 = e.phase === 2;
    if (e.state === 'windup') { const w = P2 ? B.dash.windup2 : B.dash.windup; back(e.aim, Math.min(1, 1 - e.timer / w), 14); }
    if (e.state === 'dash') { P.sx = 1.15; P.sy = 0.88; }
    if (e.state === 'ringPrep') { const k = 1 - e.timer / B.ring.windup; P.sx = P.sy = 1 + 0.22 * k; P.glow = k; }
    if (e.state === 'slam') { P.lift = 12; P.glow = 0.5; }
    if (e.state === 'shield') { P.sy = 0.94; }
    if (e.state === 'scythe') back(Math.atan2(S.p.y - e.y, S.p.x - e.x), Math.min(1, 1 - e.timer / B.scythe.windup), 12);
    if (e.state === 'raise') { P.lift = 14 * (1 - e.timer / 0.8); P.glow = 1 - e.timer / 0.8; }
    return P;
  }
  // 시간표 보스: 다음 동작까지 0.55초 안이면 뒤로 젖히며 부푼다
  if (e.state === 'act') { const nx = Math.min(...e.q.filter(it => !it.done).map(it => it.t), 9); if (nx < 0.55) back(Math.atan2(S.p.y - e.y, S.p.x - e.x), 1 - nx / 0.55, 12); }
  if (e.moveT > 0) { P.sx = 1.15; P.sy = 0.88; }
  return P;
}
function drawEnemyUp(e) {
  const P = pose(e), lift = (e.kind === 'tomb' ? 0 : e.r) * P.sy + P.lift;
  standT(e.x + P.dx, e.y + P.dy, lift);
  if ((P.sx !== 1 || P.sy !== 1) && !(typeof figEnemy === 'function' && figEnemy(e))) { g.translate(e.x, e.y); g.scale(P.sx, P.sy); g.translate(-e.x, -e.y); }
  if (e.state === 'spawn') g.globalAlpha = 0.35;
  g.globalAlpha *= bossAlpha(e);
  ART.enemy(g, e, P); g.globalAlpha = 1;
}
function drawHud() {
  screenT();
  const p = S.p;
  if (S.edge) ART.edge(g, vw, vh, S.edge.kind, S.edge.t / S.edge.max);
  // 체력·스태미너 (왼쪽 위, 다크소울처럼 막대 + 초록 칸)
  if (p.lag == null || p.lag < p.hp) p.lag = p.hp; else if (!S.paused && !(p.hurt > 0.2)) p.lag = Math.max(p.hp, p.lag - p.maxHp * 0.008);   // 깎인 만큼 잠깐 노랗게 남았다 줄어든다
  HUD.bars(g, p, p.stamina, stamMax(), S.held, S.mode === 'dungeon' && !S.train);
  // 오른쪽 위: 장소 이름(흐리게) + 일시정지
  const pb = pauseBtn(); HUD.pause(g, pb); HUD.bag(g, bagBtn());
  HUD.place(g, pb.x - 24, pb.y, S.train ? '연습장' : S.mode === 'dungeon' ? `${STAGE_INFO[S.stage].name} · ${S.room + 1}/${DUNGEONS[S.stage].length}` : '이름 없는 야영지');
  // 화면 밖 적: 가장자리 작은 화살표(락온 대신)
  for (const e of S.enemies) { if (e.hidden || e.state === 'spawn' || e.kind === 'tomb') continue;
    const x = scrX(e.x), y = scrY(e.y) - e.r * cam.z; if (x > 0 && x < vw && y > 0 && y < vh) continue;
    ART.offArrow(g, Math.max(16, Math.min(vw - 16, x)), Math.max(60, Math.min(vh - 16, y)), Math.atan2(y - vh / 2, x - vw / 2), e.kind === 'boss', e === S.lock); }
  // 조이스틱
  if (stick.id !== null) {
    g.strokeStyle = 'rgba(160,126,72,0.45)'; g.lineWidth = 1; g.beginPath(); g.arc(stick.sx, stick.sy, 50, 0, 7); g.stroke();
    g.fillStyle = 'rgba(5,4,4,0.3)'; g.beginPath(); g.arc(stick.sx, stick.sy, 50, 0, 7); g.fill();
    HUD.disc(g, stick.sx + stick.dx * 50, stick.sy + stick.dy * 50, 18, true, false);
  }
  // 버튼: 반투명(방을 가리지 않게)
  // 버튼 뒤에 몬스터가 있으면 그 버튼은 흐리게, 몬스터 윤곽은 버튼 위에 다시 그린다(엄지 아래 적을 놓치지 않게)
  const under = S.mode === 'dungeon' ? S.enemies.filter(e => !e.hidden && e.state !== 'spawn').map(e => ({ e, x: scrX(e.x), y: scrY(e.y) - e.r * cam.z, r: e.r * cam.z })) : [], covered = new Set();
  for (const b of S.paused ? [] : buttons()) {   // 창이 열려 있으면 버튼을 그리지 않는다(창 글자와 겹치지 않게)
    const cv2 = under.filter(o => Math.hypot(o.x - b.x, o.y - b.y) < b.r + o.r + 6); cv2.forEach(o => covered.add(o)); HUD_A = cv2.length ? 0.28 : 1; g.globalAlpha = HUD_A;
    let ready = true, frac = 0, txt = b.label;
    if (b.id === 'ult') { ready = S.ultCd <= 0; frac = S.ultCd / CFG.ult.cooldown; }
    let icon = null, left = 0;
    if (b.id === 'ult') { left = S.ultCd; txt = ready ? b.label : ''; }
    if (b.slot !== undefined) { const sk = LOADOUT.skills[b.slot]; icon = [slotIcon(sk), [sk[1]]]; left = S.skillCd[b.slot]; ready = left <= 0 && p.stamina >= CFG.stamina.skill; frac = Math.max(0, left) / slotCd(sk); txt = ''; }
    if (b.id === 'dodge') ready = p.stamina >= 1 && p.dodgeCd <= 0;
    if (b.id === 'attack') ready = p.stamina >= atkCost(curJob().attack) * 0.5;
    if (b.id === 'potion') ready = S.potions > 0;
    if (b.locked) ready = false;
    if (b.slot !== undefined && p.silenced > 0) ready = false;
    HUD.disc(g, b.x, b.y, b.r, ready, b.id === 'ult' || b.id === 'attack');
    if (b.id === 'ult' && ready) HUD.readyGlow(g, b.x, b.y, b.r, S.t);
    if (icon) HUD.skill(g, b.x, b.y, b.r, icon[0], icon[1], ready);
    else if (b.id === 'act') { g.fillStyle = b.locked ? 'rgba(170,160,140,0.4)' : 'rgba(232,222,200,0.9)'; g.font = `${Math.round(b.r * 0.34)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(b.label, b.x, b.y + 1); g.textBaseline = 'alphabetic'; }
    else HUD.glyph(g, b.id, b.x, b.y, b.r, ready, S.potions);
    if (b.slot !== undefined && p.silenced > 0) ART.seal(g, b.x, b.y, b.r, S.t);
    if (b.slot !== undefined && PROG.job === 'summoner' && typeof slotCost === 'function') { const n = slotCost(LOADOUT.skills[b.slot]);   // v8.9 소환 기술: 몇 칸을 쓰는지 버튼 위에 마름모
      for (let k = 0; k < n; k++) { const x = b.x + (k - (n - 1) / 2) * 11, y = b.y - b.r - 1; g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.fillStyle = '#060608'; g.fillRect(-5, -5, 10, 10); g.fillStyle = isNecro() ? '#7fe0d0' : '#ff9ad0'; g.fillRect(-3.5, -3.5, 7, 7); g.restore(); } }   // 침묵: 기술 칸이 봉인된다
    if (frac > 0) HUD.cool(g, b.x, b.y, b.r, frac, left);   // 쿨타임: 남은 만큼 어둡게 덮고 남은 초
    if (b.id === 'ult' && S.ultPulse > 0) { g.strokeStyle = `rgba(255,211,106,${S.ultPulse / 0.6})`; g.lineWidth = 4; g.beginPath(); g.arc(b.x, b.y, b.r + 6 + (0.6 - S.ultPulse) * 20, 0, 7); g.stroke(); }

    if (PC.on && PC.key[b.id]) { const k = PC.key[b.id], fs = Math.max(10, Math.round(b.r * 0.3)); g.font = `${fs}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      const tw = g.measureText(k).width + 8, kx = b.x + b.r * 0.72, ky = b.y + b.r * 0.72; g.fillStyle = 'rgba(0,0,0,0.7)'; g.fillRect(kx - tw / 2, ky - fs * 0.7, tw, fs * 1.4);
      g.strokeStyle = 'rgba(201,171,107,0.6)'; g.lineWidth = 1; g.strokeRect(kx - tw / 2 + 0.5, ky - fs * 0.7 + 0.5, tw - 1, fs * 1.4 - 1); g.fillStyle = '#e8d6a8'; g.fillText(k, kx, ky + 1); g.textBaseline = 'alphabetic'; }
    HUD_A = 1; g.globalAlpha = 1;
  }
  for (const o of covered) { g.strokeStyle = o.e.kind === 'boss' ? 'rgba(255,90,70,0.95)' : 'rgba(235,80,70,0.85)'; g.lineWidth = 2; g.beginPath(); g.arc(o.x, o.y, Math.max(8, o.r), 0, 7); g.stroke();
    g.fillStyle = 'rgba(200,40,40,0.25)'; g.fill(); }
  const boss = S.enemies.find(e => e.kind === 'boss' && e.state !== 'spawn');
  if (boss && !S.dead) HUD.boss(g, vw, vh, boss);   // 보스 이름·체력: 화면 위 가운데(엄지에 안 가리게)
  if (S.msg) ART.subtitle(g, vw, S.msg.text);   // 바닥 새김 글: 밟고 있을 때만, 화면 위쪽 한 줄
  if (S.over === 'dead' && S.endT < 0.6) {   // 죽는 순간: 붉은 번쩍임 + 멈춘 화면 (흔들림 없음)
    const k = S.endT / 0.6; ART.edge(g, vw, vh, 'hurt', 1.6 * (1 - k));
    if (S.endT < 0.18) { g.fillStyle = `rgba(150,0,0,${0.35 * (1 - S.endT / 0.18)})`; g.fillRect(0, 0, vw, vh); }
  }
  if (S.dead) ART.ending(g, vw, vh, S.over, S.over === 'dead' ? S.endT - 0.6 : S.endT, endLines());   // 흔들림 없이 천천히 어두워지는 끝 화면
}

let last = performance.now(), skip = 0;
function frame(now) {
  if (!S.paused && !S.dead) autoQual(now - last);
  const rdt = Math.min(0.05, (now - last) / 1000);
  if (PREF.low && (skip ^= 1)) { requestAnimationFrame(frame); return; }   // 절전: 30fps
  last = now; if (S.finish && !S.paused) S.finish.t += rdt;
  if (S.paused) { if (!S.drawnPaused) { draw(); S.drawnPaused = true; } requestAnimationFrame(frame); return; }   // 창이 열리면 그리기 멈춤
  S.drawnPaused = false;
  if (!S.dead) { update(rdt); updateCam(rdt); } else S.endT += rdt;
  draw(); requestAnimationFrame(frame);
}
// 앱이 뒤로 가면(전화·알림) 자동 일시정지
document.addEventListener('visibilitychange', () => { if (document.hidden && S && !S.paused && !S.dead) togglePause(); });
// 시작은 screens.js 맨 끝에서 (모든 파일이 읽힌 뒤)
window.__proto = { get S() { return S; }, press, reset, update, threatSoon, cam, scrX, scrY, startDungeon: () => reset('dungeon'), spawnBoss: () => { reset('dungeon'); enterRoom(DUNGEON.length - 1); }, enterRoom: i => enterRoom(i) };
