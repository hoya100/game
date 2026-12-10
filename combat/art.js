// 그림은 전부 여기서만 그린다. 나중에 도트 그림으로 바꿀 때 이 파일만 교체.
// 지금은 단순 도형: 주인공 파란 네모, 적 빨간 원.
'use strict';
const BOSS_COLOR = { 1: '#8e1b22', 2: '#5e6b4a', 3: '#2e5a7a', 4: '#7a7a88', 5: '#5a3a7a', 6: '#a8401a', 7: '#30303c', 8: '#6a4a8a', 9: '#d8d0b0', 10: '#b0902a' };
const ART = (() => {
  const roomCache = new Map(); let darkCv = null;

  function room(g, map) {
    if (!roomCache.has(map)) {
      const W = ROOM_W * TILE, H = ROOM_H * TILE;
      const cvs = document.createElement('canvas'); cvs.width = W; cvs.height = H; roomCache.set(map, cvs);
      const r = cvs.getContext('2d');
      for (let y = 0; y < ROOM_H; y++) for (let x = 0; x < ROOM_W; x++) {
        const ch = map[y][x], px = x * TILE, py = y * TILE;
        if (ch === 'G') {                         // 던전 입구: 벽에 뚫린 어두운 아치
          r.fillStyle = '#2b2a33'; r.fillRect(px, py, TILE, TILE);
          r.fillStyle = '#4a4855'; r.fillRect(px - 6, py, TILE + 12, TILE);
          r.fillStyle = '#05060a'; r.fillRect(px + 4, py + 8, TILE - 8, TILE - 8);
          r.beginPath(); r.arc(px + TILE / 2, py + 10, TILE / 2 - 4, Math.PI, 0); r.fill();
        } else if (ch === '#' || ch === 'T') {    // 벽돌 벽
          r.fillStyle = '#2b2a33'; r.fillRect(px, py, TILE, TILE);
          r.fillStyle = '#3a3944';
          for (let row = 0; row < 3; row++) {
            const off = row % 2 ? TILE / 4 : 0;
            for (let b = -1; b < 2; b++) r.fillRect(px + off + b * TILE / 2 + 2, py + row * 16 + 2, TILE / 2 - 4, 12);
          }
          r.fillStyle = 'rgba(0,0,0,0.35)'; r.fillRect(px, py + TILE - 5, TILE, 5);
        } else if (ch === 'W') {                  // 물바닥: 어두운 푸른 물 + 반짝임
          r.fillStyle = '#14202c'; r.fillRect(px, py, TILE, TILE);
          r.fillStyle = '#22384a'; r.fillRect(px + 4, py + 14, 18, 3); r.fillRect(px + 24, py + 32, 16, 3);
          r.fillStyle = '#5a8aa8'; r.fillRect(px + 30, py + 10, 3, 3);
        } else if (ch === 'O') {                  // 순간이동 판: 바닥에 새긴 원
          r.fillStyle = '#1c1d24'; r.fillRect(px, py, TILE, TILE);
          r.strokeStyle = '#4a3e7a'; r.lineWidth = 3; r.beginPath(); r.arc(px + TILE / 2, py + TILE / 2, 16, 0, 7); r.stroke();
        } else if (ch === 'S') {                  // 독 늪: 어두운 녹색 + 거품
          r.fillStyle = '#1a2a1a'; r.fillRect(px, py, TILE, TILE);
          r.fillStyle = '#2c4a26'; r.fillRect(px + 6, py + 10, 14, 6); r.fillRect(px + 28, py + 30, 12, 5);
          r.fillStyle = '#5c8a3a'; r.fillRect(px + 34, py + 12, 4, 4); r.fillRect(px + 12, py + 34, 3, 3);
        } else if (ch === 'R') {                  // 무덤: 바닥 위 둥근 돌
          r.fillStyle = '#1c1d24'; r.fillRect(px, py, TILE, TILE);
          r.fillStyle = '#3e3d46'; r.fillRect(px + 10, py + 14, TILE - 20, TILE - 18); r.beginPath(); r.arc(px + TILE / 2, py + 14, TILE / 2 - 10, Math.PI, 0); r.fill();
          r.fillStyle = 'rgba(0,0,0,0.4)'; r.fillRect(px + 8, py + TILE - 6, TILE - 16, 4);
        } else {                                  // 단색 돌바닥 + 얇은 줄눈
          r.fillStyle = '#1c1d24'; r.fillRect(px, py, TILE, TILE);
          r.fillStyle = '#16171d'; r.fillRect(px, py, TILE, 2); r.fillRect(px, py, 2, TILE);
          if (ch === 'F') {                       // 공방: 모루 놓인 작업대
            r.fillStyle = '#3a2a1e'; r.fillRect(px + 2, py + 14, TILE - 4, TILE - 16);
            r.fillStyle = '#5b5f6b'; r.fillRect(px + 10, py + 6, TILE - 20, 12); r.fillRect(px + 18, py + 18, TILE - 36, 10);
            r.fillStyle = '#ff8a2a'; r.fillRect(px + 6, py + TILE - 10, 8, 6);
          }
          if (ch === 'C') {                       // 화톳불: 엇갈린 장작 + 불씨
            r.fillStyle = '#4a3020'; r.save(); r.translate(px + TILE / 2, py + TILE / 2 + 8); r.rotate(0.5); r.fillRect(-16, -4, 32, 8); r.rotate(-1); r.fillRect(-16, -4, 32, 8); r.restore();
            r.fillStyle = '#ff8a2a'; r.beginPath(); r.moveTo(px + TILE / 2, py + 8); r.lineTo(px + TILE / 2 + 10, py + TILE / 2 + 8); r.lineTo(px + TILE / 2 - 10, py + TILE / 2 + 8); r.fill();
            r.fillStyle = '#ffd27a'; r.beginPath(); r.moveTo(px + TILE / 2, py + 18); r.lineTo(px + TILE / 2 + 5, py + TILE / 2 + 6); r.lineTo(px + TILE / 2 - 5, py + TILE / 2 + 6); r.fill();
          }
          if (ch === 'H') {                       // 직업 사원: 꺼진 돌 제단
            r.fillStyle = '#34333d'; r.fillRect(px + 4, py + 10, TILE - 8, TILE - 12);
            r.fillStyle = '#44434f'; r.fillRect(px + 4, py + 10, TILE - 8, 6);
          }
          if (ch === 'P') {                       // 기둥
            r.fillStyle = 'rgba(0,0,0,0.4)'; r.fillRect(px + 6, py + 10, TILE - 6, TILE - 6);
            r.fillStyle = '#4a4855'; r.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
            r.fillStyle = '#5c5a68'; r.fillRect(px + 2, py + 2, TILE - 4, 8);
            r.strokeStyle = '#121218'; r.lineWidth = 2; r.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
          }
        }
      }
    }
    g.drawImage(roomCache.get(map), 0, 0);
  }

  function torch(g, x, y, t) {
    g.fillStyle = '#5a3d22'; g.fillRect(x - 3, y + 6, 6, 14);
    const f = 1 + Math.sin(t * 13 + x) * 0.15;
    g.fillStyle = '#ff8a2a'; g.fillRect(x - 5 * f, y - 6 * f, 10 * f, 12 * f);
    g.fillStyle = '#ffd36a'; g.fillRect(x - 2.5, y - 2, 5, 6);
  }

  // 어둠: 횃불과 주인공 주변만 밝게
  function darkness(g, lights, t, amount = 0.82) {
    const W = ROOM_W * TILE, H = ROOM_H * TILE;
    if (!darkCv) { darkCv = document.createElement('canvas'); darkCv.width = W; darkCv.height = H; }
    const d = darkCv.getContext('2d');
    d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, W, H);
    d.fillStyle = `rgba(4,4,8,${amount})`; d.fillRect(0, 0, W, H);
    d.globalCompositeOperation = 'destination-out';
    for (const l of lights) {
      const rr = l.r * (1 + Math.sin(t * 9 + l.x) * 0.04);
      const gr = d.createRadialGradient(l.x, l.y, 0, l.x, l.y, rr);
      gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      d.fillStyle = gr; d.beginPath(); d.arc(l.x, l.y, rr, 0, 7); d.fill();
    }
    g.drawImage(darkCv, 0, 0);
    // 횃불 따뜻한 빛
    g.globalCompositeOperation = 'lighter';
    for (const l of lights) if (l.warm) {
      const gr = g.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r * 0.7);
      gr.addColorStop(0, 'rgba(255,140,50,0.16)'); gr.addColorStop(1, 'rgba(255,140,50,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(l.x, l.y, l.r * 0.7, 0, 7); g.fill();
    }
    g.globalCompositeOperation = 'source-over';
  }

  function player(g, p) {
    const s = p.size;
    g.globalAlpha = p.invuln > 0 && p.dodging ? 0.55 : (p.hurt > 0 && Math.floor(p.hurt * 20) % 2 ? 0.4 : 1);
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(p.x - s / 2 + 3, p.y - s / 2 + 5, s, s);
    g.fillStyle = '#3d7bff'; g.fillRect(p.x - s / 2, p.y - s / 2, s, s);
    g.fillStyle = '#8fb4ff'; g.fillRect(p.x - s / 2, p.y - s / 2, s, 5);
    g.strokeStyle = '#0d1a3d'; g.lineWidth = 2; g.strokeRect(p.x - s / 2, p.y - s / 2, s, s);
    // 바라보는 방향 표시
    g.fillStyle = '#fff'; g.fillRect(p.x + Math.cos(p.face) * 9 - 3, p.y + Math.sin(p.face) * 9 - 3, 6, 6);
    g.globalAlpha = 1;
    if (p.empower) { g.strokeStyle = '#ffd36a'; g.lineWidth = 2; g.strokeRect(p.x - s / 2 - 4, p.y - s / 2 - 4, s + 8, s + 8); }
  }

  function spotLabel(g, s, near) {   // 마을 장소 이름 (전투 화면 아님)
    g.textAlign = 'center'; g.font = (near ? 'bold ' : '') + '14px ' + FONT;
    g.fillStyle = s.locked ? 'rgba(150,150,160,0.6)' : near ? '#ffd88a' : 'rgba(230,220,200,0.8)';
    const t = s.name + (s.locked ? ' (닫힘)' : '');
    if (s.id === 'gate') { g.textAlign = 'left'; g.fillText(t, s.x + TILE * 0.8, s.y + TILE * 0.9); } else g.fillText(t, s.x, s.y - 30);
  }
  function shatter(g, p, t) {   // 죽음: 파란 네모가 회색 조각으로 부서져 흩어짐
    const s = p.size / 4, k = Math.min(1, t / 0.9);
    for (let i = 0; i < 16; i++) {
      const gx = i % 4, gy = (i / 4) | 0, a = Math.atan2(gy - 1.5, gx - 1.5) + (i * 0.7 % 1) * 0.6, d = k * (14 + (i * 37 % 19));
      const x = p.x - p.size / 2 + gx * s + Math.cos(a) * d, y = p.y - p.size / 2 + gy * s + Math.sin(a) * d + k * k * 10;
      g.fillStyle = t < 0.12 ? '#fff' : `rgb(${61 + (110 - 61) * k | 0},${123 + (110 - 123) * k | 0},${255 + (120 - 255) * k | 0})`;
      g.globalAlpha = 1 - k * 0.5; g.fillRect(x, y, s - 1, s - 1);
    }
    g.globalAlpha = 1;
  }
  function enemy(g, e) {
    if (castsShadow(e)) { g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.arc(e.x + 3, e.y + 5, e.r, 0, 7); g.fill(); }   // 환영은 그림자가 없다
    if (e.kind === 'boss' && e.phase === 2) { g.fillStyle = 'rgba(255,60,40,0.25)'; g.beginPath(); g.arc(e.x, e.y, e.r + 8 + Math.sin(performance.now() / 120) * 3, 0, 7); g.fill(); }
    g.fillStyle = e.flash > 0 ? '#fff' : (e.kind === 'boss' || e.kind === 'illusion') ? (e.kind === 'boss' && e.invuln > 0 ? '#5a4a50' : BOSS_COLOR[e.stage || (e.mimic && e.mimic.stage)] || '#8e1b22') : e.kind === 'eye' ? '#d8c070' : e.kind === 'furnace' ? '#c0501e' : e.kind === 'corpse' ? (e.risen ? '#6f7a5c' : '#8a9370') : e.kind === 'tomb' ? '#6b6a72' : (e.kind === 'charger' ? '#d8343a' : '#a0242e');
    if (e.kind === 'tomb') { g.fillRect(e.x - e.r * 0.8, e.y - e.r * 1.2, e.r * 1.6, e.r * 2); g.beginPath(); g.arc(e.x, e.y - e.r * 1.2, e.r * 0.8, Math.PI, 0); g.fill(); g.strokeStyle = '#2a2a30'; g.lineWidth = 2; g.strokeRect(e.x - e.r * 0.8, e.y - e.r * 1.2, e.r * 1.6, e.r * 2); }
    else { g.beginPath(); g.arc(e.x, e.y, e.r, 0, 7); g.fill(); }
    g.strokeStyle = e.kind === 'tomb' ? 'transparent' : '#3a0b0e'; g.lineWidth = 2; g.stroke();
    if (e.burn > 0) { g.strokeStyle = '#ff7a3a'; g.lineWidth = 2; g.beginPath(); g.arc(e.x, e.y, e.r + 3, 0, 7); g.stroke(); }
    if (e.slow > 0) { g.strokeStyle = '#7fd4ff'; g.lineWidth = 2; g.beginPath(); g.arc(e.x, e.y, e.r + 6, 0, 7); g.stroke(); }
    if (e.kind === 'shooter') { g.fillStyle = '#ffb0a0'; g.beginPath(); g.arc(e.x, e.y, 5, 0, 7); g.fill(); }
    // 체력 막대
    if (e.hp < e.maxHp && e.kind !== 'boss' && e.kind !== 'illusion') {
      g.fillStyle = '#000'; g.fillRect(e.x - 16, e.y - e.r - 9, 32, 4);
      g.fillStyle = '#e04a4a'; g.fillRect(e.x - 16, e.y - e.r - 9, 32 * e.hp / e.maxHp, 4);
    }
  }

  // 공격 예고: 점점 차오르는 선(돌진 경로·조준선)
  function telegraph(g, x, y, aim, len, w, prog) {
    g.save(); g.translate(x, y); g.rotate(aim);
    g.fillStyle = 'rgba(255,60,60,0.13)'; g.fillRect(0, -w / 2, len, w);
    g.fillStyle = `rgba(255,70,70,${0.25 + prog * 0.45})`; g.fillRect(0, -w / 2, len * prog, w);
    g.restore();
  }

  function shot(g, b) {
    g.fillStyle = '#ff7a5a'; g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.fill();
    g.fillStyle = '#ffe0c0'; g.beginPath(); g.arc(b.x, b.y, b.r * 0.45, 0, 7); g.fill();
  }

  function slash(g, s) {
    const a = s.t / s.max;
    g.strokeStyle = s.power ? `rgba(255,211,106,${a})` : `rgba(220,235,255,${a})`;
    g.lineWidth = s.power ? 8 : 5;
    const R = s.range || CFG.attack.range, A = s.arc || CFG.attack.arc;
    g.beginPath(); g.arc(s.x, s.y, R - 8, s.dir - A / 2, s.dir + A / 2); g.stroke();
  }

  function wave(g, w) {   // 궁극기 충격파 한 겹
    if (w.delay > 0) return;
    const a = Math.max(0, 1 - w.r / CFG.ult.maxR);
    g.fillStyle = `rgba(140,190,255,${0.18 * a})`; g.beginPath(); g.arc(w.x, w.y, w.r, 0, 7); g.fill();
    g.strokeStyle = `rgba(235,245,255,${a})`; g.lineWidth = 10 * a + 2; g.beginPath(); g.arc(w.x, w.y, w.r, 0, 7); g.stroke();
  }
  function slam(g, s, k) {   // 내려찍기 예고: 원 안쪽이 차오름
    g.fillStyle = 'rgba(255,60,60,0.12)'; g.beginPath(); g.arc(s.x, s.y, s.r, 0, 7); g.fill();
    g.fillStyle = `rgba(255,70,70,${0.2 + k * 0.4})`; g.beginPath(); g.arc(s.x, s.y, s.r * k, 0, 7); g.fill();
    g.strokeStyle = 'rgba(255,90,90,0.7)'; g.lineWidth = 2; g.beginPath(); g.arc(s.x, s.y, s.r, 0, 7); g.stroke();
  }
  function hazRing(g, h) {   // 보스 원형 충격파
    g.strokeStyle = h.soft ? 'rgba(255,150,120,0.5)' : 'rgba(255,90,70,0.85)'; g.lineWidth = h.band * 2;
    g.beginPath(); g.arc(h.x, h.y, h.r, 0, 7); g.stroke();
  }
  function ringTell(g, b, k) {   // 충격파 예고: 보스 주위로 붉은 원이 모임
    g.strokeStyle = `rgba(255,80,60,${0.3 + k * 0.6})`; g.lineWidth = 3;
    g.beginPath(); g.arc(b.x, b.y, b.r + 60 * (1 - k) + 6, 0, 7); g.stroke();
  }
  function bossBar(g, w, h, b) {   // 화면 아래쪽 보스 체력
    const bw = Math.min(420, w * 0.5), x = (w - bw) / 2, y = h - 26;
    g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(x - 2, y - 2, bw + 4, 10);
    g.fillStyle = b.invuln > 0 ? '#777' : '#b02a2a'; g.fillRect(x, y, bw * Math.max(0, b.hp) / b.maxHp, 6);
    g.fillStyle = 'rgba(230,220,200,0.85)'; g.font = '13px ' + FONT; g.textAlign = 'left'; g.fillText(BOSSES[b.stage || 1].name, x, y - 6);
  }
  function ending(g, w, h, kind, t, lines = []) {   // 잔잔한 끝 화면: 천천히 어두워지고 글자가 서서히 떠오름
    t = Math.max(0, t); const dark = Math.min(1, t / 2.2), txt = Math.max(0, Math.min(1, (t - 0.7) / 1.6));
    g.fillStyle = `rgba(0,0,0,${0.55 * dark})`; g.fillRect(0, 0, w, h);
    const bandH = 70; g.fillStyle = `rgba(0,0,0,${0.6 * txt})`; g.fillRect(0, h / 2 - bandH / 2, w, bandH);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = kind === 'won' ? `rgba(225,200,140,${txt})` : `rgba(170,30,35,${txt})`;
    g.font = '34px ' + FONT;
    g.fillText(kind === 'won' ? '쓰러뜨렸다' : '쓰러졌다', w / 2, h / 2 + 2);
    g.font = '13px ' + FONT; lines.forEach((l, i) => { g.fillStyle = `rgba(225,205,150,${txt * 0.9})`; g.fillText(l, w / 2, h / 2 + 34 + i * 18); });
    if (t > 1.8) { g.fillStyle = `rgba(200,200,200,${Math.min(0.6, (t - 1.8) * 0.6)})`; g.font = '13px ' + FONT; g.fillText('눌러서 다시', w / 2, h / 2 + 46 + lines.length * 18); }
    g.textBaseline = 'alphabetic';
  }
  // 스킬 아이콘 자동 생성: 모양 기호 + 성질 색. 성질이 여러 개면(궁극기) 테두리에 색 점
  function skillIcon(g, x, y, size, shape, els) {
    const c = ELEMENTS[els[0]].color, s = size / 2;
    g.save(); g.translate(x, y);
    g.fillStyle = 'rgba(10,12,20,0.85)'; g.beginPath(); g.arc(0, 0, s, 0, 7); g.fill();
    g.strokeStyle = c; g.fillStyle = c; g.lineWidth = Math.max(2, s * 0.14); g.lineCap = 'round';
    if (shape === 'bolt') { g.beginPath(); g.arc(s * 0.2, 0, s * 0.28, 0, 7); g.fill(); g.beginPath(); g.moveTo(-s * 0.6, 0); g.lineTo(-s * 0.1, 0); g.stroke(); }
    if (shape === 'fan') for (let i = -1; i <= 1; i++) { const a = i * 0.45 - 0.0; g.beginPath(); g.moveTo(-s * 0.45, 0); g.lineTo(-s * 0.45 + Math.cos(a) * s, Math.sin(a) * s); g.stroke(); }
    if (shape === 'nova') { g.beginPath(); g.arc(0, 0, s * 0.55, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 0, s * 0.16, 0, 7); g.fill(); }
    if (shape.startsWith('J:')) { g.font = `bold ${Math.round(s * 0.9)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(shape.slice(2), 0, s * 0.05); g.textBaseline = 'alphabetic'; }
    if (shape === 'spirit') { g.beginPath(); g.arc(-s * 0.1, s * 0.05, s * 0.32, 0, 7); g.fill(); g.beginPath(); g.arc(s * 0.45, -s * 0.4, s * 0.12, 0, 7); g.fill(); g.beginPath(); g.arc(-s * 0.55, -s * 0.45, s * 0.09, 0, 7); g.fill(); }
    if (shape === 'cleave') { g.beginPath(); g.arc(-s * 0.3, 0, s * 0.7, -1, 1); g.stroke(); }
    if (shape === 'spin') { g.beginPath(); g.arc(0, 0, s * 0.55, 0.3, 5.6); g.stroke(); g.beginPath(); g.moveTo(s * 0.55, -s * 0.25); g.lineTo(s * 0.55, s * 0.15); g.stroke(); }
    if (shape === 'dagger') { for (const o of [-0.22, 0.22]) { g.beginPath(); g.moveTo(-s * 0.5, o * s); g.lineTo(s * 0.55, o * s); g.stroke(); } }
    if (shape === 'sprite') { g.beginPath(); g.arc(0, 0, s * 0.3, 0, 7); g.fill(); g.beginPath(); g.arc(0, 0, s * 0.55, 0, 7); g.stroke(); }
    if (shape === 'fist') { g.fillRect(-s * 0.3, -s * 0.45, s * 0.6, s * 0.75); g.fillRect(-s * 0.55, s * 0.3, s * 1.1, s * 0.15); }
    if (shape === 'charge') { g.beginPath(); g.moveTo(s * 0.6, 0); g.lineTo(-s * 0.4, -s * 0.4); g.lineTo(-s * 0.15, 0); g.lineTo(-s * 0.4, s * 0.4); g.fill(); }
    if (shape === 'smash') { g.fillRect(-s * 0.35, -s * 0.5, s * 0.7, s * 0.5); g.fillRect(-s * 0.55, s * 0.25, s * 1.1, s * 0.18); }
    if (shape === 'flock') { for (const [x, y] of [[-0.3, -0.2], [0.2, -0.35], [0.1, 0.25]]) { g.beginPath(); g.moveTo(x * s - s * 0.15, y * s); g.lineTo(x * s, y * s + s * 0.1); g.lineTo(x * s + s * 0.15, y * s); g.stroke(); } }
    if (shape === 'stomp') { g.fillRect(-s * 0.45, s * 0.1, s * 0.9, s * 0.25); for (const x of [-0.35, 0, 0.35]) g.fillRect(x * s - s * 0.08, -s * 0.4, s * 0.16, s * 0.45); }
    if (shape === 'totem') { g.fillRect(-s * 0.08, -s * 0.1, s * 0.16, s * 0.7); g.fillRect(-s * 0.32, -s * 0.6, s * 0.64, s * 0.5); }
    if (shape === 'lance') { g.beginPath(); g.moveTo(-s * 0.65, 0); g.lineTo(0, -s * 0.22); g.lineTo(s * 0.7, 0); g.lineTo(0, s * 0.22); g.closePath(); g.fill(); }
    if (els.length > 1) els.forEach((k, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / els.length; g.fillStyle = ELEMENTS[k].color; g.beginPath(); g.arc(Math.cos(a) * s * 0.85, Math.sin(a) * s * 0.85, s * 0.13, 0, 7); g.fill(); });
    g.lineWidth = 1.5; g.strokeStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.arc(0, 0, s, 0, 7); g.stroke();
    g.restore();
  }
  function pshot(g, b) {
    const c = b.els.length ? ELEMENTS[b.els[0]].color : '#d8d4ff';
    if (b.beast) { g.save(); g.translate(b.x, b.y); g.rotate(b.dir); g.fillStyle = c; g.globalAlpha = 0.85; g.beginPath(); g.moveTo(b.r + 6, 0); g.lineTo(-b.r, -b.r * 0.8); g.lineTo(-b.r * 0.5, 0); g.lineTo(-b.r, b.r * 0.8); g.fill(); g.restore(); g.globalAlpha = 1; return; }
    g.fillStyle = c; g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.arc(b.x, b.y, b.r * 0.4, 0, 7); g.fill();
  }
  function spirit(g, s) {   // 정령: 작은 빛 구슬
    const c = s.els.length ? ELEMENTS[s.els[0]].color : '#ffc0e4';
    g.fillStyle = c; g.globalAlpha = 0.35; g.beginPath(); g.arc(s.x, s.y, 10, 0, 7); g.fill(); g.globalAlpha = 1;
    g.beginPath(); g.arc(s.x, s.y, 5, 0, 7); g.fill();
  }
  function summon(g, s, taunt) {   // 늑대: 작은 세모, 골렘: 큰 회색 네모 (+체력)
    const c = ELEMENTS[s.els[0]].color;
    if (s.kind === 'wolf') { g.fillStyle = '#c9c2b0'; g.beginPath(); g.moveTo(s.x + 11, s.y); g.lineTo(s.x - 8, s.y - 8); g.lineTo(s.x - 8, s.y + 8); g.fill(); g.strokeStyle = c; g.lineWidth = 2; g.stroke(); return; }
    const R = s.giant > 0 ? 26 : 18;
    if (taunt) { g.strokeStyle = 'rgba(255,200,120,0.6)'; g.lineWidth = 2; g.beginPath(); g.arc(s.x, s.y, R + 10 + Math.sin(performance.now() / 90) * 3, 0, 7); g.stroke(); }
    g.fillStyle = '#6d6a74'; g.fillRect(s.x - R, s.y - R, R * 2, R * 2); g.strokeStyle = c; g.lineWidth = 3; g.strokeRect(s.x - R, s.y - R, R * 2, R * 2);
    g.fillStyle = '#000'; g.fillRect(s.x - R, s.y - R - 8, R * 2, 4); g.fillStyle = '#9ad'; g.fillRect(s.x - R, s.y - R - 8, R * 2 * Math.max(0, s.hp) / s.maxHp, 4);
  }
  function king(g, K) {   // 정령왕: 내 뒤에 뜬 큰 빛
    const c = ELEMENTS[K.els[0]].color; g.globalAlpha = 0.3; g.fillStyle = c; g.beginPath(); g.arc(K.x, K.y, 22, 0, 7); g.fill(); g.globalAlpha = 1;
    g.fillStyle = c; g.beginPath(); g.arc(K.x, K.y, 10, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(K.x - 9, K.y - 18, 18, 4);
  }
  function mark(g, e) {   // 소환사 표식: 적 둘레 분홍 점선
    g.strokeStyle = '#ff9ad0'; g.lineWidth = 2; g.setLineDash([4, 4]); g.beginPath(); g.arc(e.x, e.y, e.r + 9, 0, 7); g.stroke(); g.setLineDash([]);
  }
  function clone(g, c, size) { g.globalAlpha = 0.45; g.fillStyle = '#7f6bff'; g.fillRect(c.x - size / 2, c.y - size / 2, size, size); g.globalAlpha = 1; }
  function guard(g, p, G) {   // 방패: 정면 호 / 자세: 둘레 원
    g.strokeStyle = G.omni ? 'rgba(255,220,140,0.6)' : (G.age < 0.3 ? '#ffe9a8' : 'rgba(255,220,140,0.7)'); g.lineWidth = 5;
    g.beginPath(); if (G.omni) g.arc(p.x, p.y, 26, 0, 7); else g.arc(p.x, p.y, 24, G.dir - 0.9, G.dir + 0.9); g.stroke();
  }
  function totem(g, t) {   // 토템: 작은 기둥 + 범위 원
    const c = ELEMENTS[t.els[0]].color;
    g.strokeStyle = c; g.globalAlpha = 0.35; g.lineWidth = 1.5; g.beginPath(); g.arc(t.x, t.y, t.r, 0, 7); g.stroke(); g.globalAlpha = 1;
    g.fillStyle = '#5b4a3a'; g.fillRect(t.x - 4, t.y - 4, 8, 18); g.fillStyle = c; g.fillRect(t.x - 9, t.y - 18, 18, 14);
  }
  function rune(g, r) {   // 내 마법진(파란색, 보스 예고의 빨강과 구분) / 골렘 주먹은 땅에서 솟는 돌
    const k = 1 - r.t / r.max, c = ELEMENTS[r.els[0]].color;
    if (r.fist) { g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.arc(r.x, r.y, r.r * 0.6, 0, 7); g.fill();
      g.fillStyle = '#7a7684'; const h = 30 * k; g.fillRect(r.x - 12, r.y - h, 24, h); g.strokeStyle = c; g.lineWidth = 2; g.strokeRect(r.x - 12, r.y - h, 24, h); return; }
    g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); g.arc(r.x, r.y, r.r, 0, 7); g.stroke();
    g.globalAlpha = 0.25; g.fillStyle = c; g.beginPath(); g.arc(r.x, r.y, r.r * k, 0, 7); g.fill(); g.globalAlpha = 1;
  }
  function cooldown(g, x, y, r, frac, left) {   // 쿨타임 표시 (잘 보이게)
    g.fillStyle = 'rgba(0,0,0,0.55)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 4; g.lineCap = 'butt';
    g.beginPath(); g.arc(x, y, r - 3, -Math.PI / 2, -Math.PI / 2 + (1 - frac) * Math.PI * 2); g.stroke();
    g.fillStyle = '#fff'; g.font = `bold ${Math.round(r * 0.6)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(left < 1 ? left.toFixed(1) : String(Math.ceil(left)), x, y); g.textBaseline = 'alphabetic';
  }
  function nova(g, f) {
    const k = 1 - f.t / f.max, r = f.R * Math.min(1, k * 2);
    g.globalAlpha = 1 - k; g.strokeStyle = f.color; g.lineWidth = 6; g.beginPath(); g.arc(f.x, f.y, r, 0, 7); g.stroke();
    g.globalAlpha = (1 - k) * 0.2; g.fillStyle = f.color; g.beginPath(); g.arc(f.x, f.y, r, 0, 7); g.fill(); g.globalAlpha = 1;
  }
  function zap(g, f) {
    g.strokeStyle = `rgba(255,228,90,${f.t / f.max})`; g.lineWidth = 3; g.beginPath(); g.moveTo(f.x, f.y);
    const mx = (f.x + f.x2) / 2 + (Math.random() - 0.5) * 20, my = (f.y + f.y2) / 2 + (Math.random() - 0.5) * 20;
    g.lineTo(mx, my); g.lineTo(f.x2, f.y2); g.stroke();
  }
  function charge(g, p, k) {   // 궁극기 시전: 빛이 모여듦 (이 동안 무방비)
    const r = 70 * (1 - k) + 18;
    g.strokeStyle = `rgba(160,200,255,${0.3 + k * 0.6})`; g.lineWidth = 3;
    g.beginPath(); g.arc(p.x, p.y, r, 0, 7); g.stroke();
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + k * 4; g.fillStyle = '#cfe0ff'; g.fillRect(p.x + Math.cos(a) * r - 2, p.y + Math.sin(a) * r - 2, 4, 4); }
  }
  function ring(g, f) {   // 저스트 회피 고리
    const k = 1 - f.t / f.max;
    g.strokeStyle = `rgba(255,211,106,${1 - k})`; g.lineWidth = 4; g.beginPath(); g.arc(f.x, f.y, 20 + k * 70, 0, 7); g.stroke();
  }
  function spark(g, f) {   // 타격 불꽃 (dim = 무적이라 튕겨남)
    const k = 1 - f.t / f.max;
    g.fillStyle = f.dim ? `rgba(150,150,160,${1 - k})` : `rgba(255,240,210,${1 - k})`;
    for (let i = -2; i <= 2; i++) { const a = f.dir + i * 0.45, d = 8 + k * 26; g.fillRect(f.x + Math.cos(a) * d - 2, f.y + Math.sin(a) * d - 2, 4, 4); }
  }
  function edge(g, w, h, kind, a) {   // 화면 가장자리 빛 (글자 대신 신호)
    const c = kind === 'hurt' ? '220,40,40' : kind === 'just' ? '255,200,90' : kind === 'poison' ? '110,190,70' : '170,210,255';
    const gr = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.7);
    gr.addColorStop(0, `rgba(${c},0)`); gr.addColorStop(1, `rgba(${c},${0.5 * a})`);
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  }

  function dodgeTrail(g, t) {
    g.fillStyle = `rgba(61,123,255,${t.a * 0.35})`; g.fillRect(t.x - 13, t.y - 13, 26, 26);
  }

  function popText(g, f) {
    g.globalAlpha = Math.min(1, f.t * 3); g.fillStyle = f.color; g.font = `bold ${f.size}px ${FONT}`;
    g.textAlign = 'center'; g.fillText(f.text, f.x, f.y); g.globalAlpha = 1;
  }

  // 공방 미리보기: ①(가는 길)이 어디에 닿고, 그 자리에서 ②가 어떻게 터지는지 작은 그림으로 반복
  function fusePreview(g, W, H, a, b, t, col) {
    const T = t % 2.2, P = { x: 40, y: H / 2 }, E = [{ x: W - 70, y: H * 0.25 }, { x: W - 45, y: H / 2 }, { x: W - 70, y: H * 0.75 }];
    if (a === 'spin' || a === 'cleave') P.x = W - 120;
    g.clearRect(0, 0, W, H); g.fillStyle = '#0b0d14'; g.fillRect(0, 0, W, H);
    const lerp = (p, q, k) => ({ x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k });
    const dot = (q, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(q.x, q.y, r, 0, 7); g.fill(); };
    const ring = (q, r, c, al) => { g.globalAlpha = al; g.strokeStyle = c; g.lineWidth = 3; g.beginPath(); g.arc(q.x, q.y, r, 0, 7); g.stroke(); g.globalAlpha = 1; };
    const k1 = Math.min(1, T / 0.6);   // ① 진행
    let hits = [], me = P;
    if (a === 'bolt' || a === 'dagger' || a === 'sprite') { const s = a === 'sprite' ? { x: P.x + 18, y: P.y - 22 } : P; if (a === 'sprite') dot(s, 6, '#9cf0d8');
      if (k1 < 1) dot(lerp(s, E[0], k1), a === 'dagger' ? 3 : 5, col); hits = [E[0]]; }
    if (a === 'fan') { E.forEach(e => k1 < 1 && dot(lerp(P, e, k1), 4, col)); hits = E; }
    if (a === 'lance') { me = lerp(P, { x: W - 110, y: P.y }, k1); g.globalAlpha = 0.3; g.fillStyle = col; g.fillRect(P.x, P.y - 3, me.x - P.x, 6); g.globalAlpha = 1;
      hits = [0.35, 0.65, 1].map(k => lerp(P, { x: W - 110, y: P.y }, k)); }
    if (a === 'charge') { if (k1 < 1) { const q = lerp(P, { x: W + 10, y: P.y }, k1); g.fillStyle = col; g.beginPath(); g.moveTo(q.x + 9, q.y); g.lineTo(q.x - 7, q.y - 7); g.lineTo(q.x - 7, q.y + 7); g.fill(); } hits = [E[1]]; }
    if (a === 'nova') { if (k1 < 1) ring(P, k1 * (W - 60), col, 1 - k1); hits = E; }
    if (a === 'spin') { if (k1 < 1) ring(P, 20 + k1 * 70, col, 1 - k1); hits = E; }
    if (a === 'cleave') { if (k1 < 1) { g.globalAlpha = 1 - k1; g.strokeStyle = col; g.lineWidth = 4; g.beginPath(); g.arc(P.x, P.y, 85, -1.1, 1.1); g.stroke(); g.globalAlpha = 1; } hits = E; }
    if (a === 'fist') { if (k1 > 0.4 && k1 < 1) { g.fillStyle = col; g.fillRect(E[0].x - 7, E[0].y - 18 * (k1 - 0.4) / 0.6, 14, 18 * (k1 - 0.4) / 0.6); } hits = [E[0]]; }
    E.forEach(e => dot(e, 9, '#8a3a3a'));
    g.fillStyle = '#e8e2d4'; g.fillRect(me.x - 7, me.y - 7, 14, 14);
    if (!b || T < 0.6) return;
    const k2 = Math.min(1, (T - 0.6) / 0.6), next = q => E.find(e => e !== q && Math.hypot(e.x - q.x, e.y - q.y) > 5) || E[1];
    for (const h of hits) {   // ② 터짐
      dot(h, 3, '#fff');
      if (b === 'nova' || b === 'spin') ring(h, 8 + k2 * 30, '#ffd88a', 1 - k2);
      if (b === 'cleave') { g.globalAlpha = 1 - k2; g.strokeStyle = '#ffd88a'; g.lineWidth = 3; g.beginPath(); g.arc(h.x, h.y, 26, -1, 1); g.stroke(); g.globalAlpha = 1; }
      if (b === 'bolt' || b === 'dagger' || b === 'charge' || b === 'lance') { const n = next(h); if (k2 < 1) dot(lerp(h, n, k2), b === 'charge' ? 6 : 4, '#ffd88a');
        if (b === 'lance') { g.globalAlpha = 1 - k2; g.strokeStyle = '#ffd88a'; g.lineWidth = 3; g.beginPath(); g.moveTo(h.x, h.y); g.lineTo(n.x, n.y); g.stroke(); g.globalAlpha = 1; } }
      if (b === 'fan') [-0.5, 0, 0.5].forEach(o => k2 < 1 && dot({ x: h.x + Math.cos(o + Math.PI) * 30 * k2, y: h.y + Math.sin(o + Math.PI) * 30 * k2 }, 3, '#ffd88a'));
      if (b === 'fist') { const q = next(h); g.fillStyle = '#ffd88a'; g.fillRect(q.x - 6, q.y - 16 * k2, 12, 16 * k2); }
      if (b === 'sprite') dot({ x: h.x, y: h.y - 14 * k2 }, 5, '#9cf0d8');
    }
  }

  function bossShield(g, b) {   // 녹슨 방패: 앞쪽 두꺼운 호
    g.strokeStyle = '#8a6a48'; g.lineWidth = 9; g.beginPath(); g.arc(b.x, b.y, b.r + 8, b.aim - CFG.boss.shield.arc * 0.75, b.aim + CFG.boss.shield.arc * 0.75); g.stroke();
    g.strokeStyle = '#c49a62'; g.lineWidth = 2; g.beginPath(); g.arc(b.x, b.y, b.r + 12, b.aim - CFG.boss.shield.arc * 0.7, b.aim + CFG.boss.shield.arc * 0.7); g.stroke();
  }
  return { bossShield, fusePreview, room, torch, darkness, player, shatter, spotLabel, spirit, summon, mark, king, totem, clone, guard, rune, cooldown, enemy, telegraph, shot, slash, wave, skillIcon, pshot, nova, zap, charge, slam, hazRing, ringTell, bossBar, ending, ring, spark, edge, dodgeTrail, popText };
})();
