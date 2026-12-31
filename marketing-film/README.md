# THE ART OF MARKETING — 30 s Reel

"마케팅이란 고객과 브랜드를 연결해 주는 것이다." 파란 선 하나가 아홉 장면을 지나가는 세로형 필름입니다.
9컷 스토리보드의 선을 벡터로 추적해 그 선 자체를 움직였습니다(이미지 확대·슬라이드 없음).

```bash
npm install
npm run studio     # 타임라인을 보면서 수정
npm run art        # 스토리보드 → 9컷 분리 · 선 추적 · 레이어/리그(src/art/art.json), 글자 폭, 종이 질감   ※ numpy, scipy, scikit-image, Pillow, fonttools, brotli
npm run audio      # 음악 + 효과음 합성(public/audio/soundtrack.m4a)   ※ numpy, ffmpeg
npm run render     # output/Marketing_Final.mp4 · Marketing_Silent.mp4 · Marketing_Thumbnail.png   (node scripts/render.mjs preview = 빠른 확인본)
npm run verify     # 규격 · 음량 · 안전 영역 · 엔딩 검사 + output/Marketing_ContactSheet.png
```

| 폴더 | 내용 |
|---|---|
| `src/utils/timeline.ts` | 장면 경계, 주요 시점, **전체 카메라**(한 곳에서 관리) |
| `src/components/TravelingBlueLine.tsx` | **파란 선**: 150개의 점으로 된 하나의 선이 매트리스 테두리 → 해 → 밑줄 → 운동화 끈 → 트랙 → 원 → 렌즈 → 스트랩 → 사진 프레임 → 3행 그리드의 선으로 형태만 바꿉니다 |
| `src/components/Knot.tsx`, `InfinitySymbol.tsx` | 매듭(실제 오버핸드 매듭의 기하, 위·아래 교차 처리)과 무한대 기호(SVG path) |
| `src/components/` | `Art`(선 그리기·포즈), `RunningCharacter`, `KineticText`, `PaperTexture`, `Stage`/`motion`(공용 모션) |
| `src/scenes/` | `Scene01…07`, `Scene08Connection`(08 + 09), `Captions` |
| `src/design/` | 색, 서체, 레이아웃·안전 영역 |
| `scripts/` | 추적기(`trace_storyboard.py`, `rigs.py`), 사운드, 렌더, 검증 |
| `public/storyboard/`, `public/illustrations/` | 원본 스토리보드와 분리한 9컷 |

MP4는 용량 때문에 저장소에 넣지 않습니다(`npm run render`로 동일하게 재생성). 자세한 구현·검수 결과는 `output/Marketing_QA.md`.
