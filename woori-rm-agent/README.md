# 우리은행 Media Day — RM·기업여신 AI Agent 시연 영상

Spatial UI Motion 콘셉트의 16:9 시연 영상입니다. 실제 업무 화면 원본(`ui/B-xx.png`)을 그대로 두고,
카메라(확대·스크롤)·마스킹·커서·강조·화면 밖 설명 라벨만으로 "작동하는 화면"을 연출합니다.

| 항목 | 값 |
| --- | --- |
| 해상도 / 프레임 | 1920×1080 (16:9), 30 fps |
| 길이 | 222초 = 6660프레임, 9 Scene / 42 Cut (`src/data/timeline.json` = 제공된 timeline.json 그대로) |
| 출력 | `woori_rm_agent_final.mp4` (H.264 yuv420p + AAC 48 kHz, faststart) |
| 자막 | 화면 하단 자막(원문 그대로) + `output/woori_rm_agent.srt` |
| 소리 | 합성 BGM + UI 효과음. **내레이션 음성은 없습니다**(음성 파일 미제공) |

## 다시 만들기

```bash
npm install
# 1) 제공 자료(zip)를 source/WOORI_RM_v2/ 에 풀고, 원본 검증 + 복사 (sha256이 manifest와 다르면 중단)
python3 scripts/prepare_assets.py
python3 scripts/check_film.py      # 타임라인·컷별 이미지 매핑·자막 점검 (렌더 불필요)
python3 scripts/build_audio.py     # public/audio/track.mp4, output/woori_rm_agent.srt  (numpy 필요)
npm run render                     # woori_rm_agent_final.mp4
npm run verify                     # 규격 점검 + 컷별 정지 화면 output/stills/cut_01…42.png
npm run previews                   # output/previews/SC01…SC09.mp4, full_preview.mp4 (960×540)
npm run preview                    # Remotion Studio에서 컷 단위로 보기
```

은행 화면 원본(`source/`, `public/ui/`)과 렌더 결과물(`*.mp4`, `output/`)은 git에 넣지 않습니다.

## 구조

```
src/data/timeline.json   제공된 42컷 타임라인 (수정 없음)
src/data/cues.json       컷 안의 클릭·등장·강조 프레임 — 화면과 소리가 함께 읽음
src/data/index.ts        컷 조회, 6단계 바 이름(가정값 — docs/DISCREPANCY_LOG.md 참고)
src/theme.ts             신규 제작 영역의 디자인 시스템 (#F0F7FC 70 · #073662 20 · #5538E1 10 · #0062AC)
src/components/Ui.tsx    원본 화면 표시: 프레임, 카메라(이미지 픽셀 좌표), 강조 박스, 타이핑 마스크,
                         모달 전환, 고정 헤더, 화면 밖 설명 라벨, 커서
src/components/Space.tsx 공간 배경(패럴랙스), 인물, AI 오브, 카드, 연결선 등 신규 그래픽
src/components/People.tsx 인물 캐릭터(김우리 과장, 박 대표, 본부 담당자): 새로 그린 SVG, 표정·눈 깜빡임
src/components/Kit.tsx   개념 화면 패널("개념 이미지" 표기 포함), 버튼, 서류, 체크 등
src/components/Chrome.tsx 6단계 절차 바(SC01 끝부터), 하단 자막
src/scenes/SC01…SC09.tsx 42컷 (컷 번호 = 컴포넌트 이름 C1…C42)
src/Film.tsx             컷 배치와 전환
scripts/                 원본 검증, 점검, 사운드, 렌더, 규격 검증, 프리뷰
docs/                    불일치 로그, QA 결과
```

## 원본 UI를 다루는 규칙 (코드로 지키는 것)

- 원본 PNG는 바이트 그대로 복사해 사용합니다. 리사이즈·보정·재생성·HTML 재구현을 하지 않습니다.
- 화면은 항상 정면, 가로세로 같은 비율로만 확대합니다(`Ui`의 카메라는 x·y·배율뿐).
- 스크롤 = 프레임 안에서 원본을 이동, 클릭 = 화면 밖 커서, 타이핑 = 원본에 이미 있는 글자를
  필드 배경색 가림막을 걷어 내며 드러냄, 모달 = 같은 화면의 다음 캡처를 창 영역부터 표시.
- 설명 문구는 모두 화면 밖(오른쪽 라벨 영역)에 둡니다. 원본 위에는 강조 테두리·가림막만 올라갑니다.
- 컷마다 timeline.json에 지정된 이미지만 씁니다. `scripts/check_film.py`가 소스에서 이를 대조합니다.
- 원본이 없는 장면(20컷의 제안서 결과, 29컷의 신청서)은 화면을 만들어 내지 않고,
  "개념 이미지"로 표기한 카드로만 표현했습니다. 승인 전에는 완료로 보지 않습니다.
