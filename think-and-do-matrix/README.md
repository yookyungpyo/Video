# THINK × DO 매트릭스 — think-and-do-matrix

첨부 매트릭스 이미지를 디자인 기준으로 React/SVG로 다시 그린 고정형 모션그래픽 릴스입니다.
영상 처음부터 끝까지 4분면 매트릭스가 같은 자리에 같은 크기로 있고, 네 유형의 효과는 각자의 사분면 안에서만 일어납니다.

- React + TypeScript + Remotion 4 · FFmpeg · 1080×1920 · 30fps · H.264(yuv420p, BT.709) + AAC · MP4 faststart
- **결과 파일:** `think_and_do_matrix_final.mp4`
- **길이:** **33.00초(990프레임)** — 목표 30~35초. 장면 길이는 실제 내레이션 길이에 맞췄습니다.
- 내레이션 · 자막 · 배경음 · 효과음이 모두 들어간 완성본입니다.

## 실행 · 렌더링 명령어 (`think-and-do-matrix` 폴더에서)

```bash
npm install                      # 처음 한 번
npm run preview                  # Remotion Studio 미리보기 (컴포지션: ThinkDoMatrix)
npm run render                   # → think_and_do_matrix_final.mp4
npm run verify                   # 해상도 · fps · 프레임 수 · 코덱 · yuv420p · faststart · 오디오 검사
python scripts/check_matrix.py   # 렌더 결과를 프레임 단위로 검사: 매트릭스 고정 여부 + 효과의 영역 침범 여부
```

음성 · 문구를 바꿀 때 (Python: numpy):

```bash
python scripts/split_take.py     # audio/narration/full-take.mp3 → scene-01~06.wav (쉼 위치에서 분할)
python scripts/build_audio.py    # 타이밍(src/data/timing.json) + 배경음/효과음 합성 + 믹스(public/audio/track.mp4) + subtitles.srt
```

## 화면 배치

| 영역 | 위치 | 내용 |
|---|---|---|
| 후킹 문구 | y 372–506 | "조직에는 어떤 유형의 사람이 있을까?" — 첫 프레임부터 있고, 이후에는 조금 어둡게 남습니다 |
| 매트릭스 | 카드 y 520–1400, 사분면 360×360 | 고정. 축 · 구분선 · 축 라벨 · 영문 명칭 · 한글 설명은 첨부 이미지 그대로 |
| 내레이션 자막 | y 1424–1590 | 두 줄 자막 + 핵심 표현(정체 / 무한 반복 / 방향 없는 실행 / 결과의 완성) |

글자는 모두 y 356–1590, x ≤ 930 안에 있습니다(인스타그램 안전 영역).

## 구조 — 매트릭스는 고정, 사분면은 각자

```
src/components/Matrix.tsx     매트릭스(카드 · 축 · 구분선 · 화살표 · 축 라벨). props도 없고 프레임도 읽지 않는 정적 컴포넌트
src/components/Quadrant.tsx   사분면 상자(overflow: hidden으로 효과를 가둠)와 라벨(영문 명칭 + 한글 설명)
src/quadrants/Watchers.tsx    좌하 · 정체
src/quadrants/Thinkers.tsx    우하 · 무한 반복
src/quadrants/Acters.tsx      좌상 · 방향 없는 실행
src/quadrants/Doers.tsx       우상 · 결과의 완성
src/components/Flow.tsx       선 위를 흐르는 빛(후킹의 흰 빛, 엔딩의 오렌지 흐름)
src/components/Captions.tsx   후킹 문구와 자막
src/config/cues.ts            그림과 소리가 함께 쓰는 프레임(전부 내레이션에서 계산)
src/config/levels.ts          사분면 밝기: 설명 중인 영역 100%, 나머지 34%(사라지지 않음)
src/theme.ts                  매트릭스 좌표가 정의된 유일한 곳
```

애니메이션은 `useCurrentFrame` · `interpolate` · `spring`으로만 구현했습니다.

## 장면

| 씬 | 프레임 | 내레이션 | 해당 사분면 안에서 일어나는 일 | 효과음 |
|---|---|---|---|---|
| 01 후킹 | 0–116 | 조직에는, 어떤 유형의 사람이 있을까? | 축과 구분선을 따라 흰 빛이 흐르고, 네 이름이 WATCHERS → THINKERS → ACTERS → DOERS 순으로 켜짐 | 빛 스윕, 상승하는 틱 4번 |
| 02 WATCHERS | 116–265 | 생각도 하지 않고, 행동도 하지 않는 사람. | 떠다니던 먼지와 시계 초침이 문장 중간에 멈춤 → 이름이 얼어붙고(서리 · 균열) 회색 파동 한 번. 이후 이 칸은 끝까지 멈춰 있음 | 시계 초침 → 갑자기 멈춤 |
| 03 THINKERS | 265–406 | 생각은 많지만, 실행하지 않는 사람. | 도형들이 이름 주위 궤도를 계속 돌고, 진행률이 99%까지 올랐다가 0%로 되돌아가기를 반복. 이름 펄스 | 반복되는 전자음, 리셋음 |
| 04 ACTERS | 406–548 | 실행은 하지만, 깊이 생각하지 않는 사람. | 화살표가 사방으로 질주 → 정면 충돌 · 파편 · 레드 플래시, 짧은 글리치, 이름 진동(이 칸 안에서만) | 스위시, 묵직한 충돌음 |
| 05 DOERS | 548–700 | 생각한 것을, 실제로 실행하는 사람. | 흩어진 입자가 중앙으로 집결, 여섯 조각이 육각 구조물로 결합 → 이름 스케일 임팩트, 오렌지 충격파, 발광, 0.5초 슬로모션 | 라이저 → 베이스 임팩트 → 느려지는 꼬리 |
| 06 엔딩 | 700–990 | 조직을 변화시키는 사람은, 좋은 생각을 가진 사람이 아니라, 좋은 생각을 현실로 만드는 사람이다. | THINK 축을 따라 오렌지 빛 → DO 축을 따라 상승 → 두 흐름이 바깥 테두리를 돌아 DOERS에 동시에 도착, 테두리가 닫히고 빛이 강해짐. 나머지 셋은 28% 밝기 | 흐름 스윕 두 번 → 만나는 화음 |

네 유형의 효과는 서로 겹치지 않습니다(정지 / 순환 / 충돌 / 결합).

## 검수 (`python scripts/check_matrix.py`)

렌더된 MP4의 모든 프레임을 읽어 다음을 확인합니다.

1. **매트릭스 고정**: 구분선 · 축 · 축 화살표와 라벨 · 카드 모서리를 기준 프레임과 비교하고, 구분선의 픽셀 위치가 한 번도 바뀌지 않았는지 확인합니다.
2. **네 영역 항상 표시**: 모든 프레임에서 네 라벨의 대비가 보이는 수준 이상인지 확인합니다.
3. **영역 침범 없음**: 한 유형을 설명하는 동안 다른 사분면과 매트릭스 바깥 여백의 프레임 간 변화가 없는지 확인합니다.

## 소리

- 내레이션: ElevenLabs `eleven_v4`, Minho(차분한 중저음 한국어 남성). 속도 변경 · 편집 없음.
- 배경음 · 효과음: 외부 음원 없이 `scripts/build_audio.py`가 전부 합성합니다. 효과음은 `src/config/cues.ts`와 같은 프레임에 놓입니다.

## 알아둘 점

- 첨부 이미지의 표기를 그대로 썼습니다: ACTERS / 생각 없이 실행, DOERS / 생각하고 실행, WATCHERS / 지켜만 보는 사람, THINKERS / 생각만 하는 사람.
- WATCHERS는 자기 장면이 끝난 뒤에도 얼어붙은 상태로, THINKERS는 느리게 도는 상태로 남습니다(모두 자기 칸 안, 어두운 밝기).
- 엔딩의 오렌지 빛은 축 위와 매트릭스 바깥 테두리를 따라 흐르며, 다른 사분면 내부나 라벨 위를 지나지 않습니다.
