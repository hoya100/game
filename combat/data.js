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
const JOBS = {
  knight:   { name: '기사',   fam: '전사', color: '#e0b060', atkDesc: '넓게 베기',
              attack: { kind: 'melee', range: 64, arc: 1.4, dmg: 12, cd: 0.32 },
              passive: lv => `저스트 회피 판정 +${lv >= 10 ? '0.10' : '0.05'}초`, unlock: { 1: ['shape', 'lance'], 5: ['el', 'wind'] } },
  mage:     { name: '마법사', fam: '마법', color: '#a596ff', atkDesc: '마력탄 쏘기(멀리서 안전, 약함)',
              attack: { kind: 'ranged', dmg: 9, cd: 0.4, speed: 540 },
              passive: lv => `스킬 쿨타임 -${lv >= 10 ? 35 : 20}%`, unlock: { 1: ['shape', 'nova'], 5: ['el', 'ice'] } },
  rogue:    { name: '도적',   fam: '기동', color: '#7fe0a0', atkDesc: '빠른 찌르기, 25% 치명타(×2)',
              attack: { kind: 'melee', range: 52, arc: 1.1, dmg: 8, cd: 0.2, crit: 0.25 },
              passive: lv => `회피 스태미너 ${lv >= 10 ? 5 : 4}칸`, unlock: { 1: ['shape', 'fan'], 5: ['el', 'bolt'] } },
  summoner: { name: '소환사', fam: '소환', color: '#ff9ad0', atkDesc: '지팡이 휘두르기',
              attack: { kind: 'melee', range: 56, arc: 1.4, dmg: 8, cd: 0.35 },
              passive: lv => `정령 ${lv >= 10 ? 2 : 1}마리가 따라다니며 공격${lv >= 5 ? ' (위력 +50%)' : ''}`, unlock: { 1: ['shape', 'spirit'] } },
};
const JOB_CFG = { maxLv: 10, xpPer: lv => 25 * lv, killXp: { charger: 8, shooter: 8, boss: 80 } };
SHAPES.spirit = { name: '정령', cd: 7, dmg: 10, life: 6 };   // 소환: 따라다니며 쏘는 정령
let PROG = (() => { try { const v = JSON.parse(localStorage.getItem('combat_prog_v1')); if (v && v.xp) return v; } catch (e) {} return { job: 'knight', xp: { knight: 0 } }; })();
function saveProg() { try { localStorage.setItem('combat_prog_v1', JSON.stringify(PROG)); } catch (e) {} }
