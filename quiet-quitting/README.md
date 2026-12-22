# QUIET QUITTING — HIDDEN COLLAPSE

인스타그램 릴스 / 유튜브 쇼츠용 40초 영상. **"조직의 침묵을 평화로 착각하지 마라."**

겉으로는 평온한 회사(유리 건물 → 사무실 → 회의실 → 조용히 일하는 직원)를 광고처럼 보여 주다가,
16초에서 뒤집고(정지 · 되감기 · 0.3초 정적 · 베이스 히트), 카메라가 건물 밖으로 나와 지면 아래로 내려가
갈라진 기초를 발견한다. 마지막 장면에서 카메라는 완전히 멈추고 문장만 남는다.

| 항목 | 값 |
|---|---|
| 해상도 / 비율 | 1080 × 1920 (9:16) |
| 프레임 | 30 fps, 1200 프레임 (40.0초) |
| 포맷 | MP4 · H.264 · yuv420p · AAC 48 kHz · faststart |
| 내레이션 | 있음 — ElevenLabs "Miller" (eleven_v4), 자막은 말하는 순간에 맞춰 등장 |
| 기술 | Remotion 4 + React + TypeScript (효과는 전부 CSS / SVG, 프레임 기반이라 렌더 결과가 매번 같음) |

## 실행 방법

Node.js 18 이상이 필요합니다. Windows(VS Code 터미널 · PowerShell) / macOS / Linux 공통입니다.

```bash
cd quiet-quitting
npm install

npm run studio          # 브라우저에서 미리 보며 수정 (Remotion Studio)
npm run preview         # output/quiet_quitting_preview.mp4  (540×960, 빠른 확인용)
npm run render          # 프리뷰 + 최종 + BGM 없는 버전을 모두 렌더
npm run render:final    # output/quiet_quitting_final.mp4    (1080×1920)
npm run render:no-bgm   # output/quiet_quitting_no_bgm.mp4   (같은 화면, 내레이션 + 효과음)
npm run verify          # 해상도·프레임 수·코덱·faststart 검사 + 장면별 스틸 저장(output/stills)
```

렌더에 필요한 이미지·음원·글꼴은 모두 `assets/`에 들어 있어 Python 없이 바로 렌더됩니다.
렌더 옵션은 뒤에 붙입니다. 예: `node scripts/render.mjs final --concurrency=4`

## 폴더 구조

```
storyboard.png               원본 통합 스토리보드 (5열 × 2행)
assets/
  scenes/scene_01…10.png     분할한 원본 패널 (흰 구분선·테두리 제거, 약 322×462)
  scenes/hd/scene_NN.jpg     4배 업스케일한 패널 (영상에 쓰는 그림)
  scenes/layers/             2.5D 레이어: 전경 인물·식물 컷아웃, 배경 채움, 균열 발광 맵
  audio/voice.m4a, bgm.m4a, sfx.m4a   내레이션 / 음악 / 효과음 (서로 독립된 트랙)
  fonts/                     Pretendard Bold·ExtraBold·Black, Inter Black
  fx/grain.png               필름 그레인
src/
  config/timeline.json       ★ 장면 시간·카메라·자막·효과 강도·음원 — 수정은 대부분 여기서
  config/layers.json         패널 크기 (make_layers.py가 기록)
  config/voice.json          단어별 발화 시각·발화 구간 (build_voice.py가 기록)
  scenes/Scene01…10.tsx      장면별 독립 컴포넌트
  components/                Camera(키프레임·화면 밖 방지), Plate(2.5D 레이어), Captions(키네틱 타이포)
  effects/                   Screen(그레인·플래시·빛·기둥 와이프), Particles(파편·먼지·불티), Crack(균열·충격파)
  Film.tsx                   장면 연결과 전환, 사운드 트랙
scripts/
  render.mjs, verify.mjs     렌더 / 검사 (Node)
  check_safe.py              자막이 릴스 UI 영역에 들어가는지 전 프레임 검사
  split_storyboard.py        스토리보드 분할          ┐
  upscale.py                 4배 업스케일(Real-ESRGAN) │ 스토리보드를 바꿀 때만 필요 (Python)
  make_layers.py             레이어·균열 맵 생성       │
  build_audio.py             BGM·효과음 합성          ┘
  build_voice.py             내레이션 배치 (녹음을 문장 단위로 옮겨 놓고 voice.json 기록)
audio/narration/             녹음 원본(take-a / take-b .mp3)과 단어 타임스탬프
output/                      렌더 결과 (git에는 올리지 않음)
```

## 장면 구성

| # | 시간 | 자막 | 핵심 연출 | 다음 장면으로 |
|---|---|---|---|---|
| 1 | 0–3 | 회사가 가장 **평화로워지는** 순간이 있다. | 건물 하단→상단 크레인 업(스피드 램프), 유리 위 빛 스윕, 렌즈 플레어 | 창문으로 포털 줌 |
| 2 | 3–6 | 회의에서 반대하는 사람이 **없다.** | 사무실 달리(식물·직원·배경 3단 패럴랙스), 한 사람 앞에서 급정지 | 기둥이 렌즈 앞을 지나는 오브젝트 와이프 |
| 3 | 6–9 | 새로운 일을 시켜도 **토를 달지 않는다.** | 발표자로 푸시 인, 전경 인물이 미끄러지는 짧은 오비트, 초점 이동 | 휩 팬 |
| 4 | 9–12 | 잘못된 결정에도 **아무도** 지적하지 않는다. | 세 얼굴 매치 컷(점점 느려지고 어두워짐) → 와이드에서 완전 정지 | 디졸브 |
| 5 | 12–16 | 리더는 조직이 **안정됐다고** 생각한다. | 슬로 푸시 인, 얕은 심도, 따뜻한 빛과 보케 — 완벽한 광고처럼 | 매치 컷 |
| 6 | 16–19 | **그런데** / 그게 아닐 수도 있다. | 따뜻함→차가운 블루, 프리즈, 되감기, 0.3초 정적, 히트, 조명이 차례로 꺼짐 | 줌 아웃 |
| 7 | 19–24 | 사람들이 회사의 미래를 **걱정하지 않기** 시작한 것이다. | 사무실 밖으로 → 외벽을 따라 하강 → 지면 통과, 균열이 세 번에 걸쳐 번짐 | 균열 속으로 진입 |
| 8 | 24–29 | 자신의 미래와 / 회사의 미래를 **분리**한 것이다. | 붉은 균열 확산, 충격파, 파편, 두 문구가 반대 방향으로 벌어짐 | 풀 백 |
| 9 | 29–33 | 그게 **조용한 퇴사다.** QUIET QUITTING | 지하→지상 수직 풀 백, 균열이 심장 박동처럼 맥동 | 임팩트 컷 |
| 10 | 33–40 | 조직의 침묵을 **평화로** <span style="color:#FF3030">착각하지 마라.</span> | 1초 줌 아웃, 붉은빛 확산, 카메라 완전 정지, 배경 암전 | 끝 (로고·크레딧 없음) |

## 자막 수정 방법

`src/config/timeline.json` → 해당 장면의 `captions.lines`.

```json
{ "text": "{분리}한 것이다.", "size": 92, "emSize": 160, "emColor": "red", "at": 2.05, "y": 768, "anim": "slam" }
```

- `text` 문구. `{…}`로 감싼 부분은 `emSize` / `emColor`로 강조
- `size` 글자 크기(px), `weight` 굵기(700 / 800 / 900), `color` `white` · `red` · `gray`
- `at` 장면 시작부터 몇 초 뒤에 나오는지, `step` 단어 사이 간격(초)
- `y` 줄의 세로 중심(px), 장면의 `align`(`left` / `center`)과 `x`(왼쪽 정렬 시작점)
- `anim` `rise`(단어별 마스크 슬라이드) · `slam`(스케일 임팩트) · `track`(자간이 모이며 등장) · `fade`
- `drift` 문구가 천천히 이동(장면 8의 벌어지는 두 줄), `then` 등장 후 작아지며 자리 이동(장면 6의 "그런데")
- 장면의 `captions.out` 자막이 사라지는 시각, `scrim` 자막 뒤의 어두운 띠(`y0`–`y1`, 세기 `a`)

자막 레이어는 릴스 안전 영역(위 350px · 아래 330px · 오른쪽 150px 제외)으로 잘려 있어 UI에 가려지는 곳으로는
나갈 수 없습니다. 문구를 바꾼 뒤에는 `python scripts/check_safe.py`로 가장자리에서 잘린 줄이 없는지 확인하세요.

## 장면 시간 · 카메라 수정 방법

- 장면 길이: `scenes[].from` / `to` (초). 전체 길이는 마지막 장면의 `to`입니다.
- 카메라: `scenes[].camera`의 키프레임
  `t`(장면 시작부터 초) · `z`(줌, 1 = 그림이 화면을 딱 채움) · `x` `y`(화면 중앙에 오는 그림의 지점, 0–1) ·
  `ox` `oy`(전경 레이어를 옆으로 밀어 주는 오비트) · `bg` `fg`(배경 / 전경 블러 px, 초점 이동) · `rx`(올려다보는 기울기) ·
  `ease`(이 키에 도착하는 방식: `linear` `in` `out` `inOut` `inOutQuart` `expoIn` `expoOut` `outSine` …) · `cut`(이 키로 점프)
- 카메라는 그림 밖을 볼 수 없도록 자동으로 제한됩니다(빈 영역·이미지 경계가 나오지 않음).
- 효과 타이밍: `cues` (포털, 급정지, 얼굴 컷, 프리즈, 정적, 히트, 조명, 균열, 충격파, 엔딩 문구 …). 화면과 소리가 같은 값을 씁니다.
  `cues`를 바꿨으면 `python scripts/build_audio.py`로 소리도 다시 만들어 주세요.

## 모션 강도 변경 방법

`src/config/timeline.json` → `intensity` (1 = 기본, 0 = 끔, 2 = 두 배)

| 키 | 대상 |
|---|---|
| `parallax` | 전경·배경 레이어가 벌어지는 정도 (2.5D 깊이감) |
| `shake` | 카메라 흔들림 (히트, 균열, 충격파) |
| `motionBlur` | 빠른 이동·줌의 모션 블러 |
| `particles` | 파편·먼지·불티·보케 개수 |
| `glow` | 붉은 균열의 발광 |
| `grain` | 필름 그레인 |
| `flash` | 전환·임팩트의 화면 플래시 |

카메라 움직임 자체의 크기(얼마나 멀리·빨리)는 각 장면 `camera` 키프레임의 값으로 조절합니다.

## 내레이션

- 녹음은 `audio/narration/take-a.mp3`(30.8초)이고, 속도를 바꾸거나 줄이지 않았습니다. 문장 사이의 실제 무음(0.4–0.6초)에서만
  잘라 문장 단위로 옮겨 놓았습니다. 조용하게 읽힌 문장은 음량만 다른 문장과 같게 맞췄습니다.
- 배치는 `timeline.json`의 `voice.units`: `at`은 그 문장의 첫 단어(또는 `anchor`번째 단어)가 말해지는 영상 시각입니다.
  "없다."는 카메라 급정지(5.0초), "아무도"는 정지 화면(10.3초), "그게 아닐 수도"는 히트(17.2초), "분리"는 충격파(26.0초),
  "착각하지 마라."는 마지막 로우 히트(36.0초)에 맞춰져 있습니다.
- 배치를 바꾼 뒤 `python scripts/build_voice.py` → `assets/audio/voice.m4a`와 `src/config/voice.json`이 다시 만들어지고,
  자막은 voice.json의 단어 시각을 따라 등장합니다(자막 줄의 `at`/`step`은 내레이션이 없을 때만 쓰임).
- 말하는 동안 음악은 30%, 효과음은 40%로 내려갑니다(`voice.duckBgm` / `duckSfx`, 올라오는 시간 `attack`, 돌아가는 시간 `release`).
- 다른 테이크(`take-b`)로 바꾸려면 `voice.take`를 `"b"`로. 내레이션 없이 렌더하려면 props `{"voice":false}`.

## 음원 교체 방법

내레이션·음악·효과음은 독립된 세 트랙이고 Remotion이 렌더할 때 섞습니다.

- **파일 교체**: `assets/audio/bgm.m4a`(음악), `assets/audio/sfx.m4a`(효과음)를 같은 이름으로 바꾸거나,
  `timeline.json`의 `audio.bgm` / `audio.sfx` 경로를 바꿉니다(40초, wav·mp3·m4a 가능).
- **볼륨**: `audio.bgmVolume` / `audio.sfxVolume` / `voice.volume` (0–1)
- **끄기**: 렌더할 때 props로 끕니다.
  `npx remotion render src/index.ts QuietQuitting out.mp4 --public-dir=assets --props='{"bgm":false}'`
  (`sfx:false`, `voice:false`도 가능, Studio에서는 오른쪽 Props 패널에서 체크 해제)
- **다시 합성**: `python scripts/build_audio.py` (numpy 필요). 모든 소리는 이 스크립트가 직접 합성한 것으로
  외부 음원·샘플을 쓰지 않았습니다 — 저작권 문제가 없습니다.

사운드 구성: 0–9초 일렉트로닉 펄스와 절제된 퍼커션 + 카메라 이동 후시 → 9–12초 리듬이 빠지고 저음 드론 →
12–16초 따뜻한 패드 → 16.9–17.2초 완전 정적 → 17.2초 딥 베이스 히트 → 드론·럼블·균열·파편 → 26.6초부터 라이저 →
29초 임팩트 → 36.0초 마지막 문구와 함께 로우 히트, 이후 잔향.

## 이미지 에셋을 다시 만들 때 (선택)

```bash
pip install numpy pillow opencv-python realesrgan-ncnn-py
python scripts/split_storyboard.py     # storyboard.png → assets/scenes/scene_01…10.png
python scripts/upscale.py              # 4배 업스케일 (패키지가 없으면 Lanczos로 대체 — 더 흐림)
python scripts/make_layers.py          # 레이어, 균열 맵, 그레인
```

- 패널의 종횡비는 바꾸지 않습니다. 화면(9:16)보다 넓은 만큼 좌우가 화면 밖에 남고, 그 여유 안에서 카메라가 움직입니다.
- 레이어는 전부 패널 자신의 픽셀로 만듭니다(전경을 GrabCut으로 오려 내고, 뒤는 주변 픽셀로 채움).
- 균열 연출도 그림의 실제 균열을 씁니다. 장면 7은 균열을 지운 판 위에 원본 균열을 기둥 밑동에서부터 열어 주고,
  장면 8–10은 붉은빛을 꺼 둔 판 위에 원본의 발광을 균열을 따라 되돌려 놓습니다.

## 알아 둘 점

- 원본 패널이 약 322×462px로 작습니다. AI 업스케일(4배)로 선명도를 올렸지만, 장면 4의 얼굴 클로즈업처럼
  크게 확대하는 구간은 원본 해상도의 한계가 보입니다. 더 큰 원본 이미지가 있으면 `storyboard.png`를 바꿔 다시 만들면 됩니다.
- 안전 여백은 프로젝트 규칙(위 350 · 아래 330 · 오른쪽 150px)을 따랐습니다. 기획서의 200 · 320 · 140px보다 넓습니다.
- 직원들의 움직임은 타이핑하는 미세한 흔들림 정도만 넣었습니다(그림 한 장에서 만든 2.5D라 팔다리를 움직일 수는 없음).
