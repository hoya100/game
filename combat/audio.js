// 소리: 파일 없이 코드로 만드는 효과음(쇠·돌·메아리 느낌) + 보스방 낮은 울림.
// 소리만으로 정보를 주지 않는다(눈에 보이는 것에 덧붙이기만). 일시정지 창에서 끌 수 있다.
'use strict';
const SND = (() => {
  let ac = null, out = null, verb = null, drone = null, last = {};
  function init() {
    if (ac) return true;
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return false; }
    out = ac.createGain(); out.gain.value = 0.55; out.connect(ac.destination);
    // 메아리: 짧게 만든 잔향(동굴)
    verb = ac.createConvolver(); const len = ac.sampleRate * 1.6, buf = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    verb.buffer = buf; const vg = ac.createGain(); vg.gain.value = 0.28; verb.connect(vg); vg.connect(out);
    return true;
  }
  const on = () => PREF.sound && ac && ac.state === 'running';
  function env(node, t0, a, d, peak) { const gn = ac.createGain(); gn.gain.setValueAtTime(0.0001, t0); gn.gain.exponentialRampToValueAtTime(peak, t0 + a); gn.gain.exponentialRampToValueAtTime(0.0001, t0 + a + d); node.connect(gn); gn.connect(out); gn.connect(verb); return gn; }
  function tone(type, f0, f1, dur, peak = 0.3, delay = 0) {
    const t0 = ac.currentTime + delay, o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t0); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    env(o, t0, 0.005, dur, peak); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function noise(dur, fType, f0, f1, peak = 0.3, q = 1, delay = 0) {
    const t0 = ac.currentTime + delay, n = ac.createBufferSource(), len = Math.ceil(ac.sampleRate * dur), b = ac.createBuffer(1, len, ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; n.buffer = b;
    const f = ac.createBiquadFilter(); f.type = fType; f.Q.value = q; f.frequency.setValueAtTime(f0, t0); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    n.connect(f); env(f, t0, 0.004, dur, peak); n.start(t0); n.stop(t0 + dur + 0.05);
  }
  const SFX = {
    swing() { noise(0.12, 'bandpass', 900, 2600, 0.12, 1.2); },
    cast() { tone('sine', 520, 880, 0.12, 0.08); },
    skill() { noise(0.18, 'bandpass', 600, 1800, 0.14, 1); tone('triangle', 300, 600, 0.15, 0.06); },
    hit() { noise(0.08, 'lowpass', 1400, 300, 0.22); tone('square', 140, 70, 0.07, 0.06); },
    block() { tone('square', 900, 760, 0.18, 0.09); tone('square', 1350, 1200, 0.22, 0.05); noise(0.05, 'highpass', 3000, 0, 0.12); },   // 쇳소리
    hurt() { noise(0.14, 'lowpass', 900, 200, 0.3); tone('sawtooth', 110, 55, 0.18, 0.1); },
    dodge() { noise(0.16, 'bandpass', 400, 1200, 0.1, 0.8); },
    just() { tone('sine', 1320, 0, 0.6, 0.14); tone('sine', 1980, 0, 0.5, 0.07, 0.02); },   // 맑은 종소리
    bell() { tone('sine', 392, 0, 1.4, 0.12); tone('sine', 587, 0, 1.0, 0.06, 0.01); tone('sine', 1175, 0, 0.5, 0.03, 0.01); },   // 물밑의 종
    parry() { tone('square', 1600, 1500, 0.25, 0.05); tone('sine', 2400, 0, 0.4, 0.05); },   // 칼날이 번뜩인다
    summon() { tone('sawtooth', 60, 120, 0.6, 0.05); noise(0.6, 'bandpass', 300, 900, 0.06, 2); },
    tell() { tone('sawtooth', 80, 60, 0.4, 0.07); noise(0.35, 'lowpass', 300, 120, 0.1); },
    slam() { noise(0.3, 'lowpass', 500, 60, 0.35); tone('sine', 70, 35, 0.35, 0.25); },
    kill() { noise(0.2, 'lowpass', 700, 150, 0.15); },
    bossDie() { tone('sine', 110, 40, 2.2, 0.3); noise(1.2, 'lowpass', 600, 60, 0.25); },
    victory() { [392, 494, 587].forEach((f, i) => tone('triangle', f, 0, 2.2, 0.06, i * 0.18)); },
    death() { tone('sine', 98, 0, 2.6, 0.22); tone('sine', 147, 0, 2.2, 0.1, 0.05); },   // 낮은 종
    fire() { noise(0.9, 'bandpass', 1800, 600, 0.06, 0.6); [262, 330, 392].forEach((f, i) => tone('sine', f, 0, 1.6, 0.05, 0.05 + i * 0.08)); },
    potion() { tone('sine', 300, 500, 0.12, 0.08); tone('sine', 360, 600, 0.12, 0.06, 0.18); },
    pickup() { tone('triangle', 660, 990, 0.3, 0.08); },
    level() { [523, 659, 784].forEach((f, i) => tone('sine', f, 0, 0.8, 0.06, i * 0.1)); },
    door() { noise(0.5, 'lowpass', 400, 90, 0.2); },
    fog() { noise(1.0, 'bandpass', 500, 1500, 0.06, 0.5); },
    lock() { tone('sine', 880, 0, 0.08, 0.05); },
    ultCharge() { tone('sawtooth', 120, 480, 0.8, 0.06); },
    ult() { noise(0.6, 'lowpass', 2000, 100, 0.35); tone('sine', 90, 40, 0.6, 0.3); },
    ui() { tone('sine', 700, 0, 0.06, 0.04); },
  };
  return {
    unlock() { if (!init()) return; if (ac.state === 'suspended') ac.resume(); },
    play(k) { if (!on() || !SFX[k]) return; const t = performance.now(); if (t - (last[k] || 0) < 45) return; last[k] = t; try { SFX[k](); } catch (e) {} },
    // 보스방 음악 대신 낮은 울림 두 겹(2페이즈면 맥박이 빨라진다)
    boss(start) {
      if (!start) { if (drone) { const d = drone; drone = null; try { d.g.gain.setTargetAtTime(0.0001, ac.currentTime, 0.4); setTimeout(() => d.o.forEach(o => o.stop()), 1500); } catch (e) {} } return; }
      if (drone || !on()) return;
      const g2 = ac.createGain(); g2.gain.value = 0.0001; g2.gain.setTargetAtTime(0.09, ac.currentTime, 1.2); g2.connect(out); g2.connect(verb);
      const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 0.5; lg.gain.value = 0.04; lfo.connect(lg); lg.connect(g2.gain);
      const o = [55, 55.7, 82.4].map(f => { const x = ac.createOscillator(); x.type = 'sawtooth'; x.frequency.value = f; const fl = ac.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 220; x.connect(fl); fl.connect(g2); x.start(); return x; });
      lfo.start(); o.push(lfo); drone = { g: g2, o, lfo };
    },
    phase2() { if (drone) drone.lfo.frequency.setTargetAtTime(1.4, ac.currentTime, 0.5); },
    get ready() { return !!ac; },
  };
})();
