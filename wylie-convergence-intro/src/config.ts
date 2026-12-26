// ─────────────────────────────────────────────────────────────
// 보랏빛의 탄생 — 와일리 컨버전스본부 2027 사업계획 인트로
// 클립·자막·시간·색상·효과음은 모두 이 파일에서 수정합니다.
// 시간 단위: 프레임 (24fps, 24프레임 = 1초)
// ─────────────────────────────────────────────────────────────

export const FPS = 24;
export const SCENE = 240; // 장면당 10초
export const VIDEO = { width: 1920, height: 1080, fps: FPS, durationInFrames: SCENE * 4 }; // 40초

export const COLORS = {
  ink: "#0D011D", // 와일리 홈페이지의 가장 어두운 보라
  blue: "#2394D5", // 차가운 이성
  coral: "#FF5A45", // 뜨거운 열정
  lilac: "#EFB2FE", // 세 번째 빛
  purple: "#7D23F4", // 와일리 브랜드 컬러
  cream: "#FFF3E4",
  plum: "#2B0716", // 코랄 배경 위 글자
};

export const FONT = "Noto Sans KR";

/** 10초짜리 AI 영상 3개. public/clips 에 넣고 파일명을 적으면 임시 배경 대신 재생됩니다. */
export const CLIPS: (string | null)[] = [null, null, null];

export type Caption = {
  text: string;
  from: number;
  to: number;
  x: number; // 글자 중심 x
  y: number; // 글자 중심 y
  size: number;
  color: string;
  glow?: string;
};

/** 1장면: 푸른 벽에 빛으로 스치는 2026년 프로젝트 (홈페이지 '월간와일리'·보도자료에 공개된 이름) */
const project = (text: string, i: number): Caption => ({
  text, from: 22 + i * 50, to: 22 + i * 50 + 46, x: 480, y: 372, size: 54, color: "#D9F1FF", glow: COLORS.blue,
});

export const CAPTIONS: Caption[] = [
  project("한국주택금융공사 4개 채널", 0),
  project("하나원큐 UI·UX", 1),
  project("수협 사이버직매장", 2),
  project("BNK 부산은행 차세대 PI", 3),
  { text: "놓아야, 넘어갈 수 있다", from: SCENE + 156, to: SCENE + 232, x: 960, y: 392, size: 92, color: COLORS.plum },
  { text: "하던 대로?", from: SCENE * 2 + 18, to: SCENE * 2 + 132, x: 430, y: 372, size: 76, color: COLORS.plum },
  { text: "성장 파트너로!", from: SCENE * 2 + 58, to: SCENE * 2 + 150, x: 1490, y: 372, size: 76, color: COLORS.cream, glow: COLORS.purple },
];

/** 연도 글자와 경계선. 경계가 화면 밖으로 밀려나는 시간은 실제 클립에 맞춰 조정합니다. */
export const YEARS = {
  y: 150,
  size: 132,
  out: SCENE * 2 + 150, // 2027 글자가 사라지는 시점
  boundary: { from: SCENE + 112, to: SCENE + 150 }, // 2026이 왼쪽으로 밀려나는 구간
};

/** 엔딩 10초 (엔딩 시작 기준 프레임) */
export const ENDING = {
  start: SCENE * 3,
  beams: { from: 12, impact: 76 },
  labels: ["컨버전스 1본부", "컨버전스 2본부", "컨버전스 3본부"], // 빈 문자열이면 표시하지 않음
  copy: { lines: ["열정과 이성이 만나,", "가장 강력한 보랏빛으로"], from: 90, stagger: 14, to: 162 },
  logo: 166,
  title: { text: "컨버전스본부 2027 사업계획", from: 182 },
};

/** 효과음. at = 전체 영상 기준 프레임 */
export const SFX: { file: string; at: number; volume: number }[] = [
  { file: "audio/room.wav", at: 0, volume: 0.7 },
  { file: "audio/walk.wav", at: 4, volume: 0.7 },
  { file: "audio/ting.wav", at: 212, volume: 0.9 },
  { file: "audio/thud.wav", at: SCENE + 62, volume: 1 },
  { file: "audio/whoosh.wav", at: SCENE + 108, volume: 0.8 },
  { file: "audio/heartbeat.wav", at: SCENE * 2 + 40, volume: 0.9 },
  { file: "audio/run.wav", at: SCENE * 2 + 172, volume: 0.9 },
  { file: "audio/ending.wav", at: SCENE * 3, volume: 1 },
];

/** 배경 음악. 파일을 public/audio 에 넣고 enabled 를 true 로 */
export const BGM = { enabled: false, file: "audio/bgm.mp3", volume: 0.8 };
