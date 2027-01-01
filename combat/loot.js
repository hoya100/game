// v12.9 강화 재료와 얻은 것 정리. 강화서는 몬스터와 보스가, 왕의 강화서는 보스만 떨군다. 공방에서 +5부터 쓴다.
// 던전에서 얻은 것은 모두 got()으로 적어 두었다가 클리어 창에 가로 한 줄로 보인다.
'use strict';
const MATS = {
  up:   { name: '강화서', art: 'm_up', c: '#cfc4a8', desc: '쇠를 접고 두드리는 차례가 적혀 있다. 이름 모를 장인의 글씨다.', eff: '무기를 +5부터 +8까지 벼릴 때 든다.' },
  king: { name: '왕의 강화서', art: 'm_king', c: '#f2c25a', desc: '왕관을 벼리던 법이 적힌 두루마리. 왕의 사람들만 지니고 있었다.', eff: '무기를 +9와 +10으로 벼릴 때 든다.' } };
const matN = k => PROG.mats[k] || 0;
function matGain(k, n = 1) { if (!n) return; PROG.mats[k] = matN(k) + n; got({ key: k, n, name: MATS[k].name, rid: MATS[k].art, c: MATS[k].c, pri: k === 'king' ? 2 : 5 }); }
// 다음 강화에 드는 재료 [종류, 장수]. +4까지는 은화만 든다
const UP_NEED = { 5: ['up', 1], 6: ['up', 1], 7: ['up', 2], 8: ['up', 3], 9: ['king', 1], 10: ['king', 2] }, upNeed = o => UP_NEED[(o.e || 0) + 1] || null;
const MAT_DROP = { charger: 0.03, shooter: 0.03, corpse: 0.025, shield: 0.06, brute: 0.25 };
function bossMats() { matGain('up', 1 + Math.floor(S.stage / 4)); if (S.stage >= 5 || Math.random() < 0.35) matGain('king'); }   // 얕은 곳의 보스는 왕의 강화서를 가끔만

// ---- 얻은 것: 같은 것은 한 칸에 모은다. pri가 작을수록 앞에 선다 ----
function got(q) { const L = S.got = S.got || [], o = q.key && L.find(x => x.key === q.key); if (o) o.n += q.n || 1; else L.push({ n: 1, pri: 5, c: '#a89c84', ...q }); }
const gotGear = (o, boss) => got({ gear: o, name: gearName(o), c: GEAR_RANK[o.r].c, pri: boss ? 0 : 9 - o.r * 0.5, boss });
const gotRelic = id => got({ rid: id, name: RELICS[id].name, c: '#ffd88a', pri: 3 });
const gotCoin = n => { S.runCoin = (S.runCoin || 0) + n; got({ key: 'coin', n, name: '은화', rid: 'm_coin', c: '#c8ccd8', pri: 6 }); };
const gotList = () => (S.got || []).slice().sort((a, b) => a.pri - b.pri);
const gotWords = () => { const L = gotList(); return L.slice(0, 4).map(q => q.name + (q.key === 'coin' ? ' ' + q.n : q.n > 1 ? ' ' + q.n + '개' : '')).join(', ') + (L.length > 4 ? ` 외 ${L.length - 4}가지` : ''); };
// 가로 한 줄: 칸마다 그림·개수·이름. 너무 많으면 마지막 칸에 나머지 수를 적는다. 높이 GOT_H
const GOT_H = 82;
function drawGot(g, w, y, t) {
  const L = gotList(); if (!L.length) return; const cw = 76, max = Math.max(3, Math.floor((w - 32) / cw)), more = L.length > max ? L.length - max + 1 : 0, V = more ? L.slice(0, max - 1) : L, n = V.length + (more ? 1 : 0), x0 = w / 2 - (n - 1) * cw / 2, B = 46;
  g.fillStyle = `rgba(0,0,0,${0.6 * Math.max(0, Math.min(1, t / 0.5))})`; g.fillRect(0, y - 8, w, GOT_H + 12); g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 0; i < n; i++) { const a = Math.max(0, Math.min(1, (t - i * 0.09) / 0.3)); if (!a) break; const q = V[i], x = Math.round(x0 + i * cw), top = Math.round(y - (1 - a) * 8); g.globalAlpha = a;
    g.fillStyle = 'rgba(8,6,4,0.88)'; g.fillRect(x - B / 2, top, B, B); g.strokeStyle = q ? q.c : '#5a4c34'; g.lineWidth = q && q.boss ? 2 : 1; g.strokeRect(x - B / 2 + .5, top + .5, B - 1, B - 1);
    if (!q) { g.font = '15px ' + FONT; g.fillStyle = '#c8b890'; g.fillText('+' + more, x, top + B / 2); g.font = '11px ' + FONT; g.fillText('가방에 있다', x, top + B + 12); continue; }
    if (q.gear) { g.imageSmoothingEnabled = true; g.drawImage(gearSm(q.gear, 88), x - 21, top + 2, 42, 42); } else { g.imageSmoothingEnabled = true; g.drawImage(RELIC_SM.at(q.rid, 88), x - 21, top + 2, 42, 42); }
    if (q.n > 1) HUD.num(g, String(q.n), x + B / 2 - 2, top + B - 8, 2, 'gold', 'right');
    g.font = '11px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = q.c; const W = q.name.split(' '), ls = []; for (const s of W) { const k = ls.length - 1; if (k >= 0 && (g.measureText(ls[k] + ' ' + s).width < cw - 12 || k === 1)) ls[k] += ' ' + s; else ls.push(s); } ls.forEach((s, k) => g.fillText(s, x, top + B + 12 + k * 14, cw - 2)); }
  g.globalAlpha = 1; g.imageSmoothingEnabled = true;
}
// 떨어진 강화서: 바닥에서 조금 떠 있는 두루마리
function drawMatDrop(g, l, up) { const M = MATS[l.mat]; standT(l.x, l.y, 0); g.globalAlpha = up * .22; g.fillStyle = M.c; g.beginPath(); g.ellipse(l.x, l.y, 17, 8, 0, 0, 7); g.fill(); g.globalAlpha = up; g.imageSmoothingEnabled = true; g.drawImage(RELIC_SM.at(M.art, 64), l.x - 16, l.y - 34 + Math.round(Math.sin(S.t * 2.6 + l.x) * 2), 32, 32); g.imageSmoothingEnabled = true; g.globalAlpha = 1; floorT(); }
// 떨어진 유물: 그 물건이 그대로 놓여 있다
function drawRelicDrop(g, l, up) { standT(l.x, l.y, 0); g.globalAlpha = up * .13; g.fillStyle = '#c9a860'; g.beginPath(); g.ellipse(l.x, l.y, 19, 9, 0, 0, 7); g.fill(); g.globalAlpha = up; g.imageSmoothingEnabled = true; g.drawImage(RELIC_SM.at(l.relic, 72), l.x - 18, l.y - 38 + Math.round(Math.sin(S.t * 2.6 + l.x) * 2), 36, 36); g.globalAlpha = 1; floorT(); }
