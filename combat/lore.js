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
