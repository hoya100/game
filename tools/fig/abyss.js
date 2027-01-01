// 심연의 눈(0~6 뜨는 정도), 눈알(7), 뼈손(8~10)을 한 장으로 구워 combat/abyssdata.js 로 내보낸다
const { chromium } = require('playwright'), fs = require('fs'), C = __dirname + '/../../combat/';
(async () => { const b = await chromium.launch(), p = await b.newPage(); await p.setContent('<canvas></canvas>'); await p.addScriptTag({ content: fs.readFileSync(C + 'smith.js', 'utf8') + ';' + fs.readFileSync(__dirname + '/abyss_art.js', 'utf8') });
  const d = await p.evaluate(() => { const N = ABYSS.NS, c = document.createElement('canvas'); c.width = N * 11; c.height = N; const g = c.getContext('2d'); for (let i = 0; i < 7; i++) g.drawImage(ABYSS.socket(i), i * N, 0); g.drawImage(ABYSS.ball(), 7 * N, 0); for (let i = 0; i < 3; i++) g.drawImage(ABYSS.hand(i), (8 + i) * N, 0); const im = g.getImageData(0, 0, c.width, N), q = im.data; for (let i = 0; i < q.length; i++) if (i % 4 < 3) q[i] = Math.min(255, 255 * (q[i] / 255) ** .64 * 1.12);   // 던전 어둠에 묻히지 않게 캐릭터만큼 밝힌다
    g.putImageData(im, 0, 0); return c.toDataURL('image/webp', .93); });
  fs.writeFileSync(C + 'abyssdata.js', "// tools/fig/abyss.js가 구운 파일(손대지 말 것): 심연의 눈과 뼈손\nconst ABYSS_SRC = '" + d + "';\n"); console.log(d.length); await b.close(); })();
