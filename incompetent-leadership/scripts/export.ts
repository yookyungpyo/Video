/** Writes the two text deliverables from the same data the film is drawn from:
 *  output/captions.srt (the confirmed script) and timeline.json (scenes, cuts, captions, sound cues). */
import { mkdirSync, writeFileSync } from "node:fs";
import { SILENCE, SOUND } from "../src/audio/SoundDesign";
import { CUES, srt } from "../src/typography/Captions";

// the same table as SCENES in src/timeline.ts, repeated here because that module needs a browser: change both together
export const SCENE_TABLE = [
  { n: 1, name: "THE LEADER", from: 0, to: 3 }, { n: 2, name: "CUT THE COST", from: 3, to: 7 }, { n: 3, name: "CUT THE PEOPLE", from: 7, to: 11.5 }, { n: 4, name: "EVEN THE SUPPLIES", from: 11.5, to: 16 },
  { n: 5, name: "FALSE VICTORY", from: 16, to: 20 }, { n: 6, name: "THE REALITY", from: 20, to: 22 }, { n: 7, name: "THE LAST TILE", from: 22, to: 26.5 }, { n: 8, name: "WHAT WILL YOU GROW?", from: 26.5, to: 32 },
];
if (process.argv[1]?.endsWith("export.ts")) {
  mkdirSync("output", { recursive: true }); writeFileSync("output/captions.srt", srt());
  writeFileSync("timeline.json", JSON.stringify({
    title: "무능한 리더의 공통점 / INCOMPETENT LEADERSHIP", width: 1080, height: 1920, fps: 30, frames: 960, duration: 32,
    scenes: SCENE_TABLE.map((s) => ({ ...s, firstFrame: Math.round(s.from * 30), lastFrame: Math.round(s.to * 30) - 1 })),
    cuts: [{ at: 5.1, frame: 153, word: "비용", tiles: "36 → 24" }, { at: 9.6, frame: 288, word: "사람", tiles: "24 → 12" }, { at: 14.1, frame: 423, word: "소모품", tiles: "12 → 4" }, { at: 25.9, frame: 777, word: null, tiles: "the fourth cut does not happen: 1 tile stays" }],
    tiles: [36, 24, 12, 4, 4, 4, 1, 1],
    captions: CUES.map((c) => ({ n: c.n, from: c.from, to: Math.min(c.to, 32), text: c.lines.map((l) => l.runs.map((r) => r.text).join("")), emphasis: c.lines.flatMap((l) => l.runs.filter((r) => r.color || r.size || r.limeAt !== undefined).map((r) => ({ text: r.text, color: r.limeAt !== undefined ? "lime" : r.color ?? "white", at: r.at ?? r.limeAt ?? c.from }))) })),
    sound: { music: false, narration: false, silence: SILENCE, cues: SOUND },
  }, null, 2) + "\n");
  console.log("output/captions.srt, timeline.json");
}
