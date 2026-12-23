# EXPERTISE × AI — LEVERAGE OR SLOP

Instagram Reels용 40초 모션그래픽.

> 전문성 없는 AI는 **Slop**을 만들고, AI 없는 전문성은 **Leverage**를 잃는다.

| 항목 | 값 |
|---|---|
| 해상도 / 비율 | 1080 × 1920 (9:16) |
| 프레임 | 30 fps · 1200 프레임 · 40.0초 |
| 포맷 | MP4 · H.264 · yuv420p · AAC 48 kHz · faststart |
| 사운드 | 120 BPM 일렉트로닉 + 효과음 (직접 합성), 믹스 −14 LUFS · 트루 피크 −1 dBTP 이하 |
| 색 | Electric Blue `#2455FF` · White `#FFFFFF` · Black `#111111` — 이 세 가지뿐 |
| 기술 | Remotion 4 + React + TypeScript (CSS / SVG, 프레임 기반 · 결정론적) |

## 실행

Node.js 18 이상. Windows(VS Code 터미널) / macOS / Linux 공통.

```bash
cd expertise-ai
npm install
npm run studio      # 브라우저에서 미리 보기
npm run preview     # output/expertise-ai-preview.mp4  (540×960)
npm run render      # output/expertise-ai-final.mp4    (1080×1920)
npm run verify      # 해상도·프레임 수·코덱·faststart 검사 + 장면별 스틸(output/stills)
```

렌더에 필요한 그림·음원·글꼴은 모두 `public/`에 들어 있어 Python 없이 렌더됩니다.

## 구조

```
src/
  Root.tsx, MainComposition.tsx     컴포지션, 장면 연결과 전환, 사운드 트랙
  scenes/Scene01.tsx … Scene10.tsx  장면별 독립 컴포넌트 (+ cards.ts: 장면 6·7이 공유하는 카드 배치)
  components/
    Character.tsx                   시니어·주니어 벡터 리그(Figure): 2관절 IK 팔다리, 표정 10종, 걷기 사이클,
                                    키 포즈 연기(act) · 걷기 섞기(stride) · 호흡 · 깜빡임 · 땀
    KineticText.tsx                 자막(rise · slam · pop · stop · type · fade), BigWord(글자 단위로 무너지는 대형 단어)
    AnimatedObjects.tsx             SVG 소품: 카드, 책, 문서, 체크, X, 로봇 아이콘, 시계, 스파클, 액션 라인,
                                    낙서 뭉치, 톱니, 번개, 휴지통, 블록, 먼지, 컨베이어
    Transitions.tsx                 원형 마스크, 블라인드, 푸시·스매시 줌, 셔터, 임팩트 플래시
    motion.ts                       이징, pop(탄성), squash, drop(낙하·바운스), shake(감쇠 사인)
  kit/motion.ts                     Cinetic Remotion 킷의 모션 코어(approach · settle · follow · chain · live …, MIT) — 그대로 가져옴
  config/
    designTokens.ts                 색 · 글꼴 · 크기 · 안전 영역
    timeline.ts                     장면 시간과 큐(CUE) — 화면과 소리가 같은 숫자를 씀
    captions.ts                     자막 전체
public/
  assets/storyboard/                원본 스토리보드, 분할 패널(panel_01…10.png) — 참고용, 영상에는 쓰이지 않음
  assets/fonts/                     Pretendard Bold · ExtraBold · Black, Inter Black
  audio/music.m4a, sfx.m4a          음악 / 효과음 (독립 트랙)
scripts/
  render.mjs, verify.mjs            렌더 / 검사 (Node)
  check_safe.py                     자막이 릴스 UI 영역에 들어가는지 전 프레임 검사
  split_storyboard.py, build_audio.py   에셋을 다시 만들 때만 필요 (Python)
output/                             렌더 결과 (git에는 올리지 않음)
```

## 장면

120 BPM(1박 = 15프레임) 격자 위에 모든 컷과 임팩트를 올렸습니다.

| # | 시간 | 자막 | 연출 | 다음 장면으로 |
|---|---|---|---|---|
| 1 | 0–3 | AI 시대, **두 종류**의 사람이 **위험**해지고 있다. | 두 캐릭터가 양쪽에서 달려오다 블랙 분할선 앞에서 급정지 → 놀람 → 등을 돌림 → "위험"에서 어깨 너머로 돌아봄 | 분할선이 화면을 덮음 → 셔터 |
| 2 | 3–6.5 | 업무는 잘하는데 **AI를 못하는** 사람. | 글을 쓰는 시니어, 책이 한 권씩 쌓이고 문서에 체크 → AI 아이콘 등장, 손이 턱으로 가고 시선만 오감 | 책 더미로 줌 인 (매치 컷) |
| 3 | 6.5–9.5 | 주로 시니어가 빠지기 쉬운 **함정**이다. | 한 박에 한 걸음 걷는 시니어, 빠르게 흐르는 배경, 도는 시계, 추월하는 AI | 시계가 원형 마스크로 확장 |
| 4 | 9.5–13 | 전문성은 있지만, 레버리지가 **없다**. | 혼자 힘으로 블록을 미는 시니어 → 블록에 도장처럼 찍히는 NO LEVERAGE, 놀라 물러섰다가 어깨가 처짐 | 블루 장면이 밀고 들어옴 |
| 5 | 13–16.5 | 반대로, 업무는 못하는데 **AI를 잘하는** 사람. | 노트북이 회전하며 등장, AI가 튀어나오고 클릭마다 결과물이 쌓임 | 노트북으로 스매시 줌 |
| 6 | 16.5–19.5 | 주로 주니어가 빠지기 쉬운 **함정**이다. | 점점 빨라지는 컨베이어, 복제되는 카드 — 손을 뻗던 주니어가 불안해지다 놀람 | 결과물이 화면을 덮음 (오브젝트 와이프) |
| 7 | 19.5–27 | 만드는 속도는 **빠르다**. 하지만 **무엇을** 만들어야 하는지, 무엇이 **잘못**됐는지, 어떻게 **개선**해야 하는지 **모른다**. | 폭증 → 정지(음악 중단), 두리번거리는 주니어 → 오류가 드러나는 결과물에 X → 고칠수록 엉키는 낙서 | 프리즈 → 블랙 |
| 8 | 27–30.5 | 결국 그럴듯하지만 **쓸모없는** AI SLOP을 양산한다. | 진열된 결과물이 도미노처럼 무너져 휴지통으로, AI SLOP이 화면을 장악한 뒤 글자째 구겨져 떨어짐 | 화이트가 블라인드처럼 내려옴 |
| 9 | 30.5–34.5 | AI 시대에는 **전문성**만으로도, **AI 활용 능력**만으로도 **부족**하다. | 마주 선 두 사람, 지퍼처럼 맞물리는 두 세트의 오브젝트 → 스냅, 하이파이브, 완성된 결과물 | 손바닥에서 블루 원이 확장 |
| 10 | 34.5–40 | 전문성 없는 AI는 **Slop**을 만들고, AI 없는 전문성은 **Leverage**를 잃는다. | SLOP 붕괴 → 블랙/화이트가 박자에 교차하는 LEVERAGE → 전체 문장 아래, AI를 든 시니어와 책을 든 주니어가 나란히 문장을 올려다봄 | 하드 컷 (페이드 없음) |

## 고치는 법

- **자막** — `src/config/captions.ts`. 한 줄이 한 객체입니다: `text`(`{…}` = 강조), `at` / `out`(프레임), `y`, `size`, `emSize`, `tone` / `emTone`(`ink` · `white` · `blue`), `anim`.
- **타이밍** — `src/config/timeline.ts`의 `SCENES`(장면 길이)와 `CUE`(임팩트 시점). `CUE`를 바꿨다면 `python scripts/build_audio.py`로 소리도 다시 만들어야 박자가 맞습니다.
- **색 · 글꼴 · 안전 영역** — `src/config/designTokens.ts`.
- **소리** — `public/audio/music.m4a`, `sfx.m4a`를 같은 이름으로 교체. 끄려면 `--props='{"music":false}'` 또는 `{"sfx":false}`.

## 캐릭터

- 스토리보드의 두 인물을 **SVG 벡터 리그로 다시 그렸습니다**(`components/Character.tsx`). 작은 머리 · 크고 둥근 몸 · 굵고 둥근 팔다리 · 한 가지 굵기의 블랙 아웃라인 · 세 가지 색 — 스토리보드의 조형 언어는 그대로입니다. 그림을 오려 쓰지 않으므로 선이 끊기지 않고, 어떤 크기에서도 선명합니다.
- 표정은 10종(`calm · stern · focus · smile · happy · worried · lost · strain · shock · sad`)이고 장면의 대사에 맞춰 바뀝니다. 웃는 얼굴은 장면 5(AI가 편한 주니어), 장면 9의 하이파이브에만 나옵니다.
- 연기는 **키 포즈**로 씁니다: `act(f, who, [{ at, hl, z, lean, handF, head, look, expr … }])`. 포즈 사이는 임계 감쇠 곡선으로 이어져 급출발·급정지가 없고(`z < 1`이면 살짝 오버슈트), 눈이 먼저 가고 머리가 뒤따릅니다. 걷기는 `stride()`로 섞습니다.
- 책 · 카드 · 시계 · 휴지통 · 노트북 같은 소품도 같은 언어의 SVG입니다.
- 확정 시나리오와 스토리보드의 순서가 다른 곳은 시나리오를 따랐습니다.

## Cinetic을 어떻게 썼나

[Cinetic](https://github.com/Leonxlnx/cinetic)(MIT)을 저장소의 `.claude/skills/cinetic`, `.claude/skills/cinetic-studio`에 설치해 썼습니다.

- **모션 코어** — 킷의 `motion.ts`를 `src/kit/motion.ts`로 그대로 가져와 등장(`approach`), 엔딩의 착지(`at` + `ease.expoOut`)에 쓰고, 캐릭터 연기의 감쇠 곡선도 킷의 `settle`과 같은 식입니다.
- **모션 원칙** — "급정지 금지 · 정지 상태에서 급출발 금지 · 죽은 홀드 금지 · 착지에는 긴 꼬리"를 기준으로 전 장면의 캐릭터 동작을 다시 썼습니다.
- **측정** — `frames.mjs motion` / `check`로 렌더를 프레임 단위로 재서 팝 · 급정지 · 끊김(stepping) · 정지 구간을 찾아 고쳤습니다(`frames.mjs strip`으로 연속 프레임 확인).
- **쓰지 않은 것** — 킷의 타이포 규칙(굵은 디스플레이 서체 · 대문자 · 화면 흔들림 · 플래시 금지)과 UI/전환 라이브러리. 이 영상의 기획서가 Pretendard/Inter Black, 키네틱 타이포, 카메라 셰이크, 임팩트 프레임을 요구해 기획서를 따랐습니다. 대신 흔들림은 프레임마다 튀는 난수에서 감쇠 사인으로, 플래시는 절반 세기로 낮췄습니다.

## 안전 영역

기획서(상 220 · 하 380 · 좌 90 · 우 180)와 프로젝트 규칙(상 350 · 하 330 · 우 150) 중 **더 엄격한 쪽**을 썼습니다:
자막은 x 90–900, y 356–1540 안에만 놓입니다. 자막 레이어는 이 상자로 잘려 있고,
`python scripts/check_safe.py`가 자막만 따로 렌더해 전 프레임을 검사합니다.
(NO LEVERAGE · AI SLOP · SLOP · LEVERAGE 같은 대형 단어는 장면의 오브젝트라 이 검사 대상이 아니며, 좌표로 같은 상자 안에 배치했습니다.)

## 구현하지 못했거나 다르게 구현한 것

- **몸의 회전**: 리그는 옆모습 한 가지입니다. 돌아설 때는 몸의 폭이 좁아졌다 반대쪽으로 넓어지는 방식이라, 3D처럼 정면을 거쳐 도는 것은 아닙니다.
- **Shape morphing**: 벡터 모핑 대신 변형(구겨짐 · 붕괴 · 스케일)과 컷으로 표현했습니다. "AI SLOP이 쓰레기 더미로 변형"은 글자가 구겨지며 휴지통으로 떨어지는 것으로 구현했습니다.
- **Smear frame**: 캐릭터 스미어는 뺐습니다(달려오는 동작은 걷기 사이클 + 급정지 자세로 표현). 카드 · 로봇의 빠른 이동에는 속도선이 남아 있습니다.
- **장면 6–7의 밀도**: 결과물이 화면을 뒤덮는 것이 내용이라, Cinetic `check`가 "crowded"로 표시하는 구간을 그대로 두었습니다.
