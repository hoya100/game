// v5.0 HUD: 소울류처럼 — 가는 청동 테, 어두운 쇠 바탕, 그림 아이콘(글자 대신), 눌린 듯한 쿨타임
'use strict';
const HUD = (() => {
  const BR = '#8a6a3a', BR2 = '#c9a564', DK = '#0b0a09';
  // 가로 막대: 쇠 홈 + 청동 선 + 끝 장식
  function frame(g, x, y, w, h) {
    g.fillStyle = 'rgba(5,4,4,0.78)'; g.fillRect(x - 3, y - 3, w + 6, h + 6);
    g.strokeStyle = 'rgba(138,106,58,0.85)'; g.lineWidth = 1; g.strokeRect(x - 2.5, y - 2.5, w + 5, h + 5);
    g.strokeStyle = 'rgba(0,0,0,0.9)'; g.strokeRect(x - 0.5, y - 0.5, w + 1, h + 1);
    g.fillStyle = BR2; g.fillRect(x + w + 3, y - 3, 1, h + 6);   // 오른쪽 끝 눈금
  }
  function fill(g, x, y, w, h, c1, c2) {
    if (w <= 0) return; const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, c1); gr.addColorStop(1, c2);
    g.fillStyle = gr; g.fillRect(x, y, w, h);
    g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x, y, w, 1);
    g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(x + w - 1, y, 1, h);   // 끝이 살짝 빛남
  }
  function gem(g, x, y, s, c) {   // 막대 왼쪽 마름모 장식
    g.fillStyle = DK; g.beginPath(); g.moveTo(x, y - s - 2); g.lineTo(x + s + 2, y); g.lineTo(x, y + s + 2); g.lineTo(x - s - 2, y); g.closePath(); g.fill();
    g.strokeStyle = BR2; g.lineWidth = 1; g.stroke();
    g.fillStyle = c; g.beginPath(); g.moveTo(x, y - s + 1); g.lineTo(x + s - 1, y); g.lineTo(x, y + s - 1); g.lineTo(x - s + 1, y); g.closePath(); g.fill();
  }
  function bars(g, p, stam, stamMax, held, dungeon) {
    const X = 30, hw = Math.min(230, 120 + p.maxHp * 0.7), sw = Math.min(200, 40 + stamMax * 34);
    // 체력
    frame(g, X, 14, hw, 8);
    fill(g, X, 14, hw * Math.max(0, p.lag) / p.maxHp, 8, '#d9b878', '#8a6a30');
    fill(g, X, 14, hw * Math.max(0, p.hp) / p.maxHp, 8, '#b8262a', '#5a0c0f');
    if (p.hp / p.maxHp < 0.3) { g.globalAlpha = 0.25 + 0.25 * Math.sin(performance.now() / 160); g.fillStyle = '#ff3a2a'; g.fillRect(X, 14, hw * p.hp / p.maxHp, 8); g.globalAlpha = 1; }
    // 스태미너: 이어진 막대 + 한 번 구르기마다 가는 눈금
    frame(g, X, 29, sw, 5);
    const f = Math.max(0, stam) / stamMax, tired = p.winded > 0;
    fill(g, X, 29, sw * f, 5, tired ? '#6d7a4a' : '#5cb07a', tired ? '#2e3a22' : '#1f5a36');
    g.fillStyle = 'rgba(0,0,0,0.85)'; for (let i = 1; i < stamMax; i++) g.fillRect(Math.round(X + sw * i / stamMax), 29, 1, 5);
    gem(g, 15, 24, 7, p.hp / p.maxHp < 0.3 ? '#7a1418' : '#3a0d0f');
    // 지닌 경험치(새기기 전): 룬 마름모 + 숫자
    if (dungeon) { g.font = '12px ' + FONT; g.textAlign = 'left'; g.textBaseline = 'middle';
      const s = String(held), w = g.measureText(s).width + 26;
      g.fillStyle = 'rgba(5,4,4,0.6)'; g.fillRect(X - 2, 41, w, 16); g.fillStyle = 'rgba(138,106,58,0.6)'; g.fillRect(X - 2, 56, w, 1);
      g.fillStyle = held ? '#e8d6a6' : 'rgba(170,160,140,0.55)'; g.save(); g.translate(X + 7, 49); g.rotate(Math.PI / 4); g.fillRect(-3, -3, 6, 6); g.restore();
      g.fillText(s, X + 18, 49.5); g.textBaseline = 'alphabetic'; }
  }
  // 둥근 버튼 바탕: 어두운 돌 + 안쪽 그림자 + 가는 청동 고리
  function disc(g, x, y, r, ready, gold) {
    const gr = g.createRadialGradient(x - r * 0.3, y - r * 0.4, r * 0.1, x, y, r);
    gr.addColorStop(0, ready ? 'rgba(52,46,40,0.78)' : 'rgba(30,27,24,0.6)'); gr.addColorStop(1, ready ? 'rgba(12,10,9,0.82)' : 'rgba(8,7,6,0.6)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.9)'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r - 1.5, 0, 7); g.stroke();
    g.strokeStyle = gold ? (ready ? BR2 : 'rgba(201,165,100,0.35)') : (ready ? 'rgba(160,126,72,0.9)' : 'rgba(110,90,60,0.4)'); g.lineWidth = 1.2; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke();
    g.strokeStyle = 'rgba(255,240,210,0.07)'; g.lineWidth = 1; g.beginPath(); g.arc(x, y, r - 4, Math.PI * 1.05, Math.PI * 1.75); g.stroke();
    // 위·아래·좌·우 작은 꺾쇠
    g.fillStyle = ready ? BR2 : 'rgba(150,120,80,0.4)';
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 - Math.PI / 2; g.save(); g.translate(x + Math.cos(a) * r, y + Math.sin(a) * r); g.rotate(a + Math.PI / 4); g.fillRect(-1.6, -1.6, 3.2, 3.2); g.restore(); }
  }
  // 그림 아이콘(글자 대신). 모두 은빛 선 하나로
  function glyph(g, id, x, y, r, ready, extra) {
    const c = ready ? 'rgba(226,218,200,0.92)' : 'rgba(170,160,140,0.4)'; g.strokeStyle = c; g.fillStyle = c; g.lineCap = 'round'; g.lineJoin = 'round';
    const s = r * 0.5; g.save(); g.translate(x, y);
    if (id === 'attack') {   // 곧은 검
      g.rotate(-Math.PI / 4); g.lineWidth = Math.max(2, r * 0.07);
      g.beginPath(); g.moveTo(0, -s * 1.25); g.lineTo(s * 0.13, -s * 1.05); g.lineTo(s * 0.13, s * 0.45); g.lineTo(-s * 0.13, s * 0.45); g.lineTo(-s * 0.13, -s * 1.05); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(-s * 0.45, s * 0.5); g.lineTo(s * 0.45, s * 0.5); g.stroke();
      g.beginPath(); g.moveTo(0, s * 0.5); g.lineTo(0, s * 0.95); g.stroke(); g.beginPath(); g.arc(0, s * 1.05, s * 0.1, 0, 7); g.fill();
    } else if (id === 'dodge') {   // 휘어 도는 화살
      g.lineWidth = Math.max(2, r * 0.08); g.beginPath(); g.arc(0, 0, s * 0.75, Math.PI * 0.85, Math.PI * 2.25); g.stroke();
      const a = Math.PI * 2.25, ex = Math.cos(a) * s * 0.75, ey = Math.sin(a) * s * 0.75;
      g.beginPath(); g.moveTo(ex + s * 0.32, ey - s * 0.05); g.lineTo(ex, ey); g.lineTo(ex - s * 0.05, ey - s * 0.36); g.stroke();
      g.globalAlpha *= 0.5; g.beginPath(); g.arc(0, 0, s * 0.42, Math.PI * 1.1, Math.PI * 1.8); g.stroke();
    } else if (id === 'potion') {   // 호박색 약병 + 남은 수
      const am = ready ? '#e0a24a' : 'rgba(150,110,60,0.5)';
      g.lineWidth = 1.5; g.beginPath(); g.moveTo(-s * 0.18, -s * 0.8); g.lineTo(s * 0.18, -s * 0.8); g.lineTo(s * 0.18, -s * 0.35);
      g.quadraticCurveTo(s * 0.62, -s * 0.15, s * 0.55, s * 0.3); g.quadraticCurveTo(s * 0.45, s * 0.72, 0, s * 0.72); g.quadraticCurveTo(-s * 0.45, s * 0.72, -s * 0.55, s * 0.3);
      g.quadraticCurveTo(-s * 0.62, -s * 0.15, -s * 0.18, -s * 0.35); g.closePath(); g.stroke();
      if (ready) { g.save(); g.clip(); const gr = g.createLinearGradient(0, -s * 0.1, 0, s * 0.7); gr.addColorStop(0, '#ffd27a'); gr.addColorStop(1, '#a8541c'); g.fillStyle = gr; g.fillRect(-s, -s * 0.05, s * 2, s); g.restore();
        g.globalCompositeOperation = 'lighter'; const b = g.createRadialGradient(0, s * 0.3, 0, 0, s * 0.3, s * 1.1); b.addColorStop(0, 'rgba(255,170,70,0.35)'); b.addColorStop(1, 'rgba(255,170,70,0)'); g.fillStyle = b; g.beginPath(); g.arc(0, s * 0.3, s * 1.1, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; }
      g.fillStyle = am; g.font = `${Math.round(r * 0.42)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(extra), s * 0.95, s * 0.85); g.textBaseline = 'alphabetic';
    } else if (id === 'ult') {   // 금 간 왕관 룬
      g.lineWidth = Math.max(1.6, r * 0.06);
      g.beginPath(); g.moveTo(-s * 0.7, s * 0.4); g.lineTo(-s * 0.75, -s * 0.35); g.lineTo(-s * 0.35, s * 0.02); g.lineTo(0, -s * 0.6); g.lineTo(s * 0.35, s * 0.02); g.lineTo(s * 0.75, -s * 0.35); g.lineTo(s * 0.7, s * 0.4); g.closePath(); g.stroke();
      g.beginPath(); g.moveTo(-s * 0.05, -s * 0.15); g.lineTo(s * 0.08, s * 0.12); g.lineTo(-s * 0.02, s * 0.4); g.stroke();
    }
    g.restore();
  }
  // 쿨타임: 남은 만큼 시계 반대로 어둡게 덮고, 덮개 끝에 금빛 선 + 남은 초
  function cool(g, x, y, r, frac, left) {
    const a0 = -Math.PI / 2, a1 = a0 + (1 - frac) * Math.PI * 2;
    g.fillStyle = 'rgba(0,0,0,0.62)'; g.beginPath(); g.moveTo(x, y); g.arc(x, y, r - 1, a1, a0 + Math.PI * 2); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(232,200,130,0.85)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a1) * (r - 1), y + Math.sin(a1) * (r - 1)); g.stroke();
    g.fillStyle = 'rgba(240,232,214,0.95)'; g.font = `${Math.round(r * 0.5)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = '#000'; g.shadowBlur = 4; g.fillText(left < 1 ? left.toFixed(1) : String(Math.ceil(left)), x, y + 1); g.shadowBlur = 0; g.textBaseline = 'alphabetic';
  }
  function readyGlow(g, x, y, r, t) {   // 궁극기가 찼을 때: 숨 쉬듯 번지는 금빛
    const k = 0.5 + 0.5 * Math.sin(t * 2.4); g.globalCompositeOperation = 'lighter';
    const b = g.createRadialGradient(x, y, r * 0.6, x, y, r * 1.5); b.addColorStop(0, `rgba(230,180,90,${0.22 * k})`); b.addColorStop(1, 'rgba(230,180,90,0)');
    g.fillStyle = b; g.beginPath(); g.arc(x, y, r * 1.5, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over';
    g.strokeStyle = `rgba(240,200,120,${0.35 + 0.4 * k})`; g.lineWidth = 1; g.beginPath(); g.arc(x, y, r + 3, 0, 7); g.stroke();
  }
  function pause(g, b) {
    g.fillStyle = 'rgba(5,4,4,0.55)'; g.fillRect(b.x - 12, b.y - 12, 24, 24); g.strokeStyle = 'rgba(138,106,58,0.7)'; g.lineWidth = 1; g.strokeRect(b.x - 11.5, b.y - 11.5, 23, 23);
    g.fillStyle = 'rgba(226,218,200,0.8)'; g.fillRect(b.x - 4, b.y - 5, 2, 10); g.fillRect(b.x + 2, b.y - 5, 2, 10);
  }
  function place(g, x, y, text) {   // 장소 이름: 작은 글자 + 아래 가는 금선(가운데서 옅어짐)
    g.font = '12px ' + FONT; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(214,200,170,0.6)'; g.fillText(text, x, y);
    const w = g.measureText(text).width, gr = g.createLinearGradient(x - w, 0, x, 0); gr.addColorStop(0, 'rgba(160,126,72,0)'); gr.addColorStop(1, 'rgba(160,126,72,0.6)');
    g.fillStyle = gr; g.fillRect(x - w, y + 9, w, 1); g.textBaseline = 'alphabetic';
  }
  function boss(g, w, h, b) {   // 보스 체력: 넓고 가는 막대 + 이름은 왼쪽 위 작게
    const L = Math.max(w * 0.34, 280), bw = Math.max(200, Math.min(480, w - L - 190)), x = L, y = 30;   // 내 체력과 겹치지 않게 그 오른쪽부터
    if (b.flash > 0) b.lagHold = 0.6; b.lagHold = (b.lagHold || 0) - 1 / 60; if (b.lagHold <= 0) b.lag = Math.max(b.hp, (b.lag ?? b.hp) - b.maxHp * 0.006); else b.lag = Math.max(b.lag ?? b.hp, b.hp);
    frame(g, x, y, bw, 6);
    fill(g, x, y, bw * Math.max(0, b.lag) / b.maxHp, 6, '#d9b878', '#8a6a30');
    fill(g, x, y, bw * Math.max(0, b.hp) / b.maxHp, 6, b.invuln > 0 ? '#8a8a8a' : '#a8202a', b.invuln > 0 ? '#3a3a3a' : '#4a080c');
    g.fillStyle = BR2; for (const sx of [x - 6, x + bw + 6]) { g.save(); g.translate(sx, y + 3); g.rotate(Math.PI / 4); g.fillRect(-2.5, -2.5, 5, 5); g.restore(); }
    g.fillStyle = 'rgba(232,222,200,0.92)'; g.font = '14px ' + FONT; g.textAlign = 'left'; g.shadowColor = '#000'; g.shadowBlur = 4;
    g.fillText(BOSSES[b.stage || 1].name, x, y - 8); g.shadowBlur = 0;
  }
  return { bars, disc, glyph, cool, readyGlow, pause, place, boss };
})();
