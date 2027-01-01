// 소리 v7.4(v7.5 더 낮고 어둡게, v7.8 기술 코드에서 동작마다 직접 소리): 파일 없이 Web Audio로 합성하는 효과음. 다른 게임의 소리 파일은 쓰지 않고, 소울류 소리의 "성격"만 참고했다
// (묵직하고 짧은 타격, 살·쇠·돌 구분, 둔탁한 막기, 맑은 쇳소리 한 번, 낮은 종, 돌바닥 걸음, 아주 약한 동굴 바람·물방울).
// 소리만으로 정보를 주지 않는다(눈에 보이는 것에 덧붙이기만). 일시정지 창에서 끔/작게/보통/크게.
'use strict';
const SND = (() => {
  let ac = null, out = null, comp = null, mcomp = null, verb = null, wet = null, drone = null, bed = null, white = null, brown = null;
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
    const AC = window.AudioContext || window.webkitAudioContext; try { ac = new AC({ latencyHint: 0.03 }); } catch (e) { try { ac = new AC(); } catch (e2) { return false; } }   // v13.12 소리 여유를 조금 더: 폰이 그림을 그리느라 바빠도 소리가 이어진다
    // 마지막 단: 압축기로 여러 소리가 겹쳐도 귀가 아프지 않게
    comp = ac.createDynamicsCompressor(); comp.threshold.value = -18; comp.knee.value = 12; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.25;
    // v13.8 배경음악은 따로 눌러 준다: 큰 효과음이 이어져도 음악까지 눌려 사라지지 않게. 마지막에 넘치는 것만 막는다
    const lim = ac.createDynamicsCompressor(); lim.threshold.value = -3; lim.knee.value = 3; lim.ratio.value = 14; lim.attack.value = 0.002; lim.release.value = 0.09; const low = ac.createBiquadFilter(); low.type = 'highpass'; low.frequency.value = 62; low.Q.value = 0.6; low.connect(lim); const half = ac.createGain(), soft = ac.createWaveShaper(), cv = new Float32Array(2049); half.gain.value = 0.5; for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) * 2, a = Math.abs(x); cv[i] = Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.27 * Math.tanh((a - 0.7) / 0.27)); } soft.curve = cv; lim.connect(half); half.connect(soft); soft.connect(ac.destination);   // 큰 소리가 겹쳐 넘칠 때 찢어지지 않고 둥글게 눌린다
    comp.connect(low);   // 폰 스피커가 내지 못하고 떨기만 하는 아주 낮은 소리는 거른다
    mcomp = ac.createDynamicsCompressor(); for (const k of ['threshold', 'knee', 'ratio', 'attack', 'release']) mcomp[k].value = comp[k].value; mcomp.connect(low);
    // v7.5: 전체를 어둡게(높은 소리를 깎고 낮은 쪽을 살짝 올림)
    const dark = ac.createBiquadFilter(); dark.type = 'lowpass'; dark.frequency.value = 2600; dark.Q.value = 0.5; dark.connect(comp);
    const body = ac.createBiquadFilter(); body.type = 'lowshelf'; body.frequency.value = 160; body.gain.value = 3; body.connect(dark);
    out = ac.createGain(); out.gain.value = vol() * 0.8; out.connect(body);
    white = mkNoise(2.5, false); brown = mkNoise(4, true); prep();
    document.addEventListener('visibilitychange', () => { try { if (document.hidden) ac.suspend(); else if (PREF.sound) ac.resume(); } catch (e) {} });
    return true;
  }
  // 구운 소리 파일을 못 받았을 때만 쓰는 즉석 합성의 메아리
  function echo() { if (verb) return;
    // 동굴 잔향: 앞은 짙고 뒤로 길게 꺼지는 메아리
    verb = ac.createConvolver(); const len = Math.floor(ac.sampleRate * 2.2), buf = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < len; i++) { const k = i / len; d[i] = (Math.random() * 2 - 1) * Math.pow(1 - k, 2.6) * (i < 600 ? i / 600 : 1); } }
    verb.buffer = buf; wet = ac.createGain(); wet.gain.value = 0.26; verb.connect(wet); wet.connect(out);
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
  let burstOf = function (el, k) {   // v11.4 아래에서 다시 정함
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
    // ---- v7.8 기술 코드에서 직접 부르는 소리(설계표 1차) ----
    swingHeavy() { const d = rv(0.32, 0.08); whoosh(d, rv(260), rv(1050), 0.13); whoosh(d * 0.9, 150, 480, 0.06, 0.02, 0.6); partials(rv(210), [1, 1.6], [1, 0.3], 0.08, 0.015, 0.01); },
    swingLight() { whoosh(rv(0.15, 0.1), rv(620), rv(1700), 0.075, 0, 1.4); },
    command() { tone('sine', 130, 165, 0.18, 0.04, 0, 1, 0.08); whoosh(0.22, 300, 800, 0.05, 0.08); },
    spin() { noise(0.06, 'lowpass', 400, 150, 0.06); whoosh(0.5, 240, 1100, 0.15, 0.03); whoosh(0.45, 140, 420, 0.06, 0.05, 0.6); noise(0.15, 'bandpass', 900, 700, 0.03, 6, 0.42, 0.5, 0.02); },
    stance() { noise(0.3, 'bandpass', 1100, 1500, 0.05, 8, 0, 0.8, 0.03); tone('sine', 70, 66, 0.5, 0.06, 0, 1.2, 0.1); },
    blink() { noise(0.18, 'lowpass', 250, 1400, 0.09, 1, 0, 1, 0.16, brown); thud(120, 0.08, 0.14, 0.18); noise(0.12, 'lowpass', 900, 200, 0.08, 1, 0.18, 1); },
    meteor() { noise(1.2, 'lowpass', 110, 160, 0.14, 1, 0, 1.4, 0.4, brown); whoosh(0.6, 150, 600, 0.06, 0.3, 0.6); },
    golemRoar() { thud(60, 0.2, 0.22); thud(60, 0.2, 0.22, 0.22); tone('triangle', 62, 50, 0.6, 0.06, 0.1, 1.2, 0.1); },
    spiritKing() { [98, 147, 196].forEach((f, i) => tone('sine', f, 0, 1.4, 0.04, i * 0.05, 1.6, 0.3)); whoosh(0.8, 200, 700, 0.05); },
    bite() { noise(0.06, 'bandpass', 700, 400, 0.08, 2); thud(rv(110), 0.07, 0.09); },
    golemPunch() { thud(rv(66), 0.2, 0.24); crackle(4, 0.1, 0.035, 0.02); },
    spiritShot() { whoosh(rv(0.15), 380, 850, 0.03, 0, 1.2); },
    totemTick() { thud(rv(105), 0.08, 0.06); crackle(2, 0.05, 0.02); },
  };
  // ================ v11.4 위압감 있는 소리 ================
  // 폰 스피커는 200Hz 아래를 거의 못 낸다. 낮은 소리를 살짝 찌그러뜨려 배음을 만들면 작은 스피커에서도 무겁게 들린다.
  let curve = null;
  const drive = () => { if (!curve) { curve = new Float32Array(513); for (let i = 0; i < 513; i++) curve[i] = Math.tanh((i / 256 - 1) * 3.2); } const w = ac.createWaveShaper(); w.curve = curve; return w; };
  // 쿵: 높은 데서 뚝 떨어지는 낮은 음 + 찌그러진 몸통 + 뒤에 깔리는 땅 울림
  function boom(f, dur, peak, delay = 0, w = 1.2) {
    const t0 = ac.currentTime + delay, o = ac.createOscillator(), lp = ac.createBiquadFilter(), sh = drive(); o.type = 'sine';
    o.frequency.setValueAtTime(f * 3.4, t0); o.frequency.exponentialRampToValueAtTime(f, t0 + 0.09); o.frequency.exponentialRampToValueAtTime(f * 0.62, t0 + dur);
    lp.type = 'lowpass'; lp.Q.value = 0.6; lp.frequency.setValueAtTime(1500, t0); lp.frequency.exponentialRampToValueAtTime(170, t0 + dur * 0.8);
    o.connect(sh); sh.connect(lp); env(lp, t0, 0.003, dur, peak, w); o.start(t0); o.stop(t0 + dur + 0.1);
    noise(dur * 1.5, 'lowpass', 420, 60, peak * 0.55, 0.8, delay + 0.02, w * 1.4, 0.03, brown);
  }
  // 으르렁: 목이 긁히는 낮은 톱니 셋 + 거친 떨림 + 입 모양(공명 둘)
  function growl(f, dur, peak, delay = 0, f1 = 420, f2 = 950, bend = 0.7) {
    const t0 = ac.currentTime + delay, mix = ac.createGain(), am = ac.createGain(), n = ac.createBufferSource(), nl = ac.createBiquadFilter(), ng = ac.createGain(), sh = drive(); mix.gain.value = 0.34;
    for (const d of [1, 1.012, 0.503]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * d * 0.85, t0); o.frequency.exponentialRampToValueAtTime(f * d * 1.12, t0 + dur * 0.25); o.frequency.exponentialRampToValueAtTime(f * d * bend, t0 + dur); o.connect(mix); o.start(t0); o.stop(t0 + dur + 0.2); }
    am.gain.value = 0.55; n.buffer = white; n.loop = true; nl.type = 'lowpass'; nl.frequency.value = 34; ng.gain.value = 5; n.connect(nl); nl.connect(ng); ng.connect(am.gain); n.start(t0, Math.random()); n.stop(t0 + dur + 0.2);
    mix.connect(am); am.connect(sh); const sum = ac.createGain();
    for (const [q, k] of [[f1, 1], [f2, 0.5], [170, 0.8]]) { const b = ac.createBiquadFilter(), g = ac.createGain(); b.type = 'bandpass'; b.Q.value = 3.2; b.frequency.setValueAtTime(q * 0.75, t0); b.frequency.exponentialRampToValueAtTime(q * 1.15, t0 + dur * 0.3); b.frequency.exponentialRampToValueAtTime(q * 0.6, t0 + dur); g.gain.value = k * 1.6; sh.connect(b); b.connect(g); g.connect(sum); }
    env(sum, t0, dur * 0.18, dur * 0.82, peak * 2.4, 1.3); noise(dur * 0.9, 'bandpass', f1 * 1.6, f1, peak * 0.5, 1.4, delay + dur * 0.05, 1.2, dur * 0.2);
  }
  // 멀리서 우는 늑대: 치올랐다 길게 끌고 처지는 목청 하나
  function howl(delay, dur, peak, q = 1) {
    const t0 = ac.currentTime + delay, o = ac.createOscillator(), o2 = ac.createOscillator(), g2 = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(), f = ac.createBiquadFilter(), n = ac.createGain(); o.type = 'triangle'; o2.type = 'sawtooth'; g2.gain.value = 0.16; f.type = 'bandpass'; f.Q.value = 0.9; f.frequency.value = 620; l.frequency.value = 5; lg.gain.setValueAtTime(0, t0); lg.gain.linearRampToValueAtTime(7, t0 + dur * 0.6);
    for (const x of [o, o2]) { x.frequency.setValueAtTime(190 * q, t0); x.frequency.exponentialRampToValueAtTime(425 * q, t0 + dur * 0.24); x.frequency.setValueAtTime(425 * q, t0 + dur * 0.5); x.frequency.exponentialRampToValueAtTime(395 * q, t0 + dur * 0.74); x.frequency.exponentialRampToValueAtTime(205 * q, t0 + dur); lg.connect(x.frequency); x.start(t0); x.stop(t0 + dur + 0.1); } l.connect(lg); l.start(t0); l.stop(t0 + dur + 0.1); o.connect(n); o2.connect(g2); g2.connect(n); n.connect(f); env(f, t0, dur * 0.3, dur * 0.7, peak * 2.2, 2.6);
  }
  // 낮은 합창: 여러 목소리가 '오-' 하고 부풀었다가 꺼진다
  function choir(fs, dur, peak, delay = 0, a = 0.3) {
    const t0 = ac.currentTime + delay, b1 = ac.createBiquadFilter(), b2 = ac.createBiquadFilter(), sum = ac.createGain(), pre = ac.createGain(); pre.gain.value = 1.1 / fs.length;
    for (const f of fs) for (const d of [0.994, 1.007]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f * d; o.connect(pre); o.start(t0); o.stop(t0 + dur + 0.2); }
    b1.type = b2.type = 'bandpass'; b1.frequency.value = 430; b1.Q.value = 2.4; b2.frequency.value = 820; b2.Q.value = 4; pre.connect(b1); pre.connect(b2); b1.connect(sum); const g = ac.createGain(); g.gain.value = 0.5; b2.connect(g); g.connect(sum); env(sum, t0, dur * a, dur * (1 - a), peak * 2, 2);
  }
  // 공기가 찢기는 소리: 높은 데서 낮은 데로 긁어내리는 거친 바람
  function tear(dur, hi, lo, peak, delay = 0) {
    const t0 = ac.currentTime + delay, n = ac.createBufferSource(), f = ac.createBiquadFilter(), am = ac.createGain(), sh = drive(); n.buffer = white; f.type = 'bandpass'; f.Q.value = 1.1;
    f.frequency.setValueAtTime(hi * 0.6, t0); f.frequency.exponentialRampToValueAtTime(hi, t0 + dur * 0.22); f.frequency.exponentialRampToValueAtTime(lo, t0 + dur);
    const N = 40, c = new Float32Array(N); for (let i = 0; i < N; i++) c[i] = 0.35 + Math.random() * 0.65; am.gain.setValueAtTime(0.5, t0); am.gain.setValueCurveAtTime(c, t0 + 0.005, dur); n.connect(f); f.connect(am); am.connect(sh);
    env(sh, t0, dur * 0.2, dur * 0.8, peak, 0.9); n.start(t0, Math.random() * 1.5); n.stop(t0 + dur + 0.1);
  }
  // 사람 목소리로 외는 기도문: 한 음에 머물다 끝에서 반음 처진다. 모음마다 입 모양(공명 셋)이 바뀐다
  const MOUTH = [[640, 1080, 2400], [400, 1650, 2450], [300, 1900, 2500], [430, 790, 2350], [340, 620, 2300]], LITANY = [1, 2, 3, 4, 4, 0, 3, 1, 0, 2, 1, 4, 0, 3];
  function chant(f, n, peak, delay = 0) {
    const t0 = ac.currentTime + delay, src = ac.createGain(), sum = ac.createGain(), am = ac.createGain(), sy = 0.155, T = n * sy + 0.25; src.gain.value = 0.5; am.gain.setValueAtTime(0.0001, t0);
    const os = [0.993, 1.006].map(d => { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * d, t0); o.frequency.setValueAtTime(f * d, t0 + T - 0.5); o.frequency.linearRampToValueAtTime(f * d * 0.944, t0 + T - 0.3); o.connect(src); o.start(t0); o.stop(t0 + T + 0.2); return o; });
    const fl = [0, 1, 2].map(i => { const b = ac.createBiquadFilter(), g = ac.createGain(); b.type = 'bandpass'; b.Q.value = [5, 9, 9][i]; g.gain.value = [1.6, 1, 0.4][i]; src.connect(b); b.connect(g); g.connect(am); return b; });
    for (let i = 0; i < n; i++) { const t = t0 + i * sy + Math.random() * 0.02, m = MOUTH[LITANY[i % LITANY.length]], last = i === n - 1, d = last ? 0.4 : sy; fl.forEach((b, j) => b.frequency.setTargetAtTime(m[j], t, 0.018)); am.gain.setTargetAtTime(i % 3 ? 0.7 : 1, t + 0.02, 0.016); am.gain.setTargetAtTime(last ? 0.0001 : 0.1, t + d * 0.72, last ? 0.09 : 0.016);
      if (i % 2) noise(0.045, 'bandpass', rv(1900, 0.25), 0, peak * 0.5, 3, delay + i * sy, 1.3, 0.008); }
    am.connect(sum); const P = peak * G * 7, w = ac.createGain(); w.gain.value = 1.9; sum.gain.setValueAtTime(0.0001, t0); sum.gain.linearRampToValueAtTime(P * 0.55, t0 + 0.05); sum.gain.linearRampToValueAtTime(P, t0 + T * 0.75); sum.gain.setTargetAtTime(0.0001, t0 + T, 0.1); sum.connect(out); sum.connect(w); w.connect(verb); void os;   // 외울수록 커진다
  }
  const suck = (dur, peak, delay = 0, hi = 900) => noise(0.05, 'lowpass', 160, hi, peak, 1.2, delay, 1.3, dur, brown);   // 빨려 들었다가 뚝
  const clang = (f, peak, dur = 0.7, delay = 0) => { partials(rv(f, 0.03), [1, 1.48, 2.13, 2.76, 3.4], [1, 0.7, 0.5, 0.3, 0.15], dur, peak, delay, 1.5); noise(0.03, 'bandpass', 1900, 0, peak * 1.1, 1, delay, 0.6, 0.001); };
  const toll = (f, peak, dur = 2.4, delay = 0) => partials(f, [0.5, 1, 1.19, 1.5, 2, 2.74, 4.1], [0.8, 1, 0.45, 0.45, 0.35, 0.2, 0.08], dur, peak, delay, 1.7);
  const shatter = (n, span, peak, delay = 0) => { noise(0.05, 'highpass', 1500, 0, peak * 1.6, 0.7, delay, 0.8, 0.001); for (let i = 0; i < n; i++) partials(rv(1150, 0.45), [1, 1.62, 2.3], [1, 0.5, 0.25], rv(0.22, 0.4), peak * (0.35 + Math.random() * 0.65), delay + 0.01 + Math.random() ** 1.6 * span, 1.2); };
  const thunder = (peak, dur, delay = 0) => { noise(0.05, 'bandpass', 2100, 700, peak * 1.3, 0.7, delay, 0.8, 0.001); crackle(9, 0.16, peak * 0.5, delay); tear(0.3, 2100, 260, peak * 0.7, delay + 0.01); for (const d of [0.05, 0.19, 0.4]) noise(dur * (0.5 + d), 'lowpass', 420, 60, peak * 0.8 * (1 - d), 0.8, delay + d, 1.8, 0.03, brown); };
  const flames = (peak, dur, delay = 0) => { noise(dur, 'bandpass', 260, 760, peak, 0.6, delay, 1, dur * 0.2, brown); tear(dur * 0.8, 900, 200, peak * 0.42, delay); crackle(Math.round(10 * dur), dur, peak * 0.32, delay + 0.05); };
  const gush = (peak, dur, delay = 0) => { noise(dur, 'bandpass', 380, 900, peak, 0.8, delay, 1.1, dur * 0.25); noise(dur * 1.2, 'lowpass', 500, 120, peak * 0.9, 0.8, delay + dur * 0.3, 1, 0.08, brown); bubbles(7, dur, peak * 0.3, delay + 0.05); };
  const rocks = (peak, dur, delay = 0) => { noise(dur, 'lowpass', 900, 130, peak * 0.9, 0.9, delay, 1, 0.01, brown); crackle(11, dur, peak * 0.5, delay); for (let i = 0; i < 4; i++) thud(rv(120, 0.3), 0.09, peak * 0.4, delay + 0.05 + Math.random() * dur); };
  const whisper = (n, span, peak, delay = 0) => { for (let i = 0; i < n; i++) noise(rv(0.12, 0.4), 'bandpass', rv(1500, 0.3), rv(1000, 0.3), peak * (1 + Math.random()), 4, delay + Math.random() * span, 1.8, 0.04); };
  // 성질이 터질 때의 목소리. k = 세기
  function voice(el, k, delay = 0) {
    if (el === 'fire') flames(0.2 * k, 0.45 + 0.3 * k, delay);
    else if (el === 'ice') { noise(0.05, 'bandpass', 1900, 900, 0.18 * k, 1.5, delay, 0.8, 0.001); shatter(Math.round(5 + 4 * k), 0.32, 0.05 * k, delay + 0.02); partials(rv(290), [1, 1.73, 2.61], [1, 0.5, 0.3], 0.8, 0.06 * k, delay, 1.7); }
    else if (el === 'bolt' || el === 'flash') thunder(0.2 * k, 0.8, delay);
    else if (el === 'wind') { tear(0.4 + 0.2 * k, 1500, 260, 0.12 * k, delay); whoosh(0.7, 200, 850, 0.16 * k, delay, 0.6); }
    else if (el === 'holy') { toll(196, 0.07 * k, 1.5, delay); choir([196, 247, 294], 1.1, 0.12 * k, delay, 0.15); }
    else if (el === 'dark' || el === 'curse' || el === 'shadow' || el === 'death') { growl(48, 0.7, 0.13 * k, delay, 300, 640, 0.55); whisper(4, 0.5, 0.035 * k, delay + 0.05); }
    else if (el === 'poison' || el === 'plague') { gush(0.1 * k, 0.4, delay); bubbles(8, 0.6, 0.07 * k, delay); }
    else if (el === 'blood') { gush(0.13 * k, 0.3, delay); thud(64, 0.12, 0.2 * k, delay); thud(58, 0.16, 0.16 * k, delay + 0.17); }
    else if (el === 'earth' || el === 'wild') rocks(0.2 * k, 0.45, delay);
    else if (el === 'nature') { grind(0.4, 0.16 * k, delay); crackle(8, 0.35, 0.07 * k, delay); }
    else { tone('sine', 175, 98, 0.5, 0.09 * k, delay, 1.7, 0.01); tone('sine', 263, 147, 0.5, 0.045 * k, delay, 1.7, 0.01); }
  }
  const BST = () => ARG.st != null ? ARG.st : drone && typeof S !== 'undefined' && S.mode === 'dungeon' ? S.stage : 0;   // 보스와 싸우는 중이면 단계 번호
  const old = { throwShot: SFX.throwShot, wave: SFX.wave, summon: SFX.summon, tell: SFX.tell };
  burstOf = function (el, k) { const s = Math.min(1.7, Math.sqrt(k)); boom(rv(62 / Math.pow(k, 0.25), 0.05), 0.3 * s + 0.12, 0.24 * s); noise(0.3 * s, 'lowpass', 1300, 90, 0.14 * s, 1, 0, 1.2, 0.003); voice(el, Math.min(2.2, 1.1 * s), 0.01); };
  Object.assign(SFX, {
    // ---- 내 기술 ----
    launch() { const el = ARG.el || 'none', k = Math.min(1.5, 0.75 + (ARG.n || 1) * 0.09); whoosh(0.3, 240, 1150, 0.1 * k); boom(92, 0.16, 0.1 * k); voice(el, 0.85 * k, 0.02); },
    cleave() { tear(rv(0.3, 0.08), rv(1700), 240, 0.13); whoosh(0.42, 170, 760, 0.13, 0, 0.6); clang(rv(230), 0.03, 0.5, 0.05); boom(74, 0.24, 0.16, 0.12); if (ARG.el && ARG.el !== 'none') voice(ARG.el, 0.5, 0.09); },
    spin() { for (let i = 0; i < 3; i++) { whoosh(0.3, 210 + i * 30, 950 + i * 160, 0.22, i * 0.14); tear(0.18, 1500, 380, 0.1, i * 0.14 + 0.03); } clang(210, 0.03, 0.6, 0.08); },
    blade() { const n = Math.min(4, ARG.n || 1); for (let i = 0; i < Math.min(3, n); i++) { whoosh(rv(0.16), rv(560), rv(1900), 0.12, i * 0.045, 1.2); partials(rv(980, 0.08), [1, 1.52, 2.2], [1, 0.5, 0.2], 0.26, 0.04, i * 0.045 + 0.02, 1.4); } },
    dash() { boom(80, 0.2, 0.17); tear(0.28, 1500, 300, 0.09, 0.02); whoosh(0.34, 260, 1200, 0.15); },
    circle() { const d = Math.min(1.4, Math.max(0.3, ARG.d || 0.8)); choir([110, 165], 0.35, 0.09, 0, 0.8); suck(d * 0.85, 0.14, 0, 1300); tone('sine', 82, 124, 0.25, 0.07, 0, 1.6, d * 0.85); },
    meteor() { suck(1.1, 0.2, 0, 700); tear(0.8, 1100, 160, 0.09, 0.35); growl(41, 1.1, 0.09, 0.1, 260, 520, 0.6); },
    meteorHit() { boom(38, 0.8, 0.36); rocks(0.2, 0.55, 0.02); noise(0.5, 'lowpass', 1500, 60, 0.16, 1, 0, 1.4, 0.003); growl(36, 0.6, 0.08, 0.03, 220, 420, 0.5); },
    // v13.4 심연: 기도문을 외는 소리(n 음절), 눈이 뜨는 소리, 손이 내려치는 소리, 눈이 감기는 소리
    prayer() { const k = ARG.k || 1, n = ARG.n || 9; chant(98, n, 0.075 * k); chant(73.4, n, 0.06 * k, 0.05); if (k > 0.8) chant(146.8, n, 0.03 * k, 0.11); },
    godEye() { boom(33, 2, 0.4); growl(37, 2.1, 0.2, 0.1, 230, 430, 0.55); tear(0.9, 900, 160, 0.1, 0.15); toll(73.4, 0.13, 3.2, 0.1); whisper(10, 1.4, 0.05, 0.2); },
    // 손바닥으로 바닥을 치는 소리: 폰 스피커에서도 들리도록 110~180 사이를 함께 울린다
    godPalm() { suck(0.12, 0.1, 0, 600); boom(52, 0.95, 0.75, 0, 1.8); boom(96, 0.36, 0.7, 0, 1.2); thud(150, 0.18, 0.7); noise(0.05, 'lowpass', 1300, 200, 0.5, 0.8, 0, 1, 0.001, brown); rocks(0.24, 0.75, 0.06); toll(55, 0.07, 1.6, 0.05); },
    godHand() { boom(88, 0.3, 0.34, 0.02); thud(140, 0.12, 0.3, 0.02); tear(0.16, 1500, 260, 0.09); boom(42, 0.7, 0.34, 0.02); rocks(0.15, 0.4, 0.05); for (let i = 0; i < 5; i++) noise(0.02, 'bandpass', rv(1250, 0.3), 0, 0.1, 5, 0.03 + i * 0.035, 0.8, 0.001); },
    // v13.9 붉은 달: 심장, 멀리서 우는 늑대, 살을 가르는 초승달
    beat() { const k = ARG.k || 1; for (const [d, q] of [[0, 1], [0.2, 0.6]]) { boom(54, 0.34, 0.4 * k * q, d, 0.9); thud(96, 0.12, 0.26 * k * q, d); } if (k > 1) { boom(50, 0.34, 0.5, 0.62); boom(50, 0.34, 0.3, 0.8); suck(1.1, 0.12, 0.1, 500); } },
    moonRise() { boom(36, 1.8, 0.42); gush(0.16, 1.2, 0.05); howl(0.2, 2.5, 0.17); howl(0.75, 2, 0.08, 1.22); toll(69.3, 0.1, 3, 0.1); },
    // 무거운 핏방울이 떨어져 터진다 / 피가 빨려 들다 뭉친다 / 몸에서 피가 줄기로 뽑힌다
    bloodFall() { const k = ARG.k || 1; suck(0.1, 0.1, 0, 700); boom(56 / k, 0.6, 0.55 * k, 0, 1.3); thud(128, 0.16, 0.44); gush(0.3 * k, 0.45, 0.01); noise(0.09, 'bandpass', 1500, 420, 0.4, 0.8, 0, 1.1, 0.002); for (let i = 0; i < 5; i++) noise(0.03, 'bandpass', rv(950, 0.3), 380, 0.13, 3, 0.1 + i * 0.055, 0.8, 0.002); },
    bloodOrb() { suck(0.8, 0.4, 0, 1300); growl(58, 0.85, 0.2, 0, 260, 760, 1.7); for (let i = 0; i < 7; i++) gush(0.06 + i * 0.016, 0.16, i * 0.11); },
    bloodDraw() { howl(0, 0.9, 0.08, 1.5); for (const d of [0.1, 0.3, 0.5]) { gush(0.24, 0.24, d); boom(62, 0.24, 0.36, d); } tear(0.5, 700, 1900, 0.12, 0.02); choir([104, 156], 0.7, 0.14, 0, 1); },
    moonSet() { howl(0, 1.4, 0.05, 0.8); gush(0.16, 0.9); boom(40, 1, 0.24, 0.3); },
    // 성채: 돌이 갈리고 일어서고 밟는다
    groan() { const k = ARG.k || 1; grind(0.9, 0.5 * k); rocks(0.13 * k, 0.5, 0.1); if (k > 1) { grind(1.3, 0.8); rocks(0.24, 1.2, 0.2); boom(44, 0.6, 0.3, 0.5); boom(44, 0.6, 0.36, 1); } },
    fortRise() { boom(32, 2, 0.62); boom(70, 0.5, 0.5); rocks(0.32, 1.5, 0.04); grind(1.5, 0.6, 0.1); for (const d of [0.25, 0.5, 0.8]) boom(58, 0.4, 0.34, d); growl(40, 1.6, 0.16, 0.2, 260, 480, 0.6); },
    fortStep() { boom(50, 0.5, 0.52); boom(92, 0.2, 0.34); rocks(0.14, 0.35, 0.03); },
    fortStomp() { suck(0.1, 0.1, 0, 500); boom(44, 1, 0.78); boom(88, 0.32, 0.6); rocks(0.28, 0.8, 0.04); },
    towerFall() { rocks(0.3, 0.3); boom(64, 0.35, 0.4); grind(0.55, 0.55, 0.08); growl(48, 0.5, 0.14, 0.12, 200, 420, 0.5); const d = 0.6; boom(40, 1.3, 0.85, d, 1.6); boom(92, 0.36, 0.7, d); thud(150, 0.16, 0.6, d); rocks(0.42, 1.2, d + 0.02); },
    wallPush() { boom(54, 0.45, 0.6); rocks(0.26, 0.4); grind(0.75, 0.9, 0.16); growl(44, 0.8, 0.16, 0.16, 220, 420, 0.8); for (const d of [0.25, 0.45, 0.65]) boom(70, 0.2, 0.3, d); },
    fortFall() { rocks(0.34, 1.6); grind(1.2, 0.6); for (const d of [0, 0.2, 0.44, 0.75]) boom(rv(60, 0.15), 0.4, 0.34, d); },
    // 멎은 숨: 느려지는 초침, 뚝 끊긴 고요, 금 가는 소리, 한꺼번에 깨지는 세상
    tick() { const k = ARG.k || 1, L = k > 1 ? [0, 0.11, 0.25, 0.44, 0.7] : [0, 0.5]; L.forEach((d, i) => { partials(i % 2 ? 1250 : 1480, [1, 1.7, 2.6], [1, 0.5, 0.3], 0.07, 0.14 * k, d, 0.9); thud(210, 0.04, 0.16 * k, d); }); if (k > 1) noise(0.7, 'bandpass', 700, 1700, 0.09, 1.2, 0, 1.2, 0.5); },
    hush() { crackle(22, 0.75, 0.2); for (let i = 0; i < 5; i++) partials(1100 + i * 260, [1, 1.53, 2.3], [1, 0.5, 0.3], 0.3, 0.07, 0.02 + i * 0.1, 1); suck(0.34, 0.34, 0, 1900); boom(40, 0.9, 0.5, 0.36, 0.5); partials(1560, [1, 1.5, 2.02], [1, 0.4, 0.2], 1.6, 0.045, 0.36, 1.8); },
    rime() { partials(rv(1500, 0.2), [1, 1.53, 2.3], [1, 0.5, 0.3], 0.24, 0.2, 0, 1.2); tear(0.12, 2400, 1000, 0.26); crackle(5, 0.14, 0.25); },
    exhale() { noise(0.9, 'bandpass', 900, 380, 0.22, 0.9, 0, 1.5, 0.12); shatter(26, 0.9, 0.11, 0.04); boom(46, 1.2, 0.6, 0.04); boom(100, 0.3, 0.44, 0.04); for (const d of [0.16, 0.3, 0.46]) shatter(8, 0.25, 0.08, d); tear(0.5, 2500, 500, 0.14, 0.04); },
    // v14 법정: 저울추가 흔들리고, 망치가 내리고, 사슬이 감기고, 새벽빛이 지나간다
    scaleTick() { const k = ARG.k || 1; for (const [d, f] of k > 1 ? [[0, 410], [0.34, 365], [0.62, 410], [0.84, 365]] : [[0, 410], [0.5, 365]]) { partials(f, [1, 2.4, 4.1], [1, 0.5, 0.3], 0.3, 0.14 * k, d, 1.2); thud(150, 0.07, 0.2 * k, d); } if (k > 1) choir([98, 147], 1.3, 0.2, 0.05, 0.5); },
    courtOpen() { for (const d of [0, 0.22]) { boom(74, 0.4, 0.55, d); thud(210, 0.12, 0.6, d); } boom(38, 1.8, 0.5, 0.45); toll(130.8, 0.2, 3.4, 0.45); choir([131, 196, 262], 2, 0.34, 0.4, 0.3); },
    gavelHit() { suck(0.1, 0.1, 0, 700); boom(50, 0.9, 0.78, 0, 1.5); thud(205, 0.15, 0.75); boom(104, 0.3, 0.55); toll(196, 0.13, 1.9, 0.01); rocks(0.18, 0.5, 0.05); },
    chainBind() { for (let i = 0; i < 12; i++) clang(rv(760, 0.2), 0.055, 0.2, i * 0.045 + Math.random() * 0.02); grind(0.45, 0.3); for (const d of [0.5, 0.8]) { clang(230, 0.16, 0.5, d); thud(120, 0.12, 0.4, d); } },
    dawnRay() { choir([196, 294, 392], 1.3, 0.4, 0, 0.25); noise(1.1, 'bandpass', 500, 2400, 0.26, 0.8, 0, 1.2, 0.5); toll(392, 0.1, 2, 0.05); boom(60, 0.8, 0.3, 0.1); },
    courtShut() { boom(60, 0.6, 0.6); thud(190, 0.14, 0.6); toll(98, 0.18, 2.8, 0.08); choir([98, 131], 1.2, 0.18, 0.05); },
    // 벼락 검: 쇠가 울고, 벼락이 내리고, 공기가 갈라진다
    bladeHum() { const k = ARG.k || 1; partials(rv(330, 0.03), [1, 1.5, 2.01, 2.98], [1, 0.6, 0.5, 0.3], 1.1, 0.09 * k, 0, 1.3); crackle(9, 0.6, 0.16 * k); if (k > 1) { thunder(0.13, 1.2, 0.2); growl(55, 1.2, 0.14, 0, 300, 900, 1.5); } },
    bladeCall() { thunder(0.62, 1.8); boom(40, 1.6, 0.8, 0.02, 1.5); clang(196, 0.24, 2, 0.05); partials(392, [1, 1.5, 2.98], [1, 0.6, 0.4], 2, 0.12, 0.05, 1.5); },
    boltSlash() { const k = ARG.k || 1; tear(0.16, 2700, 500, 0.4 * k); crackle(9, 0.14, 0.24 * k); clang(rv(520, 0.06), 0.1 * k, 0.4, 0.01); boom(84, 0.24, 0.4 * k, 0.01); },
    swordFall() { suck(0.16, 0.14, 0, 1200); thunder(0.5, 1.1, 0.02); boom(46, 1, 0.75, 0.02, 1.5); clang(165, 0.26, 1.3, 0.03); rocks(0.2, 0.5, 0.06); },
    boltChain() { for (let i = 0; i < 6; i++) { tear(0.08, 2900 - i * 180, 800, 0.3, i * 0.07); crackle(4, 0.07, 0.2, i * 0.07); partials(rv(900 + i * 90), [1, 1.6], [1, 0.4], 0.12, 0.07, i * 0.07); } thunder(0.22, 0.9, 0.35); },
    bladeEnd() { clang(147, 0.2, 1.8); crackle(14, 0.9, 0.14, 0.05); boom(54, 0.7, 0.4); thunder(0.1, 1.6, 0.35); },
    // 폭풍: 낮게 도는 바람, 하늘이 찢기고, 벼락이 꽂히고, 회오리가 달린다
    gustLow() { const k = ARG.k || 1; whoosh(1.1, 160, 620, 0.34 * k, 0, 0.8); whoosh(0.9, 420, 1300, 0.14 * k, 0.25, 1.6); if (k > 1) { whoosh(1.1, 240, 1900, 0.3, 0.5, 1.2); thunder(0.1, 1.2, 0.3); } },
    skyTear() { tear(0.9, 2400, 180, 0.6); thunder(0.5, 2, 0.12); boom(34, 2, 0.7, 0.1, 1.6); whoosh(1.6, 200, 1500, 0.4, 0.2, 0.7); howl(0.35, 2, 0.1, 0.8); },
    skyBolt() { thunder(rv(0.34, 0.1), 0.8); boom(66, 0.4, 0.45, 0.01); tear(0.14, 2600, 500, 0.3); },
    twisterRun() { growl(50, 1.7, 0.24, 0, 240, 700, 1.3); whoosh(1.8, 190, 1000, 0.5, 0, 0.6); whoosh(1.4, 500, 1900, 0.2, 0.2, 1.4); rocks(0.16, 1.3, 0.15); },
    gustOut() { suck(0.14, 0.14, 0, 900); boom(46, 0.9, 0.7, 0.05, 1.4); whoosh(0.8, 240, 2100, 0.7, 0.03, 0.6); tear(0.5, 1900, 240, 0.34, 0.04); rocks(0.16, 0.6, 0.15); },
    skyShut() { whoosh(1.3, 130, 1100, 0.4, 0, 0.7); suck(0.5, 0.24, 0, 1100); boom(44, 1.2, 0.5, 0.52); thunder(0.14, 1.6, 0.55); },
    // 별: 유리잔을 문지르는 소리, 하늘이 켜지고, 별이 지고, 빛이 꿰뚫는다
    starHum() { const k = ARG.k || 1; [0, 4, 7, 11, 14, 16, 19].slice(0, k > 1 ? 7 : 3).forEach((n, i) => partials(659 * 2 ** (n / 12), [1, 2.76, 5.4], [1, 0.3, 0.12], 1.3, 0.085 * k, i * 0.15, 1.7)); if (k > 1) choir([165, 247, 330], 1.4, 0.24, 0.1, 0.6); },
    skyLit() { boom(38, 1.8, 0.6); toll(165, 0.16, 3.2, 0.02); choir([165, 208, 247, 330], 2.2, 0.42, 0.02, 0.25); [0, 4, 7, 11, 16, 19, 23].forEach((n, i) => partials(659 * 2 ** (n / 12), [1, 2.76], [1, 0.3], 1.8, 0.08, i * 0.07, 1.6)); },
    starFall() { partials(rv(1320, 0.1), [1, 2.76, 5.4], [1, 0.4, 0.2], 0.7, 0.16, 0, 1.4); boom(78, 0.36, 0.46); noise(0.1, 'bandpass', 2400, 700, 0.3, 0.8, 0, 1.1, 0.002); },
    starBig() { suck(0.12, 0.12, 0, 1500); boom(42, 1.4, 0.88, 0, 1.7); boom(96, 0.34, 0.6); shatter(16, 0.6, 0.11, 0.02); toll(165, 0.18, 2.8, 0.02); choir([165, 247, 330], 1.5, 0.34, 0.02, 0.1); rocks(0.22, 0.7, 0.05); },
    lightArrow() { suck(0.18, 0.14, 0, 1800); thud(240, 0.09, 0.4, 0.17); tear(0.3, 3000, 700, 0.42, 0.18); boom(70, 0.5, 0.55, 0.19); partials(880, [1, 1.5, 2.76], [1, 0.5, 0.3], 1.2, 0.17, 0.19, 1.5); },
    starNet() { [0, 7, 12, 16, 19].forEach((n, i) => partials(494 * 2 ** (n / 12), [1, 2.76], [1, 0.35], 1.1, 0.15, i * 0.05, 1.4)); for (const d of [0.32, 0.62, 0.92]) { boom(90, 0.24, 0.3, d); partials(988, [1, 1.5, 2.76], [1, 0.5, 0.3], 0.35, 0.13, d); } },
    starsOut() { [19, 16, 12, 7, 4, 0].forEach((n, i) => partials(494 * 2 ** (n / 12), [1, 2.76], [1, 0.3], 1.2, 0.1, i * 0.12, 1.6)); choir([123, 165], 1.5, 0.16, 0.2); },
    godShut() { suck(0.5, 0.2, 0, 700); boom(40, 1, 0.26, 0.5); toll(69.3, 0.1, 2.6, 0.5); },
    storm() { thunder(0.2, 1.4); whoosh(1.3, 190, 760, 0.1, 0.1, 0.6); },
    blink() { suck(0.15, 0.13, 0, 1500); boom(100, 0.18, 0.13, 0.17); tone('sine', 520, 180, 0.22, 0.03, 0.17, 1.8); },
    leapUp() { boom(88, 0.18, 0.13); whoosh(0.4, 220, 1000, 0.14); },
    stance() { clang(165, 0.05, 1); tear(0.32, 1700, 900, 0.03); tone('sine', 65, 62, 0.8, 0.1, 0.03, 1.5, 0.08); },
    guardUp() { clang(140, 0.07, 0.55); boom(90, 0.16, 0.13); },
    shadow() { growl(52, 0.5, 0.24, 0, 280, 600, 0.6); suck(0.3, 0.22); whisper(3, 0.3, 0.06); },
    smoke() { suck(0.05, 0.16); noise(0.8, 'lowpass', 800, 160, 0.18, 0.7, 0.03, 1.2, 0.05, brown); boom(84, 0.2, 0.12); },
    erupt() { boom(54, 0.5, 0.3); rocks(0.17, 0.45, 0.02); },
    golem() { grind(0.7, 0.24); boom(48, 0.7, 0.3, 0.6); rocks(0.12, 0.4, 0.6); growl(46, 0.9, 0.1, 0.65, 300, 560); },
    golemRoar() { growl(56, 1, 0.24, 0, 390, 820); boom(58, 0.3, 0.18, 0.05); },
    beast() { growl(84, 0.5, 0.32, 0, 520, 1150, 0.65); whoosh(0.4, 220, 850, 0.12); },
    spiritKing() { choir([98, 147, 196, 233], 1.9, 0.18); toll(98, 0.07, 2.2, 0.15); },
    ultCharge() { suck(0.78, 0.26, 0, 1700); choir([73, 110, 147], 0.9, 0.17, 0, 0.8); tone('sawtooth', 55, 165, 0.8, 0.04, 0, 1.3, 0.35); },
    ult() { boom(46, 1.1, 0.34); noise(0.8, 'lowpass', 2400, 90, 0.26, 1, 0, 1.6); boom(40, 1.2, 0.2, 0.2); },
    ultEl() { voice(ARG.el, 1.3, 0.03); },
    // 솟는 기둥: 성질마다 다르다
    pillar() { const el = ARG.el || 'none';
      if (el === 'bolt' || el === 'flash') { thunder(0.55, 1.3); boom(50, 0.5, 0.17, 0.02); return; }
      boom(50, 0.55, el === 'wind' || el === 'holy' ? 0.12 : 0.19);
      if (el === 'fire') { suck(0.05, 0.2); flames(0.6, 1); growl(44, 0.8, 0.14, 0.03, 330, 700, 0.7); }
      else if (el === 'ice') { [0, 0.07, 0.15].forEach((d, i) => { noise(0.06, 'bandpass', 1500 + i * 250, 700, 0.2, 1.4, d, 1, 0.001); }); shatter(9, 0.3, 0.11, 0.04); partials(220, [1, 1.73, 2.61, 3.9], [1, 0.6, 0.35, 0.15], 1.2, 0.09, 0.05, 1.8); shatter(9, 0.35, 0.08, 0.62); }
      else voice(el, 2, 0.01); },
    // ---- 보스 ----
    // 큰 기술 예고: 단계마다 다른 목소리
    tell() { const n = BST(); if (!n) return old.tell(); const P = 0.17;
      [0, () => { growl(52, 0.75, P); clang(118, 0.03, 0.5, 0.1); }, () => { growl(66, 0.8, P * 0.7, 0, 300, 560, 0.5); crackle(6, 0.4, 0.06, 0.1); }, () => { gush(0.09, 0.45); tone('sine', 98, 92, 0.9, 0.1, 0, 1.8, 0.1); },
        () => { tear(0.4, 1900, 1100, 0.06); clang(196, 0.045, 0.8, 0.3); growl(60, 0.5, P * 0.6); }, () => { whisper(8, 0.6, 0.06); choir([98, 104, 147], 0.9, 0.12); }, () => { flames(0.13, 0.6); growl(47, 0.8, P); },
        () => { suck(0.4, 0.17); growl(44, 0.8, P * 0.8, 0.1, 240, 480, 0.5); }, () => { shatter(5, 0.4, 0.07); choir([220, 233, 330], 0.9, 0.08); }, () => { suck(0.5, 0.22, 0, 600); tone('sine', 49, 36, 0.9, 0.16, 0.2, 1.6, 0.2); }, () => { choir([73, 110, 116], 1.1, 0.16); growl(39, 0.9, P * 0.7, 0.1, 230, 460); }][n](); },
    // 휘둘러 베기: 1단계는 도끼에 공기가 갈라지고, 4단계는 날카로운 칼
    bSwing() { const n = BST(), big = n !== 4 && n !== 8; if (big) { tear(0.42, 1400, 150, 0.24); whoosh(0.55, 130, 620, 0.24, 0, 0.6); boom(56, 0.45, 0.26, 0.1); if (n === 1) clang(98, 0.05, 0.9, 0.12); } else { tear(0.24, 2300, 420, 0.17); whoosh(0.32, 300, 1500, 0.17); clang(n === 8 ? 420 : 262, 0.05, 0.9, 0.04); boom(76, 0.22, 0.14, 0.06); }
      if (n === 7) growl(46, 0.5, 0.08, 0.03, 260, 520); },
    // 땅·물·불… 이 솟거나 떨어지는 충격. k = 크기(0.5~2), 이어지는 갈래(ch)는 작게
    bHit() { const kd = ARG.kd, k = Math.min(1.5, Math.max(0.55, (ARG.r || 80) / 85)) * (ARG.ch ? 0.62 : 1), P = 0.21 * k;
      boom(rv(kd === 'glass' || kd === 'blade' ? 68 : 45), 0.35 + 0.3 * k, P);
      if (kd === 'stone') { rocks(0.2 * k, 0.5); if (BST() === 1) clang(104, 0.05 * k, 0.8); }
      else if (kd === 'poison') { growl(58, 0.6, 0.1 * k, 0, 300, 560, 0.5); gush(0.09 * k, 0.4); crackle(8, 0.3, 0.07 * k); }
      else if (kd === 'water') gush(0.24 * k, 0.6); else if (kd === 'blade') { clang(rv(240), 0.09 * k, 1); tear(0.15, 2300, 800, 0.09 * k); }
      else if (kd === 'candle') { flames(0.1 * k, 0.5); choir([116, 123], 0.7, 0.1 * k, 0, 0.1); } else if (kd === 'fire') { flames(0.26 * k, 0.8); if (BST() === 6) clang(131, 0.07 * k, 1.1); }
      else if (kd === 'shadow') { growl(43, 0.8, 0.17 * k, 0, 250, 500, 0.5); whisper(3, 0.4, 0.03 * k); } else if (kd === 'glass') shatter(Math.round(10 * k) + 3, 0.5, 0.085 * k);
      else if (kd === 'void') { tone('sine', 130, 31, 0.9, 0.24 * k, 0, 1.8, 0.004); suck(0.25, 0.14 * k, 0.05, 500); } else if (kd === 'night') { toll(73, 0.09 * k, 1.8); choir([73, 78], 0.9, 0.1 * k, 0, 0.08); } },
    // 돌진: 땅을 박차는 쿵 → 거구가 밀고 지나가는 바람
    bDash() { const n = BST(); boom(52, 0.4, 0.3); tear(0.45, 900, 170, 0.15, 0.03); whoosh(0.55, 120, 560, 0.24, 0.02, 0.6); if (n === 1 || n === 4 || n === 6) clang(110, 0.05, 0.5, 0.04); if (n === 3) gush(0.16, 0.5); if (n === 6) flames(0.15, 0.5); if (n === 7 || n === 9) growl(46, 0.5, 0.12); },
    wave() { const n = BST(); if (!n) return old.wave(); boom(44, 0.8, 0.22); noise(0.9, 'lowpass', 700, 70, 0.15, 0.8, 0, 1.7, 0.05, brown); if (n === 1) { clang(98, 0.08, 1.1); rocks(0.12, 0.4); } else if (n === 5) { choir([98, 104, 139], 1, 0.13, 0, 0.1); whisper(4, 0.4, 0.04); } else if (n === 6) { clang(123, 0.09, 1.2); flames(0.16, 0.6); } else if (n === 8) shatter(9, 0.5, 0.06); else if (n === 9) tone('sine', 110, 33, 1, 0.2, 0, 1.8); else if (n === 10) toll(73, 0.12, 2.4); },
    bell() { boom(49, 0.7, 0.2); toll(147, 0.15, 2.4); clang(294, 0.03, 0.4); },
    throwShot() { const n = BST(); if (!n) return old.throwShot(); boom(82, 0.2, 0.15); tear(0.25, 1500, 320, 0.09); whoosh(0.3, 240, 1000, 0.11); if (n === 6) flames(0.13, 0.4); else if (n === 8) shatter(4, 0.2, 0.045); else if (n === 5 || n === 7) whisper(3, 0.2, 0.05); else if (n >= 9) tone('sine', 150, 55, 0.4, 0.1, 0, 1.6); },
    summon() { choir([82, 87, 123], 1.3, 0.16, 0, 0.5); suck(0.8, 0.14, 0, 700); boom(50, 0.6, 0.2, 0.85); growl(54, 0.6, 0.08, 0.85, 300, 600); },
    enemyCircle() { const d = Math.min(1.4, Math.max(0.3, ARG.d || 0.8)); suck(d * 0.85, 0.16, 0, 600); tone('sine', 55, 65, 0.3, 0.09, 0, 1.6, d * 0.85); if (BST()) whisper(4, d, 0.035); },
    parry() { tear(0.36, 2300, 1300, 0.07); clang(330, 0.075, 1.4, 0.12); tone('sine', 82, 80, 1, 0.1, 0.1, 1.5, 0.1); },
    // 첫 등장·페이즈가 넘어갈 때의 포효
    bRoar() { const n = BST() || 1, second = ARG.p; boom(38, 1.4, second ? 0.22 : 0.15);
      [0, () => { growl(56, 1.7, 0.36, 0.05); clang(92, 0.09, 1.6); if (second) rocks(0.2, 0.9, 0.3); }, () => { growl(74, 1.8, 0.24, 0.05, 300, 620, 0.42); toll(82, 0.09, 2.6); crackle(14, 1, 0.09, 0.2); }, () => { toll(110, 0.17, 3); toll(116, 0.07, 2.6, 0.12); gush(0.2, 1.1, 0.2); growl(48, 1.4, 0.14, 0.3, 260, 520); },
        () => { tear(0.6, 2300, 900, 0.11); clang(220, 0.1, 1.8, 0.4); growl(64, 1.4, 0.27, 0.35, 480, 1050); }, () => { choir([98, 104, 147, 156], 2.1, 0.27, 0, 0.25); whisper(16, 1.5, 0.08); toll(98, 0.07, 2.4, 0.3); }, () => { clang(110, 0.14, 1.8); clang(114, 0.1, 1.4, 0.36); flames(0.28, 1.6, 0.1); growl(46, 1.6, 0.32, 0.3, 380, 800); },
        () => { suck(0.5, 0.25); growl(41, 2, 0.32, 0.4, 250, 520, 0.5); whisper(8, 1.3, 0.05, 0.4); }, () => { shatter(22, 1.1, 0.1); choir([220, 233, 330, 349], 2, 0.17, 0.15, 0.2); toll(233, 0.05, 2.4, 0.1); }, () => { suck(0.9, 0.34, 0, 700); boom(33, 1.6, 0.36, 0.95); growl(36, 1.7, 0.28, 0.95, 220, 430, 0.5); }, () => { toll(65, 0.19, 3.6); choir([65, 98, 104, 131], 2.6, 0.29, 0.1, 0.25); growl(37, 1.7, 0.2, 0.5, 240, 480); }][n](); },
  });
  // 소리별 최소 간격(초)과 연속 재생 시 줄어드는 정도
  const GAP = { boltSlash: 0.07, skyBolt: 0.09, starFall: 0.05, gavelHit: 0.1, swordFall: 0.1, beat: 0.5, bloodFall: 0.07, towerFall: 0.2, groan: 0.5, fortStep: 0.2, fortStomp: 0.3, tick: 0.4, rime: 0.06, godHand: 0.1, godPalm: 0.12, prayer: 0.5, pillar: 0.07, bSwing: 0.12, bHit: 0.085, bDash: 0.2, bRoar: 1, totemTick: 0.35, spiritShot: 0.15, bite: 0.12, golemPunch: 0.2, swingLight: 0.05, swingHeavy: 0.08, burst: 0.07, launch: 0.09, blade: 0.08, zap: 0.08, throwShot: 0.12, circle: 0.1, enemyCircle: 0.2, ignite: 0.25, freeze: 0.25, pool: 0.3, wave: 0.15, erupt: 0.1, cleave: 0.1, step: 0.12, winded: 1.8, crackle: 0, drip: 0, hit: 0.06, hitMetal: 0.06, hitStone: 0.06, block: 0.08, swing: 0.06, hurt: 0.15, kill: 0.08, tell: 0.2, slam: 0.1, pickup: 0.15, potion: 0.6, fire: 1, door: 0.8, fog: 1, bossDie: 1.5, death: 2, just: 0.15 };
  const LOW = { ignite: 1, freeze: 1, throwShot: 1, step: 1, crackle: 1, drip: 1, ui: 1, lock: 1 };   // 동시에 많이 날 때 먼저 빠지는 소리
  // ---- v13.12 구운 소리: 폰에서 소리를 만들지 않는다. tools/fig/sound.js가 모든 소리를 미리 그려 snd/sfx.pack 하나에 담고(차례표는 snddata.js), 여기서는 완성된 소리를 틀기만 한다 ----
  const near = (L, x) => L.reduce((a, b) => Math.abs(b - x) < Math.abs(a - x) ? b : a);
  const ELS = ['none', 'holy', 'dark', 'blood', 'earth', 'fire', 'ice', 'bolt', 'curse', 'shadow', 'poison', 'wind', 'flash'], KDS = ['stone', 'poison', 'water', 'blade', 'candle', 'fire', 'shadow', 'glass', 'void', 'night'], BK = [0.5, 1, 1.75, 2.75], DS = [0.3, 0.5, 0.8, 1.1, 1.4], KS = [0.42, 0.9, 1.2, 1.6], MANY = { hit: 3, hitMetal: 3, hitStone: 3, step: 3, swingLight: 3, swingHeavy: 3, block: 2, kill: 2, crackle: 4, drip: 3 };
  const el1 = a => ELS.includes(a.el) ? a.el : 'none';
  // 부르는 값이 조금씩 달라도 같은 소리로 모은다: [붙는 값, 크기]
  const FORM = { burst: a => [{ el: el1(a), k: near(BK, a.k || 1) }, 1], launch: a => [{ el: el1(a), n: 2 }, Math.min(1.5, 0.75 + (a.n || 1) * 0.09) / 0.93], cleave: a => [{ el: el1(a) }, 1], pillar: a => [{ el: el1(a) }, 1], ultEl: a => [{ el: el1(a) }, 1], blade: a => [{ n: Math.min(4, a.n || 1) }, 1], circle: a => [{ d: near(DS, a.d || 0.8) }, 1], enemyCircle: a => [{ d: near(DS, a.d || 0.8), st: BST() ? 1 : 0 }, 1],
    prayer: a => { const k = near([0.42, 0.9, 1.6], a.k || 1); return [{ k, n: k > 1 ? (a.n < 7 ? 5 : 9) : k > 0.5 ? 11 : 12 }, 1]; }, beat: a => [{ k: near(KS, a.k || 1) }, 1], groan: a => [{ k: near(KS, a.k || 1) }, 1], tick: a => [{ k: near(KS, a.k || 1) }, 1], scaleTick: a => [{ k: near(KS, a.k || 1) }, 1], bladeHum: a => [{ k: near(KS, a.k || 1) }, 1], gustLow: a => [{ k: near(KS, a.k || 1) }, 1], starHum: a => [{ k: near(KS, a.k || 1) }, 1], boltSlash: a => [{}, a.k || 1], bloodFall: a => [{ k: near([1, 1.4], a.k || 1) }, 1],
    bHit: a => [{ kd: KDS.includes(a.kd) ? a.kd : 'stone', r: (a.r || 80) < 90 ? 60 : 125, st: a.kd === 'stone' && BST() === 1 ? 1 : a.kd === 'fire' && BST() === 6 ? 6 : 0 }, a.ch ? 0.62 : 1], bRoar: a => [{ st: BST() || 1, p: a.p ? 1 : 0 }, 1] };
  for (const k of ['tell', 'wave', 'throwShot', 'bSwing', 'bDash']) FORM[k] = () => [{ st: BST() }, 1];
  const keyOf = (k, a) => k + Object.keys(a).sort().map(q => '|' + q + a[q]).join('');
  const B = {}, LINE = [], miss = {}; let busy = false, pack = null, packBad = false, dec = null, sig = '';
  const b64 = t => { const s = atob(t), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; };
  const load = f => typeof SNDIN !== 'undefined' && SNDIN[f] ? Promise.resolve(b64(SNDIN[f])) : fetch('snd/' + f + '?v=' + SNDX.v).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); });
  // 24000Hz로 푼다: 기억 공간이 절반이고, 어차피 높은 소리는 거른다
  function decode(ab) { dec = dec || new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 24000); return new Promise((y, n) => { const r = dec.decodeAudioData(ab, y, n); if (r && r.catch) r.catch(n); }); }
  const fetchPack = (left = 4) => load('sfx.pack').then(b => { pack = b; sig = ''; next(); }, () => { if (left) setTimeout(fetchPack, 1500, left - 1); else packBad = true; });
  if (typeof SNDX !== 'undefined') fetchPack(); else packBad = true;
  function want(q, first) { if (B[q] || !SNDX.sfx[q]) return; B[q] = { buf: null }; LINE[first ? 'unshift' : 'push'](q); next(); }
  function next() {
    if (busy || !pack || !LINE.length) return; busy = true; const q = LINE.shift(), [at, len] = SNDX.sfx[q], done = () => { busy = false; setTimeout(next, 12); };
    decode(pack.slice(at, at + len)).then(b => { const c = B[q]; c.buf = b; if (c.due && performance.now() - c.due[0] < 220) fire(q, c.due[1]); c.due = null; done(); }, e => { errN++; lastErr = 'decode ' + q; done(); });
  }
  function fire(q, g, delay = 0) { const n = ac.createBufferSource(), v = ac.createGain(); n.buffer = B[q].buf; n.playbackRate.value = rv(1, 0.045); v.gain.value = g * SNDX.sfx[q][2]; n.connect(v); v.connect(out); n.start(delay ? ac.currentTime + delay : 0); }
  // 지금 쓰일 만한 소리를 한가할 때 풀어 둔다: 늘 쓰는 것 + 낀 스킬의 성질 + 이 단계의 보스
  function prep() {
    if (!ac || typeof SNDX === 'undefined' || typeof S === 'undefined' || !S) return; const st = S.mode === 'dungeon' ? S.stage : 0, els = ['none', ...(typeof LOADOUT === 'undefined' ? [] : LOADOUT.skills.flat().filter(x => ELS.includes(x)))], z = st + els.join(); if (z === sig) return; sig = z;
    const big = new Set(['prayer', 'godEye', 'godHand', 'godPalm', 'godShut', ...(typeof POW === 'undefined' ? [] : Object.values(POW).flatMap(q => [...(q.warm || []), q.call]))]);
    for (const q in SNDX.sfx) { const [k, ...r] = q.split('|'), e = r.find(x => x.startsWith('el')), s = r.find(x => x.startsWith('st')); if (big.has(k) || (e && !els.includes(e.slice(2))) || (s && +s.slice(2) && +s.slice(2) !== st && !(k === 'enemyCircle' && st))) continue; want(q); }
  }
  function one(k, a, g, delay = 0) {
    const [f, m] = (FORM[k] || (() => [{}, 1]))(a); if (MANY[k]) f.v = Math.floor(Math.random() * MANY[k]); const q = keyOf(k, f);
    if (packBad || !SNDX.sfx[q]) { miss[q] = 1; echo(); ARG = { ...a, ...f }; G = g * m; SFX[k](); ARG = {}; G = 1; return; }
    want(q, 1); if (B[q].buf) fire(q, g * m, delay); else B[q].due = [performance.now(), g * m];
  }
  // 굽는 도구용: 만들 소리 목록과, 소리 하나를 그리는 일
  function sheet() { const L = [], x = (k, ...o) => { let r = [{}]; for (const [n, vs] of o) r = r.flatMap(a => vs.map(v => ({ ...a, [n]: v }))); for (const a of r) L.push([k, a]); }, st = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], E = ['el', ELS];
    const V = { burst: [E, ['k', BK]], launch: [E, ['n', [2]]], cleave: [E], pillar: [E], ultEl: [['el', ELS.slice(1)]], blade: [['n', [1, 2, 3, 4]]], circle: [['d', DS]], enemyCircle: [['d', DS], ['st', [0, 1]]], beat: [['k', KS]], groan: [['k', KS]], tick: [['k', KS]], scaleTick: [['k', KS]], bladeHum: [['k', KS]], gustLow: [['k', KS]], starHum: [['k', KS]], bloodFall: [['k', [1, 1.4]]], bRoar: [['st', st], ['p', [0, 1]]], tell: [['st', [0, ...st]]], wave: [['st', [0, ...st]]], throwShot: [['st', [0, ...st]]], bSwing: [['st', [0, ...st]]], bDash: [['st', [0, ...st]]] };
    for (const k in SFX) if (k === 'prayer') for (const [q, n] of [[1.6, 9], [1.6, 5], [0.9, 11], [0.42, 12]]) L.push([k, { k: q, n }]); else if (k === 'bHit') { x(k, ['kd', KDS], ['r', [60, 125]], ['st', [0]]); x(k, ['kd', ['stone']], ['r', [60, 125]], ['st', [1]]); x(k, ['kd', ['fire']], ['r', [60, 125]], ['st', [6]]); } else if (MANY[k]) x(k, ['v', [...Array(MANY[k]).keys()]]); else x(k, ...(V[k] || []));
    return L.map(([k, a]) => [keyOf(k, a), k, a]); }
  function paint(k, a, sec = 6) { const R = 24000, oc = new OfflineAudioContext(2, sec * R, R), sv = [ac, out, verb, G, ARG, white, brown];
    try { ac = oc; white = mkNoise(2.5, false); brown = mkNoise(4, true); out = oc.createGain(); out.connect(oc.destination); verb = oc.createConvolver(); const L = Math.floor(R * 2.2), ir = oc.createBuffer(2, L, R); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 2.6) * (i < 300 ? i / 300 : 1); } verb.buffer = ir; const w = oc.createGain(); w.gain.value = 0.28; verb.connect(w); w.connect(out); G = 1; ARG = a; SFX[k](); }
    finally { [ac, out, verb, G, ARG, white, brown] = sv; }
    return oc.startRendering(); }
  function play(k, arg) {
    if (!on() || !SFX[k]) return;
    const t = ac.currentTime; if (t - (last[k] ?? -9) < (GAP[k] ?? 0.045)) return;
    for (let i = ends.length - 1; i >= 0; i--) if (ends[i] < t) ends.splice(i, 1);
    if (ends.length >= (LOW[k] ? 8 : 16)) return;   // 동시 재생 제한
    rep[k] = t - (last[k] ?? -9) < 0.35 ? Math.min((rep[k] || 0) + 1, 4) : 0;   // 짧게 연달아 나면 점점 작게
    last[k] = t; ends.push(t + 0.4); const g = Math.pow(0.8, rep[k]);
    if (DUCK[k] && typeof MUS !== 'undefined') MUS.duck(DUCK[k]);   // v8.0: 큰 효과음이면 배경음악을 잠깐 낮춘다
    cnt[k] = (cnt[k] || 0) + 1; try { one(k, arg || {}, g); if (k === 'ult' && typeof LOADOUT !== 'undefined') [...new Set(LOADOUT.skills.map(s => s && s[1]).filter(e => e && e !== 'none'))].slice(0, 3).forEach((el, i) => one('ultEl', { el }, g * (1 - i * 0.15), i * 0.11)); } catch (e) { errN++; lastErr = k + ': ' + e.message; }
  }
  const DUCK = { moonRise: 0.5, fortRise: 0.4, fortStomp: 0.6, exhale: 0.4, godEye: 0.35, godHand: 0.6, godPalm: 0.35, pillar: 0.45, bSwing: 0.5, bHit: 0.45, bDash: 0.5, bRoar: 0.2, wave: 0.5, bell: 0.45, hit: 0.55, hitMetal: 0.5, hitStone: 0.55, block: 0.55, hurt: 0.4, just: 0.3, parry: 0.3, slam: 0.5, bossDie: 0.25, ult: 0.3, burst: 0.6, death: 0.3, tell: 0.6 };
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
      bed = { n, g, lv: -1 };
    }
    if (bed.lv !== level) { bed.lv = level; bed.g.gain.setTargetAtTime(Math.max(0.0001, level), ac.currentTime, 1.5); }
  }
  let stepD = 0, px = null, py = null, dripT = 3, crT = 0, wasWinded = false;
  function tick(dt) {
    if (!on() || typeof S === 'undefined' || !S || !S.p) return;
    const p = S.p, dun = S.mode === 'dungeon'; prep();
    bedOn(S.dead ? 0.006 : dun ? (drone ? 0.03 : 0.045) : 0.02);
    // 걸음: 그림의 발이 닿을 때(figs.js footfall, 구르는 중엔 없음)
    if (px != null) { const d = Math.hypot(p.x - px, p.y - py); if (S.footfall) { S.footfall = false; if (d < 40 && !(p.dodging > 0) && !S.dead) play('step'); } }
    px = p.x; py = p.y;
    // 숨이 찼을 때 한 번
    const w = (p.winded || 0) > 0; if (w && !wasWinded) play('winded'); wasWinded = w;
    // 동굴 물방울(던전, 보스방 아님)
    if (dun && !drone && (dripT -= dt) <= 0) { dripT = 2.5 + Math.random() * 5; play('drip'); }
    // 화톳불 곁 타닥임(가까울수록 자주)
    if (typeof spots !== 'undefined') {
      let near = 1e9; for (const s of spots) if (s.id === 'fire') near = Math.min(near, Math.hypot(s.x - p.x, s.y - p.y));
      if (near < 320 && (crT -= dt) <= 0) { crT = 0.25 + Math.random() * 0.6 + near / 200; try { one('crackle', {}, Math.max(0.15, 1 - near / 320)); } catch (e) { errN++; lastErr = 'crackle: ' + e.message; } }
    }
  }
  return {
    unlock() { if (!init()) return; if (ac.state === 'suspended') ac.resume(); },
    play,
    hit(e) { play(matOf(e)); },
    burst(el, R) { play('burst', { el: el || 'none', k: Math.max(0.4, Math.min(3, (R || 80) / 110)) }); },
    tick,
    setVol() { if (!ac) return; out.gain.setTargetAtTime(vol() * 0.8, ac.currentTime, 0.05); if (!vol()) { SND.boss(false); } else if (ac.state === 'suspended') ac.resume(); },
    // v8.0: 보스방의 낮은 울림은 배경음악(music.js 보스곡)이 맡는다. 여기선 보스방 표시와 메아리 길이만
    boss(start) {
      if (!ac) return;
      drone = start ? true : null;
    },
    phase2() { play('bRoar', { p: 1 }); },   // 보스 페이즈가 넘어갈 때(단계마다 다른 포효)
    get ctx() { return ac; },
    get bus() { return mcomp; },
    warm(L) { if (ac && !packBad) for (const [k, a] of L) { const [f] = (FORM[k] || (() => [{}]))(a || {}); want(keyOf(k, f)); } },   // 곧 쓸 큰 소리를 미리 구워 둔다
    load, decode, sheet, paint, miss,   // miss: 구워 두지 않아 그 자리에서 만든 소리(시험용, 비어 있어야 한다)
    get baked() { return Object.keys(B).filter(k => B[k].buf).length; },
    get ready() { return !!ac; },
    get plays() { return cnt; },   // 시험용
    get errors() { return errN ? errN + ' (' + lastErr + ')' : 0; },   // 시험용
  };
})();
