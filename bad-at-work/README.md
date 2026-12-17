# 일 못하는 사람들의 특징 5가지

인스타그램 릴스 · 1080×1920 (9:16) · 30 fps · 49초 · MP4 (H.264 + AAC) · Remotion + React + TypeScript

2열×4행 통합 스토리보드(`storyboard.png`)를 8개 장면으로 나눠, 블랙·레드의 오피스 풍자 광고처럼 편집했다.
내레이션 없이 키네틱 타이포그래피와 합성 비트·효과음으로 진행한다 (명세의 장면 시간 0–3 / 3–10 / … / 44–49초 그대로).

최종 파일: `bad_at_work_final.mp4` (git에는 올리지 않음 — 아래 명령으로 다시 만든다)

## 만들기

```bash
npm install
npm run split      # storyboard.png → scenes/scene_01…08.png, public/scenes/(3배 작업본), public/layers/(손가락·그래프 분리)
npm run audio      # 비트·효과음 합성 → public/audio/track.mp4, subtitles.srt
npm run render     # bad_at_work_final.mp4
npm run verify     # 해상도·프레임 수·코덱 확인 + 장면별 스틸
python3 scripts/check_safe.py   # 전 프레임: 위 350px · 아래 330px · 오른쪽 150px(글자 영역) 점검
```

## 디자인

Background `#080808` · Primary Red `#FF202D` · Deep Red `#A80015` · White · Secondary `#B5B5B5` · Pretendard ExtraBold / Black.
그림은 늘이지 않고 창(y 356–1250) 안에서 카메라만 움직이며, 같은 그림을 크게 확대해 어둡고 흐리게 깐 배경 레이어가 색을 채운다.
글자는 그림과 분리된 레이어: 장면 번호(172px) → 핵심 문장(84–88px) → 보조 설명(56–64px, 번호는 작은 표지로 물러남).
위 350px · 아래 330px에는 배경만 두고, 글자는 x 96–930 안에 둔다.

## 장면

| | 시간 | 카메라 · 연출 | 다음 장면으로 |
|---|---|---|---|
| S1 HOOK | 0–3 s | 레드 사선, 강한 푸시 인, 거대한 5 + 화면 진동 | 레드 사선 |
| S2 바쁜 척 | 3–10 s | 핸드헬드 흔들림, 시계 바늘 회전, 서류 파티클, 시계→인물 휩 팬, 정지 화면 | 화이트 스냅 |
| S3 안 되는 이유 | 10–17 s | 좌우 휩 팬, X 아이콘 연속 등장, 흰색 '어떻게 하면 될까' → 레드 '왜 안 되는지' | X가 화면을 덮음 |
| S4 목적 없는 실행 | 17–24 s | 돌리 줌(인물 고정·배경 확대·흐려짐), 타이핑 움직임, '목적'이 사라지고 '시킨 일'이 커짐 | 암전 통과 |
| S5 복잡하게 | 24–31 s | 점진적 풀 아웃, 직선 하나가 분기·박스 증식, '복잡하게' 중첩, 한 번에 붕괴 | 레드 낙하 |
| S6 책임 회피 | 31–38 s | 더치 앵글 + 셰이크, 손가락 순차 등장, 경고 조명 점멸, '책임'에서 뒤로 물러남, 음악 컷 | 무음 + 블랙 |
| S7 CONTRAST | 38–44 s | 그래픽 없이 느린 푸시 인, 문장 단위로 차분하게 | 블랙아웃 |
| S8 ENDING | 44–49 s | '결과로'(레드 230px), 막대 순차 상승, 화살표, '자신을 설명한다.' 2초 유지 | — |

## 구성

| 파일 | 역할 |
|---|---|
| `src/data/timeline.json` | 장면 길이, 큐 프레임, 문구 — 영상과 사운드가 함께 읽는다 |
| `scripts/split_storyboard.py` | 흰 구분선을 찾아 2×4로 분할 (경계선 제거) |
| `scripts/make_layers.py` | 6번 장면의 손 4개와 손 없는 배경, 8번 장면의 그래프 없는 배경 |
| `scripts/build_audio.py` | 다크 하프타임 비트, 번호 Bass Hit, 전환 Whoosh, 키워드 Punch, 무음 구간, 엔딩 임팩트 |
| `src/components/Stage.tsx` · `Type.tsx` | 화면(카메라·창·레이어), 타이포그래피 |
| `src/Scenes.tsx` · `src/Film.tsx` | 장면 8개, 전환, 전체 합성 |
