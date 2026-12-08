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
