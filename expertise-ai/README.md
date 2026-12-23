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
    Character.tsx                   Cutout(스토리보드 캐릭터 배치·스쿼시·스미어), SeniorWalk(다리 리그)
    KineticText.tsx                 자막(rise · slam · pop · stop · type · fade), BigWord(글자 단위로 무너지는 대형 단어)
    AnimatedObjects.tsx             SVG 소품: 카드, 책, 문서, 체크, X, 로봇 아이콘, 시계, 스파클, 액션 라인,
                                    낙서 뭉치, 톱니, 번개, 휴지통, 블록, 먼지, 컨베이어
    Transitions.tsx                 원형 마스크, 블라인드, 푸시·스매시 줌, 셔터, 임팩트 플래시
    motion.ts                       이징, pop(탄성), squash, drop(낙하·바운스), shake
  config/
    designTokens.ts                 색 · 글꼴 · 크기 · 안전 영역
    timeline.ts                     장면 시간과 큐(CUE) — 화면과 소리가 같은 숫자를 씀
    captions.ts                     자막 전체
    cutouts.json                    컷아웃 크기와 기준점 (make_cutouts.py가 기록)
public/
  assets/storyboard/                원본 스토리보드, 분할 패널(panel_01…10.png), 4배 업스케일(hd/)
  assets/characters/                캐릭터 컷아웃 (투명 배경 PNG)
  assets/fonts/                     Pretendard Bold · ExtraBold · Black, Inter Black
  audio/music.m4a, sfx.m4a          음악 / 효과음 (독립 트랙)
scripts/
  render.mjs, verify.mjs            렌더 / 검사 (Node)
  check_safe.py                     자막이 릴스 UI 영역에 들어가는지 전 프레임 검사
  split_storyboard.py, upscale.py, make_cutouts.py, build_audio.py   에셋을 다시 만들 때만 필요 (Python)
output/                             렌더 결과 (git에는 올리지 않음)
```

## 장면

120 BPM(1박 = 15프레임) 격자 위에 모든 컷과 임팩트를 올렸습니다.

| # | 시간 | 자막 | 연출 | 다음 장면으로 |
|---|---|---|---|---|
| 1 | 0–3 | AI 시대, **두 종류**의 사람이 **위험**해지고 있다. | 두 캐릭터가 양쪽에서 돌진(스미어) → 충돌 직전 블랙 분할선, 스매시 줌, 임팩트 프레임 | 분할선이 화면을 덮음 → 셔터 |
| 2 | 3–6.5 | 업무는 잘하는데 **AI를 못하는** 사람. | 책이 한 권씩 쌓이고 문서에 체크 → AI 아이콘 등장, 전부 멈춤 | 책 더미로 줌 인 (매치 컷) |
| 3 | 6.5–9.5 | 주로 시니어가 빠지기 쉬운 **함정**이다. | 한 박에 한 걸음 걷는 시니어, 빠르게 흐르는 배경, 도는 시계, 추월하는 AI | 시계가 원형 마스크로 확장 |
| 4 | 9.5–13 | 전문성은 있지만, 레버리지가 **없다**. | 혼자 힘으로 블록을 미는 시니어, 하늘에서 떨어져 바닥에 박히는 NO LEVERAGE | 블루 장면이 밀고 들어옴 |
| 5 | 13–16.5 | 반대로, 업무는 못하는데 **AI를 잘하는** 사람. | 노트북이 회전하며 등장, AI가 튀어나오고 클릭마다 결과물이 쌓임 | 노트북으로 스매시 줌 |
| 6 | 16.5–19.5 | 주로 주니어가 빠지기 쉬운 **함정**이다. | 점점 빨라지는 컨베이어, 복제되는 카드, 만족한 주니어 | 결과물이 화면을 덮음 (오브젝트 와이프) |
| 7 | 19.5–27 | 만드는 속도는 **빠르다**. 하지만 **무엇을** 만들어야 하는지, 무엇이 **잘못**됐는지, 어떻게 **개선**해야 하는지 **모른다**. | 폭증 → 정지(음악 중단), 두리번거리는 주니어 → 오류가 드러나는 결과물에 X → 고칠수록 엉키는 낙서 | 프리즈 → 블랙 |
| 8 | 27–30.5 | 결국 그럴듯하지만 **쓸모없는** AI SLOP을 양산한다. | 진열된 결과물이 도미노처럼 무너져 휴지통으로, AI SLOP이 화면을 장악한 뒤 글자째 구겨져 떨어짐 | 화이트가 블라인드처럼 내려옴 |
| 9 | 30.5–34.5 | AI 시대에는 **전문성**만으로도, **AI 활용 능력**만으로도 **부족**하다. | 마주 선 두 사람, 지퍼처럼 맞물리는 두 세트의 오브젝트 → 스냅, 하이파이브, 완성된 결과물 | 손바닥에서 블루 원이 확장 |
| 10 | 34.5–40 | 전문성 없는 AI는 **Slop**을 만들고, AI 없는 전문성은 **Leverage**를 잃는다. | SLOP 붕괴 → 블랙/화이트가 박자에 교차하는 LEVERAGE → 전체 문장과 같은 곳을 보는 두 사람 | 하드 컷 (페이드 없음) |

## 고치는 법

- **자막** — `src/config/captions.ts`. 한 줄이 한 객체입니다: `text`(`{…}` = 강조), `at` / `out`(프레임), `y`, `size`, `emSize`, `tone` / `emTone`(`ink` · `white` · `blue`), `anim`.
- **타이밍** — `src/config/timeline.ts`의 `SCENES`(장면 길이)와 `CUE`(임팩트 시점). `CUE`를 바꿨다면 `python scripts/build_audio.py`로 소리도 다시 만들어야 박자가 맞습니다.
- **색 · 글꼴 · 안전 영역** — `src/config/designTokens.ts`.
- **소리** — `public/audio/music.m4a`, `sfx.m4a`를 같은 이름으로 교체. 끄려면 `--props='{"music":false}'` 또는 `{"sfx":false}`.

## 스토리보드를 어떻게 썼나

- 캐릭터는 **새로 그리지 않았습니다.** 스토리보드 패널을 4배 업스케일(Real-ESRGAN anime)한 뒤 모든 픽셀을 세 브랜드 색의 혼합으로 다시 써서 팔레트를 정확히 맞추고, 배경색을 패널 테두리에서부터 채워 넣는 방식으로 인물만 오려 냈습니다(`scripts/make_cutouts.py`).
- 쓰인 컷: 패널 1(서 있는 두 사람 → 장면 1·6·7·9), 2(책상의 시니어 → 2), 3(노트북의 주니어 → 5), 4(로봇 → 5·6), 8(노트북 → 9), 9(하이파이브 → 9, 걷는 시니어 → 3·4), 10(산을 오르는 두 사람 → 10).
- 시니어의 걷기는 패널 9의 다리 두 개를 엉덩이 축으로 따로 돌리는 리그입니다(`SeniorWalk`).
- 책 · 카드 · 시계 · 휴지통 같은 소품은 같은 언어(플랫 컬러, 굵고 둥근 블랙 아웃라인)의 SVG로 그렸습니다.
- 확정 시나리오와 스토리보드의 순서가 다른 곳은 시나리오를 따랐습니다.

## 안전 영역

기획서(상 220 · 하 380 · 좌 90 · 우 180)와 프로젝트 규칙(상 350 · 하 330 · 우 150) 중 **더 엄격한 쪽**을 썼습니다:
자막은 x 90–900, y 356–1540 안에만 놓입니다. 자막 레이어는 이 상자로 잘려 있고,
`python scripts/check_safe.py`가 자막만 따로 렌더해 전 프레임을 검사합니다.
(NO LEVERAGE · AI SLOP · SLOP · LEVERAGE 같은 대형 단어는 장면의 오브젝트라 이 검사 대상이 아니며, 좌표로 같은 상자 안에 배치했습니다.)

## 구현하지 못했거나 다르게 구현한 것

- **캐릭터 리그**: 팔·손·얼굴을 따로 움직이는 완전한 리그는 아닙니다. 스토리보드 그림 한 장을 오려 쓴 것이라 걷기(다리)만 관절로 움직이고, 나머지는 스쿼시 & 스트레치 · 기울기 · 스미어 · 포즈 전환으로 연기합니다.
- **Shape morphing**: 벡터 모핑 대신 변형(구겨짐 · 붕괴 · 스케일)과 컷으로 표현했습니다. "AI SLOP이 쓰레기 더미로 변형"은 글자가 구겨지며 휴지통으로 떨어지는 것으로 구현했습니다.
- **주니어의 당황한 표정**(장면 7): 스토리보드에 없어, 서 있는 포즈의 입만 일자로 바꿨습니다.
- **원본 해상도**: 패널이 약 320×460px라 업스케일 결과에 미세한 선 뭉개짐이 남아 있습니다.
