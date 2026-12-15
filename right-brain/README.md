# AI 시대, 인간의 경쟁력은 우뇌다

인스타그램 릴스 / 유튜브 쇼츠 · 1080×1920 (9:16) · 30 fps · 54초 · MP4 (H.264 + AAC) · Remotion + React + TypeScript

AI가 논리·분석·계산을 평준화할수록 상상력·공감·소통·위엄 같은 능력이 경쟁력이 된다는 메시지를,
3×3 통합 스토리보드(`storyboard.png`)의 아홉 장면과 내레이션으로 전한다. 좌뇌·우뇌는 신경과학적 단정이 아니라 비유로 쓴다.

최종 파일: `right_brain_final.mp4` (git에는 올리지 않음 — 아래 명령으로 다시 만든다)

## 만들기

```bash
npm install
npm run split      # storyboard.png → scenes/scene_01…09.png, public/scenes/(3배 작업본), public/layers/(저울 분리)
npm run audio      # 내레이션 배치 + 음악·효과음 합성 → public/audio/track.mp4, src/data/voice.json, subtitles.srt
npm run render     # right_brain_final.mp4
npm run verify     # 해상도·프레임 수·코덱 확인 + 장면별 스틸
python3 scripts/check_safe.py   # 전 프레임: 위 350px · 아래 330px · 오른쪽 150px(글자 영역) 점검
```

`split`, `audio`, `check_safe`는 Python 3 (numpy, Pillow, opencv-python)이 필요하다.

## 디자인

Round Minimal 3D — Warm White `#F8F8F4`, Lime `#C6ED00`, Charcoal `#171717`, Light Gray `#E5E5E5`, Pretendard Bold / ExtraBold.
가로(16:9) 원본은 늘이지 않고 폭에 맞춰 놓으며, 위아래 여백은 그림의 가장자리 색이 웜 화이트로 풀려 나가는 배경으로 잇는다.
라임색은 흰 바탕에서 글자색으로 쓰면 읽기 어려워, 강조 단어는 **라임 마커 위의 차콜 글자**로 표시한다.
위 350px · 아래 330px에는 배경만 두고, 글자는 x 930 안쪽에 둔다.

## 구성

| 파일 | 역할 |
|---|---|
| `src/data/timeline.json` | 장면 길이, 자막 블록(`{…}` = 라임 마커), 내레이션 단위의 시작 프레임 |
| `src/data/voice.json` | 내레이터가 각 단어를 말하는 프레임 (자동 생성). 자막과 모션 큐가 이것을 따른다 |
| `scripts/split_storyboard.py` | 흰 구분선을 픽셀에서 찾아 3×3으로 분할 |
| `scripts/make_layers.py` | 9번 장면의 저울을 배경 · 빔+두 뇌 · 받침으로 분리 (실제로 기울이기 위해) |
| `scripts/build_audio.py` | 내레이션을 무음 구간에서만 잘라 배치(속도 변경 없음), BGM·효과음 합성, 믹스 |
| `src/components/Stage.tsx` · `Type.tsx` | 화면(카메라·배경 연장·글로우), 자막·필·영문 타이포 |
| `src/Scenes.tsx` · `src/Film.tsx` | 장면 9개, 라임 전환, 전체 합성 |

## 장면

| | 시간 | 그림 | 연출 |
|---|---|---|---|
| S1 | 0–3 s | 1 | 얼굴에서 뇌로 틸트 업, 좌뇌(회색)·우뇌(라임) 차례로 강조, 양쪽 라벨 |
| S2 | 3–8.5 s | 2 | 푸시 인 + 패럴랙스, 막대·꺾은선 상승, 논리·분석·계산·언어 칩 |
| S3 | 8.5–13 s | 3 | 로봇으로 빠른 푸시 인, 네 단어가 로봇으로 빨려 들어감, AI |
| S4 | 13–15 s | 4 | 음악이 물러나고 얼굴 → 물음표, "그렇다면 우뇌는?" |
| S5 | 15–19 s | 5 | 라임 에너지 확산, 상상력·직관·감성·통찰이 오브젝트와 함께 등장 |
| S6 | 19–25 s | 5 (다른 구도) | IMAGINATION(점선 원·반짝임) → CONNECTION(오브젝트 사이 연결선) |
| S7 | 25–34.5 s | 6 · 7 · 8 | EMPATHY 공감(하트 확장) · COMMUNICATION 소통(연결선) · DIGNITY 위엄(크레인 업) |
| S8 | 34.5–45.5 s | 8 · 7 | 풀 아웃, 사람들이 모이고 연결선이 퍼짐, 공감의 깊이 · 상상의 넓이 · 사람을 움직이는 힘 |
| S9 | 45.5–54 s | 9 | 저울이 수평이 되었다가(평준화) 우뇌 쪽으로 기울고, 화이트 전환, 최종 문구 |

## 내레이션

ElevenLabs · Miller (`7YOalxFVXU7SwIZeJCX2`) · eleven_v4 · 테이크 A (52.4초). 원본과 단어 타임스탬프: `audio/narration/`.
