# 와일리 릴스 2편과 2027 사업계획발표 인트로

| 편 | 길이 | 저장 | 수정하는 파일 |
|---|---|---|---|
| 1. 와일리 빌딩, 뚜껑을 열어봤습니다 | 25초 | `npm run render` | `src/config.ts` |
| 2. 2번 출구에서 걸어서 2분 | 20초 | `npm run render:route` | `src/route/config.ts` |
| 인트로. 생각 하나를 접어 날렸습니다 (가로 16:9) | 36초 | `npm run render:intro` 다음 `npm run finish:intro` | `src/intro/config.ts` |

세 편은 색, 글꼴, 자막 모양(`src/shared.tsx`)과 3D 무대(`src/stage.ts`), 소리 재료(`scripts/synth.py`)를 함께 씁니다.

# 1편. 뚜껑을 열어봤습니다

강남구청역 앞 와일리 건물 3D 모형의 뚜껑을 열면, 그 안에서 일하는 사람들이 보이는 9:16 릴스입니다.
1080×1920, 30fps, 750프레임. Remotion과 Three.js로 만들었고 사진이나 영상 소스는 쓰지 않았습니다.

## 실행 (Windows PowerShell)

```powershell
cd wylie-reel
npm install
npm run dev        # 미리보기 (브라우저에서 열림)
npm run render     # output/wylie-reel.mp4 로 저장
```

그래픽카드가 없는 PC나 서버에서는 `npm run render:cpu`(2편은 `render:route:cpu`)를 쓰세요. 훨씬 느립니다.

## 수정하는 곳

| 바꾸고 싶은 것 | 파일 | 위치 |
|---|---|---|
| 자막 문구와 시간 | `src/config.ts` | `CAPTIONS` |
| 마지막 "실제 외관과 다를 수 있는…" 안내 | `src/config.ts` | `NOTE` (`enabled: false`로 끔) |
| 카메라 움직임 | `src/config.ts` | `CAMERA` |
| 층이 열리고 닫히는 시간 | `src/config.ts` | `LIFTS`, `SLIDES` |
| 해 지는 시간, 창과 로고가 켜지는 시간 | `src/config.ts` | `NIGHT`, `LIGHTS_ON`, `SIGN_ON` |
| 음성, 효과음, 음악 켜고 끄기와 크기 | `src/config.ts` | `VOICE`, `SFX`, `MUSIC` |
| 효과음과 배경 리듬 | `scripts/soundtrack.py` | 프레임 숫자 (실행: `python3 scripts/soundtrack.py`) |
| 건물 외벽, 창, 간판 | `../wylie-building/model.js` | `LOOK` (웹 3D 모형과 함께 바뀜) |

층 움직임 시간을 바꾸면 `soundtrack.py`의 같은 프레임 숫자도 맞춰야 소리가 맞습니다.

## 장면

| 시간 | 화면 | 음성 |
|---|---|---|
| 0–3초 | 거리에서 다가가면 위 두 층과 옥상이 통째로 들린다 | 강남구청역 앞 건물, 뚜껑을 열어봤습니다. |
| 3–7초 | 라운지. 계단식 좌석에서 주황 소파로 | 라운지는, 모이면 무대가 됩니다. |
| 7–13초 | 4층 책상 위, 5층이 밀려 들어오고 노란 의자로 | 4층과 5층은 와일리. 웹과 앱을 만들고, 브랜드를 키웁니다. |
| 13–17초 | 옥상 모임, 해가 지고 줄조명이 켜진다 | 일이 끝나면, 옥상에 모입니다. |
| 17–21초 | 모든 층이 벌어지고 사람에게 다가간다 | 건물을 열어보니, 사람이 있었습니다. |
| 21–25초 | 층이 닫히고 창이 아래부터 켜진 뒤 로고가 켜진다 | 학동로 336, 와일리. |

## 소리

- 음성: 일레븐랩스 TaeHyeon, `public/audio/narr_raw.mp3`(원본) → `narr.mp3`(음량 정리)
- 효과음과 배경 리듬: 직접 합성해서 저작권 문제가 없습니다.

# 2편. 2번 출구에서 걸어서 2분

강남구청역 2번 출구에서 와일리까지, 건물 번호 342 → 338 → 336을 따라가는 길 안내입니다. 600프레임.

| 시간 | 화면 | 음성 |
|---|---|---|
| 0–3.5초 | 위에서 본 길에 노란 선이 그려진다 | 강남구청역에서 와일리까지, 걸어서 2분. |
| 3.5–6초 | 2번 출구를 올라와 사거리를 등지고 걷는다 | 2번 출구로 나와, 사거리를 등지고 걸어요. |
| 6–9초 | 342 간판과 따릉이 | 건물 번호만 보세요. 342. |
| 9–12초 | 버스정류장과 338 간판 | 338. |
| 12–15초 | 학동로50길을 건넌다, 336 간판 | 작은 길을 건너면, 336. |
| 15–20초 | 밤이 되고 4층, 5층, 로고가 차례로 켜진다 | 4층과 5층, 와일리입니다. |

| 바꾸고 싶은 것 | `src/route/config.ts`의 위치 |
|---|---|
| 자막, 큰 번호, 첫 장면 이름표 | `CAPTIONS`, `NUMBER`, `PINS` |
| 걷는 속도와 빠르게 넘어가는 구간 | `WALK` (소리는 `scripts/route_soundtrack.py`의 `WALK`도 같이) |
| 카메라 | `CAMERA` |
| 밤이 되는 시간, 층과 로고가 켜지는 시간 | `NIGHT`, `FLOORS_ON`, `SIGN_ON` |
| 출구, 정류장, 주변 건물, 번호 간판 | `../wylie-building/model.js`의 `street()` |

- 출구, 정류장, 골목의 위치는 OpenStreetMap에서 잰 값입니다. 주변 건물의 높이와 모양, 번호 간판은 연출입니다.
- 3D 모형은 7층 건물, 1층 소통공간 라운지로 바로잡았지만 1편과 2편 영상은 아직 새로 뽑지 않았습니다. 2편의 1층 유리는 `src/route/Street.tsx`에서 흐리게 해 둔 상태입니다.
- 소리만 바꿀 때는 `python3 scripts/route_soundtrack.py`와 `python3 scripts/route_remux.py`를 차례로 실행하면 3D 장면을 다시 그리지 않고 `output/wylie-route-final.mp4`가 나옵니다.
- 음성: 일레븐랩스 TaeHyeon, `public/audio/route_narr_raw.mp3`(원본) → `route_narr.mp3`(음량 정리)

# 인트로. 생각 하나를 접어 날렸습니다

2027년 사업계획발표를 여는 영상입니다. 2번 출구에서 날린 종이비행기가 1층 소통공간 라운지를 돌고 4층 일하는 공간에 내려앉은 뒤, 새벽 하늘로 다시 날아갑니다.
1920×1080, 30fps, 1080프레임. 내레이션 없이 음악과 효과음만 있습니다.

| 시간 | 화면 | 자막 |
|---|---|---|
| 0–5초 | 2번 출구 앞에서 종이비행기를 날린다 | 생각 하나를 접어 날렸습니다. |
| 5–12초 | 해 질 녘 거리를 지나 열린 현관으로 들어간다 | |
| 12–18초 | 1층 라운지를 한 바퀴 돈다 | 1층에서, 이야기가 되고 |
| 18–21초 | 유리문으로 나와 건물을 끼고 4층으로 오른다 | |
| 21–27초 | 책상 사이를 지나 직원의 손에 내려앉는다 | 4층에서, 일이 됩니다. |
| 27–31초 | 날이 밝고, 창밖으로 다시 날린다 | 그리고 다시, 날립니다. |
| 31–36초 | 새벽 하늘로 날아오르고 제목이 뜬다 | 2027 와일리 사업계획 |

```powershell
npm run render:intro   # 그림만 저장 (그래픽카드가 없으면 render:intro:cpu)
npm run finish:intro   # 소리를 만들어 입힌다 (Python, numpy, ffmpeg 필요)
```

`output/wylie-intro-2027.mp4`(발표용)와 `output/wylie-intro-2027-last.png`(마지막 화면, 첫 슬라이드 배경용)가 나옵니다. 소리만 바꿀 때는 `finish:intro`만 다시 실행하면 됩니다.

| 바꾸고 싶은 것 | `src/intro/config.ts`의 위치 |
|---|---|
| 마지막 제목 (글자 없이 끝내려면 `enabled: false`) | `TITLE` |
| 자막 문구, 시간, 위치와 크기 | `LINES`, `LINE_BOX` |
| 비행 경로와 속도 | `PATH_START`, `PATH_FLIGHT`, `PATH_THROW`, `PATH_DAWN` |
| 카메라 | `CAM_START`, `CAM_FLIGHT`, `CAM_DAWN` |
| 해 지고 밝아지는 시간, 하늘색, 실내 밝기 | `NIGHT`, `DUSK`, `DAWN`, `SKY`, `SKY_DAWN`, `LEVELS` |

장면 시간을 바꾸면 `scripts/intro_soundtrack.py`의 같은 프레임 숫자도 맞춰야 소리가 맞습니다.
