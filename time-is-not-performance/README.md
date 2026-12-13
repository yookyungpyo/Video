# 시간은 성과가 아니다

인스타그램 릴스 · 1080×1920 (9:16) · 30 fps · 45초 · MP4 (H.264 + AAC) · Remotion

3×3 통합 스토리보드(`storyboard.png`)의 9컷을 둥근 카드로 올리고, 카드 안에서 카메라가 움직이며
키네틱 타이포그래피가 메시지를 받는 모션그래픽. 웜 화이트 바탕에 검정 글자와 라임 강조, 엔딩만 검정 바탕에 라임 글자.

최종 파일: `time_is_not_performance.mp4` (git에는 올리지 않음 — 아래 명령으로 다시 만든다)

## 만들기

```bash
npm install
npm run split      # storyboard.png → scenes/ (9컷) + public/scenes/ (3배 작업본) + public/layers/
npm run audio      # 음악·효과음 합성 → public/audio/track.mp4, subtitles.srt
npm run render     # time_is_not_performance.mp4
npm run verify     # 해상도·프레임 수·코덱 확인 + 장면별 스틸
```

`split`, `audio`는 Python 3 (numpy, Pillow, opencv-python)이 필요하다.

## 장면과 이미지

스토리보드는 좌상단부터 01–09로 저장했다(`scenes/scene_01.png` … `scene_09.png`).
장면 4와 5는 내용이 맞는 컷을 쓰느라 순서를 바꿨다: 지시서의 SCENE 05(업무를 건네는 캐릭터, 거절하는 손)는
4번 컷이고, SCENE 04(1시간 일을 2~3시간, 시계)는 5번 컷이다. `timeline.json`의 `pic`에서 바꿀 수 있다.

| | 시간 | 컷 | 연출 |
|---|---|---|---|
| S01 | 0–4 s | 01 | 얼굴로 빠른 푸시인, 물음표가 하나씩 튀어나온다 |
| S02 | 4–9 s | 02 | 시계 쪽으로 카메라 이동, 바늘이 빠르게 돌고 라임 면적이 커진다 |
| S03 | 9–12 s | 03 | TIME = PERFORMANCE → ≠, '착각'에서 화면 충격 |
| S04 | 12–18 s | 05 | 1H → 2H → 3H, TIME 막대는 늘고 OUTPUT 막대는 그대로 |
| S05 | 18–23 s | 04 | 거절하는 손으로 확대, BUSY 방패에 문서가 튕겨 나간다 |
| S06 | 23–30 s | 06 | 위: 10H · 결과 없음(무채색) / 아래: 1H · 문제 해결(라임) |
| S07 | 30–34 s | 07 | 저울이 성과 그래프 쪽으로 기운다, 음악이 물러난다 |
| S08 | 34–39 s | 08 | TIME → RESULT, EFFORT → VALUE |
| S09 | 39–45 s | 09 | 떠나는 캐릭터에서 풀아웃, 화면이 어두워지고 마지막 문장 |

## 구성

| 파일 | 역할 |
|---|---|
| `src/data/timeline.json` | 장면 길이, 사용할 컷, 자막 블록(`{…}` = 라임 강조어), 큐. 영상과 사운드가 같이 읽는다 |
| `scripts/split_storyboard.py` | 흰 구분선을 픽셀에서 찾아 3×3으로 분할, 각 컷의 위·아래 가장자리 색도 기록 |
| `scripts/make_layers.py` | 물음표(S01), 저울 대(S07) 분리, 시계 중심·반지름 측정 |
| `scripts/build_audio.py` | BGM과 효과음을 전부 합성 (샘플·외부 음원 없음) |
| `src/components/Stage.tsx` | 카드(크롭·카메라), 레이어, 시계 문자판 |
| `src/components/Type.tsx` | 자막(단어별 등장, 라임 마커), 대형 타이포 |
| `src/Scenes.tsx` · `src/Film.tsx` | 장면 9개와 전체 합성 |

## 화면 규칙

- 위 350px, 아래 330px에는 배경만 둔다. 카드와 그래픽은 날아 들어오고 나갈 때도 이 안에서만 보인다.
- 글자는 x 930을 넘지 않는다.
- 컷은 늘리지 않는다. 카드보다 낮은 컷은 가운데에 두고 위아래를 컷의 가장자리 색으로 잇는다.
