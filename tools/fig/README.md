# 캐릭터·몬스터·보스 그림 굽기

`combat/fig/*.webp`와 `combat/figdata.js`를 만드는 코드. 그림 파일을 가져다 쓴 것은 없고 전부 여기서 그린다.

1. `node build.js` : 그리는 코드를 `pub/index.html` 한 장으로 묶는다.
2. `node bake.js all 0/4` … `3/4` (또는 아이디) : 동작마다 한 장씩 그려 `out/`에 둔다. Playwright가 필요하다.
3. `python3 pack.py 아이디,아이디` · `heroes` · `halo` : 한 판으로 모아 게임 폴더에 넣는다. Pillow가 필요하다.
