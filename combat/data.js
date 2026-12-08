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
  ult: { cooldown: 75, radius: 280, damage: 90, cast: 0.35 },
  hurtInvuln: 0.5,
  enemies: {
    // 돌진형: 다가오다 멈칫(예고선) → 일직선 돌진
    charger: { hp: 40, r: 17, speed: 90, aggro: 230, windup: 0.7, dash: 560, dashTime: 0.38, rest: 0.8, damage: 30 },
    // 원거리형: 거리 유지, 조준(예고선) → 돌 탄환
    shooter: { hp: 28, r: 14, speed: 80, keep: 260, windup: 0.8, shot: 330, rest: 1.4, damage: 20 },
  },
  // 웨이브: 모두 처치하면 다음 웨이브(마지막 이후 반복)
  waves: [ ['charger', 'charger'], ['charger', 'shooter'], ['charger', 'charger', 'shooter'], ['charger', 'shooter', 'shooter', 'charger'] ],
};
