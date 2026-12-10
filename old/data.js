// 시험작 데이터: 직업·성장 수치·재료·저장. (art.js, game.js, screens.js가 같이 씀)
'use strict';

// ==================== 직업 ====================
// promote: Lv5 갈림길에서 "전직"을 고르면 열리는 새 직업
const JOBS = {
  knight: { name: '기사', color: '#7fa8e8', desc: '근접 검술, 튼튼하다.', melee: true,
    passive: { name: '굳건함', desc: '받는 피해 -10%' }, promote: 'spellblade' },
  mage: { name: '마법사', color: '#c58cff', desc: '원거리 마법탄.', melee: false,
    passive: { name: '빠른 영창', desc: '스킬 쿨타임 -10%' }, promote: 'elementalist' },
  spellblade: { name: '마검사', color: '#ff9fd0', desc: '검에 마력을 두른다.', melee: true, from: 'knight',
    passive: { name: '마력 검', desc: '기본 공격 피해 +25%' } },
  elementalist: { name: '원소술사', color: '#7ff0d0', desc: '원소를 다루는 마법사.', melee: false, from: 'mage',
    passive: { name: '원소 공명', desc: '스킬 위력 +15%' } },
  archer: { name: '궁수', locked: true },
  rogue: { name: '도적', locked: true },
};
const START_JOBS = ['knight', 'mage'];
// 단련 단계별 스킬 위력 보너스 (누적 아님, 해당 단계 값)
const TRAIN_BONUS = { 5: 0.10, 10: 0.20, 15: 0.35 };

// ==================== 성장 수치 ====================
const MAX_LV = 30, MAX_JOB_LV = 20, MAX_SKILL_LV = 10;
const expNeed = lv => 30 * lv * lv;                 // 다음 레벨까지
const heroMaxHp = lv => 100 + 12 * lv;
const heroAtk = lv => 10 + 2 * lv;
const jobExpNeed = jl => 20 * jl;
const masteryCap = lv => Math.floor(lv * 1.5) + 1;   // 모든 직업 숙련 Lv 합의 상한
const skillNeed = sl => 4 * sl;                     // 스킬 사용 횟수
const skillPower = sl => 1 + 0.08 * (sl - 1);
const FUSE_LV = 5, FUSE_COMMON = 3, FUSE_NATURE = 1;

// ==================== 재료 ====================
const MATS = {
  common: { name: '숲의 정수', color: '#9fe07a' },
  fire:   { name: '불씨 결정', color: '#ff8a3d' },
  ice:    { name: '서리 결정', color: '#6fd3ff' },
  shock:  { name: '번개 결정', color: '#ffe14d' },
  wind:   { name: '바람 결정', color: '#8fe8a8' },
  impact: { name: '충격 결정', color: '#c9a0ff' },
  pierce: { name: '예리한 결정', color: '#e8e2ff' },
  shard:  { name: '각성 조각', color: '#ffd36b' },
};
const BOSS_TITLE = '숲의 정복자';

// ==================== 저장 ====================
const SAVE_KEY = 'rpg_save_v2';
function freshStore() {
  return {
    hero: null,                 // { name, hair, hairColor, skin, job }
    lv: 1, exp: 0,
    jobs: {},                   // key: { lv, exp, branch5: null | 'train' | 'promote' }
    activeJob: 'knight',
    owned: ['arrow', 'fireball', 'lightning', 'icelance', 'tornado', 'dash'],
    discovered: [],
    loadout: ['dash', 'tornado', 'arrow'],
    skills: {},                 // key: { lv, exp }
    mats: { common: 0, fire: 0, ice: 0, shock: 0, wind: 0, impact: 0, pierce: 0, shard: 0 },
    titles: [], title: null,
    cleared: 0,
    settings: { shake: true, numbers: true },
  };
}
function loadStore() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (s && s.hero) return Object.assign(freshStore(), s);
  } catch (_) { /* 저장 못 쓰는 환경은 새로 */ }
  return freshStore();
}
const store = loadStore();
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(store)); } catch (_) { /* 무시 */ } }
function wipeSave() { try { localStorage.removeItem(SAVE_KEY); } catch (_) { /* 무시 */ } Object.assign(store, freshStore()); }

function skillState(key) { return store.skills[key] || (store.skills[key] = { lv: 1, exp: 0 }); }
function jobState(key) { return store.jobs[key] || (store.jobs[key] = { lv: 0, exp: 0, branch5: null }); }
function masteryUsed() { return Object.values(store.jobs).reduce((s, j) => s + j.lv, 0); }
