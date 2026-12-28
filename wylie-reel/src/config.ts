// ─────────────────────────────────────────────────────────────
// 와일리 빌딩, 뚜껑을 열어봤습니다 — 자막·카메라·층 움직임·소리는 모두 이 파일에서 수정합니다.
// 시간 단위: 프레임 (30fps, 30프레임 = 1초)
// 자막 문법: **강조** = 노란 형광펜, \n = 줄바꿈
// 건물 모양(외벽, 창, 간판)은 ../wylie-building/model.js 의 LOOK 에서 바꿉니다.
// ─────────────────────────────────────────────────────────────

export const VIDEO = { id: "WylieReel", width: 1080, height: 1920, fps: 30, durationInFrames: 750 }; // 25초

export const COLORS = {
  daySky: "#C6B2FF",
  nightSky: "#1A0C3A",
  dayText: "#1D0A42",
  nightText: "#FFFFFF",
  mark: "#F5B80C", // 강조 형광펜
  markText: "#1D0A42",
};

/** 릴스·틱톡 세이프존(상단 320 / 하단 450 / 우측 하단 140) 안쪽 */
export const TEXT_BOX = { left: 90, right: 940, top: 364 };
export const TYPE = { fontFamily: "Noto Sans KR", size: 100, lineHeight: 1.26, weight: 900 };
export const MOTION = { textIn: 7, textOut: 4, rise: 18 };

export type Caption = { text: string; from: number; to?: number; size?: number; line?: number; indent?: number; noFadeIn?: boolean };
export const CAPTIONS: Caption[] = [
  { text: "강남구청역\n앞 건물,", from: 0, to: 57, noFadeIn: true },
  { text: "**뚜껑**을\n열어봤습니다.", from: 57, to: 96 },
  { text: "라운지는, 모이면\n**무대**가 됩니다.", from: 102, to: 207 },
  { text: "4층과 5층은\n**와일리**.", from: 214, to: 291 },
  { text: "웹과 앱을\n만들고,", from: 291, to: 341 },
  { text: "**브랜드**를\n키웁니다.", from: 341, to: 394 },
  { text: "일이 끝나면,", from: 410, to: 445 },
  { text: "**옥상**에\n모입니다.", from: 445, to: 507 },
  { text: "건물을\n열어보니,", from: 526, to: 567 },
  { text: "**사람**이\n있었습니다.", from: 567, to: 626 },
  { text: "학동로 336,", from: 643 },
  { text: "**와일리**", from: 703, line: 1 }, // 첫 줄은 남기고 둘째 줄에 등장
  { text: "wylie.co.kr", from: 712, size: 52, line: 1.44, indent: 320 }, // 와일리 오른쪽
];
/** 외관이 추정이라 마지막 장면에 넣는 안내. 실제 사진으로 외관을 맞춘 뒤에는 enabled: false */
export const NOTE = { enabled: true, text: "실제 외관과 다를 수 있는 3D 모형입니다", from: 712, top: 1398, size: 30 };

/** 카메라: az 좌우 각도, el 높이 각도, d 거리(m), x·y·z 바라보는 점(m). 두 키프레임 사이를 부드럽게 잇고, cut이면 끊는다. */
export type Cam = { f: number; az: number; el: number; d: number; x: number; y: number; z: number; cut?: boolean; ease?: "inOut" | "out" | "linear" };
export const CAMERA: Cam[] = [
  // 1. 거리에서 다가가다 뚜껑이 열린다
  { f: 0, az: -0.86, el: 0.05, d: 142, x: 0, y: 15.8, z: 2 },
  { f: 54, az: -0.54, el: 0.12, d: 105, x: 0, y: 15.4, z: 0, ease: "out" },
  { f: 96, az: -0.44, el: 0.44, d: 118, x: 0, y: 22, z: 0 },
  // 2. 라운지: 계단식 좌석 → 주황 소파
  { f: 96, az: -0.5, el: 0.56, d: 15.5, x: -7.2, y: 1.3, z: -5.8, cut: true },
  { f: 210, az: -0.16, el: 0.68, d: 21, x: -2.4, y: 1, z: -5 },
  // 3. 4층 책상 위 → 5층이 밀려 들어오고 노란 의자로
  { f: 210, az: -0.5, el: 0.74, d: 20, x: -6.2, y: 12.4, z: 0.6, cut: true },
  { f: 284, az: -0.32, el: 0.8, d: 23, x: 0, y: 12.4, z: 0 },
  { f: 326, az: -0.3, el: 0.9, d: 22, x: 1.2, y: 16, z: 1.4 },
  { f: 395, az: -0.1, el: 0.98, d: 17.5, x: 2.4, y: 16, z: 2.8, ease: "linear" },
  // 4. 옥상, 해가 진다
  { f: 436, az: -0.34, el: 0.5, d: 33, x: -1.6, y: 26.6, z: -1.2 },
  { f: 508, az: -0.12, el: 0.36, d: 28, x: -1.2, y: 27, z: -1, ease: "linear" },
  // 5. 모든 층이 벌어지고, 사람이 보이게 다가간다
  { f: 556, az: -0.54, el: 0.42, d: 166, x: 0, y: 30, z: 0 },
  { f: 628, az: -0.34, el: 0.46, d: 58, x: -1.8, y: 26.4, z: 0.6 },
  // 6. 닫히고, 켜진다
  { f: 668, az: -0.3, el: 0.1, d: 124, x: 0.4, y: 15.4, z: 0 },
  { f: 749, az: -0.2, el: 0.09, d: 115, x: 0.6, y: 15.4, z: 0, ease: "out" },
];
export const FOV = 36;
export const VIEW_SHIFT = 90; // 자막 자리를 비우려고 화면 중심을 아래로 내린 px

/** 층 움직임: 층 → [프레임, 들린 높이(m), 움직임]. hide = 화면에서 치워 둔 높이 */
const hide = 60;
export type Lift = [number, number, ("snap" | "drop" | "ease" | "out")?];
const lid: Lift[] = [[57, 0], [60, 0.7, "out"], [64, 0.6], [84, 8, "ease"], [95, 8.6], [96, hide, "snap"]]; // "덜컥" 하고 걸렸다가 올라간다
export const LIFTS: Record<string, Lift[]> = {
  "2": [[95, 0], [96, hide, "snap"], [209, hide], [210, 0, "snap"], [525, 0], [546, 3.4, "ease"], [628, 3.4], [636, 0, "drop"]],
  "3": [[95, 0], [96, hide, "snap"], [209, hide], [210, 0, "snap"], [522, 0], [546, 6.8, "ease"], [632, 6.8], [641, 0, "drop"]],
  "4": [[95, 0], [96, hide, "snap"], [209, hide], [210, 0, "snap"], [519, 0], [546, 10.2, "ease"], [636, 10.2], [646, 0, "drop"]],
  "5": [...lid, [283, hide], [284, 0.5, "snap"], [303, 0.5], [306, 0, "drop"], [516, 0], [546, 13.6, "ease"], [640, 13.6], [651, 0, "drop"]],
  "6": [...lid, [394, hide], [395, 0.5, "snap"], [411, 0.5], [414, 0, "drop"], [513, 0], [546, 17, "ease"], [644, 17], [656, 0, "drop"]],
  "7": [...lid, [397, hide], [398, 0.5, "snap"], [414, 0.5], [417, 0, "drop"], [512, 0], [546, 20.4, "ease"], [646, 20.4], [658, 0, "drop"]],
  R: [...lid, [400, hide], [401, 0.5, "snap"], [418, 0.5], [421, 0, "drop"], [510, 0], [546, 23.8, "ease"], [648, 23.8], [661, 0, "drop"]],
};
/** 옆에서 밀려 들어오는 층: 층 → [프레임, 옆으로 빠진 거리(m), 움직임] */
export const SLIDES: Record<string, Lift[]> = {
  "5": [[284, 34], [303, 0, "out"]],
  "6": [[395, -46], [411, 0, "out"]],
  "7": [[398, -46], [414, 0, "out"]],
  R: [[401, 46], [418, 0, "out"]],
};

/** 낮(0) → 밤(1) */
export const NIGHT: [number, number] = [428, 494];
/** 닫히며 꺼졌다가, 아래층부터 켜지는 프레임 */
export const LIGHTS_ON: Record<string, number> = { "1": 666, "2": 672, "3": 678, "4": 684, "5": 690, "6": 695, "7": 698, R: 701 };
export const LIGHTS_OFF = { from: 630, to: 656 };
export const SIGN_ON = 704; // "와일리"라고 말하는 순간

// ─────────────────────────────────────────────────────────────
// 소리. 음성: 일레븐랩스 TaeHyeon (narr.mp3), file 안의 [시작, 끝] 초 구간을 at 프레임에 재생.
// 효과음과 배경 리듬: scripts/soundtrack.py 로 직접 합성 (저작권 걱정 없음)
// ─────────────────────────────────────────────────────────────
export const VOICE = {
  enabled: true,
  volume: 1,
  file: "audio/narr.mp3",
  lines: [
    { text: "강남구청역 앞 건물, 뚜껑을 열어봤습니다.", src: [0.0, 3.17], at: 1 },
    { text: "라운지는, 모이면 무대가 됩니다.", src: [3.59, 6.33], at: 102 },
    { text: "4층과 5층은, 와일리.", src: [6.73, 9.07], at: 214 },
    { text: "웹과 앱을 만들고, 브랜드를 키웁니다.", src: [9.41, 12.37], at: 290 },
    { text: "일이 끝나면, 옥상에 모입니다.", src: [12.77, 15.1], at: 410 },
    { text: "건물을 열어보니, 사람이 있었습니다.", src: [15.49, 17.99], at: 525 },
    { text: "학동로 336, 와일리.", src: [18.4, 21.05], at: 643 },
  ] as { text: string; src: [number, number]; at: number }[],
};
export const SFX = { enabled: true, file: "audio/sfx.mp3", volume: 1 };
export const MUSIC = { enabled: true, file: "audio/music.mp3", volume: 1 };
