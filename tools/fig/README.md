# 캐릭터·몬스터·보스 그림 굽기

`combat/fig/*.webp`와 `combat/figdata.js`를 만드는 코드. 그림 파일을 가져다 쓴 것은 없고 전부 여기서 그린다.

1. `node build.js` : 그리는 코드를 `pub/index.html` 한 장으로 묶는다.
2. `node bake.js all 0/4` … `3/4` (또는 아이디) : 동작마다 한 장씩 그려 `out/`에 둔다. Playwright가 필요하다.
3. `python3 pack.py 아이디,아이디` · `heroes` · `halo` : 한 판으로 모아 게임 폴더에 넣는다. 굽지 않은 그림의 자리표는 그대로 둔다. Pillow가 필요하다.
4. `python3 bundle.py 폴더` : 폰 시험판용으로 스크립트와 그림을 index.html 한 장에 넣는다(16MB 안에서, 남는 그림은 폴더의 fig/).

보스 1~4의 앞모습(얼굴·가슴)은 `front.js`에 있다.
5. `node tall.js` : 장비 창에 서는 긴 비율의 모습(`combat/tall.js`)을 만든다. `hero3.js`나 `shade.js`를 고치면 다시 돌린다.
