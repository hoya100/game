// 픽셀 아트: 영웅·적·보스·숲 장식·건물·바닥. 모두 코드로 그림 (외부 이미지 없음).
// 스프라이트 1픽셀 = PX 월드 단위. 정적인 부분은 오프스크린 캔버스에 한 번 그려 Map에 저장해 재사용.
'use strict';

const PX = 3;
const HAIR_STYLES = ['짧은 머리', '뾰족 머리', '긴 머리', '묶은 머리'];
const HAIR_COLORS = ['#f2c14e', '#5a3a26', '#d8dde8', '#d9483b', '#3f6fd8'];
const SKIN_COLORS = ['#ffe3cf', '#f6c9a0', '#d9a06c', '#8f5a3a'];

// ==================== 공용 도구 ====================
const ART_CACHE = new Map();
const OL = '#2a1e2e';   // 윤곽선 색
function artCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function shade(h, f) {   // f<0 어둡게, f>0 밝게
  const c = hexRgb(h).map(v => Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f));
  return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
}
function artRng(seed) {   // mulberry32
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function hash2(x, y) { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
// 픽셀 타원: [cx-rx, cx+rx) x [cy-ry, cy+ry) 를 채움 (ry 정수)
function blob(g, cx, cy, rx, ry, col) {
  g.fillStyle = col;
  for (let yy = -ry; yy < ry; yy++) {
    const k = (yy + 0.5) / ry, hw = rx * Math.sqrt(Math.max(0, 1 - k * k));
    const x0 = Math.round(cx - hw), x1 = Math.round(cx + hw);
    if (x1 > x0) g.fillRect(x0, cy + yy, x1 - x0, 1);
  }
}
function silhouette(c, col) {
  const s = artCanvas(c.width, c.height), g = s.getContext('2d');
  g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height);
  return s;
}
function outline(c, col) {
  const o = artCanvas(c.width, c.height), g = o.getContext('2d'), s = silhouette(c, col);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.drawImage(s, dx, dy);
  g.drawImage(c, 0, 0); return o;
}
function tint(c, col, a) {
  const o = artCanvas(c.width, c.height), g = o.getContext('2d');
  g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = a; g.fillStyle = col;
  g.fillRect(0, 0, c.width, c.height); return o;
}
// 캐시된 스프라이트 만들기: draw(g, P) — P(색, x, y, w, h)
function spr(key, w, h, draw, ol = OL) {
  let c = ART_CACHE.get(key); if (c) return c;
  c = artCanvas(w, h); const g = c.getContext('2d');
  draw(g, (col, x, y, ww = 1, hh = 1) => { g.fillStyle = col; g.fillRect(x, y, ww, hh); });
  if (ol) c = outline(c, ol);
  ART_CACHE.set(key, c); return c;
}
const FX = { flash: ['#ffffff', 0.85], hurt: ['#ffffff', 0.7], frozen: ['#8fd8ff', 0.5], burn: ['#ff6a1a', 0.42], chill: ['#bfe6ff', 0.35] };
function fx(key, c, mode) {
  if (!mode) return c;
  const k = key + '#' + mode; let r = ART_CACHE.get(k); if (r) return r;
  r = tint(c, FX[mode][0], FX[mode][1]); if (mode === 'frozen') r = outline(r, '#effcff');
  ART_CACHE.set(k, r); return r;
}
function fxMode(e) { return e.flash > 0 ? 'flash' : e.frozen > 0 ? 'frozen' : e.burn > 0 ? 'burn' : e.chill > 0 ? 'chill' : ''; }
// 스프라이트의 (ax, ay) 픽셀이 월드 (x, y)에 오도록 그림
function blit(ctx, c, x, y, ax, ay, flip, s = 1) {
  const S = PX * s; ctx.imageSmoothingEnabled = false;
  if (flip) { ctx.save(); ctx.translate(x, y); ctx.scale(-1, 1); ctx.drawImage(c, -ax * S, -ay * S, c.width * S, c.height * S); ctx.restore(); }
  else ctx.drawImage(c, x - ax * S, y - ay * S, c.width * S, c.height * S);
}
// 부드러운 빛 (그라디언트는 빛에만)
function glowSprite(col) {
  const k = 'glow' + col; let c = ART_CACHE.get(k); if (c) return c;
  c = artCanvas(64, 64); const g = c.getContext('2d'), [r, gg, b] = hexRgb(col);
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, `rgba(${r},${gg},${b},0.9)`); gr.addColorStop(0.4, `rgba(${r},${gg},${b},0.35)`); gr.addColorStop(1, `rgba(${r},${gg},${b},0)`);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); ART_CACHE.set(k, c); return c;
}
function glow(ctx, x, y, r, col, a) {
  if (a <= 0) return;
  const op = ctx.globalCompositeOperation, ga = ctx.globalAlpha;
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = ga * Math.min(1, a);
  ctx.drawImage(glowSprite(col), x - r, y - r, r * 2, r * 2);
  ctx.globalCompositeOperation = op; ctx.globalAlpha = ga;
}

// ==================== 영웅 ====================
const JOB_PAL = {
  knight: { a: '#e2e9f3', b: '#a7b6cc', c: '#66779c', acc: '#3d6fd1', acc2: '#29489a', pants: '#3b4466', boot: '#6b4630', blade: '#f2f6ff', bladeD: '#a7b6cc', glow: '#bfe0ff' },
  spellblade: { a: '#8f88ad', b: '#5f5a7e', c: '#3c3858', acc: '#e04aa8', acc2: '#8a2468', pants: '#2c2840', boot: '#3a2a3a', blade: '#ffd0f0', bladeD: '#ff5ac0', glow: '#ff5ac8' },
  mage: { a: '#a783ea', b: '#7a4fc9', c: '#55349a', acc: '#4a8fe8', acc2: '#f0d060', boot: '#5a3a5a', gem: '#7fd8ff', glow: '#7fc8ff' },
  elementalist: { a: '#6fdcca', b: '#2fa59a', c: '#1e746e', acc: '#f0d060', acc2: '#f0d060', boot: '#2e4a50', gem: '#c8fff0', glow: '#7ff0d0' },
};
const HERO_W = 34, HERO_H = 32, HERO_AX = 16, HERO_AY = 30;
// frame: 0 서기, 1 숨쉬기, 2·3 걷기 / atk: 1이면 공격 자세
function heroSprite(look, job, frame, atk) {
  const J = JOB_PAL[job] || JOB_PAL.knight, robe = job === 'mage' || job === 'elementalist', sword = !robe;
  const hs = look.hair | 0, key = `hero${hs}${look.hairColor}${look.skin}${job}${frame}${atk}`;
  return spr(key, HERO_W, HERO_H, (g, P) => {
    const hc = pickCol(look.hairColor, HAIR_COLORS), hcD = shade(hc, -0.3), hcL = shade(hc, 0.35);
    const sk = pickCol(look.skin, SKIN_COLORS), skD = shade(sk, -0.15);
    const u = frame === 1 || frame === 3 ? 1 : 0;   // 상체 1px 오르내림
    const legs = frame === 2 ? [[-1, 1], [1, 0]] : frame === 3 ? [[1, 0], [-1, 1]] : [[0, 0], [0, 0]];
    // 뒤쪽 머리카락
    if (hs === 2) { P(hcD, 9, 10 + u, 4, 11); P(hc, 10, 10 + u, 2, 9); }
    if (hs === 3) { P(hc, 7, 9 + u, 3, 2); P(hc, 7, 11 + u, 2, 4); P(hcD, 8, 15 + u, 1, 2); P('#ff6a8a', 10, 9 + u, 1, 2); }
    if (job === 'spellblade') { P(J.acc2, 10, 17 + u, 3, 9); P(J.acc, 11, 18 + u, 1, 7); }   // 망토
    // 뒷팔 (+ 기사 방패)
    P(J.c, 11, 17 + u, 2, 4); P(skD, 11, 21 + u, 2, 1);
    if (job === 'knight') { P(J.b, 7, 18 + u, 5, 5); P(J.b, 8, 17 + u, 3, 7); P(J.acc, 8, 18 + u, 3, 5); P('#f0d060', 9, 19 + u, 1, 2); }
    // 다리
    legs.forEach(([dx, ly], i) => {
      const lx = (i ? 17 : 13) + dx;
      if (!robe) P(i ? J.pants : shade(J.pants, -0.2), lx, 24, 2, 4 - ly);
      P(i ? J.boot : shade(J.boot, -0.2), lx, 28 - ly, 3, 2);
    });
    // 몸통
    if (robe) {
      const hx = frame === 2 ? -1 : frame === 3 ? 1 : 0;
      P(J.b, 12, 16 + u, 8, 9); P(J.b, 11 + hx, 24, 10, 3); P(J.c, 20 + hx, 24, 1, 3); P(J.acc, 11 + hx, 27, 10, 1);
      P(J.a, 13, 17 + u, 3, 7); P(J.c, 19, 16 + u, 1, 8); P(J.acc, 14, 16 + u, 4, 1); P(J.acc2, 12, 21 + u, 8, 1);
    } else {
      P(J.b, 12, 16 + u, 8, 8); P(J.a, 13, 16 + u, 3, 5); P(J.c, 19, 16 + u, 1, 8);
      P(J.acc, 15, 18 + u, 3, 6); P(J.acc2, 15, 23 + u, 3, 1);
      P('#6b4630', 12, 22 + u, 8, 1); P('#f0d060', 16, 22 + u, 1, 1);
      P(J.a, 11, 16 + u, 2, 2); P(J.a, 19, 16 + u, 2, 2);
    }
    // 머리
    P(sk, 11, 6 + u, 10, 10); P(sk, 10, 7 + u, 12, 8); P(skD, 10, 11 + u, 1, 3);
    P(hc, 11, 5 + u, 10, 1); P(hc, 10, 6 + u, 12, 3); P(hc, 10, 9 + u, 3, 4); P(hc, 10, 13 + u, 2, 1);
    P(hc, 13, 9 + u, 3, 1); P(hc, 17, 9 + u, 2, 1); P(hc, 21, 9 + u, 1, 2); P(hcD, 10, 12 + u, 2, 1);
    P(hcL, 13, 6 + u, 4, 1); P(hcL, 12, 7 + u, 1, 1); P(hcL, 18, 6 + u, 1, 1);
    if (hs === 1) {   // 뾰족 머리
      for (const [x, y] of [[11, 4], [12, 3], [14, 4], [15, 3], [15, 2], [17, 4], [18, 3], [20, 4], [21, 5], [9, 7], [9, 9]]) P(hc, x, y + u);
      P(hc, 14, 10 + u); P(hc, 18, 10 + u);
    }
    if (hs === 2) { P(hc, 9, 8 + u, 1, 6); P(hc, 21, 9 + u, 1, 4); }
    // 얼굴
    P('#2b2340', 16, 11 + u, 1, 2); P('#2b2340', 19, 11 + u, 1, 2);
    P('#ff9a9a', 15, 13 + u); P('#ff9a9a', 20, 13 + u); P(shade(sk, -0.35), 18, 14 + u);
    if (robe) { P(job === 'mage' ? '#f0d060' : '#d8e4f0', 11, 8 + u, 11, 1); P(J.acc === '#f0d060' ? '#4ae0c0' : '#4ad0ff', 18, 8 + u); }
    // 앞팔 + 무기
    if (sword) {
      if (atk) { P(J.a, 20, 17 + u, 3, 2); P(sk, 23, 17 + u, 1, 2); }
      else {
        P(J.blade, 22, 10 + u, 1, 10); P(J.bladeD, 23, 11 + u, 1, 9);
        P('#c9a040', 21, 20 + u, 4, 1); P('#5a3a28', 22, 21 + u, 1, 2); P('#c9a040', 22, 23 + u);
        P(J.a, 20, 17 + u, 2, 4); P(sk, 21, 21 + u, 2, 1);
      }
    } else {
      const r = atk ? 4 : 0;
      P('#8a5a2b', 22, 8 + u - r, 1, 21); P('#b07a42', 22, 8 + u - r, 1, 8);
      if (job === 'mage') { P('#c9a040', 21, 7 + u - r, 3, 1); P(J.gem, 22, 4 + u - r, 1, 3); P(J.gem, 21, 5 + u - r, 3, 1); P('#ffffff', 22, 5 + u - r); }
      else { P('#c9a040', 20, 6 + u - r, 1, 2); P('#c9a040', 24, 6 + u - r, 1, 2); P(J.gem, 21, 3 + u - r, 3, 4); P(J.gem, 20, 4 + u - r, 5, 2); P('#ffffff', 21, 4 + u - r); }
      P(J.b, 20, 17 + u - (atk ? 3 : 0), 2, 4); P(sk, 21, 20 + u - r, 2, 1);
    }
  });
}
function swordSprite(job) {
  const J = JOB_PAL[job] || JOB_PAL.knight;
  return spr('sword' + job, 7, 16, (g, P) => {
    P(J.blade, 3, 1, 1, 10); P(J.bladeD, 4, 2, 1, 9); P('#c9a040', 1, 11, 5, 1); P('#5a3a28', 3, 12, 1, 2); P('#c9a040', 3, 14);
  });
}
// 색은 번호(0~) 또는 '#hex' 둘 다 받음
function pickCol(v, list) { return typeof v === 'string' && v[0] === '#' ? v : (list[v | 0] || list[0]); }
function drawHero(ctx, x, y, look, job, anim) {
  anim = anim || {}; look = look || { hair: 0, hairColor: 0, skin: 0 };
  const t = anim.t || 0, flip = !!anim.flip, atkP = anim.attack || 0, J = JOB_PAL[job] || JOB_PAL.knight;
  const robe = job === 'mage' || job === 'elementalist';
  const frame = atkP > 0 ? 0 : anim.moving ? ((t * 8 | 0) % 2 ? 3 : 2) : ((t * 1.2 | 0) % 2);
  const base = heroSprite(look, job, frame, atkP > 0 ? 1 : 0);
  const hurt = anim.hurt && ((t * 16 | 0) % 2 === 0);
  const img = hurt ? fx(`hero${look.hair}${look.hairColor}${look.skin}${job}${frame}${atkP > 0 ? 1 : 0}`, base, 'hurt') : base;
  const sx = flip ? -PX : PX, u = frame === 1 || frame === 3 ? 1 : 0;
  if (robe) {   // 지팡이 보석 빛
    const gy = atkP > 0 ? 1.5 : 5.5 + u, gx = x + (22.5 - HERO_AX) * sx, gw = y + (gy - HERO_AY) * PX;
    const pulse = 0.5 + 0.2 * Math.sin(t * 4), pow = atkP > 0 ? Math.sin(atkP * Math.PI) : 0;
    glow(ctx, gx, gw, (6 + pow * 10) * PX, J.glow, pulse + pow);
  }
  blit(ctx, img, x, y, HERO_AX, HERO_AY, flip);
  if (!robe && atkP > 0) {   // 검 휘두르기 (호를 그리며 앞으로)
    const e = 1 - Math.pow(1 - atkP, 3), a0 = -1.3, a = a0 + 3.6 * e;
    const px = x + (23.5 - HERO_AX) * sx, py = y + (18 - HERO_AY) * PX;
    ctx.save(); ctx.translate(px, py); ctx.scale(flip ? -1 : 1, 1);
    const al = Math.sin(atkP * Math.PI);
    ctx.globalAlpha = 0.55 * al; ctx.strokeStyle = job === 'spellblade' ? J.glow : '#ffffff'; ctx.lineWidth = PX * 3;
    ctx.beginPath(); ctx.arc(0, 0, 10 * PX, Math.max(a0, a - 2) - Math.PI / 2, a - Math.PI / 2); ctx.stroke();
    ctx.globalAlpha = 1; ctx.rotate(a); ctx.imageSmoothingEnabled = false;
    ctx.drawImage(swordSprite(job), -3.5 * PX, -13 * PX, 7 * PX, 16 * PX);
    ctx.restore();
  }
  if (job === 'spellblade' && !atkP) glow(ctx, x + (22.5 - HERO_AX) * sx, y + (15 + u - HERO_AY) * PX, 7 * PX, J.glow, 0.35 + 0.15 * Math.sin(t * 5));
}
function drawHeroPreview(canvas, look, job) {
  const ctx = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, w, h); ctx.imageSmoothingEnabled = false;
  const s = Math.max(1, Math.floor(Math.min(w / 24, h / 30)));
  const fx0 = Math.round(w / 2), fy = Math.round(h / 2 + 13 * s);
  ctx.fillStyle = 'rgba(30,40,30,0.28)'; ctx.beginPath(); ctx.ellipse(fx0, fy, 7 * s, 2.2 * s, 0, 0, Math.PI * 2); ctx.fill();
  const img = heroSprite(look, job, 0, 0);
  ctx.drawImage(img, fx0 - HERO_AX * s, fy - HERO_AY * s + s, img.width * s, img.height * s);
}

// ==================== 적 ====================
function slimeSprite(f) {   // f: 0 납작, 1 보통, 2 늘어남
  return spr('slime' + f, 20, 18, (g, P) => {
    const rx = [7.5, 6, 5][f], ry = [4, 5, 6][f], cy = 16 - ry;
    blob(g, 10, cy, rx, ry, '#3a9a46'); blob(g, 10, cy - 1, rx - 0.6, ry - 1, '#6fd36a');
    P('#d8ffc0', Math.round(10 - rx * 0.55), cy - ry + 2, 2, 1); P('#d8ffc0', Math.round(10 - rx * 0.55), cy - ry + 3);
    P('#1f2a24', 8, cy, 1, 2); P('#1f2a24', 12, cy, 1, 2); P('#2f7a3a', 10, cy + 2); P('#ffa0a0', 7, cy + 2); P('#ffa0a0', 13, cy + 2);
  });
}
function mushSprite(f) {
  return spr('mush' + f, 22, 22, (g, P) => {
    const fl = f ? 1 : 0;
    P('#7a4a2e', 7, 17 - fl, 3, 2); P('#7a4a2e', 12, 17 - (1 - fl), 3, 2);
    P('#f0e2c4', 7, 11, 8, 6); P('#d4c0a0', 14, 11, 1, 6); P('#f0e2c4', 6, 13 + fl, 1, 2); P('#f0e2c4', 15, 14 - fl, 1, 2);
    P('#1f1a24', 9, 13, 1, 2); P('#1f1a24', 13, 13, 1, 2); P('#1f1a24', 8, 12, 2, 1); P('#1f1a24', 13, 12, 2, 1); P('#8a4a3a', 11, 15, 1, 1);
    blob(g, 11, 7, 8, 5, '#b8322c'); blob(g, 11, 6, 7.4, 4, '#e0483c'); blob(g, 10, 5, 4.5, 2, '#f46a5a');
    P('#fff2e2', 6, 6, 2, 2); P('#fff2e2', 11, 3, 2, 1); P('#fff2e2', 15, 6, 2, 2); P('#fff2e2', 9, 9); P('#fff2e2', 13, 9);
    P('#e8d0b0', 5, 11, 12, 1);
  });
}
function sproutSprite(f, open) {
  return spr('sprout' + f + open, 22, 24, (g, P) => {
    const hx = f ? 1 : 0;
    blob(g, 11, 20, 7, 2, '#6a4428'); P('#8a5a34', 7, 18, 8, 1); P('#5a3a22', 4, 20, 2, 1); P('#5a3a22', 16, 20, 2, 1);
    P('#2f7a34', 10, 11, 2, 8); P('#4a9a40', 10, 11, 1, 8);
    P('#e8f0b0', 9, 13); P('#e8f0b0', 12, 15); P('#e8f0b0', 9, 17);
    P('#5cb04c', 5 + hx, 14, 5, 2); P('#3f8a3a', 5 + hx, 15, 4, 1); P('#5cb04c', 12 - hx, 12, 5, 2); P('#3f8a3a', 13 - hx, 13, 4, 1);
    const c = 11 + hx;
    for (const [px, py] of [[0, -4], [-4, 0], [4, 0], [-3, 3], [3, 3], [-3, -3], [3, -3]]) blob(g, c + px, 7 + py, 2.6, 2, '#d04a8a');
    for (const [px, py] of [[0, -4], [-4, 0], [4, 0], [-3, 3], [3, 3], [-3, -3], [3, -3]]) blob(g, c + px - 0.3, 7 + py, 2, 1, '#ff8ac4');
    if (open) { blob(g, c, 7, 3.5, 3, '#3a1530'); P('#ffffff', c - 2, 5); P('#ffffff', c + 1, 5); P('#ff6a6a', c - 1, 8, 2, 1); }
    else { blob(g, c, 7, 3.5, 3, '#ffe070'); P('#c89a30', c - 2, 7, 4, 1); P('#1f1a24', c - 2, 5); P('#1f1a24', c + 1, 5); }
  });
}
function drawEnemy(ctx, x, y, type, e) {
  e = e || {}; const t = (e.t || 0) + (x * 0.0071 + y * 0.0043) % 1, mode = fxMode(e);
  const k = e.spawnK == null ? 1 : Math.max(0, Math.min(1, e.spawnK)), sc = 0.4 + 0.6 * k;
  let img, key, ax, ay, lift = 0;
  if (type === 'slime') {
    const ph = t % 1; let f = 1;
    if (ph < 0.12 || (ph > 0.7 && ph < 0.82)) f = 0;
    else if (ph < 0.7) { f = ph < 0.22 || ph > 0.6 ? 1 : 2; lift = Math.sin((ph - 0.12) / 0.58 * Math.PI) * 5; }
    if (e.frozen > 0) { f = 1; lift = 0; }
    key = 'slime' + f; img = slimeSprite(f); ax = 10; ay = 16;
  } else if (type === 'mushroom') {
    const f = e.frozen > 0 ? 0 : (t * 5 | 0) % 2; key = 'mush' + f; img = mushSprite(f); ax = 11; ay = 19;
  } else {
    const f = e.frozen > 0 ? 0 : (t * 1.5 | 0) % 2, open = (e.windup || 0) > 0 ? 1 : 0;
    key = 'sprout' + f + open; img = sproutSprite(f, open); ax = 11; ay = 22;
  }
  if (mode) img = fx(key, img, mode);
  if (k < 1) ctx.globalAlpha = k;
  blit(ctx, img, x, y - lift * PX * sc, ax, ay, false, sc);
  if (k < 1) ctx.globalAlpha = 1;
}

// ==================== 보스: 고목 수호자 ====================
function bossSprite(f, rage) {
  return spr('boss' + f + rage, 60, 64, (g, P) => {
    const bark = '#6b4a2e', barkD = '#4e3420', barkL = '#8a6440', rnd = artRng(7);
    // 뿌리 다리
    const l1 = f ? 2 : 0, l2 = f ? 0 : 2;
    P(barkD, 18, 48 - l1, 8, 12); P(bark, 19, 48 - l1, 5, 11); P(barkD, 15, 58 - l1, 4, 2);
    P(barkD, 34, 48 - l2, 8, 12); P(bark, 35, 48 - l2, 5, 11); P(barkD, 41, 58 - l2, 4, 2);
    // 가지 팔
    const arm = (sx, dir, sw) => {
      for (let i = 0; i < 12; i++) P(i % 3 ? bark : barkD, sx + dir * i - 1, 26 + Math.round(i * 1.1) + (i > 6 ? sw : 0), 3, 3);
      const ex = sx + dir * 12, ey = 40 + sw;
      P(barkD, ex - 1, ey, 1, 4); P(barkD, ex + dir * 2, ey, 1, 4); P(barkD, ex + dir, ey + 1, 1, 4);
      P('#5a9a3e', ex - 1, ey - 2, 2, 1);
    };
    arm(16, -1, f ? 1 : 0); arm(44, 1, f ? 0 : 1);
    // 몸통
    blob(g, 30, 35, 14, 15, barkD); blob(g, 29, 34, 13, 14, bark); blob(g, 25, 32, 6, 10, barkL);
    for (let i = 19; i < 43; i += 4) P(barkD, i, 26 + (i % 3), 1, 16 - (i % 5));
    // 얼굴
    P('#1e140e', 21, 28, 6, 4); P('#1e140e', 33, 28, 6, 4); P(barkD, 20, 27, 8, 1); P(barkD, 32, 27, 8, 1);
    const eye = rage ? '#ffb040' : '#e4ff7a';
    P(eye, 23, 29, 3, 2); P(eye, 34, 29, 3, 2); P('#ffffff', 23, 29); P('#ffffff', 34, 29);
    P('#1e140e', 25, 36, 10, 4); P('#1e140e', 26, 40, 8, 1); P(barkL, 27, 36, 1, 1); P(barkL, 32, 39, 1, 1);
    // 이끼 왕관
    const crown = [[30, 13, 12, 7], [18, 18, 8, 6], [42, 18, 8, 6], [24, 9, 7, 5], [36, 9, 7, 5]];
    for (const [cx, cy, rx, ry] of crown) blob(g, cx, cy + 1, rx, ry, '#2f6a2e');
    for (const [cx, cy, rx, ry] of crown) blob(g, cx - 1, cy, rx - 1.5, ry - 1, '#4f8f3a');
    for (const [cx, cy, rx, ry] of crown) blob(g, cx - 2, cy - 1, rx * 0.5, Math.max(1, ry - 3), '#86c05a');
    for (let i = 0; i < 18; i++) P(rnd() < 0.5 ? '#a8dc6a' : '#2f6a2e', 14 + (rnd() * 32 | 0), 4 + (rnd() * 18 | 0));
    blob(g, 20, 23, 5, 2, '#5a9a3e'); blob(g, 40, 23, 5, 2, '#5a9a3e'); P('#86c05a', 18, 22, 3, 1); P('#86c05a', 38, 22, 3, 1);
    P('#ff8ac4', 26, 6); P('#ff8ac4', 41, 15); P('#fff4a0', 17, 15);
    if (rage) {   // 갈라진 틈에서 불빛
      const cr = '#ff6a2a';
      for (const [sx, sy, n, d] of [[22, 40, 6, 1], [36, 41, 5, -1], [30, 44, 4, 1], [19, 33, 4, -1], [41, 33, 4, 1]])
        for (let i = 0; i < n; i++) P(i % 2 ? '#ffc040' : cr, sx + Math.round(d * i * 0.6), sy + i);
    }
  });
}
function drawBoss(ctx, x, y, b) {
  b = b || {}; const t = b.t || 0, w = b.windup || 0, rage = b.enraged ? 1 : 0;
  const f = b.frozen > 0 || w > 0 ? 0 : (t * 2.5 | 0) % 2, key = 'boss' + f + rage, mode = fxMode(b);
  const img = fx(key, bossSprite(f, rage), mode);
  ctx.save(); ctx.translate(x, y); if (w > 0) ctx.transform(1, 0, -0.16 * w, 1, 0, 0);
  if (rage) glow(ctx, 0, -30 * PX, 26 * PX, '#ff6a2a', 0.25 + 0.1 * Math.sin(t * 6));
  blit(ctx, img, 0, 0, 30, 60, false);
  const ec = rage ? '#ffb040' : '#d8ff6a', ea = 0.45 + 0.15 * Math.sin(t * 3) + w * 0.8, er = (4 + w * 5) * PX;
  if (!mode || mode === 'burn') { glow(ctx, -5.5 * PX, -30 * PX, er, ec, ea); glow(ctx, 5.5 * PX, -30 * PX, er, ec, ea); }
  ctx.restore();
}

// ==================== 숲 장식 ====================
const TREE_W = 44, TREE_H = 58, TREE_AX = 22, TREE_AY = 56;
function canopy(g, clumps, cols, seed) {
  const [d, m, l, s] = cols, rnd = artRng(seed);
  for (const [cx, cy, r] of clumps) blob(g, cx, cy + 1, r, r, d);
  for (const [cx, cy, r] of clumps) blob(g, cx - 1, cy - 1, r - 1.2, r - 1, m);
  for (const [cx, cy, r] of clumps) blob(g, cx - r * 0.35, cy - Math.round(r * 0.35), r * 0.45, Math.max(1, Math.round(r * 0.4)), l);
  for (let i = 0; i < 40; i++) {
    const [cx, cy, r] = clumps[i % clumps.length], a = rnd() * 6.28, rr = rnd() * r * 0.8;
    g.fillStyle = rnd() < 0.5 ? s : d; g.fillRect(Math.round(cx + Math.cos(a) * rr), Math.round(cy + Math.sin(a) * rr), 1, 1);
  }
}
function treeParts(v) {
  const trunk = spr('trunk' + v, TREE_W, TREE_H, (g, P) => {
    if (v === 2) { P('#e8e4da', 20, 28, 4, 28); P('#c8c2b4', 23, 28, 1, 28); for (const y of [32, 38, 43, 49]) P('#3a3430', 20 + (y % 3), y, 2, 1); P('#e8e4da', 18, 54, 8, 2); }
    else { const w = v === 1 ? 4 : 6, x0 = 22 - w / 2, top = v === 1 ? 44 : 30;
      P('#7a4e2c', x0, top, w, 56 - top); P('#94663c', x0, top, 1, 56 - top); P('#5a3620', x0 + w - 1, top, 1, 56 - top);
      P('#7a4e2c', x0 - 2, 54, w + 4, 2); P('#5a3620', x0 + 2, top + 8, 1, 3); }
  });
  const crown = spr('crown' + v, TREE_W, TREE_H, (g, P) => {
    if (v === 0) canopy(g, [[22, 24, 12], [12, 28, 8], [32, 28, 8], [15, 16, 9], [29, 16, 9], [22, 10, 8]], ['#2c7038', '#43a047', '#7ccf5a', '#9be070'], 11);
    else if (v === 2) canopy(g, [[22, 18, 9], [14, 24, 7], [30, 23, 7], [22, 10, 7], [18, 28, 6], [27, 29, 6]], ['#4f8f2e', '#7cc040', '#b0e060', '#d8f080'], 23);
    else {
      for (let i = 0; i < 4; i++) {
        const top = 3 + i * 9, hgt = 14, mw = 6 + i * 3.3;
        for (let r = 0; r < hgt; r++) {
          const hw = Math.round(1 + (mw - 1) * r / (hgt - 1)), yy = top + r;
          P('#1f5e3c', 22 - hw, yy, hw * 2, 1); P('#2e7a4a', 22 - hw + 1, yy, Math.max(1, hw * 2 - 3), 1); P('#45a060', 22 - hw + 1, yy, Math.max(1, Math.round(hw * 0.7)), 1);
        }
        for (let k = -mw; k < mw; k += 3) P('#1f5e3c', Math.round(22 + k), top + hgt, 2, 1);
      }
      P('#d8f0a0', 22, 3); P('#6fc070', 16, 20); P('#6fc070', 13, 30);
    }
  });
  return [trunk, crown];
}
function drawTree(ctx, x, y, variant, t) {
  const v = ((variant | 0) % 3 + 3) % 3, [trunk, crown] = treeParts(v), flip = ((x * 7 + y * 13) | 0) % 2 === 0;
  const sway = Math.round(Math.sin((t || 0) * 1.3 + x * 0.013 + y * 0.007) * 0.9);
  blit(ctx, trunk, x, y, TREE_AX, TREE_AY, flip);
  blit(ctx, crown, x + sway * PX, y, TREE_AX, TREE_AY, flip);
}
function drawRock(ctx, x, y, variant) {
  const v = (variant | 0) % 2;
  blit(ctx, spr('rock' + v, 22, 16, (g, P) => {
    if (v === 0) { blob(g, 11, 9, 8, 5, '#6a6e78'); blob(g, 10, 8, 7, 4, '#8f949e'); blob(g, 8, 6, 3.5, 2, '#b8bcc6'); P('#5a5e68', 13, 8, 1, 2); P('#5a5e68', 14, 10); }
    else { blob(g, 8, 10, 6, 4, '#6a6e78'); blob(g, 7, 9, 5, 3, '#8f949e'); blob(g, 16, 12, 4, 2, '#6a6e78'); blob(g, 15, 11, 3.4, 2, '#9ca0aa');
      blob(g, 7, 7, 4, 1, '#5cb04c'); P('#86d060', 5, 6, 3, 1); P('#b8bcc6', 5, 8); }
  }), x, y, 11, 14, false);
}
function drawBush(ctx, x, y, variant) {
  const v = (variant | 0) % 2;
  blit(ctx, spr('bush' + v, 24, 16, (g, P) => {
    canopy(g, [[8, 9, 5], [16, 9, 5], [12, 6, 6]], ['#2c7038', '#43a047', '#7ccf5a', '#9be070'], 5 + v);
    const fc = v ? '#fff27a' : '#ff9ad0';
    for (const [fx0, fy] of [[7, 6], [14, 4], [17, 9], [10, 10], [12, 7]]) { P(fc, fx0, fy); P('#ffffff', fx0 + 1, fy + 1); }
  }), x, y, 12, 14, false);
}
function drawFlower(ctx, x, y, variant) {
  const v = ((variant | 0) % 4 + 4) % 4, c = ['#ff8fc8', '#fff4a0', '#ffffff', '#a8c8ff'][v];
  blit(ctx, spr('flower' + v, 9, 10, (g, P) => {
    P('#3f8a3a', 4, 4, 1, 5); P('#5cb04c', 2, 6, 2, 1); P('#5cb04c', 5, 5, 2, 1);
    P(c, 3, 2); P(c, 5, 2); P(c, 4, 1); P(c, 4, 3); P('#ffcf3a', 4, 2);
  }, '#2a4a2a'), x, y, 4, 9, false);
}

// ==================== 바닥 ====================
function buildGround(w, h, seed, opts) {
  opts = opts || {};
  const gw = Math.ceil(w / PX), gh = Math.ceil(h / PX), small = artCanvas(gw, gh), sg = small.getContext('2d');
  const img = sg.createImageData(gw, gh), d = img.data, rnd = artRng(seed | 0), dark = !!opts.dark;
  const greens = (dark ? ['#2a5a30', '#316836', '#38753c', '#428444'] : ['#4a9a40', '#55a848', '#61b550', '#6fc25a']).map(hexRgb);
  const T = 16, tw = Math.ceil(gw / T) + 2, th = Math.ceil(gh / T) + 2, cor = new Float32Array(tw * th);
  for (let i = 0; i < cor.length; i++) cor[i] = rnd();
  const set = (x, y, c) => { if (x < 0 || y < 0 || x >= gw || y >= gh) return; const i = (y * gw + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; };
  const mask = new Uint8Array(gw * gh);
  const paths = (opts.paths || []).map(p => p.map(v => v / PX));
  const plaza = opts.plaza ? { x: opts.plaza.x / PX, y: opts.plaza.y / PX, r: opts.plaza.r / PX } : null;
  const dirt = ['#a8804e', '#b88e5a', '#977043', '#c49a66'].map(hexRgb), dirtEdge = hexRgb(dark ? '#5a4a2e' : '#7a6a3a');
  const cob = ['#c8c0b0', '#b6ae9e', '#d4ccbc', '#bdb8a8'].map(hexRgb), mortar = hexRgb('#7a7468'), rim = hexRgb('#8a8070');
  const sm = v => v * v * (3 - 2 * v);
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
    const tx = x / T | 0, ty = y / T | 0, fx0 = sm(x / T - tx), fy = sm(y / T - ty);
    const a = cor[ty * tw + tx], b = cor[ty * tw + tx + 1], c = cor[(ty + 1) * tw + tx], e = cor[(ty + 1) * tw + tx + 1];
    const n = a + (b - a) * fx0 + (c - a) * fy + (a - b - c + e) * fx0 * fy, hr = hash2(x, y);
    let col = greens[Math.max(0, Math.min(3, Math.floor(n * 3.2 + hr * 0.9)))];
    let m = 0;
    for (const p of paths) {
      const [x1, y1, x2, y2, pw] = p, dx = x2 - x1, dy = y2 - y1, L = dx * dx + dy * dy || 1;
      const k = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / L)), qx = x1 + dx * k - x, qy = y1 + dy * k - y;
      const dist = Math.sqrt(qx * qx + qy * qy) - pw / 2 + (hash2(x >> 1, y >> 1) - 0.5) * 1.5;
      if (dist < 0) { m = 2; col = dirt[hr < 0.06 ? 3 : hr < 0.18 ? 2 : (n > 0.5 ? 1 : 0)]; break; }
      if (dist < 1.5 && m < 1) { m = 1; if ((x + y) & 1) col = dirtEdge; }
    }
    if (plaza) {
      const qx = x - plaza.x, qy = y - plaza.y, dist = Math.sqrt(qx * qx + qy * qy);
      if (dist < plaza.r) {
        m = 3;
        if (dist > plaza.r - 2) col = rim;
        else { const row = y >> 2, off = (row & 1) * 3, cx = (x + off) / 6 | 0, lx = (x + off) % 6, ly = y & 3;
          col = (lx === 0 || ly === 0) ? mortar : cob[(hash2(cx, row) * 4) | 0];
          if (lx === 1 && ly === 1 && col !== mortar) col = [col[0] + 18, col[1] + 18, col[2] + 18]; }
      }
    }
    mask[y * gw + x] = m; set(x, y, col);
  }
  // 풀 포기, 꽃, (어두운 숲이면) 낙엽·이끼
  const tuftD = hexRgb(dark ? '#1f4a26' : '#3a8a36'), tuftL = hexRgb(dark ? '#4f9450' : '#86d068');
  const flowers = ['#ffffff', '#fff27a', '#ff9ad0', '#a8c8ff'].map(hexRgb), leaf = ['#8a6a30', '#a8702a', '#5a7a2a'].map(hexRgb);
  const free = (x, y) => x >= 0 && y >= 0 && x < gw && y < gh && mask[y * gw + x] === 0;
  const count = Math.floor(gw * gh / (dark ? 45 : 75));
  for (let i = 0; i < count; i++) {
    const x = rnd() * gw | 0, y = rnd() * gh | 0, r = rnd(); if (!free(x, y)) continue;
    if (r < 0.7) { set(x, y, tuftD); set(x - 1, y - 1, tuftD); set(x + 1, y - 1, tuftD); set(x, y - 1, tuftL); if (rnd() < 0.5) set(x + 2, y - 2, tuftL); }
    else if (r < (dark ? 0.74 : 0.78)) { const c = flowers[rnd() * 4 | 0]; set(x, y - 1, c); set(x - 1, y, c); set(x + 1, y, c); set(x, y + 1, c); set(x, y, hexRgb('#ffcf3a')); }
    else if (dark) { const c = leaf[rnd() * 3 | 0]; set(x, y, c); set(x + 1, y, c); set(x + 1, y + 1, c); }
    else set(x, y, tuftL);
  }
  sg.putImageData(img, 0, 0);
  const out = artCanvas(w, h), og = out.getContext('2d');
  og.imageSmoothingEnabled = false; og.drawImage(small, 0, 0, gw * PX, gh * PX);
  return out;
}

// ==================== 건물 ====================
function forgeSprite() {
  return spr('forge', 88, 78, (g, P) => {
    P('#6b4428', 3, 62, 9, 11); P('#8a5a32', 4, 62, 7, 11); P('#5a3620', 3, 65, 9, 1); P('#5a3620', 3, 70, 9, 1);   // 통
    P('#8a8478', 62, 4, 9, 22); P('#6a6458', 61, 2, 11, 3); for (let y = 6; y < 24; y += 3) P('#6a6458', 62 + (y % 2) * 3, y, 4, 1);
    P('#8a5a32', 10, 36, 68, 28); for (let y = 38; y < 64; y += 4) P('#b07a48', 10, y, 68, 3);
    for (const x of [10, 26, 60, 76]) P('#6b4428', x, 36, 2, 28);
    P('#7a7468', 8, 63, 72, 9); for (let x = 8; x < 80; x += 6) P('#9a9488', x + 1, 64 + (x % 4 ? 0 : 3), 4, 3);
    for (let r = 0; r < 23; r++) {
      const ins = Math.round((22 - r) * 0.45), y = 14 + r;
      P(r % 3 === 2 ? '#9a3a2c' : '#c4523c', 4 + ins, y, 80 - ins * 2, 1);
      if (r % 3 === 1) for (let x = 8 + (r % 2) * 3 + ins; x < 82 - ins; x += 7) P('#9a3a2c', x, y, 1, 2);
    }
    P('#7a2e22', 13, 13, 62, 2); P('#5a2a20', 4, 37, 80, 2);
    P('#4a2e1a', 37, 44, 14, 28); P('#7a4e2c', 38, 45, 12, 27); P('#5a3620', 43, 45, 1, 27); P('#f0d060', 47, 57, 1, 2);
    P('#4a2e1a', 15, 42, 15, 12); P('#ffcf6a', 16, 43, 13, 10); P('#ffe9a8', 16, 43, 6, 4); P('#4a2e1a', 22, 43, 2, 10); P('#4a2e1a', 16, 47, 13, 2);
    P('#3a3a44', 68, 71, 9, 2); P('#4a4a56', 70, 68, 5, 3); P('#5a5a68', 65, 65, 14, 3); P('#5a5a68', 62, 66, 3, 1); P('#a0a0b0', 66, 65, 12, 1);
  });
}
function shrineSprite() {
  return spr('shrine', 88, 80, (g, P) => {
    P('#b8b4ac', 6, 70, 76, 7); P('#d0ccc4', 10, 66, 68, 4); P('#e4e0d8', 14, 62, 60, 4); P('#a8a49c', 6, 76, 76, 1);
    P('#e8e4da', 16, 30, 56, 32); P('#d4d0c6', 16, 30, 56, 3);
    P('#2a3450', 37, 38, 14, 24); P('#2a3450', 38, 36, 12, 2); P('#3a4a70', 39, 40, 10, 22);
    for (const cx of [16, 28, 54, 66]) { P('#faf8f2', cx, 30, 6, 32); P('#d0cbc0', cx + 4, 30, 2, 32); P('#e8e4da', cx + 2, 30, 1, 32); P('#ffffff', cx - 1, 28, 8, 2); P('#d8d4ca', cx - 1, 60, 8, 2); }
    P('#f0ece4', 11, 23, 66, 5); P('#4a8fe8', 11, 27, 66, 1); P('#c8c4bc', 11, 23, 66, 1);
    for (let r = 0; r < 15; r++) { const hw = Math.round(3 + r * 2.2); P(r === 14 ? '#c8c4bc' : '#f6f2ea', 44 - hw, 8 + r, hw * 2, 1); P('#d4d0c6', 44 + hw - 2, 8 + r, 2, 1); }
    blob(g, 44, 16, 3, 3, '#4a8fe8'); blob(g, 44, 16, 2, 2, '#9fe0ff');
    P('#5cb04c', 8, 69, 4, 1); P('#5cb04c', 76, 69, 5, 1); P('#86d068', 9, 68, 1, 1);
  });
}
function gateSprite() {
  return spr('gate', 88, 80, (g, P) => {
    const rnd = artRng(42);
    for (let y = 2; y < 78; y++) for (let x = 4; x < 84; x++) {
      const dx = x + 0.5 - 44, dy = y + 0.5 - 40, rr = Math.sqrt(dx * dx + dy * dy);
      const stone = y < 40 ? (rr < 38 && rr >= 22) : ((x >= 6 && x < 22) || (x >= 66 && x < 82));
      if (!stone) continue;
      const bx = y < 40 ? Math.floor(Math.atan2(dy, dx) * 6) : Math.floor((y + (x < 44 ? 0 : 3)) / 6);
      const edge = y < 40 ? (Math.abs(rr - 30) < 0.5 || Math.abs(Math.atan2(dy, dx) * 6 - Math.round(Math.atan2(dy, dx) * 6)) < 0.08) : ((y + (x < 44 ? 0 : 3)) % 6 === 0 || x === 13 || x === 74);
      P(edge ? '#5e645c' : ['#8a908a', '#959b94', '#7d837c'][(hash2(bx, x < 44 ? 1 : 2) * 3) | 0], x, y);
    }
    P('#6e746c', 4, 74, 20, 4); P('#6e746c', 64, 74, 20, 4);
    for (let i = 0; i < 70; i++) {   // 이끼
      const a = Math.PI + rnd() * Math.PI, r = 30 + (rnd() - 0.5) * 14;
      P(rnd() < 0.5 ? '#4f8f3a' : '#6fb04a', Math.round(44 + Math.cos(a) * r), Math.round(40 + Math.sin(a) * r * 1.0) - 1, 2, 1);
    }
    for (let i = 0; i < 20; i++) P('#4f8f3a', rnd() < 0.5 ? 6 + (rnd() * 16 | 0) : 66 + (rnd() * 16 | 0), 40 + (rnd() * 36 | 0), 2, 1);
    for (const [vx, len] of [[26, 14], [33, 9], [55, 11], [61, 16]]) {   // 늘어진 덩굴
      for (let j = 0; j < len; j++) P(j % 4 === 3 ? '#86c05a' : '#3f7a34', vx + (j % 6 < 3 ? 0 : 1), 22 + j - (vx > 44 ? 0 : 2) + Math.floor(Math.abs(vx - 44) / 6) * 0);
    }
  });
}
function drawBuilding(ctx, x, y, kind, t) {
  t = t || 0;
  if (kind === 'forge') {
    glow(ctx, x + (22.5 - 44) * PX, y + (48 - 74) * PX, 22 * PX, '#ffb050', 0.35 + 0.1 * Math.sin(t * 9) + 0.05 * Math.sin(t * 23));
    blit(ctx, forgeSprite(), x, y, 44, 74, false);
    glow(ctx, x + (22.5 - 44) * PX, y + (48 - 74) * PX, 10 * PX, '#ffcf6a', 0.3 + 0.1 * Math.sin(t * 7));
    for (let i = 0; i < 4; i++) {   // 굴뚝 연기
      const ph = (t * 0.35 + i / 4) % 1, s = Math.round(2 + ph * 4);
      const px = x + (66 - 44 + ph * 8 + Math.sin(ph * 6 + i) * 2) * PX, py = y + (1 - 74 - ph * 30) * PX;
      ctx.globalAlpha = (1 - ph) * 0.65; ctx.fillStyle = i % 2 ? '#d8d8d8' : '#c4c4c8';
      ctx.fillRect(px - s * PX / 2, py - (s - 1) * PX / 2, s * PX, (s - 1) * PX); ctx.fillRect(px - (s - 1) * PX / 2, py - s * PX / 2, (s - 1) * PX, s * PX);
    }
    ctx.globalAlpha = 1;
  } else if (kind === 'shrine') {
    blit(ctx, shrineSprite(), x, y, 44, 76, false);
    const bob = Math.round(Math.sin(t * 2) * 1.5), cy = y + (31 + bob - 76) * PX;
    glow(ctx, x, cy, 18 * PX, '#6fc8ff', 0.5 + 0.15 * Math.sin(t * 3));
    blit(ctx, spr('shrineGem', 9, 13, (g, P) => { P('#4a8fe8', 3, 1, 3, 11); P('#4a8fe8', 2, 3, 5, 7); P('#9fe0ff', 3, 2, 2, 8); P('#ffffff', 3, 3, 1, 3); P('#2a5ab8', 5, 4, 1, 6); }), x, cy, 4.5, 6.5, false);
  } else {
    // 소용돌이 포털 (아치 뒤에)
    const cx = x, cy = y + (40 - 76) * PX, R = 22 * PX;
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, Math.PI, Math.PI * 2); ctx.lineTo(cx + R, y + 2 * PX - 2 * PX); ctx.lineTo(cx - R, y); ctx.closePath(); ctx.clip();
    ctx.fillStyle = '#0f2a1c'; ctx.fillRect(cx - R, cy - R, R * 2, R * 2 + 36 * PX);
    glow(ctx, cx, cy + 8 * PX, R * 1.3, '#2fd070', 0.55 + 0.15 * Math.sin(t * 2));
    for (let i = 0; i < 26; i++) {
      const ph = (t * 0.35 + i / 26) % 1, rr = R * 1.15 * (1 - ph), a = i * 2.4 + t * 1.6 + ph * 5;
      ctx.globalAlpha = 0.25 + 0.75 * ph; ctx.fillStyle = i % 3 ? '#7ff0a0' : '#d0ffb0';
      const sz = (ph > 0.6 ? 1 : 2) * PX;
      ctx.fillRect(Math.round((cx + Math.cos(a) * rr) / PX) * PX, Math.round((cy + 8 * PX + Math.sin(a) * rr * 0.9) / PX) * PX, sz, sz);
    }
    ctx.globalAlpha = 1; ctx.restore();
    blit(ctx, gateSprite(), x, y, 44, 76, false);
  }
}

// ==================== 던전 출구 문 ====================
function doorSprite(open) {
  return spr('door' + open, 46, 44, (g, P) => {
    const rnd = artRng(open ? 3 : 9);
    if (!open) {   // 가시 덩굴 벽
      P('#1f3a20', 8, 9, 30, 33);
      for (let s = 0; s < 14; s++) {
        let vx = 8 + rnd() * 30, dir = rnd() < 0.5 ? -1 : 1;
        for (let y = 9; y < 42; y++) {
          vx += (rnd() - 0.5) * 1.6 + dir * 0.25; if (vx < 8 || vx > 37) dir = -dir; vx = Math.max(8, Math.min(37, vx));
          P(s % 2 ? '#3f7a34' : '#2f6a2e', Math.round(vx), y, 2, 1); if (rnd() < 0.15) P('#e8dca0', Math.round(vx) + (rnd() < 0.5 ? -1 : 2), y);
        }
      }
      for (let i = 0; i < 6; i++) P('#b04a8a', 10 + (rnd() * 26 | 0), 12 + (rnd() * 26 | 0), 2, 2);
    } else {
      for (const sx of [8, 34]) for (let i = 0; i < 8; i++) P(i % 2 ? '#3f7a34' : '#2f6a2e', sx + (rnd() * 3 | 0), 10 + (rnd() * 30 | 0), 2, 2);
    }
    P('#7d837c', 2, 9, 6, 33); P('#7d837c', 38, 9, 6, 33); P('#959b94', 3, 9, 2, 33); P('#959b94', 39, 9, 2, 33);
    P('#7d837c', 1, 4, 44, 6); P('#959b94', 2, 4, 42, 2); for (let x = 4; x < 44; x += 7) P('#5e645c', x, 6, 1, 4);
    P('#6e746c', 0, 40, 9, 3); P('#6e746c', 37, 40, 9, 3);
    for (let i = 0; i < 16; i++) P(rnd() < 0.5 ? '#4f8f3a' : '#6fb04a', 1 + (rnd() * 43 | 0), 3 + (rnd() * 3 | 0), 2, 1);
  });
}
function drawDoor(ctx, x, y, open, t) {
  t = t || 0;
  if (open) {
    const p = 0.5 + 0.5 * Math.sin(t * 3);
    ctx.fillStyle = 'rgba(200,255,210,0.25)'; ctx.fillRect(x - 15 * PX, y - 32 * PX, 30 * PX, 32 * PX);
    glow(ctx, x, y - 16 * PX, 24 * PX, '#9fffc0', 0.55 + 0.25 * p);
    glow(ctx, x, y + 4 * PX, 18 * PX, '#fff4a0', 0.3 + 0.2 * p);
    for (let i = 0; i < 8; i++) {
      const ph = (t * 0.5 + i / 8) % 1; ctx.globalAlpha = 1 - ph; ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round((x + ((i * 37) % 26 - 13) * PX) / PX) * PX, Math.round((y - ph * 32 * PX) / PX) * PX, PX, PX);
    }
    ctx.globalAlpha = 1;
  }
  blit(ctx, doorSprite(open ? 1 : 0), x, y, 23, 42, false);
}

// ==================== 재료, 표시 ====================
function drawPickup(ctx, x, y, kind, t) {
  const col = (MATS[kind] || MATS.common).color, big = kind === 'shard', ph = (t || 0) * 3 + x * 0.05;
  const by = y - (5 + Math.sin(ph) * 1.5) * PX;
  glow(ctx, x, by - 3 * PX, (big ? 12 : 8) * PX, col, 0.5 + 0.2 * Math.sin(ph * 1.3));
  const L = shade(col, 0.5), D = shade(col, -0.35);
  const img = big
    ? spr('shard', 13, 13, (g, P) => { P(col, 6, 1, 1, 11); P(col, 1, 6, 11, 1); P(col, 4, 4, 5, 5); P(col, 5, 3, 3, 7); P(col, 3, 5, 7, 3);
        P(L, 5, 4, 2, 2); P(L, 6, 2, 1, 2); P(D, 7, 7, 2, 2); P('#ffffff', 5, 4); })
    : spr('mat' + col, 9, 11, (g, P) => { P(col, 3, 1, 3, 9); P(col, 2, 3, 5, 5); P(L, 3, 2, 1, 6); P(L, 2, 4, 1, 3); P(D, 5, 3, 1, 6); P(D, 6, 4, 1, 3); P('#ffffff', 3, 3); });
  blit(ctx, img, x, by, big ? 6.5 : 4.5, big ? 6.5 : 6, false);
}
function drawNpcSpark(ctx, x, y, t) {
  t = t || 0; const a = 0.5 + 0.5 * Math.sin(t * 4), s = a > 0.6 ? 2 : 1, sy = y + Math.sin(t * 2) * PX;
  ctx.fillStyle = '#fff6c0'; ctx.globalAlpha = 0.6 + 0.4 * a;
  ctx.fillRect(x - PX / 2, sy - (s + 0.5) * PX, PX, (2 * s + 1) * PX); ctx.fillRect(x - (s + 0.5) * PX, sy - PX / 2, (2 * s + 1) * PX, PX);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(x - PX / 2, sy - PX / 2, PX, PX);
  for (let i = 0; i < 3; i++) { const ph = (t * 0.6 + i / 3) % 1; ctx.globalAlpha = 1 - ph; ctx.fillStyle = '#ffe680';
    ctx.fillRect(x + (i - 1) * 4 * PX, sy + (4 - ph * 10) * PX, PX, PX); }
  ctx.globalAlpha = 1;
}
