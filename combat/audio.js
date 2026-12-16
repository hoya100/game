// 소리 v7.4(v7.5 더 낮고 어둡게, v7.7 스킬·마법진·폭발·소환 등 동작마다 소리): 파일 없이 Web Audio로 합성하는 효과음. 다른 게임의 소리 파일은 쓰지 않고, 소울류 소리의 "성격"만 참고했다
// (묵직하고 짧은 타격, 살·쇠·돌 구분, 둔탁한 막기, 맑은 쇳소리 한 번, 낮은 종, 돌바닥 걸음, 아주 약한 동굴 바람·물방울).
// 소리만으로 정보를 주지 않는다(눈에 보이는 것에 덧붙이기만). 일시정지 창에서 끔/작게/보통/크게.
'use strict';
const SND = (() => {
  let ac = null, out = null, comp = null, verb = null, wet = null, drone = null, bed = null, white = null, brown = null;
  const last = {}, rep = {}, ends = []; let errN = 0, lastErr = ''; const cnt = {};
  const VOL = { 0: 0, 1: 0.4, 2: 0.7, 3: 1 };   // PREF.vol 단계
  const vol = () => PREF.sound ? (VOL[PREF.vol ?? 2] ?? 0.7) : 0;
  function mkNoise(sec, brownish) {
    const len = Math.ceil(ac.sampleRate * sec), b = ac.createBuffer(1, len, ac.sampleRate), d = b.getChannelData(0);
    let l = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; if (brownish) { l = (l + 0.02 * w) / 1.02; d[i] = l * 3.5; } else d[i] = w; }
    return b;
  }
  function init() {
    if (ac) return true;
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return false; }
    // 마지막 단: 압축기로 여러 소리가 겹쳐도 귀가 아프지 않게
    comp = ac.createDynamicsCompressor(); comp.threshold.value = -18; comp.knee.value = 12; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.25; comp.connect(ac.destination);
    // v7.5: 전체를 어둡게(높은 소리를 깎고 낮은 쪽을 살짝 올림)
    const dark = ac.createBiquadFilter(); dark.type = 'lowpass'; dark.frequency.value = 2600; dark.Q.value = 0.5; dark.connect(comp);
    const body = ac.createBiquadFilter(); body.type = 'lowshelf'; body.frequency.value = 160; body.gain.value = 3; body.connect(dark);
    out = ac.createGain(); out.gain.value = vol() * 0.8; out.connect(body);
    // 동굴 잔향: 앞은 짙고 뒤로 길게 꺼지는 메아리
    verb = ac.createConvolver(); const len = Math.floor(ac.sampleRate * 2.2), buf = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < len; i++) { const k = i / len; d[i] = (Math.random() * 2 - 1) * Math.pow(1 - k, 2.6) * (i < 600 ? i / 600 : 1); } }
    verb.buffer = buf; wet = ac.createGain(); wet.gain.value = 0.26; verb.connect(wet); wet.connect(out);
    white = mkNoise(2.5, false); brown = mkNoise(4, true);
    document.addEventListener('visibilitychange', () => { try { if (document.hidden) ac.suspend(); else if (PREF.sound) ac.resume(); } catch (e) {} });
    return true;
  }
  const on = () => vol() > 0 && ac && ac.state === 'running';
  const rv = (x, k = 0.06) => x * (1 + (Math.random() * 2 - 1) * k);   // 같은 소리도 매번 조금씩 다르게(반복 피로 줄이기)
  let G = 1;   // 지금 재생 중인 소리의 음량 배율(연속 재생이면 줄어듦)
  // ---- 재료 ----
  function env(node, t0, a, d, peak, w = 1) {
    const gn = ac.createGain(); peak = Math.max(0.0002, peak * G);
    gn.gain.setValueAtTime(0.0001, t0); gn.gain.exponentialRampToValueAtTime(peak, t0 + a); gn.gain.exponentialRampToValueAtTime(0.0001, t0 + a + d);
    node.connect(gn); gn.connect(out); if (w > 0) { const s = ac.createGain(); s.gain.value = w; gn.connect(s); s.connect(verb); } return gn;
  }
  function tone(type, f0, f1, dur, peak = 0.3, delay = 0, w = 1, a = 0.004) {
    const t0 = ac.currentTime + delay, o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t0); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    env(o, t0, a, dur, peak, w); o.start(t0); o.stop(t0 + a + dur + 0.05);
  }
  function noise(dur, fType, f0, f1, peak = 0.3, q = 1, delay = 0, w = 1, a = 0.003, src = white) {
    const t0 = ac.currentTime + delay, n = ac.createBufferSource(); n.buffer = src;
    const f = ac.createBiquadFilter(); f.type = fType; f.Q.value = q; f.frequency.setValueAtTime(f0, t0); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    n.connect(f); env(f, t0, a, dur, peak, w); n.start(t0, Math.random() * Math.max(0, src.duration - dur - 0.1)); n.stop(t0 + a + dur + 0.05);
  }
  // 쇠·종: 배음이 정수배가 아닌 사인파 여러 개(높은 배음일수록 빨리 꺼짐)
  function partials(f, ratios, amps, dur, peak, delay = 0, w = 1) {
    ratios.forEach((r, i) => tone('sine', f * r, 0, dur / (1 + i * 0.55), peak * (amps[i] ?? 0.3), delay, w, 0.002));
  }
  function thud(f, dur, peak, delay = 0) { tone('sine', f, f * 0.38, dur, peak, delay, 0.4, 0.002); }
  // 잔향 길이에 따라 무게를 덜거나 더하기 위한 짧은 지그재그 음량(돌 끄는 소리)
  function grind(dur, peak, delay = 0) {
    const t0 = ac.currentTime + delay, n = ac.createBufferSource(); n.buffer = brown; n.loop = true;
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 260; f.Q.value = 0.7;
    const f2 = ac.createBiquadFilter(); f2.type = 'peaking'; f2.frequency.value = 520; f2.gain.value = 8; f2.Q.value = 2;
    const gn = ac.createGain(), steps = 48, curve = new Float32Array(steps);
    for (let i = 0; i < steps; i++) { const k = i / (steps - 1); curve[i] = Math.max(0.0001, peak * G * Math.min(1, k * 6) * Math.min(1, (1 - k) * 4) * (0.55 + Math.random() * 0.45)); }
    gn.gain.setValueAtTime(0.0001, t0); gn.gain.setValueCurveAtTime(curve, t0 + 0.01, dur);
    n.connect(f); f.connect(f2); f2.connect(gn); gn.connect(out); const s = ac.createGain(); s.gain.value = 1.2; gn.connect(s); s.connect(verb);
    n.start(t0, Math.random() * 2); n.stop(t0 + dur + 0.1);
  }
  // 바람 가르는 소리: 툭 끊기지 않게 천천히 부풀었다가 빠지고, 필터가 올라갔다 내려온다(칼이 지나가는 느낌)
  function whoosh(dur, fLo, fHi, peak, delay = 0, q = 0.9) {
    const t0 = ac.currentTime + delay, n = ac.createBufferSource(); n.buffer = white;
    const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = q;
    f.frequency.setValueAtTime(fLo, t0); f.frequency.exponentialRampToValueAtTime(fHi, t0 + dur * 0.45); f.frequency.exponentialRampToValueAtTime(fLo * 0.8, t0 + dur);
    const gn = ac.createGain(); peak = Math.max(0.0002, peak * G);
    gn.gain.setValueAtTime(0.0001, t0); gn.gain.exponentialRampToValueAtTime(peak * 0.35, t0 + dur * 0.25); gn.gain.linearRampToValueAtTime(peak, t0 + dur * 0.45); gn.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    n.connect(f); f.connect(gn); gn.connect(out); const sg = ac.createGain(); sg.gain.value = 0.35; gn.connect(sg); sg.connect(verb);
    n.start(t0, Math.random() * 2); n.stop(t0 + dur + 0.05);
  }
  let ARG = {};   // 지금 재생하는 소리에 붙는 값(성질·크기 등)
  function bubbles(n, span, peak, delay = 0) { for (let i = 0; i < n; i++) tone('sine', rv(170, 0.3), rv(320, 0.3), 0.05, peak * (0.5 + Math.random() * 0.5), delay + Math.random() * span, 0.4, 0.004); }
  // 성질마다 덧붙는 결(어둡고 낮게)
  function flavor(el, k = 1, delay = 0) {
    if (el === 'fire') { noise(0.5, 'lowpass', 300, 1200, 0.12 * k, 0.8, delay, 0.8, 0.03, brown); crackle(Math.round(6 * k) + 1, 0.5, 0.05 * k, delay + 0.05); }
    else if (el === 'ice') { partials(rv(360), [1, 1.73, 2.61, 3.9], [1, 0.5, 0.25, 0.1], 0.5, 0.06 * k, delay, 1.2); noise(0.08, 'bandpass', 1400, 900, 0.08 * k, 3, delay); crackle(Math.round(5 * k) + 1, 0.2, 0.04 * k, delay + 0.03); }
    else if (el === 'bolt' || el === 'flash') { noise(0.06, 'bandpass', 1600, 600, 0.18 * k, 1, delay, 0.6, 0.001); crackle(4, 0.08, 0.06 * k, delay); noise(1.0, 'lowpass', 220, 55, 0.1 * k, 1, delay + 0.05, 1.5, 0.02, brown); }
    else if (el === 'wind') whoosh(0.5, 240, 900, 0.12 * k, delay, 0.7);
    else if (el === 'holy') [110, 165, 220].forEach((f, i) => tone('sine', f, 0, 0.9, 0.04 * k, delay + i * 0.03, 1.6, 0.06));
    else if (el === 'dark' || el === 'curse' || el === 'shadow') { noise(0.3, 'lowpass', 180, 600, 0.1 * k, 1, delay, 1.4, 0.25, brown); tone('sine', 62, 41, 0.6, 0.12 * k, delay + 0.2, 1.4, 0.05); }
    else if (el === 'poison' || el === 'plague' || el === 'nature') { bubbles(Math.round(6 * k) + 2, 0.5, 0.05 * k, delay); noise(0.3, 'lowpass', 400, 150, 0.06 * k, 1, delay, 0.6, 0.03); }
    else if (el === 'blood') { noise(0.25, 'lowpass', 600, 150, 0.12 * k, 1, delay, 0.6, 0.01); thud(70, 0.2, 0.15 * k, delay); }
    else if (el === 'earth' || el === 'wild') { crackle(Math.round(6 * k) + 1, 0.25, 0.05 * k, delay); noise(0.3, 'bandpass', 800, 300, 0.08 * k, 1.2, delay); }
  }
  // 폭발·터짐: 크기(k)만큼 깊고 길게 + 성질의 결
  function burstOf(el, k) {
    const s = Math.sqrt(k);
    thud(rv(72 / Math.pow(k, 0.25), 0.05), 0.22 * s, 0.26 * Math.min(1.4, s));
    noise(0.32 * s, 'lowpass', 900, 80, 0.2 * Math.min(1.4, s), 1, 0, 1 + k * 0.3, 0.004);
    flavor(el, Math.min(1.5, 0.7 * s));
  }
  function crackle(n, span, peak, delay = 0) {
    for (let i = 0; i < n; i++) noise(rv(0.014, 0.4), 'bandpass', rv(1100, 0.4), 0, peak * (0.4 + Math.random() * 0.6), 0.7, delay + Math.random() * span, 0.3, 0.001);
  }
  // ---- 소리 목록 ----
  const SFX = {
    // 휘두르기: 바람을 가르는 짧은 쉭
    swing() { const d = rv(0.3, 0.1); whoosh(d, rv(450), rv(1500), 0.13); whoosh(d * 0.8, 260, 700, 0.05, 0.03, 0.6); },
    cast() { noise(0.2, 'bandpass', 900, 500, 0.04, 1, 0, 0.6, 0.03); tone('sine', rv(240), rv(170), 0.2, 0.05, 0, 0.8); },
    skill() { whoosh(rv(0.34, 0.1), rv(380), rv(1300), 0.13); },
    // 살·뼈: 낮은 퍽 + 짧은 눌림
    hit() { thud(rv(135), 0.12, 0.34); noise(0.09, 'lowpass', 1300, 220, 0.26); noise(0.03, 'bandpass', rv(1300), 0, 0.05, 2.5, 0.005, 0.2); },
    // 쇠(갑옷·방패·보스 갑옷): 퍽 + 짧게 울리는 쇳소리
    hitMetal() { thud(rv(120), 0.1, 0.24); partials(rv(310, 0.08), [1, 1.47, 2.09, 2.56], [1, 0.6, 0.3, 0.12], 0.3, 0.08); noise(0.04, 'bandpass', 1500, 0, 0.06, 1); },
    // 돌(묘비·골렘): 퍽 + 부서지는 자갈
    hitStone() { thud(rv(105), 0.12, 0.28); noise(0.12, 'bandpass', rv(950), 550, 0.12, 1.8); crackle(4, 0.08, 0.05, 0.02); },
    // 막기: 둔탁한 쇠(높은 배음을 덜어 낸 '텅')
    block() { thud(rv(95), 0.14, 0.3); partials(rv(190, 0.05), [1, 1.58, 2.24, 2.9], [1, 0.55, 0.3, 0.15], 0.42, 0.09, 0, 1.2); noise(0.08, 'lowpass', 600, 220, 0.16); },
    // 피격: 몸에 무겁게 박히는 소리 + 짧게 새는 숨
    hurt() { thud(rv(92), 0.2, 0.4); noise(0.18, 'lowpass', 700, 150, 0.3); noise(0.16, 'bandpass', rv(620), 420, 0.05, 3, 0.03, 0.2, 0.02); },
    // 구르기: 천·가죽이 스치는 사락 + 바닥에 닿는 쿵
    dodge() { [0, 0.06, 0.13, 0.2].forEach((d, i) => noise(0.07, 'bandpass', rv(1300, 0.15), rv(850, 0.15), 0.055 * (1 - i * 0.18), 0.8, d, 0.2, 0.015)); thud(rv(110), 0.09, 0.12, 0.24); noise(0.1, 'lowpass', 420, 120, 0.08, 1, 0.24); },
    // 저스트 회피·받아치기 성공: 맑은 쇳소리 한 번(길게 울리고 사라짐)
    just() { noise(0.02, 'bandpass', 1800, 0, 0.06, 1, 0, 0.5, 0.001); partials(rv(660, 0.03), [1, 2.32, 3.86], [1, 0.22, 0.05], 1.3, 0.13, 0, 1.6); thud(90, 0.12, 0.12); },
    // 보스 받아치기 자세: 칼날을 세워 긁는 쇳소리
    parry() { noise(0.3, 'bandpass', 1300, 2000, 0.06, 7, 0, 0.8, 0.02); partials(480, [1, 2.71], [1, 0.2], 0.6, 0.05, 0.05, 1.2); },
    // 물밑의 종(3단계 보스 기믹)
    bell() { partials(196, [0.5, 1, 1.19, 1.5, 2, 2.74], [0.6, 1, 0.35, 0.4, 0.3, 0.12], 1.6, 0.1, 0, 1.4); },
    summon() { tone('sawtooth', 60, 110, 0.6, 0.04, 0, 1, 0.15); noise(0.6, 'bandpass', 300, 900, 0.05, 2, 0, 1, 0.2); },
    // 보스 큰 기술 예고: 갑옷이 무겁게 움직이는 숨
    tell() { noise(0.35, 'lowpass', 320, 120, 0.1, 1, 0, 0.6, 0.06, brown); partials(rv(150), [1, 1.6], [1, 0.4], 0.25, 0.03, 0.05); },
    // 내려찍기: 바닥이 울리는 쿵 + 튀는 돌
    slam() { thud(rv(68), 0.45, 0.4); noise(0.4, 'lowpass', 600, 60, 0.3, 1, 0, 1.2); noise(0.14, 'bandpass', 1300, 700, 0.06, 1.5, 0.02); crackle(5, 0.2, 0.04, 0.05); },
    // 몹 쓰러짐: 털썩
    kill() { thud(rv(78), 0.22, 0.2, 0.03); noise(0.25, 'lowpass', 500, 100, 0.14, 1, 0.03); },
    // 보스 처치: 낮은 종이 천천히 꺼진다 + 아래로 깔리는 울림
    bossDie() { noise(0.3, 'lowpass', 600, 80, 0.2, 1, 0, 1.4); partials(98, [0.5, 1, 1.19, 1.5, 2, 2.52, 3.01], [0.7, 1, 0.4, 0.45, 0.35, 0.2, 0.1], 5.5, 0.16, 0.05, 1.8); tone('sine', 49, 41, 4.5, 0.12, 0.1, 0.8, 0.3); },
    // 이름을 삼킨 뒤: 아주 조용한 낮은 숨(종을 덮지 않게)
    victory() { tone('sine', 110, 0, 3, 0.04, 0, 1.2, 0.8); tone('sine', 131, 0, 2.6, 0.022, 0.2, 1.2, 0.8); },
    // 죽음: 종 대신 먹먹하게 가라앉는 소리(보스 처치와 구분)
    death() { thud(80, 0.5, 0.35); noise(2.2, 'lowpass', 400, 60, 0.12, 1, 0.1, 1.2, 0.4, brown); tone('sine', 110, 55, 2.6, 0.14, 0.1, 1, 0.2); },
    // 화톳불에 앉기: 불이 확 붙는 소리 + 낮은 타닥임
    fire() { noise(0.55, 'lowpass', 200, 1400, 0.12, 0.8, 0, 0.8, 0.15, brown); noise(1.6, 'lowpass', 300, 160, 0.07, 0.7, 0.2, 0.5, 0.2, brown); crackle(14, 1.6, 0.06, 0.15); },
    crackle() { crackle(1 + Math.floor(Math.random() * 3), 0.25, 0.05); },
    // 회복약: 병 닿는 소리 → 꿀꺽 두 번
    potion() { partials(1100, [1, 1.9], [1, 0.3], 0.12, 0.02); [0.22, 0.55].forEach(d => { tone('sine', rv(300), rv(110), 0.1, 0.13, d, 0.2, 0.006); noise(0.08, 'lowpass', 420, 130, 0.09, 1, d + 0.01, 0.2); }); },
    pickup() { tone('sine', 330, 0, 0.9, 0.05, 0, 1.4, 0.03); tone('sine', 392, 0, 0.7, 0.02, 0.05, 1.4, 0.05); },
    level() { [98, 117, 147].forEach((f, i) => tone('sine', f, 0, 1.8, 0.06, i * 0.14, 1.4, 0.08)); },
    // 문: 무거운 돌을 끄는 소리 + 닫히는 쿵 + 긴 울림
    door() { grind(1.3, 0.28); thud(58, 0.7, 0.34, 1.25); noise(0.6, 'lowpass', 300, 50, 0.16, 1, 1.25, 2); },
    // 보스방 안개 문: 안개를 지나는 숨 + 돌문이 닫히며 길게 울림
    fog() { noise(0.9, 'bandpass', 400, 900, 0.05, 0.6, 0, 0.8, 0.3); grind(0.9, 0.2, 0.3); thud(52, 1.2, 0.36, 1.15); noise(1.4, 'lowpass', 260, 40, 0.18, 1, 1.15, 2.4, 0.01, brown); },
    lock() { partials(520, [1, 2.4], [1, 0.2], 0.08, 0.03); },
    ultCharge() { tone('sawtooth', 70, 220, 0.8, 0.04, 0, 1, 0.3); noise(0.8, 'bandpass', 200, 900, 0.05, 1.2, 0, 1, 0.5); },
    ult() { thud(70, 0.6, 0.42); noise(0.7, 'lowpass', 2200, 90, 0.32, 1, 0, 1.6); crackle(8, 0.4, 0.05, 0.05); },
    ui() { tone('sine', 300, 0, 0.06, 0.035, 0, 0.3); },
    // 걸음: 돌바닥에 가죽 신이 닿는 짧은 탁
    step() { noise(0.035, 'bandpass', rv(850, 0.15), 0, 0.03, 1.4, 0, 0.35, 0.002); thud(rv(150, 0.1), 0.04, 0.025); },
    // 스태미너 고갈: 낮게 가쁜 숨 두 번
    winded() { noise(0.32, 'bandpass', 760, 560, 0.05, 1.2, 0, 0.2, 0.1); noise(0.4, 'bandpass', 600, 380, 0.04, 1.2, 0.5, 0.2, 0.12); },
    drip() { tone('sine', rv(520, 0.2), rv(950, 0.2), 0.05, 0.014, 0, 2.5, 0.002); },
    // ---- v7.7 동작에서 파생되는 소리 ----
    circle() { const d = Math.min(1.4, Math.max(0.3, ARG.d || 0.8)); tone('sine', 82, 110, 0.25, 0.06, 0, 1.3, d * 0.85); tone('sine', 123, 165, 0.25, 0.035, 0, 1.3, d * 0.85); noise(0.2, 'bandpass', 500, 1100, 0.04, 4, 0, 1, d * 0.85); },
    enemyCircle() { const d = Math.min(1.4, Math.max(0.3, ARG.d || 0.8)); tone('sine', 55, 62, 0.3, 0.06, 0, 1.4, d * 0.85); noise(0.3, 'lowpass', 200, 500, 0.06, 1, 0, 1.2, d * 0.85, brown); },
    burst() { burstOf(ARG.el || 'none', ARG.k || 1); },
    launch() { const el = ARG.el || 'none', k = Math.min(1.6, 0.8 + (ARG.n || 1) * 0.1); whoosh(0.24, 300, 950, 0.07 * k); flavor(el, 0.45 * k); },
    blade() { const n = Math.min(4, ARG.n || 1); for (let i = 0; i < Math.min(3, n); i++) whoosh(rv(0.16), rv(520), rv(1500), 0.05, i * 0.035, 1.2); },
    beast() { whoosh(0.4, 220, 800, 0.11); tone('triangle', 78, 58, 0.35, 0.07, 0, 0.6, 0.05); noise(0.3, 'bandpass', 300, 180, 0.05, 3, 0.02, 0.5, 0.05); },
    cleave() { whoosh(rv(0.36, 0.08), rv(260), rv(1100), 0.16); whoosh(0.3, 160, 500, 0.06, 0.03, 0.6); thud(85, 0.14, 0.12, 0.12); if (ARG.el && ARG.el !== 'none') flavor(ARG.el, 0.5, 0.1); },
    zap() { noise(0.05, 'bandpass', rv(1500), 700, 0.14, 1, 0, 0.6, 0.001); crackle(3, 0.06, 0.06); noise(0.5, 'lowpass', 220, 60, 0.06, 1, 0.03, 1.2, 0.01, brown); },
    throwShot() { whoosh(rv(0.22), 220, 700, 0.07); },
    guardUp() { partials(150, [1, 1.6, 2.3], [1, 0.4, 0.15], 0.22, 0.07); noise(0.1, 'lowpass', 700, 200, 0.08); },
    dash() { whoosh(0.26, 280, 1100, 0.15); thud(100, 0.08, 0.1); },
    leapUp() { whoosh(0.32, 240, 850, 0.11); noise(0.08, 'lowpass', 500, 150, 0.07); },
    shadow() { noise(0.25, 'lowpass', 180, 700, 0.09, 1, 0, 1.3, 0.22, brown); tone('sine', 70, 50, 0.3, 0.04, 0, 1.3, 0.2); },
    smoke() { noise(0.5, 'lowpass', 700, 180, 0.12, 0.7, 0, 1, 0.04, brown); noise(0.35, 'bandpass', 900, 400, 0.04, 0.8, 0.02, 0.6, 0.03); },
    golem() { grind(0.7, 0.2); thud(50, 0.5, 0.3, 0.6); crackle(6, 0.5, 0.04, 0.2); },
    spirit() { tone('sine', 196, 185, 0.5, 0.035, 0, 1.6, 0.3); tone('sine', 207, 196, 0.5, 0.025, 0, 1.6, 0.3); whoosh(0.5, 200, 600, 0.04); },
    totem() { thud(85, 0.25, 0.26); partials(140, [1, 1.7], [1, 0.3], 0.3, 0.05); crackle(4, 0.1, 0.04, 0.02); },
    storm() { noise(1.4, 'lowpass', 260, 50, 0.18, 1, 0.05, 1.6, 0.02, brown); noise(0.05, 'bandpass', 1300, 600, 0.12, 1, 0, 0.6, 0.001); whoosh(1.2, 200, 700, 0.06, 0.1, 0.6); },
    pool() { bubbles(5, 0.5, 0.05); noise(0.4, 'lowpass', 300, 120, 0.05, 1, 0, 0.6, 0.05, brown); },
    wave() { thud(60, 0.5, 0.22); noise(0.5, 'lowpass', 300, 60, 0.12, 1, 0, 1.4, 0.01, brown); },
    erupt() { thud(58, 0.3, 0.3); noise(0.25, 'bandpass', 900, 300, 0.1, 1.2, 0, 1); crackle(7, 0.25, 0.05); },
    ignite() { noise(0.3, 'lowpass', 200, 900, 0.07, 0.8, 0, 0.5, 0.04, brown); crackle(3, 0.2, 0.03, 0.05); },
    freeze() { partials(rv(520), [1, 1.73, 2.61], [1, 0.4, 0.15], 0.25, 0.035); crackle(3, 0.1, 0.035); },
  };
  // 소리별 최소 간격(초)과 연속 재생 시 줄어드는 정도
  const GAP = { burst: 0.07, launch: 0.09, blade: 0.08, zap: 0.08, throwShot: 0.12, circle: 0.1, enemyCircle: 0.2, ignite: 0.25, freeze: 0.25, pool: 0.3, wave: 0.15, erupt: 0.1, cleave: 0.1, step: 0.12, winded: 1.8, crackle: 0, drip: 0, hit: 0.06, hitMetal: 0.06, hitStone: 0.06, block: 0.08, swing: 0.06, hurt: 0.15, kill: 0.08, tell: 0.2, slam: 0.1, pickup: 0.15, potion: 0.6, fire: 1, door: 0.8, fog: 1, bossDie: 1.5, death: 2, just: 0.15 };
  const LOW = { ignite: 1, freeze: 1, throwShot: 1, step: 1, crackle: 1, drip: 1, ui: 1, lock: 1 };   // 동시에 많이 날 때 먼저 빠지는 소리
  function play(k, arg) {
    if (!on() || !SFX[k]) return;
    const t = ac.currentTime; if (t - (last[k] ?? -9) < (GAP[k] ?? 0.045)) return;
    for (let i = ends.length - 1; i >= 0; i--) if (ends[i] < t) ends.splice(i, 1);
    if (ends.length >= (LOW[k] ? 10 : 22)) return;   // 동시 재생 제한
    rep[k] = t - (last[k] ?? -9) < 0.35 ? Math.min((rep[k] || 0) + 1, 4) : 0;   // 짧게 연달아 나면 점점 작게
    last[k] = t; ends.push(t + 0.4); G = Math.pow(0.8, rep[k]);
    cnt[k] = (cnt[k] || 0) + 1; ARG = arg || {}; try { SFX[k](); } catch (e) { errN++; lastErr = k + ': ' + e.message; } G = 1; ARG = {};
  }
  // 무엇을 쳤는지에 따라 살·쇠·돌
  const METAL_BOSS = { 1: 1, 4: 1, 6: 1 };
  function matOf(e) {
    if (!e) return 'hit';
    if (e.kind === 'shield' || (e.kind === 'boss' && METAL_BOSS[e.stage])) return 'hitMetal';
    if (e.kind === 'tomb' || e.kind === 'golem') return 'hitStone';
    return 'hit';
  }
  // ---- 환경음: 아주 약한 동굴 바람 + 가끔 물방울, 화톳불 곁에선 타닥임 ----
  function bedOn(level) {
    if (!bed) {
      const n = ac.createBufferSource(); n.buffer = brown; n.loop = true;
      const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 170;
      const g = ac.createGain(); g.gain.value = 0.0001; n.connect(f); f.connect(g); g.connect(out); n.start();
      const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 60; lfo.connect(lg); lg.connect(f.frequency); lfo.start();
      bed = { n, g, lfo, lv: -1 };
    }
    if (bed.lv !== level) { bed.lv = level; bed.g.gain.setTargetAtTime(Math.max(0.0001, level), ac.currentTime, 1.5); }
  }
  // ---- 지켜보기: 게임이 새로 만든 마법진·투사체·폭발·소환 등을 보고 소리를 붙인다(게임 코드는 거의 안 건드림) ----
  const seen = new WeakSet(); let elByCol = null, fists = [], lastS = null;
  const SKIP_COL = { '#ffb060': 1, '#ffd88a': 1, '#888': 1, '#bbb': 1 };
  function colEl(c) {
    if (!elByCol) { elByCol = {}; if (typeof ELEMENTS !== 'undefined') for (const k in ELEMENTS) elByCol[ELEMENTS[k].color] = k; }
    return elByCol[c] || 'arcane';
  }
  const fresh = o => { if (!o || typeof o !== 'object' || seen.has(o)) return false; seen.add(o); return true; };
  function watch() {
    if (lastS !== S) {   // 새 판: 이미 있던 것은 소리 없이 표시만
      lastS = S; fists = [];
      for (const k of ['fx', 'runes', 'pshots', 'shots', 'totems', 'spirits', 'tells', 'rings', 'pools', 'inks']) (S[k] || []).forEach(o => seen.add(o));
      ['golem', 'clone', 'king', 'storm'].forEach(k => S[k] && seen.add(S[k])); if (S.p.guard) seen.add(S.p.guard); if (S.p.lunge) seen.add(S.p.lunge); if (S.p.leap) seen.add(S.p.leap);
      return;
    }
    for (const f of S.fx || []) if (fresh(f)) {
      if (f.type === 'nova') { if (f.color === '#556') play('smoke'); else if (!SKIP_COL[f.color]) play('burst', { el: colEl(f.color), k: Math.max(0.4, Math.min(3, (f.R || 80) / 110)) }); }
      else if (f.type === 'zap') play('zap');
      else if (f.type === 'slash' && (f.skill || f.arc > 6)) play('cleave', { el: f.color ? colEl(f.color) : 'none' });
    }
    for (const r of S.runes || []) if (fresh(r)) { if (r.fist || r.stomp) { fists.push(r); play('enemyCircle', { d: r.max * 0.6 }); } else play('circle', { d: r.max }); }
    if (fists.length) fists = fists.filter(r => { if (r.t > 0 && S.runes.includes(r)) return true; play('erupt'); return false; });
    let nl = 0, first = null;
    for (const b of S.pshots || []) if (fresh(b)) { nl++; first = first || b; }
    if (first) { const el = (first.els && first.els[0]) || 'none'; if (first.beast) play('beast'); else if (first.r <= 7) play('blade', { n: nl }); else play('launch', { el, n: nl }); }
    let ns = 0; for (const b of S.shots || []) if (fresh(b)) ns++; if (ns) play('throwShot');
    for (const t of S.totems || []) if (fresh(t)) play('totem');
    for (const t of S.spirits || []) if (fresh(t)) play('spirit');
    for (const t of S.tells || []) if (fresh(t) && (t.k === 'circle' || t.k === 'shade')) play('enemyCircle', { d: t.max });
    for (const r of S.rings || []) if (fresh(r) && !r.bell) play('wave');
    for (const k of ['pools', 'inks']) for (const o of S[k] || []) if (fresh(o)) play('pool');
    if (S.golem && fresh(S.golem)) play('golem');
    if (S.clone && fresh(S.clone)) play('shadow');
    if ((S.king && fresh(S.king)) | (S.storm && fresh(S.storm))) play('storm');
    const p = S.p;
    if (p.guard && fresh(p.guard)) play('guardUp');
    if (p.lunge && fresh(p.lunge)) play('dash');
    if (p.leap && fresh(p.leap)) play('leapUp');
    // 성질이 붙는 순간(불붙음·얼어붙음)
    for (const e of S.enemies || []) {
      const f = e.onFire > 0, i = e.slow > 0;
      if (f && !e._sf) play('ignite'); if (i && !e._si) play('freeze');
      e._sf = f; e._si = i;
    }
  }
  let stepD = 0, px = null, py = null, dripT = 3, crT = 0, wasWinded = false;
  function tick(dt) {
    if (!on() || typeof S === 'undefined' || !S || !S.p) return;
    const p = S.p, dun = S.mode === 'dungeon';
    try { watch(); } catch (e) { errN++; lastErr = 'watch: ' + e.message; }
    bedOn(S.dead ? 0.006 : dun ? (drone ? 0.03 : 0.045) : 0.02);
    // 걸음: 움직인 거리만큼(구르는 중엔 없음)
    if (px != null) { const d = Math.hypot(p.x - px, p.y - py); if (d < 40 && !(p.dodging > 0) && !S.dead) { stepD += d; if (stepD > 46) { stepD = 0; play('step'); } } else stepD = 20; }
    px = p.x; py = p.y;
    // 숨이 찼을 때 한 번
    const w = (p.winded || 0) > 0; if (w && !wasWinded) play('winded'); wasWinded = w;
    // 동굴 물방울(던전, 보스방 아님)
    if (dun && !drone && (dripT -= dt) <= 0) { dripT = 2.5 + Math.random() * 5; play('drip'); }
    // 화톳불 곁 타닥임(가까울수록 자주)
    if (typeof spots !== 'undefined') {
      let near = 1e9; for (const s of spots) if (s.id === 'fire') near = Math.min(near, Math.hypot(s.x - p.x, s.y - p.y));
      if (near < 320 && (crT -= dt) <= 0) { crT = 0.25 + Math.random() * 0.6 + near / 200; G = Math.max(0.15, 1 - near / 320); try { SFX.crackle(); } catch (e) { errN++; lastErr = 'crackle: ' + e.message; } G = 1; }
    }
  }
  return {
    unlock() { if (!init()) return; if (ac.state === 'suspended') ac.resume(); },
    play,
    hit(e) { play(matOf(e)); },
    tick,
    setVol() { if (!ac) return; out.gain.setTargetAtTime(vol() * 0.8, ac.currentTime, 0.05); if (!vol()) { SND.boss(false); } else if (ac.state === 'suspended') ac.resume(); },
    // 보스방 음악 대신 낮은 울림 두 겹(2페이즈면 맥박이 빨라진다). 보스방에선 메아리를 조금 더 길게
    boss(start) {
      if (!start) { if (wet) wet.gain.setTargetAtTime(0.26, ac.currentTime, 0.5); if (drone) { const d = drone; drone = null; try { d.g.gain.setTargetAtTime(0.0001, ac.currentTime, 0.4); setTimeout(() => d.o.forEach(o => o.stop()), 1500); } catch (e) {} } return; }
      if (drone || !on()) return;
      wet.gain.setTargetAtTime(0.36, ac.currentTime, 0.5);
      const g2 = ac.createGain(); g2.gain.value = 0.0001; g2.gain.setTargetAtTime(0.075, ac.currentTime + 1.2, 1.5); g2.connect(out); g2.connect(verb);
      const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 0.5; lg.gain.value = 0.03; lfo.connect(lg); lg.connect(g2.gain);
      const o = [55, 55.7, 82.4].map(f => { const x = ac.createOscillator(); x.type = 'sawtooth'; x.frequency.value = f; const fl = ac.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 200; x.connect(fl); fl.connect(g2); x.start(); return x; });
      lfo.start(); o.push(lfo); drone = { g: g2, o, lfo };
    },
    phase2() { if (drone) drone.lfo.frequency.setTargetAtTime(1.4, ac.currentTime, 0.5); },
    get ready() { return !!ac; },
    get plays() { return cnt; },   // 시험용
    get errors() { return errN ? errN + ' (' + lastErr + ')' : 0; },   // 시험용
  };
})();
