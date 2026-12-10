// 시험작 v0.7 화면: 타이틀 · 캐릭터 만들기 · 직업 사원 · 결과. (data.js 전역 사용, game.js·art.js 함수 호출)
'use strict';

(() => {
  const el = id => document.getElementById(id);
  const SCREEN_IDS = ['title', 'create', 'shrine', 'runResult'];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pct = (a, b) => Math.max(0, Math.min(100, b > 0 ? (a / b) * 100 : 0));
  const show = id => { hideScreens(); el(id).style.display = 'flex'; };
  const mode = m => { if (typeof setMode === 'function') setMode(m); };

  function hideScreens() { SCREEN_IDS.forEach(id => { const o = el(id); if (o) o.style.display = 'none'; }); }

  // 화면 안 확인 상자 (window.confirm 안 씀)
  function askConfirm(host, msg, yesText, onYes, danger) {
    const w = document.createElement('div');
    w.className = 'cfwrap';
    w.innerHTML = `<div class="panel cfbox"><div class="msg">${msg}</div><div class="row">
      <button class="start ${danger ? 'danger' : ''}" data-a="y">${yesText}</button><button class="ghost" data-a="n">취소</button></div></div>`;
    w.addEventListener('click', e => {
      const a = e.target.closest('button')?.dataset.a;
      if (e.target === w || a === 'n') w.remove();
      else if (a === 'y') { w.remove(); onYes(); }
    });
    host.appendChild(w);
  }

  // ==================== 타이틀 ====================
  function openTitle() {
    const o = el('title');
    const has = !!store.hero;
    o.innerHTML = `<div class="gtitle">판타지 RPG</div><div class="gsub">시험작</div>
      <div class="tbtns">
        <button class="start bigbtn" data-a="cont" ${has ? '' : 'disabled'}>이어하기</button>
        <button class="ghost" data-a="new">새로 시작</button>
        <button class="ghost" data-a="set">설정</button>
      </div>`;
    o.onclick = e => {
      const a = e.target.closest('button')?.dataset.a;
      if (a === 'cont' && store.hero) { hideScreens(); continueGame(); }
      else if (a === 'new') {
        if (store.hero) askConfirm(o, '새로 시작할까요?<br><small style="color:#ff9a8a">저장이 지워져요</small>', '새로 시작', () => openCreate(), true);
        else openCreate();
      } else if (a === 'set') openSettings();
    };
    show('title');
    mode('title');
  }

  function openSettings() {
    const o = el('title');
    const st = store.settings || (store.settings = { shake: true, numbers: true });
    const row = (k, label) => `<div class="setrow stone"><span>${label}</span><button class="tgl ${st[k] ? 'on' : ''}" data-k="${k}">${st[k] ? '켜짐' : '꺼짐'}</button></div>`;
    o.innerHTML = `<div class="panel setbox"><div class="ptitle">설정</div>
      ${row('shake', '화면 흔들림')}${row('numbers', '피해 숫자')}
      <div class="setrow stone"><span>저장 초기화</span><button class="tgl warn" data-a="wipe">지우기</button></div>
      <button class="ghost" data-a="back">돌아가기</button></div>`;
    o.onclick = e => {
      const b = e.target.closest('button');
      if (!b || b.closest('.cfwrap')) return;
      if (b.dataset.k) { st[b.dataset.k] = !st[b.dataset.k]; save(); openSettings(); }
      else if (b.dataset.a === 'wipe') askConfirm(o, '저장을 모두 지울까요?<br><small style="color:#ff9a8a">되돌릴 수 없어요</small>', '지우기', () => { wipeSave(); openTitle(); }, true);
      else if (b.dataset.a === 'back') openTitle();
    };
  }

  // ==================== 캐릭터 만들기 ====================
  const look = { name: '용사', hair: 0, hairColor: null, skin: null, job: 'knight' };

  function openCreate() {
    const hs = typeof HAIR_STYLES !== 'undefined' ? HAIR_STYLES : ['짧은 머리', '긴 머리', '묶은 머리', '삐죽 머리'];
    const hc = typeof HAIR_COLORS !== 'undefined' ? HAIR_COLORS : ['#3a2a1e', '#8a5a2e', '#e8c86a', '#c0392b', '#e8e8f0'];
    const sk = typeof SKIN_COLORS !== 'undefined' ? SKIN_COLORS : ['#f6d7b8', '#e8b88e', '#c08a5e', '#8a5a3a'];
    if (!hc.includes(look.hairColor)) look.hairColor = hc[0];
    if (!sk.includes(look.skin)) look.skin = sk[0];
    if (look.hair >= hs.length) look.hair = 0;
    const o = el('create');
    const jobBtn = k => {
      const j = JOBS[k];
      if (j.locked) return `<button class="jobb stone" disabled><b>${j.name}</b><small>준비 중</small></button>`;
      return `<button class="jobb stone" data-job="${k}" style="--c:${j.color}"><b>${j.name}</b><small>${esc(j.desc)}</small></button>`;
    };
    o.innerHTML = `
      <div class="cleft">
        <button class="ghost back" data-a="back">◀ 처음으로</button>
        <div class="pvbox stone"><canvas id="heroPv"></canvas></div>
        <div class="pvname" id="pvName"></div>
        <div class="pvjob" id="pvJob"></div>
      </div>
      <div class="panel cright">
        <div class="cscroll">
          <div class="crow"><div class="ptitle">이름</div><input class="nameIn" id="heroName" maxlength="8" autocomplete="off" spellcheck="false"></div>
          <div class="crow"><div class="ptitle">머리</div><div class="opts">${hs.map((n, i) => `<button class="opt stone" data-hair="${i}">${esc(n)}</button>`).join('')}</div></div>
          <div class="crow"><div class="ptitle">머리색</div><div class="opts">${hc.map(c => `<button class="sw" data-hc="${c}" style="background:${c}" aria-label="머리색"></button>`).join('')}</div></div>
          <div class="crow"><div class="ptitle">피부</div><div class="opts">${sk.map(c => `<button class="sw" data-sk="${c}" style="background:${c}" aria-label="피부"></button>`).join('')}</div></div>
          <div class="crow"><div class="ptitle">시작 직업</div><div class="jobs">${['knight', 'mage', 'archer', 'rogue'].map(jobBtn).join('')}</div></div>
        </div>
        <button class="start cgo" data-a="go">이 모습으로 시작</button>
      </div>`;
    const inp = el('heroName');
    inp.value = look.name;
    inp.addEventListener('input', () => { look.name = inp.value; refresh(); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') inp.blur(); });
    o.onclick = e => {
      const b = e.target.closest('button');
      if (!b || b.disabled) return;
      const d = b.dataset;
      if (d.hair !== undefined) look.hair = +d.hair;
      else if (d.hc) look.hairColor = d.hc;
      else if (d.sk) look.skin = d.sk;
      else if (d.job) look.job = d.job;
      else if (d.a === 'back') return openTitle();
      else if (d.a === 'go') {
        const name = (look.name || '').trim().slice(0, 8) || '용사';
        if (store.hero) wipeSave();
        hideScreens();
        startNewGame({ name, hair: look.hair, hairColor: look.hairColor, skin: look.skin, job: look.job });
        return;
      }
      refresh();
    };
    show('create');
    mode('create');
    requestAnimationFrame(refresh);
  }

  function refresh() {
    const o = el('create');
    if (!o || o.style.display === 'none') return;
    o.querySelectorAll('[data-hair]').forEach(b => b.classList.toggle('on', +b.dataset.hair === look.hair));
    o.querySelectorAll('[data-hc]').forEach(b => b.classList.toggle('on', b.dataset.hc === look.hairColor));
    o.querySelectorAll('[data-sk]').forEach(b => b.classList.toggle('on', b.dataset.sk === look.skin));
    o.querySelectorAll('[data-job]').forEach(b => b.classList.toggle('on', b.dataset.job === look.job));
    el('pvName').textContent = (look.name || '').trim() || '용사';
    el('pvJob').textContent = JOBS[look.job].name;
    const cv = el('heroPv');
    const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    const w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    if (typeof drawHeroPreview === 'function') {
      drawHeroPreview(cv, { hair: look.hair, hairColor: look.hairColor, skin: look.skin }, look.job);
    }
  }
  window.addEventListener('resize', () => { if (el('create')?.style.display === 'flex') refresh(); });

  // ==================== 직업 사원 ====================
  function openShrine() {
    renderShrine();
    show('shrine');
    mode('menu');
  }
  function closeShrine() {
    el('shrine').style.display = 'none';
    mode('town');
  }

  function jobCard(k) {
    const j = JOBS[k], s = jobState(k);
    const need = jobExpNeed(Math.max(1, s.lv));
    const act = store.activeJob === k;
    return `<div class="panel jcard ${act ? 'act' : ''}" style="--c:${j.color}">
      <div class="jname">${j.name}<small>${s.lv > 0 ? '숙련 Lv ' + s.lv : '아직 안 배움'}</small></div>
      <div class="xbar"><i style="width:${pct(s.exp, need)}%"></i></div>
      <div class="jpas"><b>${esc(j.passive.name)}</b> · ${esc(j.passive.desc)}</div>
      ${act ? '<div class="inuse">사용 중</div>' : `<button class="ghost sel" data-use="${k}">이 직업으로</button>`}
    </div>`;
  }

  function treeRow(k) {
    const j = JOBS[k], s = jobState(k), pk = j.promote, pj = JOBS[pk];
    const reach = s.lv >= 5, b = s.branch5;
    const pct5 = Math.round((TRAIN_BONUS[5] || 0.1) * 100);
    const opt = (choice, title, sub) => {
      let cls = 'dim', note = '숙련 Lv5 필요', attr = '';
      if (reach && !b) { cls = 'open'; note = sub; attr = `data-k="${k}" data-ch="${choice}"`; }
      else if (b === choice) { cls = 'chosen'; note = sub + ' · 선택됨'; }
      else if (b) { cls = 'lock'; note = '🔒 잠김 (보상 아이템으로 다시 고를 수 있음)'; }
      return `<button class="fopt stone ${cls}" ${attr} ${attr ? '' : 'tabindex="-1"'}><b>${title}</b>${note}</button>`;
    };
    let h = jobCard(k);
    h += `<div class="link ${reach ? 'lit' : ''}"></div><div class="lvnode ${reach ? 'lit' : ''}">Lv5</div><div class="link ${reach ? 'lit' : ''}"></div>`;
    h += `<div class="fork ${reach ? 'lit' : ''}">
      ${opt('train', '단련', `스킬 위력 +${pct5}%`)}
      ${opt('promote', '전직: ' + pj.name, `${esc(pj.passive.name)} · ${esc(pj.passive.desc)}`)}
    </div>`;
    if (b === 'promote') h += `<div class="link lit"></div>${jobCard(pk)}`;
    for (const lv of [10, 15, 20]) h += `<div class="link"></div><div class="future"><div class="lvnode">Lv${lv}</div><small>다음 업데이트</small></div>`;
    return `<div class="trow">${h}</div>`;
  }

  function renderShrine() {
    const o = el('shrine');
    const need = expNeed(store.lv);
    o.innerHTML = `<div class="shead">
        <div class="title">직업 사원</div>
        <div class="stat">Lv <b>${store.lv}</b><div class="xbar"><i style="width:${pct(store.exp, need)}%"></i></div>${store.exp}/${need}</div>
        <div class="stat">숙련 합 <b>${masteryUsed()} / ${masteryCap(store.lv)}</b></div>
        <button class="ghost" data-a="close">나가기</button>
      </div>
      <div class="sbody">${START_JOBS.map(treeRow).join('')}<div class="soon">궁수·도적: 준비 중</div></div>`;
    o.onclick = e => {
      const b = e.target.closest('button');
      if (!b || b.closest('.cfwrap')) return;
      if (b.dataset.a === 'close') closeShrine();
      else if (b.dataset.use) { setActiveJob(b.dataset.use); renderShrine(); }
      else if (b.dataset.ch) {
        const k = b.dataset.k, ch = b.dataset.ch;
        const what = ch === 'train' ? '단련' : '전직: ' + JOBS[JOBS[k].promote].name;
        askConfirm(o, `${what}을(를) 고를까요?<br><small style="color:var(--sub)">한 번 고르면 다른 쪽은 잠겨요</small>`, '고르기', () => {
          chooseBranch(k, ch);
          renderShrine();
        });
      }
    };
  }

  // ==================== 결과 ====================
  function showResult(r) {
    const o = el('runResult');
    const pills = (m, cls) => Object.entries(m || {}).filter(([, n]) => n > 0)
      .map(([k, n]) => `<span class="pill ${cls}" style="--c:${MATS[k]?.color || '#fff'}">${esc(MATS[k]?.name || k)} ×${n}</span>`).join('');
    const lines = [];
    const lvUp = r.lvAfter > r.lvBefore;
    lines.push(`<div class="rline stone"><span class="k">경험치</span>+<b>${r.exp || 0}</b>${lvUp ? ` <span class="lvup">레벨 업! Lv ${r.lvBefore} → ${r.lvAfter}</span>` : ''}</div>`);
    if (r.jobKey && JOBS[r.jobKey]) {
      const ju = r.jobLvAfter > r.jobLvBefore;
      lines.push(`<div class="rline stone"><span class="k">숙련</span>${JOBS[r.jobKey].name} +<b>${r.jobExp || 0}</b>${ju ? ` <span class="lvup">숙련 Lv ${r.jobLvBefore} → ${r.jobLvAfter}</span>` : ''}</div>`);
    }
    if (r.skillUps && r.skillUps.length) {
      lines.push(`<div class="rline stone"><span class="k">스킬</span><div class="pills">${r.skillUps.map(s => `<span class="pill gold">${esc(s.name)} Lv ${s.lv}</span>`).join('')}</div></div>`);
    }
    const got = pills(r.mats, ''), lost = pills(r.lost, 'lost');
    lines.push(`<div class="rline stone"><span class="k">재료</span><div class="pills">${got || lost ? got + lost : '<span class="rsub">없음</span>'}</div></div>`);
    o.innerHTML = `<div class="panel rbox">
      <div class="rhead ${r.cleared ? 'win' : 'lose'}">${r.cleared ? '숲 1단계 돌파!' : '쓰러졌다…'}</div>
      <div class="rsub">${r.cleared ? '모든 방을 지나왔어요' : `${r.rooms || 1}번째 방에서 쓰러졌어요`}</div>
      ${r.cleared ? '' : '<div class="rsub red">얻은 재료 절반을 잃었어요</div>'}
      ${r.title ? `<div class="tbanner">칭호 획득: ${esc(r.title)}</div>` : ''}
      <div class="rlist">${lines.join('')}</div>
      <button class="start" data-a="town">마을로</button>
    </div>`;
    o.onclick = e => {
      if (e.target.closest('button')?.dataset.a !== 'town') return;
      o.style.display = 'none';
      enterTown();
    };
    show('runResult');
    mode('result');
  }

  Object.assign(window, { openTitle, openCreate, openShrine, closeShrine, showResult, hideScreens });
})();
