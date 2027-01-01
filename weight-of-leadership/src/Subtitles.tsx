import React from "react";
import { FONT, INK, IVORY, RED, T } from "./config";
import { loadFonts } from "./fonts";
import { clamp, inCubic, mix, outCubic, outExpo, seg } from "./motion";

loadFonts();
/** The script, word for word. Each line: when it comes in, how, how big. `red` marks the word that carries it. */
type Fx = "rise" | "slam" | "slide" | "drop" | "hard" | "soft" | "grow";
type Word = { t: string; red?: boolean };
type Line = { at: number; size: number; fx: Fx; words: Word[] };
type Cue = { from: number; to: number; x?: number; y?: number; center?: boolean; light?: boolean; plate?: [number, number]; lines: Line[] };
const w = (t: string, red = false): Word => ({ t, red });
export const CUES: Cue[] = [
  { from: 0, to: 53, lines: [{ at: 14, size: 88, fx: "rise", words: [w("한 사람의")] }, { at: 20, size: 138, fx: "slam", words: [w("생각", true), w("이")] }] },
  { from: 60, to: 144, plate: [700, 292], lines: [{ at: 68, size: 140, fx: "grow", words: [w("수십 명의")] }, { at: 104, size: 96, fx: "rise", words: [w("생각을 바꾸고,")] }] },
  { from: 150, to: 204, lines: [{ at: 159, size: 88, fx: "slide", words: [w("한 사람의")] }, { at: T.decide, size: 146, fx: "slam", words: [w("결정", true), w("이")] }] },
  { from: 210, to: 290, plate: [740, 312], lines: [{ at: 217, size: 154, fx: "grow", words: [w("수백 명의")] }, { at: 240, size: 100, fx: "slide", words: [w("행동을 바꾸고,")] }] },
  { from: 300, to: 358, center: true, light: true, y: 386, lines: [{ at: 307, size: 84, fx: "soft", words: [w("한 사람의")] }, { at: T.step, size: 128, fx: "slam", words: [w("선택", true), w("이")] }] },
  { from: 360, to: 443, lines: [{ at: 384, size: 168, fx: "grow", words: [w("수천 명의")] }, { at: 423, size: 112, fx: "drop", words: [w("미래를 바꾼다.")] }] },
  { from: 450, to: 503, y: 384, lines: [{ at: 460, size: 100, fx: "soft", words: [w("좋은", true), w(" 방향으로든,")] }] },
  { from: 510, to: 584, y: 384, light: true, lines: [{ at: 516, size: 100, fx: "hard", words: [w("나쁜 방향으로든.")] }] },
  { from: 600, to: 656, plate: [640, 244], lines: [{ at: 618, size: 92, fx: "rise", words: [w("다른 사람의")] }, { at: 623, size: 92, fx: "rise", words: [w("행동을 바꾸고,")] }] },
  { from: 660, to: 731, lines: [{ at: 664, size: 96, fx: "slide", words: [w("세상의 흐름을")] }, { at: 670, size: 96, fx: "slide", words: [w("바꾸는 사람.")] }] },
  { from: 735, to: 791, lines: [{ at: 737, size: 90, fx: "rise", words: [w("우리는 그를")] }, { at: T.leader, size: 126, fx: "slam", words: [w("리더", true), w("라 한다.")] }] },
  { from: 795, to: 834, lines: [{ at: 797, size: 84, fx: "soft", words: [w("그래서")] }, { at: 803, size: 100, fx: "soft", words: [w("리더라는 자리는")] }] },
];

const LineView: React.FC<{ l: Line; f: number; out: number; color: string }> = ({ l, f, out, color }) => {
  const t = f - l.at, h = Math.round(l.size * 1.16), leave = inCubic(seg(f, out, out + 5));
  if (t < 0) return <div style={{ height: h }} />;
  let tr = "", op = 1, ls = -0.05;
  if (l.fx === "rise") tr = `translateY(${((1 - outExpo(t / 9)) * 108).toFixed(1)}%)`;
  else if (l.fx === "slam") { const e = outExpo(t / 6); tr = `scale(${(mix(1.42, 1, e) * (1 + 0.025 * Math.sin(clamp(t / 9) * Math.PI))).toFixed(4)})`; op = clamp(t / 1.5); ls = mix(0.02, -0.055, e); }
  else if (l.fx === "grow") { const e = outExpo(t / 8); tr = `scale(${(mix(0.5, 1, e) * (1 + 0.03 * Math.sin(clamp((t - 5) / 7) * Math.PI))).toFixed(4)})`; op = clamp(t / 2); }
  else if (l.fx === "slide") { const e = outExpo(t / 8); tr = `translate(${((1 - e) * 150).toFixed(1)}px,${((1 - e) * 64).toFixed(1)}px)`; op = clamp(t / 3); }
  else if (l.fx === "drop") { const e = t < 5 ? inCubic(t / 5) : 1; tr = `translateY(${((1 - e) * -34 + (t >= 5 ? 7 * Math.exp(-(t - 5) / 3) * Math.cos((t - 5) * 1.1) : 0)).toFixed(1)}px)`; op = clamp((t - 1) / 3); }
  else if (l.fx === "hard") { tr = `scale(${mix(1.07, 1, outCubic(t / 3)).toFixed(4)})`; }
  else { const e = outCubic(t / 14); tr = `translateY(${((1 - e) * 26).toFixed(1)}px)`; op = e; }
  const masked = l.fx === "rise";
  return (
    <div style={{ height: h, overflow: masked || leave > 0 ? "hidden" : "visible" }}>
      <div style={{ fontSize: l.size, lineHeight: `${h}px`, letterSpacing: `${ls}em`, whiteSpace: "nowrap", transformOrigin: "0 60%", transform: leave > 0 ? `translateY(${(-leave * 108).toFixed(1)}%)` : tr, opacity: op, color }}>
        {l.words.map((x, i) => <span key={i} style={{ color: x.red ? RED : undefined, whiteSpace: "pre" }}>{x.t}</span>)}
      </div>
    </div>
  );
};

/** `night`: the film behind is dark, so every line is set in paper colour — except the cues that start inside `day` */
export const Subtitles: React.FC<{ f: number; plates?: boolean; night?: boolean; day?: [number, number] }> = ({ f, plates = true, night = false, day = [0, 0] }) => (
  <>
    {CUES.map((c, i) => {
      if (f < c.from || f > c.to + 5) return null;
      const plate = c.plate && plates ? outExpo(seg(f, c.lines[0].at - 2, c.lines[0].at + 5)) * (1 - inCubic(seg(f, c.to, c.to + 5))) : 0;
      return (
        <React.Fragment key={i}>
          {/* over a crowd the words stand on a strip of the same paper */}
          {plate > 0 ? <div style={{ position: "absolute", left: 0, top: 352, width: c.plate![0] * plate, height: c.plate![1], background: IVORY }} /> : null}
          <div style={{ position: "absolute", left: c.center ? 0 : c.x ?? 80, width: c.center ? 1080 : undefined, top: c.y ?? 372, fontFamily: FONT, fontWeight: 900, display: "flex", flexDirection: "column", alignItems: c.center ? "center" : "flex-start" }}>
            {c.lines.map((l, k) => <LineView key={k} l={c.center ? { ...l } : l} f={f} out={c.to} color={c.light || (night && !(c.from >= day[0] && c.from < day[1])) ? IVORY : INK} />)}
          </div>
        </React.Fragment>
      );
    })}
    {/* the last sentence: it ends where the red line ends (the full stop is drawn by the film itself) */}
    {f >= 840 ? (
      <div style={{ position: "absolute", right: 1080 - 812, top: 850, fontFamily: FONT, fontWeight: 900, fontSize: 128, lineHeight: "150px", letterSpacing: "-0.05em", color: IVORY, whiteSpace: "nowrap", display: "flex", gap: 34 }}>
        <span style={{ opacity: clamp((f - 840) / 2), transform: `translateY(${((1 - outExpo((f - 840) / 5)) * 18).toFixed(1)}px)` }}>그토록</span>
        <span style={{ opacity: f >= 843 ? 1 : 0, transform: `translateY(${(f < 846 ? (1 - inCubic((f - 843) / 3)) * -70 : 0).toFixed(1)}px)` }}>무겁다</span>
      </div>
    ) : null}
  </>
);
