# 이런 회사는 망한다 — 5 Signs of a Dying Company

인스타그램 릴스 · 1080×1920 (9:16) · 30 fps · 30초 · MP4 (H.264 + AAC) · Remotion

통합 스토리보드 한 장(`storyboard.png`, 위 4컷 · 아래 3컷)을 7개 장면으로 나눠 만든 모션그래픽.
화면의 균열이 장면마다 하나씩 늘어나고, 컷이 바뀌어도 사라지지 않는다.

최종 파일: `dying_company_final.mp4` (git에는 올리지 않음 — 아래 명령으로 다시 만든다)

## 만들기

```bash
npm install
npm run split      # storyboard.png → scenes/ (7컷) + public/scenes/ (3배 작업본) + public/layers/
npm run audio      # 내레이션 배치 + 음악·효과음 합성 → public/audio/track.mp4, subtitles.srt
npm run render     # dying_company_final.mp4
npm run verify     # 해상도·프레임 수·코덱 확인 + 장면별 스틸
```

`split`, `audio`는 Python 3 (numpy, Pillow, opencv-python)이 필요하다.

## 구성

| 파일 | 역할 |
|---|---|
| `src/data/timeline.json` | 장면 길이, 자막(`{…}` = 라임 강조어), 큐, 균열이 자라는 프레임. 영상과 사운드가 같이 읽는다 |
| `scripts/split_storyboard.py` | 흰 구분선을 픽셀에서 찾아 행별로 따로 분할 (위 4컷 · 아래 3컷은 폭이 다르다) |
| `scripts/make_layers.py` | 앞쪽 캐릭터 분리(패럴랙스), 건물 균열 발광선(S01), 꺼진 창문(S07) |
| `scripts/build_audio.py` | 내레이션 배치 + 저음 BGM과 효과음 합성 (샘플·외부 음원 없음), `src/data/voice.json` 생성 |
| `src/components/Cracks.tsx` | 화면 균열: SVG path가 `stroke-dashoffset`으로 자란다. 모든 장면이 같은 균열을 공유 |
| `src/components/Stage.tsx` | 카메라(크롭·이동·3D 기울기), 레이어, 먼지 |
| `src/Scenes.tsx` | 장면 7개 |
| `src/Film.tsx` | 전체 합성: 장면, 균열, 전환 섬광, 자막 |

## 화면 규칙

- 위 350px, 아래 330px에는 배경만 둔다. 그림은 y 356–1256, 자막은 그 아래 y 1290–1580.
- 글자는 x 930을 넘지 않는다.
- 마지막 장면만 그림 창을 y 1456까지 넓히고 문장을 화면 가운데(y 960)에 둔다.

## 장면

| | 시간 | 카메라 | 균열 |
|---|---|---|---|
| S01 | 0–3 s | 건물로 빠른 푸시인, 건물 균열을 따라 라임 섬광 | (건물에만) |
| S02 | 3–7 s | 퇴사자 → 험담하는 직원들로 패닝 | 화면 왼쪽 가장자리에 첫 균열 |
| S03 | 7–12 s | 모래시계로 줌인, 마지막 문장에서 0.6초 정지 | 첫 균열이 자란다 |
| S04 | 12–16 s | 지친 직원 → 경영진 → 둘을 한 화면에 | 오른쪽에서 두 번째 |
| S05 | 16–20 s | 깃발 → 지친 직원들로 틸트다운, 라임 조명이 꺼진다 | 왼쪽 위에서 세 번째 |
| S06 | 20–25 s | 떠나는 사람을 따라가는 트래킹 | 화면 전체로 번진다 |
| S07 | 25–30 s | 소리가 끊기고, 건물에서 천천히 줌아웃 | 남아 있다 |

## 사운드

120 BPM(1박 = 15프레임) 기준. 장면이 갈수록 저음 펄스가 촘촘해지고 커진다.
균열음은 균열이 자라는 프레임마다, 초침은 S03의 박마다(정지 구간에서 멈춤), 발걸음은 S06의 박마다.
25초에 음악과 모든 소리가 6ms 안에 끊기고, 이후에는 건물의 삐걱임·균열음·떨어지는 조각 소리만 남는다.

## 내레이션

ElevenLabs · Miller (`7YOalxFVXU7SwIZeJCX2`) · eleven_v4 · 테이크 A (`audio/narration/take-a.mp3`, 28.2초).
속도는 바꾸지 않았고, 문장 사이의 무음에서만 잘라 각 장면의 시작에 놓았다 (`timeline.json`의 `voice.units`).
자막의 단어는 그 단어가 발음되는 프레임에 나타난다 (`src/data/voice.json`).
말하는 동안 음악과 효과음은 300–4000Hz 대역에서 물러나고, 화면 균열은 가능한 한 말 사이의 쉼에서 갈라진다.
