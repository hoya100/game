// 게임 전체 글씨체 하나로 (캔버스·화면 모두)
const FONT = '"Nanum Myeongjo", "Noto Serif KR", "Gowun Batang", serif';
// 전투 시제품 수치 (여기만 고치면 손맛 조정)
'use strict';
const TILE = 48; let ROOM_W = 20, ROOM_H = 11;   // 방 크기(칸). v6.2: 방마다 다르다(setMap이 지도 크기로 맞춤)
// 방 지도: # 벽, P 기둥, T 횃불(벽 위), . 바닥
const ROOM_MAP = [
  '####T####GT#####T###',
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
const ROOM_MAP2 = [
  '####T####GT#####T###',
  '#..................#',
  '#..................#',
  '#..P............P..#',
  '#..................#',
  '#........PP........#',
  '#..................#',
  '#..P............P..#',
  '#..................#',
  '#..................#',
  '####################',
];
// 쉼터: C 화톳불(쉬면 체력·회복약이 차고, 죽으면 여기서 다시)
const REST_MAP = [
  '####T####GT#####T###',
  '#..................#',
  '#..................#',
  '#..................#',
  '#..................#',
  '#........C.........#',
  '#..................#',
  '#..................#',
  '#..................#',
  '#..................#',
  '####################',
];
const BOSS_MAP = [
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
// 2단계 잊혀진 지하묘지: S 독 늪(밟으면 독, 그 위에서 쓰러진 시체는 다시 일어난다. 불로 태우면 끝), R 무덤(막힘)
const CRYPT_MAP = [
  '####T####GT#####T###',
  '#..................#',
  '#..R....SSSS....R..#',
  '#......SSSSSS......#',
  '#.......SSSS.......#',
  '#..................#',
  '#..R...........R...#',
  '#..................#',
  '#..................#',
  '#..................#',
  '####################',
];
const CRYPT_MAP2 = [
  '####T####GT#####T###',
  '#..................#',
  '#.SSS..R....R..SSS.#',
  '#.SSS..........SSS.#',
  '#..................#',
  '#......R....R......#',
  '#.SSS..........SSS.#',
  '#.SSS..........SSS.#',
  '#..................#',
  '#..................#',
  '####################',
];
const CRYPT_REST = [
  '####T####GT#####T###',
  '#..................#',
  '#..R...........R...#',
  '#..................#',
  '#..................#',
  '#........C.........#',
  '#..................#',
  '#..R...........R...#',
  '#..................#',
  '#..................#',
  '####################',
];
const CRYPT_BOSS = [
  '####T#####T#####T###',
  '#SS..............SS#',
  '#S................S#',
  '#..................#',
  '#..................#',
  '#..................#',
  '#..................#',
  '#S................S#',
  '#SS..............SS#',
  '#..................#',
  '####################',
];
// 마을(지하 야영지): F 공방, G 던전 입구(누르면 던전 선택창), H 직업 사원, M 상점. 건물은 5칸 너비
const TOWN_MAP = [
  '#########G##########',
  '#..................#',
  '#..................#',
  '#..................#',
  '#xxxxx........xxxxx#',
  '#xxxxx........xxxxx#',
  '#xxFxx........xxHxx#',
  '#..................#',
  '#..................#',
  '#.........C........#',
  '#..................#',
  '#.............xxxxx#',
  '#xxxxx........xxxxx#',
  '#xxxxx........xxYxx#',
  '#xxMxx.............#',
  '#..................#',
  '#..................#',
  '####################',
];
// 던전: 방을 차례로 지난다. 방을 비우면 위쪽 문이 열린다
const DUNGEONS = {
  1: [ { map: ROOM_MAP, waves: [['charger', 'charger'], ['charger', 'shooter']] },
       { map: ROOM_MAP2, waves: [['charger', 'shooter', 'shield'], ['shooter', 'shield', 'charger']] },
       { map: REST_MAP, rest: true },
       { map: BOSS_MAP, boss: true } ],
  2: [ { map: CRYPT_MAP, waves: [['corpse', 'corpse', 'corpse'], ['corpse', 'shooter', 'corpse']] },
       { map: CRYPT_MAP2, waves: [['corpse', 'corpse', 'shield', 'corpse'], ['corpse', 'shooter', 'brute', 'shooter']] },
       { map: CRYPT_REST, rest: true },
       { map: CRYPT_BOSS, boss: true } ] };
const DUNGEON = DUNGEONS[1];
const SPOTS = { F: { id: 'forge', name: '공방', act: '공방' }, G: { id: 'gate', name: '던전 입구', act: '내려가기' }, H: { id: 'shrine', name: '사원', act: '사원' }, M: { id: 'shop', name: '상점', act: '상점' },
  Y: { id: 'yard', name: '연습장', act: '연습장' },
  C: { id: 'fire', name: '화톳불', act: '화톳불' } };
// 시점: 살짝 비스듬히 내려다보는 3/4 시점(2D). K = 바닥 세로 압축, zoom = 방 전체 맞춤 대비 확대, wallH = 벽 높이(px)
const VIEW = { K: 0.7, zoom: 1.35, town: 0.88, dungeon: 0.82, boss: 0.72,   // v10 던전은 카메라가 더 물러나 기술이 다 보인다
  wallH: 46, lipH: 14, pillarH: 70 };
const CFG = {
  player: { hp: 100, speed: 175, size: 26 },
  dodge: { speed: 620, time: 0.18, iframe: 0.28, cooldown: 0.6, staminaMax: 3, regen: 1.4 },
  // 공격도 스태미너를 쓴다(다크소울식). atk = 기본 공격 한 번(공격 간격 0.32초 기준, 빠른 직업은 덜), skill = 스킬 한 번, delay = 쓰고 나서 회복이 멈추는 시간
  stamina: { atk: 0.25, skill: 0.3, delay: 0.35 },
  recover: 0.15,        // 공격 후딜: 이 동안 회피 못 함(휘두르면 책임진다). 누른 회피는 입력 저장으로 끝나자마자 나감
  input: { buffer: 0.15 },   // 입력 저장(초)
  bossOpen: { time: 1.3, time2: 0.9, mul: 1.3 },   // 보스 패턴 뒤 틈(무방비): 이 동안 받는 피해 ×1.3
  bossUlt: { mul: 0.5, cutMul: 0.4 },   // 보스에게 궁극기 위력 절반, 보스방에서 저스트 회피 쿨 단축 20초→8초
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
    // 시체(2단계): 느리게 다가와 짧게 덮친다. 독 늪 위에서 쓰러지면 3초 뒤 다시 일어난다(불에 탄 채 쓰러지면 끝)
    corpse: { hp: 34, r: 16, speed: 62, aggro: 120, windup: 0.55, dash: 330, dashTime: 0.25, rest: 0.9, damage: 22, revive: 3 },
    // 묘비(2단계 보스방): 움직이지 않고, 몇 초마다 시체를 일으킨다. 서 있는 동안 보스는 다치지 않는다
    tomb: { hp: 70, r: 20, raise: 6, maxCorpse: 4 },
    shooter: { hp: 28, r: 14, speed: 80, keep: 260, windup: 0.8, shot: 330, rest: 1.4, damage: 20 },
    // 방패병: 앞에서 친 공격은 막는다. 짧게 밀치고 나서(쉬는 동안) 또는 옆·뒤를 노린다
    shield: { hp: 60, r: 17, speed: 68, aggro: 95, windup: 0.6, dash: 330, dashTime: 0.22, rest: 1.1, damage: 24, arc: 1.7 },
    // 거구: 느리고 단단하다. 오래 들어 올렸다 넓게 내려찍고, 그 뒤 크게 쉰다(틈)
    brute: { hp: 150, r: 24, speed: 42, aggro: 120, windup: 1.1, slamR: 88, reach: 60, rest: 1.6, damage: 36 },
  },
  // 웨이브: 모두 처치하면 다음 웨이브, 마지막 웨이브 뒤에 보스
  waves: [ ['charger', 'charger'], ['charger', 'shooter', 'charger'] ],
  swamp: { tick: 0.5, dmg: 4 },   // 독 늪: 0.5초마다 4(체력 1 아래로는 안 내려감)
  // 2단계 보스 이름을 닦는 자(묘비 닦는 늙은 묘지기): 묘비로 시체를 일으킴, 묘비를 먼저 부숴야 다친다. 체력 50%에서 묘비를 다시 세운다
  boss2: { hp: 1150, r: 30, speed: 45, idle: 1.3, idle2: 0.8, phaseInvuln: 1.6, tombs: 3, tombs2: 3,
    scythe: { windup: 0.75, r: 100, damage: 32 },                 // 낫 휘두르기: 내 자리에 원 예고 → 터짐
    pool: { windup: 0.6, r: 75, life: 6, count: 2 },              // 독 웅덩이 던지기(늪처럼 독, 잠시 남음)
    raise: { n: 2, n2: 3 } },                                    // 시체 일으키기
  potion: { max: 3, time: 0.8 },   // 회복약: 0.8초 동안 천천히 마신다(느려짐). 회복량은 POTIONS
  // 1단계 보스 녹슨 파수꾼(이름을 묻는 갑옷): 방패 반격·방어 깨기. 2페이즈, 체력 50%에서 페이즈 2(전환 중 무적)
  boss: { hp: 1300, r: 34, speed: 55, idle: 1.1, idle2: 0.65, phaseInvuln: 1.6,
    dash: { windup: 0.6, windup2: 0.42, speed: 650, time: 0.42, count: 3, damage: 30 },      // 연속 돌진
    slam: { r: 95, time: 0.95, damage: 35, extra2: 2 },                                     // 발밑 내려찍기(페이즈 2는 3번)
    fan: { windup: 0.7, n: 5, n2: 7, spread: 0.24, speed: 300, damage: 18, volley2: 2 },   // (안 씀)
    shield: { time: 2.2, time2: 1.7, arc: 1.25, back: 1.5, counterR: 120, counterT: 0.4, damage: 28 },   // 방패 자세: 앞에서 친 공격은 막고 밀쳐 냄, 등 뒤는 ×1.5
    ring: { windup: 0.85, speed: 330, band: 16, maxR: 700, damage: 28 },                    // 원형 충격파(페이즈 2만, 회피로 통과)
  },
};

// ---------------- 스킬 부품 (모양 × 성질) ----------------
// 모양이 움직임, 성질이 색과 추가 효과를 정한다. 나중에 8×8로 늘릴 예정.
const SHAPES = {
  bolt:  { name: '탄',    cd: 2.5, dmg: 24 , desc: '가까운 적에게 한 발 쏜다' },   // 가까운 적에게 한 발
  fan:   { name: '부채',  cd: 4.0, dmg: 14 , desc: '세 갈래로 퍼진다' },   // 세 갈래
  nova:  { name: '파동',  cd: 5.0, dmg: 26, r: 110 , desc: '내 주위를 둥글게 친다' },   // 내 주위 원형
  lance: { name: '찌르기', cd: 4.0, dmg: 30, dist: 150 , desc: '앞으로 돌진하며 벤다' },  // 앞으로 돌진하며 벰
  cleave: { name: '베기',   cd: 2.5, dmg: 22, range: 95 , desc: '앞을 넓게 벤다' },  // 기사: 앞을 넓게 벰
  spin:  { name: '회전베기', cd: 5.0, dmg: 26, r: 100 , desc: '제자리에서 한 바퀴 벤다' },   // 기사: 제자리 한 바퀴
  dagger: { name: '투척',   cd: 2.0, dmg: 12 , desc: '빠른 단검 두 개를 던진다' },             // 도적: 빠른 단검 두 개
  // 소환사 모양 = "무엇을 불러내나". 공격은 전부 불려 나온 존재가 한다. 성질을 붙이면 '화염 정령', '냉기 골렘 주먹'처럼 된다.
  sprite: { name: '정령 부르기', cd: 6.0, dmg: 9 , desc: '정령 하나와 계약한다. 곁을 맴돌며 멀리서 쏜다(죽을 때까지 남음)' },           // 작은 정령이 곁에 나와 3발 쏘고 사라짐
  fist:   { name: '골렘 주먹', cd: 5.0, dmg: 28, r: 70 , desc: '골렘에게 명령: 적 발밑에서 주먹이 솟고 골렘 체력 30% 회복(쓰러져 있으면 바로 일어남)' },  // 적 발밑에서 골렘 주먹이 솟구침(0.35초 뒤)
  charge: { name: '짐승 정령', cd: 7.0, dmg: 22 , desc: '짐승 정령이 앞으로 꿰뚫고 달려 나간 뒤 그대로 남아 물어뜯는다(죽을 때까지 남음)' },          // 짐승 모양 정령이 앞으로 꿰뚫고 달려감
};
const ELEMENTS = {
  none:  { name: '', color: '#c9cfdc', desc: '' },   // 마법사가 아닌 직업: 성질 없음
  fire:  { name: '화염', color: '#ff7a3a', desc: '2초 동안 불탄다' },
  ice:   { name: '냉기', color: '#7fd4ff', desc: '2초 동안 느려진다' },
  bolt:  { name: '번개', color: '#ffe45a', desc: '옆 적에게 튄다' },
  wind:  { name: '바람', color: '#9cf0b8', desc: '멀리 밀어낸다' },
  // 1차 전직 속성(직업마다 하나 고정, 유저가 고르지 않는다)
  holy:   { name: '성광', color: '#fff0a8', desc: '맞히면 체력 1 회복' },
  dark:   { name: '암흑', color: '#8a6cff', desc: '맞은 적 옆으로 어둠이 번진다(40%)' },
  blood:  { name: '피',   color: '#d8323c', desc: '' },
  earth:  { name: '대지', color: '#b08a58', desc: '' },
  curse:  { name: '저주', color: '#b45cff', desc: '3초 동안 받는 피해 +25%' },
  shadow: { name: '그림자', color: '#6a7088', desc: '' },
  poison: { name: '맹독', color: '#8ae04a', desc: '3초 동안 독이 퍼진다' },
  flash:  { name: '섬광', color: '#f4f8ff', desc: '' },
  nature: { name: '자연', color: '#6ccf7a', desc: '' },
  wild:   { name: '야성', color: '#e09a50', desc: '' },
  death:  { name: '죽음', color: '#a0b4a8', desc: '' },
  plague: { name: '역병', color: '#9ab84a', desc: '3초 동안 독이 퍼진다' },
};
const SKILL_CFG = { burnTick: 0.5, burnDmg: 4, burnTime: 2, slowTime: 2, slowMul: 0.5, chainRange: 170, chainMul: 0.6, windKnock: 3,
  ultMul: 3, ultGap: 0.35, linkGap: 0.35, linkCd: 0.6, fuseMul: 0.55, fuseMax: 4 };   // 합체: ②는 닿은 곳에서 위력 ×0.55로 터짐   // 연결 스킬: 두 번째는 0.35초 뒤, 쿨은 첫 쿨 + 두 번째 쿨×0.6   // 궁극기: 앞 두 스킬의 모양을 순서대로, 세 스킬의 성질을 모두 더해 위력 ×3
// 장착 스킬 3개와 궁극기는 따로. 궁극기는 기초 스킬 3개를 재료로 따로 만든다(장착 스킬과 무관)
// 직업마다 스킬 구성을 따로 저장(직업에 맞는 것만 쓸 수 있으므로)
// 내 스킬 구성 (브라우저에 저장)
let LOADOUTS = (() => { try { const v = JSON.parse(localStorage.getItem('combat_loadout_v2')); if (v && typeof v === 'object') return v; } catch (e) {} return {}; })();
let LOADOUT = null;   // 지금 직업의 구성 (useJobLoadout으로 바뀜)
function saveLoadout() { try { localStorage.setItem('combat_loadout_v2', JSON.stringify(LOADOUTS)); } catch (e) {} }

// ---------------- 직업 (직업 사원) ----------------
// 직업 = 표 한 줄: 기본 공격, 패시브, 모양 3개, 고유 스킬 3개, 단련.
// 직업마다 쓸 수 있는 모양 3개(숙련 Lv1/3/7에 열림). 성질은 직업마다 Lv1 화염, Lv2 냉기, Lv4 번개, Lv6 바람.
// 직업 고유 스킬도 그 직업일 때만. 기사가 마법을 쓰는 식의 어색함을 막는다(개연성).
const ELEM_LV = { fire: 1, ice: 3, bolt: 7, wind: 12 };
// v10 성장 속도: 최고 Lv30. 표(JOBS·SUBS)의 열쇠 1/3/5/7/10/15는 '몇 번째 것'이라는 이름표로만 쓰고, 실제로 열리는 레벨은 여기서 정한다(2~3레벨마다 하나씩)
const LVS = { shape: { 1: 1, 3: 5, 7: 14 }, skill: { 1: 1, 5: 8, 10: 23 }, train: { 10: 17, 15: 26 }, sub: 10 };
// skills: 숙련 Lv1/5/10에 얻는 직업 고유 동작 스킬(act). 성질은 공방에서 따로 골라 붙인다. 얻은 스킬은 다른 직업에서도 장착·궁극기 재료로 사용 가능(궁극기면 크게 발동).
// train: Lv10 단련 갈림길(둘 중 하나, 언제든 바꿀 수 있음). Lv5는 1차 전직(SUBS), Lv15는 TRAIN15.
const JOBS = {
  knight:   { name: '기사',   fam: '전사', color: '#e0b060', atkDesc: '넓게 베기',
              attack: { kind: 'melee', range: 64, arc: 1.4, dmg: 12, cd: 0.32 },
              passive: '저스트 회피 판정 +0.05초', shapes: { 1: 'cleave', 3: 'lance', 7: 'spin' },
              skills: { 1: { name: '방패 막기', act: 'guard', cd: 4, desc: '0.6초 정면을 막고, 막자마자 반격한다(저스트 효과)' },
                        5: { name: '도약 내려찍기', act: 'leap', cd: 6, desc: '가까운 적에게 뛰어올라 내려찍는다(공중 무적)' },
                        10: { name: '반격 자세', act: 'stance', cd: 16, desc: '4초 동안 모든 공격을 막고 자동으로 반격한다' } },
              train: { 10: [{ id: 'a', name: '수호', desc: '최대 체력 +30' }, { id: 'b', name: '궁극', desc: '저스트 때 궁극기 -30초' }] } },
  mage:     { name: '마법사', fam: '마법', color: '#a596ff', atkDesc: '마력탄 쏘기(멀리서 안전, 약함)',
              attack: { kind: 'ranged', dmg: 9, cd: 0.4, speed: 540 },
              passive: '스킬 쿨타임 -20%', shapes: { 1: 'bolt', 3: 'fan', 7: 'nova' },
              skills: { 1: { name: '순간이동', act: 'blink', cd: 3.5, desc: '짧게 순간이동하고, 떠난 자리가 작게 터진다' },
                        5: { name: '지연 폭발', act: 'rune', cd: 5, desc: '적 발밑에 마법진을 깔고, 1초 뒤 크게 터진다' },
                        10: { name: '유성우', act: 'meteor', cd: 12, desc: '적 셋에게 차례로 유성이 떨어진다' } },
              train: { 10: [{ id: 'a', name: '시전', desc: '궁극기 시전 0.4초' }, { id: 'b', name: '연발', desc: '마력탄 2발' }] } },
  rogue:    { name: '도적',   fam: '기동', color: '#7fe0a0', atkDesc: '빠른 찌르기, 25% 치명타(×2)',
              attack: { kind: 'melee', range: 52, arc: 1.1, dmg: 8, cd: 0.2, crit: 0.25 },
              passive: '회피 스태미너 4칸', shapes: { 1: 'dagger', 3: 'lance', 7: 'fan' },
              skills: { 1: { name: '연막', act: 'smoke', cd: 8, desc: '2.5초 숨는다(적이 놓친다). 숨은 채 첫 공격 ×3' },
                        5: { name: '표창', act: 'knives', cd: 3, desc: '꿰뚫는 표창 세 개를 던진다' },
                        10: { name: '그림자 분신', act: 'clone', cd: 14, desc: '5초 동안 분신이 내 기본 공격을 따라 한다' } },
              train: { 10: [{ id: 'a', name: '잔상', desc: '회피 무적 +50%' }, { id: 'b', name: '연격', desc: '공격 속도 +30%' }] } },
  // 소환사 = 정령술사. v8.4: 싸움은 거의 소환수가 한다. 골렘(늘 곁에, 탱)+계약 소환수(정령·짐승 정령, 기본 2자리).
  // 본인은 아주 약한 표식 화살로 '어느 적을 칠지'만 정한다. 소환수는 멀어지거나 벽에 막히면 소환사 곁으로 순간이동.
  // 균형: 소환수를 모두 채웠을 때 화력 ≈ 기사 기본 공격 수준. 소환수는 맞으면 죽고 다시 불러야 한다. 체력 85%, 골렘은 보스를 끌지 못함.
  summoner: { name: '소환사', fam: '소환', color: '#ff9ad0', atkDesc: '표식 화살(아주 약함): 맞힌 적을 모든 소환수가 노리고, 소환수 피해 +30%',
              attack: { kind: 'command', dmg: 3, cd: 0.45, speed: 480 }, hpMul: 0.85,
              passive: '수호수가 늘 함께한다(전직 전엔 골렘, 전직하면 바뀐다). 계약 칸 Lv1 1 · Lv10 2 · Lv20 3 · 별칭 4 · 진명 5. 소환수는 멀어지면 곁으로 순간이동한다', shapes: { 1: 'sprite', 3: 'fist', 7: 'charge' },
              skills: { 1: { name: '골렘 도발', act: 'taunt', cd: 10, desc: '4초 동안 주변 적이 골렘만 노린다. 골렘이 받는 피해 절반' },
                        5: { name: '골렘 거대화', act: 'golemUp', cd: 14, desc: '골렘을 살리고 8초 동안 키운다. 위력 2배' },
                        10: { name: '정령왕', act: 'king', cd: 20, desc: '8초 동안 정령왕이 나와 표식 붙은 적 자리를 크게 터뜨린다' } },
              train: { 10: [{ id: 'a', name: '군세', desc: '계약 칸 +1(넓게)' }, { id: 'b', name: '바위', desc: '수호수 체력 +50%, 위력 +50%(깊게)' }],
                       15: [{ id: 'a', name: '군세 Ⅱ', desc: '계약 칸 +1(넓게)' }, { id: 'b', name: '큰 계약', desc: '섞인 소환수 위력 +40%(깊게)' }] } },
};
// v8.5 소환수 수치(summon.js). 무적 봇으로 1단계 보스 30초 피해를 재서 맞춤(다른 직업 ≈ 410~650).
// 소환사는 구르는 동안에도 소환수가 싸우는 대신, 소환수가 죽으면 다시 불러야 하고 본인은 거의 못 친다.
const SUMMON = { markTime: 4, markMul: 1.3, rockMul: 1.5, fistHeal: 0.3, bigPact: 1.4, taunt: 260,
  engage: 330, tpDist: 440, tpMargin: 24, stuckDist: 220, volley: 0.7, tpCd: 2.5,   // 소환사 곁 330 안의 적만 쫓는다. 화면 밖(가장자리+tpMargin)으로 나가거나 싸움 없이 막히면 순간이동(소환수마다 2.5초 쿨). volley=정령 부르기 때 세 발 위력
  bossTaken: 0.35,   // 보스방에선 소환수가 받는 피해 절반(보스 광역기에 금방 녹지 않게)
  raiseLife: 60, legionMul: 0.45, twinBack: 8, namedBack: 10, namedMul: 1.6,   // 망자 군단: 60초, 계약 칸과 따로(2 + 칸×2)
  hapsinT: 10, hapsinPer: 0.22, marchT: 6,   // 궁극기 합신(곁 소환수 하나당 +22%) / 장송 행진
  // 수호수: 칸을 쓰지 않고 늘 곁에. Lv1~4 골렘, Lv5 전직하면 바뀐다
  guardOf: { elemnt: 'treant', golemer: 'fortress', tamer: 'stag', necro: 'wraith' },
  guard: {
    golem:    { name: '골렘', short: '골렘', hp: 120, dmg: 5, cd: 1.1, speed: 80, walk: 140, R: 18, respawn: 8, spCd: 99, fist: '골렘 주먹', fistDesc: '골렘에게 명령: 적 발밑에서 주먹이 솟고 골렘 체력 30% 회복(쓰러져 있으면 바로 일어남)' },
    treant:   { name: '고목 정령', short: '고목', hp: 150, dmg: 4, cd: 1.2, speed: 62, walk: 130, R: 20, respawn: 8, spCd: 4, rootR: 90, rootT: 1.6, rootDmg: 6, healR: 130, heal: 3,
                fist: '뿌리 일격', fistDesc: '고목 정령에게 명령: 표적 둘레를 뿌리로 묶고 땅에서 주먹이 솟는다. 고목 체력 30% 회복' },
    fortress: { name: '성채 골렘', short: '성채', hp: 210, dmg: 6, cd: 1.35, speed: 60, walk: 125, R: 25, respawn: 9, spCd: 3, rockRange: 320, rockR: 55, rockDmg: 12,
                fist: '성채의 돌', fistDesc: '성채 골렘에게 명령: 어깨의 큰 돌을 표적에게 던진다. 성채 체력 30% 회복' },
    stag:     { name: '뿔 달린 짐승왕', short: '짐승왕', hp: 120, dmg: 4, cd: 0.9, speed: 160, walk: 170, R: 18, respawn: 8, spCd: 5, dashT: 0.32, dashSpeed: 560, dashDmg: 8, roarCd: 10, roarT: 2,
                fist: '짐승왕의 돌진', fistDesc: '짐승왕에게 명령: 표적에게 뿔로 돌진하고 포효해 짐승 정령을 빠르게 한다. 짐승왕 체력 30% 회복' },
    wraith:   { name: '망령기사', short: '망령기사', hp: 130, dmg: 7, cd: 1.3, speed: 95, walk: 150, R: 18, reach: 22, arc: 2.2, respawn: 5, spCd: 99, execDmg: 34,
                fist: '처형', fistDesc: '망령기사에게 명령: 표식 찍힌 적 곁으로 건너가 대검을 내려친다. 2초 안에 쓰러지면 반드시 일어난다' } },
  // 계약 소환수(칸 1). 해골은 쓰러진 적에서 일어나 20초 싸운다(네크로맨서)
  kinds: {
    wisp:       { hp: 40, dmg: 3, cd: 0.8, range: 360, speed: 260, R: 8, hover: true },
    beast:      { hp: 60, dmg: 3.2, cd: 0.7, speed: 230, R: 11 },
    soul:       { hp: 36, dmg: 3.2, cd: 0.8, range: 360, speed: 240, R: 8, hover: true, undead: true },
    skel:       { hp: 55, dmg: 3.6, cd: 0.85, speed: 150, R: 11, reach: 16, undead: true },
    skelArcher: { hp: 34, dmg: 3.2, cd: 1.1, range: 340, speed: 150, R: 10, undead: true },
    skelBrute:  { hp: 95, dmg: 6.5, cd: 1.4, speed: 95, R: 15, reach: 6, undead: true },
    wraith2:    { hp: 110, dmg: 4.5, cd: 1.3, speed: 95, R: 16, reach: 18, undead: true, cost: 0 },
    // 섞인 소환수(2칸): 공방에서 소환 기술 둘을 이으면
    bigwisp:    { hp: 70, dmg: 9, cd: 1.4, range: 430, speed: 220, R: 11, hover: true, cost: 2, beam: true },
    alpha:      { hp: 120, dmg: 6, cd: 0.8, speed: 220, R: 14, cost: 2 },
    griffin:    { hp: 80, dmg: 4.5, cd: 0.8, range: 320, speed: 250, R: 12, hover: true, cost: 2, spCd: 3, dashDmg: 10 },
    ward:       { hp: 140, dmg: 0, cd: 0.9, speed: 260, R: 11, cost: 2 },
    boar:       { hp: 150, dmg: 6, cd: 1.0, speed: 170, R: 15, cost: 2, spCd: 4, dashDmg: 12 },
    twin:       { hp: 140, dmg: 6, cd: 1.1, speed: 90, R: 17, cost: 2 } } };
// 1차 전직(2단): Lv5에 계열마다 넷 중 하나. 한 번 고르면 바꿀 수 없다. 속성은 직업마다 고정(모든 스킬에 붙음).
// 섞인 직업(3단, 전직서)·별칭(4단)·진명(5단)은 아직.
const SUBS = {
  knight: [
    { id: 'paladin',  name: '성기사',   el: 'holy',  desc: '맞히면 체력 1 회복' },
    { id: 'darkknt',  name: '흑기사',   el: 'dark',  desc: '맞은 적 옆으로 어둠이 번진다(40%)' },
    { id: 'berserk',  name: '광전사',   el: 'blood', desc: '잃은 체력만큼 위력이 오른다(최대 +50%)' },
    { id: 'guardian', name: '수호기사', el: 'earth', desc: '받는 피해 -25%' } ],
  mage: [
    { id: 'pyro',     name: '화염술사', el: 'fire',  desc: '모든 마법이 불태운다' },
    { id: 'cryo',     name: '빙결술사', el: 'ice',   desc: '모든 마법이 느리게 한다' },
    { id: 'storm',    name: '뇌전술사', el: 'bolt',  desc: '모든 마법이 옆 적에게 튄다' },
    { id: 'warlock',  name: '흑마법사', el: 'curse', desc: '맞은 적은 3초 동안 받는 피해 +25%' } ],
  rogue: [
    { id: 'assassin', name: '암살자',   el: 'shadow', desc: '회피한 뒤 1초 동안 위력 ×1.6' },
    { id: 'poisoner', name: '독술사',   el: 'poison', desc: '맞은 적에게 3초 독' },
    { id: 'hunter',   name: '사냥꾼',   el: 'wind',   desc: '맞은 적을 멀리 밀어낸다' },
    { id: 'blade',    name: '검무사',   el: 'flash',  desc: '공격 속도 +25%, 치명타 +15%' } ],
  summoner: [
    { id: 'elemnt',   name: '정령술사', el: 'nature', desc: '골렘이 고목 정령이 된다: 뿌리로 적을 묶고, 곁의 소환수를 아물게 한다' },
    { id: 'golemer',  name: '골렘술사', el: 'earth',  desc: '골렘이 성채 골렘이 된다: 크고 단단하며, 어깨의 돌을 던진다' },
    { id: 'tamer',    name: '야수조련사', el: 'wild', desc: '골렘이 뿔 달린 짐승왕이 된다: 뿔로 돌진하고, 포효로 짐승 정령을 빠르게 한다' },
    { id: 'necro',    name: '네크로맨서', el: 'death', desc: '망자의 군주. 골렘이 망령기사가 되고, 쓰러진 적이 빈 칸만큼 해골로 일어나 20초 싸운다. 정령 대신 혼불·해골 창병을 부른다' } ],
};
// 섞인 직업(3단): 2단 직업 + "○○의 전직서"(보스가 떨군다). 두 2단 직업의 효과를 모두 갖고, 속성은 새것. Lv10부터. 한 번 섞으면 끝.
// [2단, 2단, 3단 이름, 속성, 4단 별칭 앞부분, 별칭에 필요한 보스 번호(그 보스의 이름 조각)]
const MIXES = [
  ['paladin', 'pyro', '심판관', 'holy', '새벽을 선고하는', 9], ['paladin', 'hunter', '빛의 사수', 'holy', '꺼진 별을 쏘는', 9], ['darkknt', 'necro', '사령기사', 'death', '무덤을 이끄는', 2],
  ['darkknt', 'storm', '마검사', 'bolt', '벼락을 벼린', 4], ['berserk', 'warlock', '혈마도사', 'blood', '붉은 달을 부르는', 5], ['berserk', 'tamer', '야만전사', 'wild', '사슬을 끊은', 1],
  ['guardian', 'golemer', '거인기사', 'earth', '성채를 짊어진', 4], ['guardian', 'cryo', '빙벽기사', 'ice', '겨울을 맹세한', 3], ['pyro', 'poisoner', '연금술사', 'fire', '업화를 빚는', 6],
  ['cryo', 'assassin', '서리살수', 'ice', '숨결을 얼리는', 3], ['storm', 'hunter', '폭풍술사', 'wind', '하늘을 찢는', 8], ['warlock', 'assassin', '암흑신도', 'dark', '심연에 기도하는', 5],
  ['necro', 'poisoner', '역병의사', 'plague', '죽음을 처방하는', 2], ['blade', 'elemnt', '정령검사', 'nature', '숲의 분노를 휘두르는', 8] ];
// v11.7 전직할수록 기술이 넓어진다: [처음, 1차 전직, 섞기, 이명, 진명]. 넓은 범위는 마법사의 특징. 여기에 무기의 '울림' 룬이 곱해진다
const AREA = { mage: [1, 1.2, 1.5, 1.9, 2.4], other: [1, 1.1, 1.25, 1.4, 1.6] };
// v13.6 보스 체력: 내가 진화한 단계(처음·전직·섞기·별칭·진명)만큼 보스도 버틴다
const BOSS_GROW = [1, 1.1, 1.5, 2.5, 3.8];
const MIX_CFG = { lv: 20, skillMul: 1.15 };
// 4단 별칭: 섞인 직업 + Lv15 + 그 보스의 이름 조각 → 궁극기 위력 +30%. 5단 진명: 별칭 앞부분을 유저가 짓는다(한 번) → 스킬 위력 +10%
// 진화급: 단계마다 능력치가 통째로 오른다(곱). 4단은 섞인 직업마다 각성 패시브 하나, 5단은 '이름을 지킨다'(죽음을 한 번 버팀)
const NAME_CFG = { aliasLv: 30, maxLen: 14,
  tier4: { hp: 1.3, atk: 1.3, skill: 1.25, ult: 1.4, cd: 0.9, move: 1.05 },
  tier5: { hp: 1.2, atk: 1.2, skill: 1.2, ult: 1.3, cd: 0.9, move: 1.03 },
  rebornHp: 0.3 };
// 4단 각성 패시브(섞인 직업 이름으로)
const AWAKEN = {
  killBurst: { desc: '적이 쓰러지면 그 자리가 속성으로 크게 터진다', r: 90, dmg: 18 },
  killHeal:  { desc: '적이 쓰러질 때마다 체력 8 회복', heal: 8 },
  justBurst: { desc: '저스트 회피 때 주변이 속성으로 터진다', r: 110, dmg: 22 },
  justUlt:   { desc: '저스트 회피 때 궁극기 쿨 추가 -15초', cut: 15 },
  justHeal:  { desc: '저스트 회피 때 체력 10 회복', heal: 10 },
  lowArmor:  { desc: '체력 30% 이하일 때 받는 피해 -40%', at: 0.3, mul: 0.6 },
  stam:      { desc: '회피 칸 +1, 회피 무적 +30%', iframe: 1.3 } };
const AWAKEN_OF = { 심판관: 'killBurst', '빛의 사수': 'justUlt', 사령기사: 'killHeal', 마검사: 'justBurst', 혈마도사: 'killHeal', 야만전사: 'lowArmor', 거인기사: 'justHeal',
  빙벽기사: 'lowArmor', 연금술사: 'killBurst', 서리살수: 'stam', 폭풍술사: 'justBurst', 암흑신도: 'justUlt', 역병의사: 'killBurst', 정령검사: 'stam' };
const BOSSES = { 1: { name: '녹슨 파수꾼', words: ['이름을 묻는', '녹슨 방패를 깬'] }, 2: { name: '이름을 닦는 자', words: ['묘비를 닦는', '무덤을 깨운'] },
  3: { name: '물밑의 종지기', words: ['종을 멈춘', '물밑에서 돌아온'] }, 4: { name: '맹세를 잃은 기사', words: ['맹세를 되찾은', '부러진 성채의'] },
  5: { name: '속삭이는 사제', words: ['침묵을 깬', '혀를 되찾은'] }, 6: { name: '불꽃을 삼킨 대장장이', words: ['불꽃을 삼킨', '쇠를 벼리는'] },
  7: { name: '선왕의 그림자', words: ['그림자를 밟는', '선왕을 뒤따른'] }, 8: { name: '거울 속의 왕비', words: ['거울을 깬', '숨은 이름을 찾은'] },
  9: { name: '빛을 먹는 자', words: ['빛을 먹은', '눈먼 심연의'] }, 10: { name: '밤을 삼킨 왕', words: ['밤을 이어받은', '왕관을 벗긴'] } };
const subName = id => { for (const j in SUBS) for (const o of SUBS[j]) if (o.id === id) return o.name; return id; };
const SUB_CFG = { holyHeal: 1, darkR: 70, darkMul: 0.4, bloodMax: 0.5, earthTaken: 0.75, curseTime: 3, curseMul: 1.25,
  shadowTime: 1, shadowMul: 1.6, poisonTime: 3, poisonDmg: 4, bladeCd: 0.75, bladeCrit: 0.15, necroLife: 6 };
const TRAIN15 = [{ id: 'a', name: '불굴', desc: '최대 체력 +40' }, { id: 'b', name: '숙달', desc: '쿨타임 -15%' }];
const JOB_CFG = { maxLv: 30, xpPer: lv => Math.round(90 + 9 * Math.pow(lv, 1.5)), stageXp: n => 1 + 0.25 * (n - 1), hpPer: 2, powPer: 0.015,   // 레벨마다 체력 +2, 위력 +1.5%
  killXp: { charger: 8, shooter: 8, corpse: 8, eye: 6, furnace: 10, shield: 12, brute: 18, boss: 80 } };
let PROG = (() => { try { const v = JSON.parse(localStorage.getItem('combat_prog_v2')); if (v && v.xp) { v.train = v.train || {};
  for (const j in v.train) { const t = v.train[j]; if (!(SUBS[j] || []).some(o => o.id === t[5])) delete t[5]; for (const l of [10, 15]) if (t[l] === 'c') delete t[l]; }   // 옛 저장(단련 a/b·옛 전직 c) 정리
  return v; } } catch (e) {} return { job: null, xp: {}, train: {} }; })();
PROG.mats = PROG.mats || {}; if (PROG.mats.iron) { PROG.mats.coin = (PROG.mats.coin || 0) + PROG.mats.iron * 8; delete PROG.mats.iron; }   // v12.6 쇳조각 → 빛바랜 은화(한 조각 = 8닢)
 PROG.relics = PROG.relics || []; PROG.flaskLv = PROG.flaskLv || 0; PROG.scrolls = PROG.scrolls || []; PROG.chests = PROG.chests || []; PROG.lit = PROG.lit || []; PROG.flask = PROG.flask || 0; PROG.mix = PROG.mix || {}; PROG.frags = PROG.frags || []; PROG.alias = PROG.alias || {}; PROG.trueName = PROG.trueName || {};   // 가진 전직서(2단 직업 id), 직업별 섞은 상대   // 처음엔 직업 없음 → 시작할 때 고름
if (!PROG.v10) {   // v10 레벨 곡선이 바뀜: 예전 레벨에서 열어 둔 것을 잃지 않게 새 레벨로 옮긴다
  const MAP = [0, 1, 3, 5, 8, 10, 12, 14, 17, 20, 23, 24, 26, 27, 28, 30];
  for (const j in PROG.xp) { let xp = PROG.xp[j] || 0, lv = 1; while (lv < 15 && xp >= 25 * lv) { xp -= 25 * lv; lv++; } let n = 0; for (let l = 1; l < MAP[lv]; l++) n += JOB_CFG.xpPer(l); PROG.xp[j] = n; }
  PROG.v10 = true; }
function saveProg() { try { localStorage.setItem('combat_prog_v2', JSON.stringify(PROG)); } catch (e) {} }

// 설정(소리·절전) — 일시정지 창에서 바꾼다
let PREF = (() => { try { return Object.assign({ sound: true, vol: 2, music: 2, low: false, btn: 0.9 }, JSON.parse(localStorage.getItem('combat_pref_v1')) || {}); } catch (e) { return { sound: true, vol: 2, music: 2, low: false, btn: 0.9 }; } })();
function savePref() { try { localStorage.setItem('combat_pref_v1', JSON.stringify(PREF)); } catch (e) {} }
const potMax = () => CFG.potion.max + (PROG.flask || 0);   // 숨은 상자의 약병 조각으로 늘어난다

// v6.2: 몹이 떨군 것 — 빛바랜 은화(상점에서 쓴다)와 유물(지니기만 해도 드는 작은 힘)
const RELICS = {
  // 공용(몹이 떨군다)
  ring:   { name: '녹슨 고리', desc: '파수꾼의 사슬에서 떨어져 나온 고리. 쥐고 있으면 몸이 조금 무거워지고, 조금 단단해진다.', eff: '최대 체력 +10' },
  button: { name: '갑옷 단추', desc: '누군가의 갑옷에서 뜯겨 나온 청동 단추. 숨이 조금 덜 가쁘다.', eff: '스태미너 회복 +10%' },
  cloth:  { name: '잿빛 천 조각', desc: '잿가루가 밴 낡은 천. 이름이 수놓여 있었지만 실이 다 풀렸다.', eff: '받는 피해 -6%' },
  tooth:  { name: '굶주린 이빨', desc: '동굴 짐승의 이빨. 아직 무언가를 씹고 싶어 한다.', eff: '적을 쓰러뜨리면 체력 +3' },
  wick:   { name: '꺼진 심지', desc: '불이 꺼진 지 오래인데도 손끝이 따뜻하다. 칼끝을 피할 때 잠깐 타오른다.', eff: '저스트 회피하면 체력 +4' },
  bead:   { name: '피 묻은 구슬', desc: '목걸이에서 빠진 붉은 구슬. 피를 흘릴수록 무겁게 빛난다.', eff: '체력이 절반 이하일 때 주는 피해 +10%' },
  candle: { name: '눈 먼 양초', desc: '심지가 안쪽으로 타들어 간 초. 빛은 없는데 발밑이 가볍다.', eff: '이동 속도 +4%' },
  coin:   { name: '뚫린 동전', desc: '가운데 얼굴을 누가 파냈다. 떨어뜨리면 늘 무언가가 묻힌 쪽으로 구른다.', eff: '장비를 찾을 확률 +25%' },
  nail:   { name: '관 못', desc: '안쪽에서 밀려 나온 못. 끝이 아직 날카롭다.', eff: '기본 공격 치명타 +4%' },
  flint:  { name: '젖은 부싯돌', desc: '물에 잠겨도 꺼지지 않은 돌. 큰 불일수록 잘 붙는다.', eff: '궁극기 위력 +8%' },
  bandage:{ name: '마른 붕대', desc: '감긴 모양 그대로 굳은 천. 누군가를 끝까지 살리려 했다.', eff: '회복약 회복 +8' },
  // 직업의 것(자기 길의 것만 떨어진다)
  plume:  { job: 'knight', name: '꺾인 투구 깃', desc: '무릎 꿇지 않은 기사의 깃. 꺾였지만 떨어지지 않았다.', eff: '최대 체력 +15' },
  lens:   { job: 'mage', name: '금 간 외알 안경', desc: '금 간 틈으로 보면 마법진이 한 겹 더 보인다.', eff: '기술 범위 +8%' },
  string: { job: 'rogue', name: '끊어진 활시위', desc: '마지막 한 발을 쏘고 끊어졌다. 그 한 발은 빗나가지 않았다.', eff: '기본 공격 치명타 +6%' },
  collar: { job: 'summoner', name: '빈 목줄', desc: '묶였던 것은 사라졌는데, 당기면 아직 무언가가 따라온다.', eff: '소환수 위력 +10%' },
  grip:   { job: 'knight', name: '금 간 방패 손잡이', desc: '방패는 사라지고 손잡이만 남았다. 쥐면 막아야 할 때를 몸이 먼저 안다.', eff: '저스트 회피 판정 +0.03초' },
  tallow: { job: 'mage', name: '그을린 촛농', desc: '누군가 밤새 주문을 외던 초의 마지막 방울. 굳었는데도 일렁인다.', eff: '기술 쿨타임 -6%' },
  sheath: { job: 'rogue', name: '닳은 칼집', desc: '칼보다 먼저 닳은 칼집. 굴러서 빠져나온 직후가 가장 날카롭다.', eff: '구른 직후 1초 동안 주는 피해 +12%' },
  moss:   { job: 'summoner', name: '이끼 낀 계약석', desc: '이끼가 계약의 글자를 덮었지만, 골렘은 아직 이 돌을 기억한다.', eff: '골렘이 쓰러지면 더 빨리 돌아온다(-2초)' },
  // 보스 보상(처음 쓰러뜨릴 때)
  visor:  { boss: 1, name: '녹슨 면갑', desc: '이름을 묻던 갑옷의 얼굴. 안쪽에 아무 이름도 새겨져 있지 않다. 쓰면 큰 것 앞에서 덜 움츠러든다.', eff: '보스에게 받는 피해 -10%' },
  chisel: { boss: 2, name: '묘비 끌', desc: '이름을 새기다 말고, 이름을 깎는 데 쓰였다.', eff: '체력이 30% 아래인 적에게 피해 +15%' },
  clapper:{ boss: 3, name: '종의 혀', desc: '종에서 떼어 낸 추. 흔들어도 소리가 없고, 몸만 먼저 움직인다.', eff: '저스트 회피하면 기술 쿨타임 -0.6초' },
  oath:   { boss: 4, name: '맹세의 매듭', desc: '칼자루에 묶여 있던 끈. 쓰러지기 직전에 가장 단단히 조인다.', eff: '체력이 30% 아래일 때 받는 피해 -15%' },
  ink:    { boss: 5, name: '굳은 먹', desc: '말하지 못한 것을 적던 먹. 뚜껑이 안에서 잠겨 있다.', eff: '기술 쿨타임 -5%' },
  cinder: { boss: 6, name: '식지 않는 쇳물', desc: '왕관을 붓고 남은 한 줌. 불붙은 것을 알아본다.', eff: '불타는 적에게 피해 +12%' },
  doll:   { boss: 7, name: '아이의 목각 인형', desc: '그림자가 망토 안에 숨기고 있었다. 얼굴이 닳도록 쥔 자국이 있다.', eff: '최대 체력 +20' },
  shard:  { boss: 8, name: '늦은 거울 조각', desc: '반 박자 늦게 비친다. 그래서 반 박자 먼저 보인다.', eff: '저스트 회피 판정 +0.02초' },
  husk:   { boss: 9, name: '빈 껍질', desc: '이름을 다 먹고 남은 것. 귀에 대면 아직 씹는 소리가 난다.', eff: '적을 쓰러뜨리면 체력 +2' },
  crown:  { boss: 10, name: '왕관 조각', desc: '왕이 내려놓은 밤의 무게. 머리에 쓰지 않아도 무겁다.', eff: '모든 피해 +8%' },
};
const JOB_NAME = { knight: '기사', mage: '마법사', rogue: '도적', summoner: '소환사' };
const hasRelic = id => (PROG.relics || []).includes(id) && (!RELICS[id].job || RELICS[id].job === PROG.job);   // 다른 길의 유물은 지녀도 힘이 없다
const relicHp = () => (hasRelic('ring') ? 10 : 0) + (hasRelic('plume') ? 15 : 0) + (hasRelic('doll') ? 20 : 0), relicRegen = () => (hasRelic('button') ? 1.1 : 1) * (1 + gearRune('breath') / 100);
const relicTaken = () => uqTaken() * (hasRelic('cloth') ? 0.94 : 1) * (hasRelic('oath') && S && S.p.hp <= S.p.maxHp * 0.3 ? 0.85 : 1) * (hasRelic('visor') && S && S.enemies && S.enemies.some(e => e.kind === 'boss') ? 0.9 : 1);
const foeMul = e => { const q = e.hp / e.maxHp; return (e.kind === 'boss' ? 1 + gearRune('giant') / 100 : 1) * (q < 0.5 ? 1 + gearRune('cruel') / 100 : 1) * (q < 0.3 && hasRelic('chisel') ? 1.15 : 1) * (e.onFire > 0 && hasRelic('cinder') ? 1.12 : 1) * uqFoe(e); };   // v11.9 맞는 적에 따라
const gearFind = () => 1 + gearRune('luck') / 100 + (hasRelic('coin') ? 0.25 : 0);
const relicDmg = () => uqDmg() * (hasRelic('crown') ? 1.08 : 1) * (S.p.hp <= S.p.maxHp / 2 ? 1 + gearRune('stand') / 100 : 1) * (hasRelic('bead') && S.p.hp <= S.p.maxHp / 2 ? 1.1 : 1) * (hasRelic('sheath') && S.p.dodgeAge < 1 ? 1.12 : 1) * (gearHas(4) && S.p.dodgeAge < 1 ? 1.15 : 1);
const COIN = '빛바랜 은화', coins = () => PROG.mats.coin || 0, coinAdd = n => { PROG.mats.coin = coins() + n; };
// v12.7 회복약: 상점에서 더 좋은 것을 산다(PROG.flaskLv = 지금 쓰는 것). n 이름, heal 회복량, p 값(은화), c 병 속 빛깔[바깥, 안]
const POTIONS = [
  { n: '묽은 회복약', heal: 45, p: 0, c: ['#6b4a26', '#9a7440'], d: '물을 많이 탄 약. 쓰지만 상처는 아문다.' },
  { n: '탁한 회복약', heal: 55, p: 80, c: ['#84491c', '#bf7a30'], d: '바닥에 약초 찌꺼기가 가라앉아 있다. 흔들어 마신다.' },
  { n: '붉은 회복약', heal: 65, p: 160, c: ['#7c2418', '#b8482c'], d: '제대로 달인 약. 삼키면 배 속이 뜨거워진다.' },
  { n: '짙은 회복약', heal: 76, p: 280, c: ['#611420', '#a02a38'], d: '오래 졸여 피처럼 진하다. 근위대가 마시던 것이다.' },
  { n: '검붉은 회복약', heal: 88, p: 420, c: ['#3e0f1e', '#842040'], d: '무엇으로 달였는지 장수도 말하지 않는다.' },
  { n: '왕의 회복약', heal: 100, p: 600, c: ['#7a5a1e', '#d8b458'], d: '왕의 식탁에 오르던 마지막 병. 숨이 붙어 있으면 살린다.' }];
const potion = () => POTIONS[Math.min(PROG.flaskLv || 0, POTIONS.length - 1)], potionNext = () => POTIONS[(PROG.flaskLv || 0) + 1] || null;
const potHeal = () => (hasRelic('bandage') ? 8 : 0) + potion().heal;
