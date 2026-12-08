// 전투 시제품 수치 (여기만 고치면 손맛 조정)
'use strict';
const TILE = 48, ROOM_W = 20, ROOM_H = 11;   // 방 크기(칸)
// 방 지도: # 벽, P 기둥, T 횃불(벽 위), . 바닥
const ROOM_MAP = [
  '####T#####T#####T###',
  '#..................#',
  '#..................#',
  '#....P........P....#',
  '#..................#',
  '#..................#',
  '#..................#',
  '#....P........P....#',
  '#..................#',
  '#..................#',
  '####################',
];
// 마을(지하 야영지): F 공방, G 던전 입구(벽), H 직업 사원(준비 중)
const TOWN_MAP = [
  '#####T###G###T######',
  '#..................#',
  '#..................#',
  '#...F..........H...#',
  '#..................#',
  '#..................#',
  '#..................#',
  '#..................#',
  '#..................#',
  '#..................#',
  '####################',
];
const SPOTS = { F: { id: 'forge', name: '공방', act: '공방 열기' }, G: { id: 'gate', name: '던전 입구', act: '들어가기' }, H: { id: 'shrine', name: '직업 사원', act: '직업 사원' } };
const CFG = {
  player: { hp: 100, speed: 210, size: 26 },
  dodge: { speed: 620, time: 0.18, iframe: 0.28, cooldown: 0.6, staminaMax: 3, regen: 1 },
  just: { window: 0.15, slow: 0.3, slowTime: 0.45, ultCut: 20, nextHit: 1.5 },   // ultCut = 궁극기 쿨다운 단축(초)
  attack: { range: 64, arc: 1.4, damage: 12, cooldown: 0.32 },
  // 궁극기: 0.8초 무방비 시전 → 충격파 3겹이 방 전체를 휩쓸음
  ult: { cooldown: 75, cast: 0.8, waves: 3, waveGap: 0.16, waveSpeed: 1100, maxR: 640, waveDamage: 40, knock: 46 },
  // 손맛: 타격 정지(초)·화면 흔들림(px)·넉백(px)
  feel: { hitStop: 0.055, hurtStop: 0.1, ultStop: 0.16, shakeHit: 4, shakeHurt: 10, shakeUlt: 18, knock: 20 },
  hurtInvuln: 0.5,
  enemies: {
    // 돌진형: 다가오다 멈칫(예고선) → 일직선 돌진
    charger: { hp: 40, r: 17, speed: 90, aggro: 230, windup: 0.7, dash: 560, dashTime: 0.38, rest: 0.8, damage: 30 },
    // 원거리형: 거리 유지, 조준(예고선) → 돌 탄환
    shooter: { hp: 28, r: 14, speed: 80, keep: 260, windup: 0.8, shot: 330, rest: 1.4, damage: 20 },
  },
  // 웨이브: 모두 처치하면 다음 웨이브, 마지막 웨이브 뒤에 보스
  waves: [ ['charger', 'charger'], ['charger', 'shooter', 'charger'] ],
  // 보스(이름 없는 파수꾼, 임시): 2페이즈, 패턴 4개. 체력 50%에서 페이즈 2(전환 중 무적)
  boss: { hp: 600, r: 34, speed: 55, idle: 1.1, idle2: 0.65, phaseInvuln: 1.6,
    dash: { windup: 0.6, windup2: 0.42, speed: 650, time: 0.42, count: 3, damage: 30 },      // 연속 돌진
    slam: { r: 95, time: 0.95, damage: 35, extra2: 2 },                                     // 발밑 내려찍기(페이즈 2는 3번)
    fan: { windup: 0.7, n: 5, n2: 7, spread: 0.24, speed: 300, damage: 18, volley2: 2 },   // 부채꼴 탄
    ring: { windup: 0.85, speed: 330, band: 16, maxR: 700, damage: 28 },                    // 원형 충격파(페이즈 2만, 회피로 통과)
  },
};

// ---------------- 스킬 부품 (모양 × 성질) ----------------
// 모양이 움직임, 성질이 색과 추가 효과를 정한다. 나중에 8×8로 늘릴 예정.
const SHAPES = {
  bolt:  { name: '탄',    cd: 2.5, dmg: 24 },   // 가까운 적에게 한 발
  fan:   { name: '부채',  cd: 4.0, dmg: 14 },   // 세 갈래
  nova:  { name: '파동',  cd: 5.0, dmg: 26, r: 110 },   // 내 주위 원형
  lance: { name: '찌르기', cd: 4.0, dmg: 30, dist: 150 },  // 앞으로 돌진하며 벰
};
const ELEMENTS = {
  fire:  { name: '화염', color: '#ff7a3a', desc: '2초 동안 불탐' },
  ice:   { name: '냉기', color: '#7fd4ff', desc: '2초 동안 느려짐' },
  bolt:  { name: '번개', color: '#ffe45a', desc: '옆 적에게 튐' },
  wind:  { name: '바람', color: '#9cf0b8', desc: '멀리 밀어냄' },
};
const SKILL_CFG = { burnTick: 0.5, burnDmg: 4, burnTime: 2, slowTime: 2, slowMul: 0.5, chainRange: 170, chainMul: 0.6, windKnock: 3,
  ultMul: 3, ultGap: 0.35 };   // 궁극기: 앞 두 스킬의 모양을 순서대로, 세 스킬의 성질을 모두 더해 위력 ×3
// 장착 스킬 3개와 궁극기는 따로. 궁극기는 기초 스킬 3개를 재료로 따로 만든다(장착 스킬과 무관)
const DEFAULT_LOADOUT = { skills: [['bolt', 'fire'], ['nova', 'ice'], ['lance', 'bolt']], ult: [['nova', 'fire'], ['fan', 'bolt'], ['bolt', 'wind']], ultName: '' };
// 내 스킬 구성 (브라우저에 저장)
let LOADOUT = (() => { try { const v = JSON.parse(localStorage.getItem('combat_loadout_v1')); if (v && v.skills && v.skills.length === 3) { if (!v.ult) v.ult = DEFAULT_LOADOUT.ult.map(x => [...x]); return v; } } catch (e) {} return JSON.parse(JSON.stringify(DEFAULT_LOADOUT)); })();
function saveLoadout() { try { localStorage.setItem('combat_loadout_v1', JSON.stringify(LOADOUT)); } catch (e) {} }

// ---------------- 직업 (직업 사원) ----------------
// 직업 = 표 한 줄: 기본 공격, 패시브, 숙련 레벨마다 여는 부품. 연 부품은 어느 직업에서든 섞어 쓸 수 있다(직업 섞기 자유).
// 처음부터 있는 부품: 모양 '탄', 성질 '화염'. 숙련은 그 직업으로 적을 쓰러뜨리면 오른다.
const STARTER = { shape: ['bolt'], el: ['fire'] };
// skills: 숙련 Lv1/5/10에 얻는 고유 스킬(모양·성질 + 특별 보정 mods). 얻은 스킬은 다른 직업에서도 장착 가능.
// train: Lv5·Lv10 단련 갈림길. 둘 중 하나를 고르고(언제든 바꿀 수 있음), 그 직업일 때 효과가 붙는다.
// mods: dmg 위력 배수, cd 쿨 배수, r 범위 배수, count 개수, size 크기, pierce 관통, invuln 무적, dist 거리, width 폭
const JOBS = {
  knight:   { name: '기사',   fam: '전사', color: '#e0b060', atkDesc: '넓게 베기',
              attack: { kind: 'melee', range: 64, arc: 1.4, dmg: 12, cd: 0.32 },
              passive: '저스트 회피 판정 +0.05초', unlock: { 1: ['shape', 'lance'], 5: ['el', 'wind'] },
              skills: { 1: { name: '방패 돌진', shape: 'lance', el: 'wind', mods: { invuln: true, dmg: 1.2 } },
                        5: { name: '회전 베기', shape: 'nova', el: 'wind', mods: { r: 0.8, dmg: 1.5, cd: 0.7 } },
                        10: { name: '심판의 일격', shape: 'lance', el: 'bolt', mods: { dmg: 2.2, width: 1.8, cd: 1.5 } } },
              train: { 5: [{ id: 'a', name: '받아치기', desc: '저스트 후 다음 공격 ×2' }, { id: 'b', name: '검술', desc: '기본 공격 +30%' }],
                       10: [{ id: 'a', name: '수호', desc: '최대 체력 +30' }, { id: 'b', name: '궁극', desc: '저스트 때 궁극기 -30초' }] } },
  mage:     { name: '마법사', fam: '마법', color: '#a596ff', atkDesc: '마력탄 쏘기(멀리서 안전, 약함)',
              attack: { kind: 'ranged', dmg: 9, cd: 0.4, speed: 540 },
              passive: '스킬 쿨타임 -20%', unlock: { 1: ['shape', 'nova'], 5: ['el', 'ice'] },
              skills: { 1: { name: '마력 폭발', shape: 'nova', el: 'fire', mods: { r: 1.4 } },
                        5: { name: '서리 부채', shape: 'fan', el: 'ice', mods: { count: 5 } },
                        10: { name: '유성', shape: 'bolt', el: 'fire', mods: { dmg: 3, size: 2.2, pierce: true, cd: 1.6 } } },
              train: { 5: [{ id: 'a', name: '사거리', desc: '마력탄 속도·사거리 +40%' }, { id: 'b', name: '집중', desc: '스킬 위력 +25%' }],
                       10: [{ id: 'a', name: '시전', desc: '궁극기 시전 0.4초' }, { id: 'b', name: '연발', desc: '마력탄 2발' }] } },
  rogue:    { name: '도적',   fam: '기동', color: '#7fe0a0', atkDesc: '빠른 찌르기, 25% 치명타(×2)',
              attack: { kind: 'melee', range: 52, arc: 1.1, dmg: 8, cd: 0.2, crit: 0.25 },
              passive: '회피 스태미너 4칸', unlock: { 1: ['shape', 'fan'], 5: ['el', 'bolt'] },
              skills: { 1: { name: '그림자 찌르기', shape: 'lance', el: 'bolt', mods: { invuln: true, dist: 1.3, cd: 0.7 } },
                        5: { name: '칼날 부채', shape: 'fan', el: 'wind', mods: { count: 5, dmg: 0.9 } },
                        10: { name: '번개 연격', shape: 'bolt', el: 'bolt', mods: { count: 3, cd: 0.8 } } },
              train: { 5: [{ id: 'a', name: '급소', desc: '치명타 40%' }, { id: 'b', name: '질주', desc: '이동 속도 +20%' }],
                       10: [{ id: 'a', name: '잔상', desc: '회피 무적 +50%' }, { id: 'b', name: '연격', desc: '공격 속도 +30%' }] } },
  summoner: { name: '소환사', fam: '소환', color: '#ff9ad0', atkDesc: '지팡이 휘두르기',
              attack: { kind: 'melee', range: 56, arc: 1.4, dmg: 8, cd: 0.35 },
              passive: '정령 1마리가 따라다니며 공격', unlock: { 1: ['shape', 'spirit'] },
              skills: { 1: { name: '불씨 정령', shape: 'spirit', el: 'fire', mods: {} },
                        5: { name: '서리 정령', shape: 'spirit', el: 'ice', mods: { count: 2 } },
                        10: { name: '정령 폭풍', shape: 'spirit', el: 'bolt', mods: { count: 4, cd: 1.5 } } },
              train: { 5: [{ id: 'a', name: '무리', desc: '따라다니는 정령 +1' }, { id: 'b', name: '힘', desc: '정령 위력 +50%' }],
                       10: [{ id: 'a', name: '수명', desc: '정령 스킬 지속 2배' }, { id: 'b', name: '공명', desc: '정령에 1번 스킬 성질' }] } },
};
const JOB_CFG = { maxLv: 10, xpPer: lv => 25 * lv, killXp: { charger: 8, shooter: 8, boss: 80 } };
SHAPES.spirit = { name: '정령', cd: 7, dmg: 10, life: 6 };   // 소환: 따라다니며 쏘는 정령
let PROG = (() => { try { const v = JSON.parse(localStorage.getItem('combat_prog_v2')); if (v && v.xp) { v.train = v.train || {}; return v; } } catch (e) {} return { job: null, xp: {}, train: {} }; })();   // 처음엔 직업 없음 → 시작할 때 고름
function saveProg() { try { localStorage.setItem('combat_prog_v2', JSON.stringify(PROG)); } catch (e) {} }
