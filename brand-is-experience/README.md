# Brand is Experience

인스타그램 릴스 (1080×1920, 30 fps, 35초, H.264 + AAC). 2열 × 5행 통합 스토리보드 한 장을 10개 장면으로 잘라 만든
컨셉 광고. 차콜 블랙 `#111318` 위에 흰 글자, 네온 라임 `#D4FF00`은 핵심 메시지와 시선 유도에만 쓴다.
모든 컷과 모션은 120 BPM 음악의 박자(1박 = 15프레임)에 맞춰져 있다.

| 산출물 | 내용 |
|---|---|
| `brand_is_experience_final.mp4` | 최종 영상 (git에는 올리지 않음 — `npm run render`로 생성) |
| `subtitles.srt` | 자막 |
| `scenes/scene_01…10.png` | 통합 이미지에서 분리한 10개 장면 원본 |
| `src/data/timeline.json` | 장면·자막·큐 타임라인 설정 (영상과 음악이 함께 읽음) |

## 다시 만들기

```bash
npm install
python scripts/split_storyboard.py   # storyboard.png → scenes/, public/scenes/ (×3)
python scripts/make_layers.py        # 물음표·패키지 레이어 분리, 마지막 장면의 기존 글자 제거 → public/layers/
python scripts/build_audio.py        # 음악·효과음 합성, 믹스, subtitles.srt
npm run render                       # brand_is_experience_final.mp4
npm run verify                       # 규격 확인 + 장면별 스틸
```

Python: numpy, Pillow, opencv-python. ffmpeg는 Remotion에 들어 있는 것을 쓴다. 음악과 효과음은 모두
`build_audio.py`가 합성한다(외부 음원 없음). 나레이션은 없다.

## 세로 화면 구성

원본 컷은 가로형(약 2.3:1)이라 늘리지 않는다. 컷은 화면 가운데의 띠로 놓이고, 위아래 가장자리는 차콜 배경으로
녹아든다. 카메라는 그 띠 위에서 움직이고(가로 폭 1100–1700 px로 부분 확대), 위에는 큰 영문 타이포, 아래에는 자막이
선다. 인물의 얼굴·안경·머리는 손대지 않았다 — 원본 픽셀을 그대로 확대만 한다.

- 위 350 px · 아래 330 px: 배경만. 글자는 x 96–930 안.
- 마지막 컷의 "Brand is Experience." 글자는 지우고(`plate_10.png`) 라이브 타이포로 다시 얹었다.

## 타임라인

| 초 | 장면 | 연출 |
|---|---|---|
| 0–3 | 브랜드는 누가 만드는 것일까? | 얼굴 → 물음표로 카메라 이동, 물음표 발광, 단어별 등장 |
| 3–5 | 기업이 만든 로고? | 빠른 푸시인, 빛이 로고 외곽을 한 바퀴, LOGO |
| 5–7 | 멋진 디자인? | 배경·오브젝트 분리 패럴랙스, 오브젝트 뒤로 지나가는 DESIGN |
| 7–9 | 매력적인 슬로건? | 틸트 업, 조명 5개 순차 점등, SLOGAN |
| 9–13 | 무엇을 말했는지보다, | 느린 푸시인, LOGO·DESIGN·SLOGAN이 줄 그어지며 사라짐 |
| 13–17 | 무엇을 경험했는지를 기억한다. | 따뜻한 빛으로 전환, 라임색 EXPERIENCE |
| 17–22 | 세 가지 순간 | 스마트폰 → 매장 직원 → 상담사, 3박마다 한 장, 라임 라인으로 연결 |
| 22–25 | 그 모든 경험이 쌓여 브랜드가 된다. | 카드가 박자마다 한 장씩 쌓이고, 마지막 장에 라임 빛 확산 |
| 25–30 | 고객의 경험으로 완성된다. | 큐브 주위를 도는 카메라, 안에서 밖으로 번지는 빛 |
| 30–35 | Brand is Experience. | 지평선 위로 라임 빛 상승, 음악 클라이맥스에 타이포 등장, 마지막 1초 이상 유지 |
