// ①·② 시험판이 같이 쓰는 2D 그리기 도구. (sx, sy) = 발이 닿는 바닥 위치의 화면 좌표, u = 1칸의 화면 크기.

export function shadow(ctx, sx, sy, rx, ry, a = 0.4) {
  ctx.fillStyle = `rgba(0,0,0,${a})`;
  ctx.beginPath(); ctx.ellipse(sx, sy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
}

// 마법사: 로브 + 머리 + 모자 + 지팡이. face: 바라보는 방향(화면 기준 왼쪽/오른쪽만 반영)
export function drawWizard(ctx, sx, sy, u, p, faceRight, hurt) {
  const hop = Math.abs(Math.sin(p.walk)) * u * 0.08;
  const y = sy - hop, flip = faceRight ? 1 : -1;
  ctx.save();
  if (hurt > 0 && Math.floor(hurt * 14) % 2 === 0) ctx.globalAlpha = 0.45;
  // 지팡이 (몸 뒤)
  const sxs = sx + flip * u * 0.42, cast = p.cast > 0 ? -u * 0.15 : 0;
  ctx.strokeStyle = '#8a6438'; ctx.lineWidth = u * 0.08; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(sxs, y - u * 0.1); ctx.lineTo(sxs + flip * u * 0.05, y - u * 1.55 + cast); ctx.stroke();
  const gx = sxs + flip * u * 0.05, gy = y - u * 1.62 + cast;
  const gl = ctx.createRadialGradient(gx, gy, 0, gx, gy, u * 0.35);
  gl.addColorStop(0, 'rgba(255,200,120,0.9)'); gl.addColorStop(1, 'rgba(255,140,60,0)');
  ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(gx, gy, u * 0.35, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd38a'; ctx.beginPath(); ctx.arc(gx, gy, u * 0.09, 0, Math.PI * 2); ctx.fill();
  // 로브
  const robe = ctx.createLinearGradient(sx - u * 0.4, 0, sx + u * 0.4, 0);
  robe.addColorStop(0, '#22356b'); robe.addColorStop(0.5, '#3a5aa8'); robe.addColorStop(1, '#1d2c58');
  ctx.fillStyle = robe;
  ctx.beginPath();
  ctx.moveTo(sx - u * 0.22, y - u * 1.05); ctx.lineTo(sx + u * 0.22, y - u * 1.05);
  ctx.lineTo(sx + u * 0.42, y); ctx.quadraticCurveTo(sx, y + u * 0.08, sx - u * 0.42, y); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#d4af6a'; ctx.lineWidth = u * 0.04;
  ctx.beginPath(); ctx.moveTo(sx + u * 0.42, y); ctx.quadraticCurveTo(sx, y + u * 0.08, sx - u * 0.42, y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(sx, y - u * 1.0); ctx.lineTo(sx, y - u * 0.05); ctx.stroke();
  // 머리
  ctx.fillStyle = '#f1d2b4'; ctx.beginPath(); ctx.arc(sx, y - u * 1.22, u * 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2a1d16'; ctx.beginPath(); ctx.arc(sx + flip * u * 0.08, y - u * 1.22, u * 0.03, 0, Math.PI * 2); ctx.fill();
  // 모자
  ctx.fillStyle = '#1b2850';
  ctx.beginPath(); ctx.ellipse(sx, y - u * 1.34, u * 0.36, u * 0.08, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(sx - u * 0.22, y - u * 1.36); ctx.lineTo(sx + u * 0.22, y - u * 1.36);
  ctx.quadraticCurveTo(sx - flip * u * 0.05, y - u * 1.75, sx - flip * u * 0.3, y - u * 1.95); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#d4af6a'; ctx.lineWidth = u * 0.035;
  ctx.beginPath(); ctx.moveTo(sx - u * 0.2, y - u * 1.4); ctx.lineTo(sx + u * 0.2, y - u * 1.4); ctx.stroke();
  ctx.restore();
}

// 슬라임: 통통 튀며 납작해졌다 늘어났다
export function drawSlime(ctx, sx, sy, u, e) {
  const sq = Math.sin(e.hop) * 0.12, spawn = e.spawn > 0 ? 1 - e.spawn / 0.5 : 1;
  const w = u * 0.5 * (1 + sq) * spawn, h = u * 0.62 * (1 - sq) * spawn;
  ctx.save();
  ctx.globalAlpha = e.spawn > 0 ? 0.6 : 1;
  const g = ctx.createRadialGradient(sx - w * 0.3, sy - h * 0.8, w * 0.1, sx, sy - h * 0.4, w * 1.2);
  if (e.flash > 0) { g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#ffd0d0'); }
  else { g.addColorStop(0, '#ff9a8a'); g.addColorStop(0.5, '#d83a45'); g.addColorStop(1, '#6e1424'); }
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(sx - w, sy);
  ctx.bezierCurveTo(sx - w, sy - h * 1.2, sx + w, sy - h * 1.2, sx + w, sy);
  ctx.quadraticCurveTo(sx, sy + h * 0.15, sx - w, sy); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath(); ctx.ellipse(sx - w * 0.4, sy - h * 0.72, w * 0.18, h * 0.1, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2a0a10';
  ctx.beginPath(); ctx.arc(sx - w * 0.25, sy - h * 0.45, u * 0.05, 0, Math.PI * 2); ctx.arc(sx + w * 0.25, sy - h * 0.45, u * 0.05, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// 빛나는 것들 (불덩이·불꽃·폭발): 'lighter' 모드로 그림
export function glowBall(ctx, x, y, r) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3);
  g.addColorStop(0, 'rgba(255,250,220,1)'); g.addColorStop(0.2, 'rgba(255,190,90,0.95)');
  g.addColorStop(0.5, 'rgba(255,100,40,0.4)'); g.addColorStop(1, 'rgba(255,60,20,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 3, 0, Math.PI * 2); ctx.fill();
}
export function sparkDot(ctx, x, y, r, color, a) {
  ctx.globalAlpha = a; ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
}
// 바닥에 퍼지는 폭발 고리 (rx, ry = 바닥 기울기에 맞춘 타원)
export function boomRing(ctx, x, y, rx, ry, k) {
  ctx.globalAlpha = 1 - k;
  ctx.strokeStyle = '#ffb35c'; ctx.lineWidth = Math.max(1, 6 * (1 - k));
  ctx.beginPath(); ctx.ellipse(x, y, rx * (0.4 + k * 0.8), ry * (0.4 + k * 0.8), 0, 0, Math.PI * 2); ctx.stroke();
  const g = ctx.createRadialGradient(x, y, 0, x, y, rx);
  g.addColorStop(0, `rgba(255,220,150,${0.8 * (1 - k)})`); g.addColorStop(1, 'rgba(255,90,30,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
}

// 결정적 난수
export function rng(seed) { return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }
