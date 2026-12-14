# AI REDESIGN

인스타그램 릴스 · 1080×1920 (9:16) · 30 fps · 74초 · MP4 (H.264 + AAC) · Remotion + React + TypeScript

기존 방식에 AI를 끼워 넣는 것과 AI를 전제로 처음부터 다시 설계하는 것의 차이를, 웨이모의 무인 택시를 사례로 전하는 영상.
2열×4행 통합 스토리보드(`storyboard.png`)를 8개 장면으로 나눠 검정 바탕 위에 올리고, 내레이션에 맞춰 자막·카메라·HUD가 움직인다.

최종 파일: `ai_redesign_final.mp4` (git에는 올리지 않음 — 아래 명령으로 다시 만든다)

## 만들기

```bash
npm install
npm run split      # storyboard.png → scenes/scene_01…08.png + public/scenes/ (3배 작업본) + public/layers/
npm run audio      # 내레이션 배치 + 음악·효과음 합성 → public/audio/track.mp4, src/data/voice.json, subtitles.srt
npm run render     # ai_redesign_final.mp4
npm run verify     # 해상도·프레임 수·코덱 확인 + 장면별 스틸
```

`split`, `audio`는 Python 3 (numpy, Pillow, opencv-python)이 필요하다.

## 산출물

| | 위치 |
|---|---|
| 최종 영상 | `ai_redesign_final.mp4` |
| 분할된 8개 장면 | `scenes/scene_01.png` … `scene_08.png` |
| 내레이션 원본 · 단어 타임스탬프 | `audio/narration/take-a.mp3`, `words-a.json` |
| 믹스 · 스템 | `public/audio/track.mp4`, `audio/narration.m4a`, `audio/bgm.m4a`, `audio/sfx.m4a` |
| 자막 파일 | `subtitles.srt` |

## 구성

| 파일 | 역할 |
|---|---|
| `src/data/timeline.json` | 장면 길이, 자막 블록(`{…}` 라임, `{+…}` 라임+크게, `{-…}` 취소선), 내레이션 단위의 시작 프레임, 엔딩 문구 |
| `src/data/voice.json` | 내레이터가 각 단어를 말하는 프레임 (자동 생성). 자막과 모션 큐가 이것을 따른다 |
| `scripts/split_storyboard.py` | 흰 구분선을 픽셀에서 찾아 2×4로 분할 |
| `scripts/make_layers.py` | HUD 아이콘(S2), 카드(S5), 물음표·말풍선(S6), 노트의 지워진/비어 있는 상태(S7), 캐릭터(S8) 분리 |
| `scripts/build_audio.py` | 내레이션을 무음 구간에서만 잘라 배치, BGM·효과음 합성, 믹스 |
| `src/components/Stage.tsx` · `Type.tsx` | 화면(카메라·레이어·글로우), 자막과 대형 타이포 |
| `src/Scenes.tsx` · `src/Film.tsx` | 장면 8개 + 엔딩, 전체 합성 |

## 장면

| | 시간 | 연출 |
|---|---|---|
| S1 | 0–6 s | AI 큐브로 빠른 푸시인, 라임 발광, '힘들다'에서 화면 진동 |
| S2 | 6–14.5 s | 택시로 푸시인, 문장마다 HUD 아이콘 활성화(수치·스캔 라인), 운전기사 표시 |
| S3 | 14.5–23.5 s | 강한 타격음과 함께 컷, 좌우 이동과 줌, 센서 스캔, 빈 운전석 표시, '운전기사 없이' 최대 크기 |
| S4 | 23.5–32.5 s | 왼쪽 AI ADD-ON(회색으로 어두워짐) / 오른쪽 AI REDESIGN(설계도가 그려지고 라임으로), '출발점 자체가 다르다' |
| S5 | 32.5–42 s | 카드 세 장이 차례로 등장, +AI가 붙을수록 화면이 복잡해짐, 캐릭터로 줌 |
| S6 | 42–52.5 s | 음악이 물러나고 질문이 하나씩, 말풍선 순차 활성화, 마지막 질문 뒤 정적 |
| S7 | 52.5–61.5 s | 기존 조직도가 지워지고 형광펜을 따라 새 구조 등장, 빛으로 전환 |
| S8 | 61.5–68.5 s | 화살표 발광, 캐릭터·배경 패럴랙스, 풀아웃 후 블랙 |
| 엔딩 | 68.2–74 s | DON’T JUST ADD AI. / REDESIGN EVERYTHING. / AI를 전제로 모든 것을 다시 설계하라. |

## 내레이션

ElevenLabs · Miller (`7YOalxFVXU7SwIZeJCX2`) · eleven_v4 · 테이크 A (66.6초).
속도는 바꾸지 않았고, 문장 사이의 무음에서만 18개 단위로 잘라 배치했다. 그래서 영상 길이는 60초가 아니라 74초다.
말하는 동안 음악과 효과음은 300–4000Hz 대역에서 물러난다.

## 화면 규칙

- 위 350px, 아래 330px에는 배경만 둔다. 그림은 y 356–1250, 자막은 그 아래.
- 글자는 x 930을 넘지 않는다.
- 그림은 늘리지 않는다. 장면의 검정 배경이 화면의 검정으로 이어진다.
