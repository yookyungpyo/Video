// Per-scene motion settings: the camera of every scene and how it comes in. Edit here.
//   z      zoom, 1 = the whole picture across the full width
//   x, y   the point of the picture (0–1) that sits in the middle of the picture window
// A key is [frame, pose, easing?]; the easing belongs to the move that ENDS at that key (default: sine in-out).
// Frames come from the narration (src/data/timing.json), so the moves follow the voice.
// Game graphics, gauges and effects of each scene are in src/config/game.tsx.
import { Key, Pose } from "../components/Stage";
import { SCENE_T, SceneTiming, cue } from "../data";
import { easeInOut, easeOut } from "../theme";

export type EnterKind =
  | "start"    // 01: the game switches on
  | "pixel"    // pixel dissolve: the next picture appears block by block over the old one
  | "cut"      // hard cut on the first accusation
  | "mode";    // 07: game mode change — a mint wipe over the whole screen
export type SceneMotion = {
  n: number;
  name: string;
  move: string;                                   // what the camera does, in words (also used in the README)
  enter: { kind: EnterKind; frames: number };     // length of the change, centred on the scene boundary
  keys: (t: SceneTiming) => Key[];
};
const P = (z: number, x: number, y: number): Pose => ({ z, x, y });

export const MOTION: SceneMotion[] = [
  { n: 1, name: "긴급 상황 발생", move: "화면 흔들림 → 리더 얼굴로 빠른 Push In (1.00→1.50, 0.9초) → 느리게 계속",
    enter: { kind: "start", frames: 0 },
    keys: (t) => [[t.from + 8, P(1.0, 0.5, 0.5)], [t.from + 34, P(1.5, 0.8, 0.5), easeOut], [t.to + 6, P(1.62, 0.8, 0.5)]] },

  { n: 2, name: "결론 제시", move: "두 선택지가 다 보이는 구도에서 아주 느린 Push In (1.00→1.06)",
    enter: { kind: "pixel", frames: 12 },
    keys: (t) => [[t.from - 6, P(1.0, 0.5, 0.5)], [t.to + 6, P(1.06, 0.5, 0.45)]] },

  { n: 3, name: "프로젝트 이슈", move: "전화를 받는 직원에게 접근 (1.00→1.30), 미세한 진동",
    enter: { kind: "pixel", frames: 12 },
    keys: (t) => [[t.from - 6, P(1.0, 0.5, 0.5)], [t.to + 4, P(1.3, 0.46, 0.55)]] },

  { n: 4, name: "범인을 찾는 리더", move: "리더(1.35)에서 직원들 쪽으로 Pan, 질문마다 화면 충격",
    enter: { kind: "cut", frames: 0 },
    keys: (t) => [[cue(4, 0) + 16, P(1.35, 0.24, 0.45)], [cue(4, 1) + 10, P(1.35, 0.72, 0.68), easeInOut], [t.to + 6, P(1.42, 0.76, 0.7)]] },

  { n: 5, name: "자기방어", move: "왼쪽 직원 → 오른쪽 직원 번갈아 클로즈업 (1.40) → 세 사람이 다 보이게 Pull Out",
    enter: { kind: "pixel", frames: 12 },
    keys: (t) => [[t.from - 6, P(1.4, 0.2, 0.45)], [cue(5, 1) - 7, P(1.4, 0.23, 0.45)], [cue(5, 1) + 7, P(1.4, 0.8, 0.45), easeInOut], [cue(5, 2) - 8, P(1.4, 0.77, 0.45)],
      [cue(5, 2) + 12, P(1.04, 0.5, 0.5), easeOut], [t.to + 6, P(1.08, 0.5, 0.5)]] },

  { n: 6, name: "문제 은폐", move: "서랍에 숨기는 서류로 느린 Push In (1.00→1.40), 화면이 어두워짐",
    enter: { kind: "pixel", frames: 12 },
    keys: (t) => [[t.from - 6, P(1.0, 0.5, 0.5)], [t.to + 6, P(1.4, 0.7, 0.68)]] },

  { n: 7, name: "질문의 전환", move: "전체 구도 → 화이트보드의 문제 지점으로 Push In (1.05→1.32)",
    enter: { kind: "mode", frames: 22 },
    keys: (t) => [[t.from, P(1.0, 0.5, 0.5)], [cue(7, 1) - 4, P(1.05, 0.5, 0.5)], [cue(7, 1) + 18, P(1.3, 0.66, 0.4), easeOut], [t.to + 6, P(1.36, 0.67, 0.4)]] },

  { n: 8, name: "해결책 발견", move: "구성원들 중심에서 천천히 Pull Out (1.40→1.00)",
    enter: { kind: "pixel", frames: 12 },
    keys: (t) => [[t.from - 6, P(1.4, 0.52, 0.5)], [cue(8, 3) + 24, P(1.0, 0.5, 0.5)]] },

  { n: 9, name: "책임과 해결의 차이", move: "거의 고정 (1.04→1.10), 저울 쪽으로 아주 조금 이동",
    enter: { kind: "pixel", frames: 12 },
    keys: (t) => [[t.from - 6, P(1.04, 0.5, 0.5)], [t.to + 6, P(1.1, 0.58, 0.46)]] },

  { n: 10, name: "최종 결론", move: "프로세스 화면(1.35)에서 리더와 구성원 전체로 천천히 Pull Out (1.00), 이후 정지",
    enter: { kind: "pixel", frames: 12 },
    keys: (t) => [[t.from - 6, P(1.35, 0.66, 0.36)], [t.voiceEnd, P(1.0, 0.5, 0.5)]] },
];
export const motionOf = (n: number) => MOTION.find((m) => m.n === n)!;
/** camera keys of a scene, resolved against the timing */
export const keysOf = (n: number) => motionOf(n).keys(SCENE_T[n]);
