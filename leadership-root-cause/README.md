# 범인을 찾는 리더, 원인을 찾는 리더 — leadership-root-cause

2×5 복셀 스토리보드 한 장으로 만든 인스타그램 릴스입니다.
1990년대 조직관리 시뮬레이션 게임을 플레이하는 화면처럼 구성했습니다. 이슈가 터지고, 리더가 범인을 찾기 시작하면 팀의 HP와 신뢰가 깎이고 문제가 숨겨집니다. 게임 모드를 "원인 찾기"로 바꾸면 해결책이 나오고 스테이지가 클리어됩니다.

**핵심 메시지:** 리더의 역할은 같은 잘못이 반복되지 않는 구조를 만드는 것이다.

- React + TypeScript + Remotion 4 · FFmpeg · 1080×1920 · 30fps · H.264(yuv420p, BT.709) + AAC · MP4 faststart
- **결과 파일:** `leadership_root_cause_retro_final.mp4`
- **길이:** **50.60초(1518프레임)** — 목표 50~55초 안. 장면 길이는 실제 내레이션에 맞췄습니다.
- 내레이션 · 자막 · 배경음악 · 효과음이 모두 들어간 완성본입니다.

## 실행 · 렌더링 명령어 (`leadership-root-cause` 폴더에서)

```bash
npm install                # 처음 한 번
npm run preview            # Remotion Studio 미리보기 (컴포지션: RootCause)
npm run render             # → leadership_root_cause_retro_final.mp4
npm run verify             # 해상도 · fps · 프레임 수 · 코덱 · yuv420p · faststart · 오디오 검사 + output/stills/
```

이미지 · 음성 · 문구를 바꿀 때:

```bash
npm run split                  # storyboard.png → scenes/scene_01~10.png (Node + sharp)
pip install numpy pillow       # 처음 한 번 (아래 Python 스크립트용)
npm run take                   # audio/narration/full-take.mp3 → 장면별 scene-0X.wav
npm run audio                  # 장면 길이 · 발화 타이밍 · 음악 · 효과음 · 믹스 · subtitles.srt
```

API 키는 소스에 없습니다. 내레이션은 연결된 ElevenLabs 커넥터로 생성해 `audio/narration/`에 파일로 넣었고, 렌더링에는 키가 필요하지 않습니다.

## 화면 구성

원본 장면이 가로로 긴 형태(약 2.4:1)라서, 세로 화면에 억지로 채우지 않고 옛 시뮬레이션 게임의 화면 배치를 그대로 썼습니다.

```
y 356 ─ 상태 바      게임 모드(ISSUE! → BLAME MODE → CAUSE MODE) · 이슈 아이콘 · QUEST 진행 칸 10개
y 452 ─ 장면 창      장면 전체가 화면 폭에 그대로 보임 (늘리거나 좌우를 자르지 않음), 카메라는 이 안에서 움직임
y 920 ─ 게이지       HP · TRUST (상황을 나타내는 은유, 숫자 없음)
y 1040 ─ 자막        구절 단위, 최대 3줄
y 1484 ─ 시스템 줄   픽셀 폰트 한 줄 메시지, 마지막에는 STAGE CLEAR!
y 1590 ─ (아래 330px은 배경만)
```

- 위 350px · 아래 330px(인스타그램 UI 영역)에는 흐리게 깐 배경만 있고, 글자는 오른쪽 150px 안으로 들어가지 않습니다.
- 배경은 현재 장면을 크게 확대해 흐리고 어둡게 만든 것입니다(배경 확장).
- 게임 UI · 커서 · 게이지 · 효과 · 자막은 모두 Remotion의 별도 레이어이고, 원본 이미지에는 손대지 않았습니다.
- CRT 스캔라인은 장면 창에만 옅게(불투명도 16%) 넣었습니다.

## 이미지 처리

- **분할:** `scripts/split-storyboard.mjs`가 흰 구분선을 픽셀에서 찾아 2열 × 5행으로 자르고, 흰 선과 검은 테두리가 남지 않게 안쪽에서 잘랐습니다. 왼쪽 위 → 오른쪽 순서이며 한 장면은 약 586×240px입니다.
- **변경 없음:** 캐릭터의 형태와 레트로 게임 스타일은 원본 그대로입니다.
- **확대율:** 원본 대비 약 1.84배, 가장 당겼을 때(01, 스케일 1.62) 약 3배입니다.
- **높이 차이:** 장면마다 높이가 조금 달라서(236~256px), 창을 꽉 채우기 위해 가장 낮은 장면(05 · 06)은 3% 확대되고 가장 높은 장면(09 · 10)은 위아래가 약 12px씩 가려집니다.
- **움직임의 한계:** 캐릭터가 실제로 움직이지는 않습니다. 카메라, 빛, 게임 그래픽이 움직입니다.
- 고해상도 원본이 있으면 `scenes-hires/scene_0X.png`로 넣고 `npm run split` → `npm run render`.

## 장면별 연출 (`src/config/motion.ts` · `src/config/game.tsx`)

| # | 시간(초) | 카메라 | 게임 연출 | 들어오는 전환 |
|---|---|---|---|---|
| 01 긴급 상황 발생 | 0.0–3.8 | 화면 흔들림 → 리더 얼굴로 빠른 Push In | 화면 켜짐, 모니터 경고등 점멸, 붉은 플래시, 경고음, `WARNING! ISSUE DETECTED` | 게임 시작 |
| 02 결론 제시 | 3.8–7.4 | 두 선택지가 다 보이는 구도, 아주 느린 Push In | "범인"에 붉은 X, 커서가 톱니바퀴로 이동해 선택(민트 브래킷), "원인"과 동시에 선택음 | 픽셀 디졸브 |
| 03 프로젝트 이슈 | 7.4–10.0 | 전화받는 직원에게 접근, 미세한 진동 | 모니터 경고 아이콘의 붉은 펄스, HP 살짝 감소 | 픽셀 디졸브 |
| 04 범인을 찾는 리더 | 10.0–14.0 | 리더 → 직원들로 Pan | 질문 3개가 차례로 크게 등장, 질문마다 화면 충격 · 붉은 경고 테두리, HP 게이지 3단계 감소 | 하드 컷 |
| 05 자기방어 | 14.0–19.7 | 좌 · 우 직원 번갈아 클로즈업 → 전체 | 세 사람 앞에 방어막 아이콘, TRUST 게이지 감소 | 픽셀 디졸브 |
| 06 문제 은폐 | 19.7–23.9 | 서랍으로 느린 Push In | 화면이 어두워지고 서류의 경고 표시가 어둠에 묻힘, 상태 바의 이슈 아이콘도 사라짐, `HIDDEN. NOT SOLVED.` | 픽셀 디졸브 |
| 07 질문의 전환 | 23.9–29.3 | 전체 → 화이트보드의 문제 지점으로 Push In | 모드 전환(민트 와이프, CAUSE MODE), UI 색이 레드에서 민트로, 문제 지점에 선택 브래킷, 돋보기 안에 확대 | 게임 모드 전환 |
| 08 해결책 발견 | 29.3–34.6 | 구성원 중심에서 천천히 Pull Out | 전구 점등과 입자, HP · TRUST 회복, 이슈 아이콘이 체크로, `QUEST CLEAR!` | 픽셀 디졸브 |
| 09 책임과 해결의 차이 | 34.6–41.1 | 거의 고정 | 저울의 망치(레드) → 톱니바퀴(민트) 순서로 브래킷 강조, 음악은 베이스와 패드만 | 픽셀 디졸브 |
| 10 최종 결론 | 41.1–50.6 | 프로세스 화면에서 전체로 천천히 Pull Out, 이후 정지 | 체크 표시 3개가 차례로 활성화, 톱니바퀴 주변 회전 링, 게이지 가득, `STAGE CLEAR!`, 마지막 메시지 약 2초 유지 후 Fade Out | 픽셀 디졸브 |

- 게이지는 실제 측정값이 아니라 상황을 보여 주는 은유입니다. 숫자는 넣지 않았습니다.
- 시스템 줄의 영어 문구(`BLAME MODE: ON`, `GUARD UP!`, `NO MORE REPEAT` 등)는 게임 UI용으로 제가 붙인 것입니다. `src/config/game.tsx`의 `TICKER`에서 바꿀 수 있습니다.

## 자막 (`src/components/Captions.tsx`)

- Pretendard ExtraBold, 흰색. 부정 핵심 단어는 레드, 긍정 핵심 단어는 민트 그린이고 핵심 단어는 더 크고 굵습니다(72px / 96px, 04의 질문은 84px / 106px).
- 구절마다 실제로 말하는 순간에 등장합니다. 한 화면 최대 3줄.
- 위치는 장면 창과 게이지 아래의 메시지 영역(y 약 1060–1415)입니다. 화면 최하단이 아니고, 장면 속 얼굴과 오브젝트를 가리지 않습니다.
- 문구 수정: `src/data/script.json`(`{-단어}` 레드, `{+단어}` 민트, `\n` 줄바꿈, `page` 자막 페이지) → `npm run audio` → `npm run render`.
- `subtitles.srt`는 같은 타이밍의 내레이션 전문입니다.

## 사운드 (`scripts/build_audio.py`)

- **내레이션:** ElevenLabs `eleven_v4` · **Minho - Deep & Trustworthy Narrator**(한국어 남성). 원고 전체를 한 번에 읽은 테이크(46.2초)를 문단 사이 쉼에서 장면별로 나눴고, 속도를 바꾸거나 자르지 않았습니다. 다른 테이크는 `audio/narration/take-b.mp3`(47.4초).
- **배경음악(직접 합성한 8비트 원곡):** 01–03 긴장감 있는 A단조(132BPM) → 04–06 낮은 음역의 느리고 무거운 베이스 → 07–08 C장조의 밝은 칩튠(120BPM) → 09 베이스와 패드만 → 10 다시 풀 편성 → 스테이지 클리어.
- **효과음(21종, 모두 합성):** 게임 시작, 경고음, 거부음, 커서, 선택, 전화, 충격, HP 감소, 방어막, 신뢰 감소, 은폐, 모드 전환, 돋보기, 전구, 퀘스트 클리어, 신뢰 회복, 포커스, 체크, 스테이지 클리어, 전환 등. 개별 파일은 `audio/sfx/*.wav`.
- 외부 음원이나 기존 게임의 음악 · 효과음은 쓰지 않았습니다.
- 내레이션이 나오는 동안 음악을 자동으로 낮춥니다. 스템은 `audio/narration.m4a` · `bgm.m4a` · `sfx.m4a`.

## 폴더

```
leadership-root-cause/
├─ storyboard.png                  받은 2×5 스토리보드 원본 (1199×1312)
├─ scenes/scene_01~10.png          분할한 장면 10장
├─ audio/                          narration/ · narration.m4a · bgm.m4a · sfx.m4a · sfx/*.wav
├─ public/                         scenes/(작업 사본, git 제외) · audio/track.mp4 · fonts/
├─ scripts/                        split-storyboard.mjs · split_take.py · build_audio.py · render.mjs · verify.mjs
├─ src/
│  ├─ config/motion.ts             ★ 장면별 카메라 · 전환
│  ├─ config/game.tsx              ★ 장면 속 게임 효과 · HUD 상태(모드, 게이지, 시스템 줄)
│  ├─ data/script.json             ★ 내레이션 원고와 자막 강조
│  ├─ data/timing.json · scenes.json   자동 생성 (직접 수정하지 않음)
│  ├─ components/                  Stage(장면 창 · 카메라) · Hud · Captions · Pixel(픽셀 UI 부품)
│  └─ compositions/RootCause.tsx   전체 조립 · 픽셀 디졸브 · 모드 전환 · 스테이지 클리어
├─ subtitles.srt · narration_script.txt
└─ leadership_root_cause_retro_final.mp4   (용량 때문에 git에는 넣지 않음)
```

기존 프로젝트(`organization-brand`)의 분할 · 음성 분할 · 타이밍 · 렌더 · 검증 스크립트와 장면 창 · 픽셀 UI 컴포넌트를 재사용했습니다.

## 검수

`npm run verify`와 MP4에서 뽑은 프레임으로 확인한 항목입니다.

- 1080×1920 · 30fps · 1518프레임 · 50.60초 · H.264 · yuv420p · AAC 48kHz 스테레오 · faststart
- 10장면 순서, 비율(왜곡 없음), 자막 위치와 폭, 안전 영역, 전환

직접 확인이 필요한 항목입니다.

- **소리:** 음량과 타이밍은 수치로 확인했고, 목소리 톤 · 음악과의 균형은 들어 보고 판단해야 합니다.
- **아이폰 · 인스타그램:** 호환되는 형식으로 인코딩했지만, 실제 저장과 업로드는 기기에서 확인해야 합니다.
