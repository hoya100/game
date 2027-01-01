// 그림은 전부 여기서만 그린다. 나중에 도트 그림으로 바꿀 때 이 파일만 교체.
// 지금은 단순 도형: 주인공 파란 네모, 적 빨간 원.
'use strict';
const BOSS_COLOR = { 1: '#8e1b22', 2: '#5e6b4a', 3: '#2e5a7a', 4: '#7a7a88', 5: '#5a3a7a', 6: '#a8401a', 7: '#30303c', 8: '#6a4a8a', 9: '#d8d0b0', 10: '#b0902a' };
const ART = (() => {
  const roomCache = new Map(); let darkCv = null;

  // ---------------- 3/4 시점 ----------------
  // 바닥은 세로로 눌린 면(floorT)에, 벽·기둥·사람은 세워서 그린다. 벽은 위쪽 벽의 앞면이 보이고, 아래쪽 벽은 낮은 턱만.
  const isWall = c => c === '#' || c === 'T' || c === 'G' || c === 'Q';
  const hash = (x, y) => ((x * 73856093) ^ (y * 19349663)) >>> 0;
  function floor(g, map) {   // 도트 바닥(pixel.js): 단계마다 판석 짜임·색·장식이 다르다
    g.imageSmoothingEnabled = false; g.drawImage(PIX.floor(map), 0, 0, ROOM_W * TILE, ROOM_H * TILE); g.imageSmoothingEnabled = true;
  }
  function brickFace(g, x0, y0, x1, y1, seed) {   // 벽 앞면: 벽돌 줄
    g.fillStyle = '#34333d'; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    const rows = Math.max(2, Math.round((y1 - y0) / 14)), rh = (y1 - y0) / rows, bw = (x1 - x0) / 2;
    for (let i = 0; i < rows; i++) { const off = (i + seed) % 2 ? bw / 2 : 0;
      for (let b = -1; b < 3; b++) { const bx = x0 + off + b * bw + 1.5, ex = Math.min(x1, bx + bw - 3), sx = Math.max(x0, bx); if (ex > sx) { g.fillStyle = (i + b + seed) % 3 ? '#46454f' : '#403f49'; g.fillRect(sx, y0 + i * rh + 1.5, ex - sx, rh - 3); } } }
    g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(x0, y1 - Math.max(3, rh * 0.35), x1 - x0, Math.max(3, rh * 0.35));
  }
  function walls(g, map, V, which, t) {
    const T = TILE, z = V.z, last = map.length - 1, gate = typeof spots !== 'undefined' ? spots.find(s => s.id === 'gate') : null;
    const CW = g.canvas.width, CH = g.canvas.height; VIEW_Z = z;
    for (let ty = 0; ty <= last; ty++) {
      if (typeof which === 'number') { if (ty !== which || ty === last) continue; }   // v6.2: 한 줄만(발 위치 순서에 끼워 그림)
      else if ((which === 'back') === (ty === last)) continue;
      if (V.sy((ty + 1) * T) < -4 || V.sy(ty * T) - VIEW.wallH * z * 2.2 > CH) continue;   // 화면 밖 줄은 건너뜀
      const gates = [];
      for (let tx = 0; tx < map[ty].length; tx++) {
        const ch = map[ty][tx]; if (!isWall(ch)) continue;
        const Hh = (ty === last ? VIEW.lipH : VIEW.wallH) * z, x0 = Math.floor(V.sx(tx * T)), x1 = Math.ceil(V.sx((tx + 1) * T));
        if (ch === 'Q' && map[ty][tx - 1] !== 'Q') { const n = [...map[ty].slice(tx)].findIndex(c => c !== 'Q'); gates.push([x0, V.sy((ty + 1) * T), (x1 - x0) * (n < 0 ? map[ty].length - tx : n), Hh]); }   // v8.1: 줄을 다 그린 뒤에 그린다(옆 칸 벽이 창살을 덮지 않게, 첫 칸이 화면 밖이어도)
        if (x1 < -4 || x0 > CW) continue;
        const yb = V.sy((ty + 1) * T), yt0 = V.sy(ty * T) - Hh, yt1 = yb - Hh;
        const below = ty < last ? map[ty + 1][tx] : null, face = ty === last || !isWall(below) || ty + 1 === last;
        if (face) {
          PIX.drawFace(g, x0, yt1, x1, yb, tx, ty, ty === last);
          if (ch === 'G') {   // v7.2 문: 각진 도트 돌 아치(계단식 윗변), 던전 입구는 아래로 내려가는 계단, 보스 앞은 도트 안개, 방을 비우기 전엔 창살
            const top = yt1 + (yb - yt1) * 0.1, open = gate && gate.fog ? 'fog' : S.mode === 'town' ? 'stairs' : 'dark';
            dotDoor(g, x0, x1, top, yb, t, open, S.mode === 'dungeon' && !S.cleared, Math.max(2, Math.round(3 * z)));
          }
        }
        // 윗면(벽 꼭대기)
        if (map.cave) {   // v6.2b 동굴: 벽 윗면은 제자리(바닥 높이)에 칠흑으로. 걸을 수 있는 바닥을 덮어 빈 곳처럼 보이지 않게
          if (face) { g.fillStyle = '#060508'; g.fillRect(x0, yt1 - 3 * z, x1 - x0, 3 * z + 0.5); PIX.drawCap(g, x0, yt1 - 3 * z, x1, yt1 + 0.5, tx, ty, map); }
          else PIX.drawCap(g, x0, V.sy(ty * T), x1, yb + 0.5, tx, ty, map);
        } else
        PIX.drawCap(g, x0, yt0, x1, yt1 + 0.5, tx, ty, map);
      }
      for (const q of gates) castleGate(g, q[0], q[1], q[2], q[3], t);
    }
  }
  // v6.2 성문(Q 칸 여러 개): 벽보다 높은 돌 아치 + 내려진 녹슨 쇠창살. 보스방 위쪽 벽
  function castleGate(g, x0, yb, w, Hh, t) {   // v7.2 도트 성문: 계단식 돌 아치 + 각진 쇠창살
    const u = Math.max(2, Math.round(3 * (VIEW_Z || 1))), h = Hh * 2.1;
    dotDoor(g, x0 - u * 3, x0 + w + u * 3, yb - h, yb, t, 'dark', 'gate', u, true);
  }
  // ---- v7.2 도트 문 ----
  // 칸(u px) 격자에 문틀을 찍는다: 열린 곳(위쪽 모서리를 계단식으로 깎음) / 돌틀 2칸(돌 덩어리마다 밝기 다름, 위·왼쪽 빛, 오른쪽·아래 그늘) / 검은 외곽선 / 머릿돌
  const BYR = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
  const hsh2 = (a, b) => { let n = (a * 374761393 + b * 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  let VIEW_Z = 1;
  function dotDoor(g, X0, X1, Y0, Yb, t, open, bars, u, big) {
    const C = Math.max(8, Math.round((X1 - X0) / u)), Rw = Math.max(8, Math.round((Yb - Y0) / u)), ox = Math.round((X0 + X1) / 2 - C * u / 2), oy = Math.round(Yb - Rw * u);
    const F = big ? 3 : 2, oL = F + (big ? 1 : 1), oR = C - oL, oT = F + 1, steps = big ? 3 : 2, sw = big ? 2 : Math.max(1, Math.round((oR - oL) / 6));
    const topOf = i => { const d = Math.min(i - oL, oR - 1 - i); return oT + Math.max(0, steps - Math.floor(d / sw)); };   // 계단식 윗변
    const isOpen = (i, j) => i >= oL && i < oR && j >= topOf(i) && j < Rw;
    const isFrame = (i, j) => { if (isOpen(i, j) || i < 0 || i >= C || j < 0 || j >= Rw) return false; for (let dy = -F; dy <= F; dy++) for (let dx = -F; dx <= F; dx++) if (isOpen(i + dx, j + dy)) return true; return false; };
    const R = (i, j, w, h, c) => { g.fillStyle = c; g.fillRect(ox + i * u, oy + j * u, w * u, h * u); };
    const STONE = ['#2a2830', '#3a3742', '#4a4653', '#5c5866', '#726e7c', '#8e8a98'];
    for (let j = -1; j <= Rw; j++) for (let i = -1; i <= C; i++) {
      if (isFrame(i, j)) {
        const bi = Math.floor((i + (Math.floor(j / 2) % 2) * 1) / 2), bj = Math.floor(j / 2), base = 2 + Math.floor(hsh2(bi, bj) * 2);   // 돌 덩어리(2×2칸, 줄마다 엇갈림)
        let lv = base; if (!isFrame(i, j - 1) && !isOpen(i, j - 1)) lv += 2; else if (!isFrame(i - 1, j) && !isOpen(i - 1, j)) lv += 1;
        if (isOpen(i + 1, j) || isOpen(i, j + 1)) lv -= 1; if (!isFrame(i + 1, j) && !isOpen(i + 1, j)) lv -= 1;
        if ((i + (Math.floor(j / 2) % 2)) % 2 === 1 && j % 2 === 1) lv -= 1;   // 줄눈
        R(i, j, 1, 1, STONE[Math.max(0, Math.min(5, lv))]);
      } else if (!isOpen(i, j) && (isFrame(i - 1, j) || isFrame(i + 1, j) || isFrame(i, j - 1))) R(i, j, 1, 1, '#08070a');   // 검은 외곽선
    }
    { const kx = Math.floor(C / 2) - 1; R(kx, oT - F, 2, F, '#5c5866'); R(kx, oT - F, 2, 1, '#848090'); R(kx + 1, oT - F + 1, 1, F - 1, '#3c3944'); }   // 머릿돌
    // 열린 곳
    const tt = Math.floor(t * 8);
    for (let j = 0; j < Rw; j++) for (let i = oL; i < oR; i++) { if (!isOpen(i, j)) continue;
      const depth = (j - topOf(i)) / (Rw - oT); let c = '#030305';
      if (open === 'stairs') { const st = Math.floor(depth * 5); if (j >= topOf(i) + 1 && (j - oT) % 3 === 0 && i > oL && i < oR - 1) c = ['#1a1a22', '#16161d', '#121218', '#0e0e13', '#0a0a0e'][Math.min(4, st)]; else if ((j - oT) % 3 === 1) c = '#060608'; }
      R(i, j, 1, 1, c);
      if (open === 'fog' || open === 'stairs') {   // 도트 안개: 아래에서 위로 흐르는 덩어리, 점 섞기 3단
        const n = 0.5 + 0.5 * Math.sin(i * 0.9 + tt * 0.35 + Math.sin(j * 0.7 - tt * 0.5) * 1.6) * Math.sin(j * 0.45 - tt * 0.3), I = (open === 'fog' ? 0.55 + 0.45 * depth : 0.4 + 0.3 * depth) * n;
        const q = Math.floor(I * 3 + BYR[(j & 3) * 4 + (i & 3)] - 0.5); if (q > 0) R(i, j, 1, 1, ['#3a3e4a', '#7a808e', '#c8ccd6'][Math.min(2, q - 1)]);
      }
    }
    if (bars) {   // 창살: 3칸마다 세로, 가운데 가로 하나. 왼쪽 한 줄 밝게
      const top = oT, mid = Math.round((top + Rw) / 2), rust = bars === 'gate';
      for (let i = oL + 1; i < oR; i += 3) for (let j = topOf(i); j < Rw; j++) { R(i, j, 1, 1, rust ? '#4a3a2e' : '#4e4c58'); if (j > topOf(i)) R(i, j, 1, 1, rust ? (i % 2 ? '#7a5a3a' : '#5e4632') : '#6e6c7a'); }
      for (const jj of rust ? [mid - 3, mid + 2] : [mid]) for (let i = oL; i < oR; i++) if (isOpen(i, jj)) { R(i, jj, 1, 1, rust ? '#6a4c30' : '#5e5c6a'); R(i, jj + 1, 1, 1, rust ? '#3a2c22' : '#2e2c36'); }
    }
    R(0, Rw - 1, C, 1, 'rgba(0,0,0,0.35)');
  }
  // 안개 문: 부드러운 안개 덩어리가 아치 안에서 천천히 소용돌이친다(겹겹이, 가장자리 빛)
  let puff = null;
  function mkPuff() { const c = document.createElement('canvas'); c.width = c.height = 64; const d = c.getContext('2d'), gr = d.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(235,238,245,0.9)'); gr.addColorStop(0.5, 'rgba(220,225,235,0.35)'); gr.addColorStop(1, 'rgba(220,225,235,0)'); d.fillStyle = gr; d.fillRect(0, 0, 64, 64); return c; }
  function fogArch(g, cx, top, yb, w, t, a) {
    if (!puff) puff = mkPuff();
    g.save(); g.beginPath(); g.moveTo(cx - w / 2, yb); g.lineTo(cx - w / 2, top + w / 2); g.arc(cx, top + w / 2, w / 2, Math.PI, 0); g.lineTo(cx + w / 2, yb); g.closePath(); g.clip();
    const hgt = yb - top; g.fillStyle = `rgba(200,206,220,${0.22 * a})`; g.fillRect(cx - w / 2, top, w, hgt);
    for (let i = 0; i < 14; i++) { const ph = t * (0.18 + (i % 4) * 0.05) + i * 0.37, k = ph % 1, sx = cx + Math.sin(ph * 6.28 + i) * w * 0.32, sy = yb - k * hgt * 1.1, sz = w * (0.55 + 0.35 * Math.sin(i * 1.7 + t * 0.6));
      g.globalAlpha = a * (0.25 + 0.35 * Math.sin(k * Math.PI)); g.drawImage(puff, sx - sz / 2, sy - sz / 2, sz, sz); }
    g.globalAlpha = 1; g.restore();
    const gl = g.createRadialGradient(cx, yb - hgt * 0.4, 0, cx, yb - hgt * 0.4, w); gl.addColorStop(0, `rgba(230,235,255,${0.18 * a})`); gl.addColorStop(1, 'rgba(230,235,255,0)');
    g.fillStyle = gl; g.fillRect(cx - w, yb - hgt * 1.4, w * 2, hgt * 1.6);
  }
  function fogSpill(g, x, y, t, a = 1) {   // 안개 문 앞 바닥으로 흘러나온 안개(바닥 층)
    if (!puff) puff = mkPuff();
    for (let i = 0; i < 9; i++) { const ph = t * 0.12 + i * 0.29, k = ph % 1, px = x + Math.sin(i * 2.3 + t * 0.4) * 46, py = y + 10 + k * 70, sz = 60 + 40 * Math.sin(i + t * 0.5);
      g.globalAlpha = a * 0.28 * Math.sin(k * Math.PI); g.drawImage(puff, px - sz / 2, py - sz / 2, sz, sz); }
    g.globalAlpha = 1;
  }
  const propCache = new Map();
  function propList(map) {
    if (!propCache.has(map)) { const out = [];
      map.forEach((row, ty) => [...row].forEach((ch, tx) => { if ('PRFHCMY'.includes(ch)) out.push({ ch, tx, ty, x: tx * TILE + TILE / 2, y: (ty + 1) * TILE - 2 }); }));
      propCache.set(map, out); }
    return propCache.get(map);
  }
  function block(g, V, x0w, x1w, yFw, yBw, h, top, front, edge) {   // 바닥 사각형(x0~x1, 앞 yF·뒤 yB) 위에 높이 h인 상자
    const x0 = V.sx(x0w), x1 = V.sx(x1w), yf = V.sy(yFw), yb = V.sy(yBw), H = h * V.z;
    g.fillStyle = front; g.fillRect(x0, yf - H, x1 - x0, H);
    g.fillStyle = top; g.fillRect(x0, yb - H, x1 - x0, yf - yb);
    if (edge) { g.fillStyle = edge; g.fillRect(x0, yf - H, x1 - x0, Math.max(1.5, V.z * 1.5)); }
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x0, yf - Math.min(H, 4 * V.z), x1 - x0, Math.min(H, 4 * V.z));
    return { x0, x1, yf, yb, H };
  }
  function prop(g, o, V, t, p) {
    const T = TILE, px = o.tx * T, py = o.ty * T, z = V.z;
    if (o.ch === 'P') {   // 기둥: 뒤에 사람이 가려지면 반투명
      const behind = p && p.y < py && p.y > py - T * 1.6 && Math.abs(p.x - o.x) < T * 0.9;
      g.globalAlpha = behind ? 0.45 : 1;
      const x0 = V.sx(px + 6), x1 = V.sx(px + T - 6), yf = V.sy(py + T - 6), yb = V.sy(py + 6), H = VIEW.pillarH * z, u = (x1 - x0) / 12, spr = PIX.pillar();
      g.imageSmoothingEnabled = false; g.drawImage(spr, x0 - u, yf - H - (yf - yb), (x1 - x0) + 2 * u, H + (yf - yb)); g.imageSmoothingEnabled = true;
      g.globalAlpha = 1; return;
    }
    if (o.ch === 'R') {   // 무덤: 낮은 둥근 돌
      const x0 = V.sx(px + 9), x1 = V.sx(px + T - 9), yf = V.sy(py + T - 4), u = (x1 - x0) / 10;
      g.imageSmoothingEnabled = false; g.drawImage(PIX.grave(), x0, yf - 15 * u, x1 - x0, 15 * u); g.imageSmoothingEnabled = true;
      return;
    }
    if (o.ch === 'F' || o.ch === 'H' || o.ch === 'M' || o.ch === 'Y') {   // 마을 공방·사원·상점: 5칸 크기 도트 건물. 뒤에 서면 반투명
      const behind = p && p.y < (o.ty + 1) * T && p.y > (o.ty - 6) * T && Math.abs(p.x - o.x) < T * 2.5;
      g.globalAlpha = behind ? 0.5 : 1; PIX.drawBuilding(g, V, o, t); g.globalAlpha = 1; return;
    }
    if (o.ch === 'C') {   // v7.2 화톳불: 도트 돌 둘레 + 계단식 장작 + 도트 불꽃(색 5단 + 점 섞기, 1/12초씩 끊어 일렁임) + 튀는 불티
      const u = Math.max(2, Math.round(3 * z)), cx = Math.round(V.sx(o.x) / u) * u, cy = Math.round(V.sy(py + T / 2) / u) * u, ts = Math.floor(t * 12);
      const R = (i, j, c) => { g.fillStyle = c; g.fillRect(cx + i * u, cy + j * u, u, u); };
      for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283, i = Math.round(Math.cos(a) * 6.2), j = Math.round(Math.sin(a) * 6.2 * V.K) + 1;   // 돌 둘레
        R(i - 1, j - 1, '#08070a'); R(i, j - 1, '#08070a'); R(i - 1, j, '#4a4653'); R(i, j, '#36333d'); R(i - 1, j - 1, '#6a6674'); }
      for (let k = -5; k <= 5; k++) { R(k, Math.round(k * 0.35), '#2a1a10'); R(k, Math.round(k * 0.35) - 1, k < 0 ? '#6a4228' : '#4e3020'); R(k, Math.round(-k * 0.35) + 1, '#2a1a10'); R(k, Math.round(-k * 0.35), k > 0 ? '#5a3820' : '#4e3020'); }   // 엇갈린 장작
      const RAMP = ['#4a140a', '#a8401a', '#f08a34', '#ffd27a', '#fff4d0'], BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
      const nz = (i, j) => { let n = (i * 73856093 ^ j * 19349663 ^ ts * 83492791) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
      for (let j = 0; j < 16; j++) { const h = j / 15, wd = 5.2 * Math.pow(1 - h, 0.75) + 0.3, off = Math.sin(j * 0.45 - ts * 0.8) * h * 2.2;
        for (let i = -7; i <= 7; i++) { const d = Math.abs(i + 0.5 - off) / wd; if (d > 1.15) continue;
          let I = (1 - d) * 1.05 * (1 - h * 0.45) + (nz(i, j) - 0.5) * 0.35 * (0.4 + h); if (h > 0.55 && nz(i, j >> 1) < 0.35) I -= 0.4;   // 위쪽은 혀 모양으로 끊긴다
          const q = Math.floor(I * 5 + BY[((j & 3) * 4) + (i & 3)] / 16 - 0.5); if (q < 0) continue; R(i, -j, RAMP[Math.min(4, q)]); } }
      for (let k = 0; k < 6; k++) { const ph = ((ts / 12) * 0.9 + k / 6) % 1, i = Math.round(Math.sin(k * 7.3 + ph * 4) * 3), j = -16 - Math.floor(ph * 14);   // 불티
        if (ph < 0.85) R(i, j, ph < 0.4 ? '#ffd27a' : ph < 0.65 ? '#f08a34' : '#a8401a'); }
    }
  }
  function chest(g, V, c, t, d) {   // 숨은 상자: 어두운 구석. 가까우면 반짝임
    const z = V.z, x = V.sx(c.x), y = V.sy(c.y + 10);
    g.fillStyle = '#3a2618'; g.fillRect(x - 14 * z, y - 16 * z, 28 * z, 16 * z);
    g.fillStyle = '#4e331f'; g.fillRect(x - 14 * z, y - 22 * z, 28 * z, 7 * z);
    g.fillStyle = '#8a6a30'; g.fillRect(x - 14 * z, y - 16 * z, 28 * z, 2 * z); g.fillRect(x - 2 * z, y - 18 * z, 4 * z, 6 * z);
    if (d < 230) { const k = 0.5 + 0.5 * Math.sin(t * 5); g.fillStyle = `rgba(255,230,160,${k * (1 - d / 230)})`; g.fillRect(x + 8 * z, y - 26 * z, 3 * z, 3 * z); g.fillRect(x + 7 * z, y - 25 * z, 5 * z, 1 * z); }
  }
  function shadow(g, x, y, r, a = 0.38) { g.fillStyle = `rgba(0,0,0,${a})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  function lockRing(g, e, t) {   // 고정한 적: 발밑에 도는 금빛 점선
    g.strokeStyle = 'rgba(255,220,150,0.85)'; g.lineWidth = 2; g.setLineDash([6, 6]); g.lineDashOffset = -t * 30;
    g.beginPath(); g.arc(e.x, e.y, e.r + 10, 0, 7); g.stroke(); g.setLineDash([]); g.lineDashOffset = 0;
  }
  function floorMsg(g, m, t, on) {   // 바닥 새김 글: 희미하게 빛나는 원
    g.strokeStyle = `rgba(255,170,90,${on ? 0.8 : 0.35 + 0.15 * Math.sin(t * 2 + m.x)})`; g.lineWidth = 2;
    g.beginPath(); g.arc(m.x, m.y, 18, 0, 7); g.stroke();
    g.fillStyle = g.strokeStyle; for (let i = -1; i <= 1; i++) g.fillRect(m.x - 9, m.y + i * 6 - 1, 18 - Math.abs(i) * 6, 2);
  }
  function stain(g, s, t) {   // 남긴 숙련: 푸르스름하게 빛나는 자국
    const k = 0.6 + 0.4 * Math.sin(t * 3);
    g.fillStyle = `rgba(120,220,200,${0.18 * k})`; g.beginPath(); g.arc(s.x, s.y, 26, 0, 7); g.fill();
    g.fillStyle = `rgba(170,255,230,${0.7 * k})`; g.beginPath(); g.arc(s.x, s.y, 7, 0, 7); g.fill();
    for (let i = 0; i < 3; i++) { const a = t * 1.5 + i * 2.1; g.fillRect(s.x + Math.cos(a) * 14 - 1.5, s.y + Math.sin(a) * 14 - 1.5, 3, 3); }
  }
  function rim(g, e, P) {   // 어둠 위 윤곽: 적이 어둠에 묻히지 않게. 틈(숨 고름)은 푸르게, 공격 직전은 붉게 빛난다
    const r = e.r * (P.sx || 1), boss = e.kind === 'boss';
    const c = P.slump ? 'rgba(190,215,255,0.75)' : P.glow > 0.2 ? `rgba(255,${120 - 60 * P.glow},70,${0.45 + 0.5 * P.glow})` : boss ? 'rgba(255,110,90,0.4)' : 'rgba(255,120,100,0.22)';
    g.strokeStyle = c; g.lineWidth = boss ? 2.5 : 1.5;
    if (e.kind === 'tomb') g.strokeRect(e.x - e.r * 0.8, e.y - e.r * 1.2, e.r * 1.6, e.r * 2); else { g.beginPath(); g.arc(e.x, e.y, r, 0, 7); g.stroke(); }
  }
  function offArrow(g, x, y, a, boss, lock) {
    g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = lock ? 'rgba(255,220,150,0.85)' : boss ? 'rgba(255,90,70,0.85)' : 'rgba(230,90,80,0.55)';
    g.beginPath(); g.moveTo(9, 0); g.lineTo(-5, -6); g.lineTo(-5, 6); g.fill(); g.restore();
  }
  function subtitle(g, w, text) {   // 화면 위쪽 한 줄(전투 시야 가운데를 가리지 않게)
    g.font = '14px ' + FONT; const tw = g.measureText(text).width;
    g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(w / 2 - tw / 2 - 14, 52, tw + 28, 24);
    g.fillStyle = 'rgba(255,200,140,0.92)'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, 64); g.textBaseline = 'alphabetic';
  }

  function torch(g, V, wx, t, wy = TILE) {   // 벽 앞면에 걸린 횃불(도트). wy = 그 벽 앞면 밑동(세계 y)
    PIX.torch(g, V.sx(wx), V.sy(wy) - VIEW.wallH * V.z * 0.5, V.z, t, wx);
  }

  // 어둠: 횃불과 주인공 주변만 밝게. 빛 그림(스탬프)은 한 번 만들어 재사용하고, 어둠은 절반 해상도로 그린다(폰 배터리)
  let stamp = null, warmStamp = null; const tintStamps = new Map();
  function mkStamp(warm, col = '255,140,50', a = 0.16) { const c = document.createElement('canvas'); c.width = c.height = 128; const d = c.getContext('2d'), gr = d.createRadialGradient(64, 64, 0, 64, 64, 64);
    if (warm) { gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`); } else { gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); }
    d.fillStyle = gr; d.fillRect(0, 0, 128, 128); return c; }
  function darkness(g, lights, t, amount = 0.82, low = false, R = null, tint = null) {   // tint = 단계 빛 색 { c: 'r,g,b', a }   // R = 보이는 세계 범위(없으면 방 전체)
    const Q = low ? 0.35 : 0.5, X0 = R ? R.x0 : -160, Y0 = R ? R.y0 : -160, X1 = R ? R.x1 : ROOM_W * TILE + 160, Y1 = R ? R.y1 : ROOM_H * TILE + 120;
    if (!stamp) { stamp = mkStamp(false); warmStamp = mkStamp(true); }
    const cw = Math.ceil((X1 - X0) * Q), ch = Math.ceil((Y1 - Y0) * Q);
    if (!darkCv || darkCv.width !== cw || darkCv.height !== ch) { darkCv = document.createElement('canvas'); darkCv.width = cw; darkCv.height = ch; }
    const d = darkCv.getContext('2d');
    d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, cw, ch);
    d.fillStyle = `rgba(4,4,8,${amount})`; d.fillRect(0, 0, cw, ch);
    d.globalCompositeOperation = 'destination-out';
    const off = l => l.x + l.r < X0 || l.x - l.r > X1 || l.y + l.r < Y0 || l.y - l.r > Y1;
    for (const l of lights) { if (off(l)) continue; const rr = l.r * (1 + Math.sin(t * 9 + l.x) * 0.04) * Q; d.drawImage(stamp, (l.x - X0) * Q - rr, (l.y - Y0) * Q - rr, rr * 2, rr * 2); }
    g.drawImage(darkCv, X0, Y0, X1 - X0, Y1 - Y0);
    g.globalCompositeOperation = 'lighter';   // 횃불 따뜻한 빛
    const ws = tint ? (tintStamps.get(tint.c + tint.a) || tintStamps.set(tint.c + tint.a, mkStamp(true, tint.c, tint.a)).get(tint.c + tint.a)) : warmStamp;
    for (const l of lights) if (l.warm && !off(l)) { const r = l.r * 0.7; g.drawImage(ws, l.x - r, l.y - r, r * 2, r * 2); }
    g.globalCompositeOperation = 'source-over';
  }

  let vig = null, vigW = 0;
  function grade(g, w, h, col = '#b4b8c6') {   // 화면 색 보정: 살짝 차갑게 가라앉히고(곱하기), 가장자리를 어둡게(비네트)
    g.globalCompositeOperation = 'multiply'; g.fillStyle = col; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over';
    if (!vig || vigW !== w * 10000 + h) { vigW = w * 10000 + h; vig = g.createRadialGradient(w / 2, h * 0.55, Math.min(w, h) * 0.35, w / 2, h * 0.55, Math.max(w, h) * 0.68);
      vig.addColorStop(0, 'rgba(0,0,4,0)'); vig.addColorStop(1, 'rgba(0,0,4,0.62)'); }
    g.fillStyle = vig; g.fillRect(0, 0, w, h);
  }
  function player(g, p, K = 1) {
    const s = p.size, heave = p.winded > 0 ? Math.sin(performance.now() / 90) * 1.5 : 0;   // 숨이 차면 어깨가 들썩인다
    g.globalAlpha = p.invuln > 0 && p.dodging ? 0.55 : (p.hurt > 0 && Math.floor(p.hurt * 20) % 2 ? 0.4 : 1);
    g.fillStyle = '#3d7bff'; g.fillRect(p.x - s / 2, p.y - s / 2 + heave, s, s - heave);
    g.fillStyle = '#8fb4ff'; g.fillRect(p.x - s / 2, p.y - s / 2 + heave, s, 5);
    g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(p.x - s / 2, p.y + s / 4, s, s / 4);
    g.strokeStyle = '#0d1a3d'; g.lineWidth = 2; g.strokeRect(p.x - s / 2, p.y - s / 2 + heave, s, s - heave);
    // 바라보는 방향 표시(비스듬한 시점: 위아래는 눌림)
    g.fillStyle = '#fff'; g.fillRect(p.x + Math.cos(p.face) * 9 - 3, p.y + Math.sin(p.face) * 9 * K - 3, 6, 6);
    if (p.winded > 0) { g.fillStyle = 'rgba(220,230,255,0.5)'; const k = (performance.now() / 600) % 1; g.fillRect(p.x + 8 + k * 6, p.y - s / 2 - 4 - k * 8, 3, 3); }
    g.globalAlpha = 1;
    if (p.empower) { g.strokeStyle = '#ffd36a'; g.lineWidth = 2; g.strokeRect(p.x - s / 2 - 4, p.y - s / 2 - 4, s + 8, s + 8); }
  }

  function spotLabel(g, V, s) {   // 가까이 간 곳의 이름만(다크소울처럼 다가가야 보인다)
    const x = V.sx(s.x), y = s.id === 'gate' ? V.sy(s.y + TILE / 2) + 22 : V.sy(s.y + TILE / 2) - 62 * V.z;
    g.font = '13px ' + FONT; const tw = g.measureText(s.name).width;
    g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(x - tw / 2 - 8, y - 13, tw + 16, 19);
    g.fillStyle = s.locked ? 'rgba(150,150,160,0.7)' : '#e8d6a8'; g.textAlign = 'center'; g.fillText(s.name, x, y + 1);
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
  function enemy(g, e) {   // 그림자는 바닥 층에서 따로(환영은 그림자가 없다)
    if (e.kind === 'boss' && e.phase === 2) { g.fillStyle = 'rgba(255,60,40,0.25)'; g.beginPath(); g.arc(e.x, e.y, e.r + 8 + Math.sin(performance.now() / 120) * 3, 0, 7); g.fill(); }
    g.fillStyle = e.flash > 0 ? '#fff' : (e.kind === 'boss' || e.kind === 'illusion') ? (e.kind === 'boss' && e.invuln > 0 ? '#5a4a50' : BOSS_COLOR[e.stage || (e.mimic && e.mimic.stage)] || '#8e1b22') : e.kind === 'eye' ? '#d8c070' : e.kind === 'furnace' ? '#c0501e' : e.kind === 'corpse' ? (e.risen ? '#6f7a5c' : '#8a9370') : e.kind === 'tomb' ? '#6b6a72' : (e.kind === 'charger' ? '#d8343a' : '#a0242e');
    if (e.kind === 'tomb') { g.fillRect(e.x - e.r * 0.8, e.y - e.r * 1.2, e.r * 1.6, e.r * 2); g.beginPath(); g.arc(e.x, e.y - e.r * 1.2, e.r * 0.8, Math.PI, 0); g.fill(); g.strokeStyle = '#2a2a30'; g.lineWidth = 2; g.strokeRect(e.x - e.r * 0.8, e.y - e.r * 1.2, e.r * 1.6, e.r * 2); }
    else { g.beginPath(); g.arc(e.x, e.y, e.r, 0, 7); g.fill(); }
    g.strokeStyle = e.kind === 'tomb' ? 'transparent' : '#3a0b0e'; g.lineWidth = 2; g.stroke();
    if (e.burn > 0) { g.strokeStyle = '#ff7a3a'; g.lineWidth = 2; g.beginPath(); g.arc(e.x, e.y, e.r + 3, 0, 7); g.stroke(); }
    if (e.slow > 0) { g.strokeStyle = '#7fd4ff'; g.lineWidth = 2; g.beginPath(); g.arc(e.x, e.y, e.r + 6, 0, 7); g.stroke(); }
    if (e.kind === 'shooter') { g.fillStyle = '#ffb0a0'; g.beginPath(); g.arc(e.x, e.y, 5, 0, 7); g.fill(); }
    if (e.kind === 'shield') { const a = e.aimF ?? 0, front = Math.sin(a) > -0.3;   // 방패: 나를 향한 쪽에 판
      g.fillStyle = e.state === 'rest' ? '#5a5048' : '#8a7a5a'; g.save(); g.translate(e.x + Math.cos(a) * e.r * 0.7, e.y + Math.sin(a) * e.r * 0.45); g.globalAlpha *= front ? 1 : 0.5;
      g.fillRect(-e.r * 0.55, -e.r * 0.8, e.r * 1.1, e.r * 1.4); g.strokeStyle = '#2a2418'; g.lineWidth = 2; g.strokeRect(-e.r * 0.55, -e.r * 0.8, e.r * 1.1, e.r * 1.4); g.restore(); }
    if (e.kind === 'brute') { g.fillStyle = '#3a2a2a'; g.fillRect(e.x - e.r * 0.6, e.y - e.r * 0.2, e.r * 1.2, e.r * 0.35); }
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
    if (b.silence) { g.fillStyle = 'rgba(160,80,255,0.35)'; g.beginPath(); g.arc(b.x, b.y, b.r * 1.8, 0, 7); g.fill(); g.fillStyle = '#b070ff'; g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.fill(); g.fillStyle = '#f0e0ff'; g.beginPath(); g.arc(b.x, b.y, b.r * 0.4, 0, 7); g.fill(); return; }
    if (b.col) { g.fillStyle = b.col; g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.fill(); g.fillStyle = '#fff4d8'; g.beginPath(); g.arc(b.x, b.y, b.r * 0.4, 0, 7); g.fill(); return; }
    g.fillStyle = '#ff7a5a'; g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.fill();
    g.fillStyle = '#ffe0c0'; g.beginPath(); g.arc(b.x, b.y, b.r * 0.45, 0, 7); g.fill();
  }

  function slash(g, s) {   // 베기: 휘두르는 쪽으로 쓸려 나가는 초승달(겹겹이 흐려지는 꼬리 + 밝은 날)
    const a = s.t / s.max, k = 1 - a, R = s.range || CFG.attack.range, A = s.arc || CFG.attack.arc, c = s.power ? '255,211,106' : '225,238,255';
    const end = s.dir - A / 2 + A * Math.min(1, k * 2.2), start = Math.max(s.dir - A / 2, end - A * 0.9);
    for (let i = 0; i < 5; i++) { const f = i / 5; g.strokeStyle = `rgba(${c},${a * (0.12 + f * 0.25)})`; g.lineWidth = (s.power ? 16 : 11) * (1 - f * 0.6);
      g.beginPath(); g.arc(s.x, s.y, R - 10 + i * 2, start + (end - start) * f * 0.6, end); g.stroke(); }
    g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = 2.5; g.beginPath(); g.arc(s.x, s.y, R - 2, Math.max(start, end - 0.5), end); g.stroke();
  }

  function wave(g, w) {   // 궁극기 충격파 한 겹
    if (w.delay > 0) return;
    const a = Math.max(0, 1 - w.r / CFG.ult.maxR);
    g.fillStyle = `rgba(140,190,255,${0.18 * a})`; g.beginPath(); g.arc(w.x, w.y, w.r, 0, 7); g.fill();
    g.strokeStyle = `rgba(235,245,255,${a})`; g.lineWidth = 10 * a + 2; g.beginPath(); g.arc(w.x, w.y, w.r, 0, 7); g.stroke();
  }
  function slam(g, s, k) {   // 내려찍기 예고: 안쪽이 차오름. arc면 부채꼴(앞으로 베기), col로 보스마다 색
    const c = s.col || '255,70,70', path = r => { g.beginPath(); if (s.arc) { g.moveTo(s.x, s.y); g.arc(s.x, s.y, r, s.a - s.arc, s.a + s.arc); g.closePath(); } else g.arc(s.x, s.y, r, 0, 7); };
    g.fillStyle = `rgba(${c},0.12)`; path(s.r); g.fill();
    g.fillStyle = `rgba(${c},${0.2 + k * 0.4})`; path(s.r * k); g.fill();
    g.strokeStyle = `rgba(${c},0.75)`; g.lineWidth = 2; path(s.r); g.stroke();
  }
  function seal(g, x, y, r, t) {   // 침묵 봉인: 보랏빛 고리와 빗장
    g.save(); g.strokeStyle = `rgba(180,100,255,${0.7 + Math.sin(t * 6) * 0.2})`; g.lineWidth = 3;
    g.beginPath(); g.arc(x, y, r * 0.92, 0, 7); g.stroke(); g.beginPath(); g.moveTo(x - r * 0.6, y - r * 0.6); g.lineTo(x + r * 0.6, y + r * 0.6); g.moveTo(x + r * 0.6, y - r * 0.6); g.lineTo(x - r * 0.6, y + r * 0.6); g.stroke(); g.restore();
  }
  function hazRing(g, h) {   // 보스 원형 충격파. bell = 종소리(금빛 겹줄), col = 보스마다 색
    const c = h.bell ? '255,214,120' : h.col || '255,90,70';
    if (h.bell) { g.strokeStyle = `rgba(${c},0.22)`; g.lineWidth = h.band * 2; g.beginPath(); g.arc(h.x, h.y, h.r, 0, 7); g.stroke();
      g.strokeStyle = `rgba(${c},0.95)`; g.lineWidth = 2; for (const o of [-h.band, 0, h.band]) { g.beginPath(); g.arc(h.x, h.y, Math.max(1, h.r + o), 0, 7); g.stroke(); } return; }
    g.strokeStyle = h.soft ? 'rgba(255,150,120,0.5)' : `rgba(${c},0.85)`; g.lineWidth = h.band * 2;
    g.beginPath(); g.arc(h.x, h.y, h.r, 0, 7); g.stroke();
  }
  function ringTell(g, b, k) {   // 충격파 예고: 보스 주위로 붉은 원이 모임
    g.strokeStyle = `rgba(255,80,60,${0.3 + k * 0.6})`; g.lineWidth = 3;
    g.beginPath(); g.arc(b.x, b.y, b.r + 60 * (1 - k) + 6, 0, 7); g.stroke();
  }
  function bossBar(g, w, h, b) {   // 보스 이름·체력: 화면 위 가운데(엄지가 화면 아래를 덮으므로)
    const bw = Math.min(400, w * 0.44), x = (w - bw) / 2, y = 30;
    g.fillStyle = 'rgba(0,0,0,0.65)'; g.fillRect(x - 2, y - 2, bw + 4, 9);
    if (b.flash > 0) b.lagHold = 0.6; b.lagHold = (b.lagHold || 0) - 1 / 60; if (b.lagHold <= 0) b.lag = Math.max(b.hp, (b.lag ?? b.hp) - b.maxHp * 0.006); else b.lag = Math.max(b.lag ?? b.hp, b.hp);   // 깎인 체력이 잠깐 노랗게 남는다
    g.fillStyle = '#c8a050'; g.fillRect(x, y, bw * Math.max(0, b.lag) / b.maxHp, 5);
    g.fillStyle = b.invuln > 0 ? '#6a6a6a' : '#8e1b1e'; g.fillRect(x, y, bw * Math.max(0, b.hp) / b.maxHp, 5);
    g.fillStyle = 'rgba(255,255,255,0.15)'; g.fillRect(x, y, bw * Math.max(0, b.hp) / b.maxHp, 1);
    g.fillStyle = 'rgba(230,220,200,0.9)'; g.font = '13px ' + FONT; g.textAlign = 'left'; g.fillText(BOSSES[b.stage || 1].name, x, y - 6);
  }
  function ending(g, w, h, kind, t, lines = []) {   // 잔잔한 끝 화면: 천천히 어두워지고 글자가 서서히 떠오름
    t = Math.max(0, t); const dark = Math.min(1, t / 2.2), txt = Math.max(0, Math.min(1, (t - 0.7) / 1.6));
    g.fillStyle = `rgba(0,0,0,${0.55 * dark})`; g.fillRect(0, 0, w, h);
    const bandH = 70; g.fillStyle = `rgba(0,0,0,${0.6 * txt})`; g.fillRect(0, h / 2 - bandH / 2, w, bandH);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = kind === 'won' ? `rgba(225,200,140,${txt})` : `rgba(170,30,35,${txt})`;
    g.font = '34px ' + FONT;
    g.fillText(kind === 'won' ? '이름을 삼켰다' : '죽었다', w / 2, h / 2 + 2);
    g.font = '13px ' + FONT; lines.forEach((l, i) => { g.fillStyle = `rgba(225,205,150,${txt * 0.9})`; g.fillText(l, w / 2, h / 2 + 34 + i * 18); });
    if (t > 1.8) { g.fillStyle = `rgba(200,200,200,${Math.min(0.6, (t - 1.8) * 0.6)})`; g.font = '13px ' + FONT; g.fillText('눌러서 계속', w / 2, h / 2 + 46 + lines.length * 18); }
    g.textBaseline = 'alphabetic';
  }
  // 스킬 아이콘 = 돌에 새긴 룬 글자. 이 게임은 '이름(글자)'을 다루니 물리·마법 모두 글자로 통일한다.
  // 성질 없는 기술(물리)은 은빛으로 새기고, 속성이 붙으면 그 색으로 빛난다. 궁극기는 테두리에 성질 점. 한 번 그린 건 캐시.
  const RUNES = {   // 단위 좌표(-1..1) 획 목록. 실제 룬을 본뜬 창작 글자
    bolt:  [[[0, 0.9], [0, -0.9]], [[-0.5, -0.35], [0, -0.9], [0.5, -0.35]]],
    fan:   [[[0, 0.9], [0, -0.9]], [[0, 0.9], [-0.65, -0.55]], [[0, 0.9], [0.65, -0.55]]],
    nova:  [[[0, -0.85], [0.6, 0], [0, 0.85], [-0.6, 0], [0, -0.85]], [[-0.85, -0.85], [-0.3, -0.3]], [[0.85, -0.85], [0.3, -0.3]], [[-0.85, 0.85], [-0.3, 0.3]], [[0.85, 0.85], [0.3, 0.3]]],
    lance: [[[-0.7, 0.8], [0.7, -0.8]], [[0.05, -0.8], [0.7, -0.8], [0.7, -0.15]]],
    cleave:[[[-0.35, -0.9], [-0.35, 0.9]], [[-0.35, -0.1], [0.55, -0.85]], [[-0.35, 0.3], [0.55, 0.85]]],
    spin:  [[[-0.65, 0.9], [0.45, -0.15], [0, -0.8], [-0.45, -0.15], [0.65, 0.9]]],
    dagger:[[[-0.45, -0.9], [-0.45, 0.9]], [[0.45, -0.9], [0.45, 0.9]], [[-0.45, -0.4], [0.45, 0.1]]],
    sprite:[[[-0.05, -0.9], [-0.6, -0.35], [-0.05, 0.2]], [[0.05, -0.2], [0.6, 0.35], [0.05, 0.9]]],
    fist:  [[[-0.6, 0.9], [-0.6, -0.9], [0.6, -0.35], [0.6, 0.9]]],
    charge:[[[-0.6, 0.9], [-0.6, -0.9], [0, -0.25], [0.6, -0.9], [0.6, 0.9]]],
    smash: [[[-0.7, 0.6], [0.7, 0.6]], [[0, 0.6], [0, -0.9]], [[-0.5, -0.9], [0.5, -0.9]]],
    flock: [[[-0.7, -0.4], [-0.35, 0], [0, -0.4], [0.35, 0], [0.7, -0.4]], [[-0.35, 0.3], [0, 0.7], [0.35, 0.3]]],
    stomp: [[[-0.7, 0.9], [-0.7, -0.3], [0, 0.3], [0.7, -0.3], [0.7, 0.9]], [[0, 0.3], [0, -0.9]]],
    totem: [[[0, 0.9], [0, -0.9]], [[-0.5, -0.9], [0.5, -0.9]], [[-0.5, -0.4], [0.5, -0.4]]],
    spirit:[[[0, -0.9], [0.55, 0], [0, 0.9], [-0.55, 0], [0, -0.9]], [[0, -0.9], [0, 0.9]]],
    // 직업 스킬
    guard: [[[0, 0.9], [0, -0.9]], [[-0.7, -0.75], [0, -0.05], [0.7, -0.75]]],
    leap:  [[[-0.7, 0.85], [0, -0.85], [0.7, 0.85]], [[-0.35, 0.2], [0.35, 0.2]]],
    stance:[[[-0.7, -0.8], [-0.7, 0.8], [0.7, -0.8], [0.7, 0.8], [-0.7, -0.8]]],
    blink: [[[0.45, -0.9], [-0.4, -0.25], [0.4, 0.25], [-0.45, 0.9]]],
    rune:  [[[0, -0.9], [0.55, 0], [0, 0.9], [-0.55, 0], [0, -0.9]], [[-0.55, 0], [0.55, 0]], [[0, -0.35], [0, 0.35]]],
    meteor:[[[0.75, -0.9], [-0.15, 0.6]], [[0.35, -0.9], [-0.5, 0.35]], [[-0.55, 0.6], [-0.15, 0.6], [-0.35, 0.95]]],
    smoke: [[[0, -0.9], [0, 0.9]], [[-0.55, -0.15], [0.55, 0.35]], [[-0.55, 0.35], [-0.2, 0.5]]],
    knives:[[[-0.7, -0.9], [0.7, 0.9]], [[0.7, -0.9], [-0.7, 0.9]]],
    clone: [[[-0.6, 0.9], [-0.6, -0.9], [0.6, -0.1]], [[0.6, 0.9], [0.6, -0.9], [-0.6, -0.1]]],
    taunt: [[[-0.4, -0.9], [-0.4, 0.9]], [[-0.4, -0.5], [0.45, 0], [-0.4, 0.5]]],
    golemUp:[[[-0.45, -0.9], [-0.45, 0.9], [0.45, 0.45], [-0.45, 0], [0.45, -0.45], [-0.45, -0.9]]],
    passive:[[[0, -0.9], [0, 0.9]], [[-0.55, 0.9], [0, 0.35], [0.55, 0.9]], [[-0.55, -0.9], [0, -0.35], [0.55, -0.9]]],
    train: [[[0, -0.9], [0, 0.9]], [[-0.6, -0.55], [0.6, -0.55]], [[-0.6, 0.05], [0.6, 0.05]], [[-0.35, 0.6], [0.35, 0.6]]],
    awaken:[[[0, -0.9], [0, 0.9]], [[-0.85, 0], [0.85, 0]], [[-0.55, -0.55], [0.55, 0.55]], [[0.55, -0.55], [-0.55, 0.55]]],
    name:  [[[-0.6, 0.9], [-0.6, -0.9], [0.6, 0.9], [0.6, -0.9]]],
    mixn:  [[[-0.7, -0.9], [0.7, 0.9]], [[0.7, -0.9], [-0.7, 0.9]], [[0, -0.9], [0, 0.9]]],
    unknown:[[[-0.4, -0.5], [0, -0.9], [0.4, -0.5], [0, 0], [0, 0.35]], [[0, 0.75], [0, 0.8]]],
    king:  [[[-0.7, -0.35], [-0.7, 0.8], [0.7, 0.8], [0.7, -0.35]], [[-0.7, -0.35], [-0.35, -0.9], [0, -0.35], [0.35, -0.9], [0.7, -0.35]]],
  };
  const iconCache = new Map();
  function runeStone(shape, els, px) {
    const key = shape + '|' + els.join() + '|' + px, hit = iconCache.get(key); if (hit) return hit;
    const k = shape.startsWith('J:') ? shape.slice(2) : shape, strokes = RUNES[k] || RUNES.rune;
    const magic = els[0] && els[0] !== 'none', col = magic ? ELEMENTS[els[0]].color : '#d9d2c0';
    const d = 2, c = document.createElement('canvas'); c.width = c.height = px * d;
    const g = c.getContext('2d'); g.scale(d, d); const s = px / 2; g.translate(s, s);
    // 돌: 짙은 회색 원판 + 위쪽 밝은 모서리
    const gr = g.createRadialGradient(-s * 0.3, -s * 0.4, s * 0.1, 0, 0, s);
    gr.addColorStop(0, '#4a4740'); gr.addColorStop(0.7, '#25231f'); gr.addColorStop(1, '#141310');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, s * 0.96, 0, 7); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.6)'; g.lineWidth = Math.max(1, s * 0.07); g.stroke();
    g.strokeStyle = 'rgba(230,220,190,0.18)'; g.lineWidth = Math.max(1, s * 0.05); g.beginPath(); g.arc(0, 0, s * 0.86, 3.6, 5.8); g.stroke();
    const R = s * 0.52, path = () => { g.beginPath(); for (const st of strokes) st.forEach(([x, y], i) => i ? g.lineTo(x * R, y * R) : g.moveTo(x * R, y * R)); };
    g.lineCap = 'round'; g.lineJoin = 'round';
    // 새김: 아래 어두운 홈 → 글자
    g.save(); g.translate(s * 0.04, s * 0.06); path(); g.strokeStyle = 'rgba(0,0,0,0.75)'; g.lineWidth = Math.max(2, s * 0.2); g.stroke(); g.restore();
    path();
    if (magic) { g.shadowColor = col; g.shadowBlur = s * 0.45; }
    g.strokeStyle = col; g.lineWidth = Math.max(1.6, s * 0.13); g.stroke();
    g.shadowBlur = 0; if (magic) { g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = Math.max(0.8, s * 0.045); g.stroke(); }
    if (iconCache.size > 200) iconCache.clear(); iconCache.set(key, c); return c;
  }
  function skillIcon(g, x, y, size, shape, els) {
    const px = Math.max(12, Math.round(size)), c = runeStone(shape, els, px);
    g.drawImage(c, x - px / 2, y - px / 2, px, px);
    if (els.length > 1) { const s = px / 2; els.forEach((k, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / els.length; g.fillStyle = ELEMENTS[k].color; g.beginPath(); g.arc(x + Math.cos(a) * s * 0.85, y + Math.sin(a) * s * 0.85, s * 0.12, 0, 7); g.fill(); }); }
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
  // v8.6 섞인 소환수·이름 붙인 소환수: 바탕 모습을 키우고 덧그림. 네크로는 뼈 모습
  const FA = { bigwisp: ['wisp', 'soul', 1.6], alpha: ['beast', 'skel', 1.35, 'mane'], griffin: ['beast', 'skel', 1.15, 'wing'], boar: ['beast', 'skelBrute', 1.3, 'tusk'], twin: ['golem', 'wraith2', 0.8] };
  function summon(g, s, taunt) {
    const fa = FA[s.kind], nec = typeof isNecro === 'function' && isNecro();
    if (s.kind === 'ward') {   // 수호석: 떠 있는 육각 돌판 + 룬 빛
      const tw = performance.now() / 1000, y = Math.sin(tw * 3) * 2 - 8, c = nec ? '#7fe0d0' : '#d8d0ff';
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(s.x - 6, s.y + 8, 12, 3);
      g.fillStyle = nec ? '#4a4852' : '#5a5868'; g.fillRect(s.x - 8, s.y + y - 10, 16, 20); g.fillRect(s.x - 11, s.y + y - 6, 22, 12);
      g.fillStyle = c; g.fillRect(s.x - 1, s.y + y - 6, 2, 12); g.fillRect(s.x - 5, s.y + y - 1, 10, 2);
      g.globalAlpha = 0.25; g.strokeStyle = c; g.lineWidth = 1; g.beginPath(); g.arc(S.p.x - (S.p.x - s.x), s.y + y, 14 + Math.sin(tw * 6) * 2, 0, 7); g.stroke(); g.globalAlpha = 1;
      g.fillStyle = '#000'; g.fillRect(s.x - 9, s.y + y - 18, 18, 3); g.fillStyle = c; g.fillRect(s.x - 9, s.y + y - 18, 18 * Math.max(0, s.hp) / s.maxHp, 3); return; }
    if (fa || s.big) {
      const k = (fa ? fa[2] : 1) * (s.big || 1), base = fa ? (nec ? fa[1] : fa[0]) : s.kind;
      g.save(); g.translate(s.x, s.y); g.scale(k, k); g.translate(-s.x, -s.y); summon0(g, Object.assign({}, s, { kind: base }), taunt); g.restore();
      const d = Math.cos(s.face || 0) >= 0 ? 1 : -1, F = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(s.x + x * d - (d < 0 ? w : 0), s.y + y, w, h); };
      if (fa && fa[3] === 'wing') { const f = Math.sin(performance.now() / 70) > 0 ? 4 : 0; F(nec ? '#d8d4c4' : '#f0ecff', -8, -22 - f, 12, 4); F(nec ? '#d8d4c4' : '#f0ecff', -12, -18 - f, 8, 3); }
      if (fa && fa[3] === 'tusk' && !nec) { F('#8a8478', -14, -14, 26, 6); F('#f4ecd8', 16, -6, 5, 2); }
      if (fa && fa[3] === 'mane') F(nec ? '#7fe0d0' : '#e8c070', -6, -16, 12, 3);
      if (s.named && typeof PROG !== 'undefined') { const nm = (PROG.trueName || {}).summoner || ''; g.font = '9px "Nanum Myeongjo", serif'; g.textAlign = 'center'; g.fillStyle = '#000'; g.fillText(nm, s.x + 1, s.y - 34 * k + 1); g.fillStyle = '#f0d890'; g.fillText(nm, s.x, s.y - 34 * k); }
      return; }
    summon0(g, s, taunt);
  }
  function summon0(g, s, taunt) {   // v8.5 소환수·수호수 도트(네모 조각): 골렘·고목 정령·성채 골렘·짐승왕·망령기사 / 정령·짐승 정령·혼불·해골
    const c = ELEMENTS[(s.els && s.els[0]) || 'none'].color, tw = performance.now() / 1000, ph = (s.slot || 0) * 1.7;
    const R = (k, x, y, w, h) => { g.fillStyle = k; g.fillRect(Math.round(s.x + x), Math.round(s.y + y), w, h); };
    const bar = (w, y, col) => { g.fillStyle = '#000'; g.fillRect(s.x - w, s.y + y, w * 2, 3); g.fillStyle = col || '#e8a0d0'; g.fillRect(s.x - w, s.y + y, w * 2 * Math.max(0, s.hp) / s.maxHp, 3); };
    const fade = s.life != null && s.life < 3 ? 0.45 + 0.55 * (s.life / 3) : 1;   // 해골: 부서질 때가 되면 흐려진다
    const flip = (fn) => { const d = Math.cos(s.face || 0) >= 0 ? 1 : -1; g.save(); g.translate(s.x, s.y); g.scale(d, 1); g.translate(-s.x, -s.y); fn(); g.restore(); };
    const giant = s.giant > 0 ? 1.45 : 1;
    if (giant > 1) { g.save(); g.translate(s.x, s.y); g.scale(giant, giant); g.translate(-s.x, -s.y); }
    if (taunt) { g.strokeStyle = 'rgba(255,200,120,0.6)'; g.lineWidth = 2; g.beginPath(); g.arc(s.x, s.y, 30 + Math.sin(tw * 11) * 3, 0, 7); g.stroke(); }
    const sw = (s.swing || 0) > 0 ? 3 : 0;
    switch (s.kind) {
      case 'golem': {   // 돌덩이 몸 + 빛나는 눈
        R('#4a4752', -18, -14, 36, 32); R('#6d6a74', -16, -16, 32, 28); R('#85828c', -16, -16, 32, 4); R('#5a5762', -22, -6, 6, 16); R('#5a5762', 16, -6, 6, 16);
        R('#3c3a44', -12, 12, 9, 6); R('#3c3a44', 3, 12, 9, 6); R(c, -9, -8, 5, 3); R(c, 4, -8, 5, 3); R('#2a2830', -4, 2, 8, 2);
        bar(18, -24, '#9ad'); break; }
      case 'treant': {   // 걸어 다니는 늙은 나무: 줄기·껍질·잎 덩이·초록 눈·뿌리 발
        const sway = Math.sin(tw * 1.6 + ph) * 1.5;
        R('#3a2a1c', -9, -12, 18, 32); R('#5a4028', -7, -12, 14, 30); R('#3a2a1c', -2, -6, 2, 10); R('#3a2a1c', 3, 4, 2, 8);
        R('#5a4028', -18, -6, 9, 4); R('#5a4028', 9, -10, 10, 4); R('#4a3420', -12, 18, 7, 3); R('#4a3420', 5, 18, 8, 3);
        for (const [x, y, w] of [[-20, -32, 18], [-6, -38, 20], [6, -30, 16], [-14, -24, 30]]) { R('#1f3a22', x + sway, y, w, 10); R('#2f5a30', x + 2 + sway, y, w - 4, 4); }
        R('#b8ff90', -5, -4, 3, 3); R('#b8ff90', 3, -4, 3, 3); R(c, -9, -13, 18, 2);
        bar(18, -44, '#8fd080'); break; }
      case 'fortress': {   // 성채 골렘: 성가퀴 머리·어깨의 돌·호박색 눈구멍
        R('#3e3c44', -25, -18, 50, 42); R('#5e5c66', -23, -20, 46, 38); R('#7a7882', -23, -20, 46, 4);
        for (let i = 0; i < 4; i++) R('#5e5c66', -23 + i * 13, -27, 8, 7);
        R('#6e6c76', -34, -16, 12, 12); R('#6e6c76', 22, -16, 12, 12); R('#85838c', -32, -16, 8, 3); R('#85838c', 24, -16, 8, 3);
        R('#1a1820', -12, -8, 24, 5); R('#ffb050', -10, -7, 20, 3); R('#3e3c44', -18, 22, 14, 6); R('#3e3c44', 4, 22, 14, 6); R(c, -23, 16, 46, 2);
        bar(24, -36, '#c0a070'); break; }
      case 'stag': flip(() => {   // 뿔 달린 짐승왕: 큰 네발 몸 + 갈래 뿔
        const run = Math.sin(tw * 12 + ph) > 0 ? 1 : 0, L = (s.dash ? 4 : 0);
        R('rgba(0,0,0,0.3)', -16, 14, 32, 4);
        R('#e8dcc0', -16 + L, -8, 26, 12); R('#d0c0a0', -16 + L, 0, 26, 4); R('#e8dcc0', 8 + L, -18, 10, 12); R('#20201a', 14 + L, -14, 2, 2);
        R('#c8b890', 10 + L, -30, 2, 12); R('#c8b890', 15 + L, -30, 2, 12); R('#c8b890', 6 + L, -28, 5, 2); R('#c8b890', 16 + L, -26, 6, 2); R('#c8b890', 4 + L, -34, 2, 6); R('#c8b890', 20 + L, -32, 2, 6);
        for (const [x, k] of [[-14, run], [-8, 1 - run], [2, run], [7, 1 - run]]) R('#d8c8a8', x + L, 4, 3, 8 - k * 3);
        R('#e8c070', -16 + L, -9, 26, 2); R(c, 8 + L, -19, 10, 2); }), bar(16, -38, '#e8c070'); break;
      case 'wraith': case 'wraith2': {   // 망령기사: 빈 투구의 푸른 혼불, 녹슨 대검, 해진 망토
        const k = s.kind === 'wraith2' ? 0.85 : 1; g.save(); g.translate(s.x, s.y); g.scale(k, k); g.translate(-s.x, -s.y);
        flip(() => {
          const fl = Math.sin(tw * 9 + ph);
          R('#1a1c22', -12, -6, 22, 26); for (let i = 0; i < 5; i++) R('#1a1c22', -13 + i * 5, 18 + ((i + Math.floor(tw * 6)) % 2) * 2, 3, 4);   // 망토
          R('#3a3e48', -9, -8, 18, 18); R('#545a66', -9, -8, 18, 3); R('#2a2e38', -10, -22, 16, 14); R('#545a66', -10, -22, 16, 3);
          R('#0a0c10', -6, -16, 10, 4); R('#7fe0d0', -5, -15 + (fl > 0 ? 0 : 1), 3, 2); R('#7fe0d0', 0, -15, 3, 2);   // 투구 틈의 혼불
          g.globalAlpha = 0.5; R('#7fe0d0', -4, -26 - (fl + 1) * 2, 6, 5); g.globalAlpha = 1;
          const up = sw ? -14 : 0; R('#6a5a48', 9, -2 + up, 3, 8); R('#8a8a90', 10, -30 + up, 4, 28); R('#b0b0b8', 10, -30 + up, 2, 28); R('#6a5a48', 6, -2 + up, 10, 3);   // 대검
          R('#2a2e38', -8, 10, 6, 10); R('#2a2e38', 2, 10, 6, 10); });
        g.restore(); bar(14, -34, '#7fe0d0'); break; }
      case 'wisp': {   // 정령: 떠 있는 작은 빛 + 날개 두 장
        const y = Math.sin(tw * 4 + ph) * 3 - 6, f = Math.sin(tw * 14 + ph) > 0 ? 1 : 0;
        g.globalAlpha = 0.3; g.fillStyle = c === '#c9cfdc' ? '#ffd0ec' : c; g.beginPath(); g.arc(s.x, s.y + y, 12, 0, 7); g.fill(); g.globalAlpha = 1;
        R('#f4e6ff', -10, y - 4 - f * 2, 6, 4); R('#f4e6ff', 4, y - 4 - f * 2, 6, 4); R(c, -4, y - 4, 8, 8); R('#fff', -2, y - 2, 4, 4);
        R('rgba(0,0,0,0.25)', -5, 8, 10, 3); bar(8, y - 14); break; }
      case 'soul': {   // 혼불: 위로 갈라지는 푸른 불꽃 + 검은 눈
        const y = Math.sin(tw * 4 + ph) * 3 - 6, fl = Math.floor(tw * 10 + ph) % 2;
        g.globalAlpha = 0.3; g.fillStyle = '#5fc8b8'; g.beginPath(); g.arc(s.x, s.y + y, 12, 0, 7); g.fill(); g.globalAlpha = 1;
        R('#2a8a80', -6, y - 2, 12, 9); R('#5fd8c8', -5, y - 6, 10, 10); R('#a8fff0', -3, y - 10 - fl * 2, 6, 6); R('#a8fff0', -1, y - 14 + fl, 3, 4);
        R('#0a1a18', -3, y, 2, 2); R('#0a1a18', 1, y, 2, 2); R('rgba(0,0,0,0.25)', -5, 8, 10, 3); bar(8, y - 18, '#7fe0d0'); break; }
      case 'beast': flip(() => {   // 짐승 정령: 반투명한 네발짐승 실루엣
        const run = Math.sin(tw * 16 + ph) > 0 ? 1 : 0, ln = (s.bite || 0) > 0 ? 4 : 0;
        R('rgba(0,0,0,0.3)', -11 + ln, 8, 22, 4);
        g.globalAlpha = 0.9; R('#cfe8d8', -11 + ln, -6, 18, 9); R('#cfe8d8', 5 + ln, -11, 8, 8); R('#cfe8d8', 7 + ln, -15, 2, 4); R('#cfe8d8', 11 + ln, -15, 2, 4); R('#cfe8d8', -15 + ln, -8, 5, 3);
        for (const [x, k] of [[-10, run], [-3, 1 - run], [1, run], [4, 1 - run]]) R('#cfe8d8', x + ln, 3, 3, 5 - k * 2);
        g.globalAlpha = 1; R(c, -11 + ln, -6, 18, 2); R(c, 5 + ln, -11, 8, 2); R('#20302a', 10 + ln, -8, 2, 2); }), bar(10, -24); break;
      case 'skel': case 'skelArcher': case 'skelBrute': {   // 해골: 두개골·갈비·다리 + 창/활/몽둥이
        g.globalAlpha = fade; const big = s.kind === 'skelBrute' ? 1.35 : 1;
        g.save(); g.translate(s.x, s.y); g.scale(big, big); g.translate(-s.x, -s.y);
        flip(() => { const st = Math.sin(tw * 10 + ph) > 0 ? 1 : 0, B = '#d8d4c4', D = '#8a8676', ln = (s.bite || 0) > 0 ? 5 : 0;
          R('rgba(0,0,0,0.3)', -7, 10, 14, 3);
          R(B, -5, -18, 10, 8); R('#1a1a1a', -3, -15, 2, 2); R('#1a1a1a', 1, -15, 2, 2); R(D, -4, -11, 8, 2); R('#5fd8c8', -3, -15, 1, 1);
          R(B, -1, -9, 2, 11); for (let i = 0; i < 3; i++) R(B, -5, -8 + i * 3, 10, 1); R(B, -4, 1, 8, 2);
          R(B, -4, 3, 2, 8 - st * 2); R(B, 2, 3, 2, 6 + st * 2); R(B, -6, -8, 2, 8); R(B, 4, -8, 2, 7);
          if (s.kind === 'skel') { R('#6a5a48', -2 + ln, -4, 22, 2); R('#a8a8b0', 18 + ln, -5, 5, 4); }
          else if (s.kind === 'skelArcher') { R('#6a5a48', 6, -14, 2, 18); R('#6a5a48', 8, -16, 2, 3); R('#6a5a48', 8, 3, 2, 3); R('#c8c0a8', 7, -13, 1, 16); }
          else { R('#5a4a38', 5, -16 + (s.bite > 0 ? 6 : 0), 5, 18); R('#4a3a28', 4, -18 + (s.bite > 0 ? 6 : 0), 7, 5); } });
        g.restore(); g.globalAlpha = 1; bar(8 * big, -26 * big, '#c8c4b0'); break; }
    }
    if (giant > 1) g.restore();
  }
  function colossus(g, C, nec) {   // 합신 수호령: 소환수들이 합쳐진 큰 빛의 거인(반투명, 분홍 테두리)
    const tw = performance.now() / 1000, R = C.R, d = Math.cos(C.face || 0) >= 0 ? 1 : -1, up = (C.swing || 0) > 0 ? -8 : 0, col = '#ff9ad0';
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(C.x - R, C.y + R - 2, R * 2, 6);
    g.globalAlpha = 0.12 + 0.06 * Math.sin(tw * 5); g.fillStyle = col; g.beginPath(); g.arc(C.x, C.y - R * 0.5, R * 1.2, 0, 7); g.fill(); g.globalAlpha = 1;
    g.fillStyle = '#5a4a68'; g.fillRect(C.x - R * 0.7, C.y - R * 0.9, R * 1.4, R * 1.8); g.fillStyle = '#7a6a8e'; g.fillRect(C.x - R * 0.7, C.y - R * 0.9, R * 1.4, 4);
    g.fillStyle = '#6a5a7e'; g.fillRect(C.x - R * 0.45, C.y - R * 1.6, R * 0.9, R * 0.75);
    g.fillStyle = '#fff0fa'; g.fillRect(C.x - R * 0.25 + d * 3, C.y - R * 1.35, 4, 3); g.fillRect(C.x + R * 0.1 + d * 3, C.y - R * 1.35, 4, 3);
    g.fillStyle = '#5a4a68'; g.fillRect(C.x - R * 1.15, C.y - R * 0.8 + up * (d < 0 ? 1 : 0), R * 0.45, R * 1.3); g.fillRect(C.x + R * 0.7, C.y - R * 0.8 + up * (d > 0 ? 1 : 0), R * 0.45, R * 1.3);
    g.fillStyle = '#4a3a58'; g.fillRect(C.x - R * 0.6, C.y + R * 0.9, R * 0.5, R * 0.4); g.fillRect(C.x + R * 0.1, C.y + R * 0.9, R * 0.5, R * 0.4);
    g.strokeStyle = col; g.lineWidth = 2; g.strokeRect(C.x - R * 0.7, C.y - R * 0.9, R * 1.4, R * 1.8);
    g.fillStyle = '#000'; g.fillRect(C.x - R, C.y - R * 2.1, R * 2, 3); g.fillStyle = col; g.fillRect(C.x - R, C.y - R * 2.1, R * 2 * Math.max(0, C.t) / 10, 3);
  }
  function marchRank(g, r) {   // 장송 행진 한 줄: 반투명한 망자들이 어깨를 맞대고 나아간다
    const k = Math.min(1, r.t / 0.4), tw = performance.now() / 1000;
    for (let i = 0; i < r.w; i++) { const o = (i - (r.w - 1) / 2) * 28, x = r.x + r.nx * o, y = r.y + r.ny * o, st = Math.sin(tw * 14 + i) > 0 ? 1 : 0;
      g.globalAlpha = 0.85 * k; g.fillStyle = 'rgba(127,224,208,0.25)'; g.fillRect(x - 10, y - 32, 20, 42);
      g.fillStyle = '#2e4e4a'; g.fillRect(x - 7, y - 18, 14, 20); g.fillStyle = '#4a7a72'; g.fillRect(x - 7, y - 18, 14, 3);
      g.fillStyle = '#e8e4d4'; g.fillRect(x - 5, y - 27, 10, 9); g.fillStyle = '#0a1a18'; g.fillRect(x - 3, y - 24, 2, 2); g.fillRect(x + 1, y - 24, 2, 2); g.fillStyle = '#7fe0d0'; g.fillRect(x - 3, y - 24, 1, 1); g.fillRect(x + 2, y - 24, 1, 1);
      g.fillStyle = '#e8e4d4'; g.fillRect(x - 4, y + 2, 2, 7 - st * 2); g.fillRect(x + 2, y + 2, 2, 5 + st * 2); g.fillStyle = '#b0b0b8'; g.fillRect(x + 8, y - 34, 3, 30); g.fillStyle = '#6a5a48'; g.fillRect(x + 6, y - 6, 7, 2); }
    g.globalAlpha = 1;
  }
  function tomb(g, t, left) {   // 망령기사가 돌아간 묘비: 다시 일어날 때가 가까우면 혼불이 짙어진다
    const k = Math.max(0, Math.min(1, 1 - (left || 0) / 5));
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(t.x - 12, t.y + 12, 24, 4);
    g.fillStyle = '#4a4852'; g.fillRect(t.x - 9, t.y - 10, 18, 24); g.fillRect(t.x - 7, t.y - 14, 14, 4);
    g.fillStyle = '#6a6872'; g.fillRect(t.x - 9, t.y - 10, 18, 3); g.fillStyle = '#2a2830'; g.fillRect(t.x - 1, t.y - 6, 2, 10); g.fillRect(t.x - 5, t.y - 3, 10, 2);
    g.globalAlpha = 0.25 + 0.6 * k; g.fillStyle = '#7fe0d0'; g.fillRect(t.x - 3, t.y - 22 - k * 6, 6, 6); g.globalAlpha = 1;
  }
  function rise(g, r) {   // 땅에서 뼈 손이 뻗어 오르고 흙이 튄다
    const k = 1 - r.t / r.max, h = Math.sin(Math.min(1, k * 1.6) * Math.PI) * 14;
    g.globalAlpha = 1 - k * 0.6; g.fillStyle = '#2a2420'; g.fillRect(r.x - 14, r.y - 2, 28, 5);
    g.fillStyle = '#d8d4c4'; for (const [x, s] of [[-8, 1], [6, 0.8]]) { g.fillRect(r.x + x, r.y - h * s, 3, h * s); g.fillRect(r.x + x - 2, r.y - h * s - 3, 2, 4); g.fillRect(r.x + x + 3, r.y - h * s - 3, 2, 4); }
    g.fillStyle = '#5a4a3a'; for (let i = 0; i < 5; i++) g.fillRect(r.x - 12 + i * 6, r.y - 4 - k * 12 * ((i % 3) + 1) * 0.6, 3, 3);
    g.globalAlpha = 1;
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
    g.clearRect(0, 0, W, H); { const bg = g.createRadialGradient(W / 2, H * 0.6, 10, W / 2, H / 2, W * 0.7); bg.addColorStop(0, '#16130f'); bg.addColorStop(1, '#050404'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
      g.fillStyle = 'rgba(255,255,255,0.025)'; for (let x = 0; x < W; x += 24) g.fillRect(x, 0, 1, H); for (let y = 0; y < H; y += 16) g.fillRect(0, y, W, 1); }
    const lerp = (p, q, k) => ({ x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k });
    const dot = (q, r, c) => { if (ART.fxBloom && c !== '#8a3a3a') { const o = g.globalCompositeOperation; g.globalCompositeOperation = 'lighter'; ART.fxBloom(g, q.x, q.y, r * 3.2, c, 0.7); g.globalCompositeOperation = o; }
      g.fillStyle = c; g.beginPath(); g.arc(q.x, q.y, r, 0, 7); g.fill(); if (c !== '#8a3a3a') { g.fillStyle = '#fff'; g.beginPath(); g.arc(q.x, q.y, r * 0.45, 0, 7); g.fill(); } };
    const ring = (q, r, c, al) => { const o = g.globalCompositeOperation; g.globalCompositeOperation = 'lighter'; g.globalAlpha = al * 0.4; g.strokeStyle = c; g.lineWidth = 9; g.beginPath(); g.arc(q.x, q.y, r, 0, 7); g.stroke();
      g.globalAlpha = al; g.lineWidth = 3; g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 1; g.stroke(); g.globalAlpha = 1; g.globalCompositeOperation = o; };
    if (b) return verbPreview(g, W, H, a, b, T, col, P, E, lerp, dot, ring);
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
    E.forEach(e => { g.fillStyle = 'rgba(0,0,0,0.5)'; g.beginPath(); g.ellipse(e.x, e.y + 9, 10, 4, 0, 0, 7); g.fill(); dot(e, 9, '#8a3a3a'); g.strokeStyle = '#2a0e0e'; g.lineWidth = 2; g.beginPath(); g.arc(e.x, e.y, 9, 0, 7); g.stroke(); });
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

  // v4.9 동사 합체 미리보기: ②는 ①을 바꾸는 동사. ①은 각 지점에서 작은 ①로 그린다
  const VERB_OF = { bolt: 'throw', fan: 'split', nova: 'echo', cleave: 'rune', spin: 'orbit', dagger: 'stick', sprite: 'seek', fist: 'erupt', charge: 'dash', lance: 'pull' };
  function verbPreview(g, W, H, a, b, T, col, P, E, lerp, dot, ring) {
    const v = VERB_OF[b] || 'throw', C = { x: W * 0.62, y: H / 2 }, add = f => { const o = g.globalCompositeOperation; g.globalCompositeOperation = 'lighter'; f(); g.globalCompositeOperation = o; };
    let en = E.map(e => ({ x: e.x, y: e.y })), me = { x: P.x, y: P.y };
    const mini = (q, k, s = 1) => { if (k <= 0 || k >= 1) return;   // ①이 그 자리에서 터진다
      ring(q, (8 + k * 34) * s, col, 1 - k);
      if (a === 'cleave' || a === 'spin') { g.globalAlpha = 1 - k; g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); g.arc(q.x, q.y, 22 * s, -1.2 + k * 2, 0.6 + k * 2); g.stroke(); g.globalAlpha = 1; }
      if (a === 'fist' || a === 'charge') { g.globalAlpha = 1 - k; g.fillStyle = col; g.fillRect(q.x - 5 * s, q.y - 22 * s * Math.min(1, k * 3), 10 * s, 22 * s * Math.min(1, k * 3)); g.globalAlpha = 1; }
      if (a === 'fan' || a === 'bolt' || a === 'dagger' || a === 'sprite' || a === 'lance') for (let i = 0; i < 6; i++) { const r = i / 6 * 6.283; dot({ x: q.x + Math.cos(r) * 26 * k * s, y: q.y + Math.sin(r) * 26 * k * s }, 2, col); }
      add(() => ART.fxBloom && ART.fxBloom(g, q.x, q.y, 40 * s, col, (1 - k) * 0.6)); };
    const orb = (q, r = 6) => dot(q, r, col), seg = (t0, d) => (T - t0) / d;
    const drawEn = () => en.forEach(e => { g.fillStyle = 'rgba(0,0,0,0.5)'; g.beginPath(); g.ellipse(e.x, e.y + 9, 10, 4, 0, 0, 7); g.fill(); dot(e, 9, '#8a3a3a'); g.strokeStyle = '#2a0e0e'; g.lineWidth = 2; g.beginPath(); g.arc(e.x, e.y, 9, 0, 7); g.stroke(); });
    const fx = [];   // 적·나 그린 뒤에 그릴 것
    if (v === 'throw') { const k = seg(0, 0.5); if (k < 1) fx.push(() => orb(lerp(P, E[1], Math.max(0, k)), 7)); fx.push(() => mini(E[1], seg(0.5, 0.7), 1.3)); }
    if (v === 'split') E.forEach(e => { const k = seg(0, 0.5); if (k < 1) fx.push(() => orb(lerp(P, e, Math.max(0, k)), 4)); fx.push(() => mini(e, seg(0.5, 0.6), 0.8)); });
    if (v === 'echo') { fx.push(() => mini(E[1], seg(0.1, 0.6), 1)); fx.push(() => mini(E[1], seg(0.9, 0.8), 1.8));
      if (T > 0.5 && T < 0.9) fx.push(() => { g.globalAlpha = 0.5; g.strokeStyle = col; g.setLineDash([3, 4]); g.beginPath(); g.arc(E[1].x, E[1].y, 30, 0, 7); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }); }
    if (v === 'rune') { const R = { x: W * 0.55, y: H / 2 }, step = Math.min(1, Math.max(0, seg(0.2, 1.0)));
      en[1] = lerp(E[1], R, step); const up = T > 0.15 && T < 1.25;
      if (up) fx.push(() => { const rr = 26 * Math.min(1, (T - 0.15) / 0.25); add(() => ART.fxBloom && ART.fxBloom(g, R.x, R.y, rr * 1.6, col, 0.4 + 0.2 * Math.sin(T * 20)));
        g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); g.arc(R.x, R.y, rr, 0, 7); g.stroke(); g.beginPath(); g.arc(R.x, R.y, rr * 0.6, 0, 7); g.stroke();
        for (let i = 0; i < 6; i++) { const r = i / 6 * 6.283 + T; g.beginPath(); g.moveTo(R.x + Math.cos(r) * rr * 0.6, R.y + Math.sin(r) * rr * 0.6); g.lineTo(R.x + Math.cos(r + 2.1) * rr * 0.6, R.y + Math.sin(r + 2.1) * rr * 0.6); g.stroke(); } });
      fx.push(() => mini(R, seg(1.2, 0.8), 1.9)); }
    if (v === 'orbit') { me = { x: W * 0.45, y: H / 2 }; en = [{ x: me.x + 70, y: me.y - 8 }, { x: me.x - 66, y: me.y + 22 }, { x: me.x + 10, y: me.y + 70 > H - 12 ? me.y - 68 : me.y + 70 }];
      const A = T * 4.2; fx.push(() => { for (let i = 0; i < 3; i++) { const r = A + i * 2.094, q = { x: me.x + Math.cos(r) * 68, y: me.y + Math.sin(r) * 50 }; orb(q, 5);
        for (let j = 1; j < 5; j++) { const r2 = r - j * 0.13; add(() => ART.fxBloom && ART.fxBloom(g, me.x + Math.cos(r2) * 68, me.y + Math.sin(r2) * 50, 10 - j * 2, col, 0.4 - j * 0.08)); }
        for (const e of en) if (Math.hypot(q.x - e.x, q.y - e.y) < 22) mini(e, 0.3, 0.7); } }); }
    if (v === 'stick') { const k = seg(0, 0.3), M = E[1]; if (k < 1) fx.push(() => { const q = lerp(P, M, Math.max(0, k)); g.strokeStyle = '#e8e2d4'; g.lineWidth = 2; g.beginPath(); g.moveTo(q.x - 8, q.y); g.lineTo(q.x + 4, q.y); g.stroke(); });
      else if (T < 1.3) fx.push(() => { const f = 10 + 30 * (T - 0.3); add(() => ART.fxBloom && ART.fxBloom(g, M.x, M.y - 4, 8 + (T - 0.3) * 14, '#ffd88a', 0.5 + 0.5 * Math.sin(T * f))); g.strokeStyle = '#e8e2d4'; g.lineWidth = 2; g.beginPath(); g.moveTo(M.x - 12, M.y - 4); g.lineTo(M.x - 2, M.y - 2); g.stroke(); });
      fx.push(() => mini(M, seg(1.3, 0.8), 1.6)); }
    if (v === 'seek') [E[0], E[2]].forEach((e, i) => { const k = Math.max(0, seg(0, 0.8)); if (k < 1) fx.push(() => { const s = i ? 1 : -1, q = lerp(P, e, k), off = Math.sin(k * Math.PI) * 50 * s; orb({ x: q.x, y: q.y + off }, 5); dot({ x: q.x - 6, y: q.y + off }, 2, '#9cf0d8'); }); fx.push(() => mini(e, seg(0.8, 0.6), 1)); });
    if (v === 'erupt') [E[0], E[2]].forEach((e, i) => { const t0 = 0.2 + i * 0.15, k = seg(t0, 0.3);
      if (k > 0 && k < 1) fx.push(() => { g.globalAlpha = k; g.strokeStyle = col; g.lineWidth = 1.5; g.beginPath(); g.ellipse(e.x, e.y + 6, 16 * k, 6 * k, 0, 0, 7); g.stroke(); g.globalAlpha = 1; });
      fx.push(() => { const k2 = seg(t0 + 0.3, 0.7); if (k2 > 0 && k2 < 1) { g.globalAlpha = 1 - k2; g.fillStyle = col; const h = 46 * Math.min(1, k2 * 4); g.fillRect(e.x - 6, e.y + 6 - h, 12, h); g.fillStyle = '#fff'; g.fillRect(e.x - 2, e.y + 6 - h, 4, h); g.globalAlpha = 1; } mini(e, k2, 1); }); });
    if (v === 'dash') { const Z = { x: E[1].x - 28, y: E[1].y }, k = Math.min(1, Math.max(0, seg(0.1, 0.35))); me = lerp(P, Z, k);
      if (k > 0 && k < 1) fx.push(() => { add(() => { for (let j = 0; j < 6; j++) ART.fxBloom && ART.fxBloom(g, me.x - (me.x - P.x) * j / 6, me.y, 14, col, 0.5 - j * 0.07); }); });
      fx.push(() => mini(Z, seg(0.45, 0.8), 1.7)); }
    if (v === 'pull') { fx.push(() => mini(P, seg(0, 0.5), 1)); const k = Math.min(1, Math.max(0, seg(0.5, 0.35)));
      en = E.map(e => lerp(e, C, k * 0.7)); if (k > 0 && k < 1) fx.push(() => { g.strokeStyle = col; g.globalAlpha = 0.7; g.lineWidth = 1.5; for (const e of en) { g.beginPath(); g.moveTo(e.x, e.y); g.lineTo(C.x, C.y); g.stroke(); } g.globalAlpha = 1; });
      fx.push(() => mini(C, seg(0.9, 0.7), 1.8)); }
    drawEn(); g.fillStyle = '#e8e2d4'; g.fillRect(me.x - 7, me.y - 7, 14, 14);
    for (const f of fx) f();
  }

  function ultPreview(g, W, H, moves, cols, t) {   // 궁극기: 재료 동작이 차례로 이어지고, 마지막에 모든 성질 색으로 크게 터진다
    const n = moves.length, seg = 1.0, T = t % (n * seg + 1.6), i = Math.min(n - 1, Math.floor(T / seg));
    if (T < n * seg) { fusePreview(g, W, H, moves[i], null, (T - i * seg) * 0.9, cols[i] || cols[0]);
      g.fillStyle = 'rgba(232,220,188,0.85)'; g.font = '12px serif'; g.fillText('①②③'[i], 8, 16); return; }
    const k = (T - n * seg) / 1.6, cx = W - 60, cy = H / 2;
    fusePreview(g, W, H, '__none', null, 0, cols[0]);
    const o = g.globalCompositeOperation; g.globalCompositeOperation = 'lighter';
    if (k < 0.2 && ART.fxBloom) ART.fxBloom(g, cx, cy, H * 0.9, cols[0], (0.2 - k) * 2.5);
    cols.forEach((c, j) => { const r = (k * 1.3 - j * 0.12) * W * 0.6; if (r <= 0) return; const a = Math.max(0, 1 - k);
      g.globalAlpha = a * 0.45; g.strokeStyle = c; g.lineWidth = 16 * a + 2; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke();
      g.globalAlpha = a; g.lineWidth = 3; g.stroke(); });
    g.globalAlpha = 1; g.globalCompositeOperation = o;
    g.fillStyle = 'rgba(232,220,188,0.85)'; g.font = '12px serif'; g.fillText('터진다', 8, 16);
  }
  function bossShield(g, b) {   // 녹슨 방패: 앞쪽 두꺼운 호 + 등 뒤 약점(금빛 마름모가 깜빡임)
    { const a = b.aim + Math.PI, x = b.x + Math.cos(a) * (b.r + 14), y = b.y + Math.sin(a) * (b.r + 14), s = 7 + Math.sin(performance.now() / 110) * 2;
      g.fillStyle = 'rgba(255,214,120,0.9)'; g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s, y); g.lineTo(x, y + s); g.lineTo(x - s, y); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(255,214,120,0.35)'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, s + 6, 0, 7); g.stroke(); }
    g.strokeStyle = '#8a6a48'; g.lineWidth = 9; g.beginPath(); g.arc(b.x, b.y, b.r + 8, b.aim - CFG.boss.shield.arc * 0.75, b.aim + CFG.boss.shield.arc * 0.75); g.stroke();
    g.strokeStyle = '#c49a62'; g.lineWidth = 2; g.beginPath(); g.arc(b.x, b.y, b.r + 12, b.aim - CFG.boss.shield.arc * 0.7, b.aim + CFG.boss.shield.arc * 0.7); g.stroke();
  }
  return { RUNES, ultPreview, grade, seal, fogSpill, floor, walls, propList, prop, chest, shadow, lockRing, floorMsg, stain, rim, offArrow, subtitle, bossShield, fusePreview, torch, darkness, player, shatter, spotLabel, spirit, summon, tomb, rise, colossus, marchRank, mark, king, totem, clone, guard, rune, cooldown, enemy, telegraph, shot, slash, wave, skillIcon, pshot, nova, zap, charge, slam, hazRing, ringTell, bossBar, ending, ring, spark, edge, dodgeTrail, popText };
})();
