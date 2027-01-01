// 가방에 나오는 것들의 그림. 유물과 재료의 모양은 relics.js에 있다.
'use strict';
const relicImg = (id, px, cls = '') => artImg('relic' + id, () => RELIC_SM.at(id, 88), px, cls);
const matIc = (k, n = 28) => relicImg(MATS[k].art, n);
const BAG_ART = { coin: 'm_coin', scroll: 'm_job', frag: 'm_frag', shard: 'vial', mirror: 'shard', title: 'title' };
const flaskImg = q => relicImg('flask|' + q.c.join(), 46, 'bag-rl');
const bagIc = o => o.ic === 'flask' ? flaskImg(potion()) : relicImg(o.mat ? MATS[o.mat].art : o.rid || BAG_ART[o.ic], 46, 'bag-rl');
