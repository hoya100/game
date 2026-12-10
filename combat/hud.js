// v5.2 HUD: 선으로, 디테일 위주 — 은빛 쇠 장식 틀, 둥근 관처럼 빛나는 막대, 끝의 매듭 장식, 가시 돋은 원형 문장
'use strict';
const HUD = (() => {
  const OUT = '#08090c';
  const metal = (g, x0, y0, x1, y1, dim = 1) => { const m = g.createLinearGradient(x0, y0, x1, y1), k = v => Math.round(v * dim);
    m.addColorStop(0, `rgb(${k(236)},${k(238)},${k(244)})`); m.addColorStop(0.35, `rgb(${k(150)},${k(156)},${k(170)})`); m.addColorStop(0.6, `rgb(${k(72)},${k(76)},${k(88)})`); m.addColorStop(1, `rgb(${k(170)},${k(174)},${k(186)})`); return m; };
  const tube = (g, y, h, c) => { const t = g.createLinearGradient(0, y, 0, y + h); t.addColorStop(0, c[3]); t.addColorStop(0.28, c[0]); t.addColorStop(0.5, c[1]); t.addColorStop(1, c[2]); return t; };
  const HP = ['#f07a78', '#b8262f', '#3e070b', '#6a1218'], LAG = ['#f2dca0', '#b8914c', '#4a3214', '#6b5228'];
  const ST = ['#8cf0b4', '#26a862', '#0b3a22', '#145a34'], STT = ['#b6c48e', '#6c7a48', '#262c18', '#3a4224'];
  const EMPTY = ['#3a4166', '#1f2440', '#0a0c18', '#15182c'], GREY = ['#d8d8d8', '#7a7a7a', '#2a2a2a', '#444'];

  // 매듭 장식: 끝에 붙는 쇠 장식(뾰족한 틀 안에 엇갈린 두 곡선)
  function knot(g, x, y, h, flip = 1) {
    const s = h * 0.95; g.save(); g.translate(x, y); g.scale(flip, 1);
    const path = () => { g.beginPath(); g.moveTo(-s * 0.9, -s); g.lineTo(s * 0.5, -s); g.lineTo(s * 1.25, 0); g.lineTo(s * 0.5, s); g.lineTo(-s * 0.9, s); g.lineTo(-s * 0.45, 0); g.closePath(); };
    path(); g.fillStyle = 'rgba(10,11,16,0.85)'; g.fill();
    g.lineJoin = 'round'; g.lineWidth = 3.2; g.strokeStyle = OUT; path(); g.stroke(); g.lineWidth = 1.6; g.strokeStyle = metal(g, 0, -s, 0, s); path(); g.stroke();
    const x1 = () => { g.beginPath(); g.moveTo(-s * 0.55, -s * 0.7); g.bezierCurveTo(-s * 0.05, -s * 0.7, s * 0.05, s * 0.7, s * 0.55, s * 0.7);
      g.moveTo(-s * 0.55, s * 0.7); g.bezierCurveTo(-s * 0.05, s * 0.7, s * 0.05, -s * 0.7, s * 0.55, -s * 0.7); };
    g.lineWidth = 2.6; g.strokeStyle = OUT; x1(); g.stroke(); g.lineWidth = 1.2; g.strokeStyle = metal(g, 0, -s, 0, s); x1(); g.stroke();
    g.fillStyle = '#eef0f6'; g.fillRect(s * 0.85, -0.6, 2, 1.2);
    g.restore();
  }
  // 막대: 위·아래 가는 은 레일 + 관 모양 채움(빈 곳은 짙은 남색) + 채움 끝에 매듭, 맨 끝에 쇠 마개
  function bar(g, x, y, len, h, parts, o = {}) {
    const top = y - 2.5, bot = y + h + 2.5;
    g.fillStyle = 'rgba(4,5,8,0.75)'; g.fillRect(x - 1, top - 1.5, len + 2, h + 8);
    g.fillStyle = tube(g, y, h, EMPTY); g.fillRect(x, y, len, h);
    let end = 0;
    for (const P of parts) { const w = len * Math.max(0, Math.min(1, P.f)); if (w <= 0) continue; end = w;
      g.fillStyle = tube(g, y, h, P.c); g.fillRect(x, y, w, h);
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x, y + h * 0.22, w, Math.max(1, h * 0.12)); }
    if (o.ticks) { g.fillStyle = 'rgba(0,0,0,0.75)'; for (let i = 1; i < o.ticks; i++) g.fillRect(Math.round(x + len * i / o.ticks), y, 1.5, h); }
    for (const yy of [top, bot]) { g.fillStyle = OUT; g.fillRect(x - 2, yy - 1.5, len + 4, 3); g.fillStyle = metal(g, 0, yy - 1, 0, yy + 1); g.fillRect(x - 1, yy - 0.75, len + 2, 1.5); }
    g.fillStyle = OUT; g.fillRect(x + len - 1, top - 2, 5, bot - top + 4); g.fillStyle = metal(g, x + len, top, x + len, bot); g.fillRect(x + len, top - 1, 3, bot - top + 2);
    if (o.knot !== false && end > 4) knot(g, x + end, y + h / 2, h / 2 + 4);
  }
  // 왼쪽 원형 문장: 검은 유리알 + 은 고리 + 가시 장식 + 막대를 무는 집게
  function medallion(g, cx, cy, R, low, t) {
    for (let i = 0; i < 7; i++) { const a = -Math.PI * 0.95 + i * Math.PI * 0.32, a2 = a + 0.22, L = R * (i % 2 ? 1.42 : 1.62);
      const p = () => { g.beginPath(); g.moveTo(cx + Math.cos(a - 0.2) * R, cy + Math.sin(a - 0.2) * R); g.quadraticCurveTo(cx + Math.cos(a) * R * 1.25, cy + Math.sin(a) * R * 1.25, cx + Math.cos(a2) * L, cy + Math.sin(a2) * L);
        g.quadraticCurveTo(cx + Math.cos(a + 0.15) * R * 1.1, cy + Math.sin(a + 0.15) * R * 1.1, cx + Math.cos(a + 0.25) * R, cy + Math.sin(a + 0.25) * R); g.closePath(); };
      p(); g.lineWidth = 2.5; g.strokeStyle = OUT; g.stroke(); p(); g.fillStyle = metal(g, cx - R, cy - R * 1.6, cx + R, cy + R * 1.6, 0.85); g.fill(); }
    const arm = (yy, w) => { g.beginPath(); g.moveTo(cx + R * 0.6, cy - R * 0.4 + (yy - cy) * 0.3); g.quadraticCurveTo(cx + R * 1.2, yy - 2, cx + R * 1.6, yy - w); g.lineTo(cx + R * 1.75, yy); g.lineTo(cx + R * 1.6, yy + w); g.quadraticCurveTo(cx + R * 1.1, yy + 3, cx + R * 0.6, cy + R * 0.4 + (yy - cy) * 0.3); g.closePath(); };
    for (const [yy, w] of [[cy - R * 0.38, 7], [cy + R * 0.38, 5]]) { arm(yy, w); g.lineWidth = 3; g.strokeStyle = OUT; g.stroke(); arm(yy, w); g.fillStyle = metal(g, 0, yy - w, 0, yy + w, 0.9); g.fill(); }
    g.beginPath(); g.arc(cx, cy, R + 1.5, 0, 7); g.fillStyle = OUT; g.fill();
    g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fillStyle = metal(g, cx - R, cy - R, cx + R, cy + R); g.fill();
    g.beginPath(); g.arc(cx, cy, R - 3, 0, 7); g.fillStyle = OUT; g.fill();
    const gl = g.createRadialGradient(cx - R * 0.3, cy - R * 0.35, 1, cx, cy, R - 4), pulse = low ? 0.5 + 0.5 * Math.sin(t * 6) : 0;
    gl.addColorStop(0, low ? `rgb(${Math.round(200 + 55 * pulse)},60,50)` : '#4a2a2c'); gl.addColorStop(0.5, low ? '#5a0e10' : '#1c1014'); gl.addColorStop(1, '#050406');
    g.beginPath(); g.arc(cx, cy, R - 4, 0, 7); g.fillStyle = gl; g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 1.2; g.beginPath(); g.arc(cx, cy, R - 6, Math.PI * 1.1, Math.PI * 1.55); g.stroke();
    g.strokeStyle = 'rgba(200,205,220,0.35)'; g.lineWidth = 0.8; g.beginPath(); g.arc(cx, cy, R - 1.5, 0, 7); g.stroke();
  }
  function bars(g, p, stam, stamMax, held, dungeon) {
    const t = performance.now() / 1000, low = p.hp / p.maxHp < 0.3, X = 70;
    const hw = Math.min(170, 90 + p.maxHp * 0.5), sw = Math.min(140, 36 + stamMax * 26);
    bar(g, X, 26, hw, 9, [{ f: p.lag / p.maxHp, c: LAG }, { f: p.hp / p.maxHp, c: HP }]);
    if (low) { g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,60,40,${0.12 + 0.12 * Math.sin(t * 6)})`; g.fillRect(X, 26, hw * Math.max(0, p.hp) / p.maxHp, 9); g.globalCompositeOperation = 'source-over'; }
    bar(g, X, 44, sw, 6, [{ f: Math.max(0, stam) / stamMax, c: p.winded > 0 ? STT : ST }], { ticks: stamMax });
    medallion(g, 38, 38, 21, low, t);
    if (dungeon) {
      const x = 74, y = 68; g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.fillStyle = OUT; g.fillRect(-5, -5, 10, 10); g.fillStyle = metal(g, -4, -4, 4, 4); g.fillRect(-4, -4, 8, 8);
      g.fillStyle = held ? '#e8d6a6' : '#3a3a40'; g.fillRect(-2, -2, 4, 4); g.restore();
      g.font = '13px ' + FONT; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#000'; g.fillText(String(held), x + 13, y + 1.5);
      g.fillStyle = held ? '#e8dcc0' : 'rgba(170,165,160,0.55)'; g.fillText(String(held), x + 12, y + 0.5); g.textBaseline = 'alphabetic'; }
  }

  // ---------- 둥근 버튼: 은 고리 + 가는 안쪽 선 + 네 방향 작은 장식 ----------
  function disc(g, x, y, r, ready, gold) {
    const dim = ready ? 1 : 0.55;
    const bg = g.createRadialGradient(x - r * 0.3, y - r * 0.4, r * 0.1, x, y, r);
    bg.addColorStop(0, ready ? 'rgba(44,46,56,0.8)' : 'rgba(26,27,32,0.6)'); bg.addColorStop(1, ready ? 'rgba(8,9,12,0.85)' : 'rgba(6,6,8,0.6)');
    g.fillStyle = bg; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.lineWidth = 4.5; g.strokeStyle = OUT; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke();
    g.lineWidth = 2.2; g.strokeStyle = metal(g, x - r, y - r, x + r, y + r, dim); g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke();
    g.lineWidth = 0.8; g.strokeStyle = `rgba(200,205,220,${0.3 * dim})`; g.beginPath(); g.arc(x, y, r - 5, 0, 7); g.stroke();
    if (gold) { g.strokeStyle = `rgba(210,180,120,${0.45 * dim})`; g.beginPath(); g.arc(x, y, r - 7.5, 0, 7); g.stroke(); }
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 - Math.PI / 2;
      g.save(); g.translate(x + Math.cos(a) * r, y + Math.sin(a) * r); g.rotate(a);
      g.beginPath(); g.moveTo(-5, 0); g.lineTo(0, -3.5); g.lineTo(5, 0); g.lineTo(0, 3.5); g.closePath(); g.lineWidth = 2; g.strokeStyle = OUT; g.stroke();
      g.fillStyle = metal(g, -4, -3, 4, 3, dim); g.fill(); g.restore(); }
  }
  function glyph(g, id, x, y, r, ready, extra) {
    const c = ready ? 'rgba(230,232,238,0.95)' : 'rgba(160,162,170,0.4)', s = r * 0.5; g.save(); g.translate(x, y);
    g.strokeStyle = c; g.fillStyle = c; g.lineCap = 'round'; g.lineJoin = 'round'; g.shadowColor = '#000'; g.shadowBlur = 4;
    if (id === 'attack') { g.rotate(-Math.PI / 4); g.lineWidth = Math.max(2, r * 0.06);
      g.fillStyle = ready ? metal(g, -s * 0.15, 0, s * 0.15, 0) : c; g.beginPath(); g.moveTo(0, -s * 1.25); g.lineTo(s * 0.13, -s * 1.02); g.lineTo(s * 0.13, s * 0.42); g.lineTo(-s * 0.13, s * 0.42); g.lineTo(-s * 0.13, -s * 1.02); g.closePath(); g.fill();
      g.strokeStyle = ready ? '#c9a564' : c; g.beginPath(); g.moveTo(-s * 0.46, s * 0.48); g.lineTo(s * 0.46, s * 0.48); g.stroke();
      g.strokeStyle = ready ? '#6a4a2a' : c; g.beginPath(); g.moveTo(0, s * 0.52); g.lineTo(0, s * 0.92); g.stroke();
      g.fillStyle = ready ? '#c9a564' : c; g.beginPath(); g.arc(0, s * 1.04, s * 0.11, 0, 7); g.fill(); }
    else if (id === 'dodge') { g.lineWidth = Math.max(2, r * 0.07);
      for (const [ox, al] of [[-s * 0.3, 0.45], [s * 0.2, 1]]) { g.globalAlpha = al; g.beginPath(); g.moveTo(ox - s * 0.25, -s * 0.6); g.lineTo(ox + s * 0.35, 0); g.lineTo(ox - s * 0.25, s * 0.6); g.stroke(); }
      g.globalAlpha = 1; }
    else if (id === 'potion') { g.lineWidth = 1.5; const body = () => { g.beginPath(); g.moveTo(-s * 0.18, -s * 0.8); g.lineTo(s * 0.18, -s * 0.8); g.lineTo(s * 0.18, -s * 0.35);
        g.quadraticCurveTo(s * 0.62, -s * 0.15, s * 0.55, s * 0.3); g.quadraticCurveTo(s * 0.45, s * 0.72, 0, s * 0.72); g.quadraticCurveTo(-s * 0.45, s * 0.72, -s * 0.55, s * 0.3);
        g.quadraticCurveTo(-s * 0.62, -s * 0.15, -s * 0.18, -s * 0.35); g.closePath(); };
      if (ready) { g.save(); body(); g.clip(); const gr = g.createLinearGradient(0, -s * 0.1, 0, s * 0.7); gr.addColorStop(0, '#ffd27a'); gr.addColorStop(1, '#a8541c'); g.fillStyle = gr; g.fillRect(-s, -s * 0.05, s * 2, s); g.restore(); }
      body(); g.stroke(); g.shadowBlur = 0;
      g.font = `${Math.round(r * 0.42)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000'; g.fillText(String(extra), s + 1, s * 0.9 + 1);
      g.fillStyle = ready ? '#f0c878' : c; g.fillText(String(extra), s, s * 0.9); g.textBaseline = 'alphabetic'; }
    else if (id === 'ult') { g.lineWidth = Math.max(1.6, r * 0.05); g.strokeStyle = ready ? '#e2c27a' : c;
      g.beginPath(); g.moveTo(-s * 0.7, s * 0.4); g.lineTo(-s * 0.75, -s * 0.35); g.lineTo(-s * 0.35, s * 0.02); g.lineTo(0, -s * 0.6); g.lineTo(s * 0.35, s * 0.02); g.lineTo(s * 0.75, -s * 0.35); g.lineTo(s * 0.7, s * 0.4); g.closePath(); g.stroke();
      g.beginPath(); g.moveTo(-s * 0.05, -s * 0.15); g.lineTo(s * 0.08, s * 0.12); g.lineTo(-s * 0.02, s * 0.4); g.stroke(); }
    g.restore();
  }
  function skill(g, x, y, r, shape, els, ready) { g.globalAlpha = ready ? 0.92 : 0.32; ART.skillIcon(g, x, y, r * 1.25, shape, els); g.globalAlpha = 1; }
  function cool(g, x, y, r, frac, left) {
    const a0 = -Math.PI / 2, a1 = a0 + (1 - frac) * Math.PI * 2;
    g.fillStyle = 'rgba(0,0,0,0.6)'; g.beginPath(); g.moveTo(x, y); g.arc(x, y, r - 3, a1, a0 + Math.PI * 2); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(236,238,244,0.85)'; g.lineWidth = 1.4; g.beginPath(); g.arc(x, y, r, a0, a1); g.stroke();
    g.font = `${Math.round(r * 0.5)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; const s = left < 1 ? left.toFixed(1) : String(Math.ceil(left));
    g.fillStyle = '#000'; g.fillText(s, x + 1, y + 2); g.fillStyle = 'rgba(240,240,244,0.95)'; g.fillText(s, x, y + 1); g.textBaseline = 'alphabetic';
  }
  function readyGlow(g, x, y, r, t) {
    const k = 0.5 + 0.5 * Math.sin(t * 2.4); g.globalCompositeOperation = 'lighter';
    const b = g.createRadialGradient(x, y, r * 0.7, x, y, r * 1.5); b.addColorStop(0, `rgba(230,190,110,${0.25 * k})`); b.addColorStop(1, 'rgba(230,190,110,0)');
    g.fillStyle = b; g.beginPath(); g.arc(x, y, r * 1.5, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over';
  }
  function pause(g, b) {
    g.fillStyle = 'rgba(6,7,10,0.6)'; g.beginPath(); g.arc(b.x, b.y, 13, 0, 7); g.fill();
    g.lineWidth = 3.5; g.strokeStyle = OUT; g.stroke(); g.lineWidth = 1.5; g.strokeStyle = metal(g, b.x - 13, b.y - 13, b.x + 13, b.y + 13); g.stroke();
    g.fillStyle = 'rgba(230,232,238,0.85)'; g.fillRect(b.x - 4.5, b.y - 5, 3, 10); g.fillRect(b.x + 1.5, b.y - 5, 3, 10);
  }
  function place(g, x, y, text) {
    g.font = '12px ' + FONT; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillStyle = '#000'; g.fillText(text, x + 1, y + 1); g.fillStyle = 'rgba(220,214,200,0.72)'; g.fillText(text, x, y); g.textBaseline = 'alphabetic';
    const w = g.measureText(text).width, gr = g.createLinearGradient(x - w, 0, x, 0); gr.addColorStop(0, 'rgba(200,205,220,0)'); gr.addColorStop(1, 'rgba(200,205,220,0.55)');
    g.fillStyle = gr; g.fillRect(x - w, y + 9, w, 1);
  }
  function boss(g, w, h, b) {   // 보스 체력: 같은 양식의 긴 막대, 양끝 매듭, 이름은 위
    const bw = Math.max(200, Math.min(460, w - 2 * 275)), L = (w - bw) / 2, y = 38;   // 화면 한가운데
    if (b.flash > 0) b.lagHold = 0.6; b.lagHold = (b.lagHold || 0) - 1 / 60; if (b.lagHold <= 0) b.lag = Math.max(b.hp, (b.lag ?? b.hp) - b.maxHp * 0.006); else b.lag = Math.max(b.lag ?? b.hp, b.hp);
    bar(g, L, y, bw, 7, [{ f: b.lag / b.maxHp, c: LAG }, { f: b.hp / b.maxHp, c: b.invuln > 0 ? GREY : HP }], { knot: false });
    knot(g, L - 4, y + 3.5, 8, -1); knot(g, L + bw + 6, y + 3.5, 8, 1);
    g.font = '14px ' + FONT; g.textAlign = 'center'; g.fillStyle = '#000'; g.fillText(BOSSES[b.stage || 1].name, w / 2 + 1, y - 9);
    g.fillStyle = 'rgba(236,232,222,0.95)'; g.fillText(BOSSES[b.stage || 1].name, w / 2, y - 10);
  }
  return { bars, disc, glyph, skill, cool, readyGlow, pause, place, boss };
})();
