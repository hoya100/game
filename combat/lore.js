// v6.7: 이야기 조각 — 보스가 남기는 한 줄(이름 조각), 단계마다 드러나는 단서, 왕의 말(화면 아래 자막 한 줄).
// 전투·패턴은 건드리지 않는다. 대사는 설명하지 않고 조각으로만 보여 준다.
const LORE = {
  1: { frag: '근위대장의 이름. 문을 지키라는 명만 남고, 누가 명했는지는 잊었다.', clue: '이 문은 누군가를 위해 지켜지고 있었다.' },
  2: { frag: '늙은 신하의 이름. 비석마다 이름을 새기려 했으나, 새길 이름이 남아 있지 않았다.', clue: '무덤은 비어 있었다. 아직 누군가 이들을 기억한다는 듯이.' },
  3: { frag: '종지기의 이름. 밤이 오기 전 아이들을 불러 모으던 종소리가 귀에 남는다.', clue: '종은 마을을 가두려고 울린 것이 아니었다.' },
  4: { frag: '왕의 오랜 벗의 이름. 맹세의 말은 지워지고 무릎 꿇던 자세만 남았다.', clue: '맹세의 끝 구절만 남아 있다. "모든 이름은 왕께서 읽으시리라."' },
  5: { frag: '기록관의 이름. 읽지 않으려 스스로 혀를 잘랐다.', clue: '기록은 모두 왕관으로 갔다. 그것을 읽은 눈은 하나뿐이었다.' },
  6: { frag: '왕관을 벼린 장인의 이름. 제가 지핀 불이니 제가 끄겠다며 불 속으로 걸어 들어갔다.', clue: '왕관의 불이 꺼지면, 왕이 무너진다.' },
  7: { frag: '선왕의 이름. 밤이 오던 날 아이들을 놓친 손이, 아직 무언가를 붙잡으려 한다.', clue: '아버지는 아이들을 지키지 못했다. 아들은 다시는 잃지 않겠다고 했다.' },
  8: { frag: '왕비의 이름. 한 글자가 비어 있다. 그 글자만은 왕도 읽지 못했다.', clue: '깨진 거울 속에서 왕이 밤을 삼키고 있었다. 지상의 빛은 그 값이었다.' },
  9: { frag: '이름이 아니라 이름들이다. 모두 왕관 앞까지 내려왔던 자들이다.', clue: '그들도 이름을 먹으며 내려왔다. 나처럼. 왕관은 아직 그릇을 기다린다.' },
  10: { frag: '왕의 이름. 끝까지 모든 이름을 읽고 있던 목소리.', clue: '지상에 처음으로 밤이 내렸다.' },
};
const KING_LINES = { meet: '이름을 말해 보아라.', rise: '계승 시험을 시작하마.', fall: '…좋다. 이제 네 차례다.' };

// 끝 화면: 보스 이름 바로 아래에 그 이름 조각의 한 줄
const _loreEnd = endLines;
endLines = function () { const out = _loreEnd(); if (S.over === 'won' && LORE[S.stage]) out.splice(1, 0, LORE[S.stage].frag); return out; };

// 왕의 말: 처음 마주칠 때, 3페이즈에 일어설 때, 쓰러질 때
function kingSay(text, t = 3.2) { S.say = { text, t, max: t }; }
const _loreUpdate = updateStage;
updateStage = function (dt) {
  _loreUpdate(dt);
  if (S.say) { S.say.t -= dt; if (S.say.t <= 0) S.say = null; }
  if (S.mode !== 'dungeon' || S.stage !== 10) return;
  const b = S.enemies.find(e => e.kind === 'boss');
  if (b && !b.saidMeet && b.state !== 'spawn') { b.saidMeet = true; kingSay(KING_LINES.meet); }
  if (b && b.phase >= 3 && !b.saidRise) { b.saidRise = true; kingSay(KING_LINES.rise); }
  if (S.winT > 0 && !S.saidFall) { S.saidFall = true; S.winT += 1.6; kingSay(KING_LINES.fall, S.winT); }   // 마지막 말을 들을 만큼만 정적을 늘린다
};
const _loreTells = drawStageTells;
drawStageTells = function (g) {
  _loreTells(g);
  const s = S.say; if (!s) return;
  screenT(); g.globalAlpha = Math.min(1, (s.max - s.t) * 2.5, s.t * 1.5);
  g.font = '15px ' + FONT; const tw = g.measureText(s.text).width, y = vh - 30;   // 화면 아래 한 줄(조작 버튼 사이)
  g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(vw / 2 - tw / 2 - 16, y - 13, tw + 32, 26);
  g.fillStyle = 'rgba(236,228,210,0.95)'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s.text, vw / 2, y); g.textBaseline = 'alphabetic';
  g.globalAlpha = 1; floorT();
};

// ================= v6.8: 구상서 14절을 전투에 =================
// 10 밤을 삼킨 왕: 1·2페이즈는 옥좌에서 움직이지 않고, 새어 나온 밤이 대신 싸운다(파동·내려찍기·끌어당김·불려 나오는 것들).
// 3페이즈("계승 시험을 시작하마")에 일어서서 직접 싸운다.
BOSSN[10].pats = [['ring2', 'void', 'summon', 'fan'], ['ring2', 'void', 'devour', 'silence', 'bellPlant', 'fan'], ['combo', 'lunge', 'behind', 'void', 'devour', 'form']];
const onThrone = b => b.stage === 10 && b.phase < 3;
const _loreBossN = updateBossN;
updateBossN = function (b, dt, d, toP) {
  if (!onThrone(b)) return _loreBossN(b, dt, d, toP);
  if (b.throneX == null) { b.throneX = b.x; b.throneY = b.y; }
  const sp = BOSSN[10].speed; BOSSN[10].speed = 0; _loreBossN(b, dt, d, toP); BOSSN[10].speed = sp;
  b.x = b.throneX; b.y = b.throneY; b.vx = b.vy = 0; b.moveT = 0;   // 밀려나지도 않는다
  if (Math.random() < dt * 14) { const a = Math.random() * 6.283, R = b.r * (0.6 + Math.random() * 0.5);   // 몸에서 새어 나오는 밤
    addPart(b.x + Math.cos(a) * R, b.y + Math.sin(a) * R, 14, Math.cos(a) * 30, Math.sin(a) * 30, 18, 1.1, Math.random() < 0.3 ? '#3a2a5a' : '#0c0a14', 3); }
};
// 7 선왕의 그림자: 등 뒤에서 솟을 때 가끔 같은 말을 되풀이한다 / 1 녹슨 파수꾼: 오는 자마다 이름을 묻는다
const BOSS_LINES = { 1: { meet: '…이름은.' }, 7: { again: '네가 질 짐이 아니다.' } };
const _lorePat = PAT.behind;
PAT.behind = function (b) { if (b.stage === 7 && !(S.say && S.say.t > 0) && (S.t - (b.saidAt ?? -99)) > 9) { b.saidAt = S.t; at(b, 0.6, () => kingSay(BOSS_LINES[7].again, 2.4)); } return _lorePat(b); };
const _loreUpdate2 = updateStage;
updateStage = function (dt) {
  _loreUpdate2(dt);
  if (S.vision) { S.vision.t -= dt; if (S.vision.t <= 0) S.vision = null; }
  if (S.mode !== 'dungeon' || S.stage !== 1) return;
  const b = S.enemies.find(e => e.kind === 'boss'); if (b && !b.saidMeet && b.state !== 'spawn') { b.saidMeet = true; kingSay(BOSS_LINES[1].meet, 2.4); }
};
// 8 거울 속의 왕비: 진짜를 치면 깨진 거울에 왕이 밤을 삼키던 장면이 잠깐 비친다(싸움마다 한 번)
const _loreHit = genOnHit;
genOnHit = function (b, dmg, dir) {
  const had = b.stage === 8 && S.enemies.some(e => e.kind === 'illusion'), r = _loreHit(b, dmg, dir);
  if (r !== false && had && !S.sawMirror) { S.sawMirror = true; S.vision = { t: 2.6, max: 2.6 }; }
  return r;
};
// 그리기: 옥좌(바닥) · 거울에 비친 장면(화면)
const _loreFloor = drawStageFloor;
drawStageFloor = function (g) {
  _loreFloor(g);
  if (S.mode !== 'dungeon' || S.stage !== 10) return;
  const b = S.enemies.find(e => e.kind === 'boss'); if (!b || b.throneX == null) return;
  const x = b.throneX, y = b.throneY, up = b.phase >= 3;   // 일어선 뒤엔 빈 옥좌만 남는다
  g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(x - 40, y - 8, 80, 34);
  g.fillStyle = '#2a2418'; g.fillRect(x - 40, y - 92, 80, 106); g.fillStyle = '#3a3222'; g.fillRect(x - 32, y - 84, 64, 92);
  g.fillStyle = '#6a5a30'; g.fillRect(x - 40, y - 94, 80, 3); [-30, -10, 10, 30].forEach(o => g.fillRect(x + o - 2, y - 104, 4, 10)); g.fillRect(x - 46, y - 10, 10, 24); g.fillRect(x + 36, y - 10, 10, 24);
  if (!up) { g.fillStyle = 'rgba(10,6,20,0.5)'; g.beginPath(); g.ellipse(x, y + 18, 70 + Math.sin(S.t * 2) * 6, 22, 0, 0, 7); g.fill(); }   // 발밑에 고인 밤
};
const _loreTells2 = drawStageTells;
drawStageTells = function (g) {
  _loreTells2(g);
  const v = S.vision; if (!v) return;
  screenT(); const k = Math.min(1, (v.max - v.t) * 3, v.t * 1.2), cx = vw / 2, cy = vh * 0.4, rw = Math.min(78, vw * 0.1), rh = rw * 1.25, z = rw / 150;
  g.globalAlpha = 0.3 * k; g.fillStyle = '#05040a'; g.fillRect(0, 0, vw, vh);
  g.globalAlpha = 0.75 * k; g.save(); g.translate(cx, cy); g.scale(z, z); g.translate(-cx, -cy); const RW = rw / z, RH = rh / z; g.beginPath(); g.ellipse(cx, cy, RW, RH, 0, 0, 7); g.clip();
  g.fillStyle = '#1a1826'; g.fillRect(cx - RW, cy - RH, RW * 2, RH * 2);
  g.fillStyle = '#0a0810'; g.fillRect(cx - 22, cy - 10, 44, RH); g.beginPath(); g.arc(cx, cy - 26, 18, 0, 7); g.fill();   // 왕의 몸
  g.fillStyle = '#b0902a'; g.beginPath(); g.moveTo(cx - 16, cy - 40); g.lineTo(cx - 16, cy - 54); g.lineTo(cx - 8, cy - 46); g.lineTo(cx, cy - 58); g.lineTo(cx + 8, cy - 46); g.lineTo(cx + 16, cy - 54); g.lineTo(cx + 16, cy - 40); g.fill();   // 왕관
  for (let i = 0; i < 26; i++) { const a = i * 2.4 + S.t * 0.7, f = ((S.t * 0.6 + i * 0.137) % 1), R = (1 - f) * RW * 1.3;   // 사방의 밤이 입으로 빨려 든다
    g.fillStyle = i % 3 ? '#000' : '#3a2a5a'; g.fillRect(cx + Math.cos(a) * R - 3, cy - 20 + Math.sin(a) * R * 0.9 - 3, 6, 6); }
  g.restore(); g.globalAlpha = 0.85 * k;
  g.strokeStyle = '#8a8aa0'; g.lineWidth = 3; g.beginPath(); g.ellipse(cx, cy, rw, rh, 0, 0, 7); g.stroke();
  g.strokeStyle = 'rgba(230,230,255,0.7)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(cx - rw * 0.7, cy - rh * 0.5); g.lineTo(cx - 10, cy + 6); g.lineTo(cx + rw * 0.3, cy - rh * 0.8); g.moveTo(cx - 10, cy + 6); g.lineTo(cx + rw * 0.6, cy + rh * 0.6); g.stroke();   // 금
  g.globalAlpha = 1; floorT();
};
