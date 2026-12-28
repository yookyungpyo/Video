// ─────────────────────────────────────────────────────────────
// "342, 338, 336" 강남구청역 2번 출구에서 와일리까지: 자막, 걷기, 카메라, 빛, 소리는 모두 이 파일에서 수정합니다.
// 시간 단위: 프레임 (30fps). 색, 글꼴, 자막 상자는 지난 릴스(../config.ts)와 같은 값을 씁니다.
// 거리 모양과 건물 번호 간판은 ../../../wylie-building/model.js 의 street() 에서 바꿉니다.
// ─────────────────────────────────────────────────────────────
import type { Caption } from "../config";

export const ROUTE = { id: "WylieRoute", width: 1080, height: 1920, fps: 30, durationInFrames: 600 }; // 20초

/** 자막: **강조** = 노란 형광펜, \n = 줄바꿈 */
export const CAPTIONS: Caption[] = [
  { text: "2번 출구에서\n**걸어서 2분**", from: 0, to: 101, noFadeIn: true },
  { text: "사거리를\n**등지고**", from: 107, to: 187 },
  { text: "건물 번호만 보세요", from: 192, to: 364, size: 64 },
  { text: "작은 길을 건너면", from: 370, to: 452, size: 64 },
  { text: "학동로 336,", from: 461 },
  { text: "4·5층", from: 468, line: 1 },
  { text: "**와일리**", from: 504, line: 1, indent: 292 }, // 4·5층 오른쪽
];
/** 큰 번호: 바뀔 때 숫자가 굴러 내려간다. hide 구간에는 사라졌다가 다음 번호로 다시 나온다 */
export const NUMBER = { keys: [[238, "342"], [314, "338"], [409, "336"]] as [number, string][], hide: [364, 409], to: 452, top: 454, size: 216, roll: 11 };
/** 첫 장면 지도에 붙는 이름표 [프레임, 글자, x, y, z] */
export const PINS: { from: number; to: number; text: string; at: [number, number, number] }[] = [
  { from: 0, to: 101, text: "2번 출구", at: [-103.5, 5, 14.7] },
  { from: 58, to: 101, text: "와일리", at: [-2, 29, 4] },
];
export const NOTE = { enabled: true, text: "실제 모습과 다를 수 있는 3D 모형입니다", from: 520, top: 1408, size: 30 };

type Key = [number, number, ("in" | "out" | "inOut" | "linear")?];
/** 지도에 노란 길이 그려지는 정도 0~1 */
export const DRAW: Key[] = [[6, 0], [66, 1, "inOut"]];
/** 걷는 사람: [프레임, 출구에서 걸어온 거리(m)]. 빠르게 넘어가는 구간은 번호와 번호 사이 */
export const WALK: Key[] = [[105, -2.4], [150, 3.6], [190, 7.6], [264, 14], [302, 41, "inOut"], [343, 45.5], [380, 74, "inOut"], [436, 81.5], [572, 107.6]];
/** 이 속도(m/프레임)를 넘으면 다리 박자를 더 빠르게 하지 않는다 */
export const STEP = { perMetre: 2.6, maxSpeed: 0.15 };

/** 카메라: follow 1이면 x가 걷는 사람 기준, 0이면 실제 위치. shift는 자막 자리를 비우려고 화면을 내린 px */
export type RouteCam = { f: number; follow: 0 | 1; az: number; el: number; d: number; x: number; y: number; z: number; shift: number; cut?: boolean; ease?: "inOut" | "out" | "linear" };
export const CAMERA: RouteCam[] = [
  // 1. 위에서 본 길 전체
  { f: 0, follow: 0, az: -0.7, el: 0.75, d: 310, x: -55, y: 0, z: 8, shift: 220 },
  { f: 105, follow: 0, az: -0.78, el: 0.68, d: 298, x: -55, y: 0, z: 8, shift: 224, ease: "linear" },
  // 2. 출구: 사거리 쪽을 보다가 등 뒤로 돌아간다
  { f: 105, follow: 1, az: 1.62, el: 0.07, d: 17, x: 0, y: 1.2, z: 14, shift: 275, cut: true },
  { f: 130, follow: 1, az: 1.5, el: 0.08, d: 16, x: 0, y: 1.2, z: 14, shift: 275, ease: "linear" },
  { f: 188, follow: 1, az: -1.42, el: 0.1, d: 18.5, x: 0.4, y: 1.7, z: 12.8, shift: 282 },
  // 3~5. 342 → 338 → 336
  { f: 264, follow: 1, az: -1.48, el: 0.1, d: 20, x: 0.4, y: 1.7, z: 12.6, shift: 282, ease: "linear" },
  { f: 343, follow: 1, az: -1.47, el: 0.1, d: 20, x: 0.6, y: 1.7, z: 12.6, shift: 282, ease: "linear" },
  { f: 380, follow: 1, az: -1.45, el: 0.105, d: 20.5, x: 0.8, y: 1.7, z: 12.5, shift: 282, ease: "linear" },
  { f: 436, follow: 1, az: -1.38, el: 0.11, d: 22, x: 1.4, y: 1.8, z: 12.2, shift: 274, ease: "linear" },
  // 6. 물러나 건물 전체
  { f: 506, follow: 0, az: -0.44, el: 0.125, d: 121, x: 0.6, y: 15.2, z: 0, shift: 62 },
  { f: 599, follow: 0, az: -0.27, el: 0.115, d: 112, x: 0.6, y: 15.2, z: 0, shift: 62, ease: "out" },
];
export const FOV = 40;
/** 빠르게 넘어가는 구간에 겹쳐 그리는 횟수(움직임 번짐). 1이면 끔 */
export const BLUR = { samples: 6, shutter: 0.55, minSpeed: 0.3 };

/** 낮(0) → 밤(1), 그리고 층마다 불이 켜지는 프레임. 4층과 5층은 말하는 순간에 켜진다 */
export const NIGHT: [number, number] = [440, 492];
export const DIM: Record<string, number> = { "1": 0.8, "2": 0.16, "3": 0.16, "6": 0.16, "7": 0.16, R: 0.45 };
export const FLOORS_ON: Record<string, number> = { "4": 468, "5": 489 };
export const SIGN_ON = 505;

/** 정류장으로 들어와 서는 버스. x는 세우는 곳(m) */
export const BUS = { from: 105, stop: 326, x: -54.2, speed: 0.35, brake: 52 };

export const VOICE = {
  enabled: true, volume: 1, file: "audio/route_narr.mp3",
  lines: [
    { text: "강남구청역에서 와일리까지, 걸어서 이 분.", src: [0.0, 3.4], at: 1 },
    { text: "2번 출구로 나와, 사거리를 등지고 걸어요.", src: [3.7, 6.55], at: 107 },
    { text: "건물 번호만 보세요.", src: [6.83, 8.26], at: 191 },
    { text: "삼백사십이.", src: [8.4, 9.7], at: 236 },
    { text: "삼백삼십팔.", src: [9.9, 11.25], at: 312 },
    { text: "작은 길을 건너면,", src: [11.55, 12.9], at: 368 },
    { text: "삼백삼십육.", src: [12.97, 14.3], at: 407 },
    { text: "사 층과 오 층,", src: [14.64, 15.98], at: 466 },
    { text: "와일리입니다.", src: [16.07, 17.1], at: 503 },
  ] as { text: string; src: [number, number]; at: number }[],
};
export const SFX = { enabled: true, file: "audio/route_sfx.mp3", volume: 1 };
export const MUSIC = { enabled: true, file: "audio/route_music.mp3", volume: 1 };
