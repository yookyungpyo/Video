# AI 시대, 영업의 가치

인스타그램 릴스 (1080×1920, 30 fps, 19초, H.264 + AAC). 5컷 통합 이미지 한 장을 잘라 만든 Round Minimal 3D 모션그래픽.
모든 컷과 모션은 120 BPM 음악의 박자(1박 = 15프레임)에 맞춰져 있다.

| 산출물 | 내용 |
|---|---|
| `AI_Sales_Value_Final.mp4` | 최종 영상 (git에는 올리지 않음 — `npm run render`로 생성) |
| `subtitles.srt` | 자막 |
| `scenes/scene_01…05.png` | 통합 이미지에서 분리한 5개 장면 원본 |
| `src/data/timeline.json` | 장면·자막·큐 타임라인 설정 (영상과 음악이 함께 읽음) |

## 다시 만들기

```bash
npm install
python scripts/split_storyboard.py   # storyboard.png → scenes/, public/scenes/ (×3)
python scripts/make_layers.py        # 연결점 불빛·광선을 레이어로 분리 → public/layers/
python scripts/build_audio.py        # 나레이션 배치, 음악·효과음 합성, 믹스, subtitles.srt
npm run render                       # AI_Sales_Value_Final.mp4
npm run verify                       # 규격 확인 + 장면별 스틸
```

Python: numpy, Pillow, opencv-python. ffmpeg는 Remotion에 들어 있는 것을 쓴다. 음악과 효과음은 모두
`build_audio.py`가 합성한다(외부 음원 없음).

## 타임라인

| 초 | 장면 | 컷 | 연출 |
|---|---|---|---|
| 0–4 | 연결하는 능력 | 01 | 푸시인, 라임 선을 따라 빛 두 개가 내려가 4박째에 만나며 발광 |
| 4–9 | 휴먼 네트워크 | 02 | 풀아웃, 가운데에서 바깥으로 연결점이 차례로 점등, HUMAN NETWORK 라임 띠 |
| 9–12 | 질문 | 03 | 얼굴 쪽으로 점진 확대, 두 버블 차례로 강조, 마지막 반 박자 정지 |
| 12–15 | SALES | 04 | 비트 드롭에 영업!!!, 반 박자 뒤 SALES!!! (화면 폭의 85%), 방사형 라임·충격파 |
| 15–19 | 영업의 가치 | 05 | 크레인 업, 주변 7명이 차례로 발광, "커진다"에 마지막 코드, 라임 빛이 가장자리에서 번짐 |

## 나레이션

ElevenLabs · Miller (`7YOalxFVXU7SwIZeJCX2`) · eleven_v4 · 테이크 B (`audio/narration/take-b.mp3`, 15.5초).
`build_audio.py`가 테이크를 실제 침묵 구간 한가운데에서만 잘라 문장별로 `timeline.json`의 프레임에 놓는다 —
속도를 바꾸거나 잘라내지 않는다. 자막의 단어는 나레이터가 그 단어를 말하기 시작하는 프레임에 뜬다
(`src/data/voice.json`, 자동 생성). 나레이터가 말하는 동안 음악·효과음은 말소리 대역에서 물러난다.
2번 장면의 두 문장이 4초에 들어가지 않아 2번을 5초, 5번을 4초로 잡았다(전체 19초 유지).

## 화면 규칙 (인스타그램)

- 위 350 px · 아래 330 px: 배경만 (마지막 장면의 라임 빛은 배경으로 번진다).
- 그림은 y 356 아래 창 안에서만 보이고, 자막은 그림 바로 아래(y 1410–1580)에 가운데 정렬.
- SALES!!!는 요청대로 화면 폭의 85%(918 px)라 x 81–999에 걸친다 — 오른쪽 150 px 규칙을 이 한 곳에서만 넘는다
  (y 579–742, 화면 위쪽).
