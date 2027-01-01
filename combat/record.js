// v10 결정타와 기록: 마지막 일격이 꽂히면 모든 것이 멈추고, 고요 속에 내 캐릭터만 서 있는다. 그 뒤에 어떻게 싸웠는지가 남는다.
// 싸우는 동안에는 화면에 아무 숫자도 띄우지 않는다.
'use strict';
PROG.rec = PROG.rec || {};   // 단계별 최고 기록 { t 시간, h 맞은 수, j 저스트, g 등급, f 무결(한 대도 안 맞음), n 쓰러뜨린 횟수 }
const GRADES = { S: { c: '#ffe9a8', max: 0 }, A: { c: '#e0b860', max: 2 }, B: { c: '#a8b4c8', max: 5 }, C: { c: '#8a7a68', max: 999 } };
const gradeOf = h => Object.keys(GRADES).find(k => h <= GRADES[k].max);
const recTime = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
function bossFightStart() { S.fight = { t: 0, h0: S.stats.hits, j0: S.stats.just }; S.finish = null; S.record = null; }
// 보스가 쓰러진 순간(game.js에서 한 번)
function bossFinish() {
  const F = S.fight || { t: 0, h0: 0, j0: 0 }, h = S.stats.hits - F.h0, j = S.stats.just - F.j0, g = gradeOf(h), old = PROG.rec[S.stage], R = { t: Math.round(F.t * 10) / 10, h, j, g };
  const better = !old || h < old.h || (h === old.h && R.t < old.t);
  S.record = { ...R, best: better, had: !!old, old };
  PROG.rec[S.stage] = Object.assign({}, better ? R : old, { f: !!(old && old.f) || h === 0, n: ((old && old.n) || 0) + 1 });
  const ult = S.ultT > 0 || (S.ultQueue || []).length > 0, k = S.lastKill || { x: S.p.x, y: S.p.y - 60, r: 30 };
  S.finish = { t: 0, ult, x: k.x, y: k.y, r: k.r || 30, a: Math.atan2(k.y - S.p.y, k.x - S.p.x), col: BOSS_COLOR[S.stage] || '#8e1b22' };
  if (PROG.job) { S.drop = gearAdd(uqDrop(S.stage) || gearRollBoss(S.stage, g)); gotGear(S.drop, true); }
  S.p.invuln = 9; S.hitstop = ult ? 0.62 : 0.45; S.slowLeft = 1.1; S.winT = ult ? 3.1 : 2.7; buzz([40, 30, 120]); saveProg();
}
const FINISH = (() => {
  // 1) 꽂히는 순간: 화면 전체가 두 색으로 뒤집힌다(빛 → 어둠). 갈라진 보스와 나의 그림자만 남는다
  function flash(g, F) {
    const a = F.ult ? 0.16 : 0.1, b = F.ult ? 0.5 : 0.34; if (F.t > b) return false; const lit = F.t < a, bg = lit ? '#f4ecd8' : '#050407', fg = lit ? '#050407' : '#f4ecd8';
    screenT(); g.fillStyle = bg; g.fillRect(0, 0, vw, vh); const x = scrX(F.x), y = scrY(F.y) - F.r * cam.z, U = 4;
    g.fillStyle = fg; const n = F.ult ? 46 : 30, step = Math.floor(F.t * 24);   // 한 점에서 뻗는 빛살(도트)
    for (let i = 0; i < n; i++) { const q = i / n * 6.283 + ((i * 37 + step * 11) % 7) * 0.02, r0 = 70 + ((i * 53 + step * 29) % 90) + F.t * 260, w = 1 + (i * 17 % 4); for (let r = r0; r < Math.max(vw, vh); r += U * 1.6) { const s = U * (0.6 + (r - r0) / 420 * w); g.fillRect(Math.round((x + Math.cos(q) * r) / U) * U, Math.round((y + Math.sin(q) * r) / U) * U, s, s); } }
    const V11 = (S.fallen || []).find(o => o.boss), p = S.p, gap = 8 + F.t * 40, c = Math.cos(F.a + 1.2), s = Math.sin(F.a + 1.2), R = F.r * cam.z * 1.15;   // 둘로 갈라진 보스
    for (const h of [-1, 1]) { g.save(); g.translate(x - s * gap * h * 0.5, y + c * gap * h * 0.5); g.rotate(F.a + 1.2); if (V11) { g.beginPath(); g.rect(-900, h > 0 ? 0 : -900, 1800, 900); g.clip(); g.rotate(-F.a - 1.2); g.scale(cam.z, cam.z); FIG.body(g, V11.f, FIG.cellOf(V11.f, '쓰러짐', 0, V11.back), 0, F.r + 14, { flip: V11.flip, s: 1.05, tint: fg }); g.restore(); continue; } g.beginPath(); g.arc(0, 0, R, h > 0 ? 0 : Math.PI, h > 0 ? Math.PI : 6.2832); g.fill(); g.restore(); }
    standT(p.x, p.y, p.size / 2); { const f = heroFig(), q = FIG.of(p); if (f.ok && q.f) FIG.body(g, f, q.f, p.x, p.y + p.size / 2 + 5, { flip: q.flip, tint: fg }); else g.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size); } screenT();
    g.save(); g.translate(x, y); g.rotate(F.a + 1.2); g.fillStyle = lit ? '#c02020' : '#fff'; const L = Math.max(vw, vh) * Math.min(1, F.t / 0.07); g.fillRect(-L, -(F.ult ? 5 : 3), L * 2, F.ult ? 10 : 6); g.restore(); return true;
  }
  // 2) 충격이 퍼지고 3) 고요: 화면 가장자리가 어두워지고 내 캐릭터만 빛 속에 선다
  function calm(g, F) {
    const t = F.t - (F.ult ? 0.5 : 0.34), k = Math.min(1, t / 0.8), p = S.p; floorT();
    for (let i = 0; i < (F.ult ? 4 : 2); i++) { const r = (t - i * 0.12) * 900; if (r <= 0 || r > 1100) continue; g.globalAlpha = Math.max(0, 1 - r / 1100); g.setLineDash([18, 6]); g.strokeStyle = i % 2 ? '#8a7a60' : '#ffe9b8'; g.lineWidth = 9 - i; g.beginPath(); g.arc(F.x, F.y, r, 0, 7); g.stroke(); } g.setLineDash([]); g.globalAlpha = 1;
    screenT(); const x = scrX(p.x), y = scrY(p.y) - 14 * cam.z, gr = g.createRadialGradient(x, y, 50, x, y, Math.max(vw, vh) * 0.62); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.45, `rgba(0,0,0,${0.55 * k})`); gr.addColorStop(1, `rgba(0,0,0,${0.92 * k})`); g.fillStyle = gr; g.fillRect(0, 0, vw, vh);
    g.fillStyle = '#000'; const bar = Math.round(vh * 0.09 * k); g.fillRect(0, 0, vw, bar); g.fillRect(0, vh - bar, vw, bar);
    for (let i = 0; i < 22; i++) { const u = ((t * 0.32 + i * 0.173) % 1), q = i * 2.4, r = 40 + (i * 47 % 130); g.globalAlpha = Math.sin(u * Math.PI) * k * 0.8; g.fillStyle = i % 3 ? '#e8c880' : '#fff4d8'; g.fillRect(Math.round((x + Math.cos(q) * r) / 3) * 3, Math.round((y + 60 - u * 170 + Math.sin(q) * 20) / 3) * 3, 3, 3); } g.globalAlpha = 1;
  }
  function sayAgain(g) { const s = S.say; if (!s) return; screenT(); g.globalAlpha = Math.max(0, Math.min(1, (s.max - s.t) * 2.5, s.t * 1.5)); g.font = '16px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ece4d2'; g.fillText(s.text, vw / 2, vh - Math.max(30, vh * 0.14)); g.textBaseline = 'alphabetic'; g.globalAlpha = 1; }   // 왕의 마지막 말은 고요 속에서 들린다
  return { draw(g) { const F = S.finish; if (!F) return false; if (!flash(g, F)) { calm(g, F); sayAgain(g); } return true; } };
})();
// ---- 끝 화면: 등급 인장 + 기록 + 이름을 삼켰다 + 글 + 얻은 것 가로 한 줄(loot.js) ----
const GRADE_G = { S: '01110100011000001110000011000101110', A: '00100010101000110001111111000110001', B: '11110100011000111110100011000111110', C: '01110100011000010000100001000101110' };
function gradeCv(k) { const c = document.createElement('canvas'); c.width = 27; c.height = 27; const d = c.getContext('2d'), G = GRADES[k], p = (x, y, col, w = 1) => { d.fillStyle = col; d.fillRect(x, y, w, w); };
  for (let i = 0; i < 90; i++) { const a = i / 90 * 6.283; p(Math.round(13 + Math.cos(a) * 12), Math.round(13 + Math.sin(a) * 12), G.c); if (i % 6 < 3) p(Math.round(13 + Math.cos(a) * 10), Math.round(13 + Math.sin(a) * 10), '#5a4828'); }
  for (const [x, y] of [[13, 0], [13, 26], [0, 13], [26, 13]]) { p(x, y, '#fff'); }
  [...GRADE_G[k]].forEach((v, i) => { if (v === '1') { p(9 + i % 5 * 2, 7 + (i / 5 | 0) * 2, '#000', 2); } }); [...GRADE_G[k]].forEach((v, i) => { if (v === '1') p(8 + i % 5 * 2, 6 + (i / 5 | 0) * 2, i < 15 ? '#fff' : G.c, 2); }); return c; }
const _gradeC = {}, gradeArt = k => _gradeC[k] || (_gradeC[k] = gradeCv(k));
const _recEnd = ART.ending;
ART.ending = function (g, w, h, kind, t, lines) {
  const R = S.record; if (kind !== 'won' || !R) return _recEnd(g, w, h, kind, t, lines);
  t = Math.max(0, t); const txt = Math.max(0, Math.min(1, (t - 0.7) / 1.6)), items = gotList().length ? GOT_H + 8 : 0, H = 84 + 46 + lines.length * 17 + 10 + items + 18, top = Math.max(4, (h - H) / 2), y = top + 42, ty = top + 108;
  g.fillStyle = `rgba(0,0,0,${0.66 * Math.min(1, t / 2.2)})`; g.fillRect(0, 0, w, h); g.fillStyle = `rgba(0,0,0,${0.5 * txt})`; g.fillRect(0, ty - 24, w, 48); g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = `rgba(225,200,140,${txt})`; g.font = '32px ' + FONT; g.fillText('이름을 삼켰다', w / 2, ty);
  g.font = '13px ' + FONT; g.fillStyle = `rgba(225,205,150,${txt * 0.9})`; lines.forEach((l, i) => g.fillText(l, w / 2, ty + 34 + i * 17, w - 24));
  const gy = ty + 34 + lines.length * 17; if (items) drawGot(g, w, gy, t - 1.3);
  if (t > 1.8) { g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = `rgba(200,200,200,${Math.min(0.6, (t - 1.8) * 0.6)})`; g.font = '13px ' + FONT; g.fillText('눌러서 계속', w / 2, Math.min(h - 10, gy + items + 8)); }
  const a = Math.max(0, Math.min(1, (t - 1.1) / 0.7)); if (!a) return; g.globalAlpha = a; g.imageSmoothingEnabled = false; const z = 1 + (1 - a) * 0.7, s = 81 * z;
  g.drawImage(gradeArt(R.g), Math.round(w / 2 - s / 2), Math.round(y - s / 2), s, s); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '14px ' + FONT; g.fillStyle = '#e8dcc0';
  g.textAlign = 'right'; g.fillText(`${recTime(R.t)} 만에 쓰러뜨렸다`, w / 2 - 56, y - 10); g.fillStyle = R.h ? '#a89c84' : '#ffe9a8'; g.fillText(R.h ? `${R.h}번 맞았다` : '한 번도 맞지 않았다', w / 2 - 56, y + 12);
  g.textAlign = 'left'; g.fillStyle = '#e8dcc0'; g.fillText(`저스트 회피 ${R.j}번`, w / 2 + 56, y - 10); g.fillStyle = R.best && R.had ? '#ffe9a8' : '#a89c84'; g.fillText(R.best ? (R.had ? '최고 기록을 새로 썼다' : '첫 기록') : `최고 ${R.old.g} · ${recTime(R.old.t)}`, w / 2 + 56, y + 12);
  g.globalAlpha = 1; g.imageSmoothingEnabled = true; g.textBaseline = 'alphabetic';
};
// ---- 손에 든 무기: 걸을 때는 쥐고, 칠 때는 휘두른다 ----
const _recPlayer = ART.player;
ART.player = function (g, p, K) {
  const o = PROG.job && gearAt('main'), up = Math.sin(p.face) < -0.35, A = curJob().attack;
  const held = () => { if (!o || !p.size) return; const ga = g.globalAlpha, sw = Math.max(0, Math.min(1, p.atkCd / Math.max(0.12, A.cd))), side = Math.cos(p.face) < 0 ? -1 : 1, book = o.k === 'book', far = o.k === 'dagger' && sw > 0.5 ? 20 : 13; g.save(); g.imageSmoothingEnabled = true;
    g.translate(p.x + Math.cos(p.face) * far, p.y + Math.sin(p.face) * far * K); if (p.dodging > 0) g.globalAlpha = ga * 0.5;
    if (book) { g.translate(0, -3 - sw * 5); g.scale(side, 1); g.drawImage(gearSm(o, 60), -11, -11, 22, 22); }
    else { const hit = A.kind === 'melee' ? (sw > 0 ? (0.5 - sw) * 2.6 * side : 0.35 * side) : sw * 0.4 * side; g.rotate(p.face + Math.PI / 4 + hit); const z = o.k === 'sword' ? 38 : o.k === 'staff' ? 36 : 26; g.drawImage(gearSm(o, 60), -z * 0.22, -z * 0.78, z, z); }
    g.restore(); g.globalAlpha = ga; };
  if (up) held(); _recPlayer(g, p, K); if (!up) held();
};
// 던전 선택창에 보일 최고 기록
const recRow = n => { const R = PROG.rec[n]; return R ? `<tr><td>기록</td><td><b style="color:${GRADES[R.g].c}">${R.g}</b> · ${recTime(R.t)} · ${R.h ? R.h + '번 맞음' : '한 번도 맞지 않음'} <span class="sm-dim">${R.n}번 쓰러뜨림</span>${R.f ? ' <span style="color:#ffe9a8">◆ 무결</span>' : ''}</td></tr>` : ''; };
