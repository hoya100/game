// 장비 창의 긴 몸: 그리는 코드(shade.js, hero3.js)와 서 있는 자세만 모아 combat/tall.js를 만든다. 그림은 게임 안에서 그때 그린다
const fs = require('fs'), L = require('./lib.js'), c = f => fs.readFileSync(__dirname + '/' + f, 'utf8').replace(/if \(typeof module[^\n]*\n?/, '').replace(/^\s*\/\/[^\n]*\n/gm, '');
const B = { ...L.BASE }, R = {}, P = []; for (const id in L.JOB) if (L.JOB[id].h3) { const r = { ...B, ...L.JOB[id].rest, sw: 0, fx: 0 }; if (r.hz < 16) { r.cz += 16 - r.hz; r.hz = 16; } const k = JSON.stringify(r); let i = P.indexOf(k); if (i < 0) i = P.push(k) - 1; R[id] = i; }
fs.writeFileSync(__dirname + '/../../combat/tall.js', `// tools/fig/tall.js가 만든 파일(손대지 말 것): 장비 창에 서 있는 긴 비율의 내 모습
'use strict';
const TALL = (() => {
${c('shade.js')}${c('hero3.js')}
const REST = [${P.join(',\n')}], WHO = ${JSON.stringify(R)}, BR = [[0, 0, -.28, 0, 0, 0], [.78, -.35, .22, .43, .52, .78], [.78, -.35, .5, .43, .52, .92], [0, 0, .28, 0, 0, .15], [-.78, .35, -.22, -.43, -.52, -.78], [-.78, .35, -.5, -.43, -.52, -.92]], memo = new Map(), zs = new Map();
H3.CV3.splice(0, 4, 236, 262, 108, 218);
return (id, i) => { const k = id + i; if (memo.has(k)) return memo.get(k); const r = REST[WHO[id]]; if (!r) return null; const b = BR[i], p = JSON.parse(JSON.stringify(r)); p.cz += b[0]; p.lean += b[1]; p.hd[1] += b[2]; p.M[2] += b[3]; p.O[2] += b[4]; p.sw = b[5]; p.t = i * Math.PI / 6.3;
  H3.proportion({ leg: 1.5, tor: 1.24, arm: 1.3, head: .86, wep: 1.24, wid: .96, pad: .9 }); const fit = z => { const q = H3.draw(id, 'front', p, r, z); let t = 0; while (t < q.h && !q.d.subarray(t * q.w * 4, (t + 1) * q.w * 4).some(v => v)) t++; return [q, t, z]; }; let z = zs.get(id) || (/5$/.test(id) ? 1.06 : 1.24), [q, top] = fit(z); if (!zs.has(id)) { const h = H3.CV3[3] - top; if (h > 152) [q, top, z] = fit(z * 152 / h); zs.set(id, z); } const c = document.createElement('canvas'); c.width = q.w; c.height = q.h; c.getContext('2d').putImageData(new ImageData(q.d, q.w, q.h), 0, 0); const o = { c, x: H3.CV3[2], y: H3.CV3[3], z, top }; if (memo.size > 24) memo.clear(); memo.set(k, o); return o; };
})();
`);
