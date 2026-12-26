# 보랏빛의 탄생 — 와일리 컨버전스본부 2027 사업계획 인트로

40초 · 16:9(1920×1080) · 24fps · Remotion

| 시간 | 장면 | 상태 |
|---|---|---|
| 0–10초 | 2026을 걷는 주인공, 상자가 빛의 선에 걸림 | 자막·효과음 완료, 영상 클립 대기 |
| 10–20초 | 상자를 내려놓고 2027로 넘어감 | 자막·효과음 완료, 영상 클립 대기 |
| 20–30초 | 두 갈래 선택, 카메라로 질주 | 자막·효과음 완료, 영상 클립 대기 |
| 30–40초 | 세 줄기 빛 → 보랏빛 → 로고·제목 | 완료 |

## 사용법

```
npm install
npm run dev            # 미리보기
npm run render:ending  # 엔딩 10초만 → output/ending.mp4
npm run render         # 전체 40초 → output/convergence-intro.mp4
```

- 문구·시간·색상·효과음 위치는 모두 `src/config.ts` 에 있습니다.
- 영상 클립은 `public/clips/` 에 넣고 `CLIPS` 에 파일명을 적습니다. 비어 있으면 임시 배경이 나옵니다.
- 배경 음악은 `public/audio/bgm.mp3` 로 넣고 `BGM.enabled` 를 `true` 로 바꿉니다.
- 효과음은 `scripts/make-sfx.py` 로 직접 합성한 것이라 저작권 문제가 없습니다. 다시 만들 때: `npm run sfx` (Python, numpy 필요)
- 로고는 와일리 홈페이지의 공식 SVG 경로를 그대로 사용했습니다.
