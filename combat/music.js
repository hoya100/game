// 배경음악 v8.0(v8.1 보스곡 빠르게): 파일 없이 Web Audio로 코드 합성(다른 게임의 음악·소리 파일은 쓰지 않음).
// 마을 = 화톳불 곁의 잔잔하고 쓸쓸한 저음 패드 + 드문 선율 / 던전 = 아주 느린 저음 울림 + 긴 메아리 속에 가끔 떨어지는 음
// 보스 = 느린 북 + 낮은 현이 쌓는 단조 반복(페이즈가 오르면 빨라지고 한 겹씩 더해짐).
// 효과음을 가리지 않게 작게 깔고, 타격 같은 큰 소리가 나면 잠깐 더 낮춘다. 바뀔 때는 천천히 엇갈려 페이드, 죽음·결과 화면에선 잦아든다.
// 일시정지 → 설정의 "음악"(끔/작게/보통, PREF.music 0~2, 저장).
'use strict';
const MUS = (() => {
  const LV = { 0: 0, 1: 0.5, 2: 1 };   // PREF.music 단계
  const BASE = 0.55;                    // 보통일 때 음악 전체 배율(아래 각 소리 크기에 곱함)
  const level = () => (LV[PREF.music ?? 2] ?? 1) * BASE;
  let ac = null, bus = null, duckG = null, rv = null, noiseBuf = null, timer = null;
  let duckT = -9, duckK = 1, cur = null, curName = null, errN = 0, lastErr = '';
  const mtof = n => 440 * Math.pow(2, (n - 69) / 12);
  const pick = a => a[Math.floor(Math.random() * a.length)];

  // ---- 연결: 트랙 → (덕킹) → 어둡게 → SND 압축기. 잔향은 음악 전용 ----
  function graph(ctx, dest) {
    const saved = { ac, bus, duckG, rv, noiseBuf };
    ac = ctx;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800; lp.Q.value = 0.4; lp.connect(dest);
    duckG = ac.createGain(); duckG.gain.value = 1; duckG.connect(lp);
    bus = ac.createGain(); bus.gain.value = 1; bus.connect(duckG);
    rv = ac.createConvolver(); const len = Math.floor(ac.sampleRate * 4), b = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) { const k = i / len; d[i] = (Math.random() * 2 - 1) * Math.pow(1 - k, 3) * (i < 1200 ? i / 1200 : 1); } }
    rv.buffer = b; const rg = ac.createGain(); rg.gain.value = 0.5; rv.connect(rg); rg.connect(bus);
    const nl = ac.sampleRate; noiseBuf = ac.createBuffer(1, nl, ac.sampleRate); const nd = noiseBuf.getChannelData(0);
    let l = 0; for (let i = 0; i < nl; i++) { l = (l + 0.04 * (Math.random() * 2 - 1)) / 1.04; nd[i] = l * 3; }
    return saved;
  }

  // ---- 악기 ----
  // 길게 부푸는 패드·현: 톱니/세모 두 개를 살짝 어긋나게 + 저역통과
  function voice(dest, type, f, t, a, hold, r, peak, cut, det = 6) {
    const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.setValueAtTime(peak, t + a + hold); g.gain.linearRampToValueAtTime(0, t + a + hold + r);
    const fl = ac.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = cut; fl.Q.value = 0.4; fl.connect(g); g.connect(dest);
    for (const d of [-det, det]) { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = d; o.connect(fl); o.start(t); o.stop(t + a + hold + r + 0.05); }
  }
  // 떨어지는 한 음(종처럼 맑지 않게, 둥근 사인 + 옅은 배음)
  function pluck(dest, f, t, peak, dec = 3) {
    [[1, 1, dec], [2.01, 0.25, dec * 0.4], [3.98, 0.06, dec * 0.2]].forEach(([r, k, d]) => {
      const o = ac.createOscillator(); o.type = 'sine'; o.frequency.value = f * r;
      const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak * k, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(dest); o.start(t); o.stop(t + d + 0.05);
    });
  }
  // 낮은 북: 몸통(폰 스피커에서도 들리게 110Hz대 겹) + 짧은 가죽 소리
  function drum(dest, t, peak) {
    [[68, 38, 0.7, 1], [128, 84, 0.22, 0.5]].forEach(([f0, f1, d, k]) => {
      const o = ac.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d);
      const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak * k, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(dest); o.start(t); o.stop(t + d + 0.05);
    });
    const n = ac.createBufferSource(); n.buffer = noiseBuf; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 380;
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak * 0.5, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    n.connect(f); f.connect(g); g.connect(dest); n.start(t, Math.random() * 0.7); n.stop(t + 0.25);
  }

  // ---- 트랙: 각자 음량 노드를 갖고, 이벤트를 조금씩 미리 예약한다 ----
  function track(wet, cont) {
    const g = ac.createGain(); g.gain.value = 0.0001; g.connect(bus); const d = ac.createGain(); d.gain.value = 0.0001; d.connect(bus);   // d: 미리 구운 마디(메아리까지 담겨 있다)
    const s = ac.createGain(); s.gain.value = wet; g.connect(s); s.connect(rv);
    const T = { g, d, wet, nodes: [], next: ac.currentTime + 0.1, step: 0, alive: true };
    if (cont) cont(T);
    return T;
  }
  function stopTrack(T, fade) {
    T.alive = false; const t = ac.currentTime;
    for (const q of [T.g, T.d]) { q.gain.cancelScheduledValues(t); q.gain.setValueAtTime(Math.max(0.0001, q.gain.value), t); q.gain.setTargetAtTime(0.0001, t, fade / 3); }
    const c = ac; setTimeout(() => { try { T.nodes.forEach(o => o.stop()); T.g.disconnect(); T.d.disconnect(); } catch (e) {} }, (fade + 4.5) * 1000);
    void c;
  }

  // v13.8 마디 굽기: 목소리·현을 수십 개씩 그때그때 만들면 폰에서 끊긴다. 마디마다 한 번 그려 두고 완성된 소리 하나로 튼다(아직이면 그때만 바로 연주)
  const CH = {}, CQ = []; let cbusy = false;
  function chunk(T, key, t, sec, fn) { const c = CH[key]; if (c && c.buf && !T.off) { const n = ac.createBufferSource(); n.buffer = c.buf; n.connect(T.d); n.start(t); return; } fn(T.g, t); if (!T.off) bakeCh(key, sec, T.wet, fn); }
  function bakeCh(key, sec, wet, fn) { if (CH[key]) return; CH[key] = { buf: null }; CQ.push([key, sec, wet, fn]); nextCh(); }
  function nextCh() {
    if (cbusy || !CQ.length) return; cbusy = true; const [key, sec, wet, fn] = CQ.shift(), done = () => { cbusy = false; setTimeout(nextCh, 60); };
    try { const R = 24000, OC = window.OfflineAudioContext || window.webkitOfflineAudioContext, oc = new OC(2, Math.ceil((sec + 3.6) * R), R), sv = { ac, bus, duckG, rv, noiseBuf };
      try { ac = oc; const len = R * 4, b = oc.createBuffer(2, len, R), g = oc.createGain(), s = oc.createGain(), rg = oc.createGain(); rv = oc.createConvolver(); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3) * (i < 600 ? i / 600 : 1); } rv.buffer = b; rg.gain.value = 0.5; s.gain.value = wet; g.connect(oc.destination); g.connect(s); s.connect(rv); rv.connect(rg); rg.connect(oc.destination); fn(g, 0.0); }
      finally { ({ ac, bus, duckG, rv, noiseBuf } = sv); }
      oc.startRendering().then(b => { CH[key].buf = b; done(); }, done);
    } catch (e) { errN++; lastErr = 'bake ' + e.message; done(); }
  }

  // 마을: A 단조 i–VI–iv–v, 한 화음에 9초. 선율은 화음 둘에 한 번꼴로 2~3음
  const TOWN_CH = [[45, 52, 57, 60], [41, 48, 57, 60], [38, 50, 53, 57], [40, 47, 52, 55]];
  const TOWN_MEL = [57, 60, 62, 64, 67, 69];
  function town() {
    return track(0.55, T => { T.sched = (t0, t1) => {
      while (T.next < t1) {
        const t = T.next, ch = TOWN_CH[T.step % 4], D = 9;
        ch.forEach((n, i) => voice(T.g, i ? 'triangle' : 'sawtooth', mtof(n), t, 3.2, D - 4.4, 4.2, i ? 0.022 : 0.016, i ? 700 : 380, 7));
        if (T.step % 2 === 1 || Math.random() < 0.3) {   // 드문 선율: 위에서 아래로 흘러내림
          let at = t + 1.5 + Math.random() * 2, n = pick(TOWN_MEL.slice(2));
          for (let k = 0, m = 2 + (Math.random() < 0.4 ? 1 : 0); k < m; k++) { pluck(T.g, mtof(n), at, 0.05 - k * 0.008, 3.2); at += 1.1 + Math.random() * 1.2; n = TOWN_MEL[Math.max(0, TOWN_MEL.indexOf(n) - 1 - (Math.random() < 0.3 ? 1 : 0))] ?? 57; }
        }
        T.next += D; T.step++;
      }
    }; });
  }
  // 던전: D2 낮은 울림(천천히 숨 쉬는 필터) + 5도, 가끔 떨어지는 음, 아주 가끔 낮게 부푸는 화음
  const DUN_FALL = [62, 65, 67, 69, 70, 74];
  function dungeon() {
    return track(0.75, T => {
      const t = ac.currentTime;
      [[38, 0.05, 'sawtooth'], [45, 0.018, 'triangle'], [26, 0.04, 'sine']].forEach(([n, pk, ty]) => {
        const o = ac.createOscillator(); o.type = ty; o.frequency.value = mtof(n); o.detune.value = Math.random() * 6 - 3;
        const fl = ac.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 240; fl.Q.value = 0.6;
        const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 0.045 + Math.random() * 0.03; lg.gain.value = 90; lfo.connect(lg); lg.connect(fl.frequency);
        const g = ac.createGain(); g.gain.value = pk; o.connect(fl); fl.connect(g); g.connect(T.g); o.start(t); lfo.start(t); T.nodes.push(o, lfo);
      });
      T.next = t + 4 + Math.random() * 4;
      T.sched = (t0, t1) => {
        while (T.next < t1) {
          const at = T.next;
          if (T.step % 4 === 3) [50, 57].forEach(n => voice(T.g, 'triangle', mtof(n), at, 4, 2, 5, 0.014, 500, 5));   // 낮게 부풀었다 꺼지는 화음
          else { let n = pick(DUN_FALL); pluck(T.g, mtof(n), at, 0.035, 4.5);
            if (Math.random() < 0.45) { const n2 = DUN_FALL[Math.max(0, DUN_FALL.indexOf(n) - 1 - Math.floor(Math.random() * 2))]; pluck(T.g, mtof(n2 - (n2 === n ? 2 : 0)), at + 1.6 + Math.random(), 0.026, 4.5); } }
          T.next += 7 + Math.random() * 8; T.step++;
        }
      };
    });
  }
  // 보스: D 단조, 한 마디 = 8분음표 8개. 근음 i–i–VI–V 네 마디 반복. 낮은 현 반복음 D–D–F–Eb(프리지안 긴장)
  const BPM = { 1: 88, 2: 100, 3: 114 };   // v8.1: 더 빠르게(사용자: 긴장감)
  const ROOTS = [50, 50, 46, 45], OST = [0, 0, 12, 0, 3, 0, 1, 0];   // 8분음표마다 몰아치는 낮은 현(옥타브 튐 + 단3도·반음 긴장)
  function bossBar(g, t0, P, bar) {
    const e8 = 30 / BPM[P], r = ROOTS[bar];
    for (let s = 0; s < 8; s++) { const t = t0 + s * e8;
      // 북: 1페이즈 1·3박 / 2페이즈 + 약한 덧박 / 3페이즈 더 촘촘
      const DR = P === 1 ? { 0: 1, 3: 0.45, 4: 0.85 } : P === 2 ? { 0: 1, 3: 0.5, 4: 0.9, 6: 0.45, 7: 0.4 } : { 0: 1, 1: 0.35, 2: 0.5, 3: 0.55, 4: 0.95, 5: 0.35, 6: 0.55, 7: 0.5 };
      if (DR[s]) drum(g, t, 0.16 * DR[s]);
      // 낮은 현 반복(4분음표마다, 짧게 끊어서)
      voice(g, 'sawtooth', mtof(r + OST[s] - 12), t, 0.02, e8 * 0.55, 0.12, s % 4 === 0 ? 0.032 : 0.024, 560 + P * 90, 5);
      // 마디 첫 박: 더 낮은 첼로가 마디 내내
      if (s === 0) voice(g, 'sawtooth', mtof(r - 24), t, 0.4, e8 * 6.4, 1.2, 0.028, 300, 7);
      // 2페이즈부터: 위에서 길게 우는 현(근음+단3도를 번갈아)
      if (P >= 2 && s === 0) voice(g, 'sawtooth', mtof(r + 12 + (bar % 2 ? 3 : 0)), t, e8 * 2, e8 * 4.5, e8 * 2, 0.012, 1100, 9);
      // 3페이즈: 떨리는 높은 현(16분음표 떨림)으로 긴장 한 겹 더
      if (P >= 3) for (let k = 0; k < 2; k++) voice(g, 'sawtooth', mtof(r + 19), t + k * e8 / 2, 0.02, e8 / 2 - 0.06, 0.05, 0.007, 1300, 4);
    }
  }
  function boss() {
    return track(0.35, T => { T.phase = 1; T.sched = (t0, t1) => {
      while (T.next < t1) { const P = T.phase, bar = T.step % 4, D = 240 / BPM[P]; chunk(T, 'boss' + P + bar, T.next, D, (g, t) => bossBar(g, t, P, bar)); T.next += D; T.step++; }
    }; });
  }
  // v13.4 심연의 찬송: 암흑신도의 진명이 부르는 힘이 켜진 동안만(12초 한 절). 남자들이 낮은 음과 그 5도 위로 나란히 부르고, 종과 북이 걸음을 맞춘다
  const LIPS = { a: [640, 1080, 2400], e: [400, 1650, 2450], i: [300, 1900, 2500], o: [430, 790, 2350], u: [340, 620, 2300] };
  function sing(dest, fs, t, d, v, peak, from) {   // 여럿이 한 음절: 톱니 목청 + 입 모양 공명 셋 + 느린 떨림
    const src = ac.createGain(), g = ac.createGain(), m = LIPS[v]; src.gain.value = 1 / fs.length; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + 0.07); g.gain.setValueAtTime(peak, t + d - 0.09); g.gain.linearRampToValueAtTime(0.0001, t + d + 0.06);
    fs.forEach((f, i) => { const o = ac.createOscillator(), l = ac.createOscillator(), lg = ac.createGain(), j = i * 0.012; o.type = 'sawtooth'; o.frequency.setValueAtTime((from || f) * (1 + (i % 3 - 1) * 0.0045), t); o.frequency.linearRampToValueAtTime(f * (1 + (i % 3 - 1) * 0.0045), t + 0.07 + j); l.frequency.value = 4.6 + i * 0.3; lg.gain.value = f * 0.006; l.connect(lg); lg.connect(o.frequency); o.connect(src); for (const q of [o, l]) { q.start(t + j); q.stop(t + d + 0.1); } });
    m.forEach((f, i) => { const b = ac.createBiquadFilter(), k = ac.createGain(); b.type = 'bandpass'; b.Q.value = [4, 8, 8][i]; b.frequency.value = f; k.gain.value = [1.5, 0.95, 0.35][i]; src.connect(b); b.connect(k); k.connect(g); }); const lo = ac.createBiquadFilter(), lk = ac.createGain(); lo.type = 'lowpass'; lo.frequency.value = 260; lk.gain.value = 0.4; src.connect(lo); lo.connect(lk); lk.connect(g); g.connect(dest);
  }
  const HYMN = [[[50, 'e'], [50, 'i'], [53, 'o'], [51, 'u'], [50, 'u']], [[53, 'o'], [55, 'e'], [57, 'a'], [55, 'i'], [53, 'e']], [[58, 'o'], [57, 'u'], [55, 'o'], [53, 'e'], [55, 'a']], [[53, 'a'], [51, 'i'], [50, 'e'], [48, 'o'], [50, 'a']]];
  function hymnBar(g, t, B) {
    const L = HYMN[B]; let at = t, pv = 0;
    L.forEach(([n, v], i) => { const d = i === 4 ? 1 : 0.5, f = mtof(n); sing(g, [f, f, f, f / 2], at, d, v, 0.2, pv); sing(g, [f * 1.5, f * 1.5], at, d, v, B ? 0.085 : 0.05, pv * 1.5); pv = f; at += d; });
    if (B > 1) { sing(g, [mtof(B === 2 ? 74 : 70)], t + 0.5, 1.4, 'a', 0.035); sing(g, [mtof(B === 2 ? 75 : 69)], t + 1.95, 1.05, 'a', 0.035, mtof(B === 2 ? 74 : 70)); }   // 위에서 우는 한 목소리
    for (const [n, k] of [[26, 0.05], [38, 0.045], [45, 0.02]]) voice(g, 'sawtooth', mtof(n), t, 0.25, 2.4, 0.5, k, 420, 5);   // 바닥의 오르간
    [[0.5, 1], [1, 0.8], [1.19, 0.4], [2, 0.3], [2.74, 0.15]].forEach(([r, k]) => pluck(g, mtof(50) * r, t, 0.05 * k, 3.4)); for (let i = 0; i < 6; i++) drum(g, t + i * 0.5, i % 2 ? 0.07 : 0.15);
  }
  // v13.9 붉은 달: 심장 소리 위에 낮은 현이 반음씩 내려앉고, 그 위로 켜는 현 하나가 운다. 한 절 12초
  const LAMENT = [[50, [57, 62, 65]], [49, [57, 61, 64]], [48, [55, 60, 63]], [46, [53, 58, 62]]], WAIL = [[[0, 74, 1.5], [1.5, 77, 0.5], [2, 76, 1]], [[0, 73, 1.9], [2, 76, 0.5], [2.5, 79, 0.5]], [[0, 75, 1], [1, 79, 0.9], [2, 72, 1]], [[0, 74, 0.5], [0.5, 70, 0.5], [1, 69, 2]]];
  function bow(dest, n, t, d, peak, from) {   // 켜는 현: 앞 음에서 미끄러져 들어와 점점 세지고 떤다
    const o = ac.createOscillator(), o2 = ac.createOscillator(), l = ac.createOscillator(), lg = ac.createGain(), fl = ac.createBiquadFilter(), bd = ac.createBiquadFilter(), g = ac.createGain(), f = mtof(n); fl.type = 'lowpass'; fl.frequency.value = 1500; bd.type = 'peaking'; bd.frequency.value = 520; bd.gain.value = 7; l.frequency.value = 5.3; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.009, t + d * 0.6); l.connect(lg);
    for (const [q, c] of [[o, 1], [o2, 1.004]]) { q.type = 'sawtooth'; q.frequency.setValueAtTime(mtof(from || n) * c, t); q.frequency.linearRampToValueAtTime(f * c, t + 0.11); lg.connect(q.frequency); q.connect(fl); q.start(t); q.stop(t + d + 0.35); } l.start(t); l.stop(t + d + 0.35);
    fl.connect(bd); bd.connect(g); g.connect(dest); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak * 0.6, t + 0.12); g.gain.linearRampToValueAtTime(peak, t + d * 0.7); g.gain.linearRampToValueAtTime(0.0001, t + d + 0.3);
  }
  function heart(dest, t, k) { drum(dest, t, 0.3 * k); drum(dest, t + 0.19, 0.19 * k); }
  function moonBar(g, t, B) {
    const [r, ch] = LAMENT[B]; let last = WAIL[(B + 3) % 4].at(-1)[1]; for (let i = 0; i < 4; i++) heart(g, t + i * 0.75, i % 2 ? 0.8 : 1);
      voice(g, 'sawtooth', mtof(r - 12), t, 0.2, 2.3, 0.6, 0.06, 420, 7); voice(g, 'sawtooth', mtof(r), t, 0.3, 2.2, 0.6, 0.03, 700, 7); ch.forEach((n, i) => { for (let k = 0; k < 8; k++) voice(g, 'sawtooth', mtof(n), t + k * 0.375, 0.03, 0.14, 0.16, (k % 2 ? 0.008 : 0.012) * (i ? 1 : 1.2), 900, 6); });
      for (const [a, n, d] of WAIL[B]) { bow(g, n, t + a, d, 0.05, last); bow(g, n - 12, t + a, d, 0.03, last && last - 12); last = n; } sing(g, [mtof(r), mtof(r + 7)], t, 2.7, 'u', 0.06);
  }
  // 성채: 큰북과 뿔나팔. 한 걸음에 한 번씩 땅이 울린다
  const HORN = [[[0, 38, 1.5], [1.5, 41, 0.75], [2.25, 43, 0.75]], [[0, 45, 2.2], [2.25, 43, 0.75]], [[0, 46, 1.5], [1.5, 45, 0.75], [2.25, 41, 0.75]], [[0, 43, 1.1], [1.125, 40, 0.37], [1.5, 38, 1.5]]];
  function horn(dest, n, t, d, peak) { const o = ac.createGain(), fl = ac.createBiquadFilter(), g = ac.createGain(), f = mtof(n); fl.type = 'lowpass'; fl.Q.value = 1.2; fl.frequency.setValueAtTime(f * 1.5, t); fl.frequency.linearRampToValueAtTime(f * 7, t + 0.16); fl.frequency.linearRampToValueAtTime(f * 3.6, t + d); for (const c of [0.996, 1, 1.005, 2.003]) { const q = ac.createOscillator(), k = ac.createGain(); q.type = 'sawtooth'; q.frequency.setValueAtTime(f * c * 0.97, t); q.frequency.linearRampToValueAtTime(f * c, t + 0.07); k.gain.value = c > 2 ? 0.14 : 0.3; q.connect(k); k.connect(o); q.start(t); q.stop(t + d + 0.3); } o.connect(fl); fl.connect(g); g.connect(dest); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + 0.09); g.gain.linearRampToValueAtTime(peak * 0.75, t + d); g.gain.linearRampToValueAtTime(0.0001, t + d + 0.22); }
  function fortBar(g, t, B) {
    for (const [a, k] of [[0, 1], [0.75, 0.45], [1.125, 0.4], [1.5, 0.9], [2.25, 0.5], [2.625, 0.5], [2.8, 0.4]]) { drum(g, t + a, 0.34 * k); if (k > 0.8) { drum(g, t + a + 0.03, 0.2); } }
      for (const [a, n, d] of HORN[B]) { horn(g, n, t + a, d, 0.17); horn(g, n + 7, t + a, d, 0.08); horn(g, n + 12, t + a, d, 0.07); } voice(g, 'sawtooth', mtof(26), t, 0.1, 2.6, 0.3, 0.07, 300, 6);
      if (B % 2) sing(g, [mtof(50), mtof(38), mtof(45)], t, 2.6, 'o', 0.13); else sing(g, [mtof(50), mtof(38), mtof(53)], t, 2.6, 'a', 0.1);
  }
  // 멎은 숨: 심장 소리 말고는 아무것도 없다
  function stillBar(g, t) { heart(g, t + 0.1, 1.5); voice(g, 'sine', mtof(86), t, 0.5, 0.2, 0.6, 0.006, 3000, 3); }
  // 진명의 힘마다 하나씩: [메아리, 한 마디(초), 연주]. 네 마디가 한 절
  const TRU = { hymn: [0.95, 3, hymnBar], redmoon: [0.8, 3, moonBar], citadel: [0.9, 3, fortBar], still: [0.5, 1.05, stillBar] };
  const truth = k => () => { const [wet, D, fn] = TRU[k]; return track(wet, T => { T.sched = (t0, t1) => { while (T.next < t1) { const B = T.step % 4; chunk(T, k + B, T.next, D, (g, t) => fn(g, t, B)); T.next += D; T.step++; } }; }); };
  const MAKE = { town, dungeon, boss }; for (const k in TRU) MAKE[k] = truth(k);

  // ---- 지금 무엇을 틀지 ----
  function want() {
    if (typeof S === 'undefined' || !S || !S.p) return null;
    if (S.dead || S.winT > 0) return null;   // 죽음·결과: 잦아든다
    if (S.truth && S.truth.t > 0) return (POW[S.truth.kind] || {}).mus || 'hymn';
    if (S.mode === 'town') return 'town';
    const b = S.enemies && S.enemies.find(e => e.kind === 'boss');
    if (S.bossSpawned && b) return 'boss';
    return S.bossSpawned ? null : 'dungeon';
  }
  function fadeIn(T, name) { const t = ac.currentTime, v = level() * (name === 'dungeon' ? 0.9 : 1); for (const q of [T.g, T.d]) { q.gain.cancelScheduledValues(t); q.gain.setValueAtTime(0.0001, t); q.gain.setTargetAtTime(v, t + (TRU[name] ? 0 : 0.3), TRU[name] ? 0.12 : name === 'boss' ? 0.9 : 1.6); } }
  function pump() {
    try {
      const w = level() > 0 ? want() : null;
      if (w !== curName) {
        if (cur) stopTrack(cur, w === 'still' ? 0.15 : TRU[w] ? 0.7 : w ? 2.4 : (S && S.dead ? 4 : 1.8));
        cur = null; curName = w;
        if (w) { cur = MAKE[w](); fadeIn(cur, w); }
      }
      if (cur && cur.phase != null) { const b = S.enemies.find(e => e.kind === 'boss'); if (b) cur.phase = Math.max(1, Math.min(3, b.phase || 1)); }
      if (cur && cur.sched) cur.sched(ac.currentTime, ac.currentTime + 1.5);
    } catch (e) { errN++; lastErr = e.message; }
  }
  function start() {
    if (ac || !SND.ctx || !SND.bus) return;
    graph(SND.ctx, SND.bus);
    timer = setInterval(() => { if (ac.state === 'running') pump(); }, 200);
  }
  return {
    update() { if (!ac) start(); },
    setLevel() { if (!ac) return; if (cur) { if (level() <= 0) { stopTrack(cur, 0.6); cur = null; curName = null; } else for (const q of [cur.g, cur.d]) q.gain.setTargetAtTime(level() * (curName === 'dungeon' ? 0.9 : 1), ac.currentTime, 0.3); } },
    // 큰 효과음이 날 때 음악을 잠깐 낮춘다(타격·저스트 회피가 묻히지 않게)
    duck(k = 0.45) { if (!ac || !duckG) return; const t = ac.currentTime; if (t - duckT < 0.5 && k >= duckK) return; if (typeof S !== 'undefined' && S && S.truth && S.truth.t > 0) k = Math.max(k, 0.8); else if (t - duckT < 1.2) k = Math.max(k, 0.7); duckT = t; duckK = k;
      const g = duckG.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(Math.min(g.value, k), t + 0.03); g.setTargetAtTime(1, t + 0.11, 0.25); },   // 잇따른 타격마다 뚝뚝 꺼지지 않게: 부드럽게, 이어지면 덜
warm(k = 'hymn') { if (!ac || !TRU[k]) return; const [wet, D, fn] = TRU[k]; for (let i = 0; i < 4; i++) bakeCh(k + i, D, wet, (g, t) => fn(g, t, i)); },
    // 시험용: 오프라인 컨텍스트에 트랙 하나를 미리 그려 본다
    render(ctx, name, sec, phase = 1) {
      const saved = graph(ctx, ctx.destination), T = MAKE[name](); T.off = true;
      T.g.gain.value = level() * (name === 'dungeon' ? 0.9 : 1); if (T.phase != null) T.phase = phase;
      T.next = 0.05; T.sched(0, sec); ({ ac, bus, duckG, rv, noiseBuf } = saved);
    },
    get now() { return curName; },
    get errors() { return errN ? errN + ' (' + lastErr + ')' : 0; },
  };
})();
