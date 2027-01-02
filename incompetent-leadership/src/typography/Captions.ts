/** The confirmed script — not to be reworded — and how each cue is set.
 *  A cue is lines; a line is runs; a run may be an emphasis word with its own colour, size and the instant it lands.
 *  Positions are the top-left of the block in the 1080 × 1920 frame (centre x for centred cues). */
export type Run = { text: string; color?: "red" | "lime"; size?: number; at?: number; limeAt?: number };
export type Cue = { n: number; from: number; to: number; x: number; y: number; size: number; center?: boolean; calm?: boolean; lines: { at?: number; runs: Run[] }[] };
export const CUES: Cue[] = [
  { n: 1, from: 0.2, to: 2.9, x: 85, y: 372, size: 90, lines: [{ runs: [{ text: "무능한 리더는" }] }, { runs: [{ text: "위기 때 드러난다." }] }] },
  { n: 2, from: 3.0, to: 5.1, x: 85, y: 372, size: 86, lines: [{ runs: [{ text: "매출을 늘릴" }] }, { runs: [{ text: "능력이 없으니" }] }] },
  { n: 3, from: 5.1, to: 6.9, x: 85, y: 372, size: 90, lines: [{ runs: [{ text: "비용", color: "red", size: 112, at: 5.1 }, { text: "을 줄인다." }] }] },
  { n: 4, from: 7.0, to: 9.6, x: 85, y: 372, size: 82, lines: [{ runs: [{ text: "새로운 시장을" }] }, { runs: [{ text: "개척할 능력이 없으니" }] }] },
  { n: 5, from: 9.6, to: 11.4, x: 85, y: 372, size: 90, lines: [{ runs: [{ text: "사람", color: "red", size: 112, at: 9.6 }, { text: "을 줄인다." }] }] },
  { n: 6, from: 11.5, to: 14.1, x: 85, y: 372, size: 78, lines: [{ runs: [{ text: "새로운 가치를" }] }, { runs: [{ text: "만들어낼 능력이 없으니" }] }] },
  { n: 7, from: 14.1, to: 15.9, x: 85, y: 372, size: 84, lines: [{ runs: [{ text: "소모품", color: "red", size: 108, at: 14.1 }, { text: "까지 줄인다." }] }] },
  { n: 8, from: 16.1, to: 19.8, x: 85, y: 1270, size: 78, lines: [{ runs: [{ text: "그리고 이것을" }] }, { at: 18.0, runs: [{ text: "경영 혁신", size: 110, at: 18.0 }, { text: "이라 부른다." }] }] },
  { n: 9, from: 20.5, to: 21.9, x: 540, y: 1300, size: 62, center: true, calm: true, lines: [{ runs: [{ text: "그런데 말이다." }] }] },
  { n: 10, from: 22.2, to: 26.4, x: 85, y: 372, size: 94, lines: [{ runs: [{ text: "언제까지 줄여서" }] }, { runs: [{ text: "살아남을 건가?" }] }] },
  { n: 11, from: 27.1, to: 32.1, x: 85, y: 372, size: 96, lines: [{ runs: [{ text: "이제 뭘 " }, { text: "키울", limeAt: 28.2 }, { text: " 건지" }] }, { runs: [{ text: "이야기해 봐라." }] }] },
];
/** the same script as a subtitle file */
export const srt = () => { const f = (t: number) => { const ms = Math.round(Math.min(t, 32) * 1000); return `${String(Math.floor(ms / 3600000)).padStart(2, "0")}:${String(Math.floor(ms / 60000) % 60).padStart(2, "0")}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")},${String(ms % 1000).padStart(3, "0")}`; }; return CUES.map((c) => `${c.n}\n${f(c.from)} --> ${f(c.to)}\n${c.lines.map((l) => l.runs.map((r) => r.text).join("")).join("\n")}\n`).join("\n"); };
