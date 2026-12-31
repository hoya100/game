// node에서 여러 파일을 한 덩어리로 불러온다
const fs = require('fs'), vm = require('vm'); const F = ['rig.js', 'looks.js', 'creat_base.js', 'grand.js', 'acts.js', 'shade.js', 'hero3.js', 'dark.js', 'fx.js'].filter(f => fs.existsSync(__dirname + '/' + f)).map(f => fs.readFileSync(__dirname + '/' + f, 'utf8').replace(/if \(typeof module[^\n]*\n?/, '')).join('\n');
module.exports = new Function(F + '\nready(); return { BASE, JOB, ACT, render, poseAt, PAL, LOOK: typeof LOOK === "undefined" ? {} : LOOK };')();
