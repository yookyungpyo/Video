# 무능한 리더의 공통점 — INCOMPETENT LEADERSHIP

32초짜리 세로형(1080 × 1920, 30 fps, 960프레임) 3D 모션그래픽 릴스.
Three.js로 만든 실제 3D 장면을 Playwright가 한 프레임씩 그려 FFmpeg로 묶는다.
스토리보드 이미지는 화면에 쓰지 않는다(`public/reference/storyboard.png`는 참고용으로만 보관).

## 실행

```bash
npm install
npm run dev              # 브라우저 미리보기 (http://127.0.0.1:5188) — 재생 / 일시정지 / 타임라인 스크럽
npm run preview:frames   # 전체를 12프레임 간격·저해상도로 훑은 시트 → work/preview.png
npm run render           # 자막·타임라인 내보내기 → 효과음 합성 → 960프레임 렌더 → output/leadership.mp4 → 스틸
npm run validate         # 완성 파일을 직접 측정해 사양·동기·자막 위치를 검사
```

개별 단계: `npm run export`(captions.srt, timeline.json) · `npm run audio`(work/sound.wav) · `npm run stills`(장면별 스틸, 포스터, 8장면 시트).

렌더 스크립트 옵션:

| 명령 | 하는 일 |
| --- | --- |
| `tsx scripts/render.ts --frames 0,153,288 --q 0.4` | 지정한 프레임만 뽑아 `work/frames.png` 시트로 |
| `tsx scripts/render.ts --parts 2,5` | 96프레임 단위 조각 중 해당 조각만 다시 렌더하고 파일을 다시 묶음 |
| `tsx scripts/render.ts --probe 40,300` | 그 프레임에서 머리·자막이 화면 어디에 있는지 출력 |
| `tsx scripts/render.ts --notext` | 자막 없는 버전도 함께 렌더 |

필요한 것: Node 20+, FFmpeg, Playwright(Chromium). GPU가 없어도 된다(소프트웨어 WebGL, SwiftShader).

## 구조

```
src/
  main.ts            페이지: 미리보기 플레이어 / ?render 모드 (window.renderFrame, seekToTime, play, pause, reset)
  timeline.ts        마스터 타임라인 — 시간은 오직 frame / 30
  config.ts          해상도, 색, 안전 영역, 렌즈(mm → 세로 화각), 시드 난수
  renderer.ts        HDR 렌더 타깃 + 후처리(피사계 심도, 방향성 모션 블러, 블룸, ACES, 비네트, 그레인)
  camera/            CameraRig — 위치·목표·렌즈·롤, Catmull-Rom 경로, 충격 흔들림
  characters/        Character(계층 리그 + 다리 IK), Leader(넥타이 지연), Employee
  objects/           Scissors, FloorTiles(6 × 6), Coins, Office, Supplies, Sprout
  effects/           Lighting(재질·조명), Physics(던져진 물체, 종이, 시간 굴절), Particles(컨페티)
  scenes/            World(전체 상태) + Scene01 … Scene08(장면별 연기와 카메라)
  typography/        Captions(확정 대본) + CaptionRenderer(캔버스 위 DOM, 블러를 받지 않음)
  audio/             SoundDesign(효과음 큐 시트)
scripts/
  render.ts          오프라인 프레임 렌더 + 인코딩
  generate-audio.ts  효과음 전체 합성(노이즈·사인, 고정 시드) → work/sound.wav
  export.ts          output/captions.srt, timeline.json
  validate.ts        완성 파일 검사
```

### 결정론

모든 움직임은 시간의 순수 함수다. 물리도 매 프레임 적분하지 않고 "던진 뒤 t초의 위치"를 식으로 구한다.
그래서 `renderFrame(i)`는 어떤 순서로, 몇 번을 불러도 같은 그림을 낸다. 렌더는 실시간 캡처가 아니라
프레임 번호를 하나씩 지정해 찍는 방식이고, 96프레임 조각마다 새 브라우저를 띄워(소프트웨어 WebGL의
메모리 누적 방지) 두 작업자가 나눠 그린 뒤 `-c copy`로 이어 붙인다.

### 타일 수

36 → 24(5.10초, 동전) → 12(9.60초, 사무실) → 4(14.10초, 소모품) → 1(22.0초부터 세 장이 차례로 떨어짐).
잘려 나간 것은 다시 나오지 않고, 리더가 선 타일은 끝까지 남는다. 네 번째 절단은 일어나지 않는다.

## 산출물

| 파일 | 내용 |
| --- | --- |
| `output/leadership.mp4` | 완성 영상 (Git에는 올리지 않음 — `npm run render`로 다시 만든다) |
| `output/captions.srt` | 자막 11개 |
| `output/storyboard-preview.png` | 8장면 시트 |
| `output/poster.png` | 포스터(장면 1) |
| `output/stills/scene01 … 08.jpg` | 장면별 원본 크기(1080 × 1920) 스틸 |
| `timeline.json` | 장면·절단·자막·효과음 시간표 |

## 검사 결과

최종 파일에 대해 `npm run validate`를 돌린 실제 출력(26개 항목 모두 통과). 파일 크기는 약 130 MB(영상 약 32 Mb/s).

```
PASS  video is H.264 High                                             h264 High
PASS  1080 × 1920                                                     1080 × 1920
PASS  30 fps, constant                                                30/1 / 30/1
PASS  960 frames                                                      960
PASS  yuv420p                                                         yuv420p
PASS  32 s                                                            32.000000
PASS  audio is AAC 48 kHz stereo                                      aac 48000 Hz 2 ch 236 kb/s
PASS  audio about 256 kb/s                                            236 kb/s
PASS  faststart (moov before mdat)                                    36
PASS  silence 19.8–21.6 s                                             peak -180.0 dBFS
PASS  silence 25.9–26.5 s                                             peak -180.0 dBFS
PASS  cut at 5.10 s ('비용') hits within a frame                        onset 5.100 s, -18.2 dBFS just before
PASS  cut at 9.60 s ('사람') hits within a frame                        onset 9.600 s, -49.1 dBFS just before
PASS  cut at 14.10 s ('소모품') hits within a frame                      onset 14.100 s, -23.3 dBFS just before
PASS  no fourth cut sound                                             -180.0 dBFS
PASS  true peak ≤ −1 dBTP                                             -2.5 dBTP, -16.9 LUFS integrated
PASS  no green before the sprout (frames 0–845)                       most 0.000 % of a frame, at frame 0
PASS  lime in the last scene                                          1.86 % of frame 940
PASS  hard cut at 20.00 (frame 599 → 600), then stillness             luma 39.0 → 6.0 → 6.1
PASS  camera still in the last second and a half                      mean difference 0.94 / 255
PASS  top 350 px sampled (text is placed by the caption check below)  160 frames
PASS  output/captions.srt is the script                               11 cues
PASS  caption probe ran                                               318 frames
PASS  captions inside left 85 / right 150                             x 85–859
PASS  captions below y 356 and above the bottom 380                   y 367–1528
PASS  no caption sits on a head for longer than a whip (≤ 9 frames)   frames 12–15, 81–84, 219–225, 339, 669–672

26/26 passed — output/leadership.mp4
```

## 지침과 다른 점 · 한계

- **앰비언트 오클루전**: 화면 공간 AO 패스는 넣지 않았다. 부드러운 그림자(PCF Soft)와 낮은 환경광으로 접지감을 냈다.
- **물리**: Rapier 같은 강체 솔버를 쓰지 않았다. 낙하·회전은 중력·초기 속도·회전축을 가진 해석적 운동이고,
  종이는 공기 저항(종단 속도)과 좌우 흔들림을 식으로 넣었다. 물체끼리 서로 부딪혀 튕기지는 않는다.
- **자막 위쪽 여백**: 지침의 200px 대신 이 저장소의 릴스 규칙(위 350px 비움)을 따랐다. 자막은 y 367 아래에서만 나온다.
- **파일 크기**: 지침의 CRF 16–18 중 18을 썼고, 그레인을 약하게 했다(검은 배경의 그레인이 용량을 크게 늘린다).
- **소리**: 전부 코드로 합성한 효과음이다(음악·내레이션 없음). 수치(무음 구간, 피크, 절단 시점)는 측정했지만
  실제로 들어 보고 만든 것은 아니므로 음색은 사람이 확인해야 한다.
- **자막과 머리**: 빠른 카메라 전환 중 몇 프레임(0.4초 부근, 2.7초 부근, 22.3초 부근 등) 머리가 자막 뒤를 지나간다.
  멈춘 화면에서는 겹치지 않는다(검사 항목에 포함).
