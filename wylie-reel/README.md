# 와일리 빌딩, 뚜껑을 열어봤습니다 (릴스 25초)

강남구청역 앞 와일리 건물 3D 모형의 뚜껑을 열면, 그 안에서 일하는 사람들이 보이는 9:16 릴스입니다.
1080×1920, 30fps, 750프레임. Remotion과 Three.js로 만들었고 사진이나 영상 소스는 쓰지 않았습니다.

## 실행 (Windows PowerShell)

```powershell
cd wylie-reel
npm install
npm run dev        # 미리보기 (브라우저에서 열림)
npm run render     # output/wylie-reel.mp4 로 저장
```

그래픽카드가 없는 PC나 서버에서는 `npm run render:cpu`를 쓰세요. 훨씬 느립니다.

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
