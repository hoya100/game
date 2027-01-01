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
  let ac = null, bus = null, loud = null, duckG = null, rv = null, noiseBuf = null, timer = null;
  let duckT = -9, duckK = 1, cur = null, curName = null, errN = 0, lastErr = '';
  const mtof = n => 440 * Math.pow(2, (n - 69) / 12);
  const pick = a => a[Math.floor(Math.random() * a.length)];

  // ---- 연결: 트랙 → (덕킹) → 어둡게 → SND 압축기. 잔향은 음악 전용 ----
  function graph(ctx, dest) {
    const saved = { ac, bus, loud, duckG, rv, noiseBuf };
    ac = ctx;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800; lp.Q.value = 0.4; lp.connect(dest);
    duckG = ac.createGain(); duckG.gain.value = 1; duckG.connect(lp); loud = ac.createGain(); loud.connect(dest);   // loud: 진명의 힘은 어둡게 거르지도, 효과음에 눌리지도 않는다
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
  function track(wet, cont, out = bus) {
    const g = ac.createGain(); g.gain.value = 0.0001; g.connect(out); const d = ac.createGain(); d.gain.value = 0.0001; d.connect(out);   // d: 미리 구운 마디(메아리까지 담겨 있다)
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
  // ---- v13.10 진명의 힘 악기: 파이프오르간·큰북·낮은 금관·종·모루·시계. 모두 drive()를 지나 두껍게 뭉친다 ----
  const PIPE = new WeakMap(), beat = (a, f) => a.forEach((q, i) => f(q, i));
  function drive(dest, k, lv) { const a = ac.createGain(), w = ac.createWaveShaper(), o = ac.createGain(), c = new Float32Array(1025); for (let i = 0; i < 1025; i++) c[i] = Math.tanh((i / 512 - 1) * k); w.curve = c; o.gain.value = lv; const lo = ac.createBiquadFilter(), hi = ac.createBiquadFilter(); lo.type = 'lowshelf'; lo.frequency.value = 140; lo.gain.value = -8; hi.type = 'peaking'; hi.Q.value = 0.5; hi.frequency.value = 1500; hi.gain.value = 7; a.connect(lo); lo.connect(hi); hi.connect(w);   // 폰 스피커에서 들리는 가운데 소리를 앞으로
    w.connect(o); o.connect(dest); return a; }
  function env(dest, t, a, d, r, pk) { const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(pk, t + a); g.gain.setValueAtTime(pk, Math.max(t + a, t + d)); g.gain.linearRampToValueAtTime(0.0001, Math.max(t + a, t + d) + r); g.connect(dest); return g; }
  function osc(dest, type, f, t, d, det = 0) { const o = ac.createOscillator(); if (typeof type === 'string') o.type = type; else o.setPeriodicWave(type); o.frequency.value = f; o.detune.value = det; o.connect(dest); o.start(t); o.stop(t + d); return o; }
  function organ(dest, ns, t, d, pk, a = 0.03, r = 0.3) {   // 16·8·5⅓·4·2⅔·2피트 관을 한꺼번에 연 소리
    let w = PIPE.get(ac); if (!w) { const im = new Float32Array(33); [[1, 0.8], [2, 1], [3, 0.35], [4, 0.8], [6, 0.42], [8, 0.5], [12, 0.3], [16, 0.24], [24, 0.12], [32, 0.06]].forEach(([i, k]) => { im[i] = k; }); w = ac.createPeriodicWave(new Float32Array(33), im); PIPE.set(ac, w); }
    const g = env(dest, t, a, d, r, pk); for (const n of ns) for (const e of [-6, 5]) osc(g, w, mtof(n) / 2, t, d + r + 0.05, e); }
  function hiss(dest, t, type, f, q, a, d, pk) { const n = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = noiseBuf; n.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(pk, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); n.connect(b); b.connect(g); g.connect(dest); n.start(t, (t * 7.3) % 0.9); n.stop(t + a + d + 0.05); }
  function ring(dest, f, ps, t, dec, pk) { for (const [r, k, d] of ps) { const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(pk * k, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + dec * d); g.connect(dest); osc(g, 'sine', f * r, t, dec * d + 0.05); } }
  function taiko(dest, t, k) { for (const [f0, f1, s, d, p] of [[170, 54, 0.1, 1.1, 1], [250, 104, 0.07, 0.34, 0.55]]) { const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(k * p, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + d); g.connect(dest); const o = osc(g, 'sine', f0, t, d + 0.05); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + s); } hiss(dest, t, 'bandpass', 620, 0.7, 0.003, 0.13, k * 1.5); }
  const toll = (dest, n, t, pk, dec = 4) => ring(dest, mtof(n), [[0.5, 0.7, 1], [1, 1, 0.8], [1.19, 0.6, 0.6], [1.5, 0.3, 0.5], [2, 0.6, 0.45], [2.74, 0.35, 0.3], [4.07, 0.2, 0.18], [5.4, 0.12, 0.1]], t, dec, pk);
  const anvil = (dest, t, pk) => { ring(dest, 640, [[1, 1, 1], [1.72, 0.8, 0.8], [2.63, 0.7, 0.6], [4.1, 0.5, 0.35], [5.9, 0.3, 0.2]], t, 0.9, pk); hiss(dest, t, 'highpass', 2400, 0.5, 0.002, 0.07, pk * 5); };
  function brass(dest, ns, t, d, pk, top = 1500, a = 0.06) {   // 낮은 금관 떼: 입술이 갈라지듯 열렸다 닫힌다
    const fl = ac.createBiquadFilter(), g = env(dest, t, a, d, 0.28, pk); fl.type = 'lowpass'; fl.Q.value = 1.6; fl.frequency.setValueAtTime(160, t); fl.frequency.linearRampToValueAtTime(top, t + a + 0.07); fl.frequency.linearRampToValueAtTime(top * 0.42, t + d); fl.connect(g); for (const n of ns) for (const e of [-13, -4, 5, 14]) { const o = osc(fl, 'sawtooth', mtof(n), t, d + 0.35, e); o.frequency.setValueAtTime(mtof(n) * 0.965, t); o.frequency.linearRampToValueAtTime(mtof(n), t + 0.07); } }
  function spic(dest, n, t, d, pk, cut = 1700) { const fl = ac.createBiquadFilter(), g = ac.createGain(); fl.type = 'lowpass'; fl.frequency.setValueAtTime(cut, t); fl.frequency.exponentialRampToValueAtTime(cut * 0.4, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(pk, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d); fl.connect(g); g.connect(dest); for (const e of [-9, 0, 9]) osc(fl, 'sawtooth', mtof(n), t, d + 0.03, e); }   // 활을 튕기는 낮은 현
  const choir = (dest, ns, t, d, v, pk) => { for (const n of ns) { const f = mtof(n); sing(dest, [f, f * 0.991, f * 1.008, f * 0.997], t, d, v, pk); } };
  function bow(dest, n, t, d, peak, from) {   // 켜는 현: 앞 음에서 미끄러져 들어와 점점 세지고 떤다
    const o = ac.createOscillator(), o2 = ac.createOscillator(), l = ac.createOscillator(), lg = ac.createGain(), fl = ac.createBiquadFilter(), bd = ac.createBiquadFilter(), g = ac.createGain(), f = mtof(n); fl.type = 'lowpass'; fl.frequency.value = 3200; bd.type = 'peaking'; bd.frequency.value = 900; bd.gain.value = 6; l.frequency.value = 5.6; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.009, t + d * 0.6); l.connect(lg);
    for (const [q, c] of [[o, 0.997], [o2, 1.004]]) { q.type = 'sawtooth'; q.frequency.setValueAtTime(mtof(from || n) * c, t); q.frequency.linearRampToValueAtTime(f * c, t + 0.08); lg.connect(q.frequency); q.connect(fl); q.start(t); q.stop(t + d + 0.25); } l.start(t); l.stop(t + d + 0.25);
    fl.connect(bd); bd.connect(g); g.connect(dest); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak * 0.7, t + 0.05); g.gain.linearRampToValueAtTime(peak, t + d * 0.7); g.gain.linearRampToValueAtTime(0.0001, t + d + 0.18); }

  // 암흑신도 「심연의 미사」: 진노의 날(옛 성가)의 걸음을 반음 낮춰 온 회중이 외친다. 한 음절마다 오르간이 통째로 눌린다
  const MASS = [[[53, 'i', [38, 50, 53, 57]], [51, 'e', [43, 50, 55, 58]], [53, 'a', [38, 50, 53, 57]], [50, 'e', [38, 50, 53, 57]]], [[51, 'o', [36, 48, 51, 55]], [48, 'a', [36, 48, 51, 55]], [50, 'i', [38, 50, 53, 57]], [50, 'a', [38, 50, 54, 57]]], [[53, 'a', [34, 50, 53, 58]], [53, 'o', [34, 50, 53, 58]], [55, 'e', [39, 51, 55, 58]], [51, 'u', [39, 51, 55, 58]]], [[50, 'o', [43, 50, 55, 58]], [48, 'a', [36, 48, 51, 55]], [51, 'i', [39, 51, 55, 58]], [50, 'a', [38, 50, 54, 57]]]];
  function hymnBar(dest, t, B) { const g = drive(dest, 1.5, 0.5); organ(g, [26, 38], t, 2.85, 0.16, 0.02, 0.2); toll(g, B % 2 ? 45 : 38, t, 0.3, 5); taiko(g, t, 0.75); taiko(g, t + 1.5, 0.5); if (B === 3) beat([2.25, 2.44, 2.62, 2.81], (a, i) => taiko(g, t + a, 0.3 + i * 0.1));
    beat(MASS[B], ([n, v, ch], i) => { const a = t + i * 0.75; choir(g, [n, n - 12], a, 0.66, v, 0.34); choir(g, [n + 7], a, 0.66, v, B > 1 ? 0.2 : 0.12); organ(g, ch, a, 0.68, 0.11, 0.015, 0.14); if (B > 1) { choir(g, [n + 12], a, 0.7, v, 0.16); organ(g, [n + 24], a, 0.68, 0.05); } });
    if (B === 2) sing(g, [mtof(77), mtof(77) * 1.006], t + 0.4, 2.5, 'a', 0.09, mtof(74)); if (B === 3) sing(g, [mtof(75), mtof(75) * 1.006], t, 2.9, 'a', 0.1, mtof(77)); }

  // 혈마도사 「붉은 달의 왈츠」: 피에 취한 무도회. 미친 듯 구르는 오르간과 쳄발로, 세 박자마다 터지는 합창
  const WALTZ = [[[43, [55, 58, 62]], [42, [54, 57, 62]]], [[36, [55, 60, 63]], [38, [54, 60, 62]]], [[39, [55, 58, 63]], [36, [55, 60, 67]]], [[33, [57, 60, 63]], [38, [57, 62, 66]]]], REEL = [[[0, 74, 2], [2, 75, 1], [3, 74, 1.5], [4.5, 72, 0.5], [5, 69, 1]], [[0, 75, 2], [2, 79, 1], [3, 78, 2], [5, 81, 1]], [[0, 82, 2], [2, 79, 1], [3, 75, 1], [4, 79, 1], [5, 84, 1]], [[0, 84, 1.5], [1.5, 82, 0.5], [2, 81, 1], [3, 78, 1], [4, 81, 1], [5, 86, 1]]];
  function moonBar(dest, t, B) { const g = drive(dest, 1.5, 0.5); let last = REEL[(B + 3) % 4].at(-1)[1];
    beat(WALTZ[B], ([r, ch], h) => { const a = t + h * 1.5, up = [...ch, ...ch.map(n => n + 12)], run = [0, 1, 2, 3, 4, 5, 4, 5, 3, 4, 2, 1];
      taiko(g, a, 0.7); heart(g, a, 1.1); taiko(g, a + 1, 0.3); if (h && B === 3) beat([1.125, 1.25, 1.375], q => taiko(g, a + q, 0.5)); organ(g, [r, r - 12], a, 0.46, 0.2, 0.01, 0.1); organ(g, [r], a + 0.5, 0.95, 0.07); for (const q of [0.5, 1]) for (const n of ch) spic(g, n, a + q, 0.24, 0.07, 1500); for (let i = 0; i < 6; i++) spic(g, r + (i === 3 ? 12 : 0), a + i * 0.25, 0.22, i ? 0.13 : 0.2, 1300);
      beat(run, (q, i) => { organ(g, [up[q] + 12], a + i * 0.125, 0.1, 0.045, 0.006, 0.05); spic(g, up[q] + 12, a + i * 0.125, 0.3, 0.05, 5200); }); choir(g, ch, a, 0.85, h ? 'o' : 'a', 0.2); choir(g, [r + 12], a, 0.85, h ? 'o' : 'a', 0.2); if (B > 1) choir(g, [ch[2] + 12], a, 1.35, 'a', 0.13); });
    for (const [b, n, d] of REEL[B]) { bow(g, n, t + b * 0.5, d * 0.5, 0.15, last); bow(g, n - 12, t + b * 0.5, d * 0.5, 0.09, last - 12); last = n; } }
  function heart(dest, t, k) { drum(dest, t, 0.3 * k); drum(dest, t + 0.19, 0.19 * k); }

  // 거인기사 「성채의 행군」: 발걸음이 곧 북이다. 땅을 긁는 금관, 모루, 남자들의 구령
  const MARCH = [[[0, 50, 1.45], [1.5, 53, 0.7], [2.25, 55, 0.7]], [[0, 57, 2.2], [2.25, 60, 0.7]], [[0, 58, 1.45], [1.5, 57, 0.7], [2.25, 53, 0.7]], [[0, 55, 0.7], [0.75, 52, 0.7], [1.5, 50, 1.45]]], GROUND = [[26, 38, 45], [22, 34, 41], [31, 43, 50], [26, 38, 45]];
  function fortBar(dest, t, B) { const g = drive(dest, 1.6, 0.5), [r] = GROUND[B];
    taiko(g, t, 1.1); taiko(g, t + 0.02, 0.7); taiko(g, t + 1.5, 1); beat(B === 3 ? [0.75, 1.125, 2.25, 2.44, 2.62, 2.81] : [0.75, 1.125, 1.31, 2.25, 2.62], a => taiko(g, t + a, 0.42)); anvil(g, t + 0.75, 0.07); anvil(g, t + 2.25, 0.09); hiss(g, t, 'lowpass', 160, 0.5, 0.02, 1.3, 1.1);
    brass(g, GROUND[B], t, 1.35, 0.17, 1900, 0.03); brass(g, [r, r + 12], t + 1.5, 1.3, 0.13, 1200, 0.03); for (let i = 0; i < 16; i++) if (i % 4 !== 1) spic(g, r + 12, t + i * 0.1875, 0.17, i % 4 ? 0.13 : 0.2, 1100);
    for (const [a, n, d] of MARCH[B]) { brass(g, [n, n - 12, n - 5], t + a, d, 0.1, 2600); if (B > 1) brass(g, [n + 12], t + a, d, 0.06, 3200); choir(g, [n, n - 12], t + a, d, 'o', 0.17); } for (const a of [0, 1.5]) { choir(g, [38, 45, 50], t + a, 0.24, 'a', 0.5); hiss(g, t + a, 'bandpass', 900, 1.5, 0.02, 0.2, 0.7); } }

  // 서리살수 「멎은 시계」: 세상이 멎고 시계만 남는다. 태엽 상자가 얼어 느려지고, 숨을 내쉬기 직전까지 낮은 소리가 차오른다. 5초 한 곡
  const clack = (dest, t, hi, k) => { hiss(dest, t, 'bandpass', hi ? 2600 : 1700, 4, 0.001, 0.045, 5 * k); ring(dest, hi ? 830 : 610, [[1, 1, 0.5], [2.3, 0.6, 0.4], [4.7, 0.5, 0.6], [7.1, 0.25, 0.9]], t, 0.2, 0.34 * k); hiss(dest, t + 0.07, 'bandpass', hi ? 1900 : 1300, 5, 0.001, 0.03, 2 * k); };
  const glass = (dest, n, t, pk, dec) => ring(dest, mtof(n), [[1, 1, 1], [2.76, 0.4, 0.5], [5.4, 0.25, 0.25], [8.9, 0.1, 0.12]], t, dec, pk);
  function stillBar(dest, t) { const g = drive(dest, 1.5, 0.5); taiko(g, t, 1.1); toll(g, 37, t, 0.5, 5); brass(g, [25, 37, 44], t, 0.5, 0.14, 1500, 0.02); beat([0.02, 0.05, 0.09, 0.14], (a, i) => glass(g, [97, 104, 92, 99][i], t + a, 0.09, 1.2));
    for (let i = 0; i < 10; i++) { clack(g, t + i * 0.5, !(i & 1), 0.75 + i * 0.03); if (!(i & 1)) heart(g, t + i * 0.5, 1.5); }
    // 태엽 상자: 얼어붙으며 느려지고 음이 처진다
    let at = 0.5; beat([85, 88, 92, 91, 88, 85, 84, 80, 85], (n, i) => { glass(g, n - i * 0.06, t + at, 0.15, 1.7); glass(g, n - 12 - i * 0.06, t + at, 0.07, 1.3); at += 0.25 * 1.13 ** i; });
    // 얼음 합창: 반음씩 포개지며 조여든다
    beat([[0.3, 73, 0.1], [1.3, 76, 0.1], [2.3, 72, 0.1], [3.2, 79, 0.11], [3.9, 80, 0.12]], ([a, n, p]) => { const f = mtof(n); sing(g, [f, f * 0.993, f * 1.007], t + a, 4.9 - a, n > 78 ? 'a' : 'u', p); }); voice(g, 'sawtooth', mtof(25), t, 0.1, 4.6, 0.2, 0.16, 380, 9);
    const sw = ac.createGain(); sw.gain.setValueAtTime(0.0001, t + 2.6); sw.gain.exponentialRampToValueAtTime(1, t + 4.9); sw.gain.linearRampToValueAtTime(0.0001, t + 5.02); sw.connect(g); brass(sw, [25, 37, 38, 44], t + 2.6, 2.4, 0.3, 1900, 2.1); choir(sw, [61, 62, 68], t + 2.6, 2.4, 'a', 0.2); hiss(sw, t + 2.6, 'highpass', 1500, 0.5, 2.3, 0.1, 1.6); }
  // 진명의 힘마다 하나씩: [메아리, 한 마디(초), 연주, 마디 수, 크기]. 한 절이 힘이 이어지는 시간과 같다. 힘이 켜진 동안은 음악이 싸움을 덮는다
  const TRU = { hymn: [0.7, 3, hymnBar, 4, 1.3], redmoon: [0.5, 3, moonBar, 4, 1.5], citadel: [0.6, 3, fortBar, 4, 1.35], still: [0.6, 5, stillBar, 1, 1.45] };
  const truth = k => () => { const [wet, D, fn, M] = TRU[k]; return track(wet, T => { T.sched = (t0, t1) => { while (T.next < t1) { const B = T.step % M; chunk(T, k + B, T.next, D, (g, t) => fn(g, t, B)); T.next += D; T.step++; } }; }, loud); };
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
  const vol = name => level() * (TRU[name] ? TRU[name][4] : name === 'dungeon' ? 0.9 : 1);
  function fadeIn(T, name) { const t = ac.currentTime, v = vol(name); for (const q of [T.g, T.d]) { q.gain.cancelScheduledValues(t); q.gain.setValueAtTime(0.0001, t); q.gain.setTargetAtTime(v, t + (TRU[name] ? 0 : 0.3), TRU[name] ? 0.02 : name === 'boss' ? 0.9 : 1.6); } }
  function pump() {
    try {
      const w = level() > 0 ? want() : null;
      if (w !== curName) {
        if (cur) stopTrack(cur, TRU[w] ? 0.25 : w ? 2.4 : (S && S.dead ? 4 : 1.8));
        cur = null; curName = w;
        if (w) { cur = MAKE[w](); if (TRU[w]) cur.next = ac.currentTime + 0.03; fadeIn(cur, w); }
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
    setLevel() { if (!ac) return; if (cur) { if (level() <= 0) { stopTrack(cur, 0.6); cur = null; curName = null; } else for (const q of [cur.g, cur.d]) q.gain.setTargetAtTime(vol(curName), ac.currentTime, 0.3); } },
    // 큰 효과음이 날 때 음악을 잠깐 낮춘다(타격·저스트 회피가 묻히지 않게)
    duck(k = 0.45) { if (!ac || !duckG) return; const t = ac.currentTime; if (t - duckT < 0.5 && k >= duckK) return; if (typeof S !== 'undefined' && S && S.truth && S.truth.t > 0) k = Math.max(k, 0.8); else if (t - duckT < 1.2) k = Math.max(k, 0.7); duckT = t; duckK = k;
      const g = duckG.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(Math.min(g.value, k), t + 0.03); g.setTargetAtTime(1, t + 0.11, 0.25); },   // 잇따른 타격마다 뚝뚝 꺼지지 않게: 부드럽게, 이어지면 덜
    warm(k = 'hymn') { if (!ac || !TRU[k]) return; const [wet, D, fn, M] = TRU[k]; for (let i = 0; i < M; i++) bakeCh(k + i, D, wet, (g, t) => fn(g, t, i)); },
    // 시험용: 오프라인 컨텍스트에 트랙 하나를 미리 그려 본다
    render(ctx, name, sec, phase = 1) {
      const saved = graph(ctx, ctx.destination), T = MAKE[name](); T.off = true;
      T.g.gain.value = vol(name); if (T.phase != null) T.phase = phase;
      T.next = 0.05; T.sched(0, sec); ({ ac, bus, loud, duckG, rv, noiseBuf } = saved);
    },
    get now() { return curName; },
    get errors() { return errN ? errN + ' (' + lastErr + ')' : 0; },
  };
})();
